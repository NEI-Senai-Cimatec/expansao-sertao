#!/usr/bin/env python3
r"""Orçamento de performance em laboratório (Playwright + Chrome DevTools Protocol).

Mede FCP, LCP, CLS, long tasks (proxy de TBT), bytes transferidos e camadas
carregadas em um servidor HTTP local que comprime HTML/CSS/JS/JSON com gzip,
como um host estático de produção. O cenário mobile simula 4G lento
(150 ms de latência, 1,6 Mbps de download, 750 kbps de upload) e CPU 4× mais
lenta; o desktop roda sem estrangulamento de rede/CPU.

É uma medição de laboratório reproduzível — não substitui INP e Core Web Vitals
de campo com usuários reais (RUM). Metas: LCP ≤ 2,5 s no 4G, CLS < 0,1.
"""
from __future__ import annotations

import gzip
import http.server
import json
import mimetypes
import os
import sys
import threading
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import unquote, urlparse

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CHROME = os.environ.get("CHROME_PATH") or os.environ.get("SMOKE_CHROME")
GZIP_EXT = {".html", ".css", ".js", ".json", ".svg", ".md", ".txt"}

# Limites de laboratório (bytes de transferência já comprimidos + cabeçalhos).
BUDGETS = {
    "desktop_lab_pam": {"lcp_ms": 2000, "cls": 0.10, "tbt_ms": 500, "transfer_kb": 450},
    "mobile_4g_overview": {"lcp_ms": 2500, "cls": 0.10, "tbt_ms": 700, "transfer_kb": 300},
    "mobile_4g_pam": {"lcp_ms": 3000, "cls": 0.10, "tbt_ms": 900, "transfer_kb": 500},
}


class GzipQuietHandler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):  # noqa: A003
        pass

    def do_GET(self):  # noqa: N802
        self._serve(head_only=False)

    def do_HEAD(self):  # noqa: N802
        self._serve(head_only=True)

    def _serve(self, head_only):
        parsed = urlparse(self.path)
        raw = unquote(parsed.path)
        if raw in ("", "/"):
            raw = "/index.html"
        target = (ROOT / raw.lstrip("/")).resolve()
        if not str(target).startswith(str(ROOT.resolve()) + os.sep) or not target.is_file():
            body = b"Not found"
            self.send_response(404)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head_only:
                self.wfile.write(body)
            return
        raw_bytes = target.read_bytes()
        suffix = target.suffix.lower()
        ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if suffix in (".html", ".css", ".js", ".json", ".md", ".txt", ".svg"):
            ctype += "; charset=utf-8"
        use_gzip = suffix in GZIP_EXT and "gzip" in (self.headers.get("Accept-Encoding") or "")
        body = gzip.compress(raw_bytes, compresslevel=6) if use_gzip else raw_bytes
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Vary", "Accept-Encoding")
        self.end_headers()
        if not head_only:
            self.wfile.write(body)


@contextmanager
def local_gzip_server():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), GzipQuietHandler)
    port = srv.server_address[1]
    thread = threading.Thread(target=srv.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{port}/"
    finally:
        srv.shutdown()
        srv.server_close()
        thread.join(timeout=3)


OBSERVER = r"""
(() => {
  window.__perf = { lcp: 0, lcpTag: '', cls: 0, shifts: 0, longtasks: [] };
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        window.__perf.lcp = e.startTime;
        window.__perf.lcpTag = e.element ? e.element.tagName + (e.element.className ? '.' + String(e.element.className).split(' ')[0] : '') : '';
      }
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (e) {}
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) {
        if (!e.hadRecentInput) { window.__perf.cls += e.value; window.__perf.shifts += 1; }
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (e) {}
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) window.__perf.longtasks.push({ start: e.startTime, dur: e.duration });
    }).observe({ type: 'longtask', buffered: true });
  } catch (e) {}
})();
"""


def measure(browser, base, label, hash_path, ready, viewport, throttle=False):
    ctx = browser.new_context(viewport=viewport, locale="pt-BR")
    page = ctx.new_page()
    page.add_init_script(OBSERVER)
    client = ctx.new_cdp_session(page)
    client.send("Network.enable")
    client.send("Network.setCacheDisabled", {"cacheDisabled": True})
    if throttle:
        client.send("Network.emulateNetworkConditions", {
            "offline": False,
            "latency": 150,
            "downloadThroughput": 1.6 * 1024 * 1024 / 8,
            "uploadThroughput": 750 * 1024 / 8,
            "connectionType": "cellular4g",
        })
        client.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    else:
        client.send("Network.emulateNetworkConditions", {"offline": False, "latency": 0, "downloadThroughput": -1, "uploadThroughput": -1})
        client.send("Emulation.setCPUThrottlingRate", {"rate": 1})

    page.goto(base + "#" + hash_path, wait_until="load", timeout=60000)
    page.wait_for_selector(ready, timeout=30000)
    try:
        page.wait_for_function("window.__perf && window.__perf.lcp > 0", timeout=10000)
    except Exception:
        pass
    page.wait_for_timeout(600)
    data = page.evaluate("""() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const paints = {};
      for (const p of performance.getEntriesByType('paint')) paints[p.name] = p.startTime;
      const res = performance.getEntriesByType('resource').map(e => ({
        name: e.name, initiator: e.initiatorType, transfer: e.transferSize || 0,
        encoded: e.encodedBodySize || 0, decoded: e.decodedBodySize || 0
      }));
      const layers = res.filter(e => e.name.includes('/data/curated/v1/'))
        .map(e => e.name.split('/').pop().replace('.json', '')).sort();
      const transfer = (nav.transferSize || 0) + res.reduce((s, e) => s + e.transfer, 0);
      const endLoad = Math.max(nav.domContentLoadedEventEnd || 0, nav.loadEventEnd || 0, 3000);
      const tbt = window.__perf.longtasks.filter(t => t.start <= endLoad).reduce((s, t) => s + Math.max(0, t.dur - 50), 0);
      return {
        lcp: window.__perf.lcp, lcpTag: window.__perf.lcpTag, cls: window.__perf.cls, shifts: window.__perf.shifts,
        fcp: paints['first-contentful-paint'] || 0, dcl: nav.domContentLoadedEventEnd || 0, load: nav.loadEventEnd || 0,
        transfer, tbt, requests: res.length + 1, layers,
        largest: res.slice().sort((a, b) => b.transfer - a.transfer).slice(0, 3).map(e => ({ name: e.name.split('/').pop(), kb: +(e.transfer / 1024).toFixed(1) }))
      };
    }""")
    ctx.close()
    return data


def main():
    cases = [
        ("desktop_lab_pam", "pam", "#pam h2", {"width": 1440, "height": 1000}, False),
        ("mobile_4g_overview", "", ".ov-hero h2", {"width": 390, "height": 844}, True),
        ("mobile_4g_pam", "pam", "#pam h2", {"width": 390, "height": 844}, True),
    ]
    expected_layers = {"mobile_4g_overview": ["core"], "mobile_4g_pam": ["core", "geo", "pam"]}
    failures = []
    rows = []
    with local_gzip_server() as base, sync_playwright() as p:
        launch_kwargs = {"headless": True, "args": ["--no-sandbox"]}
        if CHROME:
            launch_kwargs["executable_path"] = CHROME
        browser = p.chromium.launch(**launch_kwargs)
        # Aquece o processo do navegador e os serviços de rede/renderização para
        # que o primeiro cenário não pague apenas o custo de inicialização fria.
        warm = browser.new_context(viewport={"width": 800, "height": 600}, locale="pt-BR")
        wp = warm.new_page()
        wp.goto(base, wait_until="load")
        wp.wait_for_selector(".ov-hero h2", timeout=30000)
        warm.close()
        for label, hash_path, ready, viewport, throttle in cases:
            m = measure(browser, base, label, hash_path, ready, viewport, throttle)
            budget = BUDGETS[label]
            problems = []
            if m["lcp"] <= 0 or m["lcp"] > budget["lcp_ms"]:
                problems.append(f"LCP {m['lcp']:.0f} ms > {budget['lcp_ms']} ms")
            if m["cls"] >= budget["cls"]:
                problems.append(f"CLS {m['cls']:.4f} ≥ {budget['cls']}")
            if m["tbt"] > budget["tbt_ms"]:
                problems.append(f"TBT proxy {m['tbt']:.0f} ms > {budget['tbt_ms']} ms")
            kb = m["transfer"] / 1024
            if kb > budget["transfer_kb"]:
                problems.append(f"transferência {kb:.0f} KB > {budget['transfer_kb']} KB")
            if label in expected_layers and m["layers"] != expected_layers[label]:
                problems.append(f"camadas {m['layers']} ≠ {expected_layers[label]}")
            rows.append((label, m))
            if problems:
                failures.append((label, problems))
                print(f"FAIL {label}: {'; '.join(problems)}", flush=True)
                print("  ::error title=Performance::" + label + ": " + "; ".join(problems))
            else:
                print(f"PASS {label}", flush=True)
        browser.close()

    print("\nMétricas de laboratório (Chromium headless | servidor local com gzip)")
    print(f"{'cenário':22} {'LCP ms':>8} {'FCP ms':>8} {'CLS':>8} {'TBT ms':>8} {'KB':>7} {'req':>4} camadas")
    for label, m in rows:
        print(f"{label:22} {m['lcp']:8.0f} {m['fcp']:8.0f} {m['cls']:8.4f} {m['tbt']:8.0f} {m['transfer']/1024:7.0f} {m['requests']:4d} {','.join(m['layers'])}  LCP={m['lcpTag']}")
    print("\nMaiores transferências por cenário:")
    for label, m in rows:
        print(f"  {label}: " + ", ".join(f"{x['name']}={x['kb']} KB" for x in m["largest"]))

    if failures:
        print(f"\nPERF FALHOU — {len(failures)} cenário(s) fora do orçamento.", file=sys.stderr)
        sys.exit(1)
    print(f"\nPERF OK — {len(rows)} cenários dentro do orçamento de laboratório.")
    print("Nota: INP e Core Web Vitals de campo exigem instrumentação RUM com usuários reais.")


if __name__ == "__main__":
    main()

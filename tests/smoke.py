#!/usr/bin/env python3
r"""Smoke test portátil do painel (Playwright/Chromium).

Sobe um servidor HTTP local na raiz do repositório, exercita os fluxos
críticos em desktop e mobile e encerra. Usado no GitHub Actions.

Localmente:
    pip install -r requirements-dev.txt
    python -m playwright install chromium
    python tests/smoke.py
No Windows, se quiser usar um Chrome já instalado:
    $env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
    python tests/smoke.py
"""
from __future__ import annotations

import functools
import http.server
import io
import json
import os
import sys
import threading
import zipfile
from contextlib import contextmanager
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CHROME = os.environ.get("CHROME_PATH") or os.environ.get("SMOKE_CHROME")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):  # noqa: A003 - assinatura da stdlib
        pass


@contextmanager
def local_server():
    handler = functools.partial(QuietHandler, directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    thread = threading.Thread(target=srv.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{port}/"
    finally:
        srv.shutdown()
        srv.server_close()
        thread.join(timeout=3)


def layer_reqs(urls):
    return sorted({
        u.rsplit("/", 1)[-1].replace(".json", "")
        for u in urls
        if "/data/curated/v1/" in u
    })


def run():
    passed = []
    errors = []

    def check(name, condition, detail=""):
        if not condition:
            raise AssertionError(f"{name} | {detail}")
        passed.append(name)
        print(f"PASS {name}", flush=True)

    with local_server() as base, sync_playwright() as p:
        launch_kwargs = {"headless": True, "args": ["--no-sandbox"]}
        if CHROME:
            launch_kwargs["executable_path"] = CHROME
        browser = p.chromium.launch(**launch_kwargs)
        context = browser.new_context(viewport={"width": 1440, "height": 1000}, locale="pt-BR", accept_downloads=True)
        page = context.new_page()
        reqs = []
        page.on("request", lambda r: reqs.append(r.url))
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console: {m.text}") if m.type == "error" else None)

        # 1) Visão geral leve
        page.goto(base, wait_until="load")
        page.wait_for_selector(".ov-hero h2", timeout=30000)
        page.wait_for_timeout(250)
        check("Visão geral renderiza", "Inteligência territorial" in page.locator("#sobre").inner_text())
        check("Visão geral carrega somente core", layer_reqs(reqs) == ["core"], layer_reqs(reqs))
        check("Selo de versão visível", "2026.12.15-v1" in page.locator("#datasetMeta").inner_text())

        # 2) Panorama: resumo executivo + filtro por chip
        page.locator('[data-goto-tab="panorama"]').first.click()
        page.wait_for_selector("#panorama h2", timeout=30000)
        check("Panorama tem leitura executiva", page.locator("#panorama .exec-summary h3").count() == 1)
        pan_text = page.locator("#panorama").inner_text()
        check("Desafios corrigem a participação da Bacia do Rio Grande", "Bacia do Rio Grande tem 40% do valor agrícola do estado" in pan_text and "tem 0% do valor agrícola" not in pan_text)
        page.locator("#fTerr").select_option(label="Semiárido Nordeste II")
        page.wait_for_timeout(250)
        check("Resumo muda com o território", "Semiárido Nordeste II" in page.locator("#panorama .exec-summary").inner_text())
        check("Chip de território aparece", "Território" in page.locator("#activeFilters").inner_text() and page.locator("#fClear").is_enabled())
        page.locator('.filter-chip[data-remove="terr"]').click()
        page.wait_for_timeout(250)
        check("Chip de território é removível", page.locator("#activeFilters").is_hidden() and page.locator("#fClear").is_disabled())

        # 3) PAM: resumo, cultura, download no topo com ZIP + metadados
        page.locator('#nav button[data-tab="pam"]').click()
        page.wait_for_selector("#pam h2", timeout=30000)
        check("PAM tem leitura executiva", "Soja (em grão) lidera" in page.locator("#pam .exec-summary").inner_text())
        page.locator("#fCult").select_option(label="Soja (em grão)")
        page.wait_for_timeout(300)
        check("Resumo PAM acompanha a cultura", "Soja (em grão) movimenta" in page.locator("#pam .exec-summary h3").inner_text())
        check("Ação de download aparece no topo", page.locator("#pam .dlbox.dltop .dlbtn").is_visible())
        with page.expect_download(timeout=20000) as di:
            page.locator("#pam .dlbox.dltop .dlbtn").click()
            page.locator("#pam .dlbox.dltop .dlmenu button").first.click()
        dl = di.value
        zpath = Path(os.environ.get("TEMP", "/tmp")) / f"expansao_smoke_{dl.suggested_filename}"
        dl.save_as(str(zpath))
        check("Nome do pacote inclui recorte e data", "pam_soja_bahia_" in dl.suggested_filename and dl.suggested_filename.endswith(".zip"), dl.suggested_filename)
        with zipfile.ZipFile(zpath) as z:
            names = z.namelist()
            meta = json.loads(z.read("METADADOS.json").decode("utf-8"))
            csv = z.read(next(n for n in names if n.endswith(".csv")))
            check("ZIP é válido e contém CSV + metadados", z.testzip() is None and any(n.endswith(".csv") for n in names) and "METADADOS.json" in names, names)
            check("Metadados registram dataset, recorte e filtros", meta["datasetVersion"] == "2026.12.15-v1" and any("Cultura" in f for f in meta["filtrosAtivos"]), meta["filtrosAtivos"])
            check("CSV tem BOM e cabeçalho legível", csv.startswith(b"\xef\xbb\xbf") and "municipio" in csv.decode("utf-8-sig").splitlines()[0])
        try:
            zpath.unlink()
        except OSError:
            pass
        page.locator("#fClear").click()
        page.wait_for_timeout(250)

        # 4) Agricultura Familiar: abas, persistência e busca de certificação
        page.locator("#navAF").click()
        page.locator('#nav button[data-tab="sipaf"][data-rec="af"]').click()
        page.wait_for_selector("#sipaf h2", timeout=30000)
        check("Agricultura Familiar tem abas de temas", page.locator('#sipaf [role="tab"]').count() == 6)
        page.locator("#afTab_cert").click()
        page.wait_for_selector("#certQ", timeout=10000)
        check("Tema Certificação atualiza a URL", "tema=cert" in page.evaluate("location.hash"))
        page.locator("#certQ").fill("mel")
        page.wait_for_timeout(500)
        check("Busca SIPAF filtra certificação", "mel" in page.locator("#afCertIn").inner_text().lower())
        page.locator("#fClear").click()
        page.wait_for_timeout(250)
        page.reload(wait_until="load")
        page.wait_for_selector("#sipaf h2", timeout=30000)
        check("Tema permanece após recarregar", page.locator('#afTab_cert').get_attribute("aria-selected") == "true" and page.locator("#certQ").count() == 1)
        page.locator('#nav button[data-tab="sipaf"][data-rec="pronamp"]').click()
        page.wait_for_selector("#sipaf h2", timeout=30000)
        check("PRONAMP não oferece a aba de certificação", page.locator('#sipaf [role="tab"]').count() == 5 and page.locator("#sipaf h2").inner_text() == "Médio Produtor Rural (PRONAMP)")

        # 5) APLs: resumo, status/vintage e filtro
        page.locator('#nav button[data-tab="apls"]').click()
        page.wait_for_selector("#apls h2", timeout=30000)
        check("Resumo de APLs destaca a curadoria", "52 dos 91 APLs" in page.locator("#apls .exec-summary h3").inner_text())
        page.locator('.status-seg button[data-apl-status="proposta"]').click()
        page.wait_for_timeout(300)
        check("Filtro Propostas retorna 1 APL", page.locator("#aplTableBox tbody tr[data-i]").count() == 1 and "1 de 91" in page.locator("#apls .exec-summary").inner_text())
        page.locator('.filter-chip[data-remove="aplStatus"]').click()
        page.wait_for_timeout(250)
        check("Filtro de status removido pelo chip", page.locator("#aplTableBox tbody tr[data-i]").count() == 91)

        # 6) Agroindústrias e glossário
        page.locator('#nav button[data-tab="emp"]').click()
        page.wait_for_selector("#emp h2", timeout=30000)
        check("Agroindústrias tem leitura executiva", "11.913 estabelecimentos" in page.locator("#emp .exec-summary h3").inner_text())
        page.locator("#glossaryBtn").click()
        page.wait_for_timeout(150)
        check("Glossário abre em diálogo acessível", page.locator("#glossaryDialog").get_attribute("open") is not None and page.locator("#glossaryDialog .glossary-item").count() >= 20)
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        check("Escape fecha o glossário", page.locator("#glossaryDialog").get_attribute("open") is None)
        page.locator("#statusBtn").click()
        page.wait_for_timeout(180)
        status_text = page.locator("#statusBody").inner_text()
        check("Status dos dados mostra versão, integridade, totais e limites", page.locator("#statusDialog").get_attribute("open") is not None and "2026.12.15-v1" in status_text and "SHA-256" in status_text and "3,7 MB" in status_text and "4,0 MB" in status_text and "PAM" in status_text and "Limites de uso" in status_text)
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        check("Escape fecha o status dos dados", page.locator("#statusDialog").get_attribute("open") is None)
        # 6b) Relatório do recorte: prévia, contexto e modo de impressão.
        page.locator("#emp .reportbtn").click()
        page.wait_for_timeout(180)
        report_text = page.locator("#reportBody").inner_text()
        check("Relatório do recorte abre com aba, recorte e versão", page.locator("#reportDialog").get_attribute("open") is not None and "Agroindústrias" in report_text and "toda a Bahia" in report_text and "2026.12.15-v1" in report_text and "Imprimir / Salvar em PDF" in report_text)
        page.locator("#reportPrint").focus()
        page.emulate_media(media="print")
        page.wait_for_timeout(120)
        check("Modo de impressão mostra cabeçalho e só a aba ativa", page.locator("#printHeader").is_visible() and "Relatório executivo do recorte" in page.locator("#printHeader").inner_text() and not page.locator(".side").is_visible() and page.locator("#emp").is_visible() and not page.locator("#reportDialog").is_visible())
        page.emulate_media(media="screen")
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        check("Escape fecha o relatório", page.locator("#reportDialog").get_attribute("open") is None)
        # 6c) Feedback contextual: só prepara o texto; nenhum envio automático.
        page.locator("#emp .feedback-btn").click()
        page.wait_for_timeout(180)
        fb_ctx = page.locator("#feedbackContext").inner_text()
        check("Feedback abre com contexto de aba, recorte e versão", page.locator("#feedbackDialog").get_attribute("open") is not None and "Agroindústrias" in fb_ctx and "toda a Bahia" in fb_ctx and "2026.12.15-v1" in fb_ctx)
        page.locator('#feedbackForm input[name="fbUseful"][value="Em parte"]').check()
        page.locator("#feedbackMsg").fill("Teste automatizado do retorno")
        page.locator("#feedbackSubmit").click()
        page.wait_for_timeout(150)
        href = page.locator("#feedbackEmail").get_attribute("href") or ""
        check("Feedback prepara e-mail com o contexto sem enviar", page.locator("#feedbackEmail").is_visible() and href.startswith("mailto:cimatec-ecoindustrial@fieb.org.br?") and "2026.12.15-v1" in href and "Retorno%20sobre%20o%20painel" in href and "#emp" in page.url and "nada foi enviado" in page.locator("#feedbackStatus").inner_text().lower())
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        check("Sem erros de JavaScript/console no desktop", not errors, errors)
        context.close()

        # 7) Contexto limpo: deep link PAM carrega só as camadas PAM
        c2 = browser.new_context(viewport={"width": 1440, "height": 1000}, locale="pt-BR")
        p2 = c2.new_page()
        r2 = []
        p2.on("request", lambda r: r2.append(r.url))
        p2.goto(base + "#pam?tipo=perm&cult=Caf%C3%A9%20(em%20gr%C3%A3o)", wait_until="load")
        p2.wait_for_selector("#pam h2", timeout=30000)
        check("Deep link PAM restaura tipo e cultura", p2.locator("#fCult").input_value() == "perm|Café (em grão)")
        check("Deep link PAM carrega só core+geo+pam", layer_reqs(r2) == ["core", "geo", "pam"], layer_reqs(r2))
        c2.close()

        # 8) Mobile 390: sem overflow, filtros fixos
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, locale="pt-BR")
        m = mctx.new_page()
        m.goto(base, wait_until="load")
        m.wait_for_selector(".ov-hero h2", timeout=30000)
        m.evaluate("window.scrollTo(0,0)")
        check("Mobile 390 sem overflow horizontal", m.evaluate("document.documentElement.scrollWidth") == 390)
        m.locator('[data-goto-tab="panorama"]').first.click()
        m.wait_for_selector("#panorama h2", timeout=30000)
        ms = m.evaluate("({sw:document.documentElement.scrollWidth,pos:getComputedStyle(document.querySelector('.sticky')).position})")
        check("Mobile Panorama sem overflow e filtros fixos", ms["sw"] == 390 and ms["pos"] == "sticky", ms)
        check("Mobile mantém leitura executiva e download no topo", m.locator("#panorama .exec-summary").count() == 1 and m.locator("#panorama .dlbox.dltop .dlbtn").is_visible())
        m.locator("#navAF").click()
        m.locator('#nav button[data-tab="sipaf"][data-rec="af"]').click()
        m.wait_for_selector("#sipaf h2", timeout=30000)
        m.locator('#afTab_cert').click()
        m.wait_for_selector("#certQ", timeout=10000)
        check("Mobile troca de tema AF sem overflow e preserva URL", m.evaluate("document.documentElement.scrollWidth") == 390 and "tema=cert" in m.evaluate("location.hash"))
        m.locator("#glossaryBtn").click()
        m.wait_for_timeout(150)
        box = m.locator("#glossaryDialog").bounding_box()
        check("Mobile abre glossário dentro da viewport", box is not None and box["x"] >= 0 and box["x"] + box["width"] <= 390 and m.locator("#glossaryDialog .glossary-item").count() >= 20, box)
        mctx.close()
        browser.close()

    print(f"\nSMOKE OK — {len(passed)} verificações aprovadas.")


if __name__ == "__main__":
    try:
        run()
    except Exception as exc:  # exibe causa e falha o processo/CI
        print(f"\nSMOKE FALHOU: {exc}", file=sys.stderr)
        raise

#!/usr/bin/env python3
r"""Auditoria automatizada de acessibilidade (axe-core 4.10.2 + Playwright).

Sobe um servidor HTTP local, carga cada estado em desktop (1440×1000) e mobile
(390×844), abre a alternativa dos mapas e o glossário, e falha se houver
qualquer violação nas regras WCAG 2.0/2.1/2.2 A/AA do axe-core.

Axe-core é distribuído sob MPL-2.0; o bundle minificado está em
tests/vendor/axe.min.js, acompanhado da licença em
tests/vendor/axe-core.LICENSE.txt.

Localmente:
    python tests/a11y.py
No Windows, com Chrome instalado:
    $env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
    python tests/a11y.py
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from smoke import local_server

ROOT = Path(__file__).resolve().parents[1]
AXE = ROOT / "tests" / "vendor" / "axe.min.js"
CHROME = os.environ.get("CHROME_PATH") or os.environ.get("SMOKE_CHROME")

AXE_RUN = """
async () => {
  const r = await axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'] }
  });
  return r.violations.map(v => ({
    id: v.id, impact: v.impact, help: v.help,
    targets: v.nodes.slice(0, 4).map(n => n.target.join(' '))
  }));
}
"""

STATES = [
    ("sobre", ".ov-hero h2"),
    ("panorama", "#panorama h2"),
    ("pam", "#pam h2"),
    ("apls", "#apls h2"),
    ("sipaf?rec=af", "#sipaf h2"),
    ("sipaf?rec=af&tema=cert", "#certQ"),
    ("sipaf?rec=pronamp", "#sipaf h2"),
    ("emp", "#emp h2"),
]


def audit(page, label):
    result = page.evaluate(AXE_RUN)
    if result:
        print(f"FAIL {label}: {json.dumps(result, ensure_ascii=False)}", flush=True)
    else:
        print(f"PASS axe {label}", flush=True)
    return len(result)


def main():
    failures = 0
    states = 0
    with local_server() as base, sync_playwright() as p:
        launch_kwargs = {"headless": True, "args": ["--no-sandbox"]}
        if CHROME:
            launch_kwargs["executable_path"] = CHROME
        browser = p.chromium.launch(**launch_kwargs)
        for device, viewport in (("desktop", {"width": 1440, "height": 1000}), ("mobile", {"width": 390, "height": 844})):
            for state, wait in STATES:
                ctx = browser.new_context(viewport=viewport, locale="pt-BR", reduced_motion="reduce")
                page = ctx.new_page()
                page.goto(base + "#" + state, wait_until="load")
                page.wait_for_selector(wait, timeout=30000)
                page.wait_for_timeout(450)
                # Expor os estados acrescentados pela Fase 2/3, não só a tela inicial.
                if state == "emp":
                    page.locator("#empSearch").fill("zzzzzzzzzzzzzzzzzzzz")
                    page.wait_for_timeout(450)
                elif state == "apls":
                    page.locator('.status-seg button[data-apl-status="proposta"]').click()
                    page.wait_for_timeout(300)
                elif state == "sipaf?rec=af&tema=cert":
                    page.locator("#certQ").fill("zzzzzzzzzzzzzzzz")
                    page.wait_for_timeout(450)
                # Interações podem rolar a página para deixar um controle sob o
                # filtro sticky; a auditoria visual parte do topo do estado.
                page.evaluate("window.scrollTo(0, 0)")
                page.wait_for_timeout(150)
                # A tabela alternativa do mapa é um dos entregáveis da Fase 3:
                # abri-la garante que cabeçalhos, escopos e foco também são auditados.
                page.evaluate("document.querySelectorAll('details.map-a11y-table').forEach(d => d.open = true)")
                # O conteúdo das linhas é montado sob demanda no evento toggle.
                page.wait_for_timeout(120)
                page.add_script_tag(path=str(AXE))
                failures += audit(page, f"{device} {state} (alternativa do mapa aberta)")
                states += 1
                ctx.close()

            # Diálogos e formulários abertos em um contexto próprio por dispositivo.
            ctx = browser.new_context(viewport=viewport, locale="pt-BR")
            page = ctx.new_page()
            page.goto(base + "#pam", wait_until="load")
            page.wait_for_selector("#pam h2", timeout=30000)
            page.wait_for_timeout(350)
            page.add_script_tag(path=str(AXE))
            page.locator("#glossaryBtn").click()
            page.wait_for_timeout(200)
            failures += audit(page, f"{device} glossário aberto")
            states += 1
            page.keyboard.press("Escape")
            page.wait_for_timeout(160)
            page.locator("#statusBtn").click()
            page.wait_for_timeout(220)
            failures += audit(page, f"{device} status dos dados aberto")
            states += 1
            page.keyboard.press("Escape")
            page.wait_for_timeout(160)
            page.locator("#pam .reportbtn").click()
            page.wait_for_timeout(220)
            failures += audit(page, f"{device} relatório do recorte aberto")
            states += 1
            page.keyboard.press("Escape")
            page.wait_for_timeout(160)
            page.locator("#pam .feedback-btn").click()
            page.wait_for_timeout(220)
            failures += audit(page, f"{device} feedback aberto")
            states += 1
            page.locator('#feedbackForm input[name="fbUseful"][value="Sim"]').check()
            page.locator("#feedbackMsg").fill("Comentário de auditoria")
            page.locator("#feedbackSubmit").click()
            page.wait_for_timeout(200)
            failures += audit(page, f"{device} feedback preparado")
            states += 1
            ctx.close()
        browser.close()

    print(f"\na11y: {states} estados auditados; violações={failures}")
    if failures:
        sys.exit(1)
    print(f"A11Y OK — {states} estados sem violações WCAG A/AA (axe-core 4.10.2).")


if __name__ == "__main__":
    main()

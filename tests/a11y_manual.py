#!/usr/bin/env python3
r"""Verificações assistidas de acessibilidade (teclado, reflow, metas e foco).

Complementa tests/smoke.py e tests/a11y.py. Não substitui a auditoria manual
com leitor de tela nem os testes com pessoas usuárias (A11Y-305/306): cobre de
forma repetível os critérios que podem ser exercitados por script.
"""
from __future__ import annotations

import os
import sys

from playwright.sync_api import sync_playwright

from smoke import local_server

CHROME = os.environ.get("CHROME_PATH") or os.environ.get("SMOKE_CHROME")
STATES = ["sobre", "panorama", "pam", "apls", "emp", "sipaf?rec=af", "sipaf?rec=af&tema=cert", "sipaf?rec=pronamp"]

TARGET_JS = """
() => {
  const els = [...document.querySelectorAll('button, a, select, input, textarea, summary, [role="tab"], [role="button"], [tabindex="0"]')]
    .filter(e => {
      const s = getComputedStyle(e), r = e.getBoundingClientRect();
      return !e.closest('details:not([open])') && e.offsetParent !== null && r.width > 0 && r.height > 0 && s.visibility !== 'hidden';
    });
  const small = [];
  for (const e of els) {
    const r = e.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) {
      small.push({
        tag: e.tagName, cls: String(e.className),
        text: (e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\\s+/g, ' ').slice(0, 40),
        w: Math.round(r.width), h: Math.round(r.height)
      });
    }
  }
  return { total: els.length, small };
}
"""


def main():
    passed = 0

    def check(name, condition, detail=""):
        nonlocal passed
        if not condition:
            raise AssertionError(f"{name} | {detail}")
        passed += 1
        print(f"PASS {name}", flush=True)

    with local_server() as base, sync_playwright() as p:
        launch_kwargs = {"headless": True, "args": ["--no-sandbox"]}
        if CHROME:
            launch_kwargs["executable_path"] = CHROME
        browser = p.chromium.launch(**launch_kwargs)

        def open_page(state="sobre", viewport=None, **ctx_kwargs):
            ctx = browser.new_context(viewport=viewport or {"width": 1440, "height": 1000}, locale="pt-BR", **ctx_kwargs)
            page = ctx.new_page()
            page.goto(base + "#" + state, wait_until="load")
            page.wait_for_selector("section.active h2", timeout=30000)
            page.wait_for_timeout(450)
            return ctx, page

        # 1) Reflow em 320 px (equivalente a zoom de 400% em 1280) e 720 px (zoom 200%).
        for width, height in ((320, 700), (720, 560)):
            for state in STATES:
                ctx, page = open_page(state, {"width": width, "height": height})
                sw = page.evaluate("document.documentElement.scrollWidth")
                check(f"Reflow {width}px · {state}", sw <= width, sw)
                ctx.close()

        # 2) Skip link e foco visível.
        ctx = browser.new_context(viewport={"width": 1440, "height": 1000}, locale="pt-BR")
        page = ctx.new_page()
        page.goto(base, wait_until="load")
        page.wait_for_selector(".ov-hero h2", timeout=30000)
        page.wait_for_timeout(300)
        page.keyboard.press("Tab")
        check("Primeiro Tab foca o skip link", page.evaluate("document.activeElement.className") == "skip-link")
        page.keyboard.press("Enter")
        page.wait_for_timeout(100)
        check("Enter no skip link move foco ao conteúdo", page.evaluate("document.activeElement.id") == "conteudo")
        ctx.close()

        # 3) Mapa: seleção por teclado no combobox alternativo.
        ctx, page = open_page("pam")
        select = page.locator("select[data-map-select]").first
        select.focus()
        page.keyboard.press("ArrowDown")
        page.wait_for_timeout(180)
        # No Windows/Chromium, ArrowDown já confirma a opção e dispara change;
        # em outros ambientes o menu nativo pode exigir Enter para confirmar.
        if page.locator("#fMun").input_value() == "":
            page.keyboard.press("Enter")
        page.wait_for_timeout(550)
        check("Combobox do mapa seleciona município por teclado", page.locator("#fMun").input_value() != "" and "Município" in page.locator("#activeFilters").inner_text(), page.locator("#fMun").input_value())
        page.locator("#fClear").click()
        page.wait_for_timeout(300)

        # 4) Mapa: tabela alternativa aberta por teclado e escopos.
        summary = page.locator(".map-a11y-table > summary").first
        summary.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(150)
        check("Tabela alternativa do mapa abre por teclado", page.locator(".map-a11y-table").first.get_attribute("open") is not None)
        scopes = page.evaluate("() => { const ths=[...document.querySelectorAll('#pam .map-a11y-table thead th')]; return {n:ths.length,scoped:ths.filter(t=>t.getAttribute('scope')==='col').length}; }")
        check("Tabela alternativa tem cabeçalhos com escopo", scopes["n"] == 2 and scopes["scoped"] == 2, scopes)
        map_sem = page.evaluate("""() => ({
          svg: [...document.querySelectorAll('#pam svg.map')].map(s => ({role:s.getAttribute('role'), label:s.getAttribute('aria-label')})),
          paths: document.querySelectorAll('#pam svg.map path[data-nk][aria-label]').length
        })""")
        check("Mapa e caminhos têm nomes acessíveis", bool(map_sem["svg"]) and all(x["role"] == "img" and x["label"] for x in map_sem["svg"]) and map_sem["paths"] > 0, map_sem["paths"])

        # 5) Ordenação da tabela por teclado + aria-sort.
        sort_btn = page.locator("#pamTableBox .th-sort").first
        sort_btn.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(300)
        check("Ordenação da tabela funciona por teclado", page.locator("#pamTableBox thead th").first.get_attribute("aria-sort") == "ascending" and page.evaluate("document.activeElement.className") == "th-sort")

        # 6) Linha clicável da tabela seleciona município com Enter.
        row = page.locator("#pamTableBox tbody tr[data-i]").first
        row.focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(500)
        check("Linha clicável seleciona município por Enter", page.locator("#fMun").input_value() != "" and pg_ok(page), page.locator("#fMun").input_value())
        ctx.close()

        # 7) Gráficos de barras acionáveis são botões e respondem a Espaço.
        ctx, page = open_page("apls")
        bar = page.locator("#apls .lbar.clk").first
        check("Barras acionáveis usam botão nativo", bar.evaluate("e => e.tagName") == "BUTTON" and bar.get_attribute("aria-pressed") == "false")
        bar.focus()
        page.keyboard.press("Space")
        page.wait_for_timeout(550)
        check("Barra acionável ativa filtro por Espaço", page.locator("#apls .lbar.clk[aria-pressed='true']").count() == 1 and "Atividade do APL" in page.locator("#activeFilters").inner_text())
        ctx.close()

        # 8) Abas da Agricultura Familiar: setas movem seleção e foco.
        ctx, page = open_page("sipaf?rec=af")
        tab = page.locator("#afTab_est")
        tab.focus()
        page.keyboard.press("ArrowRight")
        page.wait_for_timeout(150)
        check("Setas navegam nas abas de temas AF", page.locator("#afTab_prod").get_attribute("aria-selected") == "true" and page.evaluate("document.activeElement.id") == "afTab_prod" and "tema=prod" in page.evaluate("location.hash"))

        # 9) Glossário: abre por teclado, prende foco no diálogo e devolve ao fechar.
        page.locator("#glossaryBtn").focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(200)
        inside = page.evaluate("document.querySelector('#glossaryDialog').contains(document.activeElement)")
        check("Glossário abre por teclado com foco no diálogo", page.locator("#glossaryDialog").get_attribute("open") is not None and inside)
        page.keyboard.press("Escape")
        page.wait_for_timeout(180)
        check("Esc fecha o glossário e devolve o foco ao botão", page.locator("#glossaryDialog").get_attribute("open") is None and page.evaluate("document.activeElement.id") == "glossaryBtn")
        page.locator("#statusBtn").focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(200)
        status_inside = page.evaluate("document.querySelector('#statusDialog').contains(document.activeElement)")
        check("Status dos dados abre por teclado com foco no diálogo", page.locator("#statusDialog").get_attribute("open") is not None and status_inside)
        page.keyboard.press("Escape")
        page.wait_for_timeout(180)
        check("Esc fecha o status e devolve o foco ao botão", page.locator("#statusDialog").get_attribute("open") is None and page.evaluate("document.activeElement.id") == "statusBtn")
        page.locator("#sipaf .reportbtn").focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(200)
        report_inside = page.evaluate("document.querySelector('#reportDialog').contains(document.activeElement)")
        check("Relatório do recorte abre por teclado com foco no diálogo", page.locator("#reportDialog").get_attribute("open") is not None and report_inside)
        page.keyboard.press("Escape")
        page.wait_for_timeout(180)
        check("Esc fecha o relatório e devolve o foco ao botão", page.locator("#reportDialog").get_attribute("open") is None and "reportbtn" in page.evaluate("document.activeElement.className"))
        page.locator("#sipaf .feedback-btn").focus()
        page.keyboard.press("Enter")
        page.wait_for_timeout(200)
        feedback_inside = page.evaluate("document.querySelector('#feedbackDialog').contains(document.activeElement)")
        check("Feedback abre por teclado com foco no formulário", page.locator("#feedbackDialog").get_attribute("open") is not None and feedback_inside)
        page.keyboard.press("Escape")
        page.wait_for_timeout(180)
        check("Esc fecha o feedback e devolve o foco ao botão", page.locator("#feedbackDialog").get_attribute("open") is None and "feedback-btn" in page.evaluate("document.activeElement.className"))
        ctx.close()

        # 10) Movimento reduzido respeitado.
        ctx, page = open_page("sobre", reduced_motion="reduce")
        motion = page.evaluate("() => { const b=document.querySelector('.ov-btn'); return {transition:getComputedStyle(b).transitionDuration, scroll:getComputedStyle(document.documentElement).scrollBehavior}; }")
        check("Movimento reduzido zera transições e rolagem suave", motion["transition"] in ("0s", "1e-05s", "0.00001s") and motion["scroll"] == "auto", motion)
        ctx.close()

        # 11) Metas de toque no mobile: nenhum controle essencial abaixo de 44 px.
        # Exceções documentadas: botões .info (32×32, acima do mínimo WCAG 2.5.8 de 24 px) e links inline (exceção da própria WCAG).
        total_targets = 0
        exceptions = 0
        for state in STATES:
            ctx, page = open_page(state, {"width": 390, "height": 844})
            data = page.evaluate(TARGET_JS)
            total_targets += data["total"]
            bad = []
            for item in data["small"]:
                is_info_32 = item["tag"] == "BUTTON" and "info" in item["cls"].split() and item["w"] >= 32 and item["h"] >= 32
                is_inline_link = item["tag"] == "A"
                if not (is_info_32 or is_inline_link):
                    bad.append(item)
                else:
                    exceptions += 1
            check(f"Alvos de toque ≥44 px (exceto .info 32 e links inline) · {state}", not bad, bad[:4])
            ctx.close()
        print(f"Info alvos: {total_targets} controles mensurados; {exceptions} ocorrências nas exceções documentadas.")
        browser.close()

    print(f"\nA11Y MANUAL OK — {passed} verificações aprovadas.")


def pg_ok(page):
    """A linha selecionada fica realçada e o hash passa a incluí-la."""
    return "mun=" in page.evaluate("location.hash")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        message = str(exc).replace("\n", " ")[:500]
        print(f"::error title=A11Y manual::{message}")
        print(f"\nA11Y MANUAL FALHOU: {exc}", file=sys.stderr)
        raise

# Design system mínimo do painel

**Versão:** v22 · 16/12/2026 · **Escopo:** tokens, componentes e regras de interação do painel estático.

Este guia formaliza o que já está implementado em `assets/styles.css`. A paleta, os contrastes calculados e as justificativas de marca estão em [PALETA.md](PALETA.md); os critérios de acessibilidade e as evidências estão em [ACESSIBILIDADE.md](ACESSIBILIDADE.md). Componentes novos devem partir destes tokens e padrões — não introduza cores, tamanhos de foco ou padrões de interação isolados.

## 1. Tokens

Todos os tokens vivem no bloco `:root` de `assets/styles.css`. A primeira definição legada de tokens foi removida na v22; há uma única fonte de verdade.

### Cor

| Token | Valor | Uso |
| --- | --- | --- |
| `--navy` | `#012A5E` | Marca, títulos, texto sobre claro, fundo de aba ativa |
| `--navy2` | `#082952` | Cabeçalho de tabela, estados pressionados |
| `--navy3` | `#164194` | Apoio institucional em gradientes e links de marca |
| `--blue` | `#0865AA` | Ação secundária, links, contornos de foco sobre claro |
| `--gold` | `#FFBA00` | Destaque principal sobre fundo escuro, filete da leitura executiva |
| `--gold-ink` | `#7A5100` | Texto de destaque sobre fundo claro (contraste AA) |
| `--gold-deep` | `#A66A00` | Variação de destaque |
| `--cyan` / `--cyan-soft` | `#00CEFF` / `#E6F7FF` | Acento gráfico do cabeçalho e apoio informativo |
| `--ink` | `#102641` | Texto principal |
| `--muted` | `#4C5C70` | Texto secundário e legendas |
| `--line` | `#D6E1EE` | Bordas, divisores e fundo de estados neutros |
| `--bg` / `--card` / `--soft` | `#F2F6FA` / `#fff` / `#EAF1F8` | Fundo da página, cartões e superfície suave |
| `--good` / `--warn` / `--bad` | `#0C7A59` / `#8A5A00` / `#B42318` | Semântica de status (consolidado / histórico / proposta) |
| `--s1` … `--s8` | `#164194`, `#0865AA`, `#0C8570`, `#A66A00`, `#5D7FB0`, `#7A4B00`, `#0A9B82`, `#6B7280` | Séries categóricas ordenadas |

Regras: cor nunca é o único código (sempre há rótulo, valor, selo ou padrão textual); o texto de destaque sobre fundo claro usa `--gold-ink`, não `--gold`; estados de foco usam `--navy` ou `--blue` sobre claro e `--gold` sobre `--navy2`.

### Tipografia

- Família: `"Inter", "Segoe UI", system-ui, Roboto, Arial, sans-serif`; fallback do sistema é esperado (sem webfont bloqueando a renderização).
- Corpo: 14–15 px, `line-height` 1.5–1.6; textos auxiliares ≥ 11,6 px no mobile; nunca abaixo de 10 px em textos legíveis.
- Títulos: `h1` 26 px (desktop) / 16,5 px (`≤ 560 px`), `h2.title` 30 px / 24 px mobile, `card h3` 15,5 px, `exec-copy h3` 17,5 px (16,5 px mobile).
- Números: `font-variant-numeric: tabular-nums` em KPIs, tabelas e valores monetários; casas decimais e unidades em pt-BR (`fmt`, `fmt1`, `money`).
- Rótulos: caixa alta com `letter-spacing` 0,05–0,13 em kickers/etiquetas curtas; nunca para parágrafos.

### Espaçamento, raio, elevação e foco

- Escala base de 4 px: 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24 px.
- Raios: 8–10 px em controles, 12–16 px em cartões/diálogos, 999 px em chips e selos.
- Sombras: discretas (`0 4px 18px rgba(16,38,65,.055)` em cartões, sombra forte apenas em diálogos modais).
- Foco visível: `outline: 3px solid` com `outline-offset: 2px` (global `:focus-visible`); sobre cabeçalho azul-marinho, `.th-sort:focus-visible` usa `--gold` interno. Nunca remover foco sem substituto visível.
- Movimento: transições de 0,15–0,3 s; `@media (prefers-reduced-motion: reduce)` zera durações e rolagem suave; JS só usa rolagem suave quando a preferência não é reduzida.

## 2. Componentes e estados

| Componente | Classes / marcação | Estados | Uso e acessibilidade |
| --- | --- | --- | --- |
| **Cartão** | `.card`, `.tcard`, `.blk` | padrão, destaque, info | Título `h3`; `iBtn` com “Como interpretar”; `min-width:0` para grades |
| **KPI** | `.kpis`, `.kpi`, `.val`, `.lab`, `.info` | padrão, 2/3/4 colunas, mobile 2 colunas | Valores formatados; `iBtn` explica cálculo e exemplo; alvo `.info` 32 px no mobile |
| **Leitura executiva** | `.exec-summary`, `.exec-copy`, `.exec-facts` | com fatos, sem fatos, recorte vazio | Uma manchete `h3`, texto curto e até 3 fatos-âncora em `<dl>`; recalculada pelo filtro |
| **Abas de temas** | `.af-tabs[role=tablist]`, `[role=tab]`, `.af-panel` | selecionada, hover, foco | Setas/Home/End movem seleção e foco; tema persistido no hash (`tema=...`) |
| **Filtros e chips** | `.filterbar`, `.clearf`, `.filter-chip`, `.fcontext` | oculto, ativo, limpar desabilitado, chip removível | Rótulos `<label for>` persistentes; chips removem apenas o próprio filtro; `aria-live` no contexto |
| **Tabela de dados** | `.tscroll[role=region]`, `table.dt`, `.th-sort`, linhas `.clk` | ordenação ascendente/descendente, linha selecionada/aberta, vazio | Região rolável focável, `aria-label` específico, `scope=col`, botões de ordenação com `aria-sort`; Enter/Espaço na linha; tabela alternativa de mapa é montada sob demanda |
| **Gráfico de barras** | `.lbars`, `.lbar` (botão quando acionável), `.lbar-top`, `.bar-track`, `.bar-val` | padrão, ativo (`on`/`aria-pressed`), foco | Valores e rótulos sempre em texto; barras acionáveis são `<button>`; grid flexível em 320 px |
| **Mapa** | `.mapwrap`, `svg.map[role=img]`, `.map-a11y`, `.zoomctl` | padrão, selecionado, fora do filtro, zoom | Nome no SVG e nos caminhos; resumo dinâmico, combobox de município e tabela alternativa; zoom por botões/teclado |
| **Selos e tags** | `.status-badge.is-consolidado/.is-historico/.is-proposta`, `.vintage-tag`, `.tag`, `.cchip` | status, vintagem, classe de produto | Sempre acompanhados de texto legível; padrões de cor semântica de `--good/--warn/--bad` |
| **Ações de download** | `.dlbox`, `.dlbtn`, `.dlmenu`, `.dlfoot` | fechado, aberto, carregando, item sem linhas desabilitado | `aria-haspopup`, `aria-expanded`; menu fecha com Esc/clique fora; pacote ZIP com CSV + `METADADOS.json` |
| **Ações do recorte** | `.tabactions`, `.reportbtn` + `.dlbox.dltop` | desktop lado a lado; mobile em linha própria; foco | “Relatório do recorte” e “Baixar dados” no topo; seções com `position:relative`; em telas largas não cobrem o título e em ≤ 1200 px entram no fluxo |
| **Relatório executivo** | `#reportDialog`, `.report-body`, `.report-meta`, `.report-actions`, `.report-preview` | prévia, impressão/PDF, link copiado | Diálogo nativo; “Imprimir / Salvar em PDF” chama `window.print()`; `@media print` usa `#printHeader`, oculta navegação/controles/tabelas extensas e mostra só a aba ativa; cópia do link com status `aria-live` |
| **Feedback contextual** | `.feedback-bar`, `.feedback-btn`, `#feedbackDialog`, `.feedback-form`, `.fb-context`, `.fb-options`, `.fb-actions` | fechado, aberto, incompleto, pronto, texto copiado | Pergunta Sim/Em parte/Não com radios nativos; comentário opcional ≤ 800 caracteres; contexto exibido antes; `mailto:` só aparece após preparar; nunca envia sozinho; ver [PRIVACIDADE.md](PRIVACIDADE.md) |
| **Botões utilitários** | `.nav-util`, `.ov-btn`, `.state-btn`, `.lg-btn`, `.reportbtn`, `.feedback-btn`, `.glossary-close` | hover, foco, desabilitado | Altura mínima 44 px no mobile; `.glossary-close` 44×44; ícone com `aria-label` |
| **Diálogos** | `dialog.glossary-dialog`, `.glossary-head`, `.glossary-list`/`.status-body`/`.report-body`/`.feedback-form`, `.glossary-foot` | fechado, aberto, status, relatório, feedback | `<dialog>` nativo com foco preso, Esc fecha, clique no fundo fecha e devolve foco ao botão de origem |
| **Estados de página** | `.state-panel`, `.state-error`, `.empty`, `.empty-row`, `.pill-note` | carregando, erro com retry, vazio orientado à ação | `role=status/alert`, `aria-busy`, motivo + próximo passo; nunca tela em branco |
| **Links e fontes** | `a`, `.viz-src`, `.dataset-meta`, `.glossary-foot` | hover, foco | Links inline com sublinhado no hover/foco; fonte e período junto de cada visualização |

## 3. Padrões de interação

1. **Uma ação principal por cartão/tela:** leitura executiva antes do detalhe; download no topo e no rodapé; “Limpar filtros” só habilita com recorte ativo.
2. **Recorte explícito em todo lugar:** filtros globais + chips removíveis + `fContext` em `aria-live`; o hash preserva território, município, tipo/cultura PAM, tema AF e status APL.
3. **Teclado primeiro:** ordem de tabulação lógica, skip link para `#conteudo`, controles nativos (`button`, `select`, `input`, `dialog`, `summary`), foco visível e retorno de foco em diálogos.
4. **Mapas com alternativa equivalente:** o SVG é uma imagem nomeada; resumo/combobox/tabela ficam imediatamente abaixo e são operáveis sem mouse.
5. **Mobile real:** sem overflow horizontal da página em 320–390 px; alvos primários ≥ 44 px; tabelas rolam em contêiner interno; métricas de reflow e toque testadas em `tests/a11y_manual.py`.
6. **Performance percebida:** primeira tela só com `core`; tabelas pesadas são pintadas após o primeiro frame (`afterPaint`), tabela alternativa do mapa é preenchida ao abrir; status/rodapé não desloca conteúdo durante o carregamento.
7. **Transparência:** versão do dataset, integridade, limites e canal de correção no selo do rodapé e no diálogo **Status dos dados**; changelog versionado em `data/CHANGELOG.md`.
8. **Recorte primeiro, depois o documento:** as ações “Relatório do recorte” e “Baixar dados” usam o mesmo estado do hash e os mesmos filtros ativos; o relatório é executivo (leitura, KPIs, mapas e gráficos) e o CSV/ZIP guarda os detalhes. O feedback mostrado no fim da aba sempre exibe o contexto que será incluído e só sai por ação explícita da pessoa.

## 4. Governança e como evoluir

- **Alterou token?** Atualize `:root`, `docs/PALETA.md`, este guia e verifique contraste com `tests/a11y.py`.
- **Novo componente?** Reutilize tokens; documente anatomia, estados e regra de acessibilidade aqui; cubra com `tests/smoke.py`/`tests/a11y_manual.py` e com o estado no `tests/a11y.py` quando aplicável.
- **Alterou layout?** Rode `tests/smoke.py`, `tests/a11y.py`, `tests/a11y_manual.py`, `tests/perf.py` e `tests/links.py`; regenere as prévias de `docs/img/` em desktop e mobile.
- **Regressão visual:** as capturas versionadas em `docs/img/` são a referência revisada por pessoas (`overview`, `panorama`, `pam`, `apls`, `af`, `glossario`, `mapa-acessivel`, `status-dados`, `relatorio-recorte`, `feedback-retorno`). Uma linha de base pixel a pixel automatizada no CI ainda não foi adotada porque fontes do sistema variam entre Windows/Linux; a regressão é coberta por verificações estruturais, axe-core e revisão das capturas. Qualquer linha de base futura deve ser gerada no mesmo runner Linux do CI e comparada com tolerância.
- **URLs e links:** todo novo link relativo precisa passar em `python tests/links.py`; links externos são ignorados pelo verificador offline por design.
- **Documentação viva:** versão, hashes e pesos são atualizados em `README.md`, `ARQUITETURA_DADOS.md`, `STATUS.md` e `PERFORMANCE.md` a cada release.

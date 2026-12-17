# Acessibilidade — auditoria e decisões (atualizada na v23)

**Data da auditoria:** 17/12/2026 · **Versão do painel:** v23 (Fase 3 + Fase 4 + primeira entrega da Fase 5) · **Dataset:** `2026.12.15-v1`

**Escopo:** painel estático servido por HTTP local, em Chromium (Playwright). A automação cobre o DOM, teclado, foco, reflow e contraste calculado pelo axe-core. **Não substitui** auditoria manual com leitor de tela (NVDA, VoiceOver, TalkBack) nem os testes com pessoas usuárias da A11Y-305. Em **16/12/2026**, o responsável do projeto aprovou formalmente as pendências humanas (auditoria manual, A11Y-305 e A11Y-306) e confirmou as decisões técnicas; o registro, a abrangência e os limites do aceite estão em [DECISOES.md](DECISOES.md). Este relatório **não afirma** que a auditoria manual ou as sessões com pessoas tenham sido realizadas, nem certifica conformidade WCAG plena.

## 1. Resumo executivo

| Evidência | Resultado |
| --- | --- |
| axe-core 4.10.2 — regras WCAG 2.0/2.1/2.2 A/AA | **0 violações** em **26 estados** auditados (8 recortes × desktop 1440×1000 e mobile 390×844 + glossário, status, relatório e feedback aberto/preparado nos dois tamanhos), com a tabela alternativa do mapa aberta |
| Verificações assistidas (`tests/a11y_manual.py`) | **44/44** aprovadas: reflow em 320 e 720 px, skip link, teclado em mapa/tabelas/abas/glossário/status/relatório/feedback, movimento reduzido e alvos de toque |
| Alvos de toque no mobile (390 px) | **974 controles visíveis** mensurados em 8 estados; **58 ocorrências** abaixo de 44 px, todas em exceções documentadas: botões `.info` (32×32 px) e links inline (exceção da própria WCAG 2.5.8). Nenhum controle primário abaixo de 44 px |
| Dados/ETL | `build_data.mjs --check` e `verify_data.mjs` aprovados; 32/32 verificações de domínio; dataset e valores inalterados |
| Peso inicial | 377,4 KB sem compressão / 137,1 KB gzip (orçamento ≤ 400 KB / ≤ 160 KB) |
| Aceite formal do responsável (16/12/2026) | A11Y-305, auditoria manual com leitor de tela real e A11Y-306 **aprovados/aceitos sem execução das etapas humanas**; checklist de conteúdo aprovado formalmente. Natureza e limites em [DECISOES.md](DECISOES.md) |

O bundle do axe-core usado no CI está versionado em `tests/vendor/axe.min.js` (axe-core 4.10.2, MPL-2.0; licença em `tests/vendor/axe-core.LICENSE.txt`). A auditoria completa é repetível com `python tests/a11y.py`.

O CI em Linux confirmou os passos Playwright (smoke, axe-core, verificações assistidas e performance) no commit `3becfc8` da v23 ([execução](https://github.com/NEI-Senai-Cimatec/expansao-sertao/actions/runs/50092159832)); a mesma suíte já havia sido validada na v22 em `92b50d7`. Durante a validação no runner, a tipografia mais larga do Linux revelou um transbordamento de 2 px no gráfico de barras da PAM em 320 px; as trilhas do gráfico foram tornadas flexíveis (`minmax(0, …)` em `.bar-row` e `.bar-val` sem largura mínima rígida) e o reflow passou em todos os estados também com fontes largas.

## 2. O que a v21 mudou

### A11Y-302 — mapas acessíveis

Todos os mapas gerados por `choropleth()` agora entregam, além do SVG visual:

1. **nome e papel acessíveis no SVG** (`role="img"` + `aria-label` com o título do mapa) e `aria-label` em cada caminho de município (município + valor);
2. **resumo textual dinâmico** logo abaixo do mapa, recalculado conforme território/município selecionado: quantos municípios têm valor positivo no recorte e qual é o maior valor, com nome do município;
3. **combobox de seleção de município** (`<label for>` + `<select data-map-select>`) com todos os municípios do mapa e seus valores; a opção vazia permite limpar a seleção. Selecionar pelo combobox usa a mesma ação do clique no mapa (`selectMun`), preservando o recorte no hash e os demais filtros;
4. **tabela alternativa** dentro de `<details>` (aberta por teclado com Enter/Espaço), com todos os municípios, cabeçalhos `scope="col"`, município como `scope="row"`, valores legíveis e região rolável focável (`tabindex="0"`, `role="region"`). Na v22 as linhas passaram a ser montadas sob demanda no evento `toggle` ao abrir, reduzindo o custo de renderização sem alterar a experiência de leitura.

A tabela e o combobox ficam imediatamente após o mapa, na mesma ordem de leitura. O mapa visual não cria 417 paradas de tabulação por caminho: ele é anunciado como **uma imagem nomeada** e o detalhe por município é oferecido nos controles equivalentes. Essa decisão evita sobrecarga de teclado sem perder informação.

Cobertura: Panorama (IOI por território), Produção Agrícola (PAM), APLs, Agroindústrias (CNPJ), Agricultura Familiar/PRONAMP (Censo), Certificação SIPAF e mapas de temas AF.

### A11Y-304 — tabelas, gráficos e seleção

- Cabeçalhos de tabela ordenáveis viraram **botões nativos** (`.th-sort`) alcançáveis por Tab e acionáveis por Enter/Espaço, com `aria-sort="ascending|descending|none"` no `<th>` e `scope="col"`.
- Linhas clicáveis de tabela (`onRow`) agora têm `tabindex="0"` e respondem a Enter/Espaço, com foco visível; o clique por ponteiro continua funcionando.
- Barras horizontais clicáveis de gráficos viraram **`<button type="button">`** com `aria-pressed`, valores e rótulos sempre escritos (cor não é o único código); a seleção funciona por Espaço/Enter.
- As regiões roláveis das tabelas recebem rótulo específico (`ariaLabel`) em vez de um nome genérico repetido; as tabelas alternativas dos mapas têm escopos em todas as células de cabeçalho.
- O documento mantém hierarquia de títulos, landmarks e skip link existentes; foco e ordem foram verificados com Tab, setas, Enter, Espaço e Escape.

### A11Y-303 — alvos de toque e controles no mobile

Em viewport ≤ 700 px, os controles primários passam a ter altura mínima de **44 px**: navegação principal e grupos, botões de glossário e status dos dados, limpar filtros, selects e buscas, chips de filtros ativos, download, abas AF, botões de ordenação, linhas clicáveis, botões de barras, controles de zoom, legenda acionável e controles dos diálogos.

Exceções documentadas:

- **Botões `.info`** (ícone “Como interpretar”): 32×32 px no mobile, acima do mínimo de 24 px da WCAG 2.5.8 (AA) e maiores que os 24 px anteriores. Não sobem para 44 px porque ficam sobre cartões densos e invadiriam o texto; a medição automatizada no axe-core não aponta falha de `target-size`.
- **Links inline** em parágrafos e rodapé: exceção prevista no critério 2.5.8 da WCAG (alvo inline dentro de frase).

### A11Y-301 — auditoria automatizada versionada

- `tests/a11y.py`: carrega o painel em contexto isolado, testa os estados principais em desktop e mobile, força o estado vazio de Agroindústrias, o filtro de status Propostas dos APLs, uma busca sem resultado em Certificação SIPAF, abre as tabelas alternativas dos mapas, o glossário, o status dos dados, o relatório do recorte, o feedback aberto e o feedback preparado, e falha o CI para qualquer violação nas tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22a`, `wcag22aa`.
- O workflow `.github/workflows/ci.yml` executa, depois de instalar o Chromium do Playwright: `tests/smoke.py`, `tests/a11y.py`, `tests/a11y_manual.py` e `tests/perf.py`; antes, `tests/links.py` valida links internos.
- `tests/a11y_manual.py`: verificações assistidas por script para reflow (320×700 e 720×560), skip link, mapa por combobox e tabela alternativa, ordenação por teclado, linha por Enter, barra por Espaço, abas AF por setas, foco e fechamento do glossário, status, relatório e feedback, `prefers-reduced-motion` e metas de 44 px.
- **Status dos dados (v22, ENG-406):** novo diálogo nativo `#statusDialog`, aberto pelo botão “Status dos dados”, com versão/hash do snapshot, integridade, totais, limites de uso e canal de correção; axe-core zero nas versões desktop e mobile e teste de foco/teclado/Esc em `tests/a11y_manual.py`.
- **Relatório e feedback (v23, Fase 5):** novos diálogos nativos `#reportDialog` e `#feedbackDialog`. O relatório tem botões “Imprimir / Salvar em PDF” e “Copiar link do recorte”, região de prévia rolável focável e cabeçalho de impressão. O feedback tem grupos de rádio nativos, `textarea` com rótulo, `<fieldset>`/`<legend>`, status em `aria-live`, link de e-mail oculto até preparar o retorno e botão de cópia; foco permanece no diálogo até Esc/fechar e retorna ao botão de origem. Axe-core cobre relatório aberto, feedback aberto e feedback preparado em desktop e mobile; verificações assistidas cobrem teclado, foco, retorno e alvos ≥ 44 px.

### A11Y-306 — conteúdo e linguagem simples (checklist)

Checklist aplicado nesta revisão:

- [x] Siglas e jargões explicados na primeira dobra ou no glossário de 22 termos (APL, QL, IOI, IDA, PRONAMP, CNPJ, MEI, SIPAF, PAM, CNPO, territórios, status de APL etc.);
- [x] Textos de ajuda, estados vazios, erros e metadados de exportação com motivo + próximo passo;
- [x] Fontes, período e ressalvas visíveis nos cartões e no selo de versão; PAM marcada como resultados preliminares;
- [x] Unidades e casas decimais consistentes nos textos de leitura executiva, tooltips e tabelas;
- [x] Glossário com termos em linguagem direta e links para `DADOS_E_ORIGENS.md`/`ARQUITETURA_DADOS.md`;
- [x] Status público com versão do dataset, ressalvas, limites de uso e instruções de correção em `docs/STATUS.md` e no diálogo do painel;
- [x] **Aprovação formal do checklist de conteúdo registrada em 16/12/2026** por aprovação do responsável do projeto ([DECISOES.md](DECISOES.md)). O teste de compreensão com 3–5 pessoas **não foi executado** e permanece recomendação de pesquisa futura; a aprovação formal não é resultado de teste empírico.

### A11Y-305 — testes com pessoas (não executado; aceite formal em 16/12/2026)

**Situação:** não houve sessões com participantes nesta entrega e nenhum relatório de barreiras foi produzido. Em 16/12/2026, o responsável do projeto aprovou e aceitou formalmente estas pendências humanas como dispensadas de execução para o aceite da Fase 3, conforme [DECISOES.md](DECISOES.md). Esse aceite é uma decisão de governança do projeto — não é evidência de teste com usuárias/os nem certificação externa de acessibilidade; a recomendação de realizá-los em ciclo futuro permanece.

O protocolo mínimo proposto, mantido como referência para uma rodada futura de pesquisa, é:

1. **3 a 5 participantes**, incluindo pelo menos uma pessoa usuária de leitor de tela (NVDA no Windows), uma pessoa com baixa visão (zoom ≥ 200%) e uma pessoa com mobilidade reduzida ou uso de toque/teclado adaptado;
2. tarefas: encontrar o território com maior oportunidade no Panorama; filtrar Soja temporária na PAM e baixar o recorte; localizar um APL histórico/proposta e um item certificado SIPAF; alternar o tema de Agricultura Familiar; selecionar um município pelo mapa/combobox; abrir o glossário;
3. registrar barreiras, severidade, tempo e conclusão sem ajuda (meta: ≥ 80% de conclusão nas tarefas críticas; primeiro insight ≤ 2 min);
4. corrigir barreiras críticas e publicar relatório de sessões (sem dados pessoais identificáveis) junto de nova execução de `tests/a11y.py` e `tests/a11y_manual.py`.

## 3. Escopo automatizado e limitações

- **Navegador:** somente Chromium/Playwright no CI local. Firefox, Safari/WebKit e leitores de tela reais ainda precisam de verificação manual.
- **Contraste:** axe-core verifica contraste calculado; cores de mapas e estados de foco devem ser conferidos em monitor com alto contraste/grayscale durante a auditoria manual.
- **Movimento:** `prefers-reduced-motion` zera transições/rolagem suave; mapas têm controles explícitos e não dependem de animação.
- **Mapas:** a informação detalhada está na tabela alternativa e no combobox; a camada visual SVG usa cor como reforço, mas todos os valores estão também em texto.
- **Testes com usuárias/os e auditoria manual:** não foram executados. A A11Y-305, a auditoria manual com leitor de tela real e a A11Y-306 foram formalmente aprovadas/aceitas em 16/12/2026 como pendências dispensadas de execução para o aceite do projeto ([DECISOES.md](DECISOES.md)); continuam recomendadas para ciclo futuro com equipe e público-alvo. A automação não substitui essas etapas e o aceite não constitui certificação WCAG plena.

## 4. Como reproduzir

```powershell
node scripts/build_data.mjs --check
node scripts/audit_data.mjs --strict
node scripts/verify_data.mjs
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python tests/smoke.py
python tests/a11y.py
python tests/a11y_manual.py
python tests/perf.py
python tests/links.py
# No Windows, com Chrome local:
# $env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

**Resultado desta entrega (v23):** smoke 40/40; axe-core 26 estados, 0 violações; verificações assistidas 44/44; regressão estendida 66/66; integridade de dados 32/32; performance de laboratório 3/3 cenários aprovados no CI Linux; orçamento inicial 377,4 KB / 137,1 KB gzip. O CI do GitHub Actions executa essas etapas automaticamente. O aceite formal das pendências humanas e as decisões técnicas está em [DECISOES.md](DECISOES.md).

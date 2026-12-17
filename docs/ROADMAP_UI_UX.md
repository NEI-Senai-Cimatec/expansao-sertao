# Roadmap inicial de UI/UX — Painel Expansão CIMATEC Sertão

**Versão:** 1.4 · 17/12/2026

**Escopo:** experiência do painel web estático e da camada de dados que o alimenta.

**Estado atual:** v17 preservada no histórico; v18 (quick wins de UI), v19 (dados versionados, performance e base da Fase 2), v20 (Fase 2 — clareza, fluxo guiado e CI), v21 (Fase 3 — acessibilidade verificável), v22 (Fase 4 — status dos dados, performance de laboratório, design system mínimo, link checker e limpeza de CSS legado) e v23 (primeira entrega da Fase 5 — relatório executivo do recorte, link reproduzível e feedback contextual com privacidade) entregues na branch `main`.

**Aprovações de 16/12/2026:** o responsável do projeto aprovou formalmente as pendências humanas da Fase 3 (auditoria manual com leitor de tela real, A11Y-306 e sessões A11Y-305) e confirmou as decisões técnicas D-004/D-006/D-008. Registro completo, abrangência e limites do aceite em [DECISOES.md](DECISOES.md).

## 1. Norte e princípios

**Missão de UX:** permitir que uma pessoa responda, em poucos minutos, *“onde está a oportunidade, qual é a evidência e qual é o limite dessa leitura?”* — no desktop e no celular.

Princípios de decisão:

1. **Confiança antes de acabamento.** Um número inconsistente destrói mais valor do que uma margem imperfeita. Dados e aliases vêm antes de animações.
2. **Uma ação principal por tela.** A Visão geral leva ao Panorama; cada aba leva a um recorte ou download. Evitar competição entre muitos botões igualmente chamativos.
3. **Hierarquia antes de densidade.** Primeiro a mensagem, depois os indicadores, depois mapas/tabelas e, por fim, metodologia. O detalhe deve estar disponível, não obrigatório.
4. **Mobile de verdade, não desktop encolhido.** Nada de rolagem horizontal da página, texto ilegível ou navegação que ocupa a primeira dobra inteira.
5. **Acessibilidade como requisito.** Meta WCAG 2.2 AA, navegação por teclado, alternativas textuais para mapas, foco visível e respeito a preferências de movimento.
6. **Cada número tem uma história.** Fonte, período, cobertura e ressalvas devem acompanhar o indicador — e não ficar só no rodapé.

## 2. Diagnóstico que orienta o roadmap

### 2.1 Estado anterior (v17)

| Dimensão | Evidência observada | Efeito para o usuário |
| --- | --- | --- |
| Primeira impressão | Visão geral em carrossel automático de 7 s; no desktop, um slide azul de ~450 px de altura com um parágrafo curto; no celular, setas sobrepunham o texto e o slide ocupava quase toda a tela | O visitante não entende o que o painel entrega sem esperar e sem interagir; risco de perder conteúdo por rotação automática |
| Cabeçalho e navegação | Cabeçalho estático de 138 px; barra lateral de 228 px; no celular, botões viravam um bloco de ~214 px e o grupo AF ficava aberto ao sair da seção | Primeira dobra mobile dominada por cabeçalho + navegação; espaço útil reduzido |
| Paleta | Laranja #E84910 era a cor funcional dominante (botão “Limpar filtros”, destaques, mapas, legendas), mas os sites atuais do SENAI CIMATEC e da Universidade usam azul-marinho, azul, ciano e amarelo/ouro | Ruptura com a identidade institucional percebida; branco sobre #E84910 tem contraste 3,89:1 (abaixo de AA para texto normal) |
| Filtros | “Limpar filtros” laranja sempre ativo, mesmo sem recorte; barra virava `position:static` no celular e ocupava várias linhas | Ação primária falsa e perda de acesso rápido ao recorte ao rolar |
| Tabelas no celular | `.tscroll` com `overflow-x:hidden` na maioria das tabelas; fonte reduzida para 10,5 px | Colunas espremidas ou conteúdo cortado; leitura inviável em 390 px |
| Microtipografia | Vários textos de 10,5–11,5 px; `kicker` #b8860b sobre fundo #f2f4f7 = 2,95:1; fonte dos gráficos #7c8aa3 sobre branco = 3,49:1 | Dificuldade de leitura para baixa visão e telas de alta densidade |
| Fluxo | Sem estados explícitos de carregamento/erro, sem filtros ativos visíveis, downloads apenas ao final de páginas longas | Usuário não sabe por que algo mudou, nem onde encontrar a exportação |
| Dados | 209 empreendimentos SIPAF no detalhe vs. 190 no agregado; 3 grafias de território; APLs históricos e proposta misturados | Indicadores de densidade/oportunidade podem estar subestimados ou mal interpretados |

### 2.2 O que a v18 já resolveu

| ID | Entrega | Critério de aceite | Status |
| --- | --- | --- | --- |
| UI-101 | Visão geral estática, sem carrossel automático, com hero, 4 indicadores-chave, 5 caminhos clicáveis, guia de 3 passos e resumo de fontes | Sem rotação automática; CTA principal leva ao Panorama; texto de fontes e períodos visível | Feito |
| UI-102 | Paleta institucional azul-marinho/azul/ciano/ouro | Tokens documentados; CTA e títulos com contraste ≥ 4,5:1; fundos decorativos não usados como texto | Feito (ver [PALETA.md](PALETA.md)) |
| UI-103 | Navegação mobile em rolagem horizontal; grupo AF recolhe ao sair | Em 390 px o cabeçalho tem ~120 px; `aria-expanded` reflete o estado do grupo | Feito |
| UI-104 | Barra de filtros compacta e fixa no mobile; limpar desabilitado sem recorte; contexto em `aria-live` | Barra de ~74 px em 390 px; botão só habilita quando há filtro/recorte ativo | Feito |
| UI-105 | Tabelas com rolagem interna no mobile; KPIs em 2 colunas; cabeçalho compacto; fontes de dados maiores e com mais contraste | Sem overflow horizontal da página em 360–1920 px; tabela PAM rola dentro do cartão em 390 px | Feito |
| UI-106 | Acessibilidade básica: skip link, foco visível, `aria-current`, `role=tooltip`, `aria-label` de região, `prefers-reduced-motion` | Primeiro Tab alcança o skip link; foco se move para `#conteudo`; sem erros de console | Feito |
| UI-107 | Rótulos legíveis para 4 culturas PAM e KPI de produção agrícola com tipo de lavoura explícito | Usuário vê “Algodão herbáceo (em caroço)” e “temporárias/permanentes” no rótulo; JSON original intacto | Feito |

**Evidência da v18:** 41/41 verificações automatizadas aprovadas; 0 erro de console; sem overflow horizontal em 360, 390, 768, 1024, 1440 e 1920 px.

### 2.3 O que a v19 entregou

| ID | Entrega | Evidência |
| --- | --- | --- |
| **D-001 / D-003 / D-005 / D-009** | SIPAF reconciliado e indicadores recalculados; localidade não oficial separada; snapshot bruto + 10 camadas versionadas + ETL determinístico + manifesto com SHA-256/gzip + changelog; rótulos PAM canônicos | `data/CHANGELOG.md`, `data/manifest.json`, `scripts/audit_data.mjs` 32/32, `scripts/verify_data.mjs` |
| **D-002 mitigado / UI-207 parcial** | Status, vintagem e origem primária nos APLs; filtro por status na aba; selo de versão do dataset no rodapé e na Visão geral; PAM marcada como preliminar | QA Playwright: 52/38/1; filtro Propostas = 1; linhas com selos e chips |
| **UI-202** | Chips removíveis para todos os filtros ativos (globais e locais), contador de resultados nos segmentos e limpeza individual; status APL persistido no hash | QA Playwright: remoção de território, município, cultura, busca, status, atividade e CNAE sem afetar os demais filtros |
| **UI-205** | Estados de carregamento com `aria-busy`, erro de rede/hash com “Tentar novamente”, estado vazio de tabela com orientação de próximo passo e retry testado | QA Playwright: rota suspensa, HTTP 500, hash adulterado e recuperação |
| **ENG-401 / ENG-402 (parcial)** | `DATA` fora do HTML; CSS/JS/imagens em `assets/`; carregamento sob demanda por aba via manifesto; orçamento e verificação de peso; `emp-list` fora da Visão geral/PAM/APLs | Visão geral: 318,1 KB / 121,3 KB gzip (antes: 4,73 MB em um arquivo); PAM em contexto novo carrega só core+geo+pam |
| **Acessibilidade (avanço)** | Botões de informação 24×24 px; regiões roláveis alcançáveis por teclado; expansão de bloco SIPAF e estado vazio EMP incluídos no teste | axe-core: 14 estados (7 abas × desktop/mobile) sem violações A/AA testadas |

**Evidência da v19:** 66/66 verificações Playwright; 32/32 de domínio; verificador de integridade/orçamento aprovado. Detalhes em [ARQUITETURA_DADOS.md](ARQUITETURA_DADOS.md).

### 2.4 O que a v20 entregou

| ID | Entrega | Evidência |
| --- | --- | --- |
| **UI-201** | **Leitura executiva dinâmica** em Panorama, PAM, APLs, Agricultura Familiar/PRONAMP e Agroindústrias: manchete, 2–3 frases e três fatos-âncora recalculados com os filtros | Smoke Playwright confirma resumos por aba e mudança em PAM/AF/APL; revisão visual desktop/mobile |
| **UI-203** | **Exportação contextual:** botão “Baixar dados” no topo e no rodapé; cada download gera `.zip` com CSV e `METADADOS.json` (versão do dataset, snapshot, data/hora, recorte, filtros ativos, fonte, observações, colunas, contagem, SHA-256 do CSV e hash do snapshot bruto); nome do arquivo inclui conjunto, recorte e data (`AAAA-MM-DD`) | QA local abre o ZIP com `zipfile`, confere CRC/hashes e metadados; `tests/smoke.py` cobre PAM+filtro |
| **UI-204** | **Agricultura Familiar em abas de temas** (Estabelecimentos, Produção, Certificação, Mecanização, Energia elétrica, Irrigação; PRONAMP sem Certificação), somente um painel ativo, navegação por setas/Home/End, `role=tablist/tab/tabpanel`, tema persistido no hash (`tema=cert`) e restaurado ao recarregar | Smoke Playwright: troca, persistência, PRONAMP sem Certificação; axe zero em estados `tema=cert` |
| **UI-206 (glossário)** | **Glossário de termos** em `<dialog>` nativo, com 22 termos (siglas, indicadores e conceitos), disponível no menu lateral em todas as telas; fecha com ×, Esc ou clique no fundo; lista rolável acessível por teclado | Smoke abre/fecha por Esc; axe zero com o glossário aberto em desktop e mobile |
| **UI-207 (complemento)** | Metadados de download com fonte, versão, status preliminar da PAM, ressalvas de APLs e hash do snapshot | Verificações do ZIP em `tests/smoke.py` e QA estendido |
| **ENG-404 (base)** | Workflow `.github/workflows/ci.yml` com dois jobs: dados (`build --check`, `audit --strict`, `verify`) e smoke Playwright portátil em `tests/smoke.py`; `requirements-dev.txt` fixa a versão do Playwright | 33/33 verificações no smoke local; YAML/CI prontos para push/PR/manual |
| **Acessibilidade (avanço)** | Abas ARIA com teclado, glossário em `<dialog>`, foco e lista rolável; axe-core cobre 16 estados + glossário aberto | 0 violações A/AA nos estados testados |

**Evidência da v20:** smoke portátil 33/33; regressão estendida 66/66; 32/32 de domínio; axe-core 0 violações nos 16 estados principais + glossário aberto; peso inicial 343,6 KB (128,5 KB gzip), dentro do orçamento.

### 2.5 O que a v21 entregou (Fase 3 em andamento)

| ID | Entrega | Evidência |
| --- | --- | --- |
| **A11Y-301** | Auditoria axe-core 4.10.2 versionada com bundle local e licença em `tests/vendor/`; relatório datado e com escopo em `docs/ACESSIBILIDADE.md`; CI ampliado com `tests/a11y.py` e `tests/a11y_manual.py` | **18 estados** (8 recortes × desktop/mobile + glossário aberto nos dois tamanhos), zero violações WCAG 2.0/2.1/2.2 A/AA; regressão estendida 66/66; smoke 33/33 |
| **A11Y-302** | Mapas acessíveis em todas as chamadas de `choropleth()`: SVG com papel/nome, `aria-label` por caminho, resumo textual dinâmico, combobox de município com todos os valores e tabela alternativa com `scope` em `<details>` | `tests/a11y_manual.py`: combobox seleciona município com seta, tabela abre com Enter, cabeçalhos com escopo, nomes presentes; axe zero com a alternativa aberta |
| **A11Y-303** | Alvos móveis de 44 px para navegação, filtros, chips, downloads, abas, ordenação, linhas, barras, zoom e glossário; exceções documentadas: `.info` 32×32 e links inline | **971 controles** mensurados em 8 estados a 390 px; 60 ocorrências nas exceções; axe `target-size` zero |
| **A11Y-304** | Cabeçalhos ordenáveis viram botões nativos com `aria-sort`; linhas clicáveis recebem `tabindex="0"` + Enter/Espaço; barras acionáveis viram `<button>` com `aria-pressed`; rótulos de região e escopos em tabelas | Teclado/Espaço/Enter testados em `tests/a11y_manual.py`; axe zero |
| **A11Y-306 (checklist)** | Checklist de linguagem simples aplicado (22 termos no glossário, textos de erro/vazio com próximo passo, unidades e ressalvas) | Checklist em `docs/ACESSIBILIDADE.md`; aprovação formal e teste de compreensão pendentes |
| **A11Y-305 / auditoria manual** | Protocolo de teste com 3–5 participantes (leitor de tela, baixa visão, mobilidade) documentado | **Não executado** nesta entrega; permanece pendente |

**Evidência da v21:** `tests/a11y.py` 18 estados / 0 violações; `tests/a11y_manual.py` 38/38; smoke 33/33; 32/32 de domínio; peso inicial **353,5 KB (131,0 KB gzip)**, ainda dentro do orçamento; reflow sem overflow em 320, 720 e 390 px.

### 2.6 O que a v22 entregou (Fase 4 em andamento)

| ID | Entrega | Evidência |
| --- | --- | --- |
| **ENG-406** | **Status dos dados e governança:** diálogo nativo “Status dos dados” no menu lateral com versão, data, integridade SHA-256, totais, hash do snapshot, PAM preliminar, cobertura do Censo, composição de APLs, limites de uso e canal de correção; página [STATUS.md](STATUS.md) com o mesmo conteúdo e histórico | Smoke 35/35 (abre, conteúdo e Esc); axe 20 estados inclui status aberto em desktop/mobile; verificações assistidas 40/40 incluem foco/teclado/retorno |
| **ENG-402 (laboratório + otimizações)** | `tests/perf.py` mede FCP/LCP/CLS, long tasks (proxy de TBT), bytes gzip, requisições e camadas em servidor local gzip; cenários desktop e mobile 4G lento com CPU 4×. Otimizações: tabela alternativa do mapa sob demanda, tabelas pesadas após o primeiro frame (`afterPaint`), scroll instantâneo no carregamento/troca de aba, rodapé revelado após `app-ready` (CLS Visão geral mobile 0,2358 → 0), barras flexíveis em 320 px | **3/3 cenários aprovados no CI Linux**; relatório em [PERFORMANCE.md](PERFORMANCE.md). INP e métricas de campo seguem pendentes de RUM |
| **ENG-403** | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) formaliza tokens, tipografia, espaçamento/foco, componentes e estados, padrões de interação e governança de mudanças; prévias versionadas em `docs/img/` | Documento único + tokens únicos em `:root`; regressão coberta por smoke, axe, verificações estruturais e revisão das capturas; linha de base pixel-a-pixel automatizada pendente |
| **ENG-404 (ampliado)** | CI ganhou `tests/links.py` (referências internas), `tests/perf.py`, além de smoke/axe/verificações assistidas e dados; `README.md`, `PERFORMANCE.md` e `STATUS.md` descrevem os comandos e resultados | Workflow verde no CI Linux em `92b50d7` ([execução](https://github.com/NEI-Senai-Cimatec/expansao-sertao/actions/runs/49825824310)); deploy automático do Pages não foi ativado por depender de decisão do projeto |
| **ENG-405 (parcial)** | Removido o CSS morto do carrossel v17 (`.carousel`, `.slide`, `.car-*`, `.dots`, `.car-progress` etc.) e a definição duplicada inicial de tokens; uma única fonte de tokens; relatório de arquitetura atualizado | `styles.css` sem grep de seletores de carrossel; layout/axe/smoke preservados; divisão do JS em módulos e virtualização incremental de tabelas longas permanecem no backlog |
| **Acessibilidade (reauditada)** | Inclusão do status na matriz de acessibilidade; tabela alternativa sob demanda continua operável por Enter/Espaço | axe-core **20 estados, 0 violações**; verificações assistidas **40/40**; 958 controles móveis, 58 exceções documentadas (`.info` 32×32 e links inline) |

**Evidência da v22:** smoke 35/35; regressão estendida 66/66; axe-core 20 estados / 0 violações; verificações assistidas 40/40; performance 3/3 aprovada no CI Linux; links internos OK; 32/32 de domínio; peso inicial **359,1 KB / 132,6 KB gzip**, dentro do orçamento de 400/160 KB; dataset e valores inalterados.

### 2.7 Aprovações formais e encerramento de pendências (16/12/2026)

| Pendência / decisão | O que foi aprovado | Situação das evidências | Efeito no roadmap |
| --- | --- | --- | --- |
| **A11Y-305 + auditoria manual com leitor de tela real** | Aceite formal de dispensa de execução como bloqueio de entrega pelo responsável do projeto | **Não executado:** nenhuma sessão com 3–5 participantes, nenhuma revisão com NVDA/VoiceOver/TalkBack/zoom real; nenhum relatório de barreiras. Evidências continuam sendo as automatizadas (axe-core 20 estados, 0 violações A/AA; verificações assistidas 40/40) | Fase 3 encerrada quanto ao aceite em 16/12/2026; não declarar testes com pessoas realizados nem certificação WCAG plena; auditoria/testes humanos seguem recomendados para ciclo futuro |
| **A11Y-306** | Aprovação formal do checklist de conteúdo pelo responsável do projeto | Checklist aplicado em `docs/ACESSIBILIDADE.md`; teste de compreensão com pessoas **não executado** | Checklist aprovado; teste empírico de compreensão permanece recomendação |
| **D-004 · PAM** | Manter PAM 2025 como preliminar, recorte padrão “Temporária” e “Total” explícito; sem alteração do snapshot | Sem consulta/confirmação externa do IBGE; rótulos preliminares continuam visíveis | Decisão encerrada para `2026.12.15-v1`; atualização futura exige nova base/versão |
| **D-006 · metodologia** | Aprovar pesos/fórmula do IOI, thresholds das leituras, classificação SIPAF como regra do painel e uso de APLs com polo; manter o catálogo de 91 APLs e os valores/ranking publicados; não restringir aos 52 consolidados nesta versão | Sem nova revisão metodológica externa ou validação qualitativa de campo; dados inalterados | Decisão encerrada para esta versão; qualquer mudança futura de pesos/regras exigirá novo registro de decisão e possível nova versão de dados |
| **D-008 · malhas geográficas** | Aceitar como limitação conhecida a proveniência/licença/versionamento das malhas e de `censo.mun` declarados; manter as notas de origem | Sem validação independente, nova licença ou checksum de origem das geometrias | Decisão encerrada por aceite para esta versão; o painel não afirma licenciamento ou proveniência independentemente confirmados |

**Limites do aceite:** INP/CWV de campo via RUM, deploy automático para GitHub Pages, divisão do JS em módulos, virtualização incremental de tabelas longas, baseline visual automatizada, UI-208 e demais iniciativas das Fases 4/5 não fazem parte deste aceite. O registro integral e a natureza de cada aprovação estão em [DECISOES.md](DECISOES.md).

### 2.8 O que a v23 entregou (Fase 5 — primeira entrega)

| Iniciativa | Entrega | Evidência |
| --- | --- | --- |
| **Relatório executivo do recorte / PDF** | Botão “Relatório do recorte” em cada aba, diálogo nativo com aba, recorte, filtros ativos, versão dos dados, data/hora e prévia da leitura executiva; botão **Imprimir / Salvar em PDF** usa `window.print()` e CSS `@media print`; cabeçalho de impressão próprio, somente aba ativa, sem menus/filtros/tabelas extensas/formulários/rodapé | Smoke verifica abertura e modo de impressão; axe-core inclui relatório aberto em desktop/mobile; `tests/a11y_manual.py` testa teclado, foco e Esc |
| **Link reproduzível** | Botão **Copiar link do recorte** dentro do relatório copia a URL atual (hash já codifica território, município, tipo/cultura PAM, tema AF, status APL e filtros); fallback com seleção/cópia manual | Smoke e verificações de teclado; sem coleta de dados pessoais |
| **Feedback no contexto** | Bloco “Esta aba ajudou no seu trabalho?” ao fim de cada aba; diálogo/formulário acessível pergunta `Sim / Em parte / Não`, comentário opcional (≤ 800 caracteres), mostra o contexto que será incluído e prepara um `mailto:` ou texto para copiar — **nenhum envio automático** | Smoke verifica contexto, validação, `mailto:` e ausência de envio; axe-core em `feedback aberto` e `feedback preparado` (desktop/mobile); foco/teclado/Esc em verificações assistidas |
| **Privacidade by design (parcial — sem analytics remoto)** | Documento [PRIVACIDADE.md](PRIVACIDADE.md): minimização, nenhum cookie/beacon/fingerprint, conteúdo controlado pela pessoa, orientação de triagem/retenção e limite do que não foi implementado | Testes confirmam que preparar retorno não navega nem envia rede; nenhuma dependência externa adicionada |
| **Acessibilidade e desempenho** | Novos controles com alvos ≥ 44 px no mobile e foco visível; diálogos nativos com retorno de foco; impressão com contraste preto/branco e sem controles interativos | axe-core 26 estados / 0 violações; verificações assistidas 44/44; 974 controles móveis, 58 exceções documentadas; laboratório revalidado no CI Linux no commit `3becfc8` |

**Evidência da v23:** smoke 41/41; regressão estendida 66/66; axe-core 26 estados / 0 violações; verificações assistidas 44/44; links internos OK; 32/32 de domínio; peso inicial **377,1 KB / 137,1 KB gzip**, dentro do orçamento de 400/160 KB; dataset e valores inalterados em relação a `2026.12.15-v1`.

## 3. Roadmap por fases

As durações são **estimativas relativas** para uma pessoa desenvolvedora com apoio de design/conteúdo; devem ser replanejadas após a Fase 0.

### Fase 0 — Confiança nos dados (pré-requisito, ~1–2 sprints)

Sem isso, o restante do roadmap só embeleza uma base com perguntas abertas. Os achados completos estão em [DADOS_E_ORIGENS.md](DADOS_E_ORIGENS.md).

| ID | Prioridade | Iniciativa | Critério de aceite |
| --- | --- | --- | --- |
| D-001 | P0 | Corrigir os três aliases de território SIPAF e recalcular `nSipafEmp`, `nSipafProd`, IDA, densidade e IOI | 209 empreendimentos reconciliados; `SUM(nSipafEmp) = 209`; ranking e changelog revisados |
| D-002 | P0 | Separar APLs consolidados, históricos e propostas; incluir `ano_referencia`, `status`, `fonte_primaria` | Filtro ou selo de vintagem visível; decidir e documentar se a proposta entra no total principal |
| D-003 | P1 | Resolver `Vale do Rio Gavião` e documentar a ausência de Madre de Deus no Censo | Contagem de municípios reconciliada (417 oficiais; cobertura do Censo explícita) |
| D-004 | P1 | Confirmar vigência da PAM 2025 preliminar e documentar o recorte padrão temporário | Nota de versão e data de referência em todas as telas que usam PAM |
| D-005 | P1 | Publicar pacote de dados (Parquet/CSV/JSON), ETL, dicionário, checksums e changelog | Pipeline reproduzível a partir dos arquivos; app consome dados versionados, não um blob no HTML |
| D-006 | P1 | Validar com responsáveis técnicos pesos do IOI, thresholds de Oportunidades/Desafios, classificação de cadeias SIPAF e proveniência das malhas | Ata/registro de validação e notas metodológicas atualizadas |

**Status em 15/12/2026:** D-001, D-003, D-005 e D-009 entregues na v19; D-002 mitigado por status/vintage e filtro, com a decisão de futuro metodológico em D-006; D-004 parcialmente mitigado por rótulos explícitos; D-006 aguardando validação com os responsáveis técnicos.

**Atualização de 16/12/2026:** D-004, D-006 e D-008 foram confirmados/aprovados e registrados em [DECISOES.md](DECISOES.md). A Fase 0 fica **encerrada para o dataset `2026.12.15-v1`** sem validação externa independente e sem alteração de valores; futuras atualizações de bases, pesos ou licenças exigem novo registro de decisão e versionamento.

### Fase 1 — Quick wins de UI/UX (v18 — **entregue**)

Escopo e critérios na seção 2.2. Próximos ajustes de acabamento dentro da mesma fase:

- revisar textos do hero e dos cards com o time de comunicação;
- testar a paleta com o manual de marca oficial (se houver) e com personas com daltonismo;
- substituir os últimos estilos/hardcodes legados do CSS quando o arquivo for modularizado (Fase 4).

### Fase 2 — Clareza e fluxo guiado (iniciada na v19 · ~2–3 sprints)

**Objetivo:** transformar cada aba em uma sequência “resumo → evidência → detalhe → exportação”, reduzindo esforço de interpretação.

| ID | Prioridade | Iniciativa | Critério de aceite |
| --- | --- | --- | --- |
| UI-201 | P1 | **Resumo executivo no topo de cada aba**: 2–4 frases com o principal achado do recorte e 1–3 números-âncora | Cada aba responde “o que isso significa?” antes de mapas/tabelas; textos revisados e com fonte/período |
| UI-202 | P1 | **Filtros ativos visíveis**: chips removíveis por filtro, contagem de resultados e botão de limpar por contexto | Usuário vê todos os recortes ativos sem abrir os selects; chip remove só o próprio filtro |
| UI-203 | P1 | **Exportação contextual**: ação “Baixar” também no topo, com descrição do recorte e metadados (fonte, período, filtros) | Download inclui um arquivo de metadados ou cabeçalho legível; nomes de arquivo incluem recorte e data |
| UI-204 | P1 | **Simplificar a aba Agricultura Familiar**: transformar a pilha de acordeões em navegação por tema (subabas/segmentos) e manter um único bloco expandido por vez no mobile | Menos rolagem para chegar a Produção, Certificação, Mecanização etc.; posição do tema preservada na URL |
| UI-205 | P1 | **Estados de interface**: carregando, vazio, erro e “sem dado” com mensagens orientadas à ação | Nenhum estado vazio apenas em branco/cinza; todo estado explica o motivo e o próximo passo |
| UI-206 | P1 | **Revisão de linguagem e jargão**: “APL”, “QL”, “IOI”, “IDA”, “PRONAMP” explicados no primeiro uso; tooltips com exemplo de leitura reescritos | Glossário acessível em qualquer tela; teste rápido de compreensão com 3–5 pessoas do público-alvo |
| UI-207 | P2 | **Selo de confiança do dado**: componentes com período, cobertura e “prévia/consolidado”; alertas para APL histórico/proposta | Toda base tem procedência, data e status visíveis; dados marcados como preliminares quando for o caso |
| UI-208 | P2 | **Navegação mais curta**: destacar Panorama e Produção Agrícola; agrupar AF/PRONAMP; âncora persistente da seção | Teste de árvore: 5 participantes encontram “Agroindústrias” e “Certificação SIPAF” em ≤ 2 cliques |

**Status v20:** UI-201, UI-202, UI-203, UI-204 e UI-205 entregues; UI-206 tem o glossário e textos revisados (teste de compreensão com 3–5 pessoas ainda pendente); UI-207 entregue com versão/status/PAM preliminar e metadados de exportação. UI-208 (teste de árvore, ajuste fino de navegação e feedback de usuárias/os) permanece dependente de sessões com pessoas.

**Métrica de saída da fase:** em teste moderado com 5 pessoas, ≥ 80% concluem “encontrar o território com maior oportunidade” e “baixar os dados de um município” sem ajuda; tempo mediano para o primeiro insight ≤ 2 min.

### Fase 3 — Acessibilidade e inclusão (em andamento · v21)

**Objetivo:** passar de “há recursos de acessibilidade” para **conformidade verificável** com WCAG 2.2 AA e uso real por teclado/leitor de tela.

| ID | Prioridade | Iniciativa | Critério de aceite |
| --- | --- | --- | --- |
| A11Y-301 | P1 | Auditoria WCAG 2.2 AA com axe-core + revisão manual (teclado, zoom 200%, reflow 320 px, movimento reduzido) | Zero violações críticas/sérias; relatório versionado com data e escopo |
| A11Y-302 | P1 | **Mapas acessíveis**: cada mapa tem resumo textual, tabela alternativa e seleção de município por combobox/busca; caminhos SVG com nome acessível | Usuário só de teclado/leitor de tela obtém a mesma informação e consegue selecionar município |
| A11Y-303 | P1 | **Alvos de toque e controles**: alvos ≥ 44×44 px no mobile (ou exceção documentada), selects com rótulos persistentes, navegação por chips com foco visível | Medição automatizada e checklist manual; nenhum controle essencial abaixo de 24 px (mínimo 2.5.8) e meta de 44 px |
| A11Y-304 | P1 | **Tabelas e gráficos**: cabeçalhos com escopo, ordem de foco, resumo dos dados, contraste de séries e padrões/legendas quando a cor for o único código | Leitores de tela anunciam cabeçalhos; séries distinguíveis em escala de cinza/daltonismo |
| A11Y-305 | P2 | **Testes com pessoas**: pelo menos 3 participantes com necessidades de acessibilidade (leitor de tela, baixa visão, mobilidade) | Relatório de barreiras priorizado e correções críticas concluídas |
| A11Y-306 | P2 | **Conteúdo e linguagem simples**: revisão de textos para leitura Clara; evitar siglas sem expansão; consistência de unidades e valores | Checklist de conteúdo aprovado; revisão de pelo menos todos os textos de ajuda e erros |

**Status v22 (atualizado em 16/12/2026):** A11Y-301 a A11Y-304 entregues e reauditados (axe-core 20 estados, 0 violações A/AA; verificações assistidas 40/40). Por aprovação formal do responsável do projeto registrada em [DECISOES.md](DECISOES.md), A11Y-305, a auditoria manual com leitor de tela real e A11Y-306 foram **aprovados/aceitos sem execução das etapas humanas**; o checklist de conteúdo está formalmente aprovado. A Fase 3 está **encerrada quanto ao aceite do projeto** em 16/12/2026. O aceite não constitui certificação externa de conformidade WCAG plena nem relatório de testes com pessoas; a recomendação de realizá-los em ciclo futuro permanece registrada.

**Métrica de saída:** zero violações críticas ou sérias em axe; todos os fluxos principais concluídos apenas com teclado; relatório de teste com usuários sem barreira bloqueante.

### Fase 4 — Arquitetura, performance e manutenção (em andamento · v22)

**Problema:** um único arquivo de 4,7 MB mistura dados, estilos, código e imagens; cada ajuste exige manipular uma linha de 4,16 MB; o carregamento inicial paga por tudo antes de a primeira tela aparecer.

| ID | Prioridade | Iniciativa | Critério de aceite |
| --- | --- | --- | --- |
| ENG-401 | P1 | **Separar dados do app**: `data/*.json|csv` versionados; `index.html`/JS carregam só o necessário por aba; build leve | Primeiro carregamento não baixa todas as bases; hash/versão dos dados visível; app continua estático e publicável em GitHub Pages |
| ENG-402 | P1 | **Orçamento de performance**: medir LCP/INP/CLS em mobile 4G; lazy-load de mapas/tabelas e JSON de abas não abertas; cache e compressão | Metas propostas: LCP ≤ 2,5 s no 4G, CLS < 0,1, INP ≤ 200 ms; primeira tela funcional sem esperar as demais bases |
| ENG-403 | P1 | **Design system mínimo**: tokens CSS documentados (cor, tipo, espaçamento, foco) e componentes reutilizáveis (KPI, card, filtro, tabela, badge) | Novos componentes nascem dos tokens; estados documentados; capturas de regressão visual |
| ENG-404 | P2 | **Testes e CI**: smoke Playwright das rotas/filtros/download, validação de dados e link checker em pull requests; deploy automático para GitHub Pages | PR bloqueia com falha de smoke/dados; ambiente publicado versionado e com rollback simples |
| ENG-405 | P2 | **Remover código e CSS legados** de carrossel/abas antigas; padronizar escape, acessibilidade e nomes; quebrar o JS em módulos | Sem estilos mortos evidentes; bundle analisado; documentação de arquitetura para manutenção |
| ENG-406 | P2 | **Observabilidade ética**: página de status do snapshot, changelog de dados, contato de correção | Usuário sabe a data da última atualização e como reportar erro |

**Status v22:** ENG-401 entregue; ENG-402 com orçamento de peso e laboratório aprovados em 3 cenários 4G/desktop (LCP/CLS/TBT/transferência) e otimizações de renderização aplicadas — INP e CWV de campo continuam pendentes de RUM; ENG-403 com design system mínimo documentado e componentes governados por tokens — linha de base visual pixel-a-pixel automatizada pendente; ENG-404 ampliado (dados + links + smoke + axe + verificações assistidas + performance no CI) — deploy automático do Pages depende de decisão do projeto; ENG-405 parcial (tokens duplicados e CSS de carrossel v17 removidos; JS ainda clássico em um arquivo e tabelas longas não são virtualizadas); ENG-406 entregue (diálogo Status dos dados, página `docs/STATUS.md`, changelog e canal de correção).

**Métrica de saída:** orçamento de performance atendido em celular intermediário/4G; pipeline de PR com smoke + auditoria de dados; redução do tempo de manutenção de uma alteração simples de texto/filtro.

### Fase 5 — Evolução de produto (contínua · primeira entrega v23)

- **Analytics de uso com privacidade:** eventos agregados e sem dados pessoais (abas visitadas, downloads por tipo, erros de console), com aviso e opção de não rastrear quando aplicável.
- **Feedback no contexto:** botão “Este número ajudou?” ou formulário curto ao fim de cada seção, com triagem e SLA.
- **Versionamento de bases e relatórios:** comparar anos, gerar PDF executivo do recorte e compartilhar link com estado reproduzível.
- **Expansão de escopo somente após validação:** pecuária nos índices, novos recortes, atualização automática de PAM/CNPJ e séries históricas — cada uma exige decisão metodológica e documentação próprias.
- **Revisão trimestral do roadmap** com base em dados de uso, feedback e dívida técnica.

**Status v23:** entregues o relatório executivo do recorte com impressão/PDF nativo e link reproduzível, o feedback contextual com preparação local de e-mail/cópia e a política de privacidade correspondente. **Não implementados nesta entrega:** analytics remoto (exige aviso, base legal, retenção e opção de não rastrear), comparação entre anos (requer séries históricas versionadas), geração de PDF sem o diálogo do navegador, acompanhamento automatizado de SLA, expansão de indicadores/pecuária e revisão trimestral com dados de uso. O feedback manual permite iniciar a triagem sem criar rastreamento.

## 4. Matriz de priorização

| | **Baixo esforço** | **Alto esforço** |
| --- | --- | --- |
| **Alto impacto** | Feito: v18 (quick wins), D-001/D-003/D-009, UI-201–UI-207, ENG-401, ENG-402 (laboratório + otimizações), ENG-403 (design system mínimo), ENG-404 (CI completo) e ENG-406 na v22; A11Y-301/302/303/304 entregues e A11Y-305/306 aprovados/aceitos formalmente em 16/12/2026 | Próximo (backlog técnico, fora do aceite de 16/12): RUM/INP de campo, divisão do JS em módulos, virtualização incremental, baseline visual automatizada e deploy automático (decisão operacional do projeto) |
| **Médio/baixo impacto** | Feito: UI-207, ajustes de textos/ícones, decisões D-004/D-006/D-008 e, na **v23**, relatório executivo/PDF, link reproduzível e feedback contextual | Analytics remoto/consentimento; comparação anual; PDF direto sem diálogo; SLA automatizado; novos indicadores sem validação; UI-208; recomendações de auditoria manual acessível e testes com pessoas em ciclo futuro |

Itens de “alto esforço” de UI agora podem avançar sobre dados versionados. A metodologia vigente foi aprovada para `2026.12.15-v1`; decisões futuras que alterem o significado dos índices, os pesos ou as regras devem ser objeto de novo registro em [DECISOES.md](DECISOES.md) e, se mudarem números, de nova versão do dataset.

## 5. Métricas de produto e UX

**Baseline técnico medido**

| Métrica | v17 (observado) | v18 (observado) | v19 (observado) | v20 (observado) |
| --- | ---: | ---: | ---: | ---: |
| Altura do cabeçalho no desktop | 138 px | 115 px | 115 px | 115 px |
| Altura do cabeçalho no mobile (390 px) | ~179 px + navegação em bloco de ~214 px | ~120 px + navegação em uma linha rolável | ~120 px + navegação rolável | ~120 px + navegação e glossário em linha própria |
| Overflow horizontal da página em 390 px | sem overflow, mas tabelas cortadas | zero overflow; tabela PAM rola em contêiner interno | zero overflow também com chips ativos | zero overflow com resumos, abas AF, download no topo e glossário |
| Altura da barra de filtros no mobile | várias linhas, estática | ~74 px, sticky | ~74 px sem chips; ~112 px com um chip ativo | idem (inalterada) |
| Carrossel automático | 5 slides, 7 s cada | removido | removido | removido |
| Verificações de fumaça | sem suíte | 41/41 | 66/66 Playwright + 32/32 domínio | 33/33 smoke portátil + 66/66 regressão estendida + 32/32 domínio |
| Peso inicial / entrada | arquivo único de 4,70 MB | arquivo único de 4,73 MB (≈1,05 MB gzip) | 318,1 KB (121,3 KB gzip) | **343,6 KB (128,5 KB gzip)** até a Visão geral |
| Dados carregados ao abrir a Visão geral | 4,16 MB de JSON inline | 4,16 MB de JSON inline | apenas `core` (30,9 KB / 8,6 KB gzip) + manifesto | apenas `core` + manifesto |
| Camadas com hash conferido no cliente | não havia | não havia | 10/10 quando Web Crypto disponível | 10/10 quando Web Crypto disponível |
| Cobertura axe-core (A/AA) | não medida | 14 estados, 0 violações | 14 estados, 0 violações | **16 estados + glossário, 0 violações** |

**Atualização v21 (16/12/2026):** peso inicial **353,5 KB (131,0 KB gzip)**; `tests/smoke.py` **33/33**; `tests/a11y.py` **18 estados, 0 violações** (alternativa do mapa aberta + glossário em desktop/mobile); `tests/a11y_manual.py` **38/38** (reflow 320/720 px em 8 estados, teclado, foco, movimento reduzido); **971 controles** de toque medidos no mobile, 60 ocorrências restritas às exceções documentadas (`.info` 32×32 e links inline); 32/32 de domínio; dataset e valores inalterados.

**Atualização v22 (16/12/2026):** peso inicial **359,1 KB (132,6 KB gzip)**; smoke **35/35**; axe-core **20 estados / 0 violações** (inclui status dos dados); verificações assistidas **40/40**; alvos de toque em 958 controles visíveis no mobile, 58 ocorrências restritas às mesmas exceções documentadas; regressão estendida 66/66; performance de laboratório 3/3 cenários no CI Linux; links internos OK; 32/32 de domínio; CLS mobile da Visão geral 0,2358 → 0,0000.

**Atualização v23 (17/12/2026):** peso inicial **377,1 KB (137,1 KB gzip)**; smoke **41/41**; axe-core **26 estados / 0 violações** (inclui relatório, feedback aberto e feedback preparado em desktop/mobile); verificações assistidas **44/44**; 974 controles visíveis no mobile, 58 exceções documentadas; links internos OK; 32/32 de domínio; performance de laboratório 3/3 cenários no CI; dataset inalterado.

**Metas propostas para as próximas fases** (serão medidas após instrumentação):

- **Tempo até o primeiro insight:** ≤ 2 min (teste moderado) e ≤ 20 s para reconhecer “para que serve” na primeira tela.
- **Sucesso de tarefas-chave:** ≥ 85% para “identificar território prioritário”, “comparar uma cultura”, “baixar dados de um recorte”.
- **Erros de interpretação:** reduzir confusão entre valor temporário e total, e entre APL consolidado e histórico.
- **Acessibilidade:** zero violações críticas/sérias em axe; todos os fluxos por teclado; contraste ≥ 4,5:1 para texto e ≥ 3:1 para componentes/gráficos essenciais.
- **Performance:** orçamento inicial atendido (359,1 KB sem compressão / 132,6 KB gzip; limite do verificador: 400/160 KB); LCP/CLS/TBT proxy de laboratório aprovados no CI. Próxima meta: instrumentar RUM e medir/manter LCP ≤ 2,5 s em 4G mobile, CLS < 0,1 e INP ≤ 200 ms com dados reais de campo.
- **Downloads:** taxa de conclusão ≥ 90% dos cliques em “Baixar dados”; arquivos abrem corretamente no Excel/LibreOffice em pt-BR.
- **Qualidade percebida:** CSAT pós-tarefa ≥ 4/5; pelo menos 70% dos participantes recomendariam a um colega.

## 6. Fora de escopo desta primeira passada

- Alterar pesos do IOI, thresholds das leituras automáticas ou classificar novamente produtos SIPAF.
- Validar/rebaixar novamente as bases externas ou alterar o significado dos índices sem participação dos responsáveis técnicos (as correções de integridade D-001/D-002/D-003/D-009 já estão documentadas no changelog).
- Criar autenticação, backend, banco de dados ou atualização automática.
- Definir identidade visual oficial, logotipo, tipografia licenciada (Gotham/Univers) ou licença do projeto.
- Publicar o painel em um domínio ou ativar GitHub Pages sem decisão do projeto.

## 7. Decisões registradas e encaminhamentos

**Técnicas (aprovadas em 16/12/2026 — [DECISOES.md](DECISOES.md)):**

1. **D-004 / PAM:** manter a PAM 2025 como preliminar, com “Temporária” como recorte padrão e “Total” explícito; sem validação externa nesta versão.
2. **D-006 / metodologia e APLs:** aprovar a regra vigente para `2026.12.15-v1`: pesos/fórmula do IOI, thresholds das leituras, classificação SIPAF como regra do painel e APLs com polo no IOI/IDA; os 91 registros permanecem no catálogo, sem restringir os índices aos 52 consolidados. Nova alteração metodológica exigirá novo registro de decisão.
3. **D-008 / malhas geográficas:** aceitar proveniência, licença e versionamento como limitação conhecida; não há validação independente nem licença nova. O manual de marca oficial e o licenciamento das fontes/malhas continuam sem documento externo — o aceite é de tratamento no painel, não de propriedade intelectual.

**Encaminhamentos operacionais e de pesquisa (não bloqueiam o aceite):**

4. Definir quem comunica a mudança de IOI/IDA já registrada em `2026.12.15-v1` e quais são os usuários prioritários das próximas rodadas de pesquisa (UI-208, testes de compreensão e auditoria manual recomendada).
5. Manter a recomendação de auditoria manual com leitor de tela real, zoom e navegadores adicionais e de testes com pessoas, agora como pesquisa futura e não como condição de entrega da Fase 3.

---

### Próximo ciclo sugerido (2 semanas)

1. Registrar a comunicação da mudança de IOI/IDA/SIPAF aos usuários do painel e planejar uma rodada de pesquisa com usuárias/os prioritárias/os.
2. Instrumentar RUM para INP/Core Web Vitals de campo e decidir sobre deploy automático no GitHub Pages (decisão operacional do projeto).
3. Avançar na dívida técnica da Fase 4: dividir o JS em módulos, virtualizar/incrementar as tabelas mais longas e construir baseline visual pixel-a-pixel no runner Linux.
4. Manter como pesquisa recomendada — sem bloquear a entrega — a auditoria manual com NVDA/VoiceOver/zoom em Chromium/Firefox/Safari, os testes com 3–5 participantes com necessidades de acessibilidade (A11Y-305) e o teste de compreensão do glossário/mensagens (UI-206/UI-208).
5. Na Fase 5, acompanhar os retornos recebidos pelo canal de e-mail (triagem sugerida em até 5 dias úteis, sem rastreamento automático) e, se aprovado, desenhar analytics agregado com consentimento e opção de não rastrear; só então considerar comparação anual e PDF direto.

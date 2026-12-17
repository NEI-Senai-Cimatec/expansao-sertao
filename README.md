# Expansão Sertão · Painel de Inteligência Territorial

Painel territorial do **Projeto Expansão SENAI CIMATEC Sertão** para leitura integrada da agroindústria e da agricultura familiar na Bahia. O projeto reúne produção agrícola, Censo Agropecuário, certificação SIPAF, Arranjos Produtivos Locais (APLs), orgânicos e estabelecimentos agroindustriais.

[Repositório no GitHub](https://github.com/NEI-Senai-Cimatec/expansao-sertao) · [Abrir o painel](index.html) · [Status dos dados](docs/STATUS.md) · [Aprovações e decisões](docs/DECISOES.md) · [Dados e origens](docs/DADOS_E_ORIGENS.md) · [Arquitetura de dados](docs/ARQUITETURA_DADOS.md) · [Roadmap de UI/UX](docs/ROADMAP_UI_UX.md) · [Acessibilidade](docs/ACESSIBILIDADE.md) · [Performance](docs/PERFORMANCE.md) · [Design system](docs/DESIGN_SYSTEM.md) · [Privacidade e feedback](docs/PRIVACIDADE.md) · [Qualidade do conteúdo](docs/QUALIDADE_CONTEUDO.md) · [Paleta](docs/PALETA.md) · [Changelog dos dados](data/CHANGELOG.md)

[![CI — dados e painel](https://github.com/NEI-Senai-Cimatec/expansao-sertao/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/NEI-Senai-Cimatec/expansao-sertao/actions/workflows/ci.yml)

![Prévia da Visão geral do painel em desktop](docs/img/overview-desktop.png)

## Visão geral

O painel ajuda a responder três perguntas: **onde há escala produtiva**, **quem já está organizado** e **onde faltam etapas de beneficiamento ou diferenciação**. É uma ferramenta de diagnóstico e priorização — os índices não são previsões de retorno financeiro.

| Área | O que responde | Principais recursos |
| --- | --- | --- |
| **Panorama & Oportunidades** | Quais territórios combinam escala, lacuna de processamento e base institucional? | Ranking dos 27 Territórios de Identidade, IOI, IDA, Oportunidade de Verticalização, mapa e leitura de oportunidades e desafios |
| **Produção Agrícola** | Quais culturas têm valor, área e especialização em cada município? | PAM 2025 (temporária e permanente), mapas, rankings, tabela por município e Quociente Locacional (QL) |
| **Agricultura familiar e médio produtor rural** | Qual é o público, o que produz e em que condições? | Censo Agropecuário 2017 (total, agricultura familiar e PRONAMP) e Certificação SIPAF 2026 |
| **Arranjos Produtivos Locais** | Onde as cadeias já estão organizadas e quem são os interlocutores? | 91 APLs com status e vintagem, mapa de abrangência, atividades econômicas, municípios e produtos/serviços |
| **Agroindústrias** | Quantos e quais estabelecimentos agroindustriais ativos existem? | Base CNPJ de outubro/2026 por município, CNAE, porte e natureza jurídica, com busca e nota de limpeza |
| **Orgânicos (dentro do Panorama)** | Onde há associações e cooperativas de orgânicos? | 7 organizações do CNPO usadas no componente de Diferenciação do IOI |

Recursos transversais: **leitura executiva dinâmica** no topo de cada aba; filtros por território e município; chips removíveis para todos os filtros ativos; busca por itens/produtos; seleção por mapa, barra ou linha de tabela; estado do recorte no hash da URL; **glossário acessível**; **status dos dados e do painel** com versão, integridade, limites e canal de correção; **mapas com resumo, combobox e tabela alternativa**; foco por teclado em ordenação, linhas e barras; textos de “como interpretar”; download no topo e no rodapé em **ZIP com CSV + `METADADOS.json`**; **relatório executivo do recorte para imprimir/salvar em PDF**, com link reproduzível; **retorno contextual por aba** preparado localmente para envio manual por e-mail; e estados de carregamento, erro e vazio com orientação de próximo passo.

## Como executar

A partir da v19, os dados ficam versionados em `data/` e são carregados por `fetch`, com verificação de integridade. Por isso o painel deve ser servido por **HTTP(S)** — o que já ocorre no GitHub Pages ou em qualquer host estático. Abrir `index.html` diretamente por `file://` mostra um painel explicando como subir um servidor local.

```powershell
# Na raiz do repositório
python -m http.server 8000
# depois abra http://localhost:8000/
```

Não há build, backend ou dependência externa em tempo de execução. Para publicar no GitHub Pages, basta servir a raiz do repositório com `index.html` como entrada. O estado do recorte fica no hash da URL (por exemplo, `#pam?tipo=perm&cult=...`).

### Testes e CI

O workflow [.github/workflows/ci.yml](.github/workflows/ci.yml) roda em `push`, pull request e manualmente:

1. `node scripts/build_data.mjs --check`, `node scripts/audit_data.mjs --strict` e `node scripts/verify_data.mjs`;
2. um smoke Playwright portátil em [tests/smoke.py](tests/smoke.py), que sobe um servidor HTTP local e testa desktop e mobile;
3. auditoria axe-core 4.10.2 em [tests/a11y.py](tests/a11y.py), verificações assistidas de teclado, reflow e alvos de toque em [tests/a11y_manual.py](tests/a11y_manual.py) e orçamento de performance em laboratório em [tests/perf.py](tests/perf.py). Relatórios: [ACESSIBILIDADE.md](docs/ACESSIBILIDADE.md) e [PERFORMANCE.md](docs/PERFORMANCE.md);
4. link checker offline em [tests/links.py](tests/links.py) para documentação, index e imagens.

Para repetir localmente:

```powershell
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python tests/smoke.py
python tests/a11y.py
python tests/a11y_manual.py
python tests/perf.py
python tests/links.py

# Opcional no Windows: usar o Chrome já instalado em vez do Chromium do Playwright
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
python tests/smoke.py
```

## Arquitetura de dados, rastreabilidade e performance

O plano e as decisões estão em [docs/ARQUITETURA_DADOS.md](docs/ARQUITETURA_DADOS.md). Em resumo:

```text
data/raw/snapshot-2026-12-15.json        snapshot bruto imutável (4,2 MB)
        │
        ▼  scripts/build_data.mjs         ETL determinístico, sem dependências
data/curated/v1/                         10 camadas JSON (core, geo, apls, sipaf, pam,
                                         censo, organicos, panorama, emp-core, emp-list)
data/manifest.json                        versão, SHA-256, bytes, gzipBytes, decisões e tabs
        │
        ▼  assets/data-loader.js          fetch sob demanda + cache + SHA-256 no cliente
assets/app.js  +  assets/styles.css  +  index.html
```

- **Rastreabilidade:** o snapshot bruto é a cópia fiel do `DATA` da v18; as camadas curadas são derivadas dele por `scripts/build_data.mjs`. O manifesto registra SHA-256, tamanho, gzip, versão, decisões de curadoria e dependências de cada aba; `data/CHANGELOG.md` explica as correções.
- **Integridade:** cada camada tem o SHA-256 conferido no navegador com Web Crypto (quando disponível). Se o arquivo não corresponder ao manifesto, o app bloqueia a renderização daquela aba e mostra um erro com “Tentar novamente”.
- **Performance:** a Visão geral carrega apenas `manifest.json` + `core.json` (8,6 KB gzip de dados). Cada aba carrega somente suas dependências; a lista nominal de 11.913 CNPJs (`emp-list`, 1,1 MB) só é baixada em Agroindústrias ou no download completo.
- **Peso inicial:** **377,1 KB sem compressão / 137,1 KB em gzip**. Na v18, o arquivo único tinha 4,73 MB (≈1,05 MB em gzip): redução de ~92% no peso bruto e ~87% no peso comprimido. O orçamento é verificado por `scripts/verify_data.mjs` (≤ 400 KB sem compressão, ≤ 160 KB em gzip).
- **Pipeline reproduzível:** `node scripts/build_data.mjs` regenera camadas, referências e manifesto; `node scripts/build_data.mjs --check` falha se os arquivos em disco divergirem do build.
- **Manutenção:** CSS, JavaScript, logotipos e dados saíram do HTML único para `assets/` e `data/`. O logotipo principal foi servido em WebP (30 KB) com fallback PNG, sem alteração de cor. O JavaScript continua sem bundler e sem dependências externas.

### Camadas e dependências

| Camada | Conteúdo | Usada por |
| --- | --- | --- |
| `core` | listas oficiais, de-para territorial e sumário pré-agregado | todas as telas / Visão geral |
| `geo` | `bounds`, malhas municipais e territoriais, índice de mapa | qualquer aba de dados |
| `apls` | APLs curados (status, vintagem, localidades não oficiais) | APLs / Panorama |
| `sipaf` | produtos certificados SIPAF com territórios canônicos | AF/PRONAMP / Panorama |
| `pam` | PAM 2025 temporária e permanente com rótulos canônicos | PAM / Panorama |
| `censo` | Censo Agropecuário 2017 por município e recorte | AF/PRONAMP / Panorama |
| `organicos` | associações e cooperativas do CNPO | Panorama |
| `panorama` | agregados territoriais reconciliados e `munPam` | Panorama |
| `emp-core` | metadados, CNAEs e agregados do CNPJ (sem a lista nominal) | Agroindústrias / Panorama |
| `emp-list` | lista nominal dos estabelecimentos ativos | somente Agroindústrias ou download completo |

## Dados utilizados e origem

A referência completa de campos, fórmulas, volumes e limitações está em [docs/DADOS_E_ORIGENS.md](docs/DADOS_E_ORIGENS.md).

| Base | Origem declarada | Período | Referência atual |
| --- | --- | --- | --- |
| **APLs** | Observatório APL / Governo Federal; BNDES, UFBA e RedeSist; estudos acadêmicos e imprensa | 2022; 2008–2009; RAIS 2010; outras referências | 91 APLs: 52 consolidados, 38 históricos e 1 proposta; 44 com plano declarado; 246 municípios oficiais abrangidos |
| **SIPAF** | Secretaria de Desenvolvimento Rural da Bahia (SDR-BA) | 2026 | 2.550 registros produto × empreendimento; 209 empreendimentos em 111 municípios |
| **PAM** | IBGE — Pesquisa Agrícola Municipal | 2025, resultados preliminares | Temporárias: R$ 34,6 bi; permanentes: R$ 21,6 bi; total: **R$ 56,2 bi** |
| **Censo Agropecuário** | IBGE — SIDRA (tabelas 6778, 6897, 6872 e 6857) e cadastro de endereços | 2017 | 762.848 estabelecimentos; 593.411 de agricultura familiar; 168.943 PRONAMP; 416 municípios (sem Madre de Deus) |
| **Orgânicos** | MAPA — Cadastro Nacional de Produtores Orgânicos (CNPO), associações e cooperativas | 2025 | 7 organizações em 6 territórios |
| **Agroindústrias** | Receita Federal — dados abertos do CNPJ, conceito restrito de Favro e Alves (2020) | outubro/2026 | 11.913 estabelecimentos ativos em 411 municípios |
| **Territórios de Identidade** | SEI e SDR-BA (Lei nº 13.214/2014) | vigente | 27 territórios e 417 municípios oficiais |

As origens são as **declaradas no snapshot**; não houve download e validação independente das bases externas nesta entrega.

### Correções desta versão (dataset `2026.12.15-v1`)

- **D-001 · SIPAF reconciliado:** três grafias de território foram normalizadas (`Semi-Árido Nordeste II`, `Médio Rio das Contas` e `Metropolitana de Salvador`) e os agregados territoriais foram recalculados. `nSipafEmp` foi de 190 para **209**; `nSipafProd`, de 2.344 para **2.550**. Três territórios mudaram de IOI/IDA: Semiárido Nordeste II (37,1 → 46,0; 15º → 11º), Metropolitano de Salvador (14,4 → 19,2; 25º → 24º) e Médio Rio de Contas (36,9 → 38,5; 16º → 15º). O top 9 e os pesos do IOI não mudaram.
- **D-002 · APLs com status e vintagem:** cada registro agora tem `status` (`consolidado`, `historico` ou `proposta`), `anoReferencia`/`vintageLabel`, `fontePrimaria` e `municipiosNaoOficiais`. A aba APLs tem filtro por status e selos visíveis. O catálogo principal mantém os 91 registros; a proposta “Mamona para biodiesel” continua sinalizada e sem município-polo. Pela decisão D-006 registrada em 16/12/2026, a regra vigente foi aprovada para esta versão e os índices **não** foram restringidos aos 52 consolidados ([DECISOES.md](docs/DECISOES.md)).
- **D-003 · localidade não oficial:** `Vale do Rio Gavião` saiu de `municipiosLista` e foi para `municipiosNaoOficiais` no APL “Derivados de Cana-de-Açúcar”. Continua visível e auditável, mas não entra no mapa nem na contagem oficial: 247 → **246 municípios oficiais abrangidos**.
- **D-004 · PAM:** a condição de resultados preliminares está destacada na Visão geral, na aba PAM e nos rótulos; o recorte padrão continua “Temporária” e o total (temporárias + permanentes) é R$ 56,2 bi. A decisão registrada em 16/12/2026 mantém a PAM 2025 como preliminar e o tratamento atual, **sem** confirmação externa do IBGE ([DECISOES.md](docs/DECISOES.md)).
- **D-009 · rótulos PAM:** os quatro nomes de cultura truncados na origem foram corrigidos nas camadas curadas; o bruto preserva o texto original. A equivalência está em `data/reference/crop-labels.json`.
- **D-007 · dados versionados:** o `DATA` embutido no HTML foi substituído por camadas JSON versionadas, pipeline ETL determinístico, manifesto com checksums e changelog de dados. O HTML deixou de ser a única fonte.

### Limites conhecidos e decisões registradas

- O **Censo 2017 não tem Madre de Deus** (416/417 municípios); o painel marca o município como sem dado e não imputa valores.
- **APLs históricos e a proposta** continuam no catálogo “Todos”, agora visíveis e filtráveis. Pela decisão D-006 aprovada em 16/12/2026, o IOI segue usando os APLs com polo, os pesos e thresholds vigentes foram aprovados para esta versão e os índices não foram restringidos a consolidados; nova revisão metodológica exigirá novo registro de decisão.
- A **PAM 2025 é declarada preliminar**; a decisão D-004 registrada em 16/12/2026 mantém esse tratamento e o recorte padrão “Temporária”, sem atualização nem confronto com publicação externa.
- As **fontes primárias e as malhas geográficas** não têm validação independente nem licença registrada no repositório. A decisão D-008 registrada em 16/12/2026 aceita essa limitação como conhecida para esta versão, sem nova confirmação externa de proveniência ou licenciamento de geometrias e `censo.mun`.
- A **classificação das cadeias SIPAF** (processado / in natura / não alimentício) é uma regra do painel, não um campo oficial do SIPAF.

## Roadmap: o que foi entregue até aqui

O roadmap detalhado, com IDs, critérios de aceite e métricas, está em [docs/ROADMAP_UI_UX.md](docs/ROADMAP_UI_UX.md).

| Frente | Entregas | Estado |
| --- | --- | --- |
| **Fase 0 · dados** | D-001 SIPAF, D-002 status/vintagem de APLs, D-003 localidade não oficial, D-005 dados/ETL/manifesto/checksums/changelog, D-009 rótulos PAM | **Encerrada para `2026.12.15-v1`:** D-004, D-006 e D-008 foram aprovados/aceitos em 16/12/2026 ([DECISOES.md](docs/DECISOES.md)); não houve validação externa independente e nenhum valor foi alterado |
| **Fase 1 · UI** | Visão geral estática, paleta institucional, navegação e filtros mobile, tabelas, acessibilidade básica | Entregue na v18 |
| **Fase 2 · fluxo guiado** | **v20:** UI-201 leitura executiva dinâmica em todas as abas; UI-203 download no topo + pacote ZIP com CSV e metadados do recorte; UI-204 Agricultura Familiar em abas de temas com URL persistente e teclado; UI-206 glossário dialog acessível; UI-207 selo de versão, status/vintagem e PAM preliminar. **v19:** UI-202 chips de filtros ativos; UI-205 carregamento/erro/retry/estado vazio | Funcionalidades entregues; UI-208 (teste de árvore com pessoas e ajuste fino de navegação) permanece no backlog de pesquisa. O teste de compreensão de UI-206 não foi executado; a aprovação formal de conteúdo e o aceite das pendências humanas da Fase 3 estão em [DECISOES.md](docs/DECISOES.md) |
| **Fase 3 · acessibilidade** | **v21:** mapas com resumo dinâmico + combobox + tabela alternativa sob demanda; ordenação de tabela, linhas e barras por teclado; alvos móveis de 44 px com exceções documentadas; axe-core versionado; verificações assistidas; relatório em `docs/ACESSIBILIDADE.md`. **v22:** auditoria ampliada para 20 estados (inclui status dos dados), 40/40 verificações assistidas. v19/v20: abas ARIA, glossário em diálogo nativo | **Encerrada por aceite do responsável em 16/12/2026** ([DECISOES.md](docs/DECISOES.md)): A11Y-305/306 e a auditoria manual com leitor de tela real foram formalmente aprovados/aceitos **sem execução das etapas humanas**; não há certificação externa de conformidade WCAG plena. As recomendações de auditoria manual e testes com pessoas seguem para ciclos futuros |
| **Fase 4 · arquitetura, performance e manutenção** | **v22:** ENG-406 status dos dados no painel + `docs/STATUS.md`; ENG-402 orçamento de performance em laboratório (`tests/perf.py`) e otimizações (tabela alternativa e tabelas pesadas sob demanda, scroll instantâneo, CLS do rodapé zerado); ENG-403 [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md); ENG-404 link checker + performance no CI; ENG-405 remoção de tokens duplicados e CSS morto de carrossel; ENG-401 mantido | Avanço forte; RUM/INP de campo, deploy automático do Pages (decisão do projeto), divisão do JS em módulos, virtualização incremental de tabelas longas e linha de base visual automatizada permanecem no backlog |
| **Fase 5 · evolução de produto** | **v23 (primeira entrega):** relatório executivo do recorte com modo de impressão/PDF e cabeçalho de contexto; copiar link reproduzível; feedback contextual por aba com formulário acessível, `mailto:` e cópia local sem envio automático; política em `docs/PRIVACIDADE.md`; filtragem de AI Slop no texto renderizado em [QUALIDADE_CONTEUDO.md](docs/QUALIDADE_CONTEUDO.md), incluindo a correção da participação da Bacia do Rio Grande (0% → 40%) | Entregue relatório/link/feedback. Analytics remoto com consentimento, comparação entre anos, geração de PDF sem diálogo do navegador, SLA automatizado e expansão de escopo seguem no backlog contínuo |

## Estrutura do repositório

```text
.
├── index.html                         # entrada estática (HTML sem dados embutidos)
├── assets/
│   ├── styles.css                     # estilos (v18–v23; tokens únicos e CSS legado de carrossel removido)
│   ├── data-loader.js                 # manifesto, fetch sob demanda, cache, SHA-256
│   ├── app.js                         # painel, inicializadores de camada e estados
│   └── img/                           # logo-expansao.webp/.png, logo-cimatec.png
├── data/
│   ├── raw/snapshot-2026-12-15.json   # snapshot bruto imutável (4,2 MB)
│   ├── curated/v1/                    # 10 camadas JSON de runtime
│   ├── reference/                     # aliases territoriais, rótulos PAM, status APL
│   ├── manifest.json                  # versão, hashes, bytes, gzip, dependências
│   └── CHANGELOG.md
├── scripts/
│   ├── build_data.mjs                 # ETL determinístico (--check)
│   ├── audit_data.mjs                 # 32 verificações de domínio (--strict)
│   └── verify_data.mjs                # hashes, build, dependências e orçamento
├── docs/
│   ├── ARQUITETURA_DADOS.md
│   ├── DADOS_E_ORIGENS.md
│   ├── ROADMAP_UI_UX.md
│   ├── ACESSIBILIDADE.md                # auditoria, decisões e protocolo A11Y-305
│   ├── PERFORMANCE.md                  # método, otimizações e orçamento de laboratório
│   ├── STATUS.md                       # página de status do snapshot e canal de correção
│   ├── DECISOES.md                     # registro de aprovações humanas e decisões técnicas (16/12/2026)
│   ├── DESIGN_SYSTEM.md                # tokens, componentes e governança de UI
│   ├── PRIVACIDADE.md                  # relatório, feedback, retenção e limites de coleta
│   ├── QUALIDADE_CONTEUDO.md           # filtragem de AI Slop no texto renderizado e achados
│   ├── PALETA.md
│   └── img/                           # prévias da v23
├── tests/
│   ├── smoke.py                        # smoke portátil (Playwright)
│   ├── a11y.py                         # auditoria axe-core WCAG A/AA
│   ├── a11y_manual.py                  # checagens assistidas de teclado/reflow/alvos
│   ├── perf.py                         # LCP/CLS/TBT/transferência em laboratório
│   ├── links.py                        # link checker offline de docs e index.html
│   └── vendor/                         # axe-core 4.10.2 + licença MPL-2.0
├── .github/workflows/ci.yml           # dados + links + smoke + a11y + perf em push/PR/manual
├── requirements-dev.txt               # dependência apenas de CI/testes
├── README.md
└── .gitignore
```

## Validação

- `node scripts/build_data.mjs --check`: **14 arquivos** (10 camadas, 3 referências e manifesto) reproduzidos de forma determinística.
- `node scripts/audit_data.mjs --strict`: **32/32** verificações de domínio (SIPAF 209/209 e 2.550/2.550, IOI reproduzido nos 27 territórios, APLs 52/38/1, 246 municípios, PAM, Censo, CNPJ, orgânicos).
- `node scripts/verify_data.mjs`: hashes/bytes/gzip de **10/10 camadas**, snapshot bruto, referências, dependências de runtime, ETL determinístico e orçamento de performance — todas as verificações aprovadas.
- **Playwright — smoke portátil (`tests/smoke.py`):** **41/41** verificações, incluindo leituras executivas, chips, download ZIP/`METADADOS.json`, abas de temas da AF com persistência, glossário, status dos dados, relatório do recorte, modo de impressão, feedback preparado localmente, deep link e mobile 390.
- **Playwright — regressão estendida local:** **66/66** verificações (carregamento sob demanda, deep links, filtros, mapas/tabelas, download completo, estados de carregamento/erro/hash, teclado, viewports 360–1920), sem erros de console.
- **axe-core 4.10.2 (`tests/a11y.py`):** **26 estados** (8 recortes de aba × desktop/mobile + glossário, status, relatório do recorte e feedback aberto/preparado nos dois tamanhos), com a tabela alternativa do mapa aberta, zero violações nas regras WCAG 2.0/2.1/2.2 A/AA. Não substitui a auditoria manual com leitor de tela.
- **Verificações assistidas (`tests/a11y_manual.py`):** **44/44** aprovadas: reflow 320/720 px, skip link, teclado no mapa/tabela/gráficos/abas/glossário/status/relatório/feedback, movimento reduzido e alvos de toque. No mobile (390 px), 974 controles visíveis mensurados; abaixo de 44 px só as exceções documentadas (botões `.info` 32×32 e links inline).
- **Performance de laboratório (`tests/perf.py`):** 3 cenários (desktop PAM, mobile 4G Visão geral e PAM) aprovados no CI Linux nos limites de LCP, CLS, TBT proxy, transferência gzip e camadas; detalhes em [PERFORMANCE.md](docs/PERFORMANCE.md). INP e métricas de campo seguem pendentes de RUM.
- **Links internos (`tests/links.py`):** documentação e `index.html` sem referências locais ausentes.
- **GitHub Actions:** o workflow `CI — dados e painel` executou com sucesso os dois jobs, links, smoke, axe-core, verificações assistidas e performance no commit `3becfc8` ([execução](https://github.com/NEI-Senai-Cimatec/expansao-sertao/actions/runs/50092159832)).
- **Peso inicial:** 359,1 KB sem compressão / 132,6 KB em gzip (orçamento: 400 KB / 160 KB). Camadas em `data/curated/v1` somam ≈3,69 MB (≈690 KB gzip), mas só são baixadas sob demanda.
- Prévias v23: [Visão geral desktop](docs/img/overview-desktop.png), [Visão geral mobile](docs/img/overview-mobile.png), [Panorama desktop](docs/img/panorama-desktop.png), [Panorama mobile](docs/img/panorama-mobile.png), [Produção Agrícola](docs/img/pam-desktop.png), [APLs com status/vintagem](docs/img/apls-desktop.png), [Agricultura Familiar com abas de temas](docs/img/af-desktop.png), [Glossário](docs/img/glossary-desktop.png), [Mapa com alternativa acessível](docs/img/mapa-acessivel.png), [Status dos dados](docs/img/status-dados.png), [Relatório do recorte](docs/img/relatorio-recorte.png) e [Retorno sobre a aba](docs/img/feedback-retorno.png).

## Autoria e licença

Créditos declarados no rodapé do painel: **Núcleo de Economia Industrial | SENAI CIMATEC**; responsável técnico **Mabel Diz Marques Mota**; curadores **Yuri Dantas, Raphael Oliveira e Felipe Figueiroa**; contato `cimatec-ecoindustrial@fieb.org.br`.

Não há arquivo de licença neste repositório. A definição de licença de uso do painel e dos dados derivados deve ser feita pelos responsáveis do projeto, observadas as condições das fontes originais.

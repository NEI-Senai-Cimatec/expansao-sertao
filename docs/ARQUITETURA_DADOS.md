# Plano e arquitetura de dados, rastreabilidade e performance

**Status:** executado na v19 (dados e performance) e ampliado nas v20 (Fase 2 e CI), v21 (Fase 3 — acessibilidade), v22 (Fase 4 — manutenção, performance, status e design system) e v23 (Fase 5 — relatório, feedback e privacidade) — plano escrito antes da implementação; resultados medidos nas seções 9 a 14
**Data:** 15/12/2026
**Referências:** [ROADMAP_UI_UX.md](ROADMAP_UI_UX.md) (Fases 0, 2 e 4), [DADOS_E_ORIGENS.md](DADOS_E_ORIGENS.md), [PALETA.md](PALETA.md)

> Este documento foi escrito **antes** das alterações de código. Ele define o plano e a arquitetura que orientam a implementação das camadas de dados, do pipeline de rastreabilidade e do carregamento sob demanda. Os resultados medidos ao final ficam registrados na seção 9 e no [README](../README.md).

## 1. Contexto e problema

O snapshot v17/v18 tem 4,7 MB em um único `index.html`: 4,16 MB são o objeto `DATA` em uma única linha; o restante é CSS, JavaScript, marcação e logotipos em base64. Toda a base é baixada, interpretada e mantida em memória mesmo quando a pessoa só abre a Visão geral. Além disso:

- não há arquivos de dados inspecionáveis fora do HTML, nem ETL reproduzível, manifesto ou checksum;
- inconsistências conhecidas (SIPAF fora do agregado territorial, APLs de épocas diferentes, município não oficial em APL) não têm lugar claro para correção versionada;
- os downloads completos e a atualização de dados dependem de manipular uma linha de 4 MB;
- o carregamento é síncrono e não oferece estados de carregamento/erro.

**Objetivo:** ter no repositório os dados que formam a análise, com rastreabilidade de ponta a ponta, correções explícitas e um runtime que carregue apenas o necessário para a tela atual.

**Restrições:** continuar estático (sem backend/banco), publicável no GitHub Pages; não alterar pesos do IOI ou regras metodológicas sem decisão registrada; preservar a paleta e os componentes aprovados em [PALETA.md](PALETA.md); não introduzir dependências de runtime externas.

## 2. Decisões de arquitetura (resumo)

| ID | Decisão | Justificativa |
| --- | --- | --- |
| ADR-01 | **Snapshot bruto imutável** em `data/raw/` + camadas curadas versionadas em `data/curated/v1/` | Separa o que foi recebido do que foi normalizado; qualquer número pode ser rastreado até o bruto. |
| ADR-02 | **Pipeline determinístico em Node.js sem dependências externas** (`scripts/build_data.mjs`) | Reprodutível em qualquer máquina com Node; gera camadas, sumário e manifesto com hashes. |
| ADR-03 | **Manifesto como contrato** (`data/manifest.json`) | Lista arquivos, SHA-256, tamanhos, versão, decisões de curadoria e dependências de cada aba. O app não hardcoda caminhos de versão. |
| ADR-04 | **Camadas por domínio e por custo** (`core`, `geo`, `apls`, `sipaf`, `pam`, `censo`, `organicos`, `panorama`, `emp-core`, `emp-list`) | A Visão geral carrega só `core`; cada aba carrega o mínimo necessário; a lista pesada de CNPJ só é buscada ao abrir Agroindústrias. |
| ADR-05 | **Carregamento sob demanda via `fetch` + `Promise` cacheada** (`assets/data-loader.js`) | Sem bundler e sem servidor de aplicação; funciona em GitHub Pages e em servidor local. Requer HTTP(S), documentado no README. |
| ADR-06 | **Integridade verificada no cliente** com Web Crypto (quando disponível) | O loader compara o SHA-256 de cada camada com o manifesto; divergência vira erro visível, não dado silenciosamente trocado. |
| ADR-07 | **Correções de dados explícitas e testadas no ETL**, não em tempo de renderização | Aliases SIPAF, status/vintagem de APLs, localidade não oficial e rótulos de culturas são resolvidos uma vez; o bruto permanece. O changelog explica o antes/depois. |
| ADR-08 | **Frontend separado em `assets/`** (`styles.css`, `data-loader.js`, `app.js`, imagens) | Cache do navegador, HTML pequeno, manutenção sem editar um blob de 4 MB, caminho livre para code splitting futuro. |
| ADR-09 | **Fallback acessível e observável** | Estados de carregando, vazio e erro explicam causa e próximo passo; foco, contraste e semântica seguem a paleta e o roadmap. |
| ADR-10 | **Sem quebra de contrato analítico** | Pesos do IOI e thresholds de Oportunidades/Desafios permanecem os da v18. A única mudança de resultado é a reconciliação SIPAF documentada (D-001). |

## 3. Arquitetura em camadas

```text
data/raw/snapshot-2026-12-15.json        (imutável; cópia fiel do DATA v17)
            │
            ▼
scripts/build_data.mjs                  (ETL determinístico, validações e reconciliações)
            │
            ├── data/curated/v1/core.json         ─┐
            ├── data/curated/v1/geo.json           │
            ├── data/curated/v1/apls.json          │
            ├── data/curated/v1/sipaf.json         │
            ├── data/curated/v1/pam.json           ├─► assets/data-loader.js
            ├── data/curated/v1/censo.json         │      (fetch + cache + SHA-256)
            ├── data/curated/v1/organicos.json     │              │
            ├── data/curated/v1/panorama.json      │              ▼
            ├── data/curated/v1/emp-core.json      │      assets/app.js
            └── data/curated/v1/emp-list.json      ┘      (index.html + styles.css)
            │
            └── data/manifest.json  ◄── hashes, bytes, versão, dependências e decisões
```

Fluxo de uma requisição:

1. O navegador baixa `index.html`, `assets/styles.css`, `assets/data-loader.js`, `assets/app.js` e as imagens de marca.
2. O app busca `data/manifest.json` e carrega somente a camada `core` para renderizar a Visão geral (hero, indicadores-chave, caminhos e fontes).
3. Ao abrir uma aba de dados, `switchTab()` consulta `manifest.runtime.tabs[aba]` e chama `ensureLayers(ids)`. Se a aba já foi carregada, nada é buscado de novo.
4. Cada camada é baixada uma única vez (Promise cacheada), mesclada em `DATA` e passa pelo inicializador correspondente (`initCore`, `initGeo`, `initPam`, `initSipaf`, `initCenso`, `initEmp`).
5. Enquanto carrega, a seção mostra um painel de carregamento com `aria-busy`. Em falha de rede, hash ou formato, mostra erro acionável com botão “Tentar novamente”.
6. O download completo da Visão geral carrega todas as camadas **somente no clique**, com feedback de carregamento.

### 3.1 Camadas e dependências

| Camada | Conteúdo (chaves de `DATA`) | Usada por | Carregamento |
| --- | --- | --- | --- |
| `core` | `municipiosOficiais`, `territoriosList`, `municipioTerritorio`, `municipioCodigo`, `summary` (agregados da Visão geral, inclusive totais PAM) | Todas as telas; primeira dobra | Sempre no boot |
| `geo` | `bounds`, `municipiosGeo`, `terrGeo`, `municipioIndex` | Mapas de todas as abas de dados | 1ª aba de dados |
| `apls` | `apls` curado (com `status`, `anoReferencia`, `municipiosNaoOficiais`) | APLs; Panorama | Aba APLs / Panorama |
| `sipaf` | `sipaf` com territórios canônicos | Certificação SIPAF; Panorama | Aba AF/PRONAMP / Panorama |
| `pam` | `pam` (temporárias) + `pamPerm` (permanentes), com rótulos canônicos | PAM; QL; IOI; Panorama | Aba PAM / Panorama |
| `censo` | `censo` (`t`, `ba`, `mun`, `fonte`) | AF/PRONAMP; mecanização no Panorama | Aba AF/PRONAMP / Panorama |
| `organicos` | `organicos` | Bloco de orgânicos; IOI | Panorama |
| `panorama` | `territorioAgg` reconciliado, `munPam` | Ranking, mapa e leitura do Panorama | Aba Panorama |
| `emp-core` | `emp` sem `list`: `segs`, `nat`, `porte`, `cnae`, `agg`, `ref`, `total`, `restrito`, `resumo` | KPIs/mapa/atividade de Agroindústrias; cruzamentos do Panorama | Aba EMP / Panorama |
| `emp-list` | `emp.list` (11.913 CNPJs) | Tabela nominal de Agroindústrias e exportação CSV | Somente aba EMP ou download completo |

**Dependências declaradas no manifesto:**

- `sobre`: `core`
- `panorama`: `geo`, `panorama`, `apls`, `sipaf`, `pam`, `censo`, `organicos`, `emp-core`
- `pam`: `geo`, `pam`
- `apls`: `geo`, `apls`
- `sipaf`: `geo`, `sipaf`, `censo`
- `emp`: `geo`, `emp-core`, `emp-list`
- download completo: todas as camadas

## 4. Estratégia de rastreabilidade

1. **Snapshot bruto imutável:** `data/raw/snapshot-2026-12-15.json` guarda exatamente o JSON que estava embutido no `index.html` que originou a v17/v18. O manifesto registra o SHA-256 e o tamanho do arquivo bruto.
2. **Curadoria versionada:** as saídas ficam em `data/curated/v1/`. Mudanças futuras de curadoria criam `v2/` (ou novo datasetVersion) e entram em `data/CHANGELOG.md`; nunca sobrescrevem silenciosamente a versão anterior.
3. **Manifesto:** `data/manifest.json` descreve versão, data de geração, arquivo bruto, hashes SHA-256 (novo e gzip), bytes, número de registros por camada, dependências de runtime e decisões de transformação. O ETL só considera a execução bem-sucedida se os hashes gravados corresponderem aos arquivos.
4. **Pipeline determinístico:** `node scripts/build_data.mjs` recria as camadas a partir do bruto, sem rede e sem dependências. `--check` compara os arquivos gerados com os versionados e falha se houver divergência (incluindo hash). Ordenação estável, sem datas voláteis dentro do conteúdo regerado.
5. **Verificação de integridade no cliente:** o loader calcula SHA-256 de cada camada com `crypto.subtle` quando disponível e compara com o manifesto; divergência gera erro de carregamento.
6. **Changelog de dados:** `data/CHANGELOG.md` registra o que mudou em D-001 (SIPAF), D-002 (APLs), D-003 (localidade não oficial) e D-009 (rótulos PAM), com antes/depois e arquivos afetados.
7. **Testes de contrato:** `scripts/verify_data.mjs` valida schema mínimo, somas, cobertura, aliases, hashes, dependências e invariantes de negócio; `scripts/audit_data.mjs` passa a ler as camadas versionadas.
8. **Selo no produto:** rodapé e Visão geral exibem a versão do conjunto de dados e link para o manifesto; a aba APLs mostra status e ano de referência; a PAM declara “resultados preliminares”.

## 5. Correções de dados desta versão

As ações abaixo executam os itens P0 que podem ser resolvidos de forma objetiva no repositório. Decisões editoriais/metodológicas que exigem os responsáveis técnicos continuam sinalizadas no roadmap (D-006).

### 5.1 D-001 — SIPAF (correção de joins e recálculo)

- Normalizar os rótulos de território dos registros SIPAF para a lista oficial:
  - `Semi-Árido Nordeste II` → `Semiárido Nordeste II`
  - `Médio Rio das Contas` → `Médio Rio de Contas`
  - `Metropolitana de Salvador` → `Metropolitano de Salvador`
- Recalcular, por território: `nSipafEmp` (empreendimentos únicos), `nSipafProd` (registros produto × empreendimento), `ida` e o componente `densidade` do IOI; recalcular `ioi` mantendo pesos e regra de normalização existentes.
- Critérios de aceite: `SUM(nSipafEmp) = 209`; os três territórios deixam de ter zero; ranking, changelog e notas metodológicas refletem a mudança; territórios não afetados mantêm seus valores.

### 5.2 D-002 — APLs: status, vintagem e localidade não oficial

- Acrescentar `status` (`consolidado`, `historico`, `proposta`), `anoReferencia` e `municipiosNaoOficiais`.
- Mapeamento: cadastro 2022 → `consolidado`; proposta acadêmica → `proposta`; demais origens → `historico`.
- **Decisão desta versão:** o catálogo principal continua com os 91 registros; a proposta não é removida, mas passa a ser explicitamente sinalizada. O usuário pode filtrar por status na aba APLs (Todos / Consolidados / Históricos / Propostas). Os indicadores do Panorama seguem usando os APLs com município-polo, sem nova mudança de peso; o status fica visível como ressalva de leitura.
- `Vale do Rio Gavião` sai da lista oficial de municípios do APL e passa para `municipiosNaoOficiais`; o registro continua no catálogo e a interface avisa que é localidade não reconhecida entre os 417 municípios. Com isso, `municipios abrangidos` oficial converge para 246.
- Critérios de aceite: 52 consolidados, 38 históricos, 1 proposta; `52+38+1=91`; filtro por status altera mapa, KPI e tabela; `municipiosNaoOficiais` não entra no mapa nem na contagem oficial.

### 5.3 D-003/D-004/D-009

- Cobertura do Censo em 416/417 municípios (Madre de Deus ausente) permanece explícita nas notas e no manifesto; não se inventa dado.
- PAM 2025 permanece identificada como preliminar; a abertura padrão continua “Temporária”, agora com texto e rótulo explícitos (não há confirmação externa de nova versão).
- Os quatro nomes de culturas PAM truncados são corrigidos nas chaves das camadas curadas (`pam.json` e agregações relacionadas), com mapa de equivalência em `data/reference/crop-labels.json`. O bruto preserva os nomes originais.

## 6. Performance: orçamento e mecanismos

**Antes:** um arquivo de 4,73 MB precisa ser baixado e parseado antes da primeira tela; o JSON tem 4,16 MB; o navegador não consegue reutilizar CSS/JS separadamente entre visitas.

**Depois:** página inicial estática com CSS/JS/imagens em cache + `manifest.json` + `core`. Abas carregam camadas sob demanda. O pipeline calcula o custo gzip em memória e o grava no manifesto (`gzipBytes`); em produção (GitHub Pages) a compressão HTTP é automática.

### 6.1 Metas iniciais

| Métrica | Meta para esta iteração |
| --- | ---: |
| Peso inicial da Visão geral (HTML + CSS + JS + imagens + manifesto + core) | ≤ 500 KB sem compressão e ≤ 200 KB em gzip |
| Número de requisições de dados para a Visão geral | 2 (`manifest.json` + `core.json`) |
| Dados carregados ao abrir uma aba | somente as camadas listadas em `manifest.runtime.tabs[aba]` |
| `emp-list` na abertura inicial ou em PAM/APLs/SIPAF | nunca carregado |
| Camadas com SHA-256 conferido no cliente | 100%, quando Web Crypto disponível |
| Dados servidos com cache imutável por versão | camadas em caminhos versionados |
| Console limpo / fluxo funcional sem regressão | 0 erros; testes automatizados da v18 + novos testes aprovados |

### 6.2 Mecanismos

- **code splitting manual por camada** sem bundler; cada `fetch` é cacheado por Promise e o `manifest.json` define os arquivos;
- **imagens de marca fora do HTML e em formato moderno** (WebP com fallback PNG), sem alterar cores ou conteúdo dos logotipos;
- **CSS e JS externos** com `defer`, permitindo cache e reduzindo o HTML a alguns KB;
- **`emp-core` vs `emp-list`:** o corte mais pesado (≈ 1,1 MB de lista nominal) só chega quando necessário;
- **estado de carregamento:** sem tela em branco; `aria-busy`, mensagem e retry em erro;
- **orçamento verificado por script:** `scripts/verify_data.mjs` relata pesos por camada e o custo inicial; os valores medidos entram no README.

## 7. Plano de execução

| Etapa | Entrega | Critério de saída |
| --- | --- | --- |
| **M0 · Base bruta** | Extrair o JSON original de `index.html` para `data/raw/snapshot-2026-12-15.json`; registrar hash | JSON bruto idêntico ao embutido na v18; nenhum dado perdido |
| **M1 · ETL e manifesto** | `scripts/build_data.mjs` com validações, correções P0, camadas, manifesto, relatório de integridade e `.gz` | `node scripts/build_data.mjs --check` passa; somas e aliases conferem; `data/CHANGELOG.md` criado |
| **M2 · Loader e assets** | Separar CSS/JS/imagens; criar `assets/data-loader.js`; adaptar `app.js` para inicialização assíncrona e dependências por aba | Visão geral renderiza carregando só `core`; abas carregam sob demanda; nenhuma referência a `DATA` antes da camada |
| **M3 · Confiança no produto** | Status/vintagem e filtro na aba APLs; selo de versão/manifesto no rodapé e Visão geral; PAM preliminar explícita | USUÁRIO vê status, ano, ressalva de localidade e versão dos dados |
| **M4 · UI-202/UI-205** | Chips removíveis de filtros ativos; estado vazio acionável nas tabelas; carregando/erro/retry com foco e ARIA; atualizar hash para status APL | QA de filtros, remoção individual, carregamento lento simulado e erro de rede |
| **M5 · Verificação e documentação** | Atualizar `audit_data.mjs`/`verify_data.mjs`, testes Playwright, README, DADOS_E_ORIGENS, ROADMAP, PALETA se necessário, screenshots | 41+ verificações v18 adaptadas aprovadas; axe nos estados principais; pesos iniciais medidos |
| **M6 · Publicação** | Commit incremental e push para `origin/main` | GitHub Pages-ready (sem backend); `origin/main` sincronizado |

**Fora desta iteração:** validação externa das bases originais (D-006), backend/banco, autenticação, publicação automática em Pages, analytics, testes com usuários, reescrita completa do CSS legado e mudança nos pesos do IOI.

## 8. Riscos e mitigação

| Risco | Mitigação |
| --- | --- |
| `file://` bloqueia `fetch` de JSON | README e estado de erro orientam a abrir com servidor HTTP local (`python -m http.server 8000`); app continua estático para Pages/localhost |
| Erro de caminho/versão de camada | Manifesto único + teste de todas as abas via HTTP + verificação de hashes |
| Correção SIPAF alterar ranking sem explicação | Changelog com antes/depois, testes de invariantes, valores não afetados preservados e destaque nas notas |
| Ainda haver campo dependente de dado antes do carregamento | Testes de boot com rede lenta/bloqueada; hooks de inicialização por camada; QA de cada aba |
| Dados sensíveis/LGPD (CNPJ/MEI) | `emp-list` só carrega sob demanda; nenhuma nova exposição além do painel atual; documentar privacidade |
| Regressão visual/UX | Reutilizar tokens da PALETA; QA de contraste, axe, previews e 41 verificações existentes adaptadas |
| Escopo excessivo em uma única mudança | Commits incrementais (dados/ETL, runtime, UI, docs) e validação a cada etapa |

## 9. Resultado medido após a implementação

**Dataset:** `2026.12.15-v1` · **snapshot bruto:** `data/raw/snapshot-2026-12-15.json` (4.195.903 bytes; SHA-256 `2f7a95ba…762c`).
**Scripts:** `node scripts/build_data.mjs --check`, `node scripts/audit_data.mjs --strict` (32/32) e `node scripts/verify_data.mjs` (todas as verificações) passam.

### 9.1 Camadas geradas

| Camada | Bytes | Gzip | Dependência de |
| --- | ---: | ---: | --- |
| `core` | 30.862 | 8.765 | boot (Visão geral) |
| `geo` | 229.931 | 61.011 | abas de dados |
| `apls` | 67.765 | 9.029 | APLs / Panorama |
| `sipaf` | 443.135 | 34.852 | AF / Panorama |
| `pam` | 1.128.651 | 79.232 | PAM / Panorama |
| `censo` | 631.202 | 134.767 | AF / Panorama |
| `organicos` | 4.041 | 1.357 | Panorama |
| `panorama` | 40.923 | 9.988 | Panorama |
| `emp-core` | 150.719 | 25.797 | EMP / Panorama |
| `emp-list` | 1.145.881 | 341.510 | somente EMP ou download completo |
| **Total das camadas** | **≈ 3,8 MB** | **≈ 690 KB** | — |

O snapshot bruto (4,2 MB) permanece no repositório para auditoria, mas **nunca é baixado pelo runtime**.

### 9.2 Orçamento da primeira tela

| Recurso inicial (Visão geral) | Bytes | Gzip |
| --- | ---: | ---: |
| `index.html` + CSS + `data-loader.js` + `app.js` | 304,6 KB | 90,8 KB |
| Logotipos (WebP + PNG pequeno) | 35,3 KB | 35,3 KB |
| `data/manifest.json` + `data/curated/v1/core.json` | 37,5 KB | 11,1 KB |
| **Total inicial** | **377,4 KB** | **137,1 KB** |

**Antes (v18):** um único `index.html` de 4,73 MB (≈1,05 MB em gzip) precisava ser baixado/parseado antes da primeira tela. **Depois:** 377,4 KB sem compressão e 137,1 KB em gzip; o peso inicial caiu ~92% em bruto e ~87% em gzip. O orçamento verificado por `verify_data.mjs` é ≤ 400 KB sem compressão e ≤ 160 KB em gzip. Os valores acima são os medidos na v23; a v19 fechou em 318,1 KB / 121,3 KB, a v20 em 343,6 KB / 128,5 KB, a v21 em 353,5 KB / 131,0 KB e a v22 em 359,1 KB / 132,6 KB. Os componentes são arredondados e o total é o calculado por `verify_data.mjs`.

### 9.3 Carregamento por aba (gzip, incluindo `geo`)

- Visão geral: **8,6 KB** de dados (`core`), 2 requisições de dados (`manifest.json` + `core.json`).
- PAM: **137,0 KB** (`geo` + `pam`) — sem Censo, CNPJ, SIPAF ou APLs.
- APLs: **69,9 KB** (`geo` + `apls`).
- AF/PRONAMP: **195,4 KB** (`geo` + `sipaf` + `censo`).
- Agroindústrias: **418,3 KB** (`geo` + `emp-core` + `emp-list`); `emp-list` só é baixado ao abrir a aba.
- Panorama: **347,7 KB** (`geo` + `panorama` + `apls` + `sipaf` + `pam` + `censo` + `organicos` + `emp-core`); não carrega `emp-list`.
- Download das bases completas: carrega as camadas restantes somente após clique em “Baixar dados”, com mensagem de carregamento.

### 9.4 Verificações executadas

- **ETL determinístico:** 14 arquivos gerados (10 camadas, 3 referências e manifesto) conferem; `build_data.mjs --check` sem divergências.
- **Integridade:** 10/10 camadas com bytes, `gzipBytes` e SHA-256 conferindo com o manifesto; snapshot bruto confere; Web Crypto ativo em HTTP local/HTTPS.
- **Domínio:** 32/32 verificações — SIPAF 209/209 e 2.550/2.550; IOI reproduzido nos 27 territórios; APLs 52/38/1; 246 municípios oficiais; PAM R$ 56.234.222 mil; Censo fecha em 762.848; CNPJ 11.913.
- **Playwright — smoke portátil (`tests/smoke.py`):** **40/40** verificações, usado no workflow de CI; inclui leituras executivas, ZIP + metadados, abas AF persistentes, glossário, status dos dados, relatório/impressão, feedback preparado localmente e mobile 390.
- **Playwright — regressão estendida:** **66/66** verificações (carregamento sob demanda, deep links, filtros ativos e remoção individual, status/vintagem de APLs, download completo, carregamento, erro HTTP + retry, hash divergente + retry, mobile 360–390 px, viewports 768/1024/1920, sem erros de console).
- **axe-core 4.10.2 (`tests/a11y.py`, v23):** **26 estados** (8 recortes × desktop/mobile + glossário, status, relatório e feedback aberto/preparado), com tabela alternativa do mapa aberta, **0 violações** nas regras WCAG 2.0/2.1/2.2 A/AA.
- **Verificações assistidas (`tests/a11y_manual.py`, v23):** **44/44** (reflow 320/720 px em 8 estados, skip link, teclado em mapa/tabelas/gráficos/abas/glossário/status/relatório/feedback, movimento reduzido, alvos de toque). Não substitui a auditoria manual com leitor de tela nem os testes com pessoas da Fase 3.
- **Performance de laboratório (`tests/perf.py`, v22):** 3/3 cenários aprovados no CI Linux (LCP, CLS, TBT proxy, transferência gzip e camadas); método e limites em [PERFORMANCE.md](PERFORMANCE.md). INP/Core Web Vitals de campo exigem RUM e não foram medidos.
- **Links internos (`tests/links.py`, v22):** documentação e `index.html` sem referências locais ausentes.

### 9.5 O que ficou deliberadamente para depois

- Validação externa independente das bases: não foi realizada. Em 16/12/2026, D-004, D-006 e D-008 foram aprovados/aceitos como decisões e limites conhecidos ([DECISOES.md](DECISOES.md)), sem alteração de dados ou valores.
- Testes de árvore/compreensão com pessoas usuárias (UI-206/UI-208) e revisão ampliada de linguagem: não executados; permanecem como recomendações de pesquisa. A aprovação formal do checklist A11Y-306 e o aceite das pendências humanas A11Y-305/auditoria manual estão registrados em [DECISOES.md](DECISOES.md) como decisão de governança, não como relatório de testes.
- RUM/INP de campo; deploy automático do Pages (decisão operacional do projeto); divisão do JS em módulos, virtualização incremental das tabelas muito longas e linha de base visual automatizada. A auditoria manual com leitor de tela real e os testes com pessoas foram formalmente aceitos/dispensados como bloqueio de entrega em 16/12/2026 e seguem recomendados para ciclo futuro, sem terem sido executados.
- O app agora exige servir por HTTP(S) (README e estado de erro orientam). Abrir `index.html` direto por `file://` exibe um painel de erro explicando como subir o servidor local.

## 10. Evolução v20 — Fase 2 e base de CI

O dataset `2026.12.15-v1` **não mudou** nesta etapa: o ETL, o manifesto, os hashes e as camadas de `data/curated/v1/` permanecem iguais aos da v19.

- **UI-201:** cada aba de dados ganhou uma `exec-summary` (leitura executiva) dinâmica, com manchete, texto curto e três fatos-âncora derivados dos mesmos dados do recorte. Ex.: Panorama mostra o top 3 do IOI e a participação no valor agrícola; PAM mostra a cultura líder e sua participação; AF/PRONAMP mostram estabelecimentos, participação e mecanização; APLs mostram a composição por status; Agroindústrias mostram porte e atividade líder.
- **UI-203:** `mountDownload()` agora cria a ação de download no topo e no rodapé; `downloadBundle()` monta um ZIP (método store, com CRC32 e UTF-8) contendo o CSV com BOM e `METADADOS.json`, com dataset, snapshot, data/hora, recorte, filtros ativos, fonte, observações, colunas, contagem, SHA-256 do CSV e hash do snapshot bruto. O nome inclui conjunto, recorte e data local. O menu desabilita conjuntos com zero linhas.
- **UI-204:** a aba Agricultura Familiar deixou de empilhar acordeões: agora há abas ARIA (`tablist`/`tab`/`tabpanel`) para Estabelecimentos, Produção, Certificação (somente AF), Mecanização, Energia elétrica e Irrigação, com um painel ativo, navegação por setas/Home/End e tema persistido no hash (`tema=cert`).
- **UI-206:** `<dialog id="glossaryDialog">` nativo com 22 termos; abre pelo botão “Glossário de termos” no menu lateral em qualquer tela, fecha por ×, Esc ou clique no fundo e tem lista rolável focável.
- **CI:** `.github/workflows/ci.yml` define os jobs `dados` e `smoke`; `requirements-dev.txt` fixa Playwright 1.62.0; `tests/smoke.py` é portátil (Chromium do Playwright ou `CHROME_PATH`) e executa 33 verificações.
- **Acessibilidade:** a lista do glossário e as regiões roláveis são focáveis; abas AF suportam teclado; axe-core cobre 16 estados + glossário aberto sem violações A/AA testadas.
- **Orçamento:** o crescimento de CSS/JS da Fase 2 elevou o peso inicial de 318,1 KB/121,3 KB gzip (v19) para **343,6 KB/128,5 KB gzip (v20)**, ainda dentro do limite de 400 KB/160 KB verificado por `verify_data.mjs`.

## 11. Evolução v21 — Fase 3 (acessibilidade verificável)

Novamente **sem alterar o dataset** `2026.12.15-v1` nem os valores calculados. A mudança está na apresentação e na camada de interação:

- **Mapas acessíveis (`mapA11yBlock` em `choropleth`):** além do SVG, cada mapa gera resumo textual do recorte, combobox de município (com valor e seleção vazia para limpar) e tabela alternativa dentro de `<details>` com todos os municípios e valores. O SVG recebe `role="img"` e nome; os caminhos recebem `aria-label` com município e valor. Selecionar pelo combobox usa `selectMun`, preservando o hash e os demais filtros.
- **Tabelas e gráficos:** cabeçalhos ordenáveis viram botões `.th-sort` com `aria-sort`; linhas clicáveis recebem `tabindex="0"` e Enter/Espaço; barras acionáveis de `barChartLong` viram `<button type="button">` com `aria-pressed`; as regiões roláveis recebem nomes específicos (`ariaLabel`).
- **Alvos de toque móveis (≤ 700 px):** controles primários ganham altura mínima de 44 px; botões `.info` ficam com 32×32 px (exceção documentada acima do mínimo AA de 24 px) e links inline seguem a exceção da WCAG 2.5.8.
- **Auditoria e CI:** `tests/vendor/axe.min.js` (axe-core 4.10.2, MPL-2.0) versionado; `tests/a11y.py` cobre 18 estados (desktop/mobile, tabela alternativa aberta e glossário) com zero violações; `tests/a11y_manual.py` cobre 38 verificações assistidas; o workflow de CI roda os três scripts Playwright. Relatório completo em [ACESSIBILIDADE.md](ACESSIBILIDADE.md).
- **Orçamento:** o peso inicial passou de 343,6 KB/128,5 KB gzip (v20) para **353,5 KB/131,0 KB gzip (v21)**, ainda dentro de 400 KB/160 KB.

## 12. Evolução v22 — Fase 4 (arquitetura, performance e manutenção)

O dataset `2026.12.15-v1` permanece **inalterado**.

- **ENG-406 · Observabilidade ética:** botão **Status dos dados** no menu lateral abre `#statusDialog` (diálogo nativo acessível) com versão do dataset, data de geração, integridade SHA-256, totais de camadas (≈3,7 MB / ≈690 KB gzip), snapshot bruto e hash, nota da PAM preliminar, cobertura do Censo, composição de APLs, limites de uso e canal de correção. A página [STATUS.md](STATUS.md) consolida o mesmo status para leitura humana.
- **ENG-402 · Performance:** `tests/perf.py` mede em laboratório FCP/LCP/CLS, long tasks (proxy de TBT), bytes transferidos, requisições e camadas em servidor local com gzip; cenários desktop e mobile 4G lento com CPU 4×. Otimizações aplicadas: tabelas alternativas de mapas sob demanda, pintura de tabelas pesadas após o primeiro frame (`afterPaint` + cancelamento por token), rolagem instantânea em troca de aba/deep link (respeitando movimento reduzido no salto de temas), rodapé revelado só após o app estar pronto (CLS mobile da Visão geral de 0,2358 para 0) e gráfico de barras com trilhas flexíveis em 320 px. Limites e resultados no [PERFORMANCE.md](PERFORMANCE.md).
- **ENG-403 · Design system mínimo:** [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) documenta tokens únicos, tipografia, espaçamento/foco, componentes (card, KPI, leitura executiva, abas AF, filtros/chips, tabelas, gráficos, mapas, selos, downloads, diálogos, estados), padrões de interação e governança de mudanças; prévias versionadas em `docs/img/`.
- **ENG-404 · CI:** workflow acrescenta `tests/links.py`, `tests/perf.py` e auditoria axe-core/verificações assistidas já existentes; o job de dados permanece independente. Deploy automático de GitHub Pages não foi ativado (decisão do projeto).
- **ENG-405 · Limpeza legada:** removidos o bloco CSS morto do carrossel v17 (`.carousel`, `.slide`, `.car-*`, `.dots`, `.car-progress` etc.) e a definição duplicada inicial de tokens `:root`; restou uma única fonte de tokens. O JS segue em `assets/app.js` clássico (sem bundler) — divisão em módulos e virtualização incremental das tabelas longas ficam para o próximo ciclo.
- **Orçamento:** o peso inicial passou de 353,5 KB/131,0 KB gzip (v21) para **359,1 KB/132,6 KB gzip (v22)**, ainda dentro de 400 KB/160 KB.

## 13. Aprovações formais de 16/12/2026

Registro de governança, sem alteração de código, dados, hashes, pesos ou testes nesta etapa. O teor completo está em [DECISOES.md](DECISOES.md):

- **Acessibilidade e conteúdo:** o responsável do projeto aprovou formalmente o checklist A11Y-306, considerou aprovadas/aceitas as pendências humanas A11Y-305 e a auditoria manual com leitor de tela real, sem execução das sessões/auditoria. A Fase 3 fica encerrada quanto ao aceite do projeto; permanecem as evidências automatizadas já registradas (axe-core 20 estados, 0 violações A/AA; verificações assistidas 40/40). O aceite não é certificação WCAG plena nem relatório de testes com pessoas; a recomendação de realizá-los em ciclo futuro permanece.
- **D-004:** manter PAM 2025 preliminar, recorte padrão “Temporária” e Total explícito; sem confirmação externa do IBGE e sem mudança do snapshot.
- **D-006:** aprovar a metodologia vigente de `2026.12.15-v1` (pesos/fórmula do IOI, thresholds das leituras, classificação SIPAF como regra do painel e APLs com polo no IOI/IDA); manter 91 APLs no catálogo e os índices sem restrição aos 52 consolidados nesta versão. Mudança futura de pesos/regras exige novo registro de decisão e possível nova versão de dados.
- **D-008:** aceitar proveniência, licenciamento e versionamento das malhas geográficas e de `censo.mun` como limitação conhecida; não houve validação independente, licença nova ou checksum de origem. O painel não deve afirmar proveniência ou licença independentemente confirmadas.

Com isso, a Fase 0 fica encerrada para `2026.12.15-v1` e a Fase 3 encerrada quanto ao aceite do projeto. Permanecem no backlog técnico, sem relação com esse aceite: RUM/INP e CWV de campo, deploy automático do Pages, modularização do JS, virtualização incremental das tabelas longas, baseline visual automatizada e UI-208.

## 14. Evolução v23 — Fase 5 (primeira entrega: relatório, link e feedback)

O dataset `2026.12.15-v1` permanece inalterado; não houve novo endpoint, backend, dependência em tempo de execução, cookie ou beacon.

- **Relatório executivo do recorte:** `mountDownload()` agora envolve as ações do topo em `.tabactions` com o botão **Relatório do recorte** e o download. `openReport()` monta um diálogo nativo com aba, recorte, filtros ativos, versão, data/hora e prévia da leitura executiva; o botão `#reportPrint` chama `window.print()`. `fillPrintHeader()` preenche `#printHeader` (fora da tela) com cabeçalho de impressão; o CSS `@media print` oculta navegação, filtros, botões, diálogos, tabelas extensas e rodapé, mostra somente a aba ativa e preserva mapas, leitura executiva, KPIs e gráficos. O navegador gera o PDF via “Salvar como PDF”. O relatório exclui deliberadamente tabelas extensas (dados detalhados ficam no ZIP/CSV).
- **Link reproduzível:** `#reportCopyLink` copia `location.href` (hash de recorte já existente) usando Clipboard API com fallback local, informando sucesso em região `aria-live`.
- **Feedback contextual:** `mountDownload()` acrescenta o bloco `.feedback-bar` ao final de cada aba; `openFeedback()` preenche `#feedbackDialog` (diálogo nativo) com contexto (aba, recorte, filtros, versão), pergunta `Sim / Em parte / Não`, aceita comentário opcional ≤ 800 caracteres; `prepareFeedback()` valida, monta texto e `mailto:` com destinatário institucional, mas **não envia**. Link “Abrir no meu e-mail” e botão “Copiar texto” ficam sob ação da pessoa; fallback de cópia local. Política em [PRIVACIDADE.md](PRIVACIDADE.md).
- **Privacidade e limites:** nenhum analytics remoto/RUM foi adicionado nesta entrega; nenhum dado é persistido ou transmitido ao preparar retorno/relatório. Feedback é uma mensagem manual pelo e-mail institucional; a triagem sugerida é de até 5 dias úteis, sem automação de SLA. Comparação entre anos, PDF direto sem diálogo e analytics com consentimento ficam para próximas entregas.
- **Acessibilidade:** novos botões, diálogos e formulário são botões nativos/diálogo modal, alvos ≥ 44 px no mobile, foco visível e retorno de foco; auditados em axe-core 26 estados e 44 verificações assistidas. Exceções de alvos permanecem apenas `.info` 32×32 e links inline; 974 controles móveis mensurados, 58 ocorrências.
- **Orçamento:** o peso inicial passou de 359,1 KB/132,6 KB gzip (v22) para **377,4 KB/137,1 KB gzip (v23)**, ainda dentro de 400 KB/160 KB verificado por `verify_data.mjs`.

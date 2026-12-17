# Status dos dados e do painel

**Última revisão desta página:** 17/12/2026 · **Painel:** v23 · **Dataset:** `2026.12.15-v1`

Esta é a fonte pública de status do painel. O mesmo resumo, com os dados lidos do manifesto em tempo de execução, está disponível no próprio painel pelo botão **Status dos dados** no menu lateral.

## Snapshot atual

| Item | Valor |
| --- | --- |
| Versão do dataset | `2026.12.15-v1` |
| Data de geração do dataset | 15/12/2026 |
| Snapshot bruto imutável | `data/raw/snapshot-2026-12-15.json` — 4.195.903 bytes (≈ 4,00 MB) |
| SHA-256 do snapshot bruto | `2f7a95ba99d7e4ff80d57ca00c0f1c7952791f4049cfffad3313f187db07762c` |
| Camadas de runtime | 10 camadas JSON versionadas em `data/curated/v1/` — ≈ 3,69 MB no total (≈ 690 KB gzip somados), carregadas sob demanda |
| Manifesto | `data/manifest.json` (versão, SHA-256, bytes, gzip, dependências por aba e decisões de curadoria) |
| Correções e decisões de dados | `data/CHANGELOG.md` e `docs/DADOS_E_ORIGENS.md` |
| Última alteração de dados | 15/12/2026 (`2026.12.15-v1`); a v20, v21 e v22 alteraram apenas o painel, testes e documentação |

## Integridade e verificações automáticas

- O **ETL determinístico** (`scripts/build_data.mjs --check`) reproduz 14 arquivos (10 camadas, 3 referências e o manifesto) a partir do snapshot bruto.
- A **auditoria de domínio** (`scripts/audit_data.mjs --strict`) executa 32/32 verificações, incluindo reconciliação SIPAF (209 empreendimentos / 2.550 produtos), IOI/IDA nos 27 territórios, APLs 52 consolidadas / 38 históricas / 1 proposta, 246 municípios oficiais abrangidos, PAM, Censo e CNPJ.
- O **verificador de integridade** (`scripts/verify_data.mjs`) confere bytes, gzip, SHA-256 de 10/10 camadas, snapshot bruto, dependências de runtime e orçamento de peso inicial (≤ 400 KB sem compressão / ≤ 160 KB gzip).
- No navegador, cada camada é verificada por **SHA-256 com Web Crypto** antes de renderizar a aba; uma divergência bloqueia a seção com mensagem e botão “Tentar novamente”.
- O **CI no GitHub Actions** executa auditoria de dados, links internos, smoke Playwright, axe-core (WCAG A/AA), verificações assistidas de teclado/reflow/toque e orçamento de performance em laboratório. A execução do commit `3becfc8` passou em todos os jobs e passos ([ver execução](https://github.com/NEI-Senai-Cimatec/expansao-sertao/actions/runs/50092159832)); consulte [.github/workflows/ci.yml](../.github/workflows/ci.yml) e a aba Actions do repositório.

## Bases, período e ressalvas conhecidas

| Base | Período / cobertura | Ressalva visível no painel |
| --- | --- | --- |
| PAM — Produção Agrícola Municipal (IBGE) | 2025 · municípios baianos com produção | Resultados **preliminares**, sujeitos a revisão do IBGE |
| Censo Agropecuário (IBGE) | 2017 · 416 de 417 municípios baianos | Sem registro para Madre de Deus (BA) |
| SIPAF (MAPA) | 2026 · empreendimentos certificados | Classificação “processado / in natura / não alimentício” é regra do painel, não campo oficial; aliases territoriais corrigidos em `2026.12.15-v1` |
| APLs (MDS/Referências) | cadastro 2022 + registros históricos + 1 proposta | 52 consolidados, 38 históricos e 1 proposta; “Vale do Rio Gavião” não é município oficial e fica fora do mapa; composição do IOI/IDA usa os dados reconciliados |
| CNPJ (Receita Federal) | outubro/2026 | Estabelecimentos ativos por atividade principal; limpeza de serviços de alimentação e MEIs conforme nota metodológica |
| CNPO — Produtores Orgânicos (MAPA) | base usada para o componente de Diferenciação do IOI | 7 organizações; não é um censo de toda a produção orgânica |

## Decisões aprovadas e limites conhecidos (16/12/2026)

O responsável do projeto confirmou as decisões técnicas pré-aprovadas; o registro integral está em [DECISOES.md](DECISOES.md). Essas decisões **não** equivalem a validação externa independente nem a licença nova:

- **D-004 / PAM:** manter a PAM 2025 como **preliminar**, com recorte padrão “Temporária” e opção “Total” explícita; o snapshot não foi atualizado e não houve consulta externa ao IBGE.
- **D-006 / metodologia e APLs:** aprovar a metodologia vigente de `2026.12.15-v1` — pesos/fórmula do IOI, thresholds das leituras, classificação SIPAF como regra do painel e uso dos APLs com polo no IOI/IDA. O catálogo mantém os **91 APLs** (52 consolidados, 38 históricos, 1 proposta) e os índices **não** são restringidos aos consolidados nesta versão.
- **D-008 / malhas geográficas:** aceitar proveniência, licença e versionamento das malhas e de `censo.mun` como **limitação conhecida**; não houve validação independente, checksum de origem ou licença nova.

## Acessibilidade e desempenho

- **Acessibilidade:** auditoria axe-core 4.10.2 em 26 estados (desktop/mobile, alternativa dos mapas aberta, glossário, status, relatório e feedback aberto/preparado), zero violações WCAG 2.0/2.1/2.2 A/AA testadas; verificações assistidas de teclado, reflow e alvos de toque em `tests/a11y_manual.py` (44/44). Em **16/12/2026**, o responsável do projeto **aprovou formalmente** A11Y-306 e considerou **aprovadas/aceitas** as pendências humanas — auditoria manual com leitor de tela real e sessões com 3–5 participantes (A11Y-305) — **sem que essas etapas tenham sido executadas**. O aceite é registro de governança em [DECISOES.md](DECISOES.md) e [ACESSIBILIDADE.md](ACESSIBILIDADE.md), não certificação WCAG plena; a recomendação de realizá-las em ciclo futuro permanece.
- **Desempenho:** orçamento de peso inicial e medições de laboratório (LCP, CLS, long tasks, transferência gzip) em [PERFORMANCE.md](PERFORMANCE.md); os 3 cenários de laboratório passaram no CI Linux. INP e Core Web Vitals de campo dependem de instrumentação RUM com usuários reais e ainda não estão disponíveis.

## Relatório, retorno e privacidade (v23)

- Cada aba oferece **Relatório do recorte** (prévia executiva; “Imprimir / Salvar em PDF” do navegador; “Copiar link do recorte”) e **Enviar retorno desta aba** (Sim / Em parte / Não + comentário opcional). O relatório/PDF inclui o recorte, filtros, versão dos dados e leitura executiva; tabelas extensas ficam no ZIP/CSV.
- O retorno **não é enviado automaticamente** e o painel não usa cookies, beacon, analytics remoto ou fingerprint: o formulário apenas prepara um texto e um link `mailto:` institucional para você abrir no seu e-mail ou copiar. Detalhes de minimização, retenção e limites em [PRIVACIDADE.md](PRIVACIDADE.md).

## Como reportar um erro ou dúvida

1. Anote a **versão dos dados** exibida no rodapé ou no painel **Status dos dados**, a **aba** e o **recorte** (território, município, cultura ou filtros ativos).
2. Se possível, anexe o arquivo `.zip` baixado pelo botão **Baixar dados** do próprio recorte — ele contém o CSV e `METADADOS.json` com filtros, fontes, versão e hash do CSV.
3. Use **Enviar retorno desta aba** ao fim da seção para preparar a mensagem com o contexto, ou envie diretamente para **[cimatec-ecoindustrial@fieb.org.br](mailto:cimatec-ecoindustrial@fieb.org.br?subject=Paineis%20Expansao%20Sertao%20-%20retorno%20sobre%20dados)** com o assunto “Retorno sobre dados — Painel Expansão Sertão”.

Correções de dados são registradas em `data/CHANGELOG.md` e geram nova versão no manifesto. Correções de interface, acessibilidade ou documentação são registradas no histórico do repositório.

## Histórico resumido

| Data / versão | Mudança | Dados (`datasetVersion`) |
| --- | --- | --- |
| 15/12/2026 · v19 | Dados versionados, carregamento sob demanda, correções SIPAF/APLs/rótulos PAM | `2026.12.15-v1` |
| 16/12/2026 · v20 | Fase 2: leitura executiva, ZIP + metadados, abas AF, glossário, CI inicial | inalterado |
| 16/12/2026 · v21 | Fase 3: mapas acessíveis, teclado, alvos de toque, axe-core versionado | inalterado |
| 16/12/2026 · v22 | Fase 4: status dos dados, orçamento de performance, verificações de links, limpeza de CSS legado e design system documentado | inalterado |
| 17/12/2026 · v23 | Fase 5 (primeira entrega): relatório executivo/PDF, link reproduzível, feedback contextual, política de privacidade e filtragem de conteúdo renderizado (AI Slop) | inalterado |

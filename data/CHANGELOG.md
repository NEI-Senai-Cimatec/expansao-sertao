# Changelog dos dados

## 2026.12.15-v1 — primeira camada curada e versionada

**Snapshot bruto:** `data/raw/snapshot-2026-12-15.json` (SHA-256 `2f7a95ba99d7e4ff80d57ca00c0f1c7952791f4049cfffad3313f187db07762c`, 4.195.903 bytes), extraído do `DATA` da v18. O bruto não é alterado pelo ETL.

**Gerado por:** `node scripts/build_data.mjs`
**Manifesto:** `data/manifest.json`

### D-001 · SIPAF: aliases de território e recálculo dos indicadores

Os registros SIPAF usavam três grafias que não existiam na lista oficial de territórios. O ETL passou a normalizá-las:

| Rótulo legado nos registros SIPAF | Território canônico | Empreendimentos únicos afetados |
| --- | --- | ---: |
| Semi-Árido Nordeste II | Semiárido Nordeste II | 11 |
| Metropolitano de Salvador | Metropolitano de Salvador | 6 |
| Médio Rio das Contas | Médio Rio de Contas | 2 |

**Antes:** `territorioAgg.nSipafEmp` somava 190; `nSipafProd` somava 2.344; os três territórios ficavam com zero. **Depois:** `nSipafEmp` soma 209 (igual ao detalhe), `nSipafProd` soma 2.550 (igual ao total de registros SIPAF) e os três territórios recebem seus empreendimentos e produtos.

Foram recalculados `nSipafEmp`, `nSipafProd`, `ida`, `ioiParts.densidade` e `ioi` pela fórmula já documentada no painel (pesos e regra de normalização inalterados). A fórmula foi antes reproduzida contra os 27 territórios da v18: `ioi` arredondado a uma casa, componentes contínuos normalizados min–max entre os 27 e partes exibidas arredondadas. Apenas os três territórios abaixo mudaram; os demais mantiveram seus valores:

| Território | nSipafEmp | nSipafProd | IDA | Densidade (0–100) | IOI | Posição no IOI |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Semiárido Nordeste II | 0 → 11 | 0 → 119 | 0,22 → 0,83 | 10 → 45 | 37,1 → 46,0 | 15º → 11º |
| Metropolitano de Salvador | 0 → 6 | 0 → 75 | 0,15 → 0,62 | 3 → 23 | 14,4 → 19,2 | 25º → 24º |
| Médio Rio de Contas | 0 → 2 | 0 → 12 | 0,13 → 0,25 | 3 → 10 | 36,9 → 38,5 | 16º → 15º |

O top 9 do IOI não mudou: Bacia do Rio Grande (77,2), Sertão do São Francisco (71,6), Baixo Sul (68,1), Chapada Diamantina (55,3), Bacia do Rio Corrente (54,9), Extremo Sul (52,4), Litoral Sul (51,6), Irecê (51,4) e Recôncavo (49,5).

Arquivos afetados: `data/curated/v1/sipaf.json`, `data/curated/v1/panorama.json`, `data/reference/territory-aliases.json`, `data/manifest.json`.

### D-002 · APLs: status, vintagem e localidade não oficial

- Cada registro em `data/curated/v1/apls.json` recebeu `status`, `anoReferencia`, `periodoReferencia`, `vintageLabel`, `fontePrimaria` e `municipiosNaoOficiais`.
- **Classificação:** 52 `consolidado` (origem = Cadastro de APLs Brasileiros 2022), 38 `historico` (RedeSist/BNDES 2008–2009, RAIS 2010, estudos acadêmicos e imprensa), 1 `proposta` (“Mamona para biodiesel (proposta)”, sem município-polo).
- **Decisão de catálogo:** os 91 registros permanecem no total “Todos”; o status passa a ser visível e filtrável na aba APLs. A proposta não foi removida nem transformada em APL consolidado. O IOI continua usando APLs com polo, sem nova alteração de pesos ou de regra.
- **Localidade não oficial:** o APL “Derivados de Cana-de-Açúcar” tinha `Vale do Rio Gavião` na lista de municípios. O nome foi movido de `municipiosLista` para `municipiosNaoOficiais` e permanece visível no registro e na tabela. A contagem de municípios oficiais abrangidos passa de 247 para 246, coerente com os 417 municípios oficiais.

Arquivos afetados: `data/curated/v1/apls.json`, `data/curated/v1/core.json`, `data/reference/apl-status.json`, `data/manifest.json`.

### D-009 · PAM: rótulos de cultura canônicos

As chaves truncadas na origem foram renomeadas nas camadas curadas (`data/curated/v1/pam.json`, `data/curated/v1/core.json` e `topCulturas` de `data/curated/v1/panorama.json`):

| Nome no bruto | Nome canônico |
| --- | --- |
| Algodão herbáceo (em c... | Algodão herbáceo (em caroço) |
| Algodão arbóreo (em ca... | Algodão arbóreo (em caroço) |
| Borracha (látex coagul... | Borracha (látex coagulado) |
| Chá-da-índia (folha ve... | Chá-da-índia (folha verde) |

O mapa está em `data/reference/crop-labels.json`; o snapshot bruto mantém os nomes originais.

### Observações que permanecem

- **PAM 2025:** os valores não foram alterados; a condição de resultados preliminares permanece destacada no produto e no manifesto. Não houve confirmação externa de uma versão consolidada nesta data.
- **Censo 2017:** continua com 416 municípios; Madre de Deus não tem registro na base. Nenhum valor foi imputado.
- **APLs:** 38 registros históricos e 1 proposta seguem no catálogo, agora sinalizados. A decisão metodológica sobre usar apenas consolidados em futuros índices permanece com os responsáveis técnicos (D-006).
- **Validação externa:** as fontes primárias não foram rebaixadas nem validadas independentemente nesta versão.

Consulte `docs/DADOS_E_ORIGENS.md`, `docs/ARQUITETURA_DADOS.md` e `data/manifest.json` para o detalhamento.

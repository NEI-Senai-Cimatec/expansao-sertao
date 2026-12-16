# Dados, origens, curadoria e limites do painel

**Dataset de runtime:** `2026.12.15-v1`
**Snapshot bruto:** `data/raw/snapshot-2026-12-15.json` (SHA-256 `2f7a95ba99d7e4ff80d57ca00c0f1c7952791f4049cfffad3313f187db07762c`)
**Manifesto:** `data/manifest.json` · **Changelog:** `data/CHANGELOG.md` · **Arquitetura:** `docs/ARQUITETURA_DADOS.md` · **Aprovações e decisões:** `docs/DECISOES.md`

Este documento descreve **quais dados formam o painel, de onde vêm, como foram transformados e quais limites permanecem**. A auditoria original foi feita em 15/12/2026 sobre o objeto `DATA` embutido na v18; a v19 passou a ter o snapshot bruto em `data/raw/` e camadas curadas versionadas em `data/curated/v1/`.

> **Escopo:** as origens abaixo são as declaradas pelo próprio painel e pelo seu antecessor. Não houve download e validação independente das bases externas nesta entrega. O painel é um snapshot estático: não há coleta ao vivo, API pública de dados ou banco externo.

## 1. Do snapshot bruto às camadas de runtime

O snapshot bruto tem **4.195.903 bytes** e 24 chaves: `apls`, `bounds`, `municipiosGeo`, `totals`, `macroCounts`, `municipioIndex`, `sipaf`, `municipioTerritorio`, `territoriosList`, `municipiosOficiais`, `pam`, `organicos`, `pamCultivos`, `stateValorByCult`, `stateValorTotal`, `territorioAgg`, `munLQ`, `munPam`, `pamPerm`, `censo`, `municipioCodigo`, `emp`, `terrGeo` e `stateValorTotalTemp`. Ele é a fonte de auditoria e **não é baixado pelo navegador**.

O ETL `scripts/build_data.mjs` deriva dez camadas de runtime (detalhes em `data/manifest.json`):

| Camada | Chaves | Bytes | Gzip | Observação |
| --- | --- | ---: | ---: | --- |
| `core.json` | listas oficiais, de-para territorial, códigos IBGE, `summary` | 30.862 | 8.765 | primeira e única camada de dados da Visão geral |
| `geo.json` | `bounds`, `municipiosGeo`, `terrGeo`, `municipioIndex` | 229.931 | 61.011 | mapas das abas de dados |
| `apls.json` | `apls` curado | 67.765 | 9.029 | status, vintagem e localidades não oficiais |
| `sipaf.json` | `sipaf` com territórios canônicos | 443.135 | 34.852 | 2.550 registros produto × empreendimento |
| `pam.json` | `pam` + `pamPerm` | 1.128.651 | 79.232 | culturas temporárias e permanentes com rótulos canônicos |
| `censo.json` | `censo` (`t`, `ba`, `mun`, `fonte`) | 631.202 | 134.767 | Censo Agropecuário 2017 |
| `organicos.json` | `organicos` | 4.041 | 1.357 | 7 associações/cooperativas do CNPO |
| `panorama.json` | `territorioAgg` reconciliado, `munPam` | 40.923 | 9.988 | IOI, IDA e componentes por território |
| `emp-core.json` | `emp` sem `list` | 150.719 | 25.797 | metadados, CNAEs, `agg`, totais e resumo |
| `emp-list.json` | `emp.list` | 1.145.881 | 341.510 | lista nominal; só é baixada em Agroindústrias ou no download completo |

**Total das camadas:** ~3,8 MB sem compressão (~690 KB em gzip). O snapshot bruto permanece separado para rastreabilidade. As chaves de runtime são carregadas por `assets/data-loader.js` conforme `runtime.tabs` do manifesto; o `index.html` não contém mais o objeto `DATA`.

### 1.1 Contrato de rastreabilidade

1. **Bruto imutável:** `data/raw/snapshot-2026-12-15.json` guarda o texto JSON exato que estava embutido na v18. O manifesto registra seu SHA-256 e bytes.
2. **Curadoria versionada:** `data/curated/v1/` contém as saídas. Alterações futuras de curadoria devem gerar nova versão e entrada em `data/CHANGELOG.md`.
3. **Manifesto:** `data/manifest.json` registra versão, data fixa de geração, caminho e SHA-256 de cada camada, bytes, gzipBytes, contagem de registros, regras/decisões de curadoria, dependências por aba e arquivos de referência.
4. **Verificação:** `node scripts/build_data.mjs --check` confere se as camadas e o manifesto podem ser reproduzidos do bruto; `node scripts/verify_data.mjs` confere hashes, bytes, gzip, dependências e orçamento de performance; `node scripts/audit_data.mjs --strict` valida as regras de domínio.
5. **Integridade no cliente:** `assets/data-loader.js` calcula SHA-256 de cada camada com Web Crypto quando disponível e bloqueia a aba com erro acionável se o arquivo divergir do manifesto.

Referências legíveis por máquina: `data/reference/territory-aliases.json`, `data/reference/crop-labels.json` e `data/reference/apl-status.json`.

## 2. Bases de origem

### 2.1 Arranjos Produtivos Locais (APLs)

- **Fonte declarada:** Governo Federal — Observatório APL / Empresas & Negócios, *Cadastro de APLs Brasileiros* (2022); BNDES, UFBA e RedeSist, *Arranjo Produtivo Local e Política Pública na Bahia* (2014); estudos acadêmicos e imprensa em registros históricos.
- **Link no HTML:** [Observatório APL](https://www.gov.br/empresas-e-negocios/pt-br/portais-desconhecidos/observatorioapl).
- **Catálogo curado:** **91 APLs**, 90 com município-polo mapeado, em 246 municípios oficiais abrangidos. Foram excluídos 22 dos 113 arranjos da base sem relação com agroindústria (serviços, turismo, TI, indústria não alimentar, mineração e setores não determinados), conforme texto da aba.
- **Distribuição por origem:** 52 Cadastro de APLs Brasileiros (2022); 29 RedeSist/BNDES (2008–2009); 7 estudo acadêmico (identificação estatística, RAIS 2010); 1 estudo acadêmico; 1 estudo acadêmico (proposta de implantação); 1 imprensa (citado como polo).
- **Novos campos de curadoria em `apls.json`:**
  - `status`: `consolidado` (52), `historico` (38) ou `proposta` (1);
  - `anoReferencia` (inteiro ou nulo), `periodoReferencia`, `vintageLabel` (“2022”, “2008–2009”, “2010” ou “s.d.”), `fontePrimaria`;
  - `municipiosNaoOficiais`: localidades que não correspondem a um dos 417 municípios oficiais;
  - `municipiosLista`: somente municípios oficiais (nomes canonicalizados).
- **Regra de status:** cadastro 2022 → `consolidado`; origem contendo “proposta” → `proposta`; demais → `historico`.
- **Proposta:** “Mamona para biodiesel (proposta)” não tem município-polo e permanece no total “Todos” (91), separada pelo status e pelo filtro da aba. O agregado territorial `nApls` soma 90 porque só considera APLs com polo.
- **Localidade não oficial:** “Vale do Rio Gavião” estava em `municipiosLista` do APL “Derivados de Cana-de-Açúcar”. Foi movida para `municipiosNaoOficiais`; continua visível na tabela e nos downloads, mas não entra no mapa nem na contagem oficial de municípios (247 → 246).
- **Campos ausentes que permanecem:** 39 registros sem produtos informados, 47 sem especialização, 10 sem CNAE/atividade e 35 com plano em branco. O KPI de plano usa apenas “Sim” inicial (44); “em branco” não é o mesmo que “não possui plano”.

### 2.2 Agricultura familiar certificada — SIPAF

- **Fonte declarada:** Secretaria de Desenvolvimento Rural da Bahia (SDR-BA), Selo de Identificação da Participação da Agricultura Familiar (SIPAF), produtos da agricultura familiar certificados, 2026.
- **Link no HTML:** [SIPAF — empreendimentos](https://www.portalsdr.ba.gov.br/_portal/Sipaf/pessoa/empreendimentos).
- **Estrutura curada:** 2.550 registros produto × empreendimento; 209 empreendimentos únicos; 2.085 nomes de produto; 25 categorias; 111 municípios; 26 territórios (todos com grafia oficial após D-001).
- **Campos:** `t` (território canônico), `m` (município), `e` (empreendimento), `p` (produto), `tp` (categoria), `u` (unidade).
- **Classificação de cadeia feita pelo painel:** `processado`, `in natura` e `não alimentício`, pelas regras `TP_CLASS`/`tpClass` no JavaScript. É uma classificação do painel, não um campo oficial do SIPAF.
- **Contagens por classe:** 175 empreendimentos têm ao menos um produto processado; 32 certificam apenas produtos *in natura* (sem processado); 13 têm ao menos um produto não alimentício; 76 têm ao menos um produto *in natura* (podendo também ter processados).
- **Normalização D-001:** os rótulos legados `Semi-Árido Nordeste II` (11 empreendimentos), `Metropolitano de Salvador` (6) e `Médio Rio das Contas` (2) foram substituídos pelos nomes oficiais. A tabela de equivalência está em `data/reference/territory-aliases.json`; o bruto preserva os rótulos originais.

### 2.3 Produção Agrícola Municipal — PAM

- **Fonte declarada:** IBGE, Pesquisa Agrícola Municipal (PAM) 2025; lavouras temporárias e permanentes; resultados preliminares conforme o painel.
- **Link no HTML:** [PAM — tabelas SIDRA](https://sidra.ibge.gov.br/pesquisa/pam/tabelas).
- **Estrutura por município × cultivo:** área plantada (ou destinada à colheita, no caso de permanente), área colhida, quantidade produzida, rendimento médio e valor da produção. Unidades variam por cultura; `pamPerm.units` guarda unidades específicas das permanentes.
- **Cobertura:** 417 municípios com `Total`; 44 culturas temporárias listadas (29 com produção positiva em algum município) e 39 permanentes listadas (26 com produção positiva).
- **Valores de referência:**

| Recorte | Valor da produção (mil R$) | Área (ha) | Municípios com produção |
| --- | ---: | ---: | ---: |
| Lavouras temporárias | 34.624.728 | 3.821.692 | 413 |
| Lavouras permanentes | 21.609.494 | 960.568 | 384 |
| **Total (temporárias + permanentes)** | **56.234.222** | **4.782.260** | — |

Valores em milhares de reais correntes; o painel os exibe em reais (`money()` multiplica por 1.000). O total estadual de R$ 56,2 bi é a soma das duas tabelas. A aba PAM abre em **Lavoura temporária** (R$ 34,6 bi), com aviso de resultados preliminares; o tipo “Total (temporária + permanente)” soma apenas `Total`, sem abertura por cultura.

- **Rótulos canônicos (D-009):** as chaves `Algodão herbáceo (em c...`, `Algodão arbóreo (em ca...`, `Borracha (látex coagul...` e `Chá-da-índia (folha ve...` foram renomeadas nas camadas curadas para “Algodão herbáceo (em caroço)”, “Algodão arbóreo (em caroço)”, “Borracha (látex coagulado)” e “Chá-da-índia (folha verde)”. O mapa está em `data/reference/crop-labels.json`; o bruto mantém os nomes originais.
- **Pendência:** confirmar externamente se a PAM 2025 ainda está preliminar e se há uma versão consolidada; os valores não foram atualizados nesta entrega.

### 2.4 Censo Agropecuário 2017

- **Fonte declarada:** IBGE, Censo Agropecuário 2017; o HTML cita as tabelas SIDRA 6778, 6897, 6872 e 6857 e “cadastro de endereços dos estabelecimentos agropecuários”.
- **Link no HTML:** [Censo Agropecuário 2017](https://censoagro2017.ibge.gov.br/).
- **Estrutura:** três recortes (`tot`, `af`, `pronamp`) para 416 municípios e o agregado da Bahia (`ba`), com estabelecimentos, energia elétrica, produção, valores, mecanização, irrigação e tratores.
- **Cobertura:** **416 dos 417 municípios oficiais**; falta **Madre de Deus**, marcada como sem dado no mapa. Os totais dos 416 fecham com o agregado da Bahia: 762.848 estabelecimentos no total, 593.411 de agricultura familiar (77,8%) e 168.943 PRONAMP (22,1%).
- **Valores desidentificados:** o IBGE suprime alguns valores (“X” no painel, em cinza) para proteger sigilo estatístico (Lei nº 5.534/1968). Eles não entram como zero nos mapas e percentuais.
- `censo.mun` tem 416 registros com `est` e `rur`; o código a chama de `CNEFE`. A série não é detalhada no HTML; a proveniência exata continua a confirmar (D-08).

### 2.5 Produtores orgânicos — CNPO

- **Fonte declarada:** Ministério da Agricultura e Pecuária (MAPA), Cadastro Nacional de Produtores Orgânicos (CNPO), 2025, recorte da Bahia, **apenas associações e cooperativas**.
- **Link no HTML:** [Painel CNPO](http://mapa-indicadores.agricultura.gov.br/publico/extensions/CNPO_Painel_de_Indicadores/CNPO_Painel_de_Indicadores.html).
- **Registros:** 7 organizações (4 associações, 3 cooperativas), em 9 municípios citados e 6 territórios; todas ativas. `nProdutos`: 53, 38, 14, 4, 2, 2 e 0; `nMembros`: 6, 1, 1, 60, 1, 1 e 1.
- **Campos:** `nome`, `tipo`, `cidades`, `territorios`, `produtos`, `nProdutos`, `nMembros`, `escopos`, `mecanismo`, `ativo`.
- Produtores individuais não entram nesse bloco nem no componente de Diferenciação do IOI.

### 2.6 Estabelecimentos agroindustriais — CNPJ

- **Fonte declarada:** Receita Federal do Brasil, Cadastro Nacional da Pessoa Jurídica (CNPJ), dados abertos de **outubro de 2026**; delimitação de agroindústria baseada em **Favro e Alves (2020)**.
- **Links no HTML:** [dados abertos do CNPJ](https://arquivos.receitafederal.gov.br/index.php/s/gn672Ad4CF8N6TK?dir=/Dados/Cadastros/CNPJ) e [artigo de Favro e Alves](https://rpa.sede.embrapa.br/RPA/article/download/1534/pdf/3394).
- **Universo:** estabelecimentos (matrizes e filiais) ativos na Bahia, pela **atividade econômica principal**, nas subclasses do conceito restrito de agroindústria e nas divisões 01 a 03 da CNAE. Entram MEIs, empresários individuais e cooperativas.
- **Funil de limpeza declarado em `emp.resumo`:**

| Etapa | Quantidade |
| --- | ---: |
| Registros recebidos | 17.556 |
| Excluídos — serviços de alimentação | 2.358 |
| Retirados — D2/D3 (não detalhado no HTML) | 482 |
| Retirados — fora da lista de subclasses | 2.803 |
| **Base final** | **11.913** |

- **Cobertura:** 11.913 CNPJs únicos em 411 municípios; `agg` tem 6.443 combinações de município × CNAE × natureza × porte e soma os mesmos 11.913. `emp` tem 25 segmentos, 151 descrições de CNAE e 75 subclasses na lista restrita.
- **Privacidade:** são dados públicos de pessoas jurídicas; a base contém nome de empresários individuais/MEIs e CNPJ. O acesso é necessário para a aba/exportação; publicação e uso devem observar LGPD e a política de dados do projeto.

### 2.7 Territórios de Identidade e geografias

- **Fonte declarada:** SEI e SDR-BA; Lei estadual nº 13.214/2014; 27 Territórios de Identidade; 417 municípios oficiais.
- `municipioCodigo` contém o código IBGE; `municipiosGeo` e `terrGeo` têm os polígonos dos mapas SVG; `municipioTerritorio` faz o de-para município → território.
- **Limitação:** o HTML não registra URL, data de download nem versão das malhas geográficas. A proveniência e a licença das geometrias não foram validadas independentemente; em 16/12/2026 isso foi aceito formalmente como limitação conhecida na decisão D-008 ([DECISOES.md](DECISOES.md)), sem nova licença ou checksum de origem.

## 3. Indicadores e agregações

As fórmulas estão nas notas metodológicas do Panorama (`methodologyNotes()`) e foram reproduzidas pelo script de auditoria nos 27 territórios.

| Indicador | Fórmula / regra | Onde é usado |
| --- | --- | --- |
| **QL — Quociente Locacional** | `(VP_mc / VP_m) ÷ (VP_Bc / VP_B)` no tipo de lavoura selecionado; QL ≥ 1 indica especialização; o gráfico aplica piso de produção (R$ 200 mil para município; R$ 1 milhão nos demais recortes) | Aba PAM e gráfico de especialização |
| **IOI — Índice de Oportunidade de Investimento** | `100 × [0,30·Escala + 0,25·Densidade + 0,30·Verticalização + 0,15·Diferenciação]`; componentes contínuos normalizados min–max entre os 27 territórios, `ioi` arredondado a 1 casa; Escala = log10 do valor PAM (temporárias + permanentes); Densidade = APLs com polo + empreendimentos SIPAF + orgânicos; Verticalização = Escala × (1 − APLs de agroindústria / APLs); Diferenciação = nº de associações/cooperativas de orgânicos | Ranking, mapa e tabela do Panorama |
| **IDA — Índice de Densidade Institucional** | `(nAPL_t + nSIPAF_t + nOrg_t) ÷ nMunicípios_t`, com 2 casas; APLs contados pelo município-polo | Componente de Densidade e card do Panorama |
| **Oportunidade de Verticalização (0–100)** | componente `lacuna` do IOI: Escala normalizada × ausência relativa de APLs de agroindústria com polo no território | Card e tabela do Panorama |
| **Oportunidades e Desafios** | Textos gerados por regras em `oportunidadesHtml()` e `gargalosHtml()` a partir das bases, inclusive mecanização, certificação e concentração produtiva | Cards abertos no topo do Panorama |

O IOI é **relativo aos 27 territórios**, não uma medida absoluta de retorno ou viabilidade. Os pesos não foram alterados na v18 nem na v19. A v19 **recalculou** IDA, Densidade e IOI somente onde a correção de territórios SIPAF mudou as contagens, usando a mesma fórmula e normalização; o script `audit_data.mjs` reproduz os 27 valores com zero divergência.

### 3.1 Efeito da correção SIPAF (D-001)

| Território | nSipafEmp | nSipafProd | IDA | Densidade | IOI | Posição |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Semiárido Nordeste II | 0 → 11 | 0 → 119 | 0,22 → 0,83 | 10 → 45 | 37,1 → 46,0 | 15º → 11º |
| Metropolitano de Salvador | 0 → 6 | 0 → 75 | 0,15 → 0,62 | 3 → 23 | 14,4 → 19,2 | 25º → 24º |
| Médio Rio de Contas | 0 → 2 | 0 → 12 | 0,13 → 0,25 | 3 → 10 | 36,9 → 38,5 | 16º → 15º |

Os demais 24 territórios mantiveram valores. O top 9 do IOI permaneceu igual. O changelog completo está em `data/CHANGELOG.md`.

## 4. Achados de qualidade — situação após a v19

| ID | Situação | Evidência / tratamento | O que permanece |
| --- | --- | --- | --- |
| **D-01** | **Resolvido na curadoria** | Três aliases SIPAF normalizados; `nSipafEmp` 190 → 209 e `nSipafProd` 2.344 → 2.550; IDA/Densidade/IOI recalculados e auditados. | Comunicar a mudança de ranking e registrar a versão; nenhum valor foi alterado no bruto. |
| **D-02** | **Mitigado e explícito** | `status`, `anoReferencia`/`vintageLabel`, `fontePrimaria`, `municipiosNaoOficiais` e filtro por status na aba APLs. O catálogo mantém 91 registros (52 consolidados, 38 históricos, 1 proposta). | **Decisão D-006 aprovada em 16/12/2026:** manter a regra vigente para `2026.12.15-v1`; índices usam APLs com polo conforme reconciliados e não são restritos aos 52 consolidados nesta versão. Nova revisão metodológica exigirá novo registro de decisão ([DECISOES.md](DECISOES.md)). |
| **D-03** | **Resolvido na curadoria** | “Vale do Rio Gavião” separado em `municipiosNaoOficiais`; contagem oficial 247 → 246. | Confirmar com a fonte se a localidade tem outro enquadramento geográfico. |
| **D-04** | **Documentado** | Censo com 416 municípios; Madre de Deus sem registro e sem imputação. `summary.censo.municipalities = 416`. | Explicitar cobertura em publicações; verificar se a ausência é da fonte ou perda de ETL. |
| **D-05** | **Mitigado na interface** | PAM marcada como preliminar na Visão geral, aba, fontes e rótulos; KPI explicita o tipo de lavoura. Total R$ 56,2 bi efetivamente soma temporárias e permanentes. | **Decisão D-004 aprovada em 16/12/2026:** manter a PAM 2025 como preliminar, “Temporária” como recorte padrão e “Total” explícito, sem confirmação externa do IBGE nem alteração do snapshot ([DECISOES.md](DECISOES.md)). |
| **D-06** | **Parcialmente visível** | Campos ausentes permanecem nos dados; KPIs e títulos falam em “plano declarado”. | Padronizar preenchimento na origem; distinguir “não informado” de “não possui”. |
| **D-07** | **Resolvido** | Snapshot bruto + dez camadas + ETL determinístico + manifesto com hashes/gzip + changelog + verificador de performance. `DATA` não está mais no HTML. | Manter o pipeline em futuras atualizações; CI ainda é backlog (ENG-404). |
| **D-08** | **Aceito como limitação conhecida (16/12/2026)** | Geo e `censo.mun` seguem sem proveniência/versão completa no HTML. Não houve validação independente, licença nova ou checksum de origem. | **Decisão D-008 aprovada em 16/12/2026:** manter as notas de origem declaradas e registrar URL, data, versão e licença caso as malhas sejam atualizadas em versão futura; não afirmar validação independente ([DECISOES.md](DECISOES.md)). |
| **D-09** | **Resolvido na curadoria** | Quatro rótulos PAM canônicos nas camadas; o bruto preserva os originais; mapa em `data/reference/crop-labels.json`. | Corrigir também na origem do ETL upstream. |
| **D-10** | **Esclarecido** | O IOI original é reproduzido pela fórmula contínua (0 divergências nos 27); os componentes exibidos são arredondados, então recompor a partir deles pode diferir até ~0,35 ponto. | Documentação metodológica explica o arredondamento; não é erro de dado. |

### Observações metodológicas adicionais

- **Censo:** agricultura familiar segue os critérios da Lei nº 11.326/2006; PRONAMP é o médio produtor rural. Os recortes não são exaustivos ou mutuamente exclusivos em todos os casos; valores “X” são sigilo estatístico.
- **SIPAF e orgânicos:** refletem certificação/registro; ausência de selo não significa ausência de produção.
- **CNPJ:** considera a atividade **principal** declarada; atividade secundária agroindustrial não basta. A data de referência é outubro/2026.
- **Oportunidades e Desafios:** regras e thresholds do código, não validação qualitativa de campo.
- **Contagem de APLs e municípios:** a aba APLs conta APLs que incluem o polo **ou** algum município da lista; `territorioAgg.nApls` usa apenas o polo.
- **Acesso aos dados:** o carregamento de runtime exige HTTP(S). O snapshot bruto e as camadas podem ser lidos diretamente no repositório ou via `node scripts/audit_data.mjs`.

## 5. Decisões encerradas e próximos passos de dados

Em **16/12/2026**, o responsável do projeto confirmou as decisões técnicas pré-aprovadas, registradas em [DECISOES.md](DECISOES.md): **D-004** (PAM 2025 preliminar, recorte padrão “Temporária”, sem validação externa do IBGE), **D-006** (metodologia vigente de `2026.12.15-v1`, incluindo pesos/fórmula do IOI, thresholds, classificação SIPAF e uso de APLs com polo, sem restringir aos consolidados nesta versão) e **D-008** (proveniência/licenciamento das malhas aceitos como limitação conhecida). A Fase 0 fica **encerrada para este dataset**, sem alteração de valores, e estes itens deixam de ser pendências decisórias. O aceite é do tratamento no painel, não validação externa independente das fontes.

Para futuras atualizações de dados (não bloqueiam `2026.12.15-v1`):

1. Se houver nova publicação do IBGE ou decisão de revisar pesos/thresholds/classificações, registrar nova decisão e gerar nova versão versionada com changelog;
2. Se houver atualização das malhas geográficas, registrar URL, data, versão e licença das geometrias e de `censo.mun`;
3. Conferir URLs, datas e eventuais atualizações das bases externas; não houve validação independente nesta entrega;
4. Manter o pipeline no CI (`build_data.mjs --check`, `audit_data.mjs --strict`, `verify_data.mjs`), já executado em pull requests, com atualização versionada das camadas.

## 6. Fontes declaradas no HTML (checklist)

- [ ] Observatório APL / Cadastro de APLs Brasileiros (2022): https://www.gov.br/empresas-e-negocios/pt-br/portais-desconhecidos/observatorioapl
- [ ] SIPAF / SDR-BA: https://www.portalsdr.ba.gov.br/_portal/Sipaf/pessoa/empreendimentos
- [ ] PAM / IBGE: https://sidra.ibge.gov.br/pesquisa/pam/tabelas
- [ ] Censo Agropecuário 2017 / IBGE: https://censoagro2017.ibge.gov.br/
- [ ] CNPO / MAPA: http://mapa-indicadores.agricultura.gov.br/publico/extensions/CNPO_Painel_de_Indicadores/CNPO_Painel_de_Indicadores.html
- [ ] CNPJ / Receita Federal: https://arquivos.receitafederal.gov.br/index.php/s/gn672Ad4CF8N6TK?dir=/Dados/Cadastros/CNPJ
- [ ] Favro e Alves (2020): https://rpa.sede.embrapa.br/RPA/article/download/1534/pdf/3394
- [ ] Territórios de Identidade: SEI / SDR-BA — Lei nº 13.214/2014 (sem URL no HTML)
- [ ] Malhas geográficas e `censo.mun`: sem URL/versão no HTML — **lacuna**

Os links foram preservados como estavam no painel; alguns podem mudar de endereço. A conferência de disponibilidade e licença de cada base continua sendo parte da Fase 0.

# Dados, origens e limites do painel

Documento de referência da auditoria estática realizada em **15/12/2026** sobre o objeto `DATA` embutido em [index.html](../index.html). O objetivo é responder: **quais dados formam o painel, de onde vêm, como são transformados e onde estão as fragilidades**.

> O painel é um **snapshot estático**. Não há coleta ao vivo, API ou banco de dados externo no repositório. Todos os números estão no JSON dentro do HTML e só mudam com nova geração do arquivo. As origens abaixo são as declaradas pelo próprio painel; não houve download e validação independente das bases originais nesta entrega.

## 1. Tamanho e organização do snapshot

| Item | Valor |
| --- | ---: |
| Tamanho de `index.html` | 4.733.443 bytes (≈ 4,7 MB) |
| Conteúdo do objeto `DATA` | 4.164.439 caracteres (≈ 4,16 MB) |
| Linhas do arquivo | cerca de 2.900 linhas, com o JSON em uma única linha |
| Municípios oficiais | 417 |
| Territórios de Identidade | 27 |
| Geometrias municipais | 417 polígonos/anel(éis) |
| Contornos territoriais | 27 geometrias |

O objeto `DATA` tem 24 chaves: `apls`, `sipaf`, `pam`, `pamPerm`, `pamCultivos`, `censo`, `organicos`, `emp`, `territorioAgg`, `municipiosOficiais`, `municipiosGeo`, `terrGeo`, `municipioIndex`, `municipioTerritorio`, `municipioCodigo`, `territoriosList`, `bounds`, `totals`, `macroCounts`, `stateValorByCult`, `stateValorTotal`, `stateValorTotalTemp`, `munLQ` e `munPam`. Além dessas, o JavaScript calcula índices e agregações em tempo de execução.

## 2. Bases de origem

### 2.1 Arranjos Produtivos Locais (APLs)

- **Fonte declarada no painel:** Governo Federal — Observatório APL / Empresas & Negócios, *Cadastro de APLs Brasileiros* (2022); BNDES, UFBA e RedeSist, *Arranjo Produtivo Local e Política Pública na Bahia* (2014); registros históricos de estudos acadêmicos e imprensa.
- **Links presentes no HTML:** [Observatório APL](https://www.gov.br/empresas-e-negocios/pt-br/portais-desconhecidos/observatorioapl).
- **Registros:** 91 APLs, 90 com município-polo mapeado.
- **Campos:** `nome`, `setor`, `cnae`, `atividade`, `produtos`, `especializacao`, `cidade` (polo), `municipiosLista`, `produtores`, `plano`, `origem`.
- **Filtro aplicado na base:** foram excluídos 22 dos 113 arranjos sem relação com agroindústria (serviços, turismo, TI, indústria não alimentar, mineração e setores não determinados), conforme texto da aba.
- **Origem declarada por registro (`origem`):**

| Origem do registro | Quantidade |
| --- | ---: |
| Cadastro de APLs Brasileiros (2022) | 52 |
| RedeSist/BNDES, Nota Técnica 02 (dados de 2008–2009) | 29 |
| Estudo acadêmico (identificação estatística, RAIS 2010) | 7 |
| Estudo acadêmico | 1 |
| Estudo acadêmico (proposta de implantação) | 1 |
| Imprensa (citado como polo) | 1 |

**Leitura:** apenas 52 registros são do cadastro mais recente. Os outros 39 têm origem histórica ou não cadastral; um deles é uma proposta sem município. O painel não separa visualmente “APL consolidado” de “registro histórico” ou “proposta”.

### 2.2 Agricultura familiar certificada — SIPAF

- **Fonte declarada:** Secretaria de Desenvolvimento Rural da Bahia (SDR-BA), Selo de Identificação da Participação da Agricultura Familiar (SIPAF), produtos da agricultura familiar certificados, 2026.
- **Link no HTML:** [SIPAF — empreendimentos](https://www.portalsdr.ba.gov.br/_portal/Sipaf/pessoa/empreendimentos).
- **Estrutura:** 2.550 registros produto × empreendimento; 209 empreendimentos únicos (nomes únicos e combinações empreendimento + município também 209); 2.085 nomes de produto; 25 categorias; 111 municípios; 26 rótulos de território.
- **Campos:** `t` (território), `m` (município), `e` (empreendimento), `p` (produto), `tp` (categoria), `u` (unidade).
- **Classificação de cadeia feita pelo painel:** `processado`, `in natura` e `não alimentício`. A regra está em `TP_CLASS`/`tpClass` no JavaScript: categorias como hortifruti, ovos, sementes, cereais e amêndoas são consideradas *in natura*; artesanato, borracha e cosmético, *não alimentício*; as demais são *processado*. **Essa classe é uma classificação do painel, não um campo oficial do SIPAF.**
- **Contagem de empreendimentos por classe:** 175 têm ao menos um produto classificado como processado; 32 certificam apenas produtos *in natura* (sem nenhum processado); 13 têm ao menos um produto não alimentício; 76 têm ao menos um produto *in natura* (podendo também ter processados). Um empreendimento pode aparecer em mais de uma classe.

### 2.3 Produção Agrícola Municipal — PAM

- **Fonte declarada:** IBGE, Pesquisa Agrícola Municipal (PAM) 2025; lavouras temporárias e permanentes; resultados preliminares conforme o painel.
- **Links no HTML:** [PAM — tabelas SIDRA](https://sidra.ibge.gov.br/pesquisa/pam/tabelas).
- **Estrutura por município × cultivo:** vetor de cinco posições — área plantada (ou destinada à colheita, no caso de permanente), área colhida, quantidade produzida, rendimento médio e valor da produção. Unidades variam por cultura; para algumas lavouras permanentes há unidades específicas em `pamPerm.units`.
- **Cobertura:** 417 municípios com `Total`; 44 culturas temporárias listadas (29 com produção positiva em algum município) e 39 permanentes listadas (26 com produção positiva).
- **Valores de referência:**

| Recorte | Valor da produção (mil R$) | Área (ha) | Municípios com produção |
| --- | ---: | ---: | ---: |
| Lavouras temporárias | 34.624.728 | 3.821.692 | 413 |
| Lavouras permanentes | 21.609.494 | 960.568 | 384 |
| **Total (temporárias + permanentes)** | **56.234.222** | **4.782.260** | — |

Os valores estão em milhares de reais correntes e são apresentados pelo painel em reais (`money()` multiplica por 1.000). O total estadual de R$ 56,2 bi é a soma das duas tabelas. A aba PAM abre em “Lavoura temporária”, com R$ 34,6 bi; o tipo “Total (temporária + permanente)” soma apenas o `Total`, sem abertura por cultura.

- **Campos de culturas truncados no JSON:** `Algodão herbáceo (em c...`, `Algodão arbóreo (em ca...`, `Borracha (látex coagul...` e `Chá-da-índia (folha ve...`. A v18 corrige **apenas a exibição** com `CULT_LABEL`; as chaves originais foram preservadas.

### 2.4 Censo Agropecuário 2017

- **Fonte declarada:** IBGE, Censo Agropecuário 2017; o HTML cita as tabelas SIDRA 6778, 6897, 6872 e 6857 e “cadastro de endereços dos estabelecimentos agropecuários”.
- **Link no HTML:** [Censo Agropecuário 2017](https://censoagro2017.ibge.gov.br/).
- **Estrutura:** três recortes (`tot` total, `af` agricultura familiar, `pronamp` médio produtor rural) para 416 municípios e um agregado da Bahia (`ba`). Os campos por município incluem estabelecimentos, acesso à energia, número de estabelecimentos com produção, valores de produção animal/vegetal, máquinas e implementos, irrigação por método e tratores.
- **Cobertura:** **416 dos 417 municípios oficiais**; falta **Madre de Deus**. A base marca o município como sem dado no mapa. Os totais dos 416 municípios fecham com o agregado da Bahia: 762.848 estabelecimentos no total, 593.411 de agricultura familiar (77,8%) e 168.943 PRONAMP (22,1%).
- **Valores desidentificados:** o IBGE suprime alguns valores (apresentados como “X” no painel, em cinza) para proteger sigilo estatístico (Lei nº 5.534/1968). Os percentuais e mapas tratam esses casos separadamente; eles não entram como zero.
- `DATA.censo.mun` tem 416 registros com `est` e `rur`; o código a chama de `CNEFE`. O HTML não detalha a série; convém confirmar com a fonte se `rur` representa endereços/estabelecimentos rurais e qual edição foi usada.

### 2.5 Produtores orgânicos — CNPO

- **Fonte declarada:** Ministério da Agricultura e Pecuária (MAPA), Cadastro Nacional de Produtores Orgânicos (CNPO), 2025, recorte da Bahia, **apenas associações e cooperativas**.
- **Link no HTML:** [Painel CNPO](http://mapa-indicadores.agricultura.gov.br/publico/extensions/CNPO_Painel_de_Indicadores/CNPO_Painel_de_Indicadores.html).
- **Registros:** 7 organizações (4 associações, 3 cooperativas), em 9 municípios citados e 6 territórios; todas marcadas como ativas. `nProdutos`: 53, 38, 14, 4, 2, 2 e 0; `nMembros`: 6, 1, 1, 60, 1, 1 e 1.
- **Campos:** `nome`, `tipo`, `cidades`, `territorios`, `produtos`, `nProdutos`, `nMembros`, `escopos`, `mecanismo`, `ativo`.
- Produtores individuais não entram nesse bloco nem no componente de Diferenciação do IOI.

### 2.6 Estabelecimentos agroindustriais — CNPJ

- **Fonte declarada:** Receita Federal do Brasil, Cadastro Nacional da Pessoa Jurídica (CNPJ), dados abertos de **outubro de 2026**; delimitação de agroindústria baseada em **Favro e Alves (2020)**.
- **Links no HTML:** [dados abertos do CNPJ](https://arquivos.receitafederal.gov.br/index.php/s/gn672Ad4CF8N6TK?dir=/Dados/Cadastros/CNPJ) e [artigo de Favro e Alves](https://rpa.sede.embrapa.br/RPA/article/download/1534/pdf/3394).
- **Universo:** estabelecimentos (matrizes e filiais) ativos na Bahia, classificados pela **atividade econômica principal**, nas subclasses do conceito restrito de agroindústria e nas divisões 01 a 03 da CNAE (agropecuária, produção florestal e pesca). Entram MEIs, empresários individuais e cooperativas.
- **Funil de limpeza declarado em `DATA.emp.resumo`:**

| Etapa | Quantidade |
| --- | ---: |
| Registros recebidos | 17.556 |
| Excluídos — serviços de alimentação | 2.358 |
| Retirados — D2/D3 (não detalhado no HTML) | 482 |
| Retirados — fora da lista de subclasses | 2.803 |
| **Base final** | **11.913** |

- **Cobertura:** 11.913 CNPJs únicos, em 411 municípios; `agg` tem 6.443 combinações de município × CNAE × natureza × porte e soma os mesmos 11.913. `DATA.emp` tem 25 segmentos e 151 descrições de CNAE; 75 subclasses na lista restrita de agroindústria.
- **Campos da lista:** CNPJ, razão social (sem CPF de empresário individual), nome fantasia, índice do município, CNAE, natureza jurídica, porte, ano de início e indicador de filial. O código formata o CNPJ e traz uma lista de subclasses ausentes/desativadas em `EMP_ABSENT`.
- **Nota de privacidade:** são dados públicos de pessoas jurídicas; a base contém nome de empresários individuais/MEIs e CNPJ. Publicação e uso devem observar LGPD e política de dados do projeto.

### 2.7 Territórios de Identidade e geografias

- **Fonte declarada:** SEI e SDR-BA; Lei estadual nº 13.214/2014; 27 Territórios de Identidade; 417 municípios oficiais.
- `municipioCodigo` contém o código IBGE de cada município; `municipiosGeo` e `terrGeo` têm os polígonos usados nos mapas SVG; `municipioTerritorio` faz o de-para município → território.
- **Limitação:** o HTML não registra URL, data de download nem versão das malhas geográficas. Antes de publicação externa, documentar a fonte e a licença das geometrias.

## 3. Indicadores e agregações

Os indicadores estão descritos nas notas metodológicas da aba Panorama (`methodologyNotes()`). Resumo:

| Indicador | Fórmula / regra | Onde é usado |
| --- | --- | --- |
| **QL — Quociente Locacional** | `(VP_mc / VP_m) ÷ (VP_Bc / VP_B)` para o tipo de lavoura selecionado; QL ≥ 1 indica especialização; o painel exibe especializações acima de piso de produção (R$ 200 mil se município; R$ 1 milhão caso contrário) | Aba PAM e gráfico de especialização |
| **IOI — Índice de Oportunidade de Investimento** | `100 × [0,30·Escala + 0,25·Densidade + 0,30·Verticalização + 0,15·Diferenciação]`; cada componente normalizado min–max entre os 27 territórios; Escala = log10 do valor PAM (temporárias + permanentes); Densidade = APLs com polo + empreendimentos SIPAF + orgânicos; Verticalização = Escala × (1 − APLs de agroindústria / APLs); Diferenciação = nº de associações/cooperativas de orgânicos | Ranking, mapa e tabela do Panorama |
| **IDA — Índice de Densidade Institucional** | `(nAPL_t + nSIPAF_t + nOrg_t) ÷ nMunicípios_t`; APLs contados pelo município-polo, de todos os setores da base | Componente da Densidade e card do Panorama |
| **Oportunidades de Verticalização (0–100)** | componente `lacuna` do IOI: Escala normalizada × ausência relativa de APLs de agroindústria com polo no território | Card e tabela do Panorama |
| **Oportunidades e Desafios** | Textos gerados por regras em `oportunidadesHtml()` e `gargalosHtml()` a partir das bases, inclusive mecanização, certificação e concentração produtiva | Cards abertos no topo do Panorama |

Os pesos do IOI são uma escolha metodológica do painel; não foram alterados na v18. O índice é **relativo aos 27 territórios**, não uma medida absoluta de retorno ou de viabilidade. A escala logarítmica reduz a influência de valores extremos, mas o Oeste continua concentrando o valor agrícola.

## 4. Achados de consistência e qualidade

| ID | Severidade | Achado e evidência | Impacto | Encaminhamento |
| --- | --- | --- | --- | --- |
| **D-01** | Alta | **SIPAF fora do agregado territorial.** 209 empreendimentos únicos nos registros; `territorioAgg.nSipafEmp` soma 190. Três grafias não oficiais: `Semi-Árido Nordeste II` (11 empreendimentos), `Médio Rio das Contas` (2) e `Metropolitana de Salvador` (6). Os três territórios ficam com `nSipafEmp = 0` no agregado. | Subestima IDA e o componente de densidade do IOI; filtros por território na aba SIPAF podem não encontrar esses empreendimentos. | Normalizar o de-para na origem; recalcular `nSipafEmp`, `nSipafProd`, IDA, densidade e IOI; registrar nova versão e revisar ranking. **Não corrigido silenciosamente na v18.** |
| **D-02** | Alta | **APLs de épocas e naturezas diferentes no mesmo total.** 52/91 são de 2022; 29 são RedeSist/BNDES (2008–2009); 7 são identificação estatística RAIS 2010; 1 é estudo acadêmico; 1 é imprensa; 1 é `Mamona para biodiesel (proposta)`. | Comparar territórios pode confundir existência atual com registro histórico ou proposta; a proposta sem município entra no KPI de 91 mas não nos 90 agregados com polo. | Criar campos `status` (consolidado/proposta), `ano_referencia` e `fonte_primaria`; permitir filtro/realce de vintagem; decidir se proposta deve sair do total principal. |
| **D-03** | Média | **Município não oficial em APL.** `Vale do Rio Gavião` aparece em `municipiosLista` e não está entre os 417 municípios oficiais. | KPI de APLs mostra 247 municípios abrangidos, contra 246 no objeto `totals`; mapa/agregações podem ficar inconsistentes. | Confirmar se é região, erro de digitação ou município de outro estado; corrigir o de-para e documentar. |
| **D-04** | Média | **Censo 2017 sem Madre de Deus.** 416 municípios têm registro; a lista oficial tem 417. Os 416 fecham com o total da Bahia. | Cobertura municipal incompleta; gráficos estaduais ficam corretos, mas o município não tem leitura no Censo. | Explicitar cobertura em notas e publicações; verificar se é ausência real da base ou perda no ETL. |
| **D-05** | Média | **PAM 2025 preliminar e default de lavoura temporária.** O total de R$ 56,2 bi (temporárias + permanentes) é a soma das duas tabelas; a aba PAM abre em “Temporária” (R$ 34,6 bi). | Um leitor apressado pode comparar R$ 34,6 bi como se fosse toda a produção agrícola. | v18 explicita o tipo no rótulo do KPI e mostra o total na Visão geral; confirmar vigência dos resultados preliminares e avaliar abrir em “Total” ou exibir comparação fixa. |
| **D-06** | Média | **Campos ausentes nos APLs.** 39 registros sem produtos informados, 47 sem especialização, 10 sem CNAE/atividade e 35 com plano em branco. O KPI “com plano de desenvolvimento” (44) considera apenas “Sim” iniciado; 35 em branco viram “sem plano”. | Pode haver subestimação de informações por lacuna de preenchimento; “sem plano declarado” é diferente de “não possui plano”. | Trocar rótulos para “plano declarado” e “não informado”; padronizar campos no cadastro; não inferir ausência como fato. |
| **D-07** | Média | **HTML como única fonte dos dados.** Não há microdados, script de ETL, checksum ou versionamento do snapshot; `DATA` tem 4,16 MB em linha única. | Não é possível reproduzir, atualizar ou auditar a transformação a partir do repositório. | Publicar pacote de dados versionado, scripts de extração/limpeza, dicionário e changelog; fazer o app consumir JSON/CSV versionados. |
| **D-08** | Baixa | **Geo e Censo sem proveniência completa.** `municipiosGeo`/`terrGeo` não citam URL/versão; `censo.mun` é chamado de CNEFE no código, mas o HTML não documenta a série. | Risco de uso de malha desatualizada e dificuldade de reprodução. | Registrar fonte, data e licença das malhas; documentar o que é `censo.mun`. |
| **D-09** | Baixa | **Rótulos truncados em culturas PAM.** Quatro chaves do JSON vieram truncadas com `...`. | Nomes incompletos em gráficos, tabelas e CSV; pode confundir culturas semelhantes. | v18 corrige a exibição via `CULT_LABEL`, sem tocar no JSON. Corrigir também na origem do ETL. |
| **D-10** | Baixa | **Arredondamento do IOI.** Recalcular o IOI a partir dos componentes já arredondados difere em até 0,35 ponto do valor exibido. | Não altera ranking de forma perceptível, mas a fórmula exibida não reproduz exatamente o valor com os componentes da tela. | Documentar arredondamento ou recalcular/exibir componentes com precisão suficiente. |

### Observações metodológicas adicionais

- **Censo:** a classificação de agricultura familiar segue os critérios da Lei nº 11.326/2006 descritos no painel; PRONAMP é o recorte de médio produtor rural. Não são universos exaustivos somados: há estabelecimentos fora dos dois recortes.
- **SIPAF e orgânicos:** nem toda produção familiar ou orgânica é certificada; a ausência de selo não significa ausência de produção. Os dados refletem certificação/registro.
- **CNPJ:** a atividade é a **principal** declarada; uma empresa com atividade secundária agroindustrial não entra se a principal for outra. O conceito restrito deixa de fora serviços de alimentação e subclasses de vínculo fraco. A data de referência é outubro/2026.
- **Oportunidades e Desafios:** as frases são geradas por regras e thresholds do código; não passaram por validação qualitativa de campo. Usar como pista de investigação, não como conclusão.
- **Contagem de APLs e municípios:** a aba APLs conta APLs que incluem o município-polo **ou** algum município da lista; o agregado territorial `nApls` usa apenas o polo. Isso é intencional no código, mas exige leitura atenta ao comparar números entre telas.

## 5. Ordem recomendada de tratamento (P0 de dados)

1. **Reconciliar SIPAF:** criar tabela oficial de territórios, normalizar os três aliases e recalcular os agregados; revisar ranking e registrar a mudança em changelog.
2. **Separar APLs por vintagem e status:** incluir coluna de fonte, ano e status (consolidado, histórico, proposta); decidir regra de exclusão de propostas do total principal.
3. **Corrigir o município não oficial** e registrar a cobertura do Censo (Madre de Deus).
4. **Publicar o pacote de dados bruto e o ETL** com checksums, licenças e data de referência, além de confirmar a vigência da PAM 2025 preliminar.
5. **Validar com os responsáveis técnicos** os pesos do IOI, os thresholds de Oportunidades/Desafios e a classificação de cadeias do SIPAF.

Esses itens estão detalhados como Fase 0 em [ROADMAP_UI_UX.md](ROADMAP_UI_UX.md).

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

Os links foram preservados como estavam no painel; alguns podem mudar de endereço. A conferência de disponibilidade e licença de cada base deve fazer parte da Fase 0.

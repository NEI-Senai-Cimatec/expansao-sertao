# Expansão Certão · Painel de Inteligência Territorial

Painel territorial do **Projeto Expansão SENAI CIMATEC Sertão** para leitura integrada da agroindústria e da agricultura familiar na Bahia. Reúne produção agrícola, Censo Agropecuário, certificação SIPAF, Arranjos Produtivos Locais (APLs), orgânicos e estabelecimentos agroindustriais em uma aplicação web autocontida.

[Repositório no GitHub](https://github.com/NEI-Senai-Cimatec/expansao-certao) · [Abrir o painel](index.html) · [Dados e origens](docs/DADOS_E_ORIGENS.md) · [Roadmap de UI/UX](docs/ROADMAP_UI_UX.md) · [Paleta](docs/PALETA.md)

![Prévia da Visão geral do painel em desktop](docs/img/overview-desktop.png)

## Visão geral

O painel foi desenhado para apoiar a resposta a três perguntas: **onde há escala produtiva**, **quem já está organizado** e **onde faltam etapas de beneficiamento ou diferenciação**. Ele é uma ferramenta de diagnóstico e priorização; os índices não são previsões de retorno financeiro.

O projeto está organizado em cinco frentes de dados e uma camada de síntese:

| Área | O que responde | Principais recursos |
| --- | --- | --- |
| **Panorama & Oportunidades** | Quais territórios combinaram escala, lacuna de processamento e base institucional? | Ranking dos 27 Territórios de Identidade, IOI, IDA, Oportunidade de Verticalização, mapa e leitura automática de oportunidades e desafios |
| **Produção Agrícola** | Quais culturas têm valor, área e especialização em cada município? | PAM 2025 (lavouras temporárias e permanentes), mapas, rankings, tabela por município e Quociente Locacional (QL) |
| **Agricultura familiar e médio produtor rural** | Qual é o público, o que produz e em que condições? | Censo Agropecuário 2017 (total, agricultura familiar e PRONAMP) e Certificação SIPAF 2026 |
| **Arranjos Produtivos Locais** | Onde as cadeias já estão organizadas e quem são os interlocutores? | 91 APLs, mapa de abrangência, atividades econômicas, municípios e produtos/serviços |
| **Agroindústrias** | Quantos e quais estabelecimentos agroindustriais ativos existem? | Base CNPJ de outubro/2026 por município, CNAE, porte e natureza jurídica, com busca e nota de limpeza |
| **Orgânicos (dentro do Panorama)** | Onde há associações e cooperativas de orgânicos? | 7 organizações do CNPO usadas no componente de Diferenciação do IOI |

Recursos transversais: filtros por território e município; busca por itens/produtos nas abas de APLs e certificação; seleção por mapa, barra ou linha de tabela; estado do recorte no hash da URL; textos de “como interpretar”; e download dos dados filtrados em CSV.

## Como abrir

Não há build, servidor ou dependência externa em tempo de execução. Basta abrir [index.html](index.html) em um navegador moderno.

```powershell
# Opcional: servir localmente na porta 8000
python -m http.server 8000
# depois abra http://localhost:8000/
```

O arquivo é autocontido: CSS, JavaScript, logotipos, geometrias e dados estão embutidos. O hash da URL preserva o recorte, por exemplo `index.html#pam?tipo=temp&terr=...&cult=...` (o parâmetro `terr` usa o nome do território).

## Números de referência do snapshot atual

| Indicador | Valor | Observação |
| --- | ---: | --- |
| Territórios de Identidade | 27 | Cobertura estadual |
| Municípios oficiais | 417 | Granularidade municipal dos mapas |
| Valor da produção agrícola — PAM 2025 | R$ 56,2 bi | Lavouras temporárias (R$ 34,6 bi) + permanentes (R$ 21,6 bi), em valores correntes |
| Estabelecimentos agroindustriais ativos | 11.913 | CNPJ, outubro/2026, em 411 municípios |
| Estabelecimentos rurais — Censo 2017 | 762.848 | Agricultura familiar: 593.411 (77,8%); PRONAMP: 168.943 |
| Empreendimentos com SIPAF | 209 | 2.550 registros produto × empreendimento, em 111 municípios |
| APLs agroindustriais | 91 | 52 do cadastro de 2022; os demais vêm de bases e estudos de períodos anteriores |
| Associações e cooperativas de orgânicos | 7 | CNPO 2025, 6 territórios |
| Top 3 do IOI | Bacia do Rio Grande (77,2), Sertão do São Francisco (71,6), Baixo Sul (68,1) | Índice relativo de 0 a 100 entre os 27 territórios |

> **Escopo desta entrega:** a v18 faz uma primeira passada de UI/UX e documenta o snapshot existente. Ela **não refez as extrações nem alterou o modelo analítico**. A auditoria encontrou inconsistências que precisam ser tratadas antes de uso externo mais amplo — veja a seção seguinte e [Dados e origens](docs/DADOS_E_ORIGENS.md).

## Dados e origens — resumo

As fontes e os períodos abaixo são os **declarados dentro do HTML** (objeto `DATA` e constantes `SRC`). O detalhamento, as fórmulas e os campos estão em [docs/DADOS_E_ORIGENS.md](docs/DADOS_E_ORIGENS.md).

| Base | Origem declarada | Período | Uso principal |
| --- | --- | --- | --- |
| **APLs** | Observatório APL / Governo Federal — Cadastro de APLs Brasileiros; BNDES, UFBA e RedeSist; estudos acadêmicos e imprensa em registros históricos | 2022, 2008–2009, RAIS 2010 e outras referências | Aba de APLs e componentes de densidade/verticalização do IOI. Foram excluídos 22 dos 113 arranjos sem relação com agroindústria. |
| **Agricultura familiar certificada** | SDR-BA — Selo de Identificação da Participação da Agricultura Familiar (SIPAF) | 2026 | Certificação na aba de Agricultura Familiar e densidade institucional no Panorama |
| **Produção agrícola municipal** | IBGE — Pesquisa Agrícola Municipal (PAM), lavouras temporárias e permanentes | 2025 (resultados preliminares, conforme o painel) | Aba PAM, QL, escala e verticalização no IOI |
| **Censo Agropecuário** | IBGE — Censo Agropecuário 2017 (SIDRA; tabelas 6778, 6897, 6872 e 6857; cadastro de endereços) | 2017 | Abas de Agricultura Familiar e PRONAMP; mecanização no Panorama |
| **Orgânicos** | MAPA — Cadastro Nacional de Produtores Orgânicos (CNPO), recorte de associações e cooperativas da Bahia | 2025 | Diferenciação no IOI e bloco de organizações no Panorama |
| **Agroindústrias** | Receita Federal — dados abertos do CNPJ, com delimitação de agroindústria baseada em Favro e Alves (2020) | outubro/2026 | Aba de Agroindústrias e cruzamentos com cadeias no Panorama |
| **Territórios de Identidade** | SEI e SDR-BA (Lei nº 13.214/2014) | vigente | Agregação territorial dos indicadores e mapas |

Os índices do Panorama são **elaboração própria** do painel:

- **QL (Especialização Produtiva):** `(VP do cultivo no município / VP total do município) ÷ (VP do cultivo na Bahia / VP total da Bahia)`.
- **IOI (Índice de Oportunidade de Investimento):** `100 × [0,30·Escala + 0,25·Densidade + 0,30·Oportunidade de Verticalização + 0,15·Diferenciação]`, com componentes normalizados de 0 a 100 entre os 27 territórios.
- **IDA (Índice de Densidade Institucional):** `(nº de APLs com polo no território + nº de empreendimentos SIPAF + nº de associações/cooperativas de orgânicos) ÷ nº de municípios do território`.
- **Oportunidade de Verticalização:** `Escala × (1 − participação de APLs de agroindústria entre os APLs com polo no território)`.

O texto de “Oportunidades” e “Desafios” é gerado por regras no próprio JavaScript a partir dessas bases; não é uma validação de campo nem uma recomendação de investimento.

## Achados de dados que merecem atenção

1. **SIPAF: 19 empreendimentos fora do agregado territorial.** Há 209 empreendimentos únicos no detalhe, mas `territorioAgg.nSipafEmp` soma 190. Três rótulos de território nos registros SIPAF não coincidem com a lista oficial (`Semi-Árido Nordeste II`, `Médio Rio das Contas` e `Metropolitana de Salvador`). Isso afeta IDA e o componente de densidade do IOI e precisa ser corrigido na fonte do ETL, com recálculo e validação dos indicadores.
2. **APLs misturam épocas e naturezas.** Dos 91 registros, 52 são do cadastro de 2022; 29 vêm da base RedeSist/BNDES (dados de 2008–2009), 7 de identificação estatística com RAIS 2010, 2 de estudos acadêmicos e 1 de imprensa. Um registro é explicitamente uma **proposta** (“Mamona para biodiesel (proposta)”), sem município-polo, e por isso o total de 91 no mapa não fecha com os 90 APLs com polo usados no agregado territorial.
3. **Um “município” de APL não é oficial.** A lista de municípios dos APLs contém `Vale do Rio Gavião`, que não está entre os 417 municípios oficiais; é a origem da diferença entre 247 municípios abrangidos na aba de APLs e 246 no objeto `totals`.
4. **Censo 2017 tem 416 municípios.** Madre de Deus não aparece na base do Censo; o painel já usa cinza para “sem dado”, mas a cobertura deve ser explicitada em publicações.
5. **PAM 2025 é preliminar e a abertura da aba mostra apenas lavouras temporárias.** O total estadual de R$ 56,2 bi (temporárias + permanentes) aparece na Visão geral; ao abrir PAM, o recorte padrão é “Temporária”, com R$ 34,6 bi. A v18 tornou o rótulo do KPI explícito; é preciso confirmar se a versão preliminar ainda é a vigente.
6. **O HTML é a única fonte dos microdados.** Não há arquivos brutos, scripts de extração, checksums, versão do ETL nem trilha de atualização. A reprodução dos números depende hoje de ler o JSON embutido no próprio HTML.

As inconsistências **não foram mascaradas** nesta entrega: os dados e indicadores não foram recalculados. O tratamento proposto está na Fase 0 do [roadmap](docs/ROADMAP_UI_UX.md), e o diagnóstico completo está em [docs/DADOS_E_ORIGENS.md](docs/DADOS_E_ORIGENS.md).

## Primeira passada de UI/UX — v18

O que mudou em relação à linha de base v17:

- **Visão geral estática** no lugar de um carrossel automático de 7 segundos: proposta de valor, quatro números-chave, cinco caminhos clicáveis, guia de uso e resumo das fontes.
- **Paleta institucional** ancorada nos sites do SENAI CIMATEC e da Universidade SENAI CIMATEC: azul-marinho, azul de ação, ciano e ouro; o laranja deixou de ser a cor funcional dominante. Ver [docs/PALETA.md](docs/PALETA.md).
- **Navegação responsiva**: barra lateral mais clara no desktop; no celular, abas em rolagem horizontal e grupo de Agricultura Familiar recolhido fora da área. O grupo recolhe ao sair da seção.
- **Filtros compactos e fixos no celular**, com botão “Limpar filtros” desabilitado quando não há recorte ativo e estado por `aria-current`.
- **Leitura em telas pequenas**: tabelas rolam dentro do cartão em vez de estourar a página, KPIs em duas colunas, cabeçalho e hero redimensionados, linhas de gráfico com rótulos que quebram em vez de truncar.
- **Acessibilidade básica**: link para pular ao conteúdo, foco visível, `aria-expanded` no grupo, `aria-current` na navegação, rótulo de região para os filtros, `aria-live` no contexto do recorte, respeito a `prefers-reduced-motion` e remoção do carrossel automático.
- **Legibilidade**: textos de fonte reduzidos ganharam contraste e tamanho mínimo; mapas sequenciais passaram para rampas azul e ouro; nomes de quatro culturas que vinham truncados no JSON ganharam rótulos completos apenas na apresentação (o dado bruto foi preservado).
- **Clareza do KPI de produção agrícola**: o rótulo agora diz se o valor é de lavouras temporárias, permanentes ou das duas.
- **Arquivo de entrada:** o painel passou a se chamar [index.html](index.html), adequado para abrir localmente e para publicar no GitHub Pages.

O plano completo, com prioridades, critérios de aceite e métricas, está em [docs/ROADMAP_UI_UX.md](docs/ROADMAP_UI_UX.md).

## Roadmap em resumo

| Fase | Objetivo | Status |
| --- | --- | --- |
| **P0 · Confiança nos dados** | Corrigir aliases SIPAF, separar APLs históricos/propostas, reconciliar municípios e versionar o ETL | Recomendado antes de ampliar a divulgação |
| **Fase 1 · Quick wins de UI** | Nova Visão geral, paleta, navegação móvel, filtros, tabelas e acessibilidade básica (v18) | **Entregue nesta branch** |
| **Fase 2 · Fluxo guiado** | Resumo executivo por aba, filtros ativos visíveis, download contextual, estados vazios e carregamento | Próxima |
| **Fase 3 · Acessibilidade** | Mapas com alternativa em tabela e teclado, WCAG 2.2 AA, zoom/reflow, testes com leitor de tela | Planejada |
| **Fase 4 · Arquitetura e performance** | Separar dados do app, carregar por aba, build, cache e orçamento de performance | Planejada |
| **Fase 5 · Evolução contínua** | Analytics de uso com privacidade, feedback, versionamento de bases e design system | Contínua |

## Estrutura do repositório

```text
.
├── index.html                     # painel autocontido (HTML + CSS + JS + dados)
├── README.md
├── docs/
│   ├── DADOS_E_ORIGENS.md         # fontes, dicionário, fórmulas e achados de qualidade
│   ├── PALETA.md                  # avaliação das paletas institucionais e tokens aplicados
│   ├── ROADMAP_UI_UX.md           # roadmap, backlog inicial e critérios de aceite
│   └── img/                       # prévias visuais da v18
├── .gitignore
└── scripts/
    └── audit_data.mjs             # auditoria reproduzível do snapshot embutido
```

O histórico do Git preserva a linha de base v17 no primeiro commit. A v18 é a primeira evolução; o arquivo de dados continua embutido em `index.html`, com as limitações de manutenção descritas no roadmap.

## Validação realizada

- **41 verificações automatizadas** em Chromium (Playwright) cobrindo carregamento sem erros de console, navegação por todas as abas, filtros globais, busca por itens/produtos, seleção por tabela e mapa, abertura de notas, download CSV e teclado (skip link): **41 aprovadas**.
- **Acessibilidade automatizada:** 14 estados padrão (7 abas × desktop e mobile) sem violações do axe-core 4.10.2 nas regras WCAG 2.0, 2.1 e 2.2 A/AA.
- **Responsividade:** sem rolagem horizontal da página em 360, 390, 768, 1024, 1440 e 1920 px; tabelas com rolagem interna no celular; barra de filtros fixa de 73,5 px de altura em 390 px.
- **Sem erros de JavaScript** no console durante o fluxo testado.
- `node scripts/audit_data.mjs` reproduz as contagens e os três avisos de consistência de dados documentados aqui (19 verificações OK e 3 avisos no snapshot atual, sem `--strict`).
- As prévias — [Visão geral desktop](docs/img/overview-desktop.png), [Visão geral mobile](docs/img/overview-mobile.png), [Panorama](docs/img/panorama-desktop.png) e [Produção Agrícola](docs/img/pam-desktop.png) — foram geradas no Chromium após a mudança.
- **Ainda não realizado:** auditoria manual com leitor de tela, todos os estados expandidos, teste com pessoas usuárias e validação das fontes externas. Esses itens estão no roadmap.

## Autoria e licença

Créditos declarados no rodapé do painel: **Núcleo de Economia Industrial | SENAI CIMATEC**; responsável técnico **Mabel Diz Marques Mota**; curadores **Yuri Dantas, Raphael Oliveira e Felipe Figueiroa**; contato `cimatec-ecoindustrial@fieb.org.br`.

Não há arquivo de licença neste repositório. A definição de licença de uso do painel e dos dados derivados deve ser feita pelos responsáveis do projeto, observadas as condições das fontes originais.

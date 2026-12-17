# Filtragem de AI Slop no conteúdo renderizado — v23

**Data:** 17/12/2026 · **Entrada:** `index.html` renderizado em Chromium 1440×1000 · **Saída:** texto de interface revisado em `assets/app.js` (o `index.html` é o ponto de entrada; o conteúdo das abas é gerado pelo app).

## 1. Escopo e método

O texto foi capturado do navegador após renderização, percorrendo todas as abas e os diálogos de glossário, status, relatório e feedback. Para focar a **copy de interface**, a captura removeu da cópia linhas de tabelas, opções de `<select>`, rótulos de barras, mapas e detalhes fechados — esses elementos são dados/controles, não prosa. O recorte de prosa tinha **33.085 caracteres em 862 linhas** antes da filtragem.

Foi usado o plugin instalado **dsh-kill-ai-slop 0.8.2** (regras `slop-rules/0.7.17`), por meio de `slop_engine_info` e `slop_audit_text` com `docType="explainer"` em uma amostra do texto antes e depois. O scanner léxico do plugin **não apontou os principais problemas** (ele não lê stale copy, promessas sem evidência nem uma contradição numérica como a do item 12); esses achados vieram da leitura integral guiada pelo próprio protocolo: **V1 (precisão/contradição)** e **V3 (custo de recepção)**. Nenhum total 0–100 nem score de 12 células foi atribuído — o plugin exige revisão humana com evidências e seus pesos são experimentais; aqui se registra a filtragem efetivamente aplicada, não um laudo.

## 2. Achados filtrados

| # | Antes (texto renderizado) | Problema | Depois |
| --- | --- | --- | --- |
| 1 | “Um só painel para entender onde a produção agrícola tem escala…” | Abertura genérica de vitrine, sem dizer o que dá para fazer | “Compare territórios, culturas e cadeias com dados públicos de produção agrícola, agricultura familiar, APLs, orgânicos e agroindústrias na Bahia.” |
| 2 | “Cinco caminhos para ir do diagnóstico à ação.” | Clichê de pitch; “ação” não é mensurável | “Cinco caminhos para começar pelos dados.” |
| 3 | Card PAM: “mapas de calor, ranking de culturas e Quociente Locacional” | “Mapas de calor” não é o tipo de mapa exibido; enumeração redundante | “Valor, área e especialização (QL) por cultivo e município, com mapa, ranking e tabela.” |
| 4 | Cards/APL: “quem são os interlocutores de cada arranjo” | Promete contatos nominais que a base não entrega | “Cadeias agroindustriais organizadas: polo, municípios integrantes, atividades e produtos de cada APL.” |
| 5 | Card EMP: “por município, atividade econômica, porte e natureza jurídica” | Descrição genérica; não indica a classificação usada | “Estabelecimentos ativos por município, CNAE, porte e natureza jurídica, no conceito restrito de agroindústria.” |
| 6 | Passo 3: “Baixar dados gera arquivos CSV… No fim de cada aba” | Instrução **desatualizada**: o botão existe no topo e no rodapé e o download é ZIP com CSV + `METADADOS.json` | “Use Baixar dados no topo ou no rodapé: o pacote ZIP traz o CSV e METADADOS.json do recorte. Nesta página, baixe as bases completas do painel.” |
| 7 | “O painel combina bases públicas de diferentes períodos…” | Frase longa com informação repetida no rodapé de cada gráfico | “Bases públicas de períodos diferentes. Cada gráfico, mapa e tabela traz a fonte e o período; as fórmulas dos indicadores estão nas notas metodológicas do Panorama.” |
| 8 | “**Leia com atenção:** os períodos variam por base — …” | Aviso em tom de modelo (“leia com atenção”), com rodeios | “**Períodos distintos:** Censo Agropecuário 2017, PAM 2025 (preliminar) e CNPJ outubro/2026. IOI e IDA orientam priorização relativa; não são previsões de investimento.” |
| 9 | Intro da PAM: “Para o projeto, revela as cadeias com escala e vocação… tende a gerar mais resultado.” | Linguagem promocional sem critério verificável; não diz o que o controle faz | “Valor, área e especialização (QL) da produção agrícola municipal em 2025 (resultados preliminares), por lavoura temporária e permanente. O recorte padrão é Temporária; use o filtro de tipo de lavoura para ver Permanente ou Total.” |
| 10 | Intro dos APLs: “Para a expansão do CIMATEC Sertão… articular projetos de inovação…” | Missão institucional vaga e “interlocutores” sem respaldo na base | “O painel lista os APLs agroindustriais e detalha polo, municípios integrantes, atividades, produtos e status de vintagem.” |
| 11 | Intro EMP e contagem: “em outubro de 2026, da Receita Federal cuja atividade…” / “baixe o CSV” | Gramática truncada; instrução de download desatualizada | “CNPJ da Receita Federal, em outubro de 2026, com atividade principal na delimitação…” / “baixe os dados no ZIP”. |
| 12 | Desafio “Bacia do Rio Grande tem **0%** do valor agrícola do estado” | **Contradição factual** (o território lidera o IOI e tem R$ 22,2 bi dos R$ 56,2 bi estaduais). A causa era uma propriedade inexistente `DATA.stateValorTotal` → divisão por `undefined` → 0 | Total passa a ser somado de `DATA.territorioAgg` (`pamValor`): “Bacia do Rio Grande tem **40%** do valor agrícola do estado”. O valor não foi mudado nos dados; só a leitura foi corrigida |

## 3. O que foi mantido — não é slop

- Fontes, períodos, metodologia, ressalvas (PAM preliminar, Censo 2017 sem Madre de Deus, APLs históricos/propostas, classificação SIPAF como regra do painel), rótulos de acessibilidade, textos de ajuda e estados de erro: são obrigações de transparência/uso, não preenchimento.
- Rótulos funcionais repetidos (ex.: “Leitura executiva”, “Acesso pelo teclado e leitor de tela”) e os valores por extenso de gráficos e mapas foram preservados: são navegação e alternativa textual.
- Nenhuma linha de tabela, número, campo, fonte, URL de dados, data, hash ou manifesto foi alterada; a filtragem ocorre na redação da interface.

## 4. Verificação

- Recaptura renderizada depois da edição: **32.724 caracteres nas mesmas 862 linhas** (−361 caracteres, ≈1,1%), sem perda de seções, fontes ou números; o renderizador não emitiu erros de console.
- Verificação por frase: as formulações removidas (“Um só painel…”, “ir do diagnóstico à ação”, “mapas de calor”, “interlocutores” na chamada, “Leia com atenção”, “tende a gerar mais resultado”, “arquivos CSV”, “baixe o CSV”) não aparecem mais no texto renderizado; “Bacia do Rio Grande tem 40% do valor agrícola do estado” aparece, e “tem 0% do valor agrícola” não.
- `tests/smoke.py`: **41/41** com regressão específica para a contradição “0% → 40%”. `node --check assets/app.js`, `verify_data.mjs` e `links.py` passam; as suítes Playwright/axe-core/verificações assistidas e o orçamento de performance são reexecutados pelo CI no commit.
- O snapshot da captura antes/depois fica fora do repositório (arquivo temporário de auditoria); as frases citadas nesta tabela são verificáveis no histórico Git de `assets/app.js` e no texto renderizado localmente.

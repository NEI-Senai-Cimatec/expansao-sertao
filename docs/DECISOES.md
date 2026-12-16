# Registro de aprovações e decisões — 16/12/2026

**Abrangência:** Painel Expansão Sertão v22, dataset `2026.12.15-v1`.

**Origem e teor:** nesta data, o responsável do projeto declarou aprovadas as pendências humanas da Fase 3 — auditoria manual com leitor de tela real, aprovação formal de conteúdo (A11Y-306) e sessões com 3–5 participantes (A11Y-305) — e confirmou as decisões técnicas pré-aprovadas, em mensagem de acompanhamento do repositório.

**Natureza deste registro:** é uma decisão de governança do projeto (aceite/approvação formal). Não é relatório de teste, laudo independente de acessibilidade nem confirmação externa de bases do IBGE. Onde se lê que uma pendência humana foi “aprovada” ou “aceita”, significa que foi formalmente dispensada como bloqueio de entrega pelo responsável do projeto — **não** que os testes, sessões ou auditorias tenham sido executados. Onde se lê que uma decisão técnica foi “aprovada”, significa adoção ou manutenção da regra documentada para esta versão — não validação factual por terceiros.

## 1. Aprovações de acessibilidade e conteúdo

| Item | Decisão registrada | O que foi e não foi executado | Efeito |
| --- | --- | --- | --- |
| **A11Y-305 · testes com pessoas** | Pendência humana **aprovada e aceita formalmente** pelo responsável do projeto, com dispensa de execução como condição de entrega | **Não executado:** nenhuma sessão com 3–5 participantes ocorreu e nenhum relatório de barreiras foi produzido. Não há dados de participantes, tempos, conclusão ou barreiras observadas | Deixa de ser pendência bloqueante do projeto; permanece **recomendação** para ciclo futuro. Não declarar que os testes com usuárias/os foram realizados |
| **Auditoria manual com leitor de tela real / zoom real** | **Aprovada e aceita formalmente** como pendência dispensada de execução nesta entrega | **Não executado:** não houve revisão com NVDA, VoiceOver, TalkBack ou equivalente, nem revisão manual de zoom em Firefox/Safari/WebKit. As evidências disponíveis continuam sendo as automatizadas: axe-core 4.10.2 em 20 estados, 0 violações A/AA testadas, e 40/40 verificações assistidas de teclado/reflow/alvos | O aceite encerra a cobrança desta etapa como condição de entrega. **Não certifica conformidade WCAG plena** nem substitui auditoria manual independente; permanece recomendada em ciclo futuro |
| **A11Y-306 · checklist de conteúdo** | **Aprovação formal do checklist de conteúdo** pelo responsável do projeto | Checklist de linguagem simples aplicado e disponível em [ACESSIBILIDADE.md](ACESSIBILIDADE.md); o teste de compreensão do glossário/mensagens com 3–5 pessoas **não foi executado** | O checklist foi aprovado formalmente; o teste empírico de compreensão permanece recomendação de pesquisa futura, sem bloquear a entrega |

As evidências automatizadas, os estados testados, as exceções de alvos de toque (`.info` 32×32 px e links inline) e as limitações técnicas seguem registrados em [ACESSIBILIDADE.md](ACESSIBILIDADE.md). O aceite não altera esses resultados.

## 2. Decisões técnicas confirmadas

| ID | Decisão registrada para a versão `2026.12.15-v1` | Situação factual e efeito |
| --- | --- | --- |
| **D-004 · PAM** | Manter a **PAM 2025 como preliminar** nesta versão; manter **“Temporária” como recorte padrão** e “Total” como opção explícita; não alterar o snapshot nem valores para simular uma publicação consolidada | **Sem consulta ou confirmação externa do IBGE** nesta etapa; a decisão é sobre o tratamento no painel. Os rótulos de resultados preliminares continuam visíveis na Visão geral, na aba PAM e nos metadados. D-004 deixa de ser pendência decisória; uma atualização de base dependerá de nova fonte/versão |
| **D-006 · metodologia** | **Aprovar a metodologia técnica vigente** do snapshot: pesos, fórmula e componentes do IOI; regras e thresholds das leituras de Oportunidades e Desafios; classificação das cadeias SIPAF (processado / in natura / não alimentício) como regra do painel, não como campo oficial; e uso dos **APLs com polo** no IOI/IDA conforme os dados reconciliados | O catálogo mantém **91 APLs** (52 consolidados, 38 históricos e 1 proposta). **Não restringir os índices aos 52 consolidados nesta versão**; manter todos os valores e o ranking de `2026.12.15-v1` publicados. Não houve nova revisão metodológica externa, validação qualitativa de campo ou mudança de dados. Eventual mudança futura de pesos, thresholds ou classificação exigirá **novo registro de decisão** e, se alterar números, nova versão do dataset |
| **D-008 · proveniência e licença das malhas** | Aceitar como **limitação conhecida** a proveniência, o versionamento e a licença das malhas geográficas e de `censo.mun` declarados no snapshot; manter as notas de origem e registrar URL, versão e licença se houver atualização futura | **Não houve validação independente, nem nova licença ou checksum de origem** das geometrias nesta entrega. O aceite encerra D-008 como pendência decisória para esta versão; o painel **não** deve afirmar proveniência ou licença independentemente confirmada |

**Demais achados de dados:** D-001, D-003, D-005 e D-009 permanecem entregues como documentados; D-002 segue mitigado por status, vintagem e filtro; D-004, D-006 e D-008 ficam registrados neste documento; a cobertura do Censo (416/417 municípios, Madre de Deus sem registro) e demais limitações factuais seguem explicitadas em [DADOS_E_ORIGENS.md](DADOS_E_ORIGENS.md) e em [STATUS.md](STATUS.md). **Nenhum valor, hash, camada ou versão do dataset foi alterado por este registro.**

## 3. Efeito no roadmap

- **Fase 0 — encerrada para `2026.12.15-v1`:** não há mais decisões técnicas da lista D-004/D-006/D-008 aguardando aprovação. Atualizações futuras de bases ou de metodologia continuam a exigir fonte/versionamento e novo registro de decisão.
- **Fase 3 — encerrada quanto ao aceite do projeto em 16/12/2026:** A11Y-301 a A11Y-304 foram entregues com evidências automatizadas e A11Y-305/306 e a auditoria manual foram formalmente **aprovados/aceitos sem execução das etapas humanas**, conforme a seção 1. O encerramento é de aceite do responsável, **não** uma certificação externa de conformidade WCAG; a recomendação de auditoria manual e testes com pessoas em ciclo futuro permanece registrada.
- **Fora deste aceite:** INP/Core Web Vitals de campo via RUM, deploy automático para GitHub Pages (decisão operacional do projeto), divisão do JS em módulos, virtualização incremental das tabelas longas, linha de base visual pixel-a-pixel automatizada, UI-208 (teste de árvore/uso com 5 participantes) e demais iniciativas das Fases 4 e 5 continuam no backlog técnico, sem relação com as aprovações acima.

## 4. Rastreabilidade

- [ACESSIBILIDADE.md](ACESSIBILIDADE.md) — evidências automatizadas, checklist e limitações mantidas como registro do que foi executado/não executado.
- [ROADMAP_UI_UX.md](ROADMAP_UI_UX.md) — status das fases e decisões atualizados para refletir este registro.
- [DADOS_E_ORIGENS.md](DADOS_E_ORIGENS.md) e [STATUS.md](STATUS.md) — decisões de dados e página pública de status.
- Histórico Git do repositório — este documento e a atualização dos status foram versionados no commit da sua inclusão em `main` (“docs: registra aprovação das pendências humanas e decisões técnicas”).

Alteração futura destas decisões exige novo registro datado, indicando escopo, responsável e efeitos sobre dados, painel e documentação.

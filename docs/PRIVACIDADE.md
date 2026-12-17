# Privacidade, relatórios e retorno de usuárias/os — v23

**Escopo:** recursos da primeira entrega da Fase 5 (v23): relatório executivo do recorte, cópia de link reproduzível e feedback contextual. **Não implementa analytics remoto, cookies de rastreamento, publicidade nem envio automático de dados.**

## 1. Princípios

1. **Minimização:** o feedback carrega apenas o contexto necessário para reproduzir a observação — título da aba ativa, recorte, filtros ativos e versão do dataset — além da resposta de utilidade e do comentário opcional escrito pela própria pessoa.
2. **Nada sai sem ação humana:** o botão **Preparar retorno** somente monta um texto e um link `mailto:` no navegador. Nenhum pedido HTTP, beacon ou e-mail é enviado pelo painel. Abrir no e-mail ou copiar o texto são ações explícitas da pessoa.
3. **Sem identificação automática:** o formulário não pede nome, e-mail, telefone, IP em campo próprio, localização precisa ou identificador persistente; o painel não grava o retorno em `localStorage`, cookies ou servidor.
4. **Controle do conteúdo:** o texto do e-mail fica visível no programa de e-mail antes do envio; a pessoa pode editar, remover o contexto ou descartar. O comentário é limitado a 800 caracteres e o formulário alerta para não incluir dados pessoais, senhas ou informações confidenciais.
5. **Transparência:** o mesmo canal institucional de contato do rodapé (`cimatec-ecoindustrial@fieb.org.br`) recebe os retornos. Quem opera o e-mail deve tratar a mensagem conforme a política de dados do projeto e a LGPD, limitando acesso, retenção e uso à finalidade de melhoria do painel.

## 2. Relatório do recorte e link reproduzível

- O botão **Relatório do recorte** abre uma prévia local com aba, recorte, filtros ativos, versão dos dados e leitura executiva.
- **Imprimir / Salvar em PDF** usa recursos nativos do navegador (`window.print()` e CSS `@media print`). O documento impresso inclui um cabeçalho com versão do dataset, aba, recorte, filtros e data/hora de geração; menus, filtros interativos, formulários, botões, tabelas extensas e rodapé não são impressos. Os dados detalhados continuam disponíveis no ZIP/CSV do recorte.
- **Copiar link do recorte** copia a URL atual, cujo hash já codifica território, município, tipo/cultura PAM, tema de Agricultura Familiar, status de APL e demais filtros suportados. O link é reproduzível ao ser aberto em outro navegador; não contém dados pessoais.
- A geração do PDF ocorre no dispositivo da pessoa. O painel não envia o conteúdo a serviços de terceiros para converter em PDF.

## 3. Retorno contextual

O bloco **“Esta aba ajudou no seu trabalho?”** aparece no fim de cada aba e abre o formulário **Enviar retorno desta aba**:

| Campo | Obrigatório | Finalidade |
| --- | --- | --- |
| Aba, Recorte, Filtros ativos, Versão dos dados | incluído automaticamente | reproduzir a observação e priorizar a triagem |
| “Esta aba foi útil para você?” (`Sim`, `Em parte`, `Não`) | sim, para preparar a mensagem | sinal agregável de utilidade percebida |
| Comentário ou sugestão | não, até 800 caracteres | detalhar erro, dúvida ou melhoria |

O botão **Preparar retorno** valida a resposta de utilidade, monta o texto e exibe o link **Abrir no meu e-mail** e o botão **Copiar texto**. O status confirma que **nada foi enviado automaticamente**.

**Triagem sugerida (meta operacional, não garantia automática):** ler em até **5 dias úteis**, classificar em erro de dado, erro de interface, dúvida de interpretação ou sugestão, responder quando houver canal informado e vincular correções ao changelog/commit. Retornos com dados pessoais devem ser apagados das anotações de triagem após o tratamento; não copiar comentários livres para analytics.

## 4. O que não foi implementado

- **Analytics de uso remoto:** não há script de terceiros, cookie, fingerprint, beacon ou endpoint de telemetria. Qualquer medição agregada futura exigirá aviso de privacidade, finalidade definida, base legal, retenção, opção de não rastrear e aprovação do projeto; não será adicionada silenciosamente.
- **RUM/INP de campo:** o laboratório mede desempenho sem identificar pessoas. Coleta de campo com usuários reais permanece pendente de decisão e instrumentação compatível com esta política.
- **Formulário no servidor:** o retorno depende do programa de e-mail da pessoa; o projeto pode definir um canal ou formulário próprio futuramente, com nova avaliação de privacidade.

## 5. Como verificar

- `tests/smoke.py` abre relatório e feedback, verifica o modo de impressão e confirma que **nenhuma navegação/envio** ocorre ao preparar o retorno — apenas a criação de um `mailto:` local e a mensagem de status.
- `tests/a11y.py` audita os diálogos de relatório e feedback (aberto e preparado) em desktop e mobile.
- `tests/a11y_manual.py` verifica foco, teclado, retorno de foco e alvos de toque dos novos controles.
- `tests/links.py` verifica os links internos; links externos não são chamados pelo CI.

Este documento integra o registro de governança de dados do projeto ao lado de [STATUS.md](STATUS.md), [DADOS_E_ORIGENS.md](DADOS_E_ORIGENS.md) e [DECISOES.md](DECISOES.md).

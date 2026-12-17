# Avaliação de paleta institucional e decisões de cor da v18

**Data da leitura:** 15/12/2026

**Sites avaliados:** [senaicimatec.com.br](https://www.senaicimatec.com.br/) e [universidadesenaicimatec.edu.br](https://www.universidadesenaicimatec.edu.br/)

**Escopo:** cores e tipografia percebidas no HTML/CSS público das páginas iniciais; não é um manual de marca oficial.

## 1. Método

Foram baixados o HTML das páginas iniciais e os CSS de tema referenciados por elas. A análise priorizou tokens e classes do tema (não os estilos padrão do WordPress/Bootstrap, que aparecem nos arquivos mas não definem a identidade). As tentativas de abrir os sites em navegador automatizado receberam bloqueio do WAF; por isso a leitura abaixo vem do **HTML e CSS servidos publicamente**, não de capturas ao vivo. Os sites podem mudar depois desta data.

- Site institucional: CSS principal `wp-content/themes/senai-cimatec/dist/css/main.css`.
- Universidade: CSS de tema `wp-content/cache/minify/13a32.css`.

## 2. O que cada site usa

### 2.1 SENAI CIMATEC — senaicimatec.com.br

O tema declara uma família grande de azuis institucionais em `:root`:

| Token do CSS | Hex | Leitura de uso |
| --- | --- | --- |
| `--bs-primary-2` | **#012A5E** | Azul-marinho profundo; base de títulos, header e blocos |
| `--bs-primary-1` | **#164194** | Azul institucional clássico; já era usado no painel v17 |
| `--bs-primary-3` / `--bs-primary-8` | **#018FF7 / #008FF6** | Azul vivo de links, botões e chamadas; aparece em `.link-servicos-tecnologicos` |
| `--bs-primary-4` | **#00FFF9** | Ciano/água-viva de acento; usado em gradientes de texto |
| `--bs-primary-11` | #69B9FF | Azul claro de apoio |
| `--bs-primary-12` | #003980 | Azul escuro de apoio |
| `--bs-primary-15` | #102641 | Texto escuro azulado |
| `--bs-primary-16` | #555971 | Texto secundário |
| `--bs-blue-200` | #8AF1FF | Acento ciano claro |
| `--bs-yellow-200` | #D19700 | Amarelo/ouro de apoio |
| `--bs-green-200` / `--bs-green-300` | #68BA00 / #A0B71B | Verde/lima de apoio |
| `--bs-purple-200` | #926CFF | Roxo de apoio |

**Padrão observado:** predominância de azul-marinho e azul, com **ciano e azul vivo como acentos tecnológicos**. Há gradientes de texto `#008FF6 → #00EFE9`. Os cards do ecossistema usam acentos variados (ciano, ouro, verde, roxo), mas a estrutura visual permanece azul. A tipografia do tema é baseada em Gotham/Univers (fontes licenciadas, carregadas pelo próprio site).

### 2.2 Universidade SENAI CIMATEC — universidadesenaicimatec.edu.br

| Elemento / classe | Hex | Leitura de uso |
| --- | --- | --- |
| `.bg-blue` | **#08003B** | Azul quase índigo, fundo escuro |
| `.bg-blue-2`, `.logo-footer` | **#0D3761** | Azul profundo de apoio |
| `.info-cards` / `.footer2` | **#114E8A** | Azul de blocos e rodapé |
| menu hover / linha do header | **#0865AA** | Azul de interação; contraste 6,08:1 com branco |
| `.btn-header:hover` | **#00CEFF** | Ciano de hover |
| `.bg-yellow`, `.btn-yellow-full` | **#FFBA00** | Amarelo/ouro de destaque e CTA |
| links `.link-info-card`, `.btn-todas-noticias` | **#FFA800** | Laranja/amarelo de ação |
| `.btn-yellow:hover`, `.btn-yellow-full:hover` | **#FFC44F** | Ouro claro de hover |
| `.bg-gray`, `.bg-gray-2`, `.bg-gray-clean` | #272727, #383838, #F1F1F1 | Textos e fundos neutros |

**Padrão observado:** azul profundo como base + **amarelo/ouro como acento principal**, com laranja e ciano em hovers. A universidade usa uma tipografia Gotham no tema. O CSS inclui muitos estilos de Bootstrap e WordPress que não participam da identidade; a leitura acima considera as classes de tema e os trechos de página.

## 3. Leitura comparativa

| Dimensão | v17 (painel anterior) | senaicimatec.com.br | universidade | Decisão v18 |
| --- | --- | --- | --- | --- |
| Cor dominante | Azul #164194 + laranja #E84910 como acento funcional dominante | Azul-marinho + azul, com ciano | Azul profundo + ouro | Azul-marinho como base; azul de ação; ouro e ciano como acentos |
| Acento quente | Laranja forte em botões, mapas, chips e números | Ouro/amarelo e verde em pequenos blocos | Ouro #FFBA00/#FFA800 em CTAs e títulos | Ouro institucional #FFBA00 em CTAs e marcos; texto em ouro escuro #7A5100 |
| Acento frio | Azul em rampas e mapas | Ciano #00FFF9 e azul #018FF7 em gradientes e links | Ciano #00CEFF em hover | Ciano #00CEFF só como ponto decorativo em fundo escuro; azul vivo em dados/seleção |
| Laranja | #E84910 em quase todo destaque | Não é cor dominante | #FFA800 aparece em links/botões, mas divide espaço com ouro | Substituído na interface; permanece apenas no logotipo do projeto, que não foi alterado |

**Conclusão:** um esquema “azul-marinho + azul + ouro + ciano” é o que melhor conversa simultaneamente com as duas instituições: o azul-marinho e o ciano vêm do site do SENAI CIMATEC; o ouro vem da universidade; o azul #164194 já era a cor-base histórica do painel. O laranja #E84910 do painel v17 não encontra justificativa como cor funcional dominante nas páginas atuais avaliadas.

## 4. Contraste: por que não usar os acentos “no bruto” em texto

Razões de contraste WCAG 2.x calculadas por luminância relativa:

| Combinação | Razão | Uso seguro |
| --- | ---: | --- |
| #FFFFFF sobre #E84910 (v17) | 3,89:1 | **Reprovado para texto normal**; aceitável apenas em texto grande (≥ 24 px ou 18,66 px negrito) |
| #B8860B sobre #F2F4F7 (kicker v17) | 2,95:1 | Reprovado para texto pequeno |
| #7C8AA3 sobre #FFFFFF (fonte v17) | 3,49:1 | Reprovado para texto pequeno |
| #FFFFFF sobre #012A5E | 14,06:1 | Aprovado |
| #FFFFFF sobre #164194 | 9,47:1 | Aprovado |
| #0865AA sobre #FFFFFF | 6,08:1 | Aprovado para links e texto de ação |
| #012A5E sobre #FFFFFF | 14,06:1 | Aprovado |
| #FFBA00 sobre #012A5E | 8,22:1 | Aprovado para texto/realce sobre azul |
| #FFBA00 sobre #FFFFFF | 1,71:1 | **Reprovado para texto**; usar só como bloco decorativo/indicador com outra informação |
| #7A5100 sobre #FFFFFF | 6,99:1 | Aprovado para texto de acento em fundo claro |
| #7A5100 sobre #EAF1F8 | 6,14:1 | Aprovado |
| #A66A00 sobre #FFFFFF | 4,48:1 | Limite para texto normal; usar em texto grande ou, principalmente, em componentes gráficos |
| #A66A00 sobre #EAF1F8 | 3,94:1 | Aprovado para componentes gráficos (≥ 3:1) |
| #018FF7 sobre #FFFFFF | 3,35:1 | **Não usar em texto pequeno**; usar em preenchimento, ícone/indicador grande ou foco |
| #00CEFF sobre #012A5E | 7,54:1 | Aprovado sobre azul-marinho; sobre branco não usar como texto |

As razões foram calculadas com a fórmula `(L_claro + 0,05) / (L_escuro + 0,05)`. A meta adotada é WCAG 2.2 AA: 4,5:1 para texto normal, 3:1 para texto grande e componentes/gráficos essenciais. A checagem foi manual e pontual para os tokens; a auditoria formal de todos os elementos está na Fase 3 do roadmap.

## 5. Tokens aplicados em `index.html` (v18)

### 5.1 Cores de marca e interface

| Token CSS | Hex | Origem / papel | Onde aparece |
| --- | --- | --- | --- |
| `--navy` | **#012A5E** | senaicimatec `--bs-primary-2` | Títulos, navegação ativa, cabeçalho, KPIs, tooltips |
| `--navy2` | #082952 | Derivado escuro da base azul | Cabeçalhos de tabela, gradientes |
| `--navy3` | #164194 | senaicimatec `--bs-primary-1` (já usado no painel) | Gradiente do header, mapas e séries |
| `--blue` | **#0865AA** | universidade (menu/linha do header) | Links, foco, ações secundárias, barras |
| `--gold` | **#FFBA00** | universidade | CTA principal, faixa de topo de KPI, marcos sobre azul |
| `--gold-ink` | #7A5100 | Versão escura acessível do ouro | Texto de acento em fundo claro |
| `--gold-deep` | #A66A00 | Versão de contraste para dados | Barras de destaque, rampa ouro, processo |
| `--cyan` | #00CEFF | universidade (`btn-header:hover`) e família ciano do CIMATEC | Pontos e brilho decorativo em fundo azul-marinho |
| `--ink` | #102641 | senaicimatec `--bs-primary-15` | Texto principal |
| `--muted` | #4C5C70 | Derivado da família de texto do CIMATEC | Texto secundário com contraste ≥ 4,5:1 |
| `--line` | #D6E1EE | Derivado claro da família azul | Bordas e divisores |
| `--bg` | #F2F6FA | Derivado claro | Fundo da página |
| `--soft` | #EAF1F8 | Derivado claro | Fundos de apoio, chips e hover |

### 5.2 Cores de dados

| Token | Sequência | Uso |
| --- | --- | --- |
| `SEQ` | `#EEF4FB → #D3E2F2 → #B1CBE6 → #83ADD6 → #4F8CC2 → #0865AA → #012A5E` | Mapas de contagem/oportunidade, APLs, IOI e agroindústrias; rampa azul sequencial |
| `SEQ_G` | `#FFF9E8 → #FFEEB8 → #FFDD7A → #E9B63F → #C48A16 → #8C5B00 → #4D3000` | Mapas SIPAF e Censo; rampa ouro/âmbar sequencial |
| `redMix` (mapa PAM) | `#EDF4FB → #06376F` por interpolação | Mapa de calor da PAM, agora em azul |
| `CAT` | `#164194`, `#0865AA`, `#0C8570`, `#A66A00`, `#5D7FB0`, `#7A4B00`, `#0A9B82`, `#6B7280` | Reserva categórica para barras e gráficos |
| `CLS_COLOR` | processado `#A66A00`; in natura `#0C8570`; não alimentício `#6B7280` | Classificação de cadeias SIPAF |
| Semânticas | sucesso `#0C7A59`; alerta `#8A5A00`; perigo `#B42318` | Estados e avisos |

As rampas são usadas com legenda numérica e rótulos; a cor não é o único código na maioria dos gráficos (há valores, rótulos e texto alternativo). A paleta categórica `CAT` foi mantida pequena e não foi validada formalmente para daltonismo nesta entrega — isso está no backlog de acessibilidade (A11Y-304).

### 5.3 Regras de uso

- **Ouro #FFBA00 nunca é texto sobre branco.** Ele aparece como preenchimento de CTA, faixa/realce e ponto gráfico; quando precisa ser texto, usa-se `--gold-ink` (#7A5100).
- **Azul vivo #018FF7 e ciano #00CEFF não são usados como cor de texto pequeno em fundo claro.** Ficam em preenchimentos de mapa, foco, ícones e fundos escuros.
- **Laranja do logotipo preservado.** O logotipo do Projeto Expansão é um ativo de marca e não foi recolorido; a cor funcional da interface é que mudou.
- **Links e ações:** `--blue` (#0865AA) em texto; fundos `--navy` com texto branco; CTA principal em ouro com texto azul-marinho.
- **Mapas:** azul para leitura de escala/contagem; ouro para SIPAF e Censo, evitando que todas as visualizações pareçam iguais.

## 6. O que foi alterado no código

- Variáveis `--navy`, `--navy2`, `--navy3`, `--gold`, `--blue`, `--ink`, `--muted`, `--line`, `--bg`, `--soft` no `:root`.
- Bloco de regras “v18” no final do `<style>`, com os novos componentes (hero, cards de navegação, passos, fontes, foco, responsividade).
- Constantes `SEQ`, `SEQ_G`, `CAT`, `CLS_COLOR`, `redMix`, cores de pinos, destaque de atividades, QL, rankings, mapa de APLs e kicker de escopo.
- Pequenos ajustes de contraste/tamanho em textos de fonte, legendas, cabeçalhos de tabela e rótulos de gráfico.
- O logotipo e os dados não foram alterados.

## 7. Referências e limites

- **senaicimatec.com.br**: página inicial e `https://www.senaicimatec.com.br/wp-content/themes/senai-cimatec/dist/css/main.css` (tokens `--bs-primary-*`, `--bs-*-200`, fontes Gotham/Univers e gradientes).
- **universidadesenaicimatec.edu.br**: página inicial e `https://www.universidadesenaicimatec.edu.br/wp-content/cache/minify/13a32.css` (classes `bg-blue`, `bg-blue-2`, `info-cards`, `footer2`, `btn-yellow-full`, `link-info-card`, `btn-header`, etc.).
- **Limitações:** a leitura é de um snapshot público e não substitui o manual de marca. Não foi possível confirmar se os sites usam versões atualizadas de tokens em componentes dinâmicos não presentes no HTML/CSS baixado. Não houve teste formal de daltonismo nem validação com a equipe de marca.
- **Próximos passos:** validar a paleta com marca/comunicação; rodar um teste de contraste automatizado em todas as rotas; testar as rampas com simulação de deficiência de visão de cores; se o projeto adotar fonte oficial, incorporar uma fonte licenciada (ou usar uma pilha segura como a atual: Inter/Segoe UI/system-ui).

## 8. Atualização v19 — novos componentes sem novos tokens de marca

Os componentes introduzidos na v19 (chips de filtros ativos, estado de carregamento/erro, selo de versão dos dados, segmentos e selos de status/vintagem dos APLs) reutilizam os tokens já definidos na seção 5:

- **Filtros ativos:** `--navy` no texto, `--blue` na borda de apoio e `#EEF6FD`/`#E2F0FA` (derivados claros da família azul) nos fundos. O “×” usa `--blue` sobre branco e inverte para `--navy`/branco no hover.
- **Carregamento:** borda `--line`, indicador `--blue`, texto `--ink`/`--muted`. O spinner é decorativo e desaparece em `prefers-reduced-motion`.
- **Erro:** borda lateral e título em `--bad` (#B42318), com fundo levemente tintado; o botão “Tentar novamente” usa `--navy` ou contorno `--blue`.
- **Selo de dados:** fundo `#F6FAFD` da família azul clara, borda `--line`, texto `--muted` e link `--blue`.
- **Status dos APLs:** `Consolidado` usa o token semântico de sucesso `--good`; `Histórico`, o token de alerta `--warn`; `Proposta`, o token de perigo `--bad`. Os fundos são tints de baixa opacidade das mesmas cores, e o texto nunca depende só da cor (há rótulo textual e `aria-pressed` nos filtros).
- **Alvos de toque:** os botões de informação passaram de 20 px para **24×24 px** (WCAG 2.5.8), mantendo a mesma aparência circular e contraste. O logotipo principal foi apenas recomprimido para WebP; suas cores não foram alteradas.

A auditoria automatizada axe-core 4.10.2 não encontrou violações de contraste ou de alvo nas regras WCAG A/AA testadas nos 14 estados da v19 (ver [README](../README.md) e [ARQUITETURA_DADOS.md](ARQUITETURA_DADOS.md)).

## 9. Atualização v20 — Fase 2 sem introduzir novas cores de marca

- **Leitura executiva:** cartão branco com filete superior `--gold` e tint de fundo quase imperceptível (`#FFFDF7` → `#fff` → `#F7FAFD`); o rótulo “Leitura executiva” usa `--gold-ink` (#7A5100) e o texto, `--navy` e `#3B536B`. Os fatos-âncora usam branco translúcido, borda `--line` e valores `--navy`.
- **Abas de temas da Agricultura Familiar:** trilho `#EAF1F8` com borda `--line`; aba inativa em `#2D4C6A`; aba ativa em `--navy` com texto branco; foco pelo contorno global `--navy`.
- **Download no topo e pacote ZIP:** mesmo botão branco/borda `--blue` já existente, sem nova cor; o menu mantém `--navy` em títulos e `--muted` nos estados.
- **Glossário:** cabeçalho com o mesmo gradiente suave da leitura executiva; “Consulta rápida” em `--gold-ink`; título e termos em `--navy`; definições em `#3F566D`; fundo do diálogo `rgba(1,42,94,.56)` (derivado do `--navy`); botão fechar com contorno `--blue`.
- **Nenhum token de marca novo foi criado.** A auditoria axe-core 4.10.2 foi repetida em 16 estados principais (incluindo o tema Certificação e o estado vazio de Agroindústrias) e com o glossário aberto em desktop e mobile: 0 violações nas regras WCAG 2.0/2.1/2.2 A/AA testadas.

## 10. Atualização v21 — acessibilidade sem novas cores

- **Mapas acessíveis:** o bloco de alternativa (resumo, combobox e tabela) usa `--line`, `--blue` no kicker e no resumo expansível, `--navy` nos títulos e `#2F4862` nas linhas de cabeçalho das tabelas alternativas — todos já presentes na paleta.
- **Foco visível:** botões de ordenação sobre o cabeçalho azul-marinho usam contorno `--gold` (contraste sobre `--navy2`); linhas, barras, selects e controles de mapa usam contorno `--blue` ou `--navy` conforme o fundo, com 3 px de espessura e deslocamento explícito.
- **Alvos de toque:** o aumento para 44 px no mobile é de dimensão, não de cor; botões `.info` permanecem com o contorno azul existente e 32×32 px no mobile (exceção documentada).
- **Auditoria:** axe-core 4.10.2 em 18 estados + 38 verificações assistidas, 0 violações A/AA; nenhum token de cor novo foi introduzido na v21. Detalhes em [ACESSIBILIDADE.md](ACESSIBILIDADE.md).

## 11. Atualização v22 — status dos dados sem novas cores de marca

- **Status dos dados:** o diálogo reutiliza a superfície e o cabeçalho de `.glossary-dialog`, `--navy` nos títulos e valores, `--gold-ink` nos rótulos de seção, `--blue` nos links e na borda da nota de contexto, `#F7FAFD`/`--line` no bloco do hash e `#3F566D`/`#52677E` nos textos de apoio — todos já usados no painel desde a v20/v21.
- **Limpeza de tokens:** a definição duplicada inicial de `:root` (paleta legada sobrescrita) foi removida; a fonte única de tokens é o bloco `:root` da v18+. Nenhum valor de marca mudou visualmente.
- **Design system:** [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) passa a ser o guia de uso dos tokens e componentes; [ACESSIBILIDADE.md](ACESSIBILIDADE.md) registra a reauditoria axe-core 4.10.2 em **20 estados + verificações assistidas 40/40**, incluindo o status dos dados aberto em desktop e mobile, sem violações A/AA testadas.

## 12. Atualização v23 — relatório, feedback e impressão sem novas cores de marca

- **Ações do recorte e feedback:** `.reportbtn` e `.feedback-btn` usam fundo branco, borda/azul de ação e `--navy`; o bloco de feedback usa `#F7FAFD` e `--line`; opções de rádio selecionadas usam `#EAF4FC` e `--blue`, com `accent-color:var(--blue)`; links e status usam `--blue`/`--navy`. Todos os valores já existiam no bloco único de tokens.
- **Relatório e diálogos:** reaproveitam `.glossary-dialog`, títulos `--navy`, rótulos `--gold-ink`, linhas `--line`, textos `#3F566D`/`#52677E` e botões `.state-btn`.
- **Impressão:** `@media print` usa fundo branco, texto preto/`--navy`, filete `--gold` no cabeçalho e preserva as cores dos mapas/gráficos com `print-color-adjust:exact`; nenhuma cor de marca nova foi adicionada.
- **Reauditoria:** axe-core 4.10.2 em **26 estados** (inclui relatório e feedback aberto/preparado em desktop e mobile) e verificações assistidas **44/44**: zero violações A/AA testadas. A auditoria manual com pessoas foi aceita formalmente em 16/12/2026, não executada — ver [DECISOES.md](DECISOES.md).

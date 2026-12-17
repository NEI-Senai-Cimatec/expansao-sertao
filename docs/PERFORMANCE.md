# Desempenho e orçamento — v23 (Fase 4 + primeira entrega da Fase 5)

**Método:** laboratório reproduzível com Chromium headless e `tests/perf.py`; não substitui medição de campo (RUM) com usuários reais.

O script sobe um servidor HTTP local com **gzip** para HTML/CSS/JS/JSON (como um host estático de produção) e mede:

- **LCP** (Largest Contentful Paint) e **FCP** via PerformanceObserver/Performance Timeline;
- **CLS** (acumulado, sem entradas de input recente);
- **long tasks** e proxy de TBT (`Σ max(0, duração − 50 ms)`);
- **bytes transferidos** (comprimidos + cabeçalhos), requisições e camadas de dados carregadas.

O cenário mobile usa 390×844 com **4G lento** (150 ms de latência, 1,6 Mbps de download, 750 kbps de upload) e **CPU 4× mais lenta**. O desktop usa 1440×1000 sem estrangulamento. Cada cenário abre um contexto novo com cache desabilitado; há um aquecimento do navegador antes da primeira medição.

## Metas e limites

| Métrica | Meta de produto | Limite de laboratório em `tests/perf.py` |
| --- | --- | --- |
| LCP mobile 4G — Visão geral | ≤ 2,5 s | ≤ 2,5 s |
| LCP mobile 4G — PAM (deep link) | ≤ 2,5 s | ≤ 3,0 s no laboratório |
| LCP desktop | ≤ 2,5 s | ≤ 2,0 s |
| CLS | < 0,1 | < 0,1 |
| TBT proxy (long tasks) | — | ≤ 500–900 ms conforme o cenário |
| Peso inicial | ≤ 400 KB bruto / ≤ 160 KB gzip | verificado por `scripts/verify_data.mjs` e transferência no laboratório |
| INP | ≤ 200 ms | **não medido em laboratório**; exige RUM/interação real |

## Otimizações da v22

1. **Mapa alternativo sob demanda:** as linhas da tabela alternativa (`<details class="map-a11y-table">`) deixaram de ser criadas no HTML inicial e são montadas no evento `toggle` ao abrir; reduz o custo de `renderPam()`/`choropleth()`.
2. **Tabelas pesadas pintadas após o primeiro frame:** `mountTable()` agenda a inserção para depois de `requestAnimationFrame` + tarefa (`afterPaint`), com token que cancela pinturas antigas quando há nova ordenação/filtro. A leitura executiva e os KPIs aparecem antes das centenas de linhas.
3. **Sem rolagem suave no carregamento:** troca de aba/deep link usa `scrollTo({behavior:'instant'})`; a animação suave anterior (929 ms no perfil de CPU) atrasava a pintura e o LCP e podia ignorar `prefers-reduced-motion`. A rolagem suave entre temas AF respeita a preferência de movimento reduzido.
4. **Rodapé sem deslocamento:** `body:not(.app-ready) footer.site{display:none}` evita que o rodapé apareça no carregamento e salte para baixo quando o conteúdo é renderizado; o CLS da Visão geral mobile caiu de **0,2358** para **0,0000**, e o da PAM mobile ficou em **≈0,03**.
5. **Fontes largas em 320 px:** trilhas flexíveis em `.bar-row` evitam transbordamento de 2 px no gráfico de barras da PAM observado no runner Linux.
6. **Diálogos fora do carregamento crítico:** o relatório executivo, o feedback e os botões de ação são `<dialog>`/markup leve que não adicionam dados nem bibliotecas externas; o CSS de impressão só é aplicado em `@media print`. A primeira tela continua carregando apenas `core` e o orçamento permanece dentro do limite.
7. **Peso inicial:** o orçamento verificado por `scripts/verify_data.mjs` permanece dentro do limite: **377,4 KB sem compressão / 137,1 KB em gzip** (≤ 400 KB / ≤ 160 KB). O valor detalhado está no [README](../README.md) e em [ARQUITETURA_DADOS.md](ARQUITETURA_DADOS.md).

## Resultados de laboratório

**Execução de referência — CI Linux (GitHub Actions):** revalidada na v23 no commit `3becfc8` ([execução](https://github.com/NEI-Senai-Cimatec/expansao-sertao/actions/runs/50092159832)) e anteriormente na v22 em `92b50d7`. Os **3 cenários passaram** dentro dos limites de `tests/perf.py`:

| Cenário | Limites aprovados no CI | Camadas carregadas |
| --- | --- | --- |
| `desktop_lab_pam` (1440×1000) | LCP ≤ 2.000 ms · CLS < 0,10 · TBT proxy ≤ 500 ms · transferência ≤ 450 KB | `core`, `geo`, `pam` |
| `mobile_4g_overview` (390×844, 4G lento, CPU 4×) | LCP ≤ 2.500 ms · CLS < 0,10 · TBT proxy ≤ 700 ms · transferência ≤ 300 KB | apenas `core` |
| `mobile_4g_pam` (390×844, 4G lento, CPU 4×) | LCP ≤ 3.000 ms · CLS < 0,10 · TBT proxy ≤ 900 ms · transferência ≤ 500 KB | `core`, `geo`, `pam` |

Os limites incluem margem de segurança para variabilidade de runner; o objetivo de produto de LCP ≤ 2,5 s em 4G é verificado no cenário de Visão geral mobile. O step imprime as métricas observadas no log da execução (`Métricas de laboratório (Chromium headless | servidor local com gzip)`), com LCP, FCP, CLS, TBT proxy, KB, requisições, camadas e maiores transferências.

**Observações no Windows local (informativo, não é a referência oficial):** em headless/software a pintura tem alta variabilidade e o LCP absoluto fica acima do observado no runner Linux; por isso o limite oficial é o do CI. Após as otimizações, as métricas estáveis observadas localmente foram: **CLS 0,0000** na Visão geral mobile, **CLS ≈0,0297** na PAM mobile e **TBT proxy entre ≈66 e 623 ms** nos três cenários, contra ≈1,2–1,5 s antes das otimizações; o teste completo (incluindo LCP) é aprovado no CI.

## Limitações e próximos passos

- **INP e Core Web Vitals de campo** exigem instrumentação RUM/analytics com consentimento e usuários reais; não foram coletados.
- **Acessibilidade humana:** os testes com pessoas e a auditoria manual com leitor de tela real foram formalmente aceitos/dispensados em 16/12/2026 ([DECISOES.md](DECISOES.md)) e não foram executados; o aceite não é certificação WCAG plena.
- A medição de laboratório usa servidor local com gzip; GitHub Pages/CDN, latência real de rede e dispositivos intermediários variam.
- Próxima otimização estrutural: renderização incremental/virtualização das tabelas muito longas (Censo/EMP) e possível divisão do JS em módulos, mantendo o app estático sem bundler. O baseline visual pixel-a-pixel também segue pendente (ver [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)).

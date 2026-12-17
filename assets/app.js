/* ============================================================
   CIMATEC Sertão — Painel integrado (APLs · SIPAF · PAM · Orgânicos)
   ============================================================ */
"use strict";
/* Dados carregados sob demanda por assets/data-loader.js (manifesto + camadas). */
const DATA=window.ECData.DATA;
// v18 · Paleta institucional SENAI CIMATEC + Universidade SENAI CIMATEC.
// Base: azul-marinho #012A5E, azul #164194, azul de ação #0865AA e ouro #FFBA00.
// Rampas e cores categóricas foram ajustadas para leitura em fundo claro; ver docs/PALETA.md.
const CAT=['#164194','#0865AA','#0C8570','#A66A00','#5D7FB0','#7A4B00','#0A9B82','#6B7280'];
const SEQ=['#EEF4FB','#D3E2F2','#B1CBE6','#83ADD6','#4F8CC2','#0865AA','#012A5E']; // rampa azul institucional
const SEQ_G=['#FFF9E8','#FFEEB8','#FFDD7A','#E9B63F','#C48A16','#8C5B00','#4D3000']; // rampa ouro/âmbar institucional

/* ---------- utilities ---------- */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const norm=s=>String(s==null?'':s).trim().normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=n=>{n=+n||0;return n.toLocaleString('pt-BR',{maximumFractionDigits:0});};
const fmt1=n=>{n=+n||0;return n.toLocaleString('pt-BR',{maximumFractionDigits:1});};
function money(milReais){ // value stored in mil R$
  const v=(+milReais||0)*1000;
  if(v>=1e9)return 'R$ '+fmt1(v/1e9)+' bi';
  if(v>=1e6)return 'R$ '+fmt1(v/1e6)+' mi';
  if(v>=1e3)return 'R$ '+fmt1(v/1e3)+' mil';
  return 'R$ '+fmt(v);
}
function statePanel(kind,title,detail,actionsHtml){
  const cls=kind==='error'?'state-panel state-error':'state-panel';
  return '<div class="'+cls+'" role="'+(kind==='error'?'alert':'status')+'">'+
    (kind==='loading'?'<span class="state-spinner" aria-hidden="true"></span>':'')+
    '<div><b>'+esc(title)+'</b><p>'+esc(detail)+'</p>'+(actionsHtml?'<div class="state-actions">'+actionsHtml+'</div>':'')+'</div></div>';
}
function friendlyLoadError(err){
  if(location.protocol==='file:')return 'Os dados versionados são carregados por HTTP. Na pasta do projeto, execute "python -m http.server 8000" e abra http://localhost:8000.';
  return String((err&&err.message)||err||'Erro desconhecido ao carregar os dados.');
}
function execSummary(spec){
  const facts=(spec.facts||[]).filter(f=>f&&f.value!=null&&String(f.value).trim()!=='');
  return '<section class="exec-summary" aria-label="'+esc(spec.ariaLabel||'Resumo executivo')+'">'+
    '<div class="exec-copy"><span class="exec-kicker">'+esc(spec.label||'Leitura executiva')+'</span>'+
    '<h3>'+esc(spec.headline)+'</h3><p>'+spec.text+'</p></div>'+
    (facts.length?'<dl class="exec-facts">'+facts.map(f=>'<div><dt>'+esc(f.label)+'</dt><dd>'+esc(f.value)+'</dd></div>').join('')+'</dl>':'')+
  '</section>';
}

/* ---------- sources (obrigatório em todo elemento) ---------- */
const SRC={
  apl:'Governo Federal — Observatório APL / Empresas & Negócios (Cadastro de APLs Brasileiros, 2022); BNDES, UFBA, REDESIST, ARRANJO PRODUTIVO LOCAL E POLÍTICA PÚBLICA NA BAHIA, 2014.',
  sipaf:'Selo de Identificação da Participação da Agricultura Familiar (SIPAF), Secretaria de Desenvolvimento Rural da Bahia (SDR-BA). Produtos da agricultura familiar certificados, 2026.',
  censo:'Instituto Brasileiro de Geografia e Estatística (IBGE), Censo Agropecuário 2017: tabelas 6778, 6897, 6872 e 6857 do SIDRA e cadastro de endereços dos estabelecimentos agropecuários.',
  pamPerm:'Pesquisa Agrícola Municipal (PAM), Instituto Brasileiro de Geografia e Estatística (IBGE), 2025 (resultados preliminares). Lavouras permanentes (Tabela 1613).',
  pam:'Pesquisa Agrícola Municipal (PAM), Instituto Brasileiro de Geografia e Estatística (IBGE), 2025 (resultados preliminares). Valor da produção agrícola.',
  org:'Ministério da Agricultura e Pecuária (MAPA), Cadastro Nacional de Produtores Orgânicos (CNPO), 2025. Recorte Bahia, apenas associações e cooperativas.',
  terr:'Superintendência de Estudos Econômicos e Sociais da Bahia (SEI) e Secretaria de Desenvolvimento Rural da Bahia (SDR-BA). Territórios de Identidade (Lei nº 13.214/2014).',
  cnpj:'Receita Federal do Brasil, Cadastro Nacional da Pessoa Jurídica (CNPJ), dados abertos de outubro de 2026. Estabelecimentos ativos na Bahia com atividade principal agroindustrial, conceito restrito de Favro e Alves (2020).',
  comp:'Elaboração própria (CIMATEC Sertão) — ver Notas Metodológicas.'
};

/* ---------- global filter state ---------- */
const F={terr:'',mun:'',item:''};
let aplActivity='';   // aba APLs: atividade (descritivo CNAE)
let aplSel=null;      // aba APLs: município clicado (chave normalizada) -> modo detalhado
let aplStatus='todos';// aba APLs: filtro de status/vintagem (todos | consolidado | historico | proposta)
let APL_BASE=[];      // APLs do recorte atual (para o hover do mapa)
let sipafMunSel=null; // aba Agricultura Familiar: município clicado (chave normalizada)
let sipafOpen=null;   // aba Agricultura Familiar: empreendimento expandido na tabela
let sipafCat='';      // aba Agricultura Familiar: cadeia (categoria) clicada no gráfico
let pamCult='';       // aba Produção Agrícola: cultura ('' = Total)
let pamVar=4;         // variável do mapa de calor (default: valor da produção)
let pamTipo='temp';   // aba Produção Agrícola: tipo de lavoura (temp | perm | all)
let afView='censo';   // aba Agricultura Familiar: sub-aba (censo | cert)
let sipafCls='';      // aba Agricultura Familiar: classe clicada na legenda
let censoTipo='tot';  // Censo: recorte (tot | af | pronamp)
let PREV_TERR='';     // território anterior à seleção de município pelo mapa
let KEEPZOOM=false;   // true quando o re-render vem de um clique (preserva o zoom do mapa)
const ZSTATE={};      // viewBox salvo por mapa
const SORT={};        // ordenação por tabela
const CULT_LABEL={
  'Algodão herbáceo (em c...':'Algodão herbáceo (em caroço)',
  'Algodão arbóreo (em ca...':'Algodão arbóreo (em caroço)',
  'Borracha (látex coagul...':'Borracha (látex coagulado)',
  'Chá-da-índia (folha ve...':'Chá-da-índia (folha verde)'
};
const cultLabel=c=>(!c||c==='Total')?'Total':(CULT_LABEL[c]||c);
const itemQ=()=>norm(F.item);
const normKeep=s=>String(s==null?'':s).normalize('NFC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function hl(text){ // escapa e destaca o termo de Itens/Produtos
  const t=String(text==null?'':text).normalize('NFC'),q=itemQ();
  if(!q)return esc(t);
  const n=normKeep(t);if(n.length!==t.length)return esc(t);
  let out='',i=0,k;
  while((k=n.indexOf(q,i))>=0){out+=esc(t.slice(i,k))+'<mark>'+esc(t.slice(k,k+q.length))+'</mark>';i=k+q.length;}
  return out+esc(t.slice(i));
}

const munTerr={},munOfficialByNorm={};
let SUMMARY=null;
function initCore(){
  Object.keys(munTerr).forEach(k=>delete munTerr[k]);
  Object.keys(DATA.municipioTerritorio).forEach(k=>munTerr[norm(k)]=DATA.municipioTerritorio[k]);
  Object.keys(munOfficialByNorm).forEach(k=>delete munOfficialByNorm[k]);
  DATA.municipiosOficiais.forEach(m=>munOfficialByNorm[norm(m)]=m);
  SUMMARY=DATA.summary;
}
function terrOf(mun){return munTerr[norm(mun)]||null;}
function munMatchesFilter(mun){
  if(F.mun) return norm(mun)===norm(F.mun);
  if(F.terr) return terrOf(mun)===F.terr;
  return true;
}
function terrMatchesFilter(t){
  if(F.mun) return terrOf(F.mun)===t;
  if(F.terr) return t===F.terr;
  return true;
}

/* ============================================================
   INFO TOOLTIP (ⓘ) — hover shows interpretation + example
   ============================================================ */
const TT=$('#tooltip');
function bindInfo(root){
  $$('.info',root).forEach(b=>{
    b.addEventListener('mouseenter',ev=>showTT(ev,b));
    b.addEventListener('mousemove',ev=>moveTT(ev));
    b.addEventListener('mouseleave',()=>{TT.style.display='none';});
    b.addEventListener('focus',ev=>showTT(ev,b));
    b.addEventListener('blur',()=>{TT.style.display='none';});
  });
}
function showTT(ev,b){
  const how=b.dataset.how||'', ex=b.dataset.ex||'', h=b.dataset.h||'Como interpretar';
  TT.classList.remove('wide');
  TT.innerHTML='<div class="tt-h">'+esc(h)+'</div>'+esc(how)+(ex?'<div class="tt-ex"><b>Exemplo de leitura:</b> '+esc(ex)+'</div>':'');
  TT.style.display='block';
  if(ev.clientX==null){const r=b.getBoundingClientRect();ev={clientX:r.left,clientY:r.bottom};} // foco por teclado ou toque
  moveTT(ev);
}
function moveTT(ev){
  const pad=14,w=TT.offsetWidth,h=TT.offsetHeight;
  let x=ev.clientX+pad,y=ev.clientY+pad;
  if(x+w>innerWidth-8)x=ev.clientX-w-pad;
  if(y+h>innerHeight-8)y=ev.clientY-h-pad;
  TT.style.left=Math.max(6,x)+'px';TT.style.top=Math.max(6,y)+'px';
}
// info button markup
function iBtn(how,ex,h){return '<button class="info" tabindex="0" aria-label="Como interpretar" data-how="'+esc(how)+'" data-ex="'+esc(ex||'')+'" data-h="'+esc(h||'Como interpretar')+'">i</button>';}

/* ---------- rich hover tooltip for map paths (mouse only) ---------- */
function bindMapHover(root,hoverFn){
  if(!root)return;
  root._hoverFn=hoverFn;
  $$('path[data-nk]',root).forEach(p=>{
    p.addEventListener('mouseenter',ev=>{
      const munName=munOfficialByNorm[p.dataset.nk]||p.dataset.nk;
      const html=hoverFn(munName,p.dataset.nk);
      if(!html)return;
      TT.classList.add('wide');
      TT.innerHTML=html;
      TT.style.display='block'; moveTT(ev);
    });
    p.addEventListener('mousemove',ev=>moveTT(ev));
    p.addEventListener('mouseleave',()=>{TT.style.display='none';});
  });
}

/* ============================================================
   REUSABLE CARD with title + info(ⓘ) + source(bottom-left)
   ============================================================ */
function card(o){
  return '<div class="card'+(o.cls?' '+o.cls:'')+'">'+
    iBtn(o.how,o.ex,o.h)+
    '<h3>'+esc(o.title)+'</h3>'+
    (o.csub?'<p class="csub">'+esc(o.csub)+'</p>':'')+
    '<div class="viz-body">'+o.body+'</div>'+(o.note||'')+
    '<div class="viz-src">Fonte: '+esc(o.src)+'</div>'+
  '</div>';
}
function kpi(o){
  return '<div class="kpi">'+iBtn(o.how,o.ex,o.h)+
    '<div class="val">'+o.val+(o.sfx?' <span class="sfx">'+esc(o.sfx)+'</span>':'')+(o.abs?'<span class="kabs">'+o.abs+'</span>':'')+'</div>'+
    '<span class="lab">'+esc(o.lab)+'</span></div>';
}

/* ============================================================
   BAR CHART (horizontal) — thin marks, rounded ends, hover
   ============================================================ */
function barChart(rows,opt={}){
  // rows: [{label,value,color?,extra?}]
  const max=Math.max(1,...rows.map(r=>r.value));
  const color=opt.color||CAT[0];
  const fmtV=opt.fmt||fmt;
  let h='<div class="bars">';
  rows.forEach((r,i)=>{
    const pct=Math.max(2,(r.value/max)*100);
    const c=r.color||color;
    const tip=r.tip? ' title="'+esc(r.tip)+'"':'';
    h+='<div class="bar-row"'+tip+'>'+
       '<span class="bl" title="'+esc(r.label)+'">'+esc(r.label)+'</span>'+
       '<span class="bar-track"><span class="bar-fill" style="width:'+pct+'%;background:'+c+'"></span></span>'+
       '<span class="bar-val">'+(r.disp!=null?r.disp:fmtV(r.value))+'</span></div>';
  });
  h+='</div>';
  if(!rows.length)h='<div class="empty">Sem dados para o filtro selecionado.</div>';
  return h;
}

/* ============================================================
   DONUT CHART (SVG) with legend
   ============================================================ */
/* ============================================================
   CHOROPLETH MAP ENGINE (SVG, reusable)
   ============================================================ */
const MW=760, PAD=8;
let B=null,spanLon=0,spanLat=0,midLat=0,kx=1,drawW=0,drawH=0,MH=0;
let MUNI_PATHS=[],idxToName={},TERR_PATHS=[],MUNI_BBOX=[];
function projX(lon){return PAD+(lon-B.minLon)/spanLon*drawW;}
function projY(lat){return PAD+(B.maxLat-lat)/spanLat*drawH;}
function initGeo(){
  B=DATA.bounds;
  spanLon=B.maxLon-B.minLon;spanLat=B.maxLat-B.minLat;
  midLat=(B.minLat+B.maxLat)/2;kx=Math.cos(midLat*Math.PI/180);
  drawW=MW-2*PAD;drawH=drawW*(spanLat/(spanLon*kx));MH=drawH+2*PAD;
  // pré-computa os caminhos dos polígonos e caixas delimitadoras
  MUNI_PATHS=DATA.municipiosGeo.map(rings=>{
    let d='';
    rings.forEach(ring=>{
      if(!ring||ring.length<3)return;
      d+='M'+ring.map(pt=>projX(pt[0]).toFixed(1)+','+projY(pt[1]).toFixed(1)).join(' L')+'Z';
    });
    return d;
  });
  idxToName={};Object.keys(DATA.municipioIndex).forEach(nk=>{idxToName[DATA.municipioIndex[nk]]=nk;});
  TERR_PATHS=Object.entries(DATA.terrGeo||{}).map(([t,rings])=>({t,d:rings.map(r=>'M'+r.map(p=>projX(p[0]).toFixed(1)+','+projY(p[1]).toFixed(1)).join('L')+'Z').join('')}));
  MUNI_BBOX=DATA.municipiosGeo.map(rings=>{
    let a=1e9,b=1e9,c=-1e9,d=-1e9;
    (rings||[]).forEach(r=>(r||[]).forEach(pt=>{const x=projX(pt[0]),y=projY(pt[1]);if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y;}));
    return a<1e9?{x0:a,y0:b,x1:c,y1:d}:null;
  });
}
// idx lookup by municipality name
function idxOf(mun){const i=DATA.municipioIndex[norm(mun)];return i==null?-1:i;}

function rampColor(v,max,ramp){
  if(v<=0||max<=0)return '#f2f4f8';
  const t=Math.min(1,v/max);
  // perceptual-ish: use sqrt to spread low values
  const idx=Math.min(ramp.length-1,Math.floor(Math.sqrt(t)*(ramp.length-1)+0.0001));
  return ramp[idx];
}
/* unidades do SENAI CIMATEC (pins no mapa de APLs) */
const CAMPI=[
  {mun:'Ourolândia',nome:'CIMATEC Sertão',loc:'Ourolândia'},
  {mun:'Conceição do Coité',nome:'CIMATEC Sertão',loc:'Conceição do Coité'},
  {mun:'Camaçari',nome:'CIMATEC Park',loc:'Camaçari'},
  {mun:'Salvador',nome:'CIMATEC Aeroespacial',loc:'Salvador'},
  {mun:'Salvador',nome:'CIMATEC Sede',loc:'Piatã, Salvador'},
  {mun:'Salvador',nome:'CIMATEC MAR',loc:'Comércio, Salvador'},
  {mun:'Salvador',nome:'CIMATEC Digital',loc:'Pelourinho, Salvador'}
];
/* deslocamento do selo em relação à ponta (unidades do mapa) para separar a RMS */
const CIMATEC_LOGO='assets/img/logo-cimatec.png';
const PIN_OFF={'salvador':[-30,10],'lauro de freitas':[24,-4],'camacari':[22,-30]};
const LOGO_W=34,LOGO_H=15;
function pinBadge(dx,dy,n){
  const x=dx-LOGO_W/2,y=dy-LOGO_H;
  return '<rect x="'+(x-2)+'" y="'+(y-2)+'" width="'+(LOGO_W+4)+'" height="'+(LOGO_H+4)+'" rx="3" fill="#fff" stroke="#164194" stroke-width="1.2"/>'+
    '<image href="'+CIMATEC_LOGO+'" x="'+x+'" y="'+y+'" width="'+LOGO_W+'" height="'+LOGO_H+'" preserveAspectRatio="xMidYMid meet"/>'+
    (n>1?'<ellipse cx="'+(x+LOGO_W+2)+'" cy="'+(y-2)+'" rx="5.2" ry="5.2" fill="#FFBA00" stroke="#012A5E" stroke-width="1"/><text x="'+(x+LOGO_W+2)+'" y="'+(y+1.3)+'" text-anchor="middle" font-size="7.5" font-weight="800" fill="#012A5E">'+n+'</text>':'');
}
const PIN_LEG='<div class="pinleg"><svg viewBox="-21 -19 42 23" width="46" height="25" aria-hidden="true">'+pinBadge(0,0,1)+'</svg><span>Unidades SENAI CIMATEC: CIMATEC Sertão (Ourolândia e Conceição do Coité), Park (Camaçari), Sede, Aeroespacial, MAR e Digital (Salvador)</span></div>';
function pinsSvg(){
  const by={};CAMPI.forEach(c=>{(by[c.mun]=by[c.mun]||[]).push(c);});
  return Object.keys(by).map(mun=>{
    const i=idxOf(mun);if(i<0)return '';
    const ring=(DATA.municipiosGeo[i]||[]).slice().sort((a,b)=>b.length-a.length)[0];if(!ring)return '';
    let sx=0,sy=0;ring.forEach(pt=>{sx+=pt[0];sy+=pt[1];});
    const x=projX(sx/ring.length).toFixed(1),y=projY(sy/ring.length).toFixed(1);
    const nk=norm(mun),off=PIN_OFF[nk]||[0,-8],us=by[mun];
    const label=us.map(u=>u.nome+' ('+u.loc+')').join(' · ');
    return '<g class="pin" data-pk="'+esc(nk)+'" data-label="'+esc(label)+'" data-x="'+x+'" data-y="'+y+'" transform="translate('+x+','+y+')">'+
      '<line x1="0" y1="0" x2="'+off[0]+'" y2="'+(off[1])+'" stroke="#164194" stroke-width="1.3"/>'+
      '<ellipse class="pin-tip" cx="0" cy="0" rx="2.6" ry="2.6" fill="#FFBA00" stroke="#012A5E" stroke-width="1"/>'+
      pinBadge(off[0],off[1],us.length)+'</g>';
  }).join('');
}
/* choropleth: valueByNorm = {normMun:value}; opt.ramp, opt.max, opt.fmt, opt.metric */
/* choropleth: valueByNorm = {normMun:value}
   opt: ramp, max, fmt, tipFn, richHover, legEnd, colorFn(v,max,nk), styleFn(nk,v)->{fill,stroke,sw,op,top},
        legendHtml, overlay (html sobre o mapa), clickable (bool) */
let MAP_A11Y_COUNT=0;
const MAP_A11Y_TABLES=new Map();
function ensureMapA11yTable(d){
  if(!d||!d.open||d.dataset.filled==='1')return;
  const entry=MAP_A11Y_TABLES.get(d.dataset.a11yTable),body=d.querySelector('tbody');if(!entry||!body)return;
  body.innerHTML=entry.rows();d.dataset.filled='1';
}
document.addEventListener('toggle',ev=>{const d=ev.target&&ev.target.closest?ev.target.closest('details.map-a11y-table'):null;if(d)ensureMapA11yTable(d);},true);
function mapA11yBlock(valueByNorm,opt){
  const entries=Object.entries(valueByNorm).map(([nk,raw])=>{const munName=munOfficialByNorm[nk]||nk;const num=Number(raw);return {nk,munName,num:Number.isFinite(num)?num:0};}).filter(x=>x.nk&&x.munName);
  const recorte=entries.filter(x=>matchNK(x.nk));
  const comValor=recorte.filter(x=>x.num>0);
  let top=null;comValor.forEach(x=>{if(!top||x.num>top.num)top=x;});
  const title=opt.a11yTitle||opt.legEnd||'Mapa da Bahia';
  const unit=opt.a11yUnit?' '+opt.a11yUnit:'';
  const fmtOne=v=>String(opt.a11yFmt?opt.a11yFmt(v):(opt.fmt?opt.fmt(v):fmt(v)))+unit;
  const summary=opt.a11ySummary||(comValor.length
    ?'No recorte atual, '+fmt(comValor.length)+' município(s) têm valor positivo. O maior valor é de '+(munOfficialByNorm[top.nk]||top.nk)+' ('+fmtOne(top.num)+').'
    :'Nenhum município do recorte atual tem valor positivo para este indicador.');
  const all=entries.slice().sort((a,b)=>b.num-a.num||a.munName.localeCompare(b.munName,'pt'));
  const current=F.mun||'';
  const options='<option value="">Selecione um município…</option>'+all.map(x=>'<option value="'+esc(x.munName)+'"'+(norm(x.munName)===norm(current)?' selected':'')+'>'+esc(x.munName+' — '+(x.num>0?fmtOne(x.num):'sem valor'))+'</option>').join('');
  const id='map-a11y-'+(++MAP_A11Y_COUNT);
  const rows=()=>all.length
    ?all.map(x=>'<tr><th scope="row">'+esc(x.munName)+'</th><td class="num">'+esc(x.num>0?fmtOne(x.num):'—')+'</td></tr>').join('')
    :'<tr><td colspan="2">Sem dados municipais para este mapa.</td></tr>';
  MAP_A11Y_TABLES.set(id,{rows});
  if(MAP_A11Y_TABLES.size>32)MAP_A11Y_TABLES.delete(MAP_A11Y_TABLES.keys().next().value);
  return '<div class="map-a11y">'+
    '<div class="map-a11y-head"><span class="map-a11y-kicker">Acesso pelo teclado e leitor de tela</span><strong class="map-a11y-title">Resumo do mapa · '+esc(title)+'</strong></div>'+
    '<p class="map-a11y-summary">'+esc(summary)+'</p>'+
    '<div class="map-a11y-control"><label for="'+id+'-sel">Selecionar município neste mapa</label><select id="'+id+'-sel" data-map-select>'+options+'</select></div>'+
    '<details class="map-a11y-table" data-a11y-table="'+id+'"><summary>Ver tabela alternativa do mapa ('+fmt(all.length)+' município(s))</summary>'+
      '<div class="tscroll" tabindex="0" role="region" aria-label="Tabela alternativa do mapa"><table class="dt"><thead><tr><th scope="col">Município</th><th scope="col" class="num">Valor no mapa</th></tr></thead><tbody></tbody></table></div>'+
    '</details>'+
  '</div>';
}
function choropleth(valueByNorm,opt={}){
  const ramp=opt.ramp||SEQ;
  const vals=Object.values(valueByNorm).filter(v=>v>0);
  const max=opt.max||Math.max(1,...vals);
  let paths='',top='';
  MUNI_PATHS.forEach((d,i)=>{
    if(!d)return;
    const nk=idxToName[i];
    const v=valueByNorm[nk]||0;
    const inFilter=nk?matchNK(nk):true;
    let fill=opt.colorFn?opt.colorFn(v,max,nk):rampColor(v,max,ramp);
    let op=1,strokeW=.35,stroke='#b7c4d6',isTop=false;
    const st=opt.styleFn?opt.styleFn(nk,v):null;
    if(st){if(st.fill)fill=st.fill;if(st.stroke)stroke=st.stroke;if(st.sw)strokeW=st.sw;if(st.op!=null)op=st.op;isTop=!!st.top;}
    if((F.terr||F.mun)&&!inFilter&&!(st&&st.keep))op=Math.min(op,.18);
    if(F.mun&&nk===norm(F.mun)&&!(st&&st.stroke)){stroke='#0b2450';strokeW=2.6;isTop=true;}
    const munName=munOfficialByNorm[nk]||(nk||'');
    const nkAttr=nk?' data-nk="'+esc(nk)+'"':'';
    const titleTag=opt.richHover?'':('<title>'+(opt.tipFn?opt.tipFn(nk,v,munName):(esc(munName)+': '+(opt.fmt?opt.fmt(v):fmt(v))))+'</title>');
    const pathValueTxt=opt.a11yFmt?opt.a11yFmt(v):(opt.fmt?opt.fmt(v):fmt(v));
    const p='<path d="'+d+'"'+nkAttr+' fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+strokeW+'" opacity="'+op+'" role="img" aria-label="'+esc(munName+': '+pathValueTxt)+'" class="'+((v>0||opt.clickable)?'hot':'')+'">'+titleTag+'</path>';
    if(isTop)top+=p;else paths+=p;
  });
  let leg;
  if(opt.legendHtml!=null)leg=opt.legendHtml;
  else{
    leg='<div class="mapleg"><span'+(opt.legNums?' class="num">'+(opt.legMin!=null?opt.legMin:0):'>menor')+'</span>';
    ramp.forEach(c=>leg+='<i class="sw" style="background:'+c+'"></i>');
    leg+='<span'+(opt.legNums?' class="num">'+(opt.fmt?opt.fmt(max):fmt(max)):'>maior')+'</span>';
    if(opt.legEnd)leg+='<span style="margin-left:auto">'+esc(opt.legEnd)+'</span>';
    leg+='</div>';
  }
  const a11y=mapA11yBlock(valueByNorm,opt);
  return '<div class="mapwrap">'+(opt.overlay||'')+'<svg class="map" role="img" viewBox="0 0 '+MW+' '+MH.toFixed(0)+'" aria-label="'+esc('Mapa: '+(opt.a11yTitle||opt.legEnd||'Mapa da Bahia'))+'">'+paths+top+terrLines()+(opt.pins?pinsSvg(opt.pins):'')+'</svg>'+ZOOMCTL+'</div>'+leg+(opt.pins?PIN_LEG:'')+a11y;
}
/* contorno dos 27 Territórios de Identidade (união dos municípios), em linha mais grossa — preenchido em initGeo() */
function terrLines(){const sel=F.mun?terrOf(F.mun):F.terr;
  return '<g class="tlines" pointer-events="none">'+TERR_PATHS.map(x=>'<path d="'+x.d+'" fill="none" stroke="#0b2450" stroke-width="'+(x.t===sel?2.8:1.3)+'" stroke-opacity="'+(x.t===sel?1:.55)+'" stroke-linejoin="round"/>').join('')+'</g>';}
const ZOOMCTL='<div class="zoomctl"><button type="button" data-z="in" aria-label="Aproximar">+</button><button type="button" data-z="out" aria-label="Afastar">−</button><button type="button" data-z="reset" aria-label="Restaurar zoom" style="font-size:13px">⟲</button></div><div class="zoomhint">Ctrl + rolagem ou botões para zoom · arraste para mover</div>';
function filterIdxs(){
  if(!F.terr&&!F.mun)return null;
  const out=[];MUNI_PATHS.forEach((d,i)=>{const nk=idxToName[i];if(d&&nk&&matchNK(nk))out.push(i);});
  return out.length?out:null;
}
function idxsOfNks(nks){const out=[];nks.forEach(nk=>{const i=DATA.municipioIndex[nk];if(i!=null&&MUNI_BBOX[i])out.push(i);});return out;}
/* zoom & pan via viewBox (botões, Ctrl+rolagem, duplo clique, arrastar)
   opt.key: chave p/ guardar o zoom; opt.fit: índices a enquadrar; KEEPZOOM preserva o zoom anterior */
function bindMapZoom(root,opt={}){
  $$('.mapwrap',root).forEach((w,wi)=>{
    const svg=$('svg.map',w);if(!svg||svg.dataset.zoom)return;svg.dataset.zoom='1';
    const key=(opt.key||root.id||'map')+':'+wi;
    const W0=MW,H0=+svg.viewBox.baseVal.height;let vb={x:0,y:0,w:W0,h:H0};
    const MAXZ=10;
    function apply(){
      vb.w=Math.min(W0,Math.max(W0/MAXZ,vb.w));vb.h=vb.w*H0/W0;
      vb.x=Math.min(W0-vb.w,Math.max(0,vb.x));vb.y=Math.min(H0-vb.h,Math.max(0,vb.y));
      svg.setAttribute('viewBox',vb.x.toFixed(2)+' '+vb.y.toFixed(2)+' '+vb.w.toFixed(2)+' '+vb.h.toFixed(2));
      const k=W0/vb.w;$$('circle',svg).forEach(c=>{if(!c.dataset.r)c.dataset.r=c.getAttribute('r');c.setAttribute('r',(+c.dataset.r)/Math.sqrt(k));});
      $$('g.pin',svg).forEach(g=>g.setAttribute('transform','translate('+g.dataset.x+','+g.dataset.y+') scale('+(1/Math.sqrt(k)).toFixed(3)+')'));
      ZSTATE[key]={...vb};
    }
    function fit(idxs){
      const bs=(idxs||[]).map(i=>MUNI_BBOX[i]).filter(Boolean);
      if(!bs.length){vb={x:0,y:0,w:W0,h:H0};apply();return;}
      let x0=Math.min(...bs.map(b=>b.x0)),y0=Math.min(...bs.map(b=>b.y0)),x1=Math.max(...bs.map(b=>b.x1)),y1=Math.max(...bs.map(b=>b.y1));
      const px=(x1-x0)*.18+14,py=(y1-y0)*.18+14;x0-=px;x1+=px;y0-=py;y1+=py;
      let w=x1-x0,h=y1-y0;if(w/h>W0/H0)h=w*H0/W0;else w=h*W0/H0;
      vb={x:(x0+x1)/2-w/2,y:(y0+y1)/2-h/2,w,h};apply();
    }
    function toSvg(cx,cy){const r=svg.getBoundingClientRect();return{x:vb.x+(cx-r.left)/r.width*vb.w,y:vb.y+(cy-r.top)/r.height*vb.h};}
    function zoomAt(f,px,py){const nw=Math.min(W0,Math.max(W0/MAXZ,vb.w/f));const nh=nw*H0/W0;
      vb.x=px-(px-vb.x)*nw/vb.w;vb.y=py-(py-vb.y)*nh/vb.h;vb.w=nw;vb.h=nh;apply();}
    $$('.zoomctl button',w).forEach(b=>b.onclick=()=>{
      const c={x:vb.x+vb.w/2,y:vb.y+vb.h/2};
      if(b.dataset.z==='in')zoomAt(1.6,c.x,c.y);else if(b.dataset.z==='out')zoomAt(1/1.6,c.x,c.y);else fit(opt.fit||filterIdxs());
    });
    svg.addEventListener('wheel',ev=>{if(!ev.ctrlKey&&!ev.metaKey)return;ev.preventDefault();const p=toSvg(ev.clientX,ev.clientY);zoomAt(ev.deltaY<0?1.25:0.8,p.x,p.y);},{passive:false});
    svg.addEventListener('dblclick',ev=>{ev.preventDefault();const p=toSvg(ev.clientX,ev.clientY);zoomAt(ev.shiftKey?1/1.8:1.8,p.x,p.y);});
    let drag=null;svg._moved=false;
    svg.addEventListener('pointerdown',ev=>{svg._moved=false;if(vb.w>=W0-0.5)return;drag={x:ev.clientX,y:ev.clientY,vx:vb.x,vy:vb.y,id:ev.pointerId};});
    svg.addEventListener('pointermove',ev=>{if(!drag)return;
      if(!svg._moved&&Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y)<4)return;
      if(!svg._moved){svg._moved=true;svg.classList.add('dragging');try{svg.setPointerCapture(drag.id);}catch(e){}}
      const r=svg.getBoundingClientRect();
      vb.x=drag.vx-(ev.clientX-drag.x)/r.width*vb.w;vb.y=drag.vy-(ev.clientY-drag.y)/r.height*vb.h;apply();TT.style.display='none';});
    const end=()=>{drag=null;svg.classList.remove('dragging');};
    svg.addEventListener('pointerup',end);svg.addEventListener('pointercancel',end);
    svg._fit=fit;
    if(opt.fit)fit(opt.fit);
    else if(KEEPZOOM&&ZSTATE[key]){vb={...ZSTATE[key]};apply();}
    else fit(filterIdxs());
  });
}
/* clique em município (ignora quando o usuário estava arrastando o mapa) */
/* clique no mapa = seleção do município no filtro global (clicar de novo desfaz) */
function selectMun(name){
  if(!name||(F.mun&&norm(F.mun)===norm(name))){F.mun='';F.terr=PREV_TERR;PREV_TERR='';}
  else{if(!F.mun)PREV_TERR=F.terr;F.mun=name;F.terr=terrOf(name)||'';}
  $('#fTerr').value=F.terr;fillMunicipios();$('#fMun').value=F.mun;updateContext();
  TT.style.display='none';KEEPZOOM=true;rerenderCurrent();KEEPZOOM=false;
}
function bindMunSelect(root){bindMapClick(root,nk=>{const m=munOfficialByNorm[nk];if(m)selectMun(m);});}
const selTitle=()=>F.mun?' · '+F.mun:'';
function bindMapClick(root,fn){
  const svg=$('svg.map',root);if(!svg)return;
  svg.addEventListener('pointerdown',ev=>{svg._ptype=ev.pointerType;});
  $$('path[data-nk]',svg).forEach(p=>p.addEventListener('click',ev=>{
    if(svg._moved)return;
    const nk=p.dataset.nk;
    if(svg._ptype==='touch'&&svg._armed!==nk){ // toque: primeiro mostra, segundo seleciona
      svg._armed=nk;
      const name=munOfficialByNorm[nk]||nk,t=p.querySelector('title');
      const body=svg._hoverFn?svg._hoverFn(name,nk):'<div class="tt-mun">'+esc(t?t.textContent:name)+'</div>';
      TT.classList.add('wide');TT.innerHTML=(body||'<div class="tt-mun">'+esc(name)+'</div>')+'<div class="tt-ex">Toque de novo para selecionar</div>';
      TT.style.display='block';moveTT(ev);return;
    }
    svg._armed=null;fn(nk);
  }));
}
document.addEventListener('pointerdown',ev=>{if(ev.pointerType==='touch'&&!ev.target.closest('svg.map,.info'))TT.style.display='none';});

/* ============================================================
   TABELA ORDENÁVEL (clique no cabeçalho: crescente/decrescente)
   o: {id, cols:[{k,label,w,num,val(r),html(r)}], rows, defSort:{k,dir}, pin(r)->bool,
       rowCls(r), onRow(r), after(r)->html extra, visibleRows, maxH, empty}
   ============================================================ */
function afterPaint(fn){if(window.requestAnimationFrame)requestAnimationFrame(()=>setTimeout(fn,0));else setTimeout(fn,0);}
function mountTable(box,o){
  if(!box)return;
  const seq=box._mtSeq=(box._mtSeq||0)+1;
  /* TABELAS GRANDES: o HTML é pequeno, mas a criação de centenas de linhas
     bloqueia a pintura. Adiar a inserção para a próxima tarefa deixa a
     leitura executiva e o recorte aparecerem primeiro; chamadas antigas
     são canceladas pelo token quando há nova ordenação/filtro. */
  afterPaint(()=>{
  if(box._mtSeq!==seq)return;
  const st=SORT[o.id]||o.defSort||null;
  let rows=o.rows.slice();
  if(st){
    const c=o.cols.find(c=>c.k===st.k);
    if(c){
      const g=c.sortVal||c.val;
      rows.sort((a,b)=>{
        const x=g(a),y=g(b);let r;
        if(c.num){const xa=(x==null||isNaN(x))?-Infinity:+x,yb=(y==null||isNaN(y))?-Infinity:+y;r=xa===yb?0:(xa<yb?-1:1);}
        else r=String(x==null?'':x).localeCompare(String(y==null?'':y),'pt');
        return st.dir==='asc'?r:-r;
      });
    }
  }
  if(o.pin){const p=rows.filter(o.pin),q=rows.filter(r=>!o.pin(r));rows=p.concat(q);}
  if(o.limit)rows=rows.slice(0,o.limit);
  let h='<div class="tscroll" tabindex="0" role="region" aria-label="'+esc(o.ariaLabel||'Tabela de dados rolável')+'"><table class="dt"><colgroup>'+o.cols.map(c=>'<col style="width:'+(c.w||'auto')+'">').join('')+'</colgroup><thead><tr>'+
    o.cols.map(c=>{
      const on=st&&st.k===c.k;
      const arrow=on?(st.dir==='asc'?'▲':'▼'):'↕';
      const lab=esc(c.label);
      return '<th scope="col" data-k="'+c.k+'" class="'+(c.num?'num ':'')+(on?'sorted':'')+'" aria-sort="'+(on?(st.dir==='asc'?'ascending':'descending'):'none')+'"><button type="button" class="th-sort" data-k="'+c.k+'" aria-label="Ordenar por '+lab+(on?', ordem '+(st.dir==='asc'?'ascendente':'descendente'):'')+'">'+lab+' <span class="sa" aria-hidden="true">'+arrow+'</span></button></th>';
    }).join('')+'</tr></thead><tbody>';
  if(!rows.length)h+='<tr class="empty-row"><td colspan="'+o.cols.length+'"><span class="empty-title">'+esc(o.empty||'Sem registros para o filtro selecionado.')+'</span><span class="empty-help">Ajuste os filtros ativos, remova um chip ou clique em “Limpar filtros” para ampliar o recorte.</span></td></tr>';
  rows.forEach((r,i)=>{
    h+='<tr data-i="'+i+'"'+(o.onRow?' tabindex="0"':'')+' class="'+(o.onRow?'clk ':'')+(o.rowCls?o.rowCls(r):'')+'">'+
      o.cols.map(c=>'<td class="'+(c.num?'num':'')+'">'+(c.html?c.html(r):esc(c.val(r)))+'</td>').join('')+'</tr>';
    if(o.after){const x=o.after(r);if(x)h+='<tr class="xrow"><td colspan="'+o.cols.length+'">'+x+'</td></tr>';}
  });
  h+='</tbody></table></div>';
  box.innerHTML=h;
  const sc=$('.tscroll',box);
  if(o.visibleRows){
    const th=$('thead',box),tr=$('tbody tr[data-i]',box);
    if(th&&tr)sc.style.maxHeight=(th.offsetHeight+tr.offsetHeight*o.visibleRows+2)+'px';
  }else if(o.maxH)sc.style.maxHeight=o.maxH+'px';
  $$('.th-sort',box).forEach(btn=>btn.onclick=ev=>{
    ev.stopPropagation();
    const k=btn.dataset.k,cur=SORT[o.id]||o.defSort;
    const c=o.cols.find(c=>c.k===k);
    SORT[o.id]={k,dir:(cur&&cur.k===k)?(cur.dir==='asc'?'desc':'asc'):(c&&c.num?'desc':'asc')};
    mountTable(box,o);
    afterPaint(()=>{const nb=$('.th-sort[data-k="'+k+'"]',box);if(nb)nb.focus();});
  });
  if(box._anchor){const a=box._anchor;box._anchor=null;const tr=$('tbody tr[data-i="'+a.i+'"]',box);if(tr&&sc)sc.scrollTop=Math.max(0,tr.offsetTop-a.top);}
  if(o.onRow){
    const pick=tr=>{box._anchor={i:tr.dataset.i,top:tr.offsetTop-sc.scrollTop};o.onRow(rows[+tr.dataset.i]);};
    $$('tbody tr[data-i]',box).forEach(tr=>{
      tr.onclick=ev=>{if(ev.target.closest('a,button'))return;pick(tr);};
      tr.onkeydown=ev=>{if(ev.target!==tr)return;if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();pick(tr);}};
    });
  }
  },0);
}

/* barras horizontais com rótulo longo (rótulo acima da barra), linhas clicáveis opcionais */
function barChartLong(rows,opt={}){
  if(!rows.length)return '<div class="empty">Sem dados para o filtro selecionado.</div>';
  const max=Math.max(1,...rows.map(r=>r.value));
  return '<div class="lbars">'+rows.map(r=>{
    const tag=opt.clickable?'button':'div';
    return '<'+tag+(opt.clickable?' type="button"':'')+' class="lbar'+(opt.clickable?' clk':'')+(r.active?' on':'')+(r.cls?' '+r.cls:'')+'"'+(r.key!=null?' data-key="'+esc(r.key)+'"':'')+(opt.clickable?' aria-pressed="'+(r.active?'true':'false')+'"':'')+' title="'+esc(r.tip||r.label)+'">'+
      '<div class="lbar-top"><span class="lbar-l">'+esc(r.label)+'</span><b>'+(r.disp!=null?r.disp:fmt(r.value))+(r.small?'<span class="num-small">'+r.small+'</span>':'')+'</b></div>'+
      '<div class="bar-track"><span class="bar-fill" style="width:'+Math.max(2,r.pctw!=null?r.pctw:r.value/max*100)+'%;background:'+(r.color||CAT[0])+'"></span></div>'+
    '</'+tag+'>';}).join('')+'</div>';
}

/* ============================================================
   DOWNLOAD (CSV compatível com Excel pt-BR: ; e vírgula decimal)
   ============================================================ */
function toCSV(rows){
  if(!rows||!rows.length)return 'sem registros para o filtro selecionado';
  rows=rows.map(r=>(r&&r.municipio&&DATA.municipioCodigo&&DATA.municipioCodigo[r.municipio])?Object.assign({codigo_ibge:DATA.municipioCodigo[r.municipio]},r):r);
  const keys=[];rows.forEach(r=>Object.keys(r).forEach(k=>{if(!keys.includes(k))keys.push(k);}));
  const cell=v=>{if(v==null)return '';if(typeof v==='number')return String(v).replace('.',',');
    const s=String(v);return /[";\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
  return [keys.map(cell).join(';')].concat(rows.map(r=>keys.map(k=>cell(r[k])).join(';'))).join('\r\n');
}
function slug(s){return norm(s).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');}
function recorteSlug(){return F.mun?slug(F.mun):(F.terr?slug(F.terr):'bahia');}
function recorteNome(){return F.mun?F.mun+' ('+(terrOf(F.mun)||'')+')':(F.terr?'Território '+F.terr:'toda a Bahia');}
const CRC32_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}return t;})();
function crc32(bytes){let c=0xFFFFFFFF;for(let i=0;i<bytes.length;i++)c=CRC32_TABLE[(c^bytes[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function zipStore(files,when){
  const enc=new TextEncoder(),locals=[],centrals=[];let offset=0;
  const dt=when||new Date();
  const dosTime=((dt.getHours()&31)<<11)|((dt.getMinutes()&63)<<5)|((dt.getSeconds()>>1)&31);
  const dosDate=(((Math.max(1980,dt.getFullYear())-1980)&127)<<9)|(((dt.getMonth()+1)&15)<<5)|(dt.getDate()&31);
  for(const f of files){
    const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
    const lh=new Uint8Array(30),lv=new DataView(lh.buffer);
    lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint16(8,0,true);
    lv.setUint16(10,dosTime,true);lv.setUint16(12,dosDate,true);lv.setUint32(14,crc,true);
    lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);lv.setUint16(28,0,true);
    locals.push(lh,name,data);
    const ch=new Uint8Array(46),cv=new DataView(ch.buffer);
    cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);
    cv.setUint16(12,dosTime,true);cv.setUint16(14,dosDate,true);cv.setUint32(16,crc,true);
    cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint16(30,0,true);
    cv.setUint16(32,0,true);cv.setUint16(34,0,true);cv.setUint16(36,0,true);cv.setUint32(38,0,true);cv.setUint32(42,offset,true);
    centrals.push(ch,name);offset+=lh.length+name.length+data.length;
  }
  const centralOffset=offset;let centralSize=0;centrals.forEach(p=>centralSize+=p.length);
  const eocd=new Uint8Array(22),ev=new DataView(eocd.buffer);
  ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);
  ev.setUint32(12,centralSize,true);ev.setUint32(16,centralOffset,true);
  return new Blob([...locals,...centrals,eocd],{type:'application/zip'});
}
function triggerBlobDownload(blob,name){
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},900);
}
function localDateISO(d){d=d||new Date();const p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());}
function downloadSource(tab){
  if(tab==='pam')return pamSrcTxt();
  if(tab==='sipaf')return SRC.censo+' | '+SRC.sipaf;
  if(tab==='apls')return SRC.apl;
  if(tab==='emp')return SRC.cnpj;
  if(tab==='panorama')return SRC.comp;
  return 'Fontes declaradas em docs/DADOS_E_ORIGENS.md e data/manifest.json';
}
function downloadNotes(tab){
  const common=['Dataset '+((window.ECData.manifest&&window.ECData.manifest.datasetVersion)||'n/d')+' — consulte data/CHANGELOG.md e docs/DADOS_E_ORIGENS.md.'];
  if(tab==='pam')return common.concat(['PAM 2025: resultados preliminares. Valores monetários estão em milhares de reais quando a coluna indicar _mil_reais.']);
  if(tab==='sipaf')return common.concat(['A classificação processado / in natura / não alimentício é uma regra do painel, não um campo oficial do SIPAF.']);
  if(tab==='apls')return common.concat(['APLs incluem status consolidado, histórico e proposta. Localidades não reconhecidas como municípios oficiais ficam em localidades_nao_reconhecidas e fora do mapa.']);
  if(tab==='emp')return common.concat(['CNPJ: dados abertos de outubro/2026; estabelecimentos ativos pela atividade principal, incluindo MEIs.']);
  if(tab==='panorama')return common.concat(['IOI, IDA e componentes são índices relativos aos 27 territórios; ver notas metodológicas do painel.']);
  return common.concat(['Bases completas do snapshot; o Censo 2017 não possui registro para Madre de Deus (416 de 417 municípios).']);
}
async function downloadBundle(tab,d){
  if(!d.rows.length)return;
  const manifest=window.ECData.manifest||{};
  const now=new Date(),date=localDateISO(now);
  const recorte=tab==='sobre'?'completa':recorteSlug();
  const base=slug(d.file)+'_'+recorte+'_'+date;
  const csvName=base+'.csv';
  const csvText=toCSV(d.rows),csvBytes=new TextEncoder().encode('\ufeff'+csvText);
  const cols=(d.rows.length?csvText.split('\r\n')[0].split(';'):[]);
  const csvMeta={nome:csvName,linhas:d.rows.length,colunas:cols};
  if(globalThis.crypto&&globalThis.crypto.subtle){
    const digest=await globalThis.crypto.subtle.digest('SHA-256',csvBytes);
    csvMeta.sha256=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
  }
  const metadata={
    aplicacao:'Painel de Inteligência Territorial — Projeto Expansão SENAI CIMATEC Sertão',
    datasetVersion:manifest.datasetVersion||'n/d',
    snapshotDate:manifest.generatedAt||'n/d',
    exportadoEm:now.toISOString(),
    aba:tab,
    conjunto:d.label,
    recorte:tab==='sobre'?'base completa (todas as bases do painel)':recorteNome(),
    filtrosAtivos:tab==='sobre'?[]:activeFilterItems().map(i=>i.label+': '+i.value),
    fonte:downloadSource(tab),
    observacoes:downloadNotes(tab),
    arquivos:{csv:csvMeta,metadados:{nome:'METADADOS.json'}},
    integridade:{algoritmo:'SHA-256',manifesto:'data/manifest.json',snapshotBrutoSha256:(manifest.source&&manifest.source.rawSha256)||null,curationRules:(manifest.curation&&manifest.curation.rules)||[]}
  };
  const zip=zipStore([{name:csvName,data:csvBytes},{name:'METADADOS.json',data:JSON.stringify(metadata,null,2)}],now);
  triggerBlobDownload(zip,base+'.zip');
}
function createDownloadBox(tab,extraClass){
  const box=document.createElement('div');box.className='dlbox '+extraClass;
  box.innerHTML='<button type="button" class="dlbtn" aria-haspopup="true" aria-expanded="false">⤓ Baixar dados</button><div class="dlmenu" role="menu"></div>';
  const btn=$('.dlbtn',box),menu=$('.dlmenu',box);
  let busy=false;
  function close(){box.classList.remove('open');btn.setAttribute('aria-expanded','false');}
  btn.onclick=async ev=>{
    ev.stopPropagation();
    if(box.classList.contains('open')){close();return;}
    if(busy)return;
    if(tab==='sobre'){
      try{
        const m=await window.ECData.getManifest();
        const pending=Object.keys(m.layers).filter(id=>!window.ECData.isLayerLoaded(id));
        if(pending.length){
          busy=true;box.classList.add('is-loading','open');btn.setAttribute('aria-busy','true');btn.setAttribute('aria-expanded','true');
          menu.innerHTML='<div class="dl-state">Carregando as bases completas do painel…</div>';
          await window.ECData.ensureAll();
          busy=false;box.classList.remove('is-loading');btn.removeAttribute('aria-busy');
        }
      }catch(err){
        busy=false;box.classList.remove('is-loading');btn.removeAttribute('aria-busy');box.classList.add('open');btn.setAttribute('aria-expanded','true');
        menu.innerHTML='<div class="dl-state">'+esc(friendlyLoadError(err))+'</div>';return;
      }
    }
    const sets=DOWNLOADS[tab]?DOWNLOADS[tab]():[];
    menu.innerHTML='<div class="dlh">'+(tab==='sobre'?'Bases completas do painel':'Recorte: '+esc(recorteNome()))+' · CSV + METADADOS.json (.zip)'+(window.ECData.manifest?' · '+esc(window.ECData.manifest.datasetVersion):'')+'</div>'+sets.map((d,i)=>'<button type="button" role="menuitem" data-i="'+i+'"'+(d.rows.length?'':' disabled')+'>'+esc(d.label)+'<small>'+fmt(d.rows.length)+' linha(s)</small></button>').join('');
    $$('button[data-i]',menu).forEach(b=>b.onclick=()=>{
      const d=sets[+b.dataset.i];if(!d.rows.length)return;
      downloadBundle(tab,d);close();
    });
    $$('.dlbox.open').forEach(x=>{x.classList.remove('open');const bb=$('.dlbtn',x);if(bb)bb.setAttribute('aria-expanded','false');});
    box.classList.add('open');btn.setAttribute('aria-expanded','true');
  };
  return box;
}
const FEEDBACK_EMAIL='cimatec-ecoindustrial@fieb.org.br';
function currentTabTitle(){
  const s=$('#'+current),h=s&&$('h2.title, .ov-hero h2',s);
  return h?h.textContent.trim():(TAB_LABEL[current]||current);
}
function currentFiltersText(){const items=activeFilterItems();return items.length?items.map(i=>i.label+': '+i.value).join(' · '):'Nenhum filtro ativo';}
function reportContextEntries(includeWhen=true){
  const m=window.ECData&&window.ECData.manifest;
  const out=[['Aba',currentTabTitle()],['Recorte',recorteNome()],['Filtros ativos',currentFiltersText()],['Versão dos dados',(m&&m.datasetVersion)||'—']];
  if(includeWhen)out.push(['Gerado em',new Date().toLocaleString('pt-BR')]);
  return out;
}
function fillPrintHeader(){
  const h=$('#printHeader');if(!h)return;
  h.innerHTML='<div class="ph-brand"><img src="assets/img/logo-expansao.webp" alt="Projeto Expansão CIMATEC Sertão"><div><span>Projeto Expansão SENAI CIMATEC Sertão</span><h1>Relatório executivo do recorte</h1></div></div>'+
    '<dl class="ph-meta">'+reportContextEntries(true).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'+
    '<p class="ph-note">Documento gerado a partir do painel. Tabelas extensas e controles interativos não fazem parte do PDF executivo; use “Baixar dados” na aba para o CSV completo com metadados. Respeite as notas de origem, as ressalvas de cada base e os limites de uso do painel.</p>';
}
function fallbackCopyText(text){
  const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.left='-9999px';document.body.appendChild(ta);ta.select();
  let ok=false;try{ok=document.execCommand('copy');}catch(e){ok=false;}ta.remove();return ok;
}
function openReport(){
  const dialog=$('#reportDialog'),body=$('#reportBody');if(!dialog||!body)return;
  const summary=$('#'+current+' .exec-summary');
  const preview=summary?summary.innerHTML:'<div class="exec-copy"><span class="exec-kicker">Aba ativa</span><h3>'+esc(currentTabTitle())+'</h3><p>O relatório usa o conteúdo desta aba no recorte atual. Ajuste filtros e controles na própria aba antes de imprimir.</p></div>';
  body.innerHTML='<p class="report-lead">Prévia do <b>PDF executivo</b> da aba ativa e do recorte atual. A impressão usa os estilos do painel e exclui menus, filtros, botões, tabelas extensas e formulários.</p>'+
    '<dl class="report-meta">'+reportContextEntries(true).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')+'</dl>'+
    '<div class="report-actions"><button type="button" class="state-btn primary" id="reportPrint">Imprimir / Salvar em PDF</button><button type="button" class="state-btn" id="reportCopyLink">Copiar link do recorte</button></div>'+
    '<p id="reportStatus" class="fb-status" role="status" aria-live="polite"></p>'+
    '<div class="report-preview" aria-label="Prévia da leitura executiva">'+preview+'</div>'+
    '<p class="report-note">Na janela de impressão, escolha <b>Salvar como PDF</b>. O documento inclui o cabeçalho com a versão dos dados, a aba, o recorte, os filtros ativos e a leitura executiva. Para os dados detalhados, baixe o CSV/ZIP do recorte.</p>';
  const p=$('#reportPrint',body);if(p)p.onclick=()=>{fillPrintHeader();window.print();};
  const c=$('#reportCopyLink',body);if(c)c.onclick=async()=>{
    const st=$('#reportStatus',body),url=location.href;
    try{await navigator.clipboard.writeText(url);if(st)st.textContent='Link do recorte copiado. Ele reproduz aba, filtros e tema.';}
    catch(e){const ok=fallbackCopyText(url);if(st)st.textContent=ok?'Link do recorte copiado. Ele reproduz aba, filtros e tema.':'Não foi possível copiar automaticamente. Copie o endereço da barra do navegador.';}
  };
  fillPrintHeader();
  dialog.showModal();
}
function feedbackContextEntries(){return reportContextEntries(false);}
function feedbackBody(useful,msg){
  const lines=['Retorno sobre o painel Expansão Sertão',''];
  feedbackContextEntries().forEach(([k,v])=>lines.push(k+': '+v));
  lines.push('', 'Esta aba foi útil para você? '+useful);
  if(msg)lines.push('', 'Comentário ou sugestão:', msg);
  lines.push('', '—', 'Mensagem preparada no painel; o envio só acontece pelo meu programa de e-mail ou quando eu colar o texto no canal escolhido.');
  return lines.join('\r\n');
}
function openFeedback(){
  const dialog=$('#feedbackDialog'),ctx=$('#feedbackContext');if(!dialog)return;
  if(ctx)ctx.innerHTML=feedbackContextEntries().map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('');
  const email=$('#feedbackEmail'),st=$('#feedbackStatus');
  if(email){email.hidden=true;email.href='#';}
  if(st)st.textContent='';
  dialog.showModal();
}
function prepareFeedback(){
  const form=$('#feedbackForm'),status=$('#feedbackStatus'),email=$('#feedbackEmail');if(!form)return false;
  const fd=new FormData(form),useful=String(fd.get('fbUseful')||''),msg=String(fd.get('msg')||'').trim().slice(0,800);
  if(!useful){
    if(status)status.textContent='Escolha Sim, Em parte ou Não antes de preparar o retorno.';
    const r=$('input[name="fbUseful"]',form);if(r)r.focus();
    return false;
  }
  const body=feedbackBody(useful,msg),subject='Retorno sobre o painel Expansão Sertão — '+(TAB_LABEL[current]||current)+' — '+recorteNome();
  const href='mailto:'+FEEDBACK_EMAIL+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  if(email){email.href=href;email.hidden=false;email.setAttribute('aria-label','Abrir no meu e-mail a mensagem de retorno preparada');}
  if(status)status.textContent='Retorno preparado. Abra no seu programa de e-mail ou copie o texto — nada foi enviado automaticamente.';
  return {body,subject};
}
function bindReportDialogs(){
  const rd=$('#reportDialog'),rc=$('#reportClose');
  if(rd){if(rc)rc.onclick=()=>rd.close();rd.addEventListener('click',ev=>{if(ev.target===rd)rd.close();});}
  const fd=$('#feedbackDialog'),fc=$('#feedbackClose'),cancel=$('#feedbackCancel'),form=$('#feedbackForm');
  if(fd){if(fc)fc.onclick=()=>fd.close();if(cancel)cancel.onclick=()=>fd.close();fd.addEventListener('click',ev=>{if(ev.target===fd)fd.close();});}
  if(form)form.addEventListener('submit',ev=>{ev.preventDefault();prepareFeedback();});
  const copy=$('#feedbackCopy');
  if(copy)copy.onclick=async()=>{
    const prepared=prepareFeedback();if(!prepared)return;
    const st=$('#feedbackStatus');
    try{await navigator.clipboard.writeText(prepared.body);if(st)st.textContent='Texto do retorno copiado. Abra seu e-mail e cole a mensagem.';}
    catch(e){const ok=fallbackCopyText(prepared.body);if(st)st.textContent=ok?'Texto do retorno copiado. Abra seu e-mail e cole a mensagem.':'Não foi possível copiar automaticamente. Selecione e copie o texto manualmente.';}
  };
  window.addEventListener('beforeprint',fillPrintHeader);
}
function mountDownload(tab){
  const s=$('#'+tab);if(!s||!DOWNLOADS[tab])return;
  const actions=document.createElement('div');actions.className='tabactions';
  const report=document.createElement('button');report.type='button';report.className='reportbtn';report.textContent='Relatório do recorte';report.onclick=openReport;
  actions.appendChild(report);actions.appendChild(createDownloadBox(tab,'dltop'));
  s.insertBefore(actions,s.firstChild);
  const foot=document.createElement('div');foot.className='dlwrap';foot.appendChild(createDownloadBox(tab,'dlfoot'));s.appendChild(foot);
  const fb=document.createElement('div');fb.className='feedback-bar';
  fb.innerHTML='<div><b>Esta aba ajudou no seu trabalho?</b><span>Encontrou um erro ou tem uma sugestão? O retorno é preparado por você — nada é enviado automaticamente.</span></div><button type="button" class="feedback-btn">Enviar retorno desta aba</button>';
  const fbBtn=$('.feedback-btn',fb);if(fbBtn)fbBtn.onclick=openFeedback;
  s.appendChild(fb);
}
document.addEventListener('click',ev=>{if(!ev.target.closest('.dlbox'))$$('.dlbox.open').forEach(x=>{x.classList.remove('open');const b=$('.dlbtn',x);if(b)b.setAttribute('aria-expanded','false');});});

function matchNK(nk){
  if(F.mun)return nk===norm(F.mun);
  if(F.terr)return munTerr[nk]===F.terr;
  return true;
}
/* point-marker map (for organics / APL poles) */
/* ============================================================
   DATA HELPERS (filtered aggregates)
   ============================================================ */
function aplsFiltered(){
  return DATA.apls.filter(a=>{
    if(F.mun) return norm(a.cidade)===norm(F.mun)||(a.municipiosLista||[]).some(m=>norm(m)===norm(F.mun));
    if(F.terr) return terrOf(a.cidade)===F.terr||(a.municipiosLista||[]).some(m=>terrOf(m)===F.terr);
    return true;
  });
}
function organicosFiltered(){
  return DATA.organicos.filter(o=>{
    if(F.mun)return o.cidades.some(c=>norm(c)===norm(F.mun));
    if(F.terr)return o.territorios.includes(F.terr);
    return true;
  });
}
function terrAggFiltered(){
  return DATA.territorioAgg.filter(t=>terrMatchesFilter(t.territorio));
}
function macroCat(setor){const s=norm(setor);if(s.includes('agroind')||(s.includes('agroalimentar')&&!s.includes('nao agroalimentar')))return 'Agroindústria';if(s.includes('animal'))return 'Produção animal';if(s.includes('vegetal'))return 'Produção vegetal';if(s.includes('pesca')||s.includes('aqui'))return 'Pesca e aquicultura';return 'Outros setores';}

/* município -> APLs que o incluem (cidade-polo ou município integrante),
   respeitando o filtro de Setor Produtivo ativo na aba */
const SETOR_ORDER=['Agroindústria','Produção vegetal','Produção animal','Pesca e aquicultura','Outros setores'];
function municipioAplBreakdown(munNk){
  return APL_BASE.filter(a=>norm(a.cidade)===munNk||(a.municipiosLista||[]).some(m=>norm(m)===munNk));
}
function aplMapHoverHtml(munName,munNk){
  const matches=municipioAplBreakdown(munNk);
  let html='<div class="tt-mun">'+esc(munName)+'</div>';
  if(!matches.length){
    html+='<div class="tip-empty">'+((aplActivity||F.item||aplStatus!=='todos')?'Nenhum APL do filtro atual neste município.':'Nenhum APL cadastrado neste município.')+'</div>';
    return html;
  }
  const bySetor={};
  matches.forEach(a=>{const m=macroCat(a.setor);(bySetor[m]=bySetor[m]||[]).push(a);});
  SETOR_ORDER.filter(s=>bySetor[s]).forEach(setor=>{
    html+='<div class="tip-setor"><b>'+esc(setor)+'</b>';
    bySetor[setor].forEach(a=>{
      const raw=(a.produtos||'').trim();
      const desc=raw.length>150?raw.slice(0,150).trim()+'…':raw;
      html+='<span class="tip-apl"><b>'+esc(a.nome)+'</b>'+
        (desc?'<span class="tip-desc">'+esc(desc)+'</span>':'')+'</span>';
    });
    html+='</div>';
  });
  html+='<div class="tt-ex" style="margin-top:6px">'+(aplSel===munNk?'Clique para voltar ao mapa geral':'Clique para detalhar o(s) APL(s)')+'</div>';
  return html;
}

/* ============================================================
   TAB: VISÃO GERAL (v18 — página estática, sem carrossel automático)
   ============================================================ */
function renderSobre(){
  const s=$('#sobre');
  const S=SUMMARY;
  const M=window.ECData.manifest||{};
  if(!S){s.innerHTML=statePanel('error','Não foi possível carregar o resumo dos dados.','Tente recarregar a página.');return;}
  const cards=[
    {tab:'pam',tag:'PAM 2025 · preliminar',title:'Produção Agrícola',desc:'Valor, área e especialização por cultivo e município, com mapas de calor, ranking de culturas e Quociente Locacional.',foot:money(S.pam.valueTotalMil)+' em lavouras temporárias e permanentes'},
    {tab:'sipaf',tag:'Censo 2017 + SIPAF 2026',title:'Agricultura familiar e médio produtor',desc:'Estabelecimentos rurais, produção, certificação, mecanização, energia elétrica e irrigação por município.',foot:fmt(S.sipaf.enterprises)+' empreendimentos com selo SIPAF'},
    {tab:'apls',tag:'Arranjos Produtivos Locais',title:'APLs agroindustriais',desc:'Onde as cadeias já estão organizadas, quais produtos e atividades ofertam e quem são os interlocutores de cada arranjo.',foot:fmt(S.apls.total)+' APLs · '+fmt(S.apls.consolidated)+' consolidados no cadastro 2022'},
    {tab:'emp',tag:'CNPJ · outubro/2026',title:'Agroindústrias',desc:'Estabelecimentos ativos por município, atividade econômica, porte e natureza jurídica, pelo conceito restrito de agroindústria.',foot:fmt(S.emp.establishments)+' estabelecimentos em '+fmt(S.emp.municipalities)+' municípios'}
  ];
  s.innerHTML=
    '<div class="ov-hero" role="group" aria-labelledby="ovHeroTitle">'+
      '<span class="ov-eyebrow">Projeto Expansão SENAI CIMATEC Sertão</span>'+
      '<h2 id="ovHeroTitle">Inteligência territorial para a agroindústria baiana</h2>'+
      '<p>Um só painel para entender onde a produção agrícola tem escala, como a agricultura familiar se organiza e quais cadeias já contam com arranjos produtivos e agroindústrias na Bahia.</p>'+
      '<div class="ov-actions">'+
        '<button type="button" class="ov-btn primary" data-goto-tab="panorama">Explorar o panorama <span aria-hidden="true">→</span></button>'+
        '<button type="button" class="ov-btn" data-goto-tab="pam">Ver produção agrícola</button>'+
      '</div>'+
      '<div class="ov-meta"><span>Diagnóstico territorial</span><span>5 frentes de dados</span><span>Fontes públicas</span><span>CSV por recorte</span></div>'+
    '</div>'+
    '<div class="kpis" style="margin-top:16px">'+
      kpi({val:fmt(S.territories),lab:'Territórios de Identidade analisados',how:'Os 27 Territórios de Identidade da Bahia (SEI / SDR-BA) são a unidade de agregação dos indicadores do Panorama.',ex:'Use o filtro de território para restringir todas as abas a um único recorte.'})+
      kpi({val:fmt(S.municipalities),lab:'municípios baianos no recorte estadual',how:'Os 417 municípios oficiais da Bahia são a granularidade das bases municipais e dos mapas.',ex:'Clique em um município no mapa para herdá-lo como filtro nas demais abas.'})+
      kpi({val:money(S.pam.valueTotalMil),lab:'valor da produção agrícola · PAM 2025',how:'Soma do valor da produção de lavouras temporárias e permanentes em 2025, em milhares de reais correntes, segundo a PAM/IBGE (resultados preliminares).',ex:'Ao abrir Produção Agrícola, use o seletor de tipo de lavoura para comparar temporárias e permanentes.'})+
      kpi({val:fmt(S.emp.establishments),lab:'estabelecimentos agroindustriais ativos · CNPJ out/2026',how:'Estabelecimentos ativos na Bahia cuja atividade principal está na delimitação restrita de agroindústria (Favro e Alves, 2020) e nas divisões 01 a 03 da CNAE.',ex:'Inclui microempreendedores individuais, empresários individuais e filiais.'})+
    '</div>'+
    '<div class="ov-section" aria-labelledby="ovExploreTitle">'+
      '<div class="ov-head"><div><h3 id="ovExploreTitle">Explore o painel</h3><p>Cinco caminhos para ir do diagnóstico à ação.</p></div></div>'+
      '<div class="ov-grid">'+
        '<button type="button" class="ov-card featured" data-goto-tab="panorama">'+
          '<span class="ov-tag">Diagnóstico integrado</span>'+
          '<span class="ov-title">Panorama &amp; Oportunidades</span>'+
          '<span class="ov-desc">Ranking dos territórios por oportunidade de investimento, com leitura integrada de produção agrícola, verticalização, densidade institucional, agroindústrias ativas, APLs e orgânicos.</span>'+
          '<span class="ov-foot"><span>27 territórios · IOI, IDA e Oportunidade de Verticalização</span><span class="ov-arrow" aria-hidden="true">→</span></span>'+
        '</button>'+
        cards.map(c=>
          '<button type="button" class="ov-card" data-goto-tab="'+c.tab+'">'+
            '<span class="ov-tag">'+esc(c.tag)+'</span>'+
            '<span class="ov-title">'+esc(c.title)+'</span>'+
            '<span class="ov-desc">'+esc(c.desc)+'</span>'+
            '<span class="ov-foot"><span>'+esc(c.foot)+'</span><span class="ov-arrow" aria-hidden="true">→</span></span>'+
          '</button>').join('')+
      '</div>'+
    '</div>'+
    '<div class="ov-section" aria-labelledby="ovUseTitle">'+
      '<div class="ov-head"><div><h3 id="ovUseTitle">Como usar o painel</h3><p>Os filtros e indicadores se recalculam a cada escolha.</p></div></div>'+
      '<div class="ov-guide">'+
        '<div class="ov-step"><span class="ov-num" aria-hidden="true">1</span><div><b>Escolha o recorte</b><span>No topo de cada aba, selecione território, município, cultura ou item/produto. O filtro vale para mapas, gráficos e tabelas daquela aba.</span></div></div>'+
        '<div class="ov-step"><span class="ov-num" aria-hidden="true">2</span><div><b>Leia e compare</b><span>Clique em mapas, barras ou linhas para selecionar um município. Use o ícone <b>i</b> de cada indicador para ver como interpretar e um exemplo de leitura.</span></div></div>'+
        '<div class="ov-step"><span class="ov-num" aria-hidden="true">3</span><div><b>Exporte o recorte</b><span>No fim de cada aba, <b>Baixar dados</b> gera arquivos CSV com os registros filtrados. Nesta página, baixe as bases completas do painel.</span></div></div>'+
      '</div>'+
      '<div class="ov-sources">'+
        '<h4>De onde vêm os dados</h4>'+
        '<p>O painel combina bases públicas de diferentes períodos. Cada gráfico, mapa e tabela informa a fonte e o período no rodapé; as fórmulas dos indicadores estão nas notas metodológicas do Panorama.</p>'+
        '<div class="ov-chips">'+
          '<span class="ov-chip"><i></i>IBGE · PAM 2025</span>'+
          '<span class="ov-chip"><i></i>IBGE · Censo Agropecuário 2017</span>'+
          '<span class="ov-chip"><i></i>SDR-BA · SIPAF 2026</span>'+
          '<span class="ov-chip"><i></i>MAPA · Orgânicos (CNPO 2025)</span>'+
          '<span class="ov-chip"><i></i>Receita Federal · CNPJ out/2026</span>'+
          '<span class="ov-chip"><i></i>Observatório APL 2022 · RedeSist/BNDES</span>'+
          '<span class="ov-chip"><i></i>SEI / SDR-BA · Territórios de Identidade</span>'+
        '</div>'+
        '<p class="ov-note"><b>Leia com atenção:</b> os períodos variam por base — o Censo Agropecuário é de 2017 e o CNPJ é de outubro de 2026. Os índices de oportunidade (IOI, IDA) são ferramentas de priorização relativa, não previsões de investimento.</p>'+
        '<div class="dataset-badge"><b>Dados '+esc(M.datasetVersion||'versionados')+'</b><span>Snapshot '+esc(M.generatedAt||'—')+'</span><span>'+(window.ECData.integrityAvailable()?'SHA-256 conferido no carregamento':'SHA-256 disponível no manifesto')+'</span><a href="data/manifest.json" target="_blank" rel="noopener">Abrir manifesto e checksums ↗</a></div>'+
      '</div>'+
    '</div>';
  bindInfo(s);
  $$('[data-goto-tab]',s).forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.gotoTab,b.dataset.gotoTab==='sipaf'?'af':undefined)));
}

/* ============================================================
   TAB: PANORAMA & OPORTUNIDADES (composite indicators)
   ============================================================ */
const IOI_W={escala:.30,densidade:.25,lacuna:.30,diferenciacao:.15};
const IOI_DIM={escala:'Escala produtiva',densidade:'Densidade institucional',lacuna:'Oportunidade de verticalização',diferenciacao:'Diferenciação orgânica'};
const IOI_WHY_LO={escala:'pouco valor agrícola frente aos demais territórios',densidade:'poucas organizações para ancorar projetos',lacuna:'pouca escala ou parte dos arranjos já é de agroindústria',diferenciacao:'nenhuma associação ou cooperativa de orgânicos'};
const ord27=(t,key)=>[...DATA.territorioAgg].sort((a,b)=>b[key]-a[key]).indexOf(t)+1;
function ioiPts(t){const o={};Object.keys(IOI_W).forEach(k=>o[k]=t.ioiParts[k]*IOI_W[k]);return o;}
function scopeTerr(){const n=F.mun?terrOf(F.mun):F.terr;return n?DATA.territorioAgg.find(t=>t.territorio===n):null;}
function nOrgs(t){return t.nApls+t.nSipafEmp+t.nOrg;}
function fmt2(v){return v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});}
function dimFact(t,k){
  if(k==='escala')return money(t.pamValor)+' de valor agrícola, '+ordinal(ord27(t,'pamValor'))+' de 27';
  if(k==='densidade')return nOrgs(t)+' organizações produtivas em '+t.nMunicipios+' municípios';
  if(k==='lacuna')return t.nApls?(t.nAplAgro?t.nAplAgro+' de '+t.nApls+' APLs são de agroindústria':'nenhum dos '+t.nApls+' APLs é de agroindústria'):'nenhum APL com polo no território';
  return t.nOrg?pl(t.nOrg,'associação ou cooperativa de orgânicos','associações ou cooperativas de orgânicos'):'nenhuma associação ou cooperativa de orgânicos';
}
function interpBox(lines){return '<div class="interp"><span class="ik">Leitura do resultado</span>'+lines.filter(Boolean).map(l=>'<p>'+l+'</p>').join('')+'</div>';}
function munLine(){return F.mun?'<span class="muted">Índice calculado por território: '+esc(F.mun)+' herda o valor de '+esc(terrOf(F.mun)||'')+'.</span>':'';}
function interpIOI(){
  const all=[...DATA.territorioAgg].sort((a,b)=>b.ioi-a.ioi),t=scopeTerr();
  if(t){
    const pos=all.indexOf(t)+1,pts=ioiPts(t),ks=Object.keys(IOI_W);
    let strong=ks.filter(k=>t.ioiParts[k]>=60).sort((a,b)=>t.ioiParts[b]-t.ioiParts[a]);
    if(!strong.length)strong=[ks.slice().sort((a,b)=>t.ioiParts[b]-t.ioiParts[a])[0]];
    const asc=ks.filter(k=>!strong.includes(k)).sort((a,b)=>t.ioiParts[a]-t.ioiParts[b]);
    let weak=asc.filter(k=>t.ioiParts[k]<40).slice(0,2);if(!weak.length)weak=asc.slice(0,1);
    const topC=ks.slice().sort((a,b)=>pts[b]-pts[a]).slice(0,2);
    const share=Math.round((pts[topC[0]]+pts[topC[1]])/t.ioi*100);
    const sig=pos<=9?'prioridade alta para investir em agroindústria':(pos<=18?'prioridade intermediária':'prioridade baixa: faltam escala ou base organizada');
    const dl=k=>'<b>'+IOI_DIM[k]+'</b> '+t.ioiParts[k]+'/100 ('+dimFact(t,k)+')';
    return interpBox([
      '<b>O que significa:</b> '+fmt1(t.ioi)+' pontos colocam '+esc(t.territorio)+' em '+pos+'º de 27, '+sig+'.',
      '<b>'+(strong.length>1?'Melhores resultados':'Melhor resultado')+':</b> '+strong.map(dl).join('; ')+'.',
      '<b>'+(weak.length>1?'Piores resultados':'Pior resultado')+':</b> '+weak.map(dl).join('; ')+'.',
      '<b>Por que:</b> '+share+'% da nota vem de '+IOI_DIM[topC[0]].toLowerCase()+' e '+IOI_DIM[topC[1]].toLowerCase()+'; o que impede nota maior é '+(t.ioiParts[weak[0]]<40?IOI_WHY_LO[weak[0]]:IOI_DIM[weak[0]].toLowerCase()+' apenas média ('+t.ioiParts[weak[0]]+'/100)')+'.',
      munLine()]);
  }
  const top=all[0],bot=all[all.length-1];
  const tk=Object.keys(IOI_W).filter(k=>top.ioiParts[k]>=60);
  const bk=Object.keys(IOI_W).filter(k=>bot.ioiParts[k]<40);
  return interpBox([
    '<b>O que significa:</b> ranking relativo de 0 a 100 entre os 27 territórios, não valor monetário. Os nove primeiros (a partir de '+fmt1(all[8].ioi)+' pontos) formam a faixa de prioridade alta.',
    '<b>Topo:</b> '+esc(top.territorio)+' ('+fmt1(top.ioi)+'), puxado por '+tk.map(k=>IOI_DIM[k].toLowerCase()).join(' e ')+': produz em grande escala e não processa em arranjo local.',
    '<b>Base:</b> '+esc(bot.territorio)+' ('+fmt1(bot.ioi)+'): '+bk.map(k=>IOI_WHY_LO[k]).join('; ')+'.']);
}
function interpLacuna(){
  const allT=DATA.territorioAgg,t=scopeTerr();
  if(t){
    const l=t.ioiParts.lacuna,e=t.ioiParts.escala;
    const sig=l>=60?'alta: produção relevante sai sem beneficiamento local, oportunidade direta de agroindústria':
      (l>=30?'moderada: há espaço para beneficiamento, com escala média':
      (e<30?'baixa porque o território produz pouco, não porque já processa':'baixa porque parte dos APLs já é de agroindústria'));
    return interpBox([
      '<b>O que significa:</b> '+l+'/100, oportunidade de verticalização '+sig+'.',
      '<b>Por que:</b> escala de '+e+'/100 ('+money(t.pamValor)+') e '+dimFact(t,'lacuna')+(t.nAplAgro?', o que tira '+(e-l)+' pontos':'')+'.',
      munLine()]);
  }
  const nZero=allT.filter(x=>!x.nAplAgro).length;
  const top=[...allT].sort((a,b)=>b.ioiParts.lacuna-a.ioiParts.lacuna).slice(0,3).map(x=>esc(x.territorio));
  return interpBox([
    '<b>O que significa:</b> quanto da produção agrícola de cada território não é processada em arranjos locais.',
    '<b>Maiores oportunidades:</b> '+top.join(', ')+': escala alta e nenhum APL de agroindústria.',
    '<b>No estado:</b> '+nZero+' dos 27 territórios não têm APL de agroindústria com polo local.']);
}
function interpIDA(){
  const allT=[...DATA.territorioAgg].sort((a,b)=>b.ida-a.ida),t=scopeTerr();
  if(t){
    const n=nOrgs(t),pos=allT.indexOf(t)+1;
    const comp=[['empreendimentos com selo da agricultura familiar',t.nSipafEmp],['APLs',t.nApls],['organizações de orgânicos',t.nOrg]].sort((a,b)=>b[1]-a[1]);
    const sig=t.ida>=1?'base institucional para receber projetos':(t.ida>=.5?'base intermediária, concentrada em parte dos municípios':'produção atomizada, que exige organizar os produtores antes de investir');
    return interpBox([
      '<b>O que significa:</b> '+fmt2(t.ida)+' organização por município ('+pos+'º de 27): '+sig+'.',
      '<b>Por que:</b> '+n+' organizações para '+t.nMunicipios+' municípios'+(n?', puxadas por '+comp[0][0]+' ('+Math.round(comp[0][1]/n*100)+'%)':'')+'.',
      munLine()]);
  }
  const lowN=allT.filter(x=>x.ida<.5).length;
  return interpBox([
    '<b>O que significa:</b> organizações produtivas por município. Acima de 1 há base para receber projetos; abaixo de 0,5 a produção é atomizada.',
    '<b>Extremos:</b> '+esc(allT[0].territorio)+' ('+fmt2(allT[0].ida)+') e '+esc(allT[allT.length-1].territorio)+' ('+fmt2(allT[allT.length-1].ida)+').',
    '<b>No estado:</b> '+lowN+' dos 27 territórios ficam abaixo de 0,5.']);
}
const GLOSS=[
  ['APL','Arranjo Produtivo Local'],['CNAE','Classificação Nacional de Atividades Econômicas'],['CNPO','Cadastro Nacional de Produtores Orgânicos'],
  ['IBGE','Instituto Brasileiro de Geografia e Estatística'],['IDA','Índice de Densidade Institucional'],['IOI','Índice de Oportunidade de Investimento'],
  ['MAPA','Ministério da Agricultura e Pecuária'],['PAM','Pesquisa Agrícola Municipal'],['QL','Quociente Locacional'],
  ['SDR-BA','Secretaria de Desenvolvimento Rural da Bahia'],['SEI','Superintendência de Estudos Econômicos e Sociais da Bahia'],
  ['SIPAF','Selo de Identificação da Participação da Agricultura Familiar'],['VP','Valor da produção']
];
const GLOSS_EXTRA=[
  ['CNPJ','Cadastro Nacional da Pessoa Jurídica'],
  ['MEI','Microempreendedor Individual'],
  ['PRONAMP','Programa Nacional de Apoio ao Médio Produtor Rural'],
  ['Território de Identidade','Recorte territorial oficial da Bahia (SEI / SDR-BA), usado na agregação dos indicadores.'],
  ['Oportunidade de Verticalização','Componente do IOI que combina escala agrícola e ausência relativa de APLs de agroindústria.'],
  ['Consolidado, histórico e proposta','Status de vintagem dos APLs: cadastro de 2022, registros de bases/estudos anteriores ou estudo de implantação.'],
  ['Valor da produção','Valor bruto da produção agrícola, em reais correntes; na PAM, soma dos valores municipais. Na base CNPJ, valor não se aplica.'],
  ['Escala produtiva','Componente do IOI calculado a partir do valor da produção agrícola do território (escala logarítmica).'],
  ['Densidade institucional','Componente do IOI baseado no número de APLs com polo, empreendimentos SIPAF e organizações de orgânicos.']
];
function openGlossary(){
  const dialog=$('#glossaryDialog');if(!dialog||typeof dialog.showModal!=='function')return;
  const list=$('#glossaryList');
  if(list&&!list.dataset.ready){
    const all=[...GLOSS,...GLOSS_EXTRA].slice().sort((a,b)=>a[0].localeCompare(b[0],'pt'));
    list.innerHTML=all.map(([t,d])=>'<div class="glossary-item"><strong class="glossary-term">'+esc(t)+'</strong><p class="glossary-def">'+esc(d)+'</p></div>').join('');
    list.dataset.ready='1';
  }
  dialog.showModal();
}
function bindGlossary(){
  const btn=$('#glossaryBtn'),dialog=$('#glossaryDialog'),close=$('#glossaryClose');if(!btn||!dialog)return;
  btn.onclick=openGlossary;
  if(close)close.onclick=()=>dialog.close();
  dialog.addEventListener('click',ev=>{if(ev.target===dialog)dialog.close();});
}
function statusDateBR(iso){const p=String(iso||'').split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:'—';}
function openStatus(){
  const dialog=$('#statusDialog'),body=$('#statusBody');if(!dialog||typeof dialog.showModal!=='function')return;
  const m=window.ECData&&window.ECData.manifest;
  if(body){
    if(!m){
      body.innerHTML='<p class="status-loading">O manifesto de dados ainda está carregando. Aguarde a Visão geral aparecer e abra este painel novamente.</p>';
    }else{
      const layers=Object.values(m.layers||{});
      const bytes=layers.reduce((s,l)=>s+(+l.bytes||0),0),gz=layers.reduce((s,l)=>s+(+l.gzipBytes||0),0);
      const mb=n=>(n/1048576).toFixed(1).replace('.',',');
      const counts=m.curation&&m.curation.aplStatusCounts||{consolidado:52,historico:38,proposta:1};
      const aplTotal=(+counts.consolidado||0)+(+counts.historico||0)+(+counts.proposta||0);
      const rawHash=(m.source&&m.source.rawSha256)||'—';
      const rawSnapshot=(m.source&&m.source.rawSnapshot)||'data/raw/snapshot-2026-12-15.json';
      body.innerHTML='<div class="status-grid">'+
        '<div class="status-card"><span class="status-lab">Versão dos dados</span><b>'+esc(m.datasetVersion||'—')+'</b><span class="status-sub">Gerado em '+esc(statusDateBR(m.generatedAt))+' · '+fmt(layers.length)+' camadas JSON versionadas</span></div>'+
        '<div class="status-card"><span class="status-lab">Integridade</span><b>SHA-256 verificável</b><span class="status-sub">Cada camada é conferida no navegador ao carregar; o ETL determinístico é testado no CI</span></div>'+
      '</div>'+
      '<p class="status-note">A Visão geral carrega apenas o núcleo (<b>core</b>). As '+fmt(layers.length)+' camadas somam <b>'+mb(bytes)+' MB</b> (≈ '+fmt(Math.round(gz/1024))+' KB gzip) e são baixadas sob demanda, conforme a aba aberta.</p>'+
      '<dl class="status-details">'+
        '<div><dt>Snapshot bruto</dt><dd><code>'+esc(rawSnapshot)+'</code> · '+mb((m.source&&m.source.rawBytes)||0)+' MB</dd></div>'+
        '<div><dt>SHA-256 do snapshot</dt><dd><code class="status-hash">'+esc(rawHash)+'</code></dd></div>'+
        '<div><dt>PAM</dt><dd>2025 · resultados preliminares, sujeitos a revisão do IBGE.</dd></div>'+
        '<div><dt>Censo Agropecuário</dt><dd>2017 · 416 dos 417 municípios baianos; Madre de Deus não tem registro na base.</dd></div>'+
        '<div><dt>APLs</dt><dd>'+fmt(aplTotal)+' arranjos no recorte agroindustrial: '+fmt(counts.consolidado||0)+' consolidados, '+fmt(counts.historico||0)+' históricos e '+fmt(counts.proposta||0)+' proposta. Localidades não reconhecidas como municípios oficiais ficam fora do mapa.</dd></div>'+
        '<div><dt>Limites de uso</dt><dd>IOI, IDA e QL são medidas relativas ao recorte e não são previsões de retorno financeiro. Resultados preliminares e bases externas podem ser revisados nas fontes originais.</dd></div>'+
        '<div><dt>Reportar erro ou dúvida</dt><dd>Envie a versão dos dados, a aba e o recorte — ou o arquivo ZIP baixado — para <a href="mailto:cimatec-ecoindustrial@fieb.org.br?subject=Paineis%20Expansao%20Sertao%20-%20retorno%20sobre%20dados">cimatec-ecoindustrial@fieb.org.br</a>.</dd></div>'+
      '</dl>'+
      '<p class="status-footnote">Painel v23 · atualizado em 17/12/2026. Consulte também <a href="docs/STATUS.md" target="_blank" rel="noopener">a página de status</a>, o <a href="data/CHANGELOG.md" target="_blank" rel="noopener">changelog dos dados</a>, <a href="docs/ACESSIBILIDADE.md" target="_blank" rel="noopener">a auditoria de acessibilidade</a> e <a href="docs/DECISOES.md" target="_blank" rel="noopener">as aprovações e decisões</a>.</p>';
    }
  }
  dialog.showModal();
}
function bindStatus(){
  const btn=$('#statusBtn'),dialog=$('#statusDialog'),close=$('#statusClose');if(!btn||!dialog)return;
  btn.onclick=openStatus;
  if(close)close.onclick=()=>dialog.close();
  dialog.addEventListener('click',ev=>{if(ev.target===dialog)dialog.close();});
}
function methodologyNotes(){
  const notes=[
   {t:'1. Especialização Produtiva: Quociente Locacional (QL)',
    f:'QL(m,c) = (VP<sub>mc</sub> / VP<sub>m</sub>) ÷ (VP<sub>Bc</sub> / VP<sub>B</sub>)',
    d:'VP = valor da produção, da Pesquisa Agrícola Municipal (PAM). Compara o peso da cultura <b>c</b> no município <b>m</b> com o peso dessa cultura no total do estado (B). <b>QL &gt; 1</b> indica município <b>especializado</b> na cultura; <b>QL = 1</b>, participação idêntica à do estado; <b>QL &lt; 1</b>, baixa concentração. Justificativa: revela vocações produtivas concentradas, em que uma cadeia específica já tem massa crítica para adensamento. É o indicador exibido na aba Produção Agrícola.'},
   {t:'2. Índice de Oportunidade de Investimento (IOI)',
    f:'IOI(t) = 100 × [0,30·Escala + 0,25·Densidade + 0,30·Verticalização + 0,15·Diferenciação]',
    d:'Cada componente é normalizado (mínimo–máximo, 0 a 1) entre os 27 territórios. <b>Escala</b> = log₁₀ do valor da produção agrícola (lavouras temporárias e permanentes, PAM 2025); <b>Densidade</b> = nº de organizações: Arranjos Produtivos Locais (APLs) com polo no território + empreendimentos com Selo de Identificação da Participação da Agricultura Familiar (SIPAF) + associações e cooperativas de orgânicos; <b>Oportunidade de verticalização</b> = escala × (1 − participação de APLs de agroindústria); <b>Diferenciação</b> = nº de associações e cooperativas de orgânicos. Justificativa: combina o que importa para uma decisão de investimento. Há produção suficiente? Há com quem articular? Falta processamento? Há diferenciação de mercado? Os pesos priorizam escala e lacuna (potencial de adensamento).'},
   {t:'3. Índice de Densidade Institucional (IDA)',
    f:'IDA(t) = (nAPL<sub>t</sub> + nEmpreendimentosSIPAF<sub>t</sub> + nOrgânicos<sub>t</sub>) ÷ nMunicípios<sub>t</sub>',
    d:'Mede a densidade de organizações produtivas por município do território. Entram os APLs cuja cidade-polo está no território, de todos os setores da base. Justificativa: territórios com alta densidade têm interlocutores institucionais (cooperativas, associações, arranjos) que reduzem o custo de articular projetos; densidade baixa sinaliza produção pulverizada, que exige organização prévia dos produtores.'},
   {t:'4. Oportunidade de Verticalização',
    f:'Verticalização(t) = Escala(t) × (1 − nAPL<sub>agroindústria,t</sub> / nAPL<sub>t</sub>)',
    d:'Pondera a nota de escala da produção primária (log₁₀ do valor da produção, normalizado de 0 a 1) pela <b>ausência</b> de arranjos de agroindústria entre os APLs com polo no território. Contam como agroindústria os APLs classificados no setor "Indústria de transformação agroalimentar". Sem APL no território, a escala inteira conta como oportunidade de verticalização. Justificativa: aponta territórios que produzem volume relevante mas processam pouco localmente, a oportunidade mais direta de reter valor via beneficiamento, agregação e industrialização. Valor exibido de 0 a 100.'},
  ];
  return notes.map(n=>'<div class="note-block"><h4>'+n.t+'</h4><div class="formula">'+n.f+'</div><p class="why">'+n.d+'</p></div>').join('');
}

/* ============================================================
   TAB: ARRANJOS PRODUTIVOS LOCAIS
   ============================================================ */
const APL_EXCL_TXT='O painel considera apenas os arranjos ligados a cadeias agroindustriais (produção vegetal, produção animal, pesca e aquicultura e indústria agroalimentar). Foram excluídos 22 dos 113 arranjos da base sem relação com a agroindústria: serviços, turismo, tecnologia da informação, indústria não alimentar, mineração e setores não determinados.';
/* linha de abertura de cada aba: o que a aba trata e por que importa para o projeto */
function tabDesc(html,how,ex,h){return '<div class="tabdesc">'+(how?iBtn(how,ex||'',h||'Como interpretar'):'')+html+'</div>';}
function aplActs(a){return String(a.atividade||'').split(';').map(s=>s.trim()).filter(Boolean);}
function aplText(a){return [a.nome,a.setor,a.atividade,a.produtos,a.especializacao,a.cidade].concat(a.municipiosLista||[]).join(' ');}
function aplTouches(a,nk){return norm(a.cidade)===nk||(a.municipiosLista||[]).some(m=>norm(m)===nk);}
const APL_STATUS_LABEL={consolidado:'Consolidado',historico:'Histórico',proposta:'Proposta'};
function aplState(){
  const q=itemQ();
  const byQuery=aplsFiltered().filter(a=>!q||norm(aplText(a)).includes(q));
  const counts={todos:byQuery.length,consolidado:0,historico:0,proposta:0};
  byQuery.forEach(a=>{if(counts[a.status]!=null)counts[a.status]++;});
  const pre=byQuery.filter(a=>aplStatus==='todos'||a.status===aplStatus);
  if(aplActivity&&!pre.some(a=>aplActs(a).includes(aplActivity)))aplActivity='';
  const base=aplActivity?pre.filter(a=>aplActs(a).includes(aplActivity)):pre;
  aplSel=F.mun?norm(F.mun):null;
  let group=null;
  if(aplSel){group=base.filter(a=>aplTouches(a,aplSel));if(!group.length){group=null;}}
  return {pre,byQuery,counts,base,group,disp:group||base};
}
function renderApls(){
  const s=$('#apls');
  const {pre,counts,base,group,disp}=aplState();
  APL_BASE=base;
  // mapa geral: nº de APLs que incluem cada município (polo ou integrante)
  const cnt={};
  base.forEach(a=>{new Set([norm(a.cidade)].concat((a.municipiosLista||[]).map(norm))).forEach(nk=>{if(nk)cnt[nk]=(cnt[nk]||0)+1;});});
  // modo detalhado
  let styleFn=null,fitIdx=null,overlay='',legendHtml=null,banner='';
  if(group){
    const polos=new Set(group.map(a=>norm(a.cidade)));
    const members=new Set();group.forEach(a=>(a.municipiosLista||[]).forEach(m=>members.add(norm(m))));
    polos.forEach(p=>members.add(p));
    styleFn=nk=>{
      if(nk===aplSel)return {fill:polos.has(nk)?'#012A5E':'#018FF7',stroke:'#012A5E',sw:2.6,top:true};
      if(polos.has(nk))return {fill:'#012A5E',stroke:'#012A5E',sw:1.1,top:true,keep:true};
      if(members.has(nk))return {fill:'#018FF7',stroke:'#0865AA',sw:.8,top:true,keep:true};
      return {fill:'#f2f4f8',op:.6};
    };
    fitIdx=idxsOfNks([...members]);
    overlay='<button type="button" class="map-back" id="aplBack">← Voltar ao mapa geral</button>';
    legendHtml='<div class="mapleg"><span class="lg"><i class="dot" style="background:#012A5E"></i>Município-polo</span><span class="lg"><i class="dot" style="background:#018FF7"></i>Municípios que compõem o APL</span><span class="lg"><i class="dot" style="background:#fff;border:2px solid #012A5E"></i>Município selecionado</span></div>';
    const selName=munOfficialByNorm[aplSel]||aplSel;
    banner='<div class="selbanner"><b>'+esc(selName)+'</b> integra '+group.length+' APL(s): '+group.map(a=>esc(a.nome)).join('; ')+'.</div>';
  }else if(F.mun){
    banner='<div class="selbanner"><b>'+esc(F.mun)+'</b> não integra nenhum APL agroindustrial com os filtros atuais. <button type="button" class="chipx" id="aplClearMun">limpar seleção ✕</button></div>';
  }
  // atividades (lista suspensa + gráfico)
  const actSrc=group||pre;
  const actCount={};actSrc.forEach(a=>aplActs(a).forEach(x=>{actCount[x]=(actCount[x]||0)+1;}));
  const actAll={};pre.forEach(a=>aplActs(a).forEach(x=>{actAll[x]=(actAll[x]||0)+1;}));
  const actRows=Object.entries(actCount).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt')).slice(0,12)
    .map(([k,v])=>({key:k,label:k,value:v,active:k===aplActivity,color:k===aplActivity?'#A66A00':'#0865AA',tip:k+': '+v+' APL(s) · clique para filtrar'}));
  const nActs=Object.keys(actCount).length;
  const actSel='<div class="inlsel"><label for="aplActSel">Atividade (Quantidade)</label><select id="aplActSel"><option value="">Todas as atividades ('+Object.keys(actAll).length+')</option>'+
    Object.entries(actAll).sort((a,b)=>a[0].localeCompare(b[0],'pt')).map(([k,v])=>'<option value="'+esc(k)+'"'+(k===aplActivity?' selected':'')+'>'+esc(k)+' ('+v+')</option>').join('')+'</select></div>';
  const totProd=disp.reduce((a,x)=>a+(x.produtores||0),0);
  const nComProd=disp.filter(a=>a.produtores!=null).length;
  const nCad=disp.filter(a=>a.origem==='Cadastro de APLs Brasileiros (2022)').length;
  const nSemMapa=disp.filter(a=>!a.cidade&&!(a.municipiosLista||[]).some(m=>munOfficialByNorm[norm(m)])).length;
  const nPlanos=disp.filter(a=>String(a.plano||'').toLowerCase().startsWith('sim')).length;
  const nMun=new Set();disp.forEach(a=>{(a.municipiosLista||[]).forEach(m=>nMun.add(norm(m)));if(a.cidade)nMun.add(norm(a.cidade));});
  const nonOfficialHere=[...new Set(disp.flatMap(a=>a.municipiosNaoOficiais||[]))];
  const statusSeg='<div class="status-toolbar"><span class="status-label" id="aplStatusLabel">Status do registro</span><div class="status-seg" role="group" aria-labelledby="aplStatusLabel">'+
    [['todos','Todos'],['consolidado','Consolidados'],['historico','Históricos'],['proposta','Propostas']].map(([k,l])=>
      '<button type="button" data-apl-status="'+k+'" aria-pressed="'+(aplStatus===k)+'">'+l+' <span>'+fmt(counts[k]||0)+'</span></button>').join('')+
  '</div></div>';
  const aplScope=F.mun?'em '+F.mun:(F.terr?'no Território '+F.terr:'na Bahia');
  let aplSummary;
  if(!disp.length){
    aplSummary=execSummary({headline:'Nenhum APL encontrado para o recorte',text:'Nenhum arranjo atende simultaneamente aos filtros atuais. Remova um chip de filtro ou clique em “Limpar filtros” para ampliar a busca.',facts:[{label:'APLs no recorte',value:'0'}]});
  }else if(aplStatus==='todos'&&!F.terr&&!F.mun&&!F.item&&!aplActivity){
    aplSummary=execSummary({
      headline:'52 dos 91 APLs são consolidados no cadastro de 2022',
      text:'O catálogo reúne ainda <b>38 registros históricos</b> e <b>1 proposta</b> sem município-polo. <b>44</b> APLs têm plano declarado e <b>246</b> municípios oficiais são abrangidos.',
      facts:[{label:'APLs no catálogo',value:'91 · 52 consolidados'},{label:'Municípios oficiais abrangidos',value:'246'},{label:'Com plano declarado',value:'44'}]
    });
  }else{
    aplSummary=execSummary({
      headline:'O recorte reúne '+fmt(disp.length)+' APL'+(disp.length===1?'':'s')+' '+aplScope,
      text:'<b>'+fmt(nPlanos)+'</b> têm plano declarado e o conjunto abrange <b>'+fmt(nMun.size)+'</b> municípios oficiais.'+(aplStatus!=='todos'?' Status selecionado: <b>'+esc(APL_STATUS_LABEL[aplStatus])+'</b>.':''),
      facts:[{label:'APLs no recorte',value:fmt(disp.length)+' de 91'},{label:'Municípios oficiais abrangidos',value:fmt(nMun.size)},{label:'Com plano declarado',value:fmt(nPlanos)}]
    });
  }

  s.innerHTML='<div class="kicker">Distribuição espacial</div>'+
  '<h2 class="title">Arranjos Produtivos Locais</h2>'+
  tabDesc('Um <b>Arranjo Produtivo Local (APL)</b> reúne produtores e instituições de um mesmo território em torno de uma especialização, com vínculos de cooperação. Para a expansão do CIMATEC Sertão, os APLs mostram onde as cadeias agroindustriais já estão organizadas e quem são os interlocutores para articular projetos de inovação, capacitação e serviços tecnológicos.',
    APL_EXCL_TXT,'Exemplo: um município que integra vários APLs de leite tem base organizada para receber um projeto de beneficiamento de laticínios.','Sobre esta aba')+
  aplSummary+
  statusSeg+
  '<p class="status-note"><b>Como ler:</b> <b>Consolidado</b> = Cadastro de APLs Brasileiros (2022); <b>Histórico</b> = registros de bases e estudos anteriores (RedeSist/BNDES 2008–2009, RAIS 2010, imprensa ou estudo acadêmico); <b>Proposta</b> = estudo de implantação, sem município-polo. O filtro de status vale para mapa, atividades, indicadores e tabela.</p>'+
  (nonOfficialHere.length?'<div class="apl-nonmun-note"><b>Localidade não reconhecida como município oficial:</b> '+esc(nonOfficialHere.join(', '))+' consta apenas no registro original e não entra no mapa nem na contagem de municípios oficiais.</div>':'')+
  ((aplActivity||F.item)?'<p class="sub">':'<p class="sub" hidden>')+
    (aplActivity?' <b>Atividade selecionada: '+esc(aplActivity)+'.</b>':'')+(F.item?' <b>Itens/Produtos: "'+esc(F.item)+'".</b>':'')+'</p>'+
  '<div class="kpis k3">'+
    kpi({val:fmt(disp.length),lab:group?'APLs do município selecionado':'APLs no recorte',how:'Arranjos cujo polo ou municípios integrantes estão no filtro atual (ou que incluem o município clicado no mapa). O total inclui propostas e registros históricos; use o filtro de status para restringir.',ex:'Cada APL articula vários produtores em torno de uma cadeia.'})+
    kpi({val:fmt(nMun.size),lab:'municípios oficiais abrangidos',how:'Municípios oficiais (polo e integrantes) que compõem os APLs exibidos. Localidades não reconhecidas como municípios oficiais não entram nesta contagem nem no mapa.',ex:'Mostra o alcance territorial dos arranjos.'})+
    kpi({val:fmt(nPlanos),lab:'com plano de desenvolvimento',how:'APLs com plano de desenvolvimento declarado no cadastro ou listado pelo Ministério do Desenvolvimento, Indústria, Comércio e Serviços.',ex:'A existência de plano indica maturidade de governança do arranjo.'})+
  '</div>'+
  '<div class="grid g21" style="margin-top:16px">'+
    card({title:'Distribuição dos Arranjos Produtivos Locais (APLs) por município'+selTitle(),csub:group?'Modo detalhado: municípios dos APLs que incluem o município selecionado':'',
      body:banner+choropleth(cnt,{ramp:SEQ,fmt:fmt,richHover:true,legEnd:'nº de APLs por município',legNums:true,styleFn,overlay,legendHtml,pins:CAMPI,a11yTitle:'APLs agroindustriais por município'+selTitle(),a11yUnit:'APLs'})+
        '<p class="mapnote">Clique em um município para detalhar seus APLs; clique de novo ou use "Voltar ao mapa geral" para desfazer.</p>'+
        '<p class="mapnote"><b>Observação:</b> O painel considera apenas os arranjos ligados a cadeias agroindustriais (produção vegetal, produção animal, pesca e aquicultura e indústria agroalimentar).</p>',
      src:SRC.apl,
      how:APL_EXCL_TXT+' No modo geral, a cor indica em quantos APLs o município participa (escala de 0 ao maior número observado); passe o mouse para ver setores, arranjos e produtos. Ao clicar em um município, o mapa destaca o(s) APL(s) em que ele está inserido: polo em azul-marinho, municípios integrantes em azul vivo. Indicadores, gráfico de atividades e tabela passam a mostrar só esses arranjos.',
      ex:'Clicar em Juazeiro destaca todos os municípios dos arranjos que o incluem e mostra, na tabela abaixo, produtos e especialização de cada um.'})+
    card({title:'APLs por atividade econômica',
      body:actSel+barChartLong(actRows,{clickable:true}),src:SRC.apl,
      how:'Cada barra mostra quantos APLs do recorte declaram aquela atividade econômica, segundo o descritivo da Classificação Nacional de Atividades Econômicas (CNAE). Barras mais longas indicam as atividades em que os arranjos se concentram. Um APL pode declarar mais de uma atividade, por isso a soma das barras pode superar o total de APLs. Use a lista suspensa ou clique em uma barra para filtrar mapa, indicadores e tabela por atividade; a barra selecionada fica em ouro escuro.',
      ex:'Se "Preparação do leite" e "Fabricação de laticínios" aparecem no topo, a cadeia do leite concentra os arranjos organizados do recorte. Atividades de fabricação indicam etapa agroindustrial já presente; atividades de criação e cultivo indicam arranjos ainda na etapa primária.'})+
  '</div>'+
  '<div class="card tcard" style="margin-top:16px">'+
    iBtn('Detalhamento de cada APL exibido: setor, atividade econômica (Classificação Nacional de Atividades Econômicas, CNAE), produtos e serviços, especialização, cidade-polo, municípios que compõem o arranjo e origem do registro. Clique no cabeçalho de uma coluna para ordenar.','Use Itens/Produtos no topo para localizar, por exemplo, todos os APLs que citam "mel".')+
    '<div class="thead-row"><div><h3>Informações dos APLs</h3><p class="csub">'+fmt(disp.length)+' arranjo(s) '+(group?'do município selecionado':'no recorte')+'</p></div></div>'+
    '<div id="aplTableBox"></div>'+
    '<div class="viz-src">Fonte: '+esc(SRC.apl)+'</div>'+
  '</div>';

  mountTable($('#aplTableBox'),{id:'apl',rows:disp,defSort:{k:'nome',dir:'asc'},visibleRows:0,maxH:620,ariaLabel:'Tabela de Arranjos Produtivos Locais',
    empty:'Nenhum APL encontrado para os critérios selecionados.',
    cols:[
      {k:'nome',label:'Nome do APL',w:'14%',val:a=>a.nome,html:a=>'<div class="apl-name-wrap"><b>'+hl(a.nome)+'</b><span class="status-badge is-'+a.status+'">'+APL_STATUS_LABEL[a.status]+'</span><span class="vintage-tag">'+esc(a.vintageLabel||'s.d.')+'</span></div>'},
      {k:'setor',label:'Setor Produtivo',w:'9%',val:a=>a.setor||'Não informado',html:a=>hl(a.setor||'Não informado')},
      {k:'ativ',label:'Atividade (descritivo CNAE)',w:'12%',val:a=>a.atividade||'Não informado',html:a=>hl(a.atividade||'Não informado')},
      {k:'prod_serv',label:'Produtos e Serviços',w:'27%',val:a=>a.produtos||'',html:a=>a.produtos?hl(a.produtos):'<span class="muted">Não informado</span>'},
      {k:'esp',label:'Especialização',w:'9%',val:a=>a.especializacao||'',html:a=>a.especializacao?hl(a.especializacao):'<span class="muted">Não informado</span>'},
      {k:'polo',label:'Cidade-polo',w:'8%',val:a=>a.cidade||'',html:a=>hl(a.cidade||'Não informado')},
      {k:'muns',label:'Municípios que compõem',w:'11%',val:a=>(a.municipiosLista||[]).concat(a.municipiosNaoOficiais||[]).join('; '),html:a=>{let t=hl((a.municipiosLista||[]).join('; ')||'Não informado');if((a.municipiosNaoOficiais||[]).length)t+='<span class="apl-nonmun"><br>'+esc((a.municipiosNaoOficiais||[]).join('; '))+' (não reconhecida como município oficial)</span>';return t;}},
      {k:'orig',label:'Origem do registro',w:'10%',val:a=>a.origem||'',html:a=>esc(a.origem||'')}
    ]});
  bindInfo(s);
  bindMapHover(s.querySelector('.map'),aplMapHoverHtml);
  bindMapZoom(s,{key:'apls',fit:fitIdx});
  bindMunSelect(s);
  const cm=$('#aplClearMun');if(cm)cm.onclick=()=>selectMun('');
  $$('g.pin',s).forEach(g=>{
    const nk=g.dataset.pk,name=munOfficialByNorm[nk]||nk;
    g.addEventListener('mouseenter',ev=>{TT.classList.add('wide');TT.innerHTML='<div class="tt-h">'+esc(g.dataset.label)+'</div>'+aplMapHoverHtml(name,nk);TT.style.display='block';moveTT(ev);});
    g.addEventListener('mousemove',moveTT);
    g.addEventListener('mouseleave',()=>{TT.style.display='none';});
    g.addEventListener('click',()=>{const p=$('path[data-nk="'+nk+'"]',s);if(p)p.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
  });
  const back=$('#aplBack');if(back)back.onclick=()=>selectMun('');
  $('#aplActSel').onchange=e=>{aplActivity=e.target.value;renderTab('apls');};
  $$('.lbar.clk',s).forEach(b=>b.onclick=()=>{const k=b.dataset.key;aplActivity=(aplActivity===k)?'':k;aplSel=null;renderTab('apls');});
  $$('.status-seg button',s).forEach(b=>b.onclick=()=>{aplStatus=b.dataset.aplStatus;KEEPZOOM=true;renderTab('apls');KEEPZOOM=false;});
}

/* ============================================================
   TAB: AGRICULTURA FAMILIAR CERTIFICADA (SIPAF)
   ============================================================ */
const TP_CLASS={'Horti Fruti':'in natura','Ovos':'in natura','Sementes':'in natura','Cereais':'in natura','Amêndoas':'in natura',
  'Artesanato':'não alimentício','Borracha':'não alimentício','Cosmético':'não alimentício'};
const tpClass=tp=>TP_CLASS[tp]||'processado';
const CLS_COLOR={'processado':'#A66A00','in natura':'#0C8570','não alimentício':'#6B7280'};
let SIPAF_EMP=[];
function initSipaf(){
  const byName={};
  DATA.sipaf.forEach(r=>{(byName[r.e]=byName[r.e]||{nome:r.e,mun:r.m,terr:r.t,prods:[]}).prods.push(r);});
  SIPAF_EMP=Object.values(byName);
}
function empCats(e){const c={};e.prods.forEach(p=>{const k=p.tp||'Outros';c[k]=(c[k]||0)+1;});
  return Object.entries(c).sort((a,b)=>(b[0]===sipafCat)-(a[0]===sipafCat)||b[1]-a[1]);}
function prodMatch(p,q){return norm(p.p).includes(q)||norm(p.tp).includes(q);}
function sipafState(){
  const q=itemQ();
  const inF=SIPAF_EMP.filter(e=>{
    if(F.mun&&norm(e.mun)!==norm(F.mun))return false;
    if(F.terr&&e.terr!==F.terr)return false;
    if(q&&!e.prods.some(p=>prodMatch(p,q)))return false;
    return true;
  });
  const list=inF;
  const hasCls=e=>!sipafCls||e.prods.some(p=>tpClass(p.tp)===sipafCls);
  if(sipafCat&&!list.some(e=>e.prods.some(p=>(p.tp||'Outros')===sipafCat)))sipafCat='';
  if(sipafCat&&sipafCls&&tpClass(sipafCat)!==sipafCls)sipafCat='';
  const tlist=list.filter(e=>hasCls(e)&&(!sipafCat||e.prods.some(p=>(p.tp||'Outros')===sipafCat)));
  if(sipafOpen&&!tlist.some(e=>e.nome===sipafOpen))sipafOpen=null;
  return {inF,list,tlist,q};
}
/* ---------- aba Agricultura Familiar: sub-abas Censo Agropecuário | Certificação ---------- */
/* ---------- Censo Agropecuário 2017 (SIDRA, tabelas 6778, 6897, 6872 e 6857) ---------- */
let CENSO=null,CENSO_BA=null,CNEFE=null,MEC_BA=0;
function initCenso(){
  CENSO=DATA.censo.t;CENSO_BA=DATA.censo.ba;CNEFE=DATA.censo.mun;
  MEC_BA=pctN(CENSO_BA.tot.m_tr,CENSO_BA.tot.m_est);
}
const CENSO_TIPOS=[{k:'tot',l:'Total'},{k:'af',l:'Agricultura familiar'},{k:'pronamp',l:'PRONAMP',full:'Programa Nacional de Apoio ao Médio Produtor Rural (PRONAMP)'}];
let censoTema='est',censoVar=null;
const pctS=(a,b)=>b?fmt1(a/b*100)+'%':'—';
const fmtPct=v=>fmt1(v)+'%';
/* variáveis de cada tema. kind: 'cnt' = nº de estabelecimentos (mapa em % do total), 'val' = valor em mil R$ */
const CENSO_TEMAS={
 est:{l:'Estabelecimentos',kind:'cnt',def:'est',vars:[['est','Estabelecimentos rurais']]},
 prod:{l:'Produção',kind:'val',def:'v',barsTitle:'Valor da produção, por tipo',
   vars:[['v','Valor total da produção'],['vv','Produção vegetal',null],['v_lp','Lavouras permanentes','vv'],['v_lt','Lavouras temporárias','vv'],['v_ho','Horticultura','vv'],['v_fl','Floricultura','vv'],['v_si','Silvicultura','vv'],['v_ex','Extração vegetal','vv'],
     ['va','Produção animal',null],['v_gp','Animais de grande porte','va'],['v_mp','Animais de médio porte','va'],['v_av','Aves','va'],['v_pq','Pequenos animais','va']]},
 mec:{l:'Mecanização',kind:'cnt',def:'m_tr',barsTitle:'Estabelecimentos com tratores, implementos e máquinas',fixedOrder:true,
   vars:[['m_tr','Tratores'],['m_se','Semeadeiras e plantadeiras'],['m_ad','Adubadeiras e distribuidoras de calcário'],['m_co','Colheitadeiras']]},
 ene:{l:'Energia elétrica',kind:'cnt',def:'en1',barsTitle:'Acesso à energia elétrica',fixedOrder:true,
   vars:[['en1','Com energia elétrica'],['en0','Sem energia elétrica'],['en_na','Não se aplica (produtor sem área)']]},
 irr:{l:'Irrigação',kind:'cnt',def:'i',barsTitle:'Estabelecimentos que irrigam, por método',
   vars:[['i','Com irrigação'],['g_loc','Irrigação localizada',null],['i_got','Gotejamento','g_loc'],['i_mic','Microaspersão','g_loc'],['i_loc','Localizada, outros métodos','g_loc'],
     ['g_sup','Irrigação por superfície',null],['i_sul','Sulcos','g_sup'],['i_inu','Inundação','g_sup'],['i_sup','Superfície, outros métodos','g_sup'],
     ['g_asp','Irrigação por aspersão',null],['i_asp','Aspersão convencional','g_asp'],['i_piv','Pivô central','g_asp'],['i_aut','Autopropelido ou carretel enrolador','g_asp'],
     ['g_out','Outros métodos',null],['i_mol','Molhação','g_out'],['i_sub','Subsuperficial','g_out']]}
};
const IRR_G={g_loc:['i_got','i_mic','i_loc'],g_sup:['i_sul','i_inu','i_sup'],g_asp:['i_asp','i_piv','i_aut'],g_out:['i_mol','i_sub']};
function cget(r,k){ // valor de uma variável (grupos de irrigação = soma dos métodos)
  if(!r)return null;
  if(IRR_G[k]){let s=0,any=false;IRR_G[k].forEach(x=>{if(r[x]!=null){s+=r[x];any=true;}});return any?s:null;}
  return r[k]==null?null:r[k];
}
const varLabel=k=>{for(const t of Object.values(CENSO_TEMAS)){const v=t.vars.find(x=>x[0]===k);if(v)return v[1];}return k;};
function censoRec(m,tip){return (CENSO[tip||censoTipo]||{})[m]||null;}
function censoSum(muns,tip){const o={};muns.forEach(m=>{const r=censoRec(m,tip);if(!r)return;Object.keys(r).forEach(k=>{if(r[k]!=null)o[k]=(o[k]||0)+r[k];});});return o;}
function renderCert(s){
  const {inF,list,tlist,q}=sipafState();
  const cnt={};inF.forEach(e=>{const nk=norm(e.mun);cnt[nk]=(cnt[nk]||0)+1;});
  const prodsShown=list.reduce((a,e)=>a+(q?e.prods.filter(p=>prodMatch(p,q)).length:e.prods.length),0);
  const muns=new Set(list.map(e=>norm(e.mun)));
  const clsList=sipafCls?list.filter(e=>e.prods.some(p=>tpClass(p.tp)===sipafCls)):list;
  const byCat={};clsList.forEach(e=>new Set(e.prods.map(p=>p.tp||'Outros')).forEach(tp=>{if(!sipafCls||tpClass(tp)===sipafCls)byCat[tp]=(byCat[tp]||0)+1;}));
  const catRows=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,10)
    .map(([k,v])=>({key:k,active:k===sipafCat,label:k,value:v,disp:v+' emp.',color:CLS_COLOR[tpClass(k)],tip:k+' ('+tpClass(k)+'): '+v+' empreendimento(s)'}));
  const nProc=list.filter(e=>e.prods.some(p=>tpClass(p.tp)==='processado')).length;
  const nNat=list.filter(e=>e.prods.every(p=>tpClass(p.tp)!=='processado')&&e.prods.some(p=>tpClass(p.tp)==='in natura')).length;
  const pct=list.length?Math.round(nProc/list.length*100):0;
  const chainHead=!list.length?'':(list.length===1?'<div class="chainhead"><div class="ch-big">'+pct+'%</div><div>O empreendimento do recorte '+(nProc?'já certifica ao menos um produto <b>processado</b>.':'certifica apenas produtos não processados.')+'</div></div>'
    :'<div class="chainhead"><div class="ch-big">'+pct+'%</div><div>dos '+fmt(list.length)+' empreendimentos do recorte já certificam ao menos um produto <b>processado</b> ('+fmt(nProc)+'); '+fmt(nNat)+' certificam apenas produtos in natura.</div></div>');
  const clsLeg='<div class="legend" style="margin:0 0 12px">'+['processado','in natura','não alimentício'].map(c=>'<button type="button" class="lg-btn'+(sipafCls===c?' on':(sipafCls?' off':''))+'" data-cls="'+c+'"><i class="dot" style="background:'+CLS_COLOR[c]+'"></i>'+c+'</button>').join('')+'</div>';
  const filt=[sipafCls?'classe <b>'+esc(sipafCls)+'</b>':'',sipafCat?'cadeia <b>'+esc(sipafCat)+'</b>':''].filter(Boolean).join(' e ');

  s.innerHTML=(F.item?'<p class="sub"><b>Itens/Produtos: "'+esc(F.item)+'".</b></p>':'')+
  '<div class="kpis k3">'+
    kpi({val:fmt(list.length),lab:'empreendimentos certificados',how:'Empreendimentos familiares com o Selo de Identificação da Participação da Agricultura Familiar (SIPAF) no recorte.',ex:'Cada empreendimento pode ser uma família, associação ou cooperativa certificada.'})+
    kpi({val:fmt(prodsShown),lab:q?'produtos certificados com o termo buscado':'produtos certificados',how:'Total de registros produto × empreendimento certificados.',ex:'Muitos produtos por empreendimento indicam oferta diversificada.'})+
    kpi({val:fmt(muns.size),lab:'municípios',how:'Municípios com ao menos um empreendimento certificado no recorte.',ex:'Mede a capilaridade da certificação.'})+
  '</div>'+
  '<div class="grid g21" style="margin-top:16px">'+
    card({title:'Distribuição da agricultura familiar certificada'+selTitle(),csub:'Agricultura familiar · 2026',
      body:choropleth(cnt,{ramp:SEQ_G,fmt:fmt,legNums:true,tipFn:(nk,v,name)=>esc(name)+': '+v+' empreendimento(s)',legEnd:'empreendimentos por município',a11yTitle:'Empreendimentos certificados SIPAF por município'+selTitle(),a11yUnit:'empreendimentos'}),src:SRC.sipaf,
      how:'A cor indica quantos empreendimentos certificados há no município. Clique para selecioná-lo no filtro do topo; clique de novo para desfazer.',
      ex:'Município escuro = base familiar certificada, apta a vender para compras públicas, como o Programa de Aquisição de Alimentos (PAA) e o Programa Nacional de Alimentação Escolar (PNAE).'})+
    card({title:'Distribuição dos empreendimentos por tipo de cadeia',csub:'Agricultura familiar · 2026',
      body:chainHead+clsLeg+barChartLong(catRows,{clickable:true}),src:SRC.sipaf,
      how:'Cada barra conta quantos empreendimentos certificam ao menos um produto da categoria. A cor separa produtos processados de in natura e não alimentícios. Clique em uma classe na legenda ou em uma barra para filtrar.',
      ex:'empreendimentos na categoria in natura (verde) podem indicar oportunidade de processamento; empreendimentos em processado (âmbar) podem indicar oportunidade de escala.'})+
  '</div>'+
  '<div class="card tcard" style="margin-top:16px" id="sipafTableCard">'+
    iBtn('Empreendimentos certificados do recorte. Clique em uma linha para ver os produtos.','Combine com Itens/Produtos (ex.: "umbu") para ver quem já certifica derivados de uma cadeia.')+
    '<div class="thead-row"><div><h3>Relação de empreendimentos</h3><p class="csub">Clique em um empreendimento para detalhar os produtos</p></div>'+
      '<span class="tcount">'+fmt(tlist.length)+' empreendimento(s)</span></div>'+
    (filt?'<div class="selbanner">Filtrado por '+filt+' · '+fmt(tlist.length)+' de '+fmt(list.length)+' empreendimentos <button type="button" class="chipx" id="sipafClearCat">limpar seleção ✕</button></div>':'')+
    '<div id="sipafTableBox"></div>'+
    '<div class="viz-src">Fonte: '+esc(SRC.sipaf)+'</div>'+
  '</div>';

  const tableOpts={id:'sipaf',rows:tlist,defSort:{k:'nome',dir:'asc'},maxH:560,ariaLabel:'Tabela de empreendimentos certificados SIPAF',
    empty:'Nenhum empreendimento encontrado para os critérios selecionados.',
    rowCls:e=>e.nome===sipafOpen?'open':'',
    cols:[
      {k:'nome',label:'Empreendimento',w:'40%',val:e=>e.nome,html:e=>'<span class="chev">'+(e.nome===sipafOpen?'▾':'▸')+'</span><b>'+esc(e.nome)+'</b>'},
      {k:'mun',label:'Município / Território',w:'21%',val:e=>e.mun,html:e=>'<b>'+esc(e.mun)+'</b><span class="sub2">'+esc(e.terr)+'</span>'},
      {k:'cad',label:'Cadeias',w:'29%',val:e=>empCats(e).map(x=>x[0]).join(', '),html:e=>{const cs=empCats(e);
        return cs.slice(0,3).map(([tp])=>'<span class="cchip '+slug(tpClass(tp)).replace(/_/g,'-')+(tp===sipafCat?' on':'')+'">'+esc(tp)+'</span>').join('')+(cs.length>3?'<span class="cchip more">+'+(cs.length-3)+'</span>':'');}},
      {k:'np',label:'Produtos',w:'10%',num:true,val:e=>e.prods.length,html:e=>fmt(e.prods.length)}
    ],
    after:e=>{
      if(e.nome!==sipafOpen)return '';
      const g={};e.prods.forEach(p=>{(g[p.tp||'Outros']=g[p.tp||'Outros']||[]).push(p);});
      return '<div class="xdetail"><div class="xd-h">'+fmt(e.prods.length)+' produto(s) certificado(s) · '+esc(e.mun)+' · '+esc(e.terr)+'</div>'+
        Object.entries(g).sort((a,b)=>b[1].length-a[1].length).map(([tp,ps])=>
          '<div class="xd-g"><span class="xd-cat" style="border-color:'+CLS_COLOR[tpClass(tp)]+'">'+esc(tp)+' <small>'+tpClass(tp)+'</small></span>'+
          '<div class="tagrow">'+ps.map(p=>'<span class="tag" title="Unidade: '+esc(p.u||'')+'">'+hl(p.p)+'</span>').join('')+'</div></div>').join('')+'</div>';
    },
    onRow:e=>{sipafOpen=(sipafOpen===e.nome)?null:e.nome;mountTable($('#sipafTableBox'),tableOpts);}
  };
  mountTable($('#sipafTableBox'),tableOpts);
  bindMapZoom(s,{key:'sipaf'});
  bindMunSelect(s);
  const rer=()=>{sipafOpen=null;KEEPZOOM=true;renderTab('sipaf');KEEPZOOM=false;};
  $$('.lbar.clk',s).forEach(b=>b.onclick=()=>{const k=b.dataset.key;sipafCat=(sipafCat===k)?'':k;rer();});
  $$('.lg-btn',s).forEach(b=>b.onclick=()=>{const c=b.dataset.cls;sipafCls=(sipafCls===c)?'':c;rer();});
  const cc=$('#sipafClearCat');if(cc)cc.onclick=()=>{sipafCat='';sipafCls='';rer();};
}

/* ============================================================
   TAB: PAM (produção agrícola) + Quociente Locacional
   ============================================================ */
const PAM_VARS=[
  {k:0,l:'Área plantada',u:'ha'},
  {k:1,l:'Área colhida',u:'ha'},
  {k:2,l:'Quantidade produzida',u:'t'},
  {k:3,l:'Rendimento médio',u:'kg/ha'},
  {k:4,l:'Valor da produção',u:'mil R$'}
];
/* fontes por tipo de lavoura; "all" = soma de temporárias e permanentes (só o Total) */
const PAM_SRC={temp:null,perm:null,all:null};
const PAM_TIPO_LABEL={temp:'Lavoura temporária',perm:'Lavoura permanente',all:'Lavouras temporária e permanente'};
const PAM_CULTS_BY={temp:[],perm:[],all:[]};
function initPam(){
  PAM_SRC.temp=DATA.pam;PAM_SRC.perm=DATA.pamPerm;
  const d={};DATA.municipiosOficiais.forEach(m=>{const a=(DATA.pam.data[m]||{}).Total,b=(DATA.pamPerm.data[m]||{}).Total;
    if(!a&&!b)return;const sm=k=>((a&&a[k])||0)+((b&&b[k])||0);d[m]={Total:[sm(0),sm(1),null,null,sm(4)]};});
  PAM_SRC.all={cultivos:['Total'],data:d,units:{}};
  ['temp','perm'].forEach(t=>{const S=PAM_SRC[t];PAM_CULTS_BY[t]=S.cultivos.filter(c=>c!=='Total'&&DATA.municipiosOficiais.some(m=>{const r=(S.data[m]||{})[c];return r&&r.some((v,i)=>i!==3&&v>0);}));});
  PAM_CULTS_BY.all=[];
  Object.keys(LQ_CACHE).forEach(k=>delete LQ_CACHE[k]);
  if(pamCult&&!(PAM_CULTS_BY[pamTipo]||[]).includes(pamCult))pamCult='';
  if($('#fCult'))fillCultFilter();
}
const pamCults=()=>PAM_CULTS_BY[pamTipo];
function pamSrcTxt(){return pamTipo==='temp'?SRC.pam:(pamTipo==='perm'?SRC.pamPerm:SRC.pam+' '+SRC.pamPerm);}
function pamVarName(k,t){t=t||pamTipo;if(k!==0)return PAM_VARS[k].l;return t==='temp'?'Área plantada':(t==='perm'?'Área destinada à colheita':'Área plantada ou destinada à colheita');}
function pamUnitT(t,c,k){
  if(t==='perm'&&c!=='Total'){const u=(DATA.pamPerm.units||{})[c];if(u&&k===2)return u[0];if(u&&k===3)return u[1];}
  if(t==='temp'&&c==='Abacaxi'&&k===2)return 'mil frutos';if(t==='temp'&&c==='Abacaxi'&&k===3)return 'frutos/ha';
  return PAM_VARS[k].u;}
function pamUnit(c,k){return pamUnitT(pamTipo,c,k);}
function pamVarLabel(c,k){return pamVarName(k)+' ('+pamUnit(c,k)+')';}
const pamC=()=>pamCult||'Total';
function pamRec(m,c){const r=(PAM_SRC[pamTipo].data[m]||{})[c];return r||null;}
function pamHas(r){return !!r&&r.some((v,i)=>i!==3&&v!=null&&v>0);}
function pamNA(c,k){return c==='Total'&&(k===2||k===3);}
function redMix(t){const a=[237,244,251],b=[6,55,111];return '#'+a.map((v,i)=>Math.round(v+(b[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function pamRows(){const C=pamC();return DATA.municipiosOficiais.filter(m=>munMatchesFilter(m)).map(m=>({m,r:pamRec(m,C)})).filter(x=>pamHas(x.r));}
/* Quociente Locacional calculado no painel, por tipo de lavoura */
const LQ_CACHE={};
function lqFor(t){
  if(LQ_CACHE[t])return LQ_CACHE[t];
  const types=t==='all'?['temp','perm']:[t],per={},st={};let stT=0;
  DATA.municipiosOficiais.forEach(m=>{const o={};types.forEach(tt=>{const rec=PAM_SRC[tt].data[m]||{};PAM_CULTS_BY[tt].forEach(c=>{const r=rec[c];const v=r&&r[4]>0?r[4]:0;if(v)o[c]=(o[c]||0)+v;});});per[m]=o;});
  Object.values(per).forEach(o=>Object.entries(o).forEach(([c,v])=>{st[c]=(st[c]||0)+v;stT+=v;}));
  const mun={};Object.entries(per).forEach(([m,o])=>{const tot=Object.values(o).reduce((a,b)=>a+b,0);if(!tot)return;
    mun[m]={valorTotal:tot,lqs:Object.entries(o).map(([c,v])=>({cultura:c,valor:v,share:v/tot*100,lq:(v/tot)/(st[c]/stT)})).sort((a,b)=>b.lq-a.lq)};});
  return LQ_CACHE[t]={mun,st,stT};
}
function pamTipoOpts(){return Object.keys(PAM_TIPO_LABEL).map(k=>'<option value="'+k+'"'+(k===pamTipo?' selected':'')+'>'+(k==='temp'?'Temporária':(k==='perm'?'Permanente':'Total (temporária + permanente)'))+'</option>').join('');}
function pamBaTotal(){let v=0;DATA.municipiosOficiais.forEach(m=>{const r=pamRec(m,'Total');if(r)v+=+r[4]||0;});return v;}
function setPamTipo(t){pamTipo=t;pamCult='';pamVar=4;fillCultFilter();KEEPZOOM=true;renderTab('pam');KEEPZOOM=false;}
function renderPam(){
  const s=$('#pam');
  const C=pamC();
  if(pamNA(C,pamVar))pamVar=4;
  const pamSel=F.mun||null;
  const rows=pamRows();
  let totVal=0,totArea=0,totValAll=0;
  rows.forEach(x=>{totVal+=+x.r[4]||0;totArea+=+x.r[0]||0;});
  DATA.municipiosOficiais.forEach(m=>{if(munMatchesFilter(m)){const r=pamRec(m,'Total');if(r)totValAll+=+r[4]||0;}});
  const nMun=rows.length;
  const mv={};DATA.municipiosOficiais.forEach(m=>{const r=pamRec(m,C);const v=r?r[pamVar]:null;if(v!=null&&v>0)mv[norm(m)]=v;});
  const mvals=Object.values(mv);const mmax=Math.max(1,...mvals);
  const colorFn=(v)=>v>0?redMix(Math.sqrt(Math.min(1,v/mmax))):'#e3e8ee';
  const styleFn=nk=>(mv[nk]>0)?{stroke:'#ffffff',sw:.5}:{stroke:'#d3dbe2',sw:.4};
  const unit=pamUnit(C,pamVar);
  const legendHtml='<div class="heatleg"><span>'+fmt1(mvals.length?Math.min(...mvals):0)+'</span><i class="heatbar"></i><span>'+fmt1(mmax)+' '+esc(unit)+'</span></div>'+
    '<div class="mapleg" style="margin-top:6px"><i class="sw" style="background:#e3e8ee;width:14px"></i><span>sem produção registrada</span><span style="margin-left:auto">'+esc(pamVarName(pamVar).toLowerCase())+' por município</span></div>';
  const LQ=lqFor(pamTipo);
  let rankTitle,rankSub,rankRows,rankHow,rankEx;
  if(pamCult){
    rankRows=rows.slice().sort((a,b)=>(b.r[4]||0)-(a.r[4]||0)).slice(0,10).map(x=>({label:x.m,value:+x.r[4]||0,disp:money(x.r[4]),color:'#A66A00'}));
    rankTitle='Municípios de maior valor: '+cultLabel(C);rankSub='10 maiores municípios produtores no recorte';
    rankHow='Ordena os municípios do recorte pelo valor da produção da cultura selecionada.';
    rankEx='O município no topo concentra a maior escala econômica da cultura: referência para localizar beneficiamento.';
  }else{
    const cv={};Object.entries(LQ.mun).forEach(([m,d])=>{if(!munMatchesFilter(m))return;d.lqs.forEach(x=>{cv[x.cultura]=(cv[x.cultura]||0)+x.valor;});});
    rankRows=Object.entries(cv).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>({label:cultLabel(k),value:v,disp:money(v),color:'#A66A00'}));
    rankTitle='Culturas de maior valor';rankSub='10 maiores cultivos por valor no recorte';
    rankHow='Ordena as culturas pelo valor de produção somado no recorte.';
    rankEx='A cultura no topo é a cadeia com maior massa econômica para priorizar.';
  }
  const share=totValAll>0?totVal/totValAll*100:0;
  const cultOpts='<option value="Total"'+(C==='Total'?' selected':'')+'>Total</option>'+
    pamCults().slice().sort((a,b)=>cultLabel(a).localeCompare(cultLabel(b),'pt')).map(c=>'<option value="'+esc(c)+'"'+(c===C?' selected':'')+'>'+esc(cultLabel(c))+'</option>').join('');
  const varOpts=PAM_VARS.map(v=>'<option value="'+v.k+'"'+(v.k===pamVar?' selected':'')+(pamNA(C,v.k)?' disabled':'')+'>'+esc(pamVarLabel(C,v.k))+(pamNA(C,v.k)?' · indisponível no Total':'')+'</option>').join('');
  const nCult=pamTipo==='all'?PAM_CULTS_BY.temp.length+PAM_CULTS_BY.perm.length:pamCults().length;
  const areaLab=pamTipo==='temp'?'hectares plantados':(pamTipo==='perm'?'hectares destinados à colheita':'hectares plantados ou destinados à colheita');
  const scopePrep=F.mun?'em '+F.mun:(F.terr?'no Território '+F.terr:'na Bahia');
  const pamTypePhrase=pamTipo==='temp'?'lavoura temporária':(pamTipo==='perm'?'lavoura permanente':'lavouras temporárias e permanentes');
  const leadRank=rankRows[0];
  let pamSummary;
  if(!rows.length||!(totVal>0)){
    pamSummary=execSummary({headline:'Sem produção registrada para o recorte',text:'Não há produção de '+esc(cultLabel(C))+' registrada nos municípios do recorte para este tipo de lavoura. Ajuste os filtros ou selecione outro cultivo.',facts:[{label:'Valor da produção',value:money(totVal)},{label:'Municípios produtores',value:fmt(nMun)}]});
  }else if(pamCult){
    pamSummary=execSummary({
      headline:cultLabel(C)+' movimenta '+money(totVal)+' '+scopePrep,
      text:'O cultivo ocupa <b>'+fmt(totArea)+' ha</b> e aparece em <b>'+fmt(nMun)+'</b> municípios do recorte. Representa '+fmt1(share)+'% do valor de '+esc(pamTypePhrase)+' no recorte ('+esc(money(totValAll))+').',
      facts:[{label:'Valor da produção',value:money(totVal)},{label:'Área',value:fmt(totArea)+' ha'},{label:'Municípios produtores',value:fmt(nMun)}]
    });
  }else{
    const leadShare=(totVal>0&&leadRank)?leadRank.value/totVal*100:0;
    pamSummary=execSummary({
      headline:leadRank?leadRank.label+' lidera a produção agrícola '+scopePrep:'Produção agrícola '+scopePrep,
      text:'A produção de '+esc(pamTypePhrase)+' soma <b>'+esc(money(totVal))+'</b> em <b>'+fmt(nMun)+'</b> municípios do recorte.'+(leadRank?' '+esc(leadRank.label)+' responde por '+esc(money(leadRank.value))+' ('+fmt1(leadShare)+'% do valor do recorte).':''),
      facts:[{label:'Valor da produção',value:money(totVal)},{label:'Cultura líder',value:leadRank?leadRank.label+' · '+money(leadRank.value):'—'},{label:'Municípios produtores',value:fmt(nMun)}]
    });
  }

  s.innerHTML='<div class="kicker">Escala e vocação produtiva</div>'+
  '<h2 class="title">Produção Agrícola Municipal (PAM)</h2>'+
  tabDesc('Mostra o valor, a área e a especialização da produção agrícola de cada município em <b>2025</b> (resultados preliminares), separando lavouras temporárias e permanentes. Para o projeto, revela as cadeias com escala e vocação para receber beneficiamento e agregação de valor, que é onde a atuação do CIMATEC Sertão tende a gerar mais resultado.')+
  pamSummary+
  '<div class="kpis">'+
    kpi({val:money(totVal),lab:(pamCult?'valor da produção de '+cultLabel(C):'valor da produção')+' · '+(pamTipo==='temp'?'lavouras temporárias':(pamTipo==='perm'?'lavouras permanentes':'temporárias + permanentes'))+' (2025)',how:'Valor total da produção agrícola no recorte em 2025 ('+PAM_TIPO_LABEL[pamTipo].toLowerCase()+')'+(pamCult?', apenas da cultura selecionada.':'.'),ex:'Na Bahia, '+PAM_TIPO_LABEL[pamTipo].toLowerCase()+' somou '+money(pamBaTotal())+' em 2025: compare o recorte com esse total para medir seu peso.'})+
    kpi({val:fmt(totArea),lab:areaLab,sfx:'ha',how:'Área somada no recorte'+(pamCult?' para a cultura selecionada.':'.'),ex:'Relaciona a escala física da produção.'})+
    kpi({val:fmt(nMun),lab:'municípios produtores',how:'Municípios com produção registrada no recorte'+(pamCult?' para a cultura selecionada.':'.'),ex:'Mostra a difusão da atividade agrícola.'})+
    (pamCult?kpi({val:fmt1(share)+'%',lab:'do valor do tipo de lavoura no recorte',how:'Participação da cultura selecionada no valor da produção do tipo de lavoura no recorte.',ex:'30% indica que quase um terço do valor vem dessa cultura.'})
      :kpi({val:fmt(nCult),lab:'culturas pesquisadas',how:'Número de cultivos com produção registrada na Bahia em 2025 ('+PAM_TIPO_LABEL[pamTipo].toLowerCase()+').',ex:'Mostra a diversidade de culturas acompanhadas.'}))+
  '</div>'+
  '<div class="grid g21" style="margin-top:16px">'+
    card({title:pamVarName(pamVar)+' · '+cultLabel(C)+selTitle(),csub:'Clique em um município para selecioná-lo',
      body:choropleth(mv,{colorFn,styleFn,clickable:true,fmt:fmt1,legendHtml,richHover:true,a11yTitle:pamVarName(pamVar)+' · '+cultLabel(C)+selTitle(),a11yFmt:v=>fmt1(v)+' '+pamUnit(C,pamVar)}),
      src:pamSrcTxt(),
      how:'Cada município é colorido pela variável escolhida ao lado, para o tipo de lavoura e o cultivo selecionados. Cinza = sem produção registrada. Clique em um município para selecioná-lo no filtro do topo e ver o detalhamento; clique de novo para desfazer.',
      ex:'Com "Mandioca" e "Valor da produção", os municípios mais escuros são os polos econômicos da cadeia da farinha.'})+
    '<div class="sidecol">'+
      '<div class="card pamctl">'+
        '<label for="pamTipoSide">Tipo de lavoura<select id="pamTipoSide">'+pamTipoOpts()+'</select></label>'+
        '<label for="pamCultSide">Cultivo<select id="pamCultSide"'+(pamTipo==='all'?' disabled':'')+'>'+cultOpts+'</select></label>'+
        '<label for="pamVarSide">Variável<select id="pamVarSide">'+varOpts+'</select></label>'+
        '<p class="csub" style="margin:4px 0 0"><b>Nota:</b> na opção Total, as variáveis Quantidade e Rendimento ficam indisponíveis porque as culturas apresentam unidades de medida distintas.'+(pamTipo==='all'?' No tipo "Total", o painel soma temporárias e permanentes e não abre por cultivo.':'')+'</p>'+
      '</div>'+
      card({title:rankTitle,csub:rankSub,body:rankRows.length?barChart(rankRows,{fmt:money}):'<div class="empty">Sem dados.</div>',src:pamSrcTxt(),how:rankHow,ex:rankEx})+
    '</div>'+
  '</div>'+
  '<div class="card tcard" style="margin-top:16px">'+
    iBtn('Produção do cultivo selecionado em cada município do recorte. Clique em uma linha para selecionar o município.','Ordene por "Valor da produção" e clique no primeiro município para ver quais culturas compõem sua renda agrícola.')+
    '<div class="thead-row"><div><h3>Produção por município · '+esc(cultLabel(C))+'</h3><p class="csub">'+esc(PAM_TIPO_LABEL[pamTipo])+' · 2025</p></div><span class="tcount">'+fmt(rows.length)+' município(s) com produção no recorte</span></div>'+
    '<div id="pamTableBox"></div>'+(pamSel?'':'<p class="mapnote">Clique em uma linha para ver o detalhamento da produção agrícola do município.</p>')+
    '<div class="viz-src">Fonte: '+esc(pamSrcTxt())+'</div>'+
  '</div>'+
  (pamSel?'<div class="card tcard" style="margin-top:16px" id="pamDetailCard">'+
    iBtn('Todas as culturas com produção registrada no município selecionado.','Um município em que mandioca e feijão respondem pela maior parte do valor tem perfil de agricultura familiar diversificada.')+
    '<div class="thead-row"><div><h3>Detalhamento da produção agrícola · '+esc(pamSel)+'</h3><p class="csub">'+esc(terrOf(pamSel)||'')+' · '+esc(PAM_TIPO_LABEL[pamTipo].toLowerCase())+'</p></div><button type="button" class="chipx" id="pamClearSel">limpar seleção ✕</button></div><div id="pamDetailBox"></div>'+
    '<div class="viz-src">Fonte: '+esc(pamSrcTxt())+'</div>'+
  '</div>':'')+
  '<div class="grid" style="margin-top:16px">'+
    card({title:'Especialização produtiva: Quociente Locacional (QL)'+(pamCult?' · '+cultLabel(C):''),
      csub:PAM_TIPO_LABEL[pamTipo]+' · '+(F.mun?('culturas em que '+F.mun+' é especializado'):(F.terr?('maiores QL no território '+F.terr):(pamCult?'municípios mais especializados na cultura':'maiores especializações municipais da Bahia'))),
      body:specializationRows(),src:pamSrcTxt()+' · Cálculo: elaboração própria.',
      how:'O Quociente Locacional (QL) compara o peso de uma cultura no valor da produção do município com o peso dela na Bahia, dentro do tipo de lavoura selecionado. QL acima de 1 = município especializado; igual a 1 = participação idêntica à do estado; abaixo de 1 = baixa concentração. A segunda coluna traz o valor da produção, que mostra se a especialização tem peso econômico.',
      ex:'QL 50 em "abacaxi" indica que a cultura pesa 50 vezes mais na economia local do que na média baiana.'})+
  '</div>';

  let baTotV=0;DATA.municipiosOficiais.forEach(m=>{const r=pamRec(m,C);if(r)baTotV+=(+r[4]||0);});
  const LQp=lqFor(pamTipo);
  const princ=m=>{const d=LQp.mun[m];if(!d)return '';const t=d.lqs.slice().sort((a,b)=>b.valor-a.valor)[0];return t?cultShort(t.cultura):'';};
  mountTable($('#pamTableBox'),{id:'pam3',rows,defSort:{k:'sh',dir:'desc'},visibleRows:7,ariaLabel:'Tabela de produção agrícola por município',
    empty:'Nenhum dado de produção para os critérios selecionados.',
    pin:x=>x.m===pamSel,rowCls:x=>x.m===pamSel?'sel':'',
    cols:[{k:'m',label:'Município',w:'22%',val:x=>x.m,html:x=>'<b>'+esc(x.m)+'</b>'},
      {k:'t',label:'Território de Identidade',w:'22%',val:x=>terrOf(x.m)||''},
      {k:'a',label:pamVarName(0)+' (ha)',w:'18%',num:true,val:x=>+x.r[0]||0,html:x=>x.r[0]==null?'—':fmt(x.r[0])},
      {k:'sh',label:'Participação na Bahia',w:'16%',num:true,val:x=>pctN(+x.r[4]||0,baTotV),html:x=>pct1(+x.r[4]||0,baTotV)},
      {k:'cp',label:'Cultura principal',w:'22%',val:x=>princ(x.m)}],
    onRow:x=>selectMun(x.m)
  });
  if(pamSel){
    const types=pamTipo==='all'?['temp','perm']:[pamTipo];
    const drows=[];types.forEach(t=>{const rec=PAM_SRC[t].data[pamSel]||{};PAM_CULTS_BY[t].forEach(c=>{const r=rec[c];if(pamHas(r))drows.push({c,t,r});});});
    const cols=[{k:'c',label:'Cultivo',w:pamTipo==='all'?'18%':'22%',val:x=>cultLabel(x.c),html:x=>'<b>'+esc(cultLabel(x.c))+'</b>'}];
    if(pamTipo==='all')cols.push({k:'t',label:'Lavoura',w:'10%',val:x=>x.t==='temp'?'Temporária':'Permanente',html:x=>x.t==='temp'?'Temporária':'Permanente'});
    mountTable($('#pamDetailBox'),{id:'pamDet',rows:drows,defSort:{k:'v4',dir:'desc'},visibleRows:7,ariaLabel:'Tabela de detalhamento da produção agrícola',
      rowCls:x=>x.c===pamCult?'sel':'',
      cols:cols.concat([0,1,2,3,4].map(k=>({k:'v'+k,label:pamVarName(k)+(k===2||k===3?'':' ('+PAM_VARS[k].u+')'),w:pamTipo==='all'?'14.4%':'15.6%',num:true,val:x=>x.r[k],
        html:x=>x.r[k]==null?'—':fmt1(x.r[k])+(k===2||k===3?' <small class="muted">'+esc(pamUnitT(x.t,x.c,k))+'</small>':'')})))
    });
    $('#pamClearSel').onclick=()=>selectMun('');
  }
  bindInfo(s);
  bindMapHover(s.querySelector('.map'),(name)=>{
    const r=pamRec(name,C);
    return '<div class="tt-mun">'+esc(name)+'</div>'+(r&&pamHas(r)?PAM_VARS.map(pv=>'<span class="tip-apl">'+esc(pamVarName(pv.k))+': <b>'+(r[pv.k]==null?'não disponível':fmt1(r[pv.k])+' '+esc(pamUnit(C,pv.k)))+'</b></span>').join(''):'<div class="tip-empty">Sem produção registrada para '+esc(cultLabel(C))+'.</div>')+
      '<div class="tt-ex" style="margin-top:8px">Clique para selecionar o município</div>';
  });
  bindMapZoom(s,{key:'pam'});
  bindMunSelect(s);
  $('#pamTipoSide').onchange=e=>setPamTipo(e.target.value);
  $('#pamCultSide').onchange=e=>{pamCult=e.target.value==='Total'?'':e.target.value;fillCultFilter();KEEPZOOM=true;renderTab('pam');KEEPZOOM=false;};
  $('#pamVarSide').onchange=e=>{pamVar=+e.target.value;KEEPZOOM=true;renderTab('pam');KEEPZOOM=false;};
}

function specializationRows(){
  const LQ=lqFor(pamTipo);
  const items=[];
  const floor=F.mun?200:1000;
  let nLow=0,nMid=0,nHigh=0;
  Object.entries(LQ.mun).forEach(([mun,d])=>{
    if(!munMatchesFilter(mun))return;
    d.lqs.forEach(x=>{
      if(pamCult&&x.cultura!==pamCult)return;
      if(!(x.valor>0))return;
      if(x.lq<1)nLow++;else if(x.lq<3)nMid++;else nHigh++;
      if(x.lq>=1&&x.valor>=floor)items.push({mun,cultura:x.cultura,lq:x.lq,valor:x.valor,share:x.share});
    });
  });
  const sb=Object.entries(LQ.st).sort((a,b)=>b[1]-a[1]);
  const top2=sb.length>1?Math.round((sb[0][1]+sb[1][1])/LQ.stT*100):100;
  const key='<div class="qlkey">'+
    '<div class="qk low"><b>QL &lt; 1</b><span>baixa concentração</span><small>'+fmt(nLow)+' no recorte · fora do gráfico</small></div>'+
    '<div class="qk ref"><b>QL = 1</b><span>participação idêntica à da Bahia</span><small>valor de referência</small></div>'+
    '<div class="qk mid"><b>QL entre 1 e 3</b><span>especializado</span><small>'+fmt(nMid)+' no recorte</small></div>'+
    '<div class="qk high"><b>QL ≥ 3</b><span>especialização forte</span><small>'+fmt(nHigh)+' no recorte</small></div>'+
  '</div>'+
  (sb.length>1?'<p class="qlnote">O gráfico mostra só especializações (QL a partir de 1) com produção de pelo menos '+(F.mun?'R$ 200 mil':'R$ 1 milhão')+'. '+esc(cultShort(sb[0][0]))+' e '+esc(cultShort(sb[1][0]).toLowerCase())+' somam '+top2+'% do valor do estado, por isso muitas culturas fora dos polos dessas duas aparecem com QL acima de 1: leia o QL junto com o valor.</p>':'');
  items.sort((a,b)=>b.lq-a.lq);
  const top=items.slice(0,14);
  if(!top.length)return key+'<div class="empty">Sem culturas especializadas (QL a partir de 1) com produção relevante no recorte.</div>';
  const maxLq=Math.max(...top.map(x=>x.lq));
  let h=key+'<div class="bars qlbars"><div class="qlrow qlhead"><span>'+(pamCult?'Município':(F.mun?'Cultura':'Cultura · Município'))+'</span><span></span><span>QL</span><span>Valor da produção</span></div>';
  top.forEach(x=>{
    const pct=Math.max(3,(x.lq/maxLq)*100);
    const strong=x.lq>=3;
    h+='<div class="qlrow" title="'+esc(x.mun)+' · '+esc(cultLabel(x.cultura))+': Quociente Locacional '+fmt1(x.lq)+'; valor da produção '+money(x.valor)+' ('+fmt1(x.share)+'% do valor do município)">'+
      '<span class="bl">'+(pamCult?esc(x.mun):esc(cultLabel(x.cultura))+(F.mun?'':' · '+esc(x.mun)))+'</span>'+
      '<span class="bar-track"><span class="bar-fill" style="width:'+pct+'%;background:'+(strong?'#A66A00':'#0865AA')+'"></span></span>'+
      '<span class="qv">'+fmt1(x.lq)+'</span><span class="qm">'+money(x.valor)+'</span></div>';
  });
  return h+'</div>';
}

/* ============================================================
   LEITURA INTERPRETATIVA (Panorama): o que investir e por quê
   ============================================================ */
const CHAIN_OPP={
 'Cacau (em amêndoa)':'amêndoas fermentadas de qualidade, nibs, chocolate e derivados',
 'Café (em grão)':'torrefação, cafés especiais e moagem',
 'Banana (cacho)':'polpas, banana-passa, chips e farinha de banana verde',
 'Coco-da-baía':'água de coco envasada, coco ralado e óleo',
 'Laranja':'sucos e polpas',
 'Manga':'polpas, manga desidratada e packing house',
 'Maracujá':'polpas, sucos e aproveitamento da casca',
 'Uva':'packing house, sucos e vinhos',
 'Sisal ou agave (fibra)':'beneficiamento da fibra, fios, cordas e artefatos',
 'Mamão':'packing house, polpas e doces',
 'Limão':'sucos, óleos essenciais e classificação',
 'Castanha de caju':'beneficiamento e torrefação da castanha',
 'Dendê (cacho de coco)':'extração de azeite de dendê',
 'Borracha (látex coagulado)':'beneficiamento do látex',
 'Palmito':'palmito em conserva',
 'Guaraná (semente)':'pó, xarope e extratos de guaraná',
 'Pimenta-do-reino':'secagem, classificação e moagem',
 'Urucum (semente)':'corantes naturais',
 'Goiaba':'polpas e goiabada',
 'Acerola':'polpas e vitamina C natural',
 'Abacate':'polpas e óleo de abacate',
 'Tangerina':'sucos e classificação de frutas',
 'Açaí':'polpas e congelados de açaí',
 'Cupuaçu':'polpas e derivados de cupuaçu',
 'Graviola':'polpas e sucos',

 'Algodão herbáceo (em caroço)':'beneficiamento de pluma, fiação e aproveitamento do caroço (óleo e torta)',
 'Cana-de-açúcar':'cachaça, rapadura, melado e açúcar mascavo',
 'Feijão (em grão)':'beneficiamento, classificação e empacotamento de grãos',
 'Mandioca':'farinha, fécula, tapioca e derivados',
 'Melancia':'polpas, sucos e comercialização de frutas classificadas',
 'Milho (em grão)':'fubá, flocos, canjica e ração animal',
 'Soja (em grão)':'esmagamento para óleo e farelo e fabricação de ração',
 'Sorgo (em grão)':'ração animal e silagem',
 'Alface':'hortaliças minimamente processadas e centrais de embalagem',
 'Cenoura':'minimamente processados, conservas e desidratados',
 'Milho verde':'pamonha, curau e milho processado congelado',
 'Tomate':'molhos, extrato, polpa e tomate seco',
 'Trigo (em grão)':'moagem e farinhas',
 'Arroz (em casca)':'beneficiamento e empacotamento de grãos',
 'Cebola':'classificação, embalagem e desidratados (flocos e pasta)',
 'Abóbora':'doces, purês e minimamente processados',
 'Mamona (baga)':'extração de óleo de rícino',
 'Alho':'descasque, pastas e desidratados',
 'Fumo (em folha)':'beneficiamento de fumo em folha',
 'Chuchu':'minimamente processados e conservas',
 'Melão':'packing house, polpas e frutas processadas',
 'Amendoim (em casca)':'torrados, pastas, paçoca e óleo',
 'Pimentão':'conservas, molhos e desidratados',
 'Repolho':'minimamente processados e conservas',
 'Batata-doce':'farinhas, chips e doces',
 'Abacaxi':'polpas, sucos, desidratados e doces',
 'Morango':'polpas, geleias e congelados',
 'Batata-inglesa':'chips, pré-fritos e fécula',
 'Inhame':'farinhas e minimamente processados'
};
const CHAIN_KW={
 'Mandioca':['mandioca','farinha de mandioca','beiju','tapioca','fecula','goma','aipim','macaxeira'],
 'Cana-de-açúcar':['cachaca','rapadura','melado','mascavo','cana'],
 'Tomate':['tomate','molho'],'Milho (em grão)':['milho','fuba','cuscuz','canjica'],'Milho verde':['pamonha','curau','milho verde'],
 'Feijão (em grão)':['feijao'],'Soja (em grão)':['soja'],'Algodão herbáceo (em caroço)':['algodao'],'Cebola':['cebola'],
 'Abacaxi':['abacaxi'],'Morango':['morango'],'Amendoim (em casca)':['amendoim','pacoca'],'Mamona (baga)':['mamona','ricino'],
 'Batata-doce':['batata doce','batata-doce'],'Batata-inglesa':['batata inglesa','batata palha','chips'],'Abóbora':['abobora','jerimum'],
 'Melancia':['melancia'],'Melão':['melao'],'Pimentão':['pimentao'],'Alho':['alho'],'Cenoura':['cenoura'],'Alface':['alface'],
 'Repolho':['repolho'],'Chuchu':['chuchu'],'Inhame':['inhame'],'Arroz (em casca)':['arroz'],'Trigo (em grão)':['trigo'],
 'Sorgo (em grão)':['sorgo'],'Fumo (em folha)':['fumo']
};
const cultShort=c=>cultLabel(c).replace(/\s*\(.*\)\s*$/,'');
const ordinal=n=>n+'º';
const pl=(n,a,b)=>fmt(n)+' '+(n===1?a:b);
function chainsFor(muns){
  // lavouras temporárias e permanentes (PAM 2025): valor ponderado pela especialização
  const L=lqFor('all');const cv={},nm={},by={};let tot=0;
  muns.forEach(m=>{const d=L.mun[m];if(!d)return;tot+=d.valorTotal||0;d.lqs.forEach(x=>{if(x.valor>0){cv[x.cultura]=(cv[x.cultura]||0)+x.valor;nm[x.cultura]=(nm[x.cultura]||0)+1;(by[x.cultura]=by[x.cultura]||[]).push([m,x.valor]);}});});
  const list=Object.keys(cv).map(c=>{
    const share=tot?cv[c]/tot:0;const lq=(L.st[c]&&L.stT)?share/(L.st[c]/L.stT):0;
    const tops=(by[c]||[]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0]);
    return {c,v:cv[c],share,lq,nm:nm[c]||0,tops,score:cv[c]*Math.min(Math.max(lq,.3),4)};
  });
  let pick=list.filter(x=>x.lq>=1&&x.share>=.01).sort((a,b)=>b.score-a.score);
  if(pick.length<3)pick=pick.concat(list.filter(x=>!pick.includes(x)).sort((a,b)=>b.v-a.v));
  return {tot,chains:pick.slice(0,3)};
}
const topsTxt=ch=>ch.tops&&ch.tops.length?'produção concentrada em '+ch.tops.map(esc).join(' e '):'';
function evidence(c,muns){
  const kws=(CHAIN_KW[c]||[norm(cultShort(c)).split(' ')[0]]).map(norm);
  const mset=new Set(muns.map(norm));
  const emps={};
  DATA.sipaf.forEach(r=>{if(!mset.has(norm(r.m)))return;const n=norm(r.p);if(kws.some(k=>n.includes(k))){(emps[r.e]=emps[r.e]||[]).push(r.p);}});
  const apls=DATA.apls.filter(a=>[a.cidade].concat(a.municipiosLista||[]).some(m=>mset.has(norm(m)))&&kws.some(k=>norm([a.produtos,a.atividade,a.especializacao].join(' ')).includes(k)));
  return {emps,apls};
}
function topShare(muns){
  const cv={};let tot=0;
  const L=lqFor('all').mun;muns.forEach(m=>{const d=L[m];if(!d)return;d.lqs.forEach(x=>{if(x.valor>0){cv[x.cultura]=(cv[x.cultura]||0)+x.valor;tot+=x.valor;}});});
  const e=Object.entries(cv).sort((a,b)=>b[1]-a[1])[0];
  return (e&&tot)?{c:e[0],share:e[1]/tot}:null;
}
const li=(h,d)=>'<li><b>'+h+'</b>'+(d?'<span class="nd">'+d+'</span>':'')+'</li>';
const pesoTxt=lq=>lq>=1.05?'pesa '+fmt1(lq)+' vezes mais que na média da Bahia':(lq>=.95?'peso igual à média da Bahia':'peso abaixo da média da Bahia');
function campiInTerr(t){return CAMPI.filter(c=>terrOf(c.mun)===t);}
function oportunidadesHtml(muns,terrObj){
  const out=[];
  if(!muns){
    const allT=[...DATA.territorioAgg].sort((a,b)=>b.ioi-a.ioi);
    allT.slice(0,3).forEach(t=>{
      const ch=chainsFor(DATA.municipiosOficiais.filter(m=>terrOf(m)===t.territorio)).chains[0];
      if(ch)out.push(li(esc(cultShort(ch.c))+' em '+esc(t.territorio)+': '+esc(CHAIN_OPP[ch.c]||'beneficiamento e agregação de valor'),
        'Índice de oportunidade '+fmt1(t.ioi)+' ('+(allT.indexOf(t)+1)+'º) · '+money(ch.v)+' em 2025 · '+topsTxt(ch)+empSuffix(ch.c,DATA.municipiosOficiais.filter(m=>terrOf(m)===t.territorio))));
    });
    const ct=[...new Set(CAMPI.filter(c=>c.nome==='CIMATEC Sertão').map(c=>terrOf(c.mun)))];
    ct.forEach(tn=>{
      const t=DATA.territorioAgg.find(x=>x.territorio===tn);if(!t)return;
      const ch=chainsFor(DATA.municipiosOficiais.filter(m=>terrOf(m)===tn)).chains[0];
      const cs=campiInTerr(tn).filter(c=>c.nome==='CIMATEC Sertão').map(c=>c.loc).join(' e ');
      if(ch)out.push(li('Território '+esc(tn)+' (campus CIMATEC Sertão '+esc(cs)+'): '+esc(cultShort(ch.c).toLowerCase())+' ('+esc(CHAIN_OPP[ch.c]||'beneficiamento')+')',
        'Principal cadeia do território, não do município-sede do campus · '+money(ch.v)+' em 2025 · '+topsTxt(ch)+' · '+pesoTxt(ch.lq)+empSuffix(ch.c,DATA.municipiosOficiais.filter(m=>terrOf(m)===tn))));
    });
    return '<ul class="nlist">'+out.join('')+'</ul>';
  }
  const {chains}=chainsFor(muns);
  chains.forEach(ch=>{
    const ne=Object.keys(evidence(ch.c,muns).emps).length;
    out.push(li(esc(cultShort(ch.c))+': '+esc(CHAIN_OPP[ch.c]||'beneficiamento e agregação de valor'),
      (ne?'Ganhar escala e mercado: '+pl(ne,'empreendimento já certifica','empreendimentos já certificam')+' derivados':'Implantar processamento local: nenhum derivado certificado')+' · '+money(ch.v)+' · '+pesoTxt(ch.lq)+(muns.length>1&&ch.tops.length?' · '+topsTxt(ch):'')+empSuffix(ch.c,muns)));
  });
  const mset=new Set(muns.map(norm));
  const apls=DATA.apls.filter(a=>[a.cidade].concat(a.municipiosLista||[]).some(m=>mset.has(norm(m))));
  const semPlano=apls.filter(a=>a.plano!=='Sim'&&macroCat(a.setor)!=='Outros setores');
  if(semPlano.length)out.push(li('Plano de desenvolvimento para '+(semPlano.length===1?'o APL '+esc(semPlano[0].nome):semPlano.length+' APLs agropecuários do recorte'),(semPlano.length===1?'Arranjo':'Arranjos')+' sem plano declarado'));
  const orgs=DATA.organicos.filter(o=>o.cidades.some(c=>mset.has(norm(c))));
  if(orgs.length)out.push(li('Marca coletiva e acesso a mercado de orgânicos','Com '+esc(orgs[0].nome)+(orgs.length>1?' e mais '+(orgs.length-1):'')));
  if(terrObj&&terrObj.ida<.5)out.push(li('Organização de produtores: apoio à formação de associações e cooperativas','Base institucional baixa ('+fmt2(terrObj.ida)+' organização por município)'));
  const cs=terrObj?campiInTerr(terrObj.territorio):[];
  if(cs.length)out.push(li('Atuação a partir de '+[...new Set(cs.map(c=>c.nome))].map(esc).join(', '),'Unidade do SENAI CIMATEC no território'));
  return '<ul class="nlist">'+out.slice(0,6).join('')+'</ul>';
}
function gargalosHtml(muns,terrObj){
  const allT=DATA.territorioAgg,out=[];
  const pc=(a,b)=>b?Math.round(a/b*100):0;
  if(!muns){
    const nZero=allT.filter(t=>!t.nAplAgro).length;
    const proc=SIPAF_EMP.filter(e=>e.prods.some(p=>tpClass(p.tp)==='processado')).length;
    const mS=new Set(SIPAF_EMP.map(e=>norm(e.mun)));
    const semSipaf=DATA.municipiosOficiais.filter(m=>!mS.has(norm(m))).length;
    const lowIda=allT.filter(t=>t.ida<.5).length;
    const semPlano=DATA.apls.filter(a=>a.plano!=='Sim').length;
    const tOrg=allT.filter(t=>t.nOrg>0).length;
    const topT=[...allT].sort((a,b)=>b.pamValor-a.pamValor)[0];
    out.push(li('Pouca agroindústria organizada',nZero+' de 27 territórios sem APL de agroindústria'));
    out.push(li('Agricultura familiar pouco formalizada',semSipaf+' de 417 municípios sem empreendimento com selo; '+pc(proc,SIPAF_EMP.length)+'% dos certificados já processam'));
    out.push(li('Produção atomizada',lowIda+' territórios com menos de uma organização para cada dois municípios'));
    out.push(li('Governança frágil dos arranjos',semPlano+' de '+DATA.apls.length+' APLs sem plano de desenvolvimento declarado'));
    out.push(li('Diferenciação incipiente','Só '+DATA.organicos.length+' associações e cooperativas de orgânicos, em '+tOrg+' territórios'));
    out.push(li('Escala concentrada no Oeste',esc(topT.territorio)+' tem '+pc(topT.pamValor,DATA.stateValorTotal)+'% do valor agrícola do estado'));
    return '<ul class="nlist">'+out.join('')+'</ul>';
  }
  const mset=new Set(muns.map(norm));
  const apls=DATA.apls.filter(a=>[a.cidade].concat(a.municipiosLista||[]).some(m=>mset.has(norm(m))));
  const nAgro=apls.filter(a=>macroCat(a.setor)==='Agroindústria').length;
  const emps=SIPAF_EMP.filter(e=>mset.has(norm(e.mun)));
  const proc=emps.filter(e=>e.prods.some(p=>tpClass(p.tp)==='processado')).length;
  const orgs=DATA.organicos.filter(o=>o.cidades.some(c=>mset.has(norm(c))));
  if(!nAgro)out.push(li('Sem agroindústria organizada',apls.length?(apls.length===1?'O único APL que alcança o recorte não é de agroindústria':'Nenhum dos '+apls.length+' APLs que alcançam o recorte é de agroindústria'):'Nenhum APL alcança o recorte'));
  if(!emps.length)out.push(li('Agricultura familiar sem selo',F.mun?'Nenhum empreendimento certificado no município':'Nenhum empreendimento certificado no território'));
  else if(proc/emps.length<.5)out.push(li('Pouco beneficiamento na agricultura familiar',proc+' de '+emps.length+' empreendimentos certificados processam'));
  if(!F.mun&&emps.length){const mS=new Set(emps.map(e=>norm(e.mun)));const sem=muns.filter(m=>!mS.has(norm(m))).length;if(sem/muns.length>=.5)out.push(li('Certificação concentrada',sem+' de '+muns.length+' municípios sem empreendimento com selo'));}
  if(terrObj&&terrObj.ida<.5)out.push(li('Produção atomizada',fmt2(terrObj.ida)+' organização por município no território'));
  const semPlano=apls.filter(a=>a.plano!=='Sim').length;
  if(semPlano)out.push(li('Governança frágil dos arranjos',semPlano+' de '+apls.length+' APLs sem plano de desenvolvimento'));
  if(!orgs.length)out.push(li('Sem diferenciação orgânica','Nenhuma associação ou cooperativa de orgânicos'));
  const ts=topShare(muns);
  if(ts&&ts.share>=.5)out.push(li('Dependência de uma cultura',esc(cultShort(ts.c))+' responde por '+Math.round(ts.share*100)+'% do valor agrícola'));
  if(muns.length>1){
    const vals=muns.map(m=>({m,v:((DATA.munPam[m]||{}).valorTotal)||0})).sort((a,b)=>b.v-a.v);
    const tot=vals.reduce((a,x)=>a+x.v,0);
    if(tot&&vals[0].v/tot>=.4)out.push(li('Produção concentrada em um município',esc(vals[0].m)+' tem '+Math.round(vals[0].v/tot*100)+'% do valor agrícola do território'));
  }
  if(F.mun){
    const vals=DATA.municipiosOficiais.map(m=>({m,v:((DATA.munPam[m]||{}).valorTotal)||0})).sort((a,b)=>b.v-a.v);
    const pos=vals.findIndex(x=>norm(x.m)===norm(F.mun))+1;
    if(pos>278)out.push(li('Escala reduzida',money(vals[pos-1].v)+' de valor agrícola, '+ordinal(pos)+' de 417 municípios'));
  }else if(terrObj&&terrObj.ioiParts.escala<30)out.push(li('Escala reduzida',money(terrObj.pamValor)+' de valor agrícola, '+ordinal(ord27(terrObj,'pamValor'))+' de 27 territórios'));
  if(!out.length)out.push(li('Sem gargalo crítico nos dados do painel','Validar em campo capacidade instalada e mercado'));
  return '<ul class="nlist">'+out.slice(0,6).join('')+'</ul>';
}
/* ============================================================
   DOWNLOADS POR ABA
   ============================================================ */
const aplRow=a=>({nome_apl:a.nome,setor_produtivo:a.setor,cnae:a.cnae,descritivo_cnae:a.atividade,origem_registro:a.origem,produtos_servicos:a.produtos,especializacao:a.especializacao,
  cidade_polo:a.cidade,territorio_polo:terrOf(a.cidade)||'',municipios_que_compoem:(a.municipiosLista||[]).join('; '),
  localidades_nao_reconhecidas:(a.municipiosNaoOficiais||[]).join('; '),status:a.status,vintage:a.vintageLabel||'s.d.',ano_referencia:a.anoReferencia??'',periodo_referencia:a.periodoReferencia||'',plano_desenvolvimento:a.plano||'não informado'});
const sipafRow=r=>({empreendimento:r.e,municipio:r.m,territorio:r.t,produto:r.p,categoria:r.tp,classe:tpClass(r.tp),unidade:r.u});
const pamLong=(muns,types)=>{types=types||(pamTipo==='all'?['temp','perm']:[pamTipo]);const out=[];types.forEach(t=>muns.forEach(m=>{const rec=PAM_SRC[t].data[m]||{};Object.keys(rec).forEach(c=>{const r=rec[c];if(!pamHas(r))return;
  out.push({municipio:m,territorio:terrOf(m)||'',tipo_lavoura:t==='temp'?'temporária':'permanente',cultivo:cultLabel(c),area_plantada_ou_destinada_ha:r[0],area_colhida_ha:r[1],quantidade_produzida:r[2],unidade_quantidade:pamUnitT(t,c,2),rendimento_medio:r[3],valor_producao_mil_reais:r[4]});});}));return out;};
const terrRow=t=>({territorio:t.territorio,ioi:t.ioi,ioi_escala:t.ioiParts.escala,ioi_densidade:t.ioiParts.densidade,ioi_verticalizacao:t.ioiParts.lacuna,ioi_diferenciacao:t.ioiParts.diferenciacao,
  ida:t.ida,n_apls:t.nApls,n_apls_agroindustria:t.nAplAgro,produtores_apl:t.aplProdutores,n_empreendimentos_sipaf:t.nSipafEmp,n_produtos_sipaf:t.nSipafProd,
  valor_pam_mil_reais:t.pamValor,area_pam_ha:t.pamArea,n_org_organicas:t.nOrg,n_municipios:t.nMunicipios});
const orgRow=o=>({organizacao:o.nome,tipo:o.tipo,municipios:o.cidades.join('; '),territorios:o.territorios.join('; '),n_membros:o.nMembros,n_produtos:o.nProdutos,produtos:o.produtos.join('; '),mecanismo:(o.mecanismo||[]).join('; '),ativo:o.ativo?'sim':'não'});
const qlRows=muns=>{const out=[];const L=lqFor(pamTipo).mun;muns.forEach(m=>{const d=L[m];if(!d)return;d.lqs.forEach(x=>out.push({municipio:m,territorio:terrOf(m)||'',cultivo:cultLabel(x.cultura),ql:x.lq,valor_mil_reais:x.valor,participacao_pct:x.share}));});return out;};
const recMuns=()=>DATA.municipiosOficiais.filter(m=>munMatchesFilter(m));

/* ============================================================
   TAB: BASE EMPRESARIAL (Receita Federal, CNPJ)
   Base: estabelecimentos ativos, CNAE principal, conceito restrito (Favro e Alves, 2020)
   agg:  [municipioIdx, cnae, natureza, porte, n]
   list: [cnpj, razão social, nome fantasia, municipioIdx, cnae, natureza, porte, ano, filial]
   ============================================================ */
let EMP=null,EMP_MUN=[];
function initEmp(){ EMP=DATA.emp;EMP_MUN=DATA.municipiosOficiais; }
let empSeg='',empCnae='',empPorte='',empNat='',empQ='';
const NAT_SHORT=['Empresário individual','Sociedade limitada','Sociedade anônima','Cooperativa','Associação ou fundação','Outras'];
const PORTE_SHORT=['Micro','Pequeno','Médio/grande'];
const EMP_ABSENT={'1011204':'Frigorífico - abate de bufalinos','1065102':'Fabricação de óleo de milho em bruto','1065103':'Fabricação de óleo de milho refinado',
  '1072402':'Fabricação de açúcar de cereais (dextrose) e de beterraba','1091100':'Fabricação de produtos de panificação','1099606':'Fabricação de adoçantes naturais e artificiais',
  '1220403':'Fabricação de filtros para cigarros','1610201':'Serrarias com desdobramento de madeira','1610202':'Serrarias sem desdobramento de madeira','1722200':'Fabricação de cartolina e papel-cartão'};
const fmtCNPJ=c=>String(c).replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,'$1.$2.$3/$4-$5');
const cnaeNome=c=>(EMP.cnae[c]||[EMP_ABSENT[c]||c])[0];
const cnaeSeg=c=>EMP.cnae[c][1];
function empPass(cnae,nat,por,opt){
  if(!opt.allSeg&&empSeg!==''&&cnaeSeg(cnae)!==+empSeg)return false;
  if(!opt.allCnae&&empCnae!==''&&cnae!==empCnae)return false;
  if(!opt.allPorte&&empPorte!==''&&por!==+empPorte)return false;
  if(!opt.allNat&&empNat!==''&&nat!==+empNat)return false;
  return true;
}
function empAggFiltered(opt={}){
  return EMP.agg.filter(r=>empPass(r[1],r[2],r[3],opt)&&(opt.allGeo||munMatchesFilter(EMP_MUN[r[0]])));
}
const sumK=rows=>rows.reduce((a,r)=>a+r[4],0);
function empHoverHtml(munName,nk){
  const i=EMP_MUN.indexOf(munOfficialByNorm[nk]);if(i<0)return '';
  const rows=empAggFiltered({allGeo:true}).filter(r=>r[0]===i);
  let h='<div class="tt-mun">'+esc(munName)+'</div>';
  if(!rows.length)return h+'<div class="muted">Nenhum estabelecimento nos filtros selecionados.</div>';
  const by={};rows.forEach(r=>{by[r[1]]=(by[r[1]]||0)+r[4];});
  h+='<div><b>'+fmt(sumK(rows))+'</b> estabelecimento(s) ativo(s)</div>';
  h+='<ul class="tt-list">'+Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([c,v])=>'<li>'+esc(cnaeNome(c))+': <b>'+fmt(v)+'</b></li>').join('')+'</ul>';
  return h;
}
function empTableMount(){
  const rows=empListFiltered();
  const LIM=1500;
  $('#empCount').textContent=fmt(rows.length)+' estabelecimento(s) no recorte'+(rows.length>LIM?' · exibindo os '+fmt(LIM)+' primeiros pela ordenação; refine a busca ou baixe o CSV':'');
  mountTable($('#empTableBox'),{id:'emp',rows,limit:LIM,defSort:{k:'razao',dir:'asc'},maxH:560,ariaLabel:'Tabela de estabelecimentos agroindustriais ativos',
    empty:'Nenhum estabelecimento encontrado para os critérios selecionados.',
    cols:[
      {k:'razao',label:'Razão social',w:'24%',val:r=>r[1],html:r=>'<b>'+esc(r[1])+'</b>'+(r[8]?' <span class="muted">(filial)</span>':'')},
      {k:'fant',label:'Nome fantasia',w:'14%',val:r=>r[2]||'',html:r=>r[2]?esc(r[2]):'<span class="muted">—</span>'},
      {k:'cnpj',label:'CNPJ',w:'14%',val:r=>r[0],html:r=>'<span class="mono nowrap">'+fmtCNPJ(r[0])+'</span>'},
      {k:'mun',label:'Município',w:'11%',val:r=>EMP_MUN[r[3]]},
      {k:'cnae',label:'Atividade econômica',w:'19%',val:r=>cnaeNome(r[4])},
      {k:'nat',label:'Natureza jurídica',w:'8%',val:r=>NAT_SHORT[r[5]]+(r[9]?' (MEI)':'')},
      {k:'porte',label:'Porte',w:'6%',val:r=>PORTE_SHORT[r[6]],sortVal:r=>r[6]},
      {k:'ano',label:'Início',w:'5%',num:true,val:r=>+r[7]}
    ]});
}
function empNotaHtml(){
  const cnt={};EMP.agg.forEach(r=>{cnt[r[1]]=(cnt[r[1]]||0)+r[4];});
  const cf=c=>c.replace(/^(\d{4})(\d)(\d{2})$/,'$1-$2/$3');
  const nome=c=>EMP.cnae[c]?EMP.cnae[c][0]:(EMP_ABSENT[c]||'');
  const tab=(codes,lab)=>'<div class="tscroll" tabindex="0" role="region" aria-label="Tabela de subclasses CNAE rolável" style="max-height:300px;margin-top:8px"><table class="dt"><colgroup><col style="width:14%"><col><col style="width:18%"></colgroup><thead><tr><th scope="col">Subclasse CNAE</th><th scope="col">'+lab+'</th><th scope="col" class="num">Estabelecimentos na Bahia</th></tr></thead><tbody>'+
    codes.map(c=>'<tr><td class="mono">'+cf(c)+'</td><td>'+esc(nome(c))+'</td><td class="num">'+(cnt[c]?fmt(cnt[c]):'<span class="muted">0</span>')+'</td></tr>').join('')+'</tbody></table></div>';
  const agroCodes=EMP.restrito;
  const agropec=Object.keys(EMP.cnae).filter(c=>/^0[123]/.test(c)).sort((a,b)=>(cnt[b]||0)-(cnt[a]||0));
  const R=EMP.resumo||{};
  return '<details class="nota"><summary>Nota metodológica: seleção e limpeza dos estabelecimentos</summary>'+
    '<p><b>Fonte.</b> Dados abertos do Cadastro Nacional da Pessoa Jurídica (CNPJ) da Receita Federal, outubro de 2026. Entram estabelecimentos (matrizes e filiais) localizados na Bahia, com situação cadastral ativa, classificados pela <b>atividade econômica principal</b>. Cada estabelecimento é contado uma vez.</p>'+
    '<p><b>Agroindústria.</b> Subclasses do <b>conceito restrito</b> de Favro e Alves (2020), que reúne as indústrias de primeira e segunda transformação da matéria-prima agropecuária, compatibilizadas com a CNAE 2.3 usada pela Receita (serrarias: 1610-2/03 a 1610-2/05). Ficam de fora as subclasses com vínculo fraco com a produção agropecuária local ou que reúnem sobretudo pontos de venda e preparo de refeições: gelo (1099-6/04), água envasada (1121-6/00), pós alimentícios (1099-6/02), outros produtos alimentícios não especificados (1099-6/99), alimentos e pratos prontos (1096-1/00), panificação industrial (1091-1/01) e padaria e confeitaria (1091-1/02).</p>'+
    '<p><b>Agropecuária, produção florestal e pesca.</b> Todas as subclasses das divisões 01, 02 e 03, exceto as atividades de apoio à agricultura e à pecuária (grupo 016), à produção florestal (0230-6/00), à pesca (0311-6/04 e 0312-4/04) e à aquicultura (0321-3/05), a criação de animais de estimação (0159-8/02), a criação de peixes ornamentais (0322-1/04) e as subclasses residuais ou pouco ligadas a cadeias agroindustriais: produção de pintos de um dia (0155-5/02), outras fibras de lavoura temporária (0112-1/99), outros produtos não madeireiros de florestas plantadas (0210-1/99) e outros cultivos da aquicultura em água doce (0322-1/99).</p>'+
    '<p><b>Limpeza: serviços de alimentação.</b> Saem os estabelecimentos cuja atividade principal é de produto alimentar frequentemente registrado por estabelecimentos de refeição (produtos de carne, sorvetes, sucos, torrefação de café, chocolates e confeitos, biscoitos e massas) <b>e</b> que têm alguma atividade secundária de serviço de alimentação (divisão 56): restaurante, lanchonete, bar, ambulante, marmitaria ou fornecimento de refeições. São, na prática, restaurantes, lanchonetes, sorveterias e cafeterias registrados como fábrica'+'. Comércio atacadista ou varejista como secundária não exclui: o pequeno produtor que vende o que fabrica continua na base.</p>'+
    '<p><b>Porte.</b> Microempreendedores individuais (MEI), empresários individuais e pequenos produtores estão incluídos. A razão social dos empresários individuais é exibida sem o número de CPF que a Receita acrescenta ao nome. O porte segue a classificação da Receita (microempresa, empresa de pequeno porte e demais, aqui tratadas como médio/grande).</p>'+
    '<p><b>Base final:</b> '+fmt(EMP.total)+' estabelecimentos.</p>'+
    '<h4 style="margin:14px 0 0;font-size:13.5px;color:var(--navy)">Agroindústria: subclasses do conceito restrito</h4>'+tab(agroCodes,'Descrição')+
    '<h4 style="margin:14px 0 0;font-size:13.5px;color:var(--navy)">Agropecuária, produção florestal e pesca: subclasses com estabelecimentos</h4>'+tab(agropec,'Descrição')+
    '<p class="muted" style="margin-top:8px">Referência: FAVRO, J.; ALVES, A. F. Delimitação conceitual da agroindústria no Brasil com base na CNAE 2.0. <i>Revista de Política Agrícola</i>, ano XXIX, n. 3, jul./ago./set. 2020. <a href="'+ARTIGO_URL+'" target="_blank" rel="noopener">Acessar o artigo ›</a></p>'+
  '</details>';
}
function empRow(r){return {cnpj:fmtCNPJ(r[0]),razao_social:r[1],nome_fantasia:r[2],municipio:EMP_MUN[r[3]],territorio:terrOf(EMP_MUN[r[3]])||'',cnae:r[4],atividade_economica:cnaeNome(r[4]),segmento:EMP.segs[cnaeSeg(r[4])],grupo:/^0[123]/.test(r[4])?'Agropecuária, produção florestal e pesca':'Agroindústria',natureza_juridica:EMP.nat[r[5]],mei:r[9]?'sim':'não',porte:EMP.porte[r[6]],ano_inicio:r[7],matriz_filial:r[8]?'filial':'matriz'};}
function empMunSegRows(){
  const o={};empAggFiltered().forEach(r=>{const m=EMP_MUN[r[0]],c=r[1],k=m+'|'+c;
    const x=o[k]=o[k]||{municipio:m,territorio:terrOf(m)||'',cnae:c,atividade_economica:cnaeNome(c),segmento:EMP.segs[cnaeSeg(c)],estabelecimentos:0,micro_e_pequeno:0,medio_e_grande:0,empresarios_individuais:0,cooperativas:0,associacoes_fundacoes:0};
    x.estabelecimentos+=r[4];if(r[3]<2)x.micro_e_pequeno+=r[4];else x.medio_e_grande+=r[4];if(r[2]===0)x.empresarios_individuais+=r[4];if(r[2]===3)x.cooperativas+=r[4];if(r[2]===4)x.associacoes_fundacoes+=r[4];});
  return Object.values(o).sort((a,b)=>a.municipio.localeCompare(b.municipio,'pt')||b.estabelecimentos-a.estabelecimentos);
}

/* ---------- cruzamento com o Panorama: cadeia agrícola -> CNAEs que a processam ---------- */
const CROP_CNAE=[
 [['cacau'],['1093701']],[['cafe'],['1081301','1081302','1082100']],
 [['cana'],['1071600','1072401','1111901','1931400']],[['mandioca'],['1063500','1065101']],
 [['milho'],['1064300','1065102','1065103']],[['soja'],['1041400','1042200']],[['algodao'],['1311100','1321900','1041400']],
 [['sisal'],['1312000','1322700']],[['arroz'],['1061901','1061902']],[['feijao','amendoim','sorgo','trigo'],['1069400','1062700']],
 [['coco'],['1031700','1033302','1041400']],[['dende'],['1041400','1042200']],[['palmito'],['1032501']],[['fumo'],['1210700','1220401','1220402','1220499']],
 [['uva'],['1031700','1033301','1033302','1112700']],[['castanha'],['1031700']],[['guarana'],['1122403']],[['mamona'],['1041400','1932200']],
 [['pimenta','urucum','alho'],['1095300']],[['tomate','cebola','batata','abobora','pepino','cenoura','repolho','alface'],['1032599','1095300']],
 [['banana','laranja','manga','maracuja','mamao','limao','abacaxi','melancia','melao','goiaba','acerola','tangerina','caju','umbu','graviola','abacate','figo','pessego','pera','maca'],['1031700','1033301','1033302']]
];
function cropCnaes(c){const n=norm(c);const hit=CROP_CNAE.find(([ks])=>ks.some(k=>n.includes(k)));return hit?hit[1]:[];}
function empForCrop(c,muns){
  const cs=new Set(cropCnaes(c));if(!cs.size)return null;
  const ms=new Set(muns.map(m=>EMP_MUN.indexOf(m)));
  let n=0,coop=0;EMP.agg.forEach(r=>{if(cs.has(r[1])&&ms.has(r[0])){n+=r[4];if(r[2]===3||r[2]===4)coop+=r[4];}});
  return {n,coop};
}
function empSuffix(c,muns){const t=empTxt(c,muns);return t?' · '+t:'';}
function empTxt(c,muns){
  const e=empForCrop(c,muns);if(!e)return '';
  if(!e.n)return 'nenhuma agroindústria ativa da cadeia (lacuna de processamento)';
  return pl(e.n,'agroindústria ativa da cadeia','agroindústrias ativas da cadeia')+(e.coop?', '+pl(e.coop,'delas cooperativa ou associação','delas cooperativas ou associações'):'');
}

const DOWNLOADS={
  sobre:()=>[
    {label:'APLs agroindustriais: base completa',file:'apls_bahia',rows:DATA.apls.map(aplRow)},
    {label:'SIPAF: produtos certificados (base completa)',file:'sipaf_produtos',rows:DATA.sipaf.map(sipafRow)},
    {label:'PAM 2025: município × cultivo, lavouras temporárias e permanentes',file:'pam_2025',rows:pamLong(DATA.municipiosOficiais,['temp','perm'])},
    {label:'Censo Agropecuário 2017: municípios × recorte (todos os temas)',file:'censo_agro_2017',rows:[].concat(...CENSO_TIPOS.map(t=>Object.keys(CENSO[t.k]).map(m=>Object.assign({municipio:m,territorio:terrOf(m)||'',recorte:t.l},censoCsv(CENSO[t.k][m])))))},
    {label:'Orgânicos: associações e cooperativas (CNPO)',file:'organicos_cnpo',rows:DATA.organicos.map(orgRow)},
    {label:'Indicadores territoriais (IOI, IDA e componentes)',file:'indicadores_territoriais',rows:DATA.territorioAgg.map(terrRow)}
  ],
  apls:()=>{const st=aplState();const cnt={};st.base.forEach(a=>new Set([a.cidade].concat(a.municipiosLista||[]).filter(Boolean)).forEach(m=>{cnt[m]=(cnt[m]||0)+1;}));
    return [{label:'Informações dos APLs exibidos',file:'apls_recorte',rows:st.disp.map(aplRow)},
      {label:'Nº de APLs por município (mapa)',file:'apls_por_municipio',rows:Object.entries(cnt).sort((a,b)=>b[1]-a[1]).map(([m,v])=>({municipio:m,territorio:terrOf(m)||'',n_apls:v}))}];},
  sipaf:()=>{const cz=[{label:'Censo Agro 2017 do recorte: todos os temas ('+CENSO_TIPOS.find(t=>t.k===censoTipo).l+')',file:'censo_agro_2017_'+censoTipo,rows:recMuns().filter(m=>censoRec(m)).map(m=>Object.assign({municipio:m,territorio:terrOf(m)||''},censoCsv(censoRec(m))))}];if(afRec==='pronamp')return cz;
    const st=sipafState();const set=new Set(st.tlist.map(e=>e.nome));
    return cz.concat([{label:'Relação de empreendimentos (SIPAF)',file:'sipaf_empreendimentos',rows:st.tlist.map(e=>({empreendimento:e.nome,municipio:e.mun,territorio:e.terr,n_produtos:e.prods.length,categorias:[...new Set(e.prods.map(p=>p.tp))].join('; ')}))},
      {label:'Produtos certificados dos empreendimentos',file:'sipaf_produtos_recorte',rows:DATA.sipaf.filter(r=>set.has(r.e)&&(!st.q||prodMatch(r,st.q))).map(sipafRow)}]);},
  pam:()=>{const C=pamC();const out=[{label:'Produção por município: '+cultLabel(C),file:'pam_'+slug(cultShortSafe(C)),rows:pamRows().map(x=>({municipio:x.m,territorio:terrOf(x.m)||'',tipo_lavoura:PAM_TIPO_LABEL[pamTipo],cultivo:cultLabel(C),area_plantada_ou_destinada_ha:x.r[0],area_colhida_ha:x.r[1],quantidade_produzida:x.r[2],unidade_quantidade:pamUnit(C,2),rendimento_medio:x.r[3],valor_producao_mil_reais:x.r[4]}))}];
    if(F.mun)out.push({label:'Detalhamento: '+F.mun,file:'pam_detalhe_'+slug(F.mun),rows:pamLong([F.mun])});
    out.push({label:'Todas as culturas do recorte (município × cultivo)',file:'pam_recorte_todas',rows:pamLong(recMuns())});
    out.push({label:'Quociente Locacional do recorte',file:'pam_ql',rows:qlRows(recMuns())});
    return out;},
  emp:()=>[{label:'Relação de estabelecimentos do recorte (pessoas jurídicas)',file:'agroindustrias_cnpj',rows:empListFiltered().map(empRow)},
    {label:'Estabelecimentos por município e atividade (inclui empresários individuais)',file:'agroindustrias_municipio_atividade',rows:empMunSegRows()}],
  panorama:()=>[{label:'Indicadores territoriais do recorte',file:'indicadores_territoriais',rows:terrAggFiltered().map(terrRow)},
    {label:'Associações e cooperativas de orgânicos do recorte',file:'organicos_cnpo',rows:organicosFiltered().map(orgRow)}]
};
const CSV_NAMES={est:'estabelecimentos',en1:'com_energia_eletrica',en0:'sem_energia_eletrica',en_na:'energia_nao_se_aplica',v:'valor_producao_mil_reais',va:'valor_producao_animal',v_gp:'valor_animais_grande_porte',v_mp:'valor_animais_medio_porte',v_av:'valor_aves',v_pq:'valor_pequenos_animais',vv:'valor_producao_vegetal',v_lp:'valor_lavouras_permanentes',v_lt:'valor_lavouras_temporarias',v_ho:'valor_horticultura',v_fl:'valor_floricultura',v_si:'valor_silvicultura',v_ex:'valor_extracao_vegetal',p:'com_producao',pa:'producao_animal',p_gp:'animais_grande_porte',p_mp:'animais_medio_porte',p_av:'aves',p_pq:'pequenos_animais',pv:'producao_vegetal',p_lp:'lavouras_permanentes',p_lt:'lavouras_temporarias',p_ho:'horticultura',p_fl:'floricultura',p_si:'silvicultura',p_ex:'extracao_vegetal',m_tr:'com_tratores',m_se:'com_semeadeiras_plantadeiras',m_co:'com_colheitadeiras',m_ad:'com_adubadeiras_distribuidoras_calcario',i:'com_irrigacao',i_got:'gotejamento',i_mic:'microaspersao',i_loc:'localizada_outros_metodos',i_inu:'inundacao',i_sul:'sulcos',i_sup:'superficie_outros_metodos',i_aut:'autopropelido_carretel_enrolador',i_piv:'pivo_central',i_asp:'aspersao_convencional',i_sub:'subsuperficial',i_mol:'molhacao'};
function censoCsv(r){const o={};Object.keys(CSV_NAMES).forEach(k=>{o[CSV_NAMES[k]]=r[k];});return o;}
function cultShortSafe(c){return c==='Total'?'total':cultShort(c);}

/* ============================================================
   FILTERS + NAV wiring
   ============================================================ */
function populateFilters(){
  const t=$('#fTerr');DATA.territoriosList.slice().sort((a,b)=>a.localeCompare(b,'pt')).forEach(x=>{const o=document.createElement('option');o.value=x;o.textContent=x;t.appendChild(o);});
  fillMunicipios();fillCultFilter();
}
function fillMunicipios(){
  const m=$('#fMun');
  m.innerHTML='<option value="">Todos os municípios</option>';
  const list=DATA.municipiosOficiais.filter(mun=>!F.terr||terrOf(mun)===F.terr).sort((a,b)=>a.localeCompare(b,'pt'));
  list.forEach(mun=>{const o=document.createElement('option');o.value=mun;o.textContent=mun;m.appendChild(o);});
  if(F.mun&&!list.includes(F.mun))F.mun='';
  m.value=F.mun;
}
function fillCultFilter(){
  const sel=$('#fCult');
  const grp=(t,l)=>'<optgroup label="'+l+'">'+PAM_CULTS_BY[t].slice().sort((a,b)=>cultLabel(a).localeCompare(cultLabel(b),'pt')).map(c=>'<option value="'+t+'|'+esc(c)+'">'+esc(cultLabel(c))+'</option>').join('')+'</optgroup>';
  sel.innerHTML='<option value="">Total</option>'+grp('temp','Lavouras temporárias')+grp('perm','Lavouras permanentes');
  sel.value=pamCult?pamTipo+'|'+pamCult:'';
}
function activeFilterItems(){
  const items=[];
  if(F.terr)items.push({kind:'terr',label:'Território',value:F.terr});
  if(F.mun)items.push({kind:'mun',label:'Município',value:F.mun});
  if(F.item)items.push({kind:'item',label:'Itens/Produtos',value:F.item});
  if(pamCult)items.push({kind:'pamCult',label:'Cultura',value:cultLabel(pamCult)});
  if(aplStatus!=='todos')items.push({kind:'aplStatus',label:'Status do APL',value:APL_STATUS_LABEL[aplStatus]||aplStatus});
  if(aplActivity)items.push({kind:'aplActivity',label:'Atividade do APL',value:aplActivity});
  if(sipafCls)items.push({kind:'sipafCls',label:'Classe SIPAF',value:sipafCls});
  if(sipafCat)items.push({kind:'sipafCat',label:'Cadeia SIPAF',value:sipafCat});
  if(empCnae)items.push({kind:'empCnae',label:'Atividade (CNAE)',value:(EMP&&EMP.cnae&&EMP.cnae[empCnae])?EMP.cnae[empCnae][0]:empCnae});
  if(empPorte!=='')items.push({kind:'empPorte',label:'Porte',value:(EMP&&EMP.porte&&EMP.porte[+empPorte])||empPorte});
  if(empNat!=='')items.push({kind:'empNat',label:'Natureza jurídica',value:(EMP&&EMP.nat&&EMP.nat[+empNat])||empNat});
  if(empQ)items.push({kind:'empQ',label:'Busca',value:empQ});
  return items;
}
function removeFilter(kind){
  if(kind==='terr'){F.terr='';F.mun='';PREV_TERR='';$('#fTerr').value='';fillMunicipios();$('#fMun').value='';}
  else if(kind==='mun'){F.mun='';PREV_TERR='';fillMunicipios();$('#fMun').value='';}
  else if(kind==='item'){F.item='';$('#fItem').value='';aplSel=null;sipafOpen=null;}
  else if(kind==='pamCult'){pamCult='';$('#fCult').value='';}
  else if(kind==='aplStatus'){aplStatus='todos';}
  else if(kind==='aplActivity'){aplActivity='';}
  else if(kind==='sipafCls'){sipafCls='';}
  else if(kind==='sipafCat'){sipafCat='';}
  else if(kind==='empCnae'){empCnae='';}
  else if(kind==='empPorte'){empPorte='';}
  else if(kind==='empNat'){empNat='';}
  else if(kind==='empQ'){empQ='';if($('#empSearch'))$('#empSearch').value='';}
  KEEPZOOM=true;rerenderCurrent();KEEPZOOM=false;
}
function updateContext(){
  const c=$('#fContext');
  if(F.mun)c.innerHTML='Exibindo: <b>'+esc(F.mun)+'</b> <span style="opacity:.7">('+esc(terrOf(F.mun)||'—')+')</span>';
  else if(F.terr)c.innerHTML='Exibindo: <b>'+esc(F.terr)+'</b>';
  else c.innerHTML='Exibindo: <b>toda a Bahia</b>';
  const items=activeFilterItems();
  const clear=$('#fClear');if(clear)clear.disabled=!items.length;
  const bar=$('#activeFilters');if(!bar)return;
  if(!items.length){bar.hidden=true;bar.innerHTML='';return;}
  bar.hidden=false;
  bar.innerHTML=items.map(it=>'<button type="button" class="filter-chip" data-remove="'+it.kind+'" aria-label="Remover filtro '+esc(it.label)+': '+esc(it.value)+'">'+esc(it.label)+': <b>'+esc(it.value)+'</b><span class="chip-x" aria-hidden="true">×</span></button>').join('');
  $$('[data-remove]',bar).forEach(b=>b.onclick=()=>removeFilter(b.dataset.remove));
}
const RENDER={sobre:renderSobre,panorama:renderPanorama,apls:renderApls,sipaf:renderSipaf,pam:renderPam,emp:renderEmp};
function renderTab(tab){TT.style.display='none';RENDER[tab]();mountDownload(tab);writeHash();updateContext();}
/* estado no endereço: permite enviar o link de um recorte e recarregar sem perdê-lo */
function writeHash(){
  const q=new URLSearchParams();
  if(F.terr)q.set('terr',F.terr);if(F.mun)q.set('mun',F.mun);if(F.item)q.set('item',F.item);
  if(current==='sipaf'){q.set('rec',afRec);q.set('tema',afTema);}
  if(current==='pam'){q.set('tipo',pamTipo);if(pamCult)q.set('cult',pamCult);}
  if(current==='apls'&&aplStatus!=='todos')q.set('aplstatus',aplStatus);
  const h='#'+current+(q.toString()?'?'+q.toString():'');
  if(location.hash!==h)try{history.replaceState(null,'',h);}catch(e){}
}
function readHash(){
  const h=decodeURIComponent(location.hash.slice(1));if(!h)return null;
  const k=h.indexOf('?'),tab=k<0?h:h.slice(0,k),q=new URLSearchParams(k<0?'':h.slice(k+1));
  if(!RENDER[tab])return null;
  const terr=q.get('terr')||'',mun=q.get('mun')||'';
  if(terr&&DATA.territoriosList.includes(terr))F.terr=terr;
  if(mun&&DATA.municipiosOficiais.includes(mun)){F.mun=mun;F.terr=terrOf(mun)||F.terr;}
  F.item=q.get('item')||'';
  const t=q.get('tipo');if(tab==='pam'&&(t==='temp'||t==='perm'||t==='all'))pamTipo=t;
  const qc=q.get('cult')||'';pamCult=tab==='pam'?(CULT_LABEL[qc]||qc):'';
  const st=q.get('aplstatus');
  aplStatus=(tab==='apls'&&(st==='consolidado'||st==='historico'||st==='proposta'))?st:'todos';
  if(tab==='sipaf'){
    const rec=q.get('rec'), recForTema=rec==='pronamp'?'pronamp':(rec==='af'?'af':afRec);
    const tema=q.get('tema');afTema=tema&&afTemas(recForTema).some(([k])=>k===tema)?tema:'est';
  }
  return {tab,rec:q.get('rec')};
}
let current='sobre';
function rerenderCurrent(){renderTab(current);}
function clearAll(){
  F.terr='';F.mun='';F.item='';
  aplActivity='';aplSel=null;aplStatus='todos';sipafOpen=null;sipafCat='';sipafCls='';pamCult='';pamVar=4;PREV_TERR='';empSeg='';empCnae='';empPorte='';empNat='';empQ='';panOpen=null;
  $('#fTerr').value='';fillMunicipios();$('#fMun').value='';
  $('#fItem').value='';$('#fCult').value='';fillCultFilter();
  updateContext();rerenderCurrent();
}

/* ============================================================
   v12 · atualizações sobre a v10
   ============================================================ */
const pctN=(a,b)=>b?a/b*100:0;
const f1=v=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1});
const pct1=(a,b)=>f1(pctN(a,b))+'%';
const scopeEm=()=>F.mun?'em '+F.mun:(F.terr?'no Território '+F.terr:'na Bahia');
const ARTIGO_URL='https://rpa.sede.embrapa.br/RPA/article/download/1534/pdf/3394';
let afRec='tot';
let panOpen=null;   // Panorama: território expandido na tabela

/* ---------- mecanização (Censo Agropecuário 2017) ---------- */
function mecS(muns,tip){return (!F.mun&&!F.terr)?CENSO_BA[tip]:censoSum(muns,tip);}
function mecOportunidade(muns){
  const all=!muns;const ms=muns||DATA.municipiosOficiais;
  const A=mecS(ms,'af'),P=mecS(ms,'pronamp'),T=mecS(ms,'tot');
  const pa=pctN(A.m_tr||0,A.m_est||0),pp=pctN(P.m_tr||0,P.m_est||0),pt=pctN(T.m_tr||0,T.m_est||0);
  let sit='';
  if(F.mun)sit=pt>=MEC_BA?'Município já mecanizado: '+f1(pt)+'% dos estabelecimentos têm trator, acima da média baiana ('+f1(MEC_BA)+'%). ':'Município ainda pouco mecanizado: '+f1(pt)+'% dos estabelecimentos têm trator, abaixo da média baiana ('+f1(MEC_BA)+'%). ';
  else if(!all){const low=ms.filter(m=>{const r=censoRec(m,'tot');return r&&pctN(r.m_tr||0,r.m_est||0)<MEC_BA;}).length;sit=low+' de '+ms.length+' municípios estão abaixo da média baiana de mecanização ('+f1(MEC_BA)+'% dos estabelecimentos com trator). ';}
  return [
    li('Oportunidade de mecanização',sit+'Fonte: Censo Agropecuário 2017.'),
    li('Médio produtor rural: '+f1(pp)+'% com trator','Perfil indicado: trator de média potência, semeadeira-adubadora e pulverizador de barras · '+fmt(P.m_tr||0)+' de '+fmt(P.m_est||0)+' estabelecimentos'),
    li('Agricultura familiar: '+f1(pa)+'% com trator','Perfil indicado: trator compacto, roçadeira ou cultivador e reboque agrícola, com uso compartilhado por associações e cooperativas · '+fmt(A.m_tr||0)+' de '+fmt(A.m_est||0)+' estabelecimentos')
  ].join('');
}
function mecDesafio(muns){
  const T=mecS(muns||DATA.municipiosOficiais,'tot');const pt=pctN(T.m_tr||0,T.m_est||0);
  return li((F.mun||F.terr)&&pt>=MEC_BA?'Mecanização acima da média baiana':'Baixa mecanização',f1(pt)+'% dos estabelecimentos rurais têm trator ('+fmt(T.m_tr||0)+' de '+fmt(T.m_est||0)+')'+((F.mun||F.terr)?'; média da Bahia: '+f1(MEC_BA)+'%':''));
}

/* ============================================================
   ABA PANORAMA & OPORTUNIDADES
   ============================================================ */
/* organizações de orgânicos: base do componente Diferenciação (15% do IOI) */
function orgBlock(){
  const orgs=organicosFiltered();
  return '<details class="blk" id="orgBlk"'+(ORG_OPEN?' open':'')+'><summary><h3>Associações e cooperativas de orgânicos</h3><span class="bsub">Base do componente Diferenciação (15% do índice) · '+pl(orgs.length,'organização no recorte','organizações no recorte')+'</span></summary>'+
    iBtn('Organizações coletivas (associações e cooperativas) do Cadastro Nacional de Produtores Orgânicos (CNPO). Produtores individuais ficam de fora. O número delas por território compõe a nota de Diferenciação do Índice de Oportunidade de Investimento.','Um território sem nenhuma organização de orgânicos recebe zero nesse componente.')+
    '<div class="bbody"><div id="orgTableBox"></div><div class="viz-src">Fonte: '+esc(SRC.org)+'</div></div></details>';
}
function mountOrgTable(){
  const box=$('#orgTableBox');if(!box)return;
    mountTable(box,{id:'org',rows:organicosFiltered(),defSort:{k:'np',dir:'desc'},maxH:420,ariaLabel:'Tabela de associações e cooperativas de orgânicos',empty:'Nenhuma associação ou cooperativa de orgânicos no recorte.',
    cols:[{k:'nome',label:'Organização',w:'30%',val:o=>o.nome,html:o=>'<b>'+esc(o.nome)+'</b>'},
      {k:'tipo',label:'Tipo',w:'12%',val:o=>o.tipo},
      {k:'mun',label:'Municípios / Território',w:'22%',val:o=>o.cidades.join('; '),html:o=>esc(o.cidades.join(', '))+'<span class="sub2">'+esc(o.territorios.join(', '))+'</span>'},
      {k:'np',label:'Produtos',w:'9%',num:true,val:o=>o.nProdutos},
      {k:'prod',label:'Principais produtos',w:'27%',val:o=>o.produtos.join(', '),html:o=>{const p=o.produtos.filter(x=>x&&x!=='-');return esc(p.slice(0,5).join(', '))+(p.length>5?' <span class="muted">+'+(p.length-5)+'</span>':'');}}]});
}
let ORG_OPEN=false;
function renderPanorama(){
  const s=$('#panorama');
  const allT=DATA.territorioAgg;
  let scope,muns=null,terrObj=null;
  if(F.mun){scope=F.mun;muns=[munOfficialByNorm[norm(F.mun)]||F.mun];terrObj=allT.find(t=>t.territorio===terrOf(F.mun));}
  else if(F.terr){scope='Território '+F.terr;muns=DATA.municipiosOficiais.filter(m=>terrOf(m)===F.terr);terrObj=allT.find(t=>t.territorio===F.terr);}
  else scope='Bahia';
  const op=oportunidadesHtml(muns,terrObj).replace(/<\/ul>$/,mecOportunidade(muns)+'</ul>');
  const de=gargalosHtml(muns,terrObj).replace(/<\/ul>$/,mecDesafio(muns)+'</ul>');
  const rank=[...allT].sort((a,b)=>b.ioi-a.ioi);
  const trows=allT.filter(t=>terrMatchesFilter(t.territorio));
  const selT=F.mun?terrOf(F.mun):(F.terr||null);
  if(selT&&panOpen!==selT)panOpen=selT;
  if(panOpen&&!trows.some(t=>t.territorio===panOpen))panOpen=null;
  const munsOf=t=>DATA.municipiosOficiais.filter(m=>terrOf(m)===t).sort((a,b)=>a.localeCompare(b,'pt'));
  const ioiMap={};DATA.municipiosOficiais.forEach(m=>{const o=allT.find(x=>x.territorio===terrOf(m));if(o)ioiMap[norm(m)]=o.ioi;});
  let panSummary;
  if(terrObj){
    const pos=rank.indexOf(terrObj)+1;
    const dims=Object.keys(IOI_W).slice().sort((a,b)=>terrObj.ioiParts[b]-terrObj.ioiParts[a]);
    const strong=dims.slice(0,2).map(k=>IOI_DIM[k].toLowerCase()).join(' e ');
    const weakest=dims[dims.length-1];
    const scopeName=F.mun||('Território '+terrObj.territorio);
    panSummary=execSummary({
      headline:scopeName+' ocupa '+pos+'º lugar em oportunidade de investimento',
      text:'O IOI de <b>'+fmt1(terrObj.ioi)+'</b> é sustentado por '+esc(strong)+', enquanto '+esc(IOI_DIM[weakest].toLowerCase())+' ('+terrObj.ioiParts[weakest]+'/100) limita a nota. O valor agrícola do território é de '+esc(money(terrObj.pamValor))+'.',
      facts:[{label:'IOI (0–100)',value:fmt1(terrObj.ioi)+' · '+pos+'º de 27'},{label:'IDA',value:fmt2(terrObj.ida)+' org./município'},{label:'Valor agrícola (PAM 2025)',value:money(terrObj.pamValor)}]
    });
  }else{
    const top3=rank.slice(0,3),totalVal=allT.reduce((s,t)=>s+t.pamValor,0);
    const top3Share=totalVal?top3.reduce((s,t)=>s+t.pamValor,0)/totalVal*100:0;
    const noAgro=allT.filter(t=>!t.nAplAgro).length;
    panSummary=execSummary({
      headline:top3[0].territorio+' lidera o IOI; '+top3[1].territorio+' e '+top3[2].territorio+' completam o top 3',
      text:'Os três primeiros territórios alcançam <b>'+fmt1(top3[0].ioi)+'</b>, <b>'+fmt1(top3[1].ioi)+'</b> e <b>'+fmt1(top3[2].ioi)+'</b> pontos e concentram '+fmt1(top3Share)+'% do valor agrícola estadual. '+noAgro+' dos 27 territórios não têm APL de agroindústria com polo local.',
      facts:[{label:'1º no IOI',value:top3[0].territorio+' · '+fmt1(top3[0].ioi)},{label:'Valor agrícola estadual',value:money(totalVal)},{label:'Sem APL de agroindústria',value:noAgro+' de 27 territórios'}]
    });
  }
  s.innerHTML='<div class="kicker">Diagnóstico integrado</div>'+
  '<h2 class="title">Panorama &amp; Oportunidades</h2>'+
  '<div class="kicker" style="color:#7A5100;margin:14px 0 2px">'+esc(F.mun||F.terr||'Bahia')+'</div>'+
  panSummary+
  '<div class="grid g2">'+
    '<details class="blk" open><summary><h3>Oportunidades</h3></summary>'+iBtn('Gerado a partir dos dados do painel e atualizado a cada filtro: cadeias de maior valor da produção (PAM 2025) ponderado pela especialização, cruzadas com produtos certificados da agricultura familiar, arranjos produtivos, orgânicos, agroindústrias ativas (CNPJ), mecanização (Censo Agropecuário 2017) e unidades do SENAI CIMATEC.','Filtre um território para ver as oportunidades específicas dele.','Como esta leitura é feita')+'<div class="bbody">'+op+'</div></details>'+
    '<details class="blk" open><summary><h3>Desafios</h3></summary>'+iBtn('O que as bases do painel mostram como limitação para o recorte selecionado.','')+'<div class="bbody">'+de+'</div></details>'+
  '</div>'+
  '<p class="nfoot">Priorização inicial. As cadeias indicadas consideram lavouras temporárias e permanentes de 2025; a pecuária não entra nessa seleção. O índice de oportunidade usa o valor das lavouras temporárias e permanentes.</p>'+
  '<div class="card" style="margin-top:16px">'+iBtn('Cada município recebe a cor do Índice de Oportunidade de Investimento do seu território (0 a 100; quanto mais escuro, maior). As linhas grossas delimitam os 27 Territórios de Identidade; o território selecionado no filtro aparece com contorno ainda mais forte. Clique em um município para selecioná-lo.','Territórios escuros no Oeste e no Sertão do São Francisco combinam escala produtiva e pouca agroindústria organizada.')+
    '<h3>Índice de Oportunidade de Investimento por território'+selTitle()+'</h3>'+
    '<div class="panmap">'+choropleth(ioiMap,{ramp:SEQ,fmt:f1,legNums:true,legEnd:'índice do território (0 a 100)',pins:CAMPI,a11yTitle:'Índice de Oportunidade de Investimento por território'+selTitle(),a11yUnit:'pontos',
      styleFn:nk=>(F.terr&&munTerr[nk]===F.terr)?{keep:true}:null,
      tipFn:(nk,v,name)=>{const o=allT.find(x=>x.territorio===munTerr[nk]);return esc(name)+' · Território '+esc(munTerr[nk]||'')+': índice '+(o?f1(o.ioi)+' ('+(rank.indexOf(o)+1)+'º de 27)':'—');}})+'</div>'+
    interpIOI()+
    '<div class="viz-src">Fonte: '+esc(SRC.comp)+'</div></div>'+
  '<div class="grid g2" style="margin-top:16px">'+
    card({title:'Oportunidade de Verticalização',csub:'Leitura do componente do índice',body:interpLacuna(),src:SRC.comp,
      how:'Quanto da produção agrícola do território não é processada em arranjos locais (0 a 100). Nota alta = produção relevante saindo sem beneficiamento.',ex:'Filtre um território para ver por que ele tem nota alta ou baixa.'})+
    card({title:'Densidade Institucional',csub:'Organizações produtivas por município',body:interpIDA(),src:SRC.comp,
      how:'Soma de APLs, empreendimentos com selo da agricultura familiar e organizações de orgânicos, dividida pelo número de municípios do território.',ex:'Acima de 1, há com quem articular projetos; abaixo de 0,5, é preciso organizar os produtores antes.'})+
  '</div>'+
  '<div class="card tcard" style="margin-top:16px">'+
    iBtn('Uma linha por Território de Identidade. Clique no cabeçalho para ordenar e na linha para ver os municípios; clique em um município para selecioná-lo.','Ordene pela Oportunidade de Verticalização para achar territórios com escala e pouca agroindústria.')+
    '<div class="thead-row"><div><h3>Índices por território</h3><p class="csub">Clique em um território para ver seus municípios</p></div><span class="tcount">'+fmt(trows.length)+' território(s)</span></div>'+
    '<div id="panTableBox"></div>'+
    '<div class="viz-src">Fonte: '+esc(SRC.comp)+'</div>'+
  '</div>'+
  orgBlock()+
  '<details class="metod"><summary>Notas metodológicas e siglas</summary>'+
    methodologyNotes()+
    '<div class="pill-note"><b>Observação técnica:</b> os índices usam normalização mínimo–máximo entre os 27 territórios e escala logarítmica no valor da produção. São ferramentas de <b>priorização relativa</b>, não medidas absolutas.</div>'+
    '<div class="gloss"><h3>Siglas</h3><dl>'+GLOSS.map(g=>'<div><dt>'+g[0]+'</dt><dd>'+g[1]+'</dd></div>').join('')+'</dl></div>'+
  '</details>';
  const panOpts={id:'panIdx',rows:trows,defSort:{k:'ioi',dir:'desc'},maxH:560,ariaLabel:'Tabela de índices por Território de Identidade',
    rowCls:t=>(t.territorio===panOpen?'open ':'')+(t.territorio===selT?'sel':''),
    onRow:t=>{panOpen=(panOpen===t.territorio)?null:t.territorio;mountTable($('#panTableBox'),panOpts);},
    after:t=>t.territorio!==panOpen?'':'<div class="xdetail"><div class="xd-h">'+munsOf(t.territorio).length+' municípios · clique para selecionar</div><div class="tagrow">'+
      munsOf(t.territorio).map(m=>'<button type="button" class="tag munchip'+(F.mun===m?' on':'')+'" data-mun="'+esc(m)+'">'+esc(m)+'</button>').join('')+'</div></div>',
    cols:[{k:'t',label:'Território de Identidade',w:'26%',val:t=>t.territorio,html:t=>'<span class="chev">'+(t.territorio===panOpen?'▾':'▸')+'</span><b>'+esc(t.territorio)+'</b>'},
      {k:'n',label:'Municípios',w:'10%',num:true,val:t=>t.nMunicipios,html:t=>fmt(t.nMunicipios)},
      {k:'ioi',label:'Índice de Oportunidade de Investimento (0 a 100)',w:'18%',num:true,val:t=>t.ioi,html:t=>'<b>'+f1(t.ioi)+'</b>'},
      {k:'pos',label:'Posição',w:'10%',num:true,val:t=>rank.indexOf(t)+1,html:t=>(rank.indexOf(t)+1)+'/27'},
      {k:'lac',label:'Oportunidade de Verticalização (0 a 100)',w:'18%',num:true,val:t=>t.ioiParts.lacuna,html:t=>fmt(t.ioiParts.lacuna)},
      {k:'ida',label:'Densidade Institucional (organizações por município)',w:'18%',num:true,val:t=>t.ida,html:t=>fmt2(t.ida)}]};
  mountTable($('#panTableBox'),panOpts);
  $('#panTableBox').onclick=ev=>{const b=ev.target.closest('[data-mun]');if(b){ev.stopPropagation();selectMun(b.dataset.mun);}};
  bindInfo(s);bindMapZoom(s,{key:'panorama'});bindMunSelect(s);
  const ob=$('#orgBlk');if(ob){if(ob.open)mountOrgTable();ob.addEventListener('toggle',()=>{ORG_OPEN=ob.open;if(ob.open)mountOrgTable();});}
}

/* ============================================================
   ABA AGRICULTURA FAMILIAR E MÉDIO PRODUTOR RURAL
   Recorte (Total | Agricultura familiar | PRONAMP) no menu lateral;
   cada tema em bloco que abre e fecha, com Mapa e Tabela também retráteis.
   ============================================================ */
const AF_TEMAS=[['est','Estabelecimentos'],['prod','Produção'],['cert','Certificação'],['mec','Mecanização'],['ene','Energia elétrica'],['irr','Irrigação']];
const AF_TEMA_DESC={
  est:'Quantos estabelecimentos rurais existem no recorte e como se distribuem pelos municípios.',
  prod:'Valor da produção vegetal e animal, por tipo de atividade.',
  cert:'Empreendimentos com selo SIPAF, produtos certificados e classes de cadeia.',
  mec:'Tratores, semeadeiras, colhedoras e outras máquinas nos estabelecimentos.',
  ene:'Acesso à energia elétrica nos estabelecimentos rurais.',
  irr:'Estabelecimentos que irrigam e os métodos utilizados.'
};
let afTema='est';
const AF_SUB={};          // estado aberto/fechado de Mapa e Tabela, por tema
const CV={};              // variável selecionada por tema
function subDet(tema,part,title,body){
  const key=tema+'_'+part;const open=AF_SUB[key]!==false;
  return '<details class="subd" data-sk="'+key+'"'+(open?' open':'')+'><summary>'+title+'</summary><div class="subbody">'+body+'</div></details>';
}

/* ============================================================
   ABA ESTABELECIMENTOS AGROINDUSTRIAIS (CNPJ)
   ============================================================ */
const cnaeFmt=c=>String(c).replace(/^(\d{4})(\d)(\d{2})$/,'$1-$2/$3');
function empListFiltered(){
  const q=norm(empQ);
  return EMP.list.filter(r=>empPass(r[4],r[5],r[6],{})&&munMatchesFilter(EMP_MUN[r[3]])&&
    (!q||norm(r[1]+' '+r[2]+' '+r[0]+' '+cnaeNome(r[4])+' '+cnaeFmt(r[4])+' '+EMP_MUN[r[3]]).includes(q)));
}
function renderEmp(){
  const s=$('#emp');
  empSeg='';
  const cnN={};empAggFiltered({allCnae:true}).forEach(r=>{cnN[r[1]]=(cnN[r[1]]||0)+r[4];});
  if(empCnae!==''&&!cnN[empCnae])empCnae='';
  const poN={};empAggFiltered({allPorte:true}).forEach(r=>{poN[r[3]]=(poN[r[3]]||0)+r[4];});
  const naN={};empAggFiltered({allNat:true}).forEach(r=>{naN[r[2]]=(naN[r[2]]||0)+r[4];});
  const opt=(v,l,n,cur)=>'<option value="'+esc(v)+'"'+(String(v)===String(cur)?' selected':'')+'>'+esc(l)+' ('+fmt(n)+')</option>';
  const sel=(id,lab,allLab,opts)=>'<div class="inlsel"><label for="'+id+'">'+esc(lab)+'</label><select id="'+id+'"><option value="">'+esc(allLab)+'</option>'+opts+'</select></div>';
  const filters='<div class="empfilters e3">'+
    sel('empCnaeSel','Atividade econômica (CNAE)','Todas as atividades',Object.entries(cnN).sort((a,b)=>a[0].localeCompare(b[0])).map(([c,n])=>opt(c,cnaeFmt(c)+' · '+cnaeNome(c),n,empCnae)).join(''))+
    sel('empPorteSel','Porte','Todos os portes',EMP.porte.map((l,i)=>poN[i]?opt(i,l,poN[i],empPorte):'').join(''))+
    sel('empNatSel','Natureza jurídica','Todas as naturezas',EMP.nat.map((l,i)=>naN[i]?opt(i,l,naN[i],empNat):'').join(''))+
  '</div>';
  const rows=empAggFiltered();
  const tot=sumK(rows);
  const mp=rows.filter(r=>r[3]<2).reduce((a,r)=>a+r[4],0);
  const ei=rows.filter(r=>r[2]===0).reduce((a,r)=>a+r[4],0);
  const pc=(a,b)=>b?Math.round(a/b*100):0;
  const byMun={};empAggFiltered({allGeo:true}).forEach(r=>{const nk=norm(EMP_MUN[r[0]]);byMun[nk]=(byMun[nk]||0)+r[4];});
  const mx=Math.max(1,...Object.values(byMun));
  const logColor=v=>{if(v<=0)return '#f2f4f8';const t=Math.log(1+v)/Math.log(1+mx);return SEQ[Math.min(SEQ.length-1,1+Math.floor(t*(SEQ.length-1.0001)))];};
  const legSteps=[1,10,100,1000].filter(v=>v<mx).concat([mx]);
  const legendHtml='<div class="mapleg"><span class="lg"><i class="dot" style="background:#f2f4f8;border:1px solid #cfd8e3"></i>nenhum</span>'+
    legSteps.map(v=>'<span class="lg"><i class="dot" style="background:'+logColor(v)+'"></i>'+(v===mx?fmt(v)+' (máx.)':fmt(v))+'</span>').join('')+'<span style="margin-left:auto">nº de estabelecimentos (escala logarítmica)</span></div>';
  const cnK={};rows.forEach(r=>{cnK[r[1]]=(cnK[r[1]]||0)+r[4];});
  const topRows=Object.entries(cnK).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([c,v])=>({key:c,label:cnaeNome(c),value:v,active:c===empCnae,color:c===empCnae?'#A66A00':'#164194',tip:cnaeFmt(c)+' · '+cnaeNome(c)+': '+fmt(v)+' · clique para filtrar'}));
  const anyF=empCnae!==''||empPorte!==''||empNat!=='';
  const SRC_CNPJ=SRC.cnpj;
  const leadAct=topRows[0];
  let empSummary;
  if(!tot){
    empSummary=execSummary({headline:'Nenhum estabelecimento agroindustrial ativo no recorte',text:'Nenhum CNPJ atende simultaneamente aos filtros atuais. Remova um chip de filtro ou ajuste a atividade, o porte ou a natureza jurídica para ampliar a busca.',facts:[{label:'Estabelecimentos ativos',value:'0'}]});
  }else{
    empSummary=execSummary({
      headline:fmt(tot)+' estabelecimentos agroindustriais ativos '+scopeEm(),
      text:'<b>'+pc(mp,tot)+'%</b> são de micro ou pequeno porte ('+fmt(mp)+' estabelecimentos). A atividade com mais estabelecimentos no recorte é <b>'+esc(leadAct.label)+'</b>, com '+fmt(leadAct.value)+'.',
      facts:[{label:'Ativos no recorte',value:fmt(tot)},{label:'Micro e pequeno porte',value:pc(mp,tot)+'%'},{label:'Atividade líder',value:leadAct.label+' · '+fmt(leadAct.value)}]
    });
  }
  s.innerHTML='<div class="kicker">Estabelecimentos agroindustriais</div>'+
  '<h2 class="title">Agroindústrias</h2>'+
  tabDesc('Estabelecimentos <b>ativos</b> no Cadastro Nacional da Pessoa Jurídica (CNPJ), em <b>outubro de 2026</b>, da Receita Federal cuja atividade está na delimitação de agroindústria.',
    'Entram os estabelecimentos cuja atividade econômica principal está no conceito restrito de agroindústria de Favro e Alves (2020) ou nas divisões 01 a 03 da CNAE (agropecuária, produção florestal e pesca), já sem os serviços de alimentação registrados como fábrica. MEIs e pequenos produtores estão incluídos. Os critérios estão na nota metodológica ao final da aba.',
    'Em Feira de Santana, filtrar "Fabricação de laticínios" mostra quantas indústrias de laticínios estão instaladas no município e quais são.','Sobre esta aba')+
  empSummary+
  filters+
  (anyF?'<div class="selbanner">Filtros da aba aplicados. <button type="button" class="chipx" id="empClear">limpar filtros da aba ✕</button></div>':'')+
  '<div class="kpis k2">'+
    kpi({val:fmt(tot),lab:'estabelecimentos',how:'Estabelecimentos (matrizes e filiais) com situação cadastral ativa e atividade principal agroindustrial, no recorte e nos filtros selecionados.',ex:'Um município com muitas agroindústrias tem base empresarial para absorver tecnologia e matéria-prima local.'})+
    kpi({val:pc(mp,tot)+'%',lab:'micro e pequeno porte',abs:fmt(mp)+' estabelecimentos',how:'Participação das microempresas e empresas de pequeno porte, segundo a classificação da Receita Federal. Inclui o empresário individual e o microempreendedor individual (MEI).',ex:'Participação alta indica agroindústria de base pequena, próxima da produção familiar, com espaço para capacitação, boas práticas e acesso a mercado.'})+
  '</div>'+
  '<div class="grid g21" style="margin-top:16px">'+
    card({title:'Onde estão as agroindústrias'+selTitle(),csub:'Estabelecimentos ativos por município',
      body:choropleth(byMun,{colorFn:v=>logColor(v),richHover:true,legendHtml,pins:CAMPI,clickable:true,a11yTitle:'Agroindústrias ativas por município'+selTitle(),a11yUnit:'estabelecimentos'})+
        '<p class="mapnote">Clique em um município para filtrar a aba; clique de novo para desfazer.</p>',
      src:SRC_CNPJ,
      how:'A cor indica quantos estabelecimentos ativos o município tem nos filtros selecionados. A escala é logarítmica (cada faixa vale cerca de dez vezes a anterior) para que os municípios do interior não sumam diante de Salvador e Feira de Santana. Passe o mouse para ver as atividades mais frequentes.',
      ex:'Um município do Sertão em azul médio já tem um núcleo agroindustrial a fortalecer.'})+
    card({title:'Top 10 estabelecimentos por atividade '+scopeEm(),csub:'Clique em uma barra para filtrar',
      body:'<div id="empTopBox">'+barChartLong(topRows,{clickable:true})+'</div>',src:SRC_CNPJ,
      how:'As 10 atividades econômicas (subclasses da CNAE) com mais estabelecimentos no recorte e nos filtros selecionados.',
      ex:'Se fabricação de farinha de mandioca aparece entre as primeiras em um território do Sertão, a mandioca já tem beneficiamento local.'})+
  '</div>'+
  '<div class="card tcard" style="margin-top:16px">'+
    iBtn('Todos os estabelecimentos do recorte, inclusive empresários individuais e microempreendedores individuais (MEI). Para esses, a razão social exibida omite o número de CPF que a Receita Federal acrescenta ao nome. Clique no cabeçalho para ordenar.','Busque "cooperativa", "laticínio" ou o nome de um município para localizar parceiros potenciais.')+
    '<div class="thead-row"><div><h3>Relação de Estabelecimentos</h3><p class="csub" id="empCount"></p></div>'+
      '<div class="inlsrch"><input id="empSearch" type="search" placeholder="Buscar razão social, nome fantasia, CNPJ, atividade ou município" value="'+esc(empQ)+'" autocomplete="off"></div></div>'+
    '<div id="empTableBox"></div>'+
    '<div class="viz-src">Fonte: '+esc(SRC_CNPJ)+'</div>'+
  '</div>'+
  '<div class="card" style="margin-top:16px">'+empNotaHtml()+'</div>';
  empTableMount();
  bindInfo(s);
  bindMapHover(s.querySelector('.map'),empHoverHtml);
  bindMapZoom(s,{key:'emp'});
  bindMunSelect(s);
  const rr=()=>{KEEPZOOM=true;renderTab('emp');KEEPZOOM=false;};
  $('#empCnaeSel').onchange=e=>{empCnae=e.target.value;rr();};
  $('#empPorteSel').onchange=e=>{empPorte=e.target.value;rr();};
  $('#empNatSel').onchange=e=>{empNat=e.target.value;rr();};
  $$('#empTopBox .lbar.clk',s).forEach(b=>b.onclick=()=>{const k=b.dataset.key;empCnae=(empCnae===k)?'':k;rr();});
  const cl=$('#empClear');if(cl)cl.onclick=()=>{empCnae='';empPorte='';empNat='';rr();};
  let t=null;$('#empSearch').addEventListener('input',e=>{clearTimeout(t);t=setTimeout(()=>{empQ=e.target.value.trim();empTableMount();updateContext();},220);});
}

/* ---------- navegação ---------- */


/* ============================================================
   v13 · Agricultura familiar e médio produtor rural
   ============================================================ */
const AF_DESCS={
  af:'Define-se <b>agricultura familiar</b> como o estabelecimento que atende aos critérios da Lei nº 11.326/2006: área de até quatro módulos fiscais, mão de obra predominantemente da própria família, parte mínima da renda vinda do próprio estabelecimento e gestão familiar. A partir de dados do <b>Censo Agropecuário 2017</b>, esta seção mostra quantos são, o que produzem, onde já há certificação (Selo de Identificação da Participação da Agricultura Familiar - SIPAF) e em que condições trabalham (mecanização, energia elétrica e irrigação).',
  pronamp:'Define-se <b>médio produtor rural</b> como o estabelecimento que não se enquadra na agricultura familiar e atende aos critérios do Programa Nacional de Apoio ao Médio Produtor Rural (PRONAMP); isto é, com ao menos 80% da renda proveniente da atividade agropecuária e faturamento anual de até R$ 3,5 mi. A partir de dados do <b>Censo Agropecuário 2017</b>, esta seção mostra quantos são, o que produzem e em que condições trabalham (mecanização, energia elétrica e irrigação).'};
const AF_NAME={af:'Agricultura familiar',pronamp:'Médio produtor rural'};
const SRC_CENSO_CURTA='Instituto Brasileiro de Geografia e Estatística (IBGE), Censo Agropecuário 2017';
const NOTA_X='<p class="cnote2"><b>Nota:</b> valores marcados como X foram desidentificados pelo IBGE, que omite informações para proteger o sigilo estatístico dos informantes (Lei nº 5.534/1968).</p>';
let ESTSORT='desc';
afRec='af';
function afTemas(rec){return AF_TEMAS.filter(([k])=>k!=='cert'||rec==='af');}
function renderSipaf(){
  const s=$('#sipaf');
  censoTipo=afRec;
  const allAf=!F.mun&&!F.terr;
  const munsAf=DATA.municipiosOficiais.filter(m=>munMatchesFilter(m));
  const SAf=allAf?CENSO_BA[afRec]:censoSum(munsAf,afRec);
  const STotAf=allAf?CENSO_BA.tot:censoSum(munsAf,'tot');
  const afEst=Number(SAf.est)||0,afTotEst=Number(STotAf.est)||0;
  const afShare=afTotEst?afEst/afTotEst*100:0;
  const afTrac=afEst?((Number(SAf.m_tr)||0)/afEst*100):0;
  const afScope=allAf?'na Bahia':(F.mun?'em '+F.mun:'no Território '+F.terr);
  let afSummary;
  if(!afEst){
    afSummary=execSummary({headline:'Sem dados do Censo para o recorte',text:'Não há registro do Censo Agropecuário 2017 para este recorte. O painel não imputa valores ausentes; escolha outro município ou território.'});
  }else{
    const who=afRec==='af'?'A agricultura familiar':'O médio produtor rural (PRONAMP)';
    afSummary=execSummary({
      headline:who+' reúne '+fmt(afEst)+' estabelecimentos '+afScope,
      text:'Esses estabelecimentos representam <b>'+fmt1(afShare)+'%</b> do total de estabelecimentos rurais do recorte. A mecanização ainda é limitada: <b>'+fmt1(afTrac)+'%</b> dos estabelecimentos do recorte têm trator.',
      facts:[{label:'Estabelecimentos',value:fmt(afEst)},{label:'Participação no total rural',value:fmt1(afShare)+'%'},{label:'Com trator',value:fmt1(afTrac)+'%'}]
    });
  }
  const temas=afTemas(afRec);
  if(!temas.some(([k])=>k===afTema))afTema=temas[0][0];
  const activeLabel=(temas.find(([k])=>k===afTema)||temas[0])[1];
  const afTabs='<div class="af-tabs" role="tablist" aria-label="Temas de '+esc(AF_NAME[afRec])+'">'+
    temas.map(([k,l])=>'<button type="button" role="tab" id="afTab_'+k+'" aria-controls="afD_'+k+'" aria-selected="'+(k===afTema)+'" tabindex="'+(k===afTema?'0':'-1')+'" data-af-tema="'+k+'"'+(k===afTema?' class="active"':'')+'>'+esc(l)+'</button>').join('')+
  '</div>';
  s.innerHTML='<div class="kicker">Base produtiva familiar e médio produtor rural</div>'+
    '<h2 class="title">'+(afRec==='af'?'Agricultura Familiar':'Médio Produtor Rural (PRONAMP)')+'</h2>'+
    tabDesc(AF_DESCS[afRec])+
    afSummary+afTabs+
    '<section class="card af-panel" role="tabpanel" id="afD_'+afTema+'" aria-labelledby="afTab_'+afTema+'" data-t="'+afTema+'">'+
      '<div class="af-panel-head"><h3>'+esc(activeLabel)+'</h3><p class="csub">'+esc(AF_TEMA_DESC[afTema]||'')+'</p></div>'+
      '<div class="bbody" id="afT_'+afTema+'"></div>'+
    '</section>';
  $$('.af-tabs button',s).forEach(b=>b.onclick=()=>gotoTema(b.dataset.afTema));
  $$('.af-tabs',s).forEach(list=>list.addEventListener('keydown',ev=>{
    const tabs=$$('[role="tab"]',list),i=tabs.indexOf(document.activeElement);if(i<0)return;
    let n=-1;
    if(ev.key==='ArrowRight'||ev.key==='ArrowDown')n=(i+1)%tabs.length;
    else if(ev.key==='ArrowLeft'||ev.key==='ArrowUp')n=(i-1+tabs.length)%tabs.length;
    else if(ev.key==='Home')n=0;else if(ev.key==='End')n=tabs.length-1;
    if(n>=0){ev.preventDefault();const k=tabs[n].dataset.afTema;gotoTema(k);setTimeout(()=>{const b=$('#afTab_'+k);if(b)b.focus();},40);}
  }));
  afFill(afTema);
  bindInfo(s);
}
function afFill(k){
  const box=$('#afT_'+k);if(!box)return;
  if(k==='cert'){
    box.innerHTML='<div class="certsearch"><label for="certQ">Itens/Produtos</label><input id="certQ" type="search" placeholder="Ex.: cacau, mel, umbu, leite..." value="'+esc(F.item)+'" autocomplete="off"></div><div id="afCertIn"></div>';
    renderCert($('#afCertIn'));bindInfo(box);
    let tm=null;$('#certQ').addEventListener('input',e=>{clearTimeout(tm);tm=setTimeout(()=>{F.item=e.target.value.trim();$('#fItem').value=F.item;sipafOpen=null;KEEPZOOM=true;renderCert($('#afCertIn'));bindInfo($('#afCertIn'));KEEPZOOM=false;updateContext();},220);});
  }else renderCensoTema(box,k);
}
function renderCensoTema(box,tema){
  censoTema=tema;
  const T=CENSO_TEMAS[tema];
  if(!CV[tema]||!T.vars.some(v=>v[0]===CV[tema]))CV[tema]=T.def;
  censoVar=CV[tema];
  const lab=AF_NAME[censoTipo]+' · 2017';
  const all=!F.mun&&!F.terr;
  const muns=DATA.municipiosOficiais.filter(m=>munMatchesFilter(m));
  const S=all?CENSO_BA[censoTipo]:censoSum(muns);
  const est=S.est||0;
  const rows=muns.map(m=>({m,t:terrOf(m)||'',r:censoRec(m)})).filter(x=>x.r&&x.r.est>0);
  const isVal=T.kind==='val';
  const mapVal=r=>{const x=cget(r,censoVar);if(x==null)return null;return isVal||censoVar==='est'?x:(r.est?x/r.est*100:0);};
  const mapFmt=isVal?money:(censoVar==='est'?fmt:fmtPct);
  const mapLab=isVal?'valor da produção: '+varLabel(censoVar).toLowerCase():(censoVar==='est'?'nº de estabelecimentos rurais':'estabelecimentos com '+varLabel(censoVar).toLowerCase().replace(/^com /,'')+' (%)');
  const mv={},status={};DATA.municipiosOficiais.forEach(m=>{const nk=norm(m),r=censoRec(m);
    if(!r){status[nk]='aus';return;}const v=mapVal(r);if(v==null){status[nk]='x';return;}mv[nk]=v;status[nk]=v>0?'ok':'zero';});
  const vals=Object.values(mv).filter(v=>v>0),mmax=Math.max(1,...vals);
  const colorFn=(v,max,nk)=>status[nk]==='ok'?rampColor(v,mmax,SEQ_G):(status[nk]==='zero'?'#FFF9E8':'#d9dde3');
  const nX=Object.values(status).filter(x=>x==='x').length;
  const legendHtml='<div class="mapleg"><span class="num">0</span>'+SEQ_G.map(c=>'<i class="sw" style="background:'+c+'"></i>').join('')+'<span class="num">'+mapFmt(mmax)+'</span><span style="margin-left:auto">'+esc(mapLab)+'</span></div>'+
    '<div class="mapleg" style="margin-top:6px"><i class="sw nd" style="width:14px"></i><span>sem dado'+(nX?' ou valor desidentificado pelo IBGE (X)':'')+'</span></div>';
  // painel lateral
  let side;
  if(tema==='est'){
    const share=all?pctN(est,CENSO_BA.tot.est):pctN(est,CENSO_BA[censoTipo].est);
    const shareLab=all?'do total de estabelecimentos rurais da Bahia':'dos estabelecimentos de '+AF_NAME[censoTipo].toLowerCase()+' da Bahia';
    const list=rows.slice().sort((a,b)=>ESTSORT==='desc'?b.r.est-a.r.est:a.r.est-b.r.est).map(x=>({label:x.m,value:x.r.est,color:'#0c8570'}));
    side='<div class="card estside">'+iBtn('Total de estabelecimentos do recorte, participação no total da Bahia e todos os municípios do recorte ordenados pelo número de estabelecimentos. Use o botão Qtd. estabelecimentos para inverter a ordem.','')+
      '<div class="minik2" style="margin-top:2px"><div><b>'+fmt(est)+'</b><span>estabelecimentos rurais</span></div><div><b>'+f1(share)+'%</b><span>'+esc(shareLab)+'</span></div></div>'+
      '<h3>Estabelecimentos por município</h3><p class="csub">'+lab+'</p>'+
      '<div class="viz-body"><div class="estlist"><div class="esthead"><span>Município</span><button type="button" class="estsort" title="Inverter a ordem">Qtd. estabelecimentos '+(ESTSORT==='desc'?'▼':'▲')+'</button></div>'+
        (list.length?barChart(list,{fmt:fmt}):'<div class="empty">Sem dados.</div>')+'</div></div>'+
      '<div class="viz-src">Fonte: '+esc(SRC.censo)+'</div></div>';
  }else{
    let vs=T.vars;
    if(tema==='prod'||tema==='irr')vs=vs.filter(v=>v[2]===null);
    const base=isVal?(S.v||0):(tema==='irr'?(S.i||0):est);
    const mk=([k,l])=>{const x=cget(S,k)||0;return {key:k,label:l,value:x,pctw:base?x/base*100:0,disp:isVal?money(x):fmt(x),small:pctS(x,base),active:k===censoVar,
      color:k==='en0'?'#B42318':'#0C8570',tip:l+': '+(isVal?money(x):fmt(x))+' ('+pctS(x,base)+') · clique para destacar no mapa e na tabela'};};
    const br=vs.map(mk);
    let note='';
    if(isVal)note=NOTA_X;
    else if(tema==='ene')note='<p class="cnote"><b>Observação:</b> "Não se aplica" reúne produtores sem área, para os quais o IBGE não investiga a energia elétrica.</p>';
    else if(tema==='irr')note='<p class="cnote">Um estabelecimento pode usar mais de um método. Percentuais em relação aos estabelecimentos que irrigam.</p>';
    const title=tema==='prod'?'Valor da produção: vegetal e animal':(tema==='irr'?'Estabelecimentos que irrigam, por método':T.barsTitle);
    side=card({title,csub:isVal?lab:lab+' · nº de estabelecimentos, % do total',body:barChartLong(br,{clickable:true})+note,src:isVal?SRC_CENSO_CURTA:SRC.censo,
      how:(isVal?'Valor da produção em mil reais, separado em produção vegetal e animal.':'Cada barra conta estabelecimentos; um mesmo estabelecimento pode aparecer em mais de uma categoria.')+' A barra vai de 0 a 100% do total. Clique em uma barra para destacá-la no mapa e na tabela.',ex:''});
  }
  const mapTitle=tema==='est'?'Distribuição dos Estabelecimentos Rurais':(isVal?'Produção · '+varLabel(censoVar)+' (R$)':T.l+' · '+varLabel(censoVar)+' (%)');
  const mapCard=card({title:mapTitle+selTitle(),csub:lab,
      body:choropleth(mv,{colorFn,clickable:true,legendHtml,a11yTitle:mapTitle+selTitle(),a11yFmt:v=>mapFmt(v),tipFn:(nk,v,name)=>esc(name)+': '+(status[nk]==='aus'?'sem dado no Censo':(status[nk]==='x'?'valor desidentificado pelo IBGE (X)':mapFmt(v)))})+
        '<p class="cnote"><b>Nota:</b> municípios em cinza não apresentam dado para o indicador.</p>',src:isVal?SRC_CENSO_CURTA:SRC.censo,
      how:'A cor indica o valor do indicador no município. Clique em uma barra do gráfico ao lado para trocar o indicador do mapa; clique em um município para selecioná-lo.',ex:''});
  let html=subDet(tema,'map','Mapa','<div class="grid g21">'+mapCard+side+'</div>');
  if(tema!=='est'){
    html+=subDet(tema,'tab','Tabela','<div class="card tcard">'+
      iBtn('Indicadores do tema para cada município do recorte. Clique em uma linha para selecionar o município.','')+
      '<div class="thead-row"><div><h3>'+esc(T.l)+' por município</h3><p class="csub">'+lab+'</p></div><span class="tcount">'+fmt(rows.length)+' município(s)</span></div>'+
      '<div class="ctab"></div>'+(isVal?NOTA_X:'')+
      '<div class="viz-src">Fonte: '+esc(isVal?SRC_CENSO_CURTA:SRC.censo)+'</div></div>');
  }
  box.innerHTML=html;
  if(tema!=='est'){
    const show=(x,k,f)=>{const v=cget(x.r,k);return v==null?'<span class="muted">X</span>':f(v);};
    const wide=tema==='prod';
    const cols=[{k:'m',label:'Município',w:wide?'150px':'18%',val:x=>x.m,html:x=>'<b>'+esc(x.m)+'</b>'},
      {k:'t',label:'Território de Identidade',w:wide?'150px':'18%',val:x=>x.t},
      {k:'est',label:'Estabelecimentos rurais',w:wide?'100px':'12%',num:true,val:x=>x.r.est,html:x=>fmt(x.r.est)}];
    let defK='ind';
    if(wide){
      defK='c_v';
      [['p','Com produção',fmt],['v','Valor total',money],['vv','Produção vegetal',money],['v_lp','Lavouras permanentes',money],['v_lt','Lavouras temporárias',money],['v_ho','Horticultura',money],['v_ex','Extração vegetal',money],['v_si','Silvicultura',money],['v_fl','Floricultura',money],
       ['va','Produção animal',money],['v_gp','Animais de grande porte',money],['v_mp','Animais de médio porte',money],['v_av','Aves',money],['v_pq','Pequenos animais',money]]
        .forEach(([k,l,f])=>cols.push({k:'c_'+k,label:l,w:'96px',num:true,val:x=>cget(x.r,k),html:x=>(k===censoVar?'<b>':'')+show(x,k,f)+(k===censoVar?'</b>':'')}));
    }else{
      cols.push({k:'ind',label:'▸ '+mapLab.charAt(0).toUpperCase()+mapLab.slice(1),w:'16%',num:true,val:x=>mapVal(x.r),html:x=>{const v=mapVal(x.r);return '<b>'+(v==null?'X':mapFmt(v))+'</b>';}});
      let tc;
      if(tema==='irr')tc=[['i','Com irrigação'],['g_loc','Localizada'],['g_sup','Por superfície'],['g_asp','Por aspersão'],['g_out','Outros métodos']];
      else tc=T.vars.map(([k,l])=>[k,l]);
      tc=tc.filter(c=>c[0]!==censoVar);
      const w=(36/tc.length).toFixed(1)+'%';
      tc.forEach(([k,l])=>cols.push({k:'c_'+k,label:l,w,num:true,val:x=>cget(x.r,k),html:x=>show(x,k,fmt)}));
    }
    const tbox=$('.ctab',box);
    mountTable(tbox,{id:'censo13_'+tema+'_'+censoTipo+'_'+censoVar,rows,defSort:{k:defK,dir:'desc'},maxH:520,ariaLabel:'Tabela do Censo Agropecuário 2017 — '+tema,
      rowCls:x=>F.mun===x.m?'sel':'',cols,onRow:x=>selectMun(x.m)});
    if(wide){const t=$('table.dt',tbox);if(t)t.classList.add('wide');}
  }
  bindMapZoom(box,{key:'censo_'+tema});
  bindMunSelect(box);
  bindInfo(box);
  $$('details.subd',box).forEach(d=>d.addEventListener('toggle',()=>{AF_SUB[d.dataset.sk]=d.open;}));
  const rr=()=>{KEEPZOOM=true;renderCensoTema(box,tema);KEEPZOOM=false;};
  $$('.lbar.clk',box).forEach(b=>b.onclick=()=>{const k=b.dataset.key;CV[tema]=(CV[tema]===k)?T.def:k;rr();});
  const es=$('.estsort',box);if(es)es.onclick=()=>{ESTSORT=ESTSORT==='desc'?'asc':'desc';rr();};
}

/* ---------- navegação (grupo Agricultura familiar e médio produtor rural) ---------- */
function updateNav(){
  $$('#nav button[data-tab]').forEach(b=>{
    const on=b.dataset.tab===current&&(current!=='sipaf'||b.dataset.rec===afRec);
    b.classList.toggle('active',on);
    if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  const g=$('#navAF');g.classList.toggle('child-active',current==='sipaf');
  $$('#nav .navsub2').forEach(d=>{
    if(current==='sipaf'&&d.dataset.rec===afRec){
      d.innerHTML=afTemas(afRec).map(([k,l])=>'<button type="button" data-goto="'+k+'"'+(k===afTema?' class="active" aria-current="true"':'')+'>'+l+'</button>').join('');
      $$('button',d).forEach(b=>b.onclick=()=>gotoTema(b.dataset.goto));
    }else d.innerHTML='';
  });
}
function setAFOpen(v){const g=$('#navAF'),sub=$('#navAFsub');sub.hidden=!v;g.classList.toggle('open',v);g.setAttribute('aria-expanded',v?'true':'false');}
function gotoTema(k){
  if(!afTemas(afRec).some(([t])=>t===k))return;
  afTema=k;
  if(current==='sipaf'){
    KEEPZOOM=true;renderTab('sipaf');KEEPZOOM=false;updateNav();
    setTimeout(()=>{const d=$('#afD_'+k);if(d){const y=d.getBoundingClientRect().top+window.scrollY-110;const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;window.scrollTo({top:y,behavior:reduced?'instant':'smooth'});}},60);
    return;
  }
  switchTab('sipaf',afRec);
}
let tabRequest=0;
const TAB_LABEL={sobre:'Visão geral',panorama:'Panorama',pam:'Produção Agrícola',apls:'Arranjos Produtivos Locais',sipaf:'Agricultura Familiar',emp:'Agroindústrias'};
function updateDatasetMeta(){
  const m=window.ECData.manifest,el=$('#datasetMeta');if(!m||!el)return;
  el.innerHTML='Dados <b>'+esc(m.datasetVersion)+'</b> · snapshot '+esc(m.generatedAt)+' · '+(window.ECData.integrityAvailable()?'SHA-256 conferido no carregamento':'SHA-256 disponível no manifesto')+' · <a href="data/manifest.json" target="_blank" rel="noopener">manifesto e checksums ↗</a>';
}
function showBootError(err){
  document.body.classList.add('app-ready');
  const s=$('#sobre');s.classList.add('active');s.setAttribute('aria-busy','false');
  s.innerHTML=statePanel('error','Não foi possível carregar o painel.',friendlyLoadError(err),'<button type="button" class="state-btn primary" id="retryBoot">Tentar novamente</button>');
  const b=$('#retryBoot');if(b)b.onclick=()=>location.reload();
}
function showTabError(tab,err){
  const sec=$('#'+tab);if(!sec)return;
  sec.setAttribute('aria-busy','false');
  sec.innerHTML=statePanel('error','Não foi possível carregar os dados desta seção.',friendlyLoadError(err),'<button type="button" class="state-btn primary" data-retry-tab="'+tab+'">Tentar novamente</button>');
  const b=$('[data-retry-tab]',sec);if(b)b.onclick=()=>switchTab(tab,tab==='sipaf'?afRec:undefined);
}
async function switchTab(tab,rec){
  if(!RENDER[tab])return;
  const req=++tabRequest;
  current=tab;if(tab==='sipaf'&&rec)afRec=rec;
  setAFOpen(tab==='sipaf');
  $$('main > section').forEach(sec=>sec.classList.toggle('active',sec.id===tab));
  $('#filterbar').style.display=(tab==='sobre')?'none':'block';
  $('#fItemWrap').style.display=(tab==='apls')?'':'none';
  $('#fCultWrap').style.display=(tab==='pam')?'':'none';
  updateNav();
  const sec=$('#'+tab);
  const already=window.ECData.manifest?await window.ECData.isTabReady(tab):false;
  if(req!==tabRequest)return;
  if(!already){
    sec.setAttribute('aria-busy','true');
    sec.innerHTML=statePanel('loading','Carregando '+(TAB_LABEL[tab]||tab)+'…','Buscando somente as camadas de dados necessárias para esta seção.');
    window.scrollTo({top:0,left:0,behavior:'instant'});
    try{
      await window.ECData.ensureTab(tab);
    }catch(err){
      if(req!==tabRequest)return;
      showTabError(tab,err);return;
    }
    if(req!==tabRequest)return;
  }
  sec.setAttribute('aria-busy','false');
  renderTab(tab);
  updateDatasetMeta();
  window.scrollTo({top:0,left:0,behavior:'instant'});
}
async function init(){
  bindGlossary();
  bindStatus();
  bindReportDialogs();
  document.addEventListener('change',ev=>{
    const sel=ev.target&&ev.target.closest?ev.target.closest('select[data-map-select]'):null;if(!sel)return;
    const name=sel.value;
    if(!name){if(F.mun)selectMun('');}
    else if(!F.mun||norm(F.mun)!==norm(name))selectMun(name);
  });
  try{
    await window.ECData.ensureLayers(['core']);
  }catch(err){
    showBootError(err);return;
  }
  populateFilters();updateContext();updateNav();updateDatasetMeta();
  $$('#nav button[data-tab]').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab,b.dataset.rec));
  $('#navAF').onclick=()=>setAFOpen($('#navAFsub').hidden);
  $('#fTerr').onchange=e=>{F.terr=e.target.value;if(F.mun&&terrOf(F.mun)!==F.terr)F.mun='';fillMunicipios();updateContext();rerenderCurrent();};
  $('#fMun').onchange=e=>{PREV_TERR='';F.mun=e.target.value;if(F.mun){const t=terrOf(F.mun);if(t){F.terr=t;$('#fTerr').value=t;fillMunicipios();}}updateContext();rerenderCurrent();};
  let tmr=null;
  $('#fItem').addEventListener('input',e=>{clearTimeout(tmr);tmr=setTimeout(()=>{F.item=e.target.value.trim();aplSel=null;KEEPZOOM=true;rerenderCurrent();KEEPZOOM=false;},220);});
  $('#fCult').onchange=e=>{const v=e.target.value;if(v){const k=v.indexOf('|');pamTipo=v.slice(0,k);pamCult=v.slice(k+1);}else pamCult='';
    if(pamNA(pamC(),pamVar))pamVar=4;KEEPZOOM=true;rerenderCurrent();KEEPZOOM=false;};
  $('#fClear').onclick=clearAll;
  const st=readHash();
  if(st){
    $('#fTerr').value=F.terr;fillMunicipios();$('#fMun').value=F.mun;$('#fItem').value=F.item;fillCultFilter();updateContext();
    await switchTab(st.tab,st.rec==='pronamp'?'pronamp':(st.rec==='af'?'af':undefined));
  }else await switchTab('sobre');
  bindEsc();
  document.body.classList.add('app-ready');
}
/* Esc: fecha menus e dicas; desfaz a seleção ativa (município, depois seleções internas da aba) */
function bindEsc(){
  document.addEventListener('keydown',ev=>{
    if(ev.key!=='Escape')return;
    const open=$$('.dlbox.open');TT.style.display='none';
    if(open.length){open.forEach(x=>x.classList.remove('open'));return;}
    if(document.activeElement&&/^(INPUT|SELECT)$/.test(document.activeElement.tagName)){document.activeElement.blur();return;}
    if(F.mun){selectMun('');return;}
    const any=aplActivity||aplStatus!=='todos'||sipafCat||sipafCls||empCnae||empPorte||empNat||(current==='panorama'&&panOpen);
    if(!any)return;
    aplActivity='';aplStatus='todos';sipafCat='';sipafCls='';sipafOpen=null;empCnae='';empPorte='';empNat='';panOpen=null;
    KEEPZOOM=true;rerenderCurrent();KEEPZOOM=false;
  });
}

window.ECData.onLayer('core',initCore);
window.ECData.onLayer('geo',initGeo);
window.ECData.onLayer('pam',initPam);
window.ECData.onLayer('sipaf',initSipaf);
window.ECData.onLayer('censo',initCenso);
window.ECData.onLayer('emp-core',initEmp);
document.addEventListener('DOMContentLoaded',init);

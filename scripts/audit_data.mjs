#!/usr/bin/env node
/**
 * Auditoria leve do snapshot embutido em index.html.
 * Uso: node scripts/audit_data.mjs [--strict]
 *
 * Não altera arquivos. Verifica contagens, somas e inconsistências conhecidas
 * documentadas em docs/DADOS_E_ORIGENS.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const match = html.match(/<script>const DATA=(\{.*?\});\s*<\/script>/s);
if (!match) throw new Error('Objeto DATA não encontrado em index.html');
const D = JSON.parse(match[1]);

const norm = s => String(s ?? '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const sum = (arr, fn) => arr.reduce((acc, x) => acc + (Number(fn(x)) || 0), 0);
const uniq = arr => new Set(arr).size;
const countBy = (arr, fn) => arr.reduce((acc, x) => { const k = fn(x); acc[k] = (acc[k] || 0) + 1; return acc; }, {});

const checks = [];
const check = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });

// --- Cobertura oficial -------------------------------------------------------
const official = new Set(D.municipiosOficiais.map(norm));
const aplMuns = new Set();
for (const a of D.apls) {
  for (const m of a.municipiosLista || []) aplMuns.add(m);
  if (a.cidade) aplMuns.add(a.cidade);
}
const aplUnknown = [...aplMuns].filter(m => !official.has(norm(m)));
const censoMissing = D.municipiosOficiais.filter(m => !D.censo.t.tot[m]);

check('UF-417', D.municipiosOficiais.length === 417, `${D.municipiosOficiais.length} municípios oficiais`);
check('TERR-27', D.territoriosList.length === 27, `${D.territoriosList.length} territórios`);

// --- APL ---------------------------------------------------------------------
const aplByOrigin = countBy(D.apls, a => a.origem || '(vazio)');
const aplWithPlan = D.apls.filter(a => String(a.plano || '').toLowerCase().startsWith('sim')).length;
const aplWithPole = D.apls.filter(a => a.cidade).length;
const aplProposals = D.apls.filter(a => /proposta/i.test(a.origem || ''));
const aplAggregate = D.territorioAgg.reduce((s, t) => s + t.nApls, 0);
check('APL-TOTAL', D.apls.length === 91, `${D.apls.length} APLs; ${aplWithPole} com polo; ${aplAggregate} somados por polo`);
check('APL-ORIGENS', D.apls.length === Object.values(aplByOrigin).reduce((a, b) => a + b, 0), JSON.stringify(aplByOrigin));
check('APL-PROPOSTA', aplProposals.length === 1, aplProposals.map(a => `${a.nome} (${a.cidade || 'sem município'})`).join('; '));
check('APL-MUN-OFICIAL', aplUnknown.length === 0, aplUnknown.length ? `Não oficiais: ${aplUnknown.join(', ')}` : 'todos os municípios constam na lista oficial');
check('APL-PLANO', aplWithPlan === D.totals.planos, `${aplWithPlan} com plano declarado; ${D.apls.length - aplWithPlan} sem "Sim"`);

// --- SIPAF -------------------------------------------------------------------
const sipafRows = D.sipaf;
const sipafUnique = uniq(sipafRows.map(r => `${r.e}|${r.m}`));
const sipafNames = uniq(sipafRows.map(r => r.e));
const sipafMuns = uniq(sipafRows.map(r => norm(r.m)));
const sipafAgg = D.territorioAgg.reduce((s, t) => s + t.nSipafEmp, 0);
const sipafAlias = {
  'Semi-Árido Nordeste II': 'Semiárido Nordeste II',
  'Médio Rio das Contas': 'Médio Rio de Contas',
  'Metropolitana de Salvador': 'Metropolitano de Salvador',
};
const sipafAliasCounts = {};
for (const r of sipafRows) {
  if (sipafAlias[r.t] && !sipafAliasCounts[r.t]) sipafAliasCounts[r.t] = new Set();
  if (sipafAlias[r.t]) sipafAliasCounts[r.t].add(`${r.e}|${r.m}`);
}
Object.keys(sipafAliasCounts).forEach(k => { sipafAliasCounts[k] = sipafAliasCounts[k].size; });

check('SIPAF-DETALHE', sipafRows.length === 2550 && sipafUnique === 209 && sipafMuns === 111,
  `${sipafRows.length} registros; ${sipafUnique} empreendimentos (${sipafNames} nomes); ${sipafMuns} municípios`);
check('SIPAF-AGREGADO', sipafUnique === sipafAgg, `${sipafUnique} no detalhe vs ${sipafAgg} em territorioAgg.nSipafEmp`);
check('SIPAF-ALIASES', Object.keys(sipafAliasCounts).length === 0,
  Object.keys(sipafAliasCounts).length ? JSON.stringify(sipafAliasCounts) : 'todos os territórios SIPAF usam a grafia oficial');

// --- PAM ---------------------------------------------------------------------
const sumCult = (src, c) => {
  let valor = 0;
  let area = 0;
  let muns = 0;
  for (const m of D.municipiosOficiais) {
    const r = (src.data[m] || {})[c];
    if (!r) continue;
    valor += Number(r[4]) || 0;
    area += Number(r[0]) || 0;
    if (r[4] > 0) muns++;
  }
  return { valor, area, muns };
};
const pamTemp = sumCult(D.pam, 'Total');
const pamPerm = sumCult(D.pamPerm, 'Total');
check('PAM-SOMA', pamTemp.valor + pamPerm.valor === D.stateValorTotal,
  `temporárias ${pamTemp.valor} + permanentes ${pamPerm.valor} = ${pamTemp.valor + pamPerm.valor} (stateValorTotal=${D.stateValorTotal})`);
check('PAM-CODIGO-MUNICIPAL', D.municipioCodigo && Object.keys(D.municipioCodigo).length === D.municipiosOficiais.length,
  `${Object.keys(D.municipioCodigo || {}).length} códigos IBGE`);
const pamTruncated = [...D.pam.cultivos, ...D.pamPerm.cultivos].filter(c => /\.\.\./.test(c));
check('PAM-ROTULOS-ORIGINAIS', true, `${pamTruncated.length} rótulos truncados no JSON (corrigidos só na exibição): ${pamTruncated.join(' | ')}`);

// --- Censo -------------------------------------------------------------------
const censoKeys = ['tot', 'af', 'pronamp'];
for (const k of censoKeys) {
  const count = Object.keys(D.censo.t[k]).length;
  const est = Object.values(D.censo.t[k]).reduce((s, r) => s + (Number(r.est) || 0), 0);
  check(`CENSO-${k.toUpperCase()}`, count === 416 && est === D.censo.ba[k].est,
    `${count} municípios; ${est} estabelecimentos (BA=${D.censo.ba[k].est})`);
}
check('CENSO-COBERTURA', censoMissing.length === 1 && censoMissing[0] === 'Madre de Deus',
  censoMissing.length ? `Sem registro: ${censoMissing.join(', ')}` : 'nenhum município ausente');

// --- Orgânicos ---------------------------------------------------------------
const orgTerr = new Set(D.organicos.flatMap(o => o.territorios));
const orgMun = new Set(D.organicos.flatMap(o => o.cidades));
check('ORG-7', D.organicos.length === 7 && D.organicos.filter(o => o.tipo === 'Cooperativa').length === 3,
  `${D.organicos.length} organizações; ${orgTerr.size} territórios; ${orgMun.size} municípios`);
check('ORG-SOMA', D.territorioAgg.reduce((s, t) => s + t.nOrg, 0) === D.organicos.length, 'nOrg soma o total de organizações');

// --- CNPJ --------------------------------------------------------------------
const empListLens = D.emp.list.length;
const empAgg = sum(D.emp.agg, r => r[4]);
const empMuns = uniq(D.emp.list.map(r => r[3]));
const empResumo = D.emp.resumo || {};
const funnel = (empResumo.recebidos || 0) - (empResumo.excluidosAlimentacao || 0) - (empResumo.retiradosD2D3 || 0) - (empResumo.retiradosLista || 0);
check('CNPJ-TOTAL', D.emp.total === empListLens && empListLens === empAgg && funnel === D.emp.total,
  `total=${D.emp.total}; lista=${empListLens}; agg=${empAgg}; funil=${funnel}; ${empMuns} municípios`);
check('CNPJ-UNICOS', uniq(D.emp.list.map(r => r[0])) === D.emp.total, 'CNPJs únicos = total');

// --- IOI / territorioAgg -----------------------------------------------------
const ioiDiff = Math.max(...D.territorioAgg.map(t => Math.abs((0.30 * t.ioiParts.escala + 0.25 * t.ioiParts.densidade + 0.30 * t.ioiParts.lacuna + 0.15 * t.ioiParts.diferenciacao) - t.ioi)));
check('IOI-ARREDONDAMENTO', ioiDiff <= 0.5, `maior diferença ao recalcular com componentes exibidos: ${ioiDiff.toFixed(2)} ponto`);

// --- Saída -------------------------------------------------------------------
console.log(`Painel Expansão Certão — auditoria do snapshot`);
console.log(`Arquivo: ${path.relative(root, htmlPath)} (${fs.statSync(htmlPath).size.toLocaleString('pt-BR')} bytes)`);
console.log(`Chaves em DATA: ${Object.keys(D).length}\n`);
let failed = 0;
for (const c of checks) {
  if (!c.ok) failed++;
  console.log(`${c.ok ? 'OK  ' : 'AVISO'} ${c.id}: ${c.detail}`);
}
console.log(`\n${checks.length - failed}/${checks.length} verificações sem aviso.`);
if (process.argv.includes('--strict') && failed) process.exitCode = 1;

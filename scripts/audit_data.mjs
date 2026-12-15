#!/usr/bin/env node
/**
 * Auditoria de domínio das camadas curadas.
 * Uso: node scripts/audit_data.mjs [--strict]
 *
 * Lê data/manifest.json e as camadas de data/curated/v1 (não altera arquivos).
 * A verificação de hashes, bytes e orçamento de performance fica em verify_data.mjs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const manifest = read('data/manifest.json');
const layer = id => read(manifest.layers[id].path);
const norm = s => String(s ?? '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const uniq = arr => new Set(arr).size;
const countBy = (arr, fn) => arr.reduce((acc, x) => { const k = fn(x); acc[k] = (acc[k] || 0) + 1; return acc; }, {});

const core = layer('core');
const { apls } = layer('apls');
const { sipaf } = layer('sipaf');
const { pam, pamPerm } = layer('pam');
const { censo } = layer('censo');
const { territorioAgg, munPam } = layer('panorama');
const { organicos } = layer('organicos');
const emp = layer('emp-core').emp;
const { list: empList } = layer('emp-list').emp;
const { summary, municipiosOficiais, territoriosList } = core;

const checks = [];
const check = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });
const notes = [];
const note = (id, detail) => notes.push({ id, detail });

// Cobertura oficial
const official = new Set(municipiosOficiais.map(norm));
const aplMuns = new Set();
for (const a of apls) {
  for (const m of a.municipiosLista || []) aplMuns.add(m);
  if (a.cidade) aplMuns.add(a.cidade);
}
const aplUnknown = [...aplMuns].filter(m => !official.has(norm(m)));
const censoMissing = municipiosOficiais.filter(m => !censo.t.tot[m]);

check('UF-417', municipiosOficiais.length === 417, `${municipiosOficiais.length} municípios oficiais`);
check('TERR-27', territoriosList.length === 27, `${territoriosList.length} territórios`);
check('SUMMARY-SYNC', summary.municipalities === municipiosOficiais.length && summary.territories === territoriosList.length,
  'sumário do core acompanha as listas oficiais');

// APL — status, vintagem e localidade não oficial
const aplByStatus = countBy(apls, a => a.status);
const aplByOrigin = countBy(apls, a => a.origem || '(vazio)');
const aplWithPlan = apls.filter(a => String(a.plano || '').toLowerCase().startsWith('sim')).length;
const aplWithPole = apls.filter(a => a.cidade).length;
const nonOfficial = apls.flatMap(a => a.municipiosNaoOficiais || []);
const proposal = apls.find(a => a.status === 'proposta');
const aggregateApl = territorioAgg.reduce((s, t) => s + t.nApls, 0);

check('APL-CATALOGO', apls.length === 91 && aplWithPole === 90 && aggregateApl === 90,
  `${apls.length} registros; ${aplWithPole} com polo; ${aggregateApl} somados por polo`);
check('APL-STATUS', aplByStatus.consolidado === 52 && aplByStatus.historico === 38 && aplByStatus.proposta === 1,
  JSON.stringify(aplByStatus));
check('APL-VINTAGE', apls.every(a => a.anoReferencia === null || Number.isInteger(a.anoReferencia)) && apls.every(a => a.vintageLabel),
  'todos os registros têm vintageLabel; anoReferencia é inteiro ou nulo');
check('APL-ORIGENS', Object.values(aplByOrigin).reduce((a, b) => a + b, 0) === 91, JSON.stringify(aplByOrigin));
check('APL-PROPOSTA', proposal && !proposal.cidade && !(proposal.municipiosLista || []).length,
  proposal ? `${proposal.nome} — sem município, status proposta` : 'proposta não encontrada');
check('APL-MUN-OFICIAL', aplUnknown.length === 0, aplUnknown.length ? `Não oficiais remanescentes em municipiosLista: ${aplUnknown.join(', ')}` : 'todos os municípios de municipiosLista são oficiais');
check('APL-LOCALIDADES-NAO-OFICIAIS', nonOfficial.length === 1 && nonOfficial[0] === 'Vale do Rio Gavião',
  `${nonOfficial.length} localidade(s) separada(s): ${nonOfficial.join(', ')}`);
check('APL-MUNICIPIOS-ABRANGIDOS', summary.apls.municipalities === 246 && aplMuns.size === 246,
  `${aplMuns.size} municípios oficiais abrangidos (antes: 247)`);
check('APL-PLANO', summary.apls.withPlan === aplWithPlan, `${aplWithPlan} com plano declarado`);

// SIPAF — reconciliação D-001
const sipafUnique = uniq(sipaf.map(r => `${r.e}|${r.m}`));
const sipafMuns = uniq(sipaf.map(r => norm(r.m)));
const sipafAggEmp = territorioAgg.reduce((s, t) => s + t.nSipafEmp, 0);
const sipafAggProd = territorioAgg.reduce((s, t) => s + t.nSipafProd, 0);
const allowedTerr = new Set(territoriosList);
const badTerr = [...new Set(sipaf.map(r => r.t).filter(t => !allowedTerr.has(t)))];
const legacyAliases = [...new Set(sipaf.map(r => r.t).filter(t => t in (manifest.curation?.territoryAliases || {})))];

check('SIPAF-DETALHE', sipaf.length === 2550 && sipafUnique === 209 && sipafMuns === 111,
  `${sipaf.length} registros; ${sipafUnique} empreendimentos; ${sipafMuns} municípios`);
check('SIPAF-TERRITORIOS', badTerr.length === 0 && legacyAliases.length === 0,
  badTerr.length ? `Territórios fora da lista: ${badTerr.join(', ')}` : 'todos os territórios SIPAF usam a grafia oficial');
check('SIPAF-AGREGADO-EMP', sipafAggEmp === sipafUnique && sipafAggEmp === 209,
  `detalhe ${sipafUnique} = agregado ${sipafAggEmp} (antes: 190)`);
check('SIPAF-AGREGADO-PROD', sipafAggProd === sipaf.length && sipafAggProd === 2550,
  `detalhe ${sipaf.length} = agregado ${sipafAggProd} (antes: 2.344)`);

// Recalcular IOI/IDA a partir das fontes e confrontar com a camada do Panorama
const byT = new Map(territorioAgg.map(t => [t.territorio, { emp: new Set(), prod: 0 }]));
for (const r of sipaf) { const b = byT.get(r.t); b.emp.add(`${r.e}|${r.m}`); b.prod += 1; }
const expected = territorioAgg.map(t => {
  const b = byT.get(t.territorio);
  return { ...t, nSipafEmp: b.emp.size, nSipafProd: b.prod, ida: Number(((t.nApls + b.emp.size + t.nOrg) / t.nMunicipios).toFixed(2)) };
});
const minmax = arr => [Math.min(...arr), Math.max(...arr)];
const scale = (v, lo, hi) => hi === lo ? 0 : ((v - lo) / (hi - lo)) * 100;
const [minLog, maxLog] = minmax(expected.map(t => Math.log10(t.pamValor || 1)));
const [minOrg, maxOrg] = minmax(expected.map(t => t.nOrg));
const [minOrgs, maxOrgs] = minmax(expected.map(t => t.nApls + t.nSipafEmp + t.nOrg));
let ioiMismatch = 0;
for (const t of expected) {
  const escala = scale(Math.log10(t.pamValor || 1), minLog, maxLog);
  const densidade = scale(t.nApls + t.nSipafEmp + t.nOrg, minOrgs, maxOrgs);
  const lacuna = t.nApls ? escala * (1 - t.nAplAgro / t.nApls) : escala;
  const dif = scale(t.nOrg, minOrg, maxOrg);
  const ioi = Math.round((0.30 * escala + 0.25 * densidade + 0.30 * lacuna + 0.15 * dif + Number.EPSILON) * 10) / 10;
  if (ioi !== t.ioi) ioiMismatch++;
}
check('IOI-RECALCULO', ioiMismatch === 0 && expected.every((t, i) => t.nSipafEmp === territorioAgg[i].nSipafEmp && t.ida === territorioAgg[i].ida),
  `fórmula reproduz os 27 territórios (${ioiMismatch} divergências); componentes normalizados e pesos preservados`);

// PAM
const sumCult = (src, c) => Object.values(src.data).reduce((acc, crops) => { const r = crops[c]; if (!r) return acc; acc.valor += Number(r[4]) || 0; acc.area += Number(r[0]) || 0; if (r[4] > 0) acc.muns++; return acc; }, { valor: 0, area: 0, muns: 0 });
const temp = sumCult(pam, 'Total');
const perm = sumCult(pamPerm, 'Total');
const oldCrops = Object.keys(manifest.curation.cropAliases || {});
const allCropStrings = JSON.stringify({ pam, pamPerm, territorioAgg });
check('PAM-SOMA', temp.valor + perm.valor === core.summary.pam.valueTotalMil && temp.valor === 34624728 && perm.valor === 21609494,
  `temporárias ${temp.valor} + permanentes ${perm.valor} = ${temp.valor + perm.valor}`);
check('PAM-ROTULOS', !oldCrops.some(c => allCropStrings.includes(`"${c}"`)), 'nenhum rótulo truncado permanece nas camadas curadas');
check('PAM-UNIDADES', Array.isArray(pam.cultivos) && Array.isArray(pamPerm.cultivos) && pamPerm.cultivos.every(c => c === 'Total' || pamPerm.units[c] !== undefined),
  'culturas permanentes têm unidade específica quando aplicável');
check('PAM-PRELIMINAR', manifest.curation.rules.some(r => r.includes('PAM')) && core.summary.pam.valueTotalMil === 56234222,
  'PAM 2025 permanece marcada como resultados preliminares na documentação do produto');

// Censo
for (const k of ['tot', 'af', 'pronamp']) {
  const rows = censo.t[k];
  const est = Object.values(rows).reduce((s, r) => s + (Number(r.est) || 0), 0);
  check(`CENSO-${k.toUpperCase()}`, Object.keys(rows).length === 416 && est === censo.ba[k].est,
    `${Object.keys(rows).length} municípios; ${est} estabelecimentos (BA=${censo.ba[k].est})`);
}

// Orgânicos e CNPJ
const orgTerritories = new Set(organicos.flatMap(o => o.territorios));
check('ORG-7', organicos.length === 7 && orgTerritories.size === 6, `${organicos.length} organizações em ${orgTerritories.size} territórios`);
check('ORG-SOMA', territorioAgg.reduce((s, t) => s + t.nOrg, 0) === organicos.length, 'nOrg soma o total de organizações');
const aggSum = emp.agg.reduce((s, r) => s + r[4], 0);
check('CNPJ-TOTAL', emp.total === 11913 && empList.length === 11913 && aggSum === 11913 && uniq(empList.map(r => r[0])) === 11913,
  `total=${emp.total}; lista=${empList.length}; agg=${aggSum}; CNPJs únicos=${uniq(empList.map(r => r[0]))}`);
check('CNPJ-EMP-CORE-LIST', emp.segs.length === 25 && emp.restrito.length === 75, '25 segmentos e 75 subclasses restritas');

// Notas factuais (não são violações de contrato)
check('CENSO-COBERTURA', censoMissing.length === 1 && censoMissing[0] === 'Madre de Deus',
  censoMissing.length ? `sem registro: ${censoMissing.join(', ')}` : 'nenhum município ausente');
check('SUMMARY-APLS', summary.apls.total === 91 && summary.apls.withPlan === 44 && summary.apls.nonOfficialLocations === 1,
  JSON.stringify(summary.apls));
check('PANORAMA-PAM', Object.keys(munPam).length === 417, `${Object.keys(munPam).length} municípios com valor/área PAM no Panorama`);
check('RAW-SNAPSHOT', manifest.source.rawSha256.length === 64 && fs.existsSync(path.join(root, manifest.source.rawSnapshot)),
  `${manifest.source.rawSnapshot} (${manifest.source.rawBytes} bytes)`);

const failed = checks.filter(c => !c.ok);
console.log(`Auditoria de domínio — dataset ${manifest.datasetVersion}`);
for (const c of checks) console.log(`${c.ok ? 'OK   ' : 'FALHA'} ${c.id}: ${c.detail}`);
console.log(`\n${checks.length - failed.length}/${checks.length} verificações OK.`);
if (failed.length) {
  console.error(`\n${failed.length} verificação(ões) falharam.`);
  if (process.argv.includes('--strict')) process.exitCode = 1;
}
if (notes.length) console.log('Notas:', JSON.stringify(notes));

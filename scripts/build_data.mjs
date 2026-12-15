#!/usr/bin/env node
/**
 * ETL determinístico do painel Expansão Sertão.
 *
 * Entrada imutável: data/raw/snapshot-2026-12-15.json (JSON extraído do DATA da v18).
 * Saída: camadas curadas em data/curated/v1/, referências em data/reference/ e
 * data/manifest.json com SHA-256, tamanhos e dependências de runtime.
 *
 * Uso:
 *   node scripts/build_data.mjs          # gera os arquivos versionados
 *   node scripts/build_data.mjs --check  # falha se os arquivos em disco divergirem
 *
 * Sem dependências externas e sem rede. A data de construção é fixa para que
 * duas execuções produzam exatamente os mesmos bytes.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW_REL = 'data/raw/snapshot-2026-12-15.json';
const DATASET_VERSION = '2026.12.15-v1';
const BUILD_DATE = '2026-12-15';
const VERSION_DIR = 'data/curated/v1';
const CHECK = process.argv.includes('--check');

const raw = JSON.parse(fs.readFileSync(path.join(root, RAW_REL), 'utf8'));
const norm = s => String(s ?? '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const round1 = x => Math.round((x + Number.EPSILON) * 10) / 10;
const jsonBytes = v => Buffer.from(JSON.stringify(v), 'utf8');
const prettyBytes = v => Buffer.from(JSON.stringify(v, null, 2) + '\n', 'utf8');
const gzipBytes = buf => zlib.gzipSync(buf, { level: 9 }).length;

// ---------------------------------------------------------------------------
// Regras de curadoria explícitas (também vão para o manifesto e data/reference)
// ---------------------------------------------------------------------------
const TERRITORY_ALIASES = {
  'Semi-Árido Nordeste II': 'Semiárido Nordeste II',
  'Médio Rio das Contas': 'Médio Rio de Contas',
  'Metropolitana de Salvador': 'Metropolitano de Salvador',
};

const CROP_ALIASES = {
  'Algodão herbáceo (em c...': 'Algodão herbáceo (em caroço)',
  'Algodão arbóreo (em ca...': 'Algodão arbóreo (em caroço)',
  'Borracha (látex coagul...': 'Borracha (látex coagulado)',
  'Chá-da-índia (folha ve...': 'Chá-da-índia (folha verde)',
};

const statusOf = a => /proposta/i.test(a.origem || '')
  ? 'proposta'
  : (a.origem === 'Cadastro de APLs Brasileiros (2022)' ? 'consolidado' : 'historico');

function vintageOf(origem = '') {
  if (origem.includes('2022')) return { anoReferencia: 2022, periodoReferencia: '2022', vintageLabel: '2022' };
  if (origem.includes('2008–2009')) return { anoReferencia: null, periodoReferencia: '2008–2009', vintageLabel: '2008–2009' };
  if (origem.includes('RAIS 2010')) return { anoReferencia: 2010, periodoReferencia: '2010', vintageLabel: '2010' };
  return { anoReferencia: null, periodoReferencia: null, vintageLabel: 's.d.' };
}

// ---------------------------------------------------------------------------
// Helpers de transformação
// ---------------------------------------------------------------------------
const officialByNorm = new Map(raw.municipiosOficiais.map(m => [norm(m), m]));
const officialName = name => officialByNorm.get(norm(name)) || name;
const isOfficial = name => officialByNorm.has(norm(name));

function renameCropKeys(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return record;
  return Object.fromEntries(Object.entries(record).map(([k, v]) => [CROP_ALIASES[k] || k, v]));
}

function canonicalizePam(pam) {
  return {
    ...pam,
    cultivos: pam.cultivos.map(c => CROP_ALIASES[c] || c),
    data: Object.fromEntries(Object.entries(pam.data).map(([m, crops]) => [m, renameCropKeys(crops)])),
    ...(pam.units ? { units: renameCropKeys(pam.units) } : {}),
  };
}

function canonicalizeSipaf(rows) {
  const unknown = new Set();
  const out = rows.map(r => {
    const t = TERRITORY_ALIASES[r.t] || r.t;
    if (!raw.territoriosList.includes(t)) unknown.add(t);
    return { ...r, t };
  });
  if (unknown.size) throw new Error('Território SIPAF ainda desconhecido: ' + [...unknown].join(', '));
  return out;
}

function canonicalizeApls(apls) {
  const nonOfficialNames = new Set();
  const out = apls.map(a => {
    const listed = (a.municipiosLista || []).map(name => {
      if (isOfficial(name)) return officialName(name);
      nonOfficialNames.add(name);
      return null;
    }).filter(Boolean);
    const nonOfficial = (a.municipiosLista || []).filter(name => !isOfficial(name));
    let cidade = a.cidade || '';
    if (cidade && !isOfficial(cidade)) {
      nonOfficialNames.add(cidade);
      nonOfficial.push(cidade);
      cidade = '';
    } else if (cidade) cidade = officialName(cidade);
    const vintage = vintageOf(a.origem || '');
    return {
      ...a,
      cidade,
      municipiosLista: [...new Set(listed)],
      municipiosNaoOficiais: [...new Set(nonOfficial)],
      status: statusOf(a),
      fontePrimaria: a.origem || null,
      ...vintage,
    };
  });
  return { apls: out, nonOfficialNames: [...nonOfficialNames] };
}

function regenerateTerritories(territoryRaw, sipaf) {
  if (territoryRaw.length !== 27) throw new Error('Esperados 27 territórios em territorioAgg');
  const next = territoryRaw.map(t => ({ ...t, ioiParts: { ...t.ioiParts } }));
  const byTerritory = new Map(next.map(t => [t.territorio, { emp: new Set(), prod: 0 }]));
  for (const r of sipaf) {
    const bucket = byTerritory.get(r.t);
    if (!bucket) throw new Error('SIPAF em território ausente: ' + r.t);
    bucket.emp.add(`${r.e}|${r.m}`);
    bucket.prod += 1;
  }
  for (const t of next) {
    const bucket = byTerritory.get(t.territorio);
    t.nSipafEmp = bucket.emp.size;
    t.nSipafProd = bucket.prod;
    t.ida = Number(((t.nApls + t.nSipafEmp + t.nOrg) / t.nMunicipios).toFixed(2));
  }

  // Fórmula documentada em DADOS_E_ORIGENS.md / methodologyNotes():
  // IOI = 100 × [0,30·Escala + 0,25·Densidade + 0,30·Verticalização + 0,15·Diferenciação]
  // Componentes normalizados min–max entre os 27 territórios; ioi arredondado a 1 casa.
  const domains = {
    logPam: next.map(t => Math.log10(t.pamValor || 1)),
    nOrg: next.map(t => t.nOrg),
    nOrgs: next.map(t => t.nApls + t.nSipafEmp + t.nOrg),
  };
  const minmax = arr => [Math.min(...arr), Math.max(...arr)];
  const [minLog, maxLog] = minmax(domains.logPam);
  const [minOrg, maxOrg] = minmax(domains.nOrg);
  const [minOrgs, maxOrgs] = minmax(domains.nOrgs);
  const scale = (v, min, max) => (max === min ? 0 : ((v - min) / (max - min)) * 100);
  for (const t of next) {
    const escala = scale(Math.log10(t.pamValor || 1), minLog, maxLog);
    const densidade = scale(t.nApls + t.nSipafEmp + t.nOrg, minOrgs, maxOrgs);
    const lacuna = t.nApls ? escala * (1 - t.nAplAgro / t.nApls) : escala;
    const diferenciacao = scale(t.nOrg, minOrg, maxOrg);
    t.ioiParts = {
      escala: Math.round(escala),
      densidade: Math.round(densidade),
      lacuna: Math.round(lacuna),
      diferenciacao: Math.round(diferenciacao),
    };
    t.ioi = round1(0.30 * escala + 0.25 * densidade + 0.30 * lacuna + 0.15 * diferenciacao);
  }
  return next;
}

// ---------------------------------------------------------------------------
// Curadoria
// ---------------------------------------------------------------------------
const sipaf = canonicalizeSipaf(raw.sipaf);
const { apls, nonOfficialNames } = canonicalizeApls(raw.apls);
const territorioAgg = regenerateTerritories(raw.territorioAgg, sipaf);
const pam = canonicalizePam(raw.pam);
const pamPerm = canonicalizePam(raw.pamPerm);

// atualiza topCulturas do agregado territorial depois da renomeação
for (const t of territorioAgg) {
  if (t.topCulturas) t.topCulturas = t.topCulturas.map(x => ({ ...x, cultura: CROP_ALIASES[x.cultura] || x.cultura }));
}

// PAM: não deve restar nenhum nome antigo nas camadas curadas.
for (const [oldName, newName] of Object.entries(CROP_ALIASES)) {
  if (JSON.stringify({ pam, pamPerm, territorioAgg }).includes(`"${oldName}"`)) {
    throw new Error(`Rótulo antigo de cultura ainda presente na curadoria: ${oldName} -> ${newName}`);
  }
}

const officialAplMuns = new Set();
for (const a of apls) {
  for (const m of a.municipiosLista || []) officialAplMuns.add(m);
  if (a.cidade) officialAplMuns.add(a.cidade);
}
const aplStatusCounts = apls.reduce((acc, a) => { acc[a.status] = (acc[a.status] || 0) + 1; return acc; }, {});
const aplWithPlan = apls.filter(a => String(a.plano || '').toLowerCase().startsWith('sim')).length;
const aplWithPole = apls.filter(a => a.cidade).length;
const sipafEnterprises = new Set(sipaf.map(r => `${r.e}|${r.m}`)).size;
const sipafRecords = sipaf.length;
const sipafMunicipalities = new Set(sipaf.map(r => r.m)).size;
const empMuns = new Set(raw.emp.list.map(r => r[3])).size;

const terTemp = raw.stateValorTotalTemp;
const terPerm = raw.stateValorTotal - terTemp;
const summary = {
  territories: raw.territoriosList.length,
  municipalities: raw.municipiosOficiais.length,
  pam: {
    valueTotalMil: raw.stateValorTotal,
    valueTempMil: terTemp,
    valuePermMil: terPerm,
    municipalitiesTemp: Object.values(pam.data).filter(r => r.Total && r.Total[4] > 0).length,
    municipalitiesPerm: Object.values(pamPerm.data).filter(r => r.Total && r.Total[4] > 0).length,
  },
  emp: { establishments: raw.emp.total, municipalities: empMuns },
  censo: {
    establishments: raw.censo.ba.tot.est,
    family: raw.censo.ba.af.est,
    pronamp: raw.censo.ba.pronamp.est,
    municipalities: Object.keys(raw.censo.t.tot).length,
  },
  sipaf: { records: sipafRecords, enterprises: sipafEnterprises, municipalities: sipafMunicipalities },
  apls: {
    total: apls.length,
    consolidated: aplStatusCounts.consolidado || 0,
    historical: aplStatusCounts.historico || 0,
    proposal: aplStatusCounts.proposta || 0,
    withPlan: aplWithPlan,
    withPole: aplWithPole,
    municipalities: officialAplMuns.size,
    nonOfficialLocations: nonOfficialNames.length,
  },
  organicos: {
    organizations: raw.organicos.length,
    territories: new Set(raw.organicos.flatMap(o => o.territorios)).size,
    municipalities: new Set(raw.organicos.flatMap(o => o.cidades)).size,
  },
};

// ---------------------------------------------------------------------------
// Camadas de runtime
// ---------------------------------------------------------------------------
const layersData = {
  core: {
    schemaVersion: 1,
    municipiosOficiais: raw.municipiosOficiais,
    territoriosList: raw.territoriosList,
    municipioTerritorio: raw.municipioTerritorio,
    municipioCodigo: raw.municipioCodigo,
    summary,
  },
  geo: {
    schemaVersion: 1,
    bounds: raw.bounds,
    municipiosGeo: raw.municipiosGeo,
    terrGeo: raw.terrGeo,
    municipioIndex: raw.municipioIndex,
  },
  apls: { schemaVersion: 1, apls },
  sipaf: { schemaVersion: 1, sipaf },
  pam: { schemaVersion: 1, pam, pamPerm },
  censo: { schemaVersion: 1, censo: raw.censo },
  organicos: { schemaVersion: 1, organicos: raw.organicos },
  panorama: { schemaVersion: 1, territorioAgg, munPam: raw.munPam },
  'emp-core': {
    schemaVersion: 1,
    emp: {
      segs: raw.emp.segs, nat: raw.emp.nat, porte: raw.emp.porte, cnae: raw.emp.cnae,
      agg: raw.emp.agg, ref: raw.emp.ref, total: raw.emp.total, restrito: raw.emp.restrito, resumo: raw.emp.resumo,
    },
  },
  'emp-list': { schemaVersion: 1, emp: { list: raw.emp.list } },
};

const layerMeta = {
  core: { description: 'Listas oficiais, de-para territorial e sumário pré-agregado para a Visão geral', records: { municipalities: 417, territories: 27 } },
  geo: { description: 'Malhas municipais, contornos territoriais e índices de mapa', records: { municipalitiesGeo: 417, territoriesGeo: 27 } },
  apls: { description: 'APLs curados com status, vintagem e localidades não oficiais separadas', records: { apls: apls.length } },
  sipaf: { description: 'Produtos certificados SIPAF com territórios canônicos', records: { productRecords: sipafRecords, enterprises: sipafEnterprises } },
  pam: { description: 'PAM 2025 temporária e permanente com nomes de culturas canônicos', records: { tempMunicipalities: 417, permMunicipalities: 417 } },
  censo: { description: 'Censo Agropecuário 2017 por município e recorte', records: { municipalities: 416, cuts: 3 } },
  organicos: { description: 'Associações e cooperativas do CNPO', records: { organizations: raw.organicos.length } },
  panorama: { description: 'Agregados territoriais reconciliados (IOI, IDA e componentes) e área plantada/valor por município', records: { territories: 27 } },
  'emp-core': { description: 'Metadados, CNAEs e agregados do CNPJ (sem a lista nominal)', records: { establishments: raw.emp.total, aggRows: raw.emp.agg.length } },
  'emp-list': { description: 'Lista nominal dos estabelecimentos agroindustriais ativos', records: { establishments: raw.emp.total } },
};

const tabs = {
  sobre: ['core'],
  panorama: ['geo', 'panorama', 'apls', 'sipaf', 'pam', 'censo', 'organicos', 'emp-core'],
  pam: ['geo', 'pam'],
  apls: ['geo', 'apls'],
  sipaf: ['geo', 'sipaf', 'censo'],
  emp: ['geo', 'emp-core', 'emp-list'],
};

const generatedFiles = new Map();
const layersManifest = {};
for (const [id, data] of Object.entries(layersData)) {
  const buf = jsonBytes(data);
  const rel = `${VERSION_DIR}/${id}.json`;
  generatedFiles.set(rel, buf);
  layersManifest[id] = {
    path: rel,
    ...layerMeta[id],
    bytes: buf.length,
    gzipBytes: gzipBytes(buf),
    sha256: sha256(buf),
  };
}

// Referências de curadoria legíveis por humanos/scripts
generatedFiles.set('data/reference/territory-aliases.json', prettyBytes({
  description: 'Rótulos legados de território encontrados nos registros SIPAF e seu destino canônico.',
  aliases: TERRITORY_ALIASES,
}));
generatedFiles.set('data/reference/crop-labels.json', prettyBytes({
  description: 'Rótulos truncados na origem da PAM e nomes canônicos usados nas camadas curadas.',
  aliases: CROP_ALIASES,
}));
generatedFiles.set('data/reference/apl-status.json', prettyBytes({
  description: 'Regra de classificação de status/vintagem dos APLs.',
  counts: {
    consolidado: aplStatusCounts.consolidado || 0,
    historico: aplStatusCounts.historico || 0,
    proposta: aplStatusCounts.proposta || 0,
  },
  rules: {
    consolidado: 'origem = Cadastro de APLs Brasileiros (2022)',
    proposta: 'origem contém "proposta"',
    historico: 'demais origens (RedeSist/BNDES, estudos acadêmicos, imprensa)',
  },
  nonOfficialLocations: nonOfficialNames,
}));

// Diagnóstico das mudanças de indicadores para changelog/testes
const changedTerritories = [];
for (const t of territorioAgg) {
  const old = raw.territorioAgg.find(x => x.territorio === t.territorio);
  if (!old) throw new Error('Território novo inesperado: ' + t.territorio);
  if (old.ioi !== t.ioi || old.ida !== t.ida || old.ioiParts.densidade !== t.ioiParts.densidade) {
    changedTerritories.push({
      territorio: t.territorio,
      antes: { ioi: old.ioi, ida: old.ida, densidade: old.ioiParts.densidade, nSipafEmp: old.nSipafEmp, nSipafProd: old.nSipafProd },
      depois: { ioi: t.ioi, ida: t.ida, densidade: t.ioiParts.densidade, nSipafEmp: t.nSipafEmp, nSipafProd: t.nSipafProd },
    });
  }
}

const rawBuf = fs.readFileSync(path.join(root, RAW_REL));
const manifest = {
  schemaVersion: 1,
  datasetVersion: DATASET_VERSION,
  name: 'Expansão Sertão · painel de inteligência territorial',
  generatedAt: BUILD_DATE,
  source: {
    rawSnapshot: RAW_REL,
    rawSha256: sha256(rawBuf),
    rawBytes: rawBuf.length,
    originalHtml: 'index.html (v18, antes da extração)',
    originalHtmlSha256: '0c3a2926dd6fc97b678f5a9ea20853221567168498e7a0fbc26a5dfa3bca20f5',
    note: 'O snapshot bruto é o texto JSON exato que estava embutido na v18; as camadas curadas são derivadas dele por scripts/build_data.mjs.',
  },
  build: {
    script: 'scripts/build_data.mjs',
    deterministic: true,
    integrity: { algorithm: 'sha256', encoding: 'hex', verifiedInClient: true },
  },
  runtime: { manifest: 'data/manifest.json', tabs },
  curation: {
    territoryAliases: TERRITORY_ALIASES,
    cropAliases: CROP_ALIASES,
    aplStatusCounts,
    nonOfficialLocations: nonOfficialNames,
    changedTerritories,
    rules: [
      'Normalizar aliases SIPAF para a lista oficial de territórios.',
      'Recalcular nSipafEmp, nSipafProd, IDA, densidade e IOI conforme fórmula documentada; manter pesos do IOI.',
      'Separar municípios oficiais de localidades não oficiais nos APLs; manter todos os registros no catálogo.',
      'Adicionar status e vintagem aos APLs sem remover registros.',
      'Renomear culturas PAM truncadas nas camadas curadas; preservar o bruto.',
    ],
  },
  referenceFiles: {
    territoryAliases: 'data/reference/territory-aliases.json',
    cropLabels: 'data/reference/crop-labels.json',
    aplStatus: 'data/reference/apl-status.json',
  },
  layers: layersManifest,
  changelog: 'data/CHANGELOG.md',
};
const manifestBytes = prettyBytes(manifest);
generatedFiles.set('data/manifest.json', manifestBytes);

// ---------------------------------------------------------------------------
// Escrita ou verificação
// ---------------------------------------------------------------------------
const outputs = [...generatedFiles.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'));
let mismatch = 0;
for (const [rel, buf] of outputs) {
  const abs = path.join(root, rel);
  const existing = fs.existsSync(abs) ? fs.readFileSync(abs) : null;
  if (CHECK) {
    if (!existing || !existing.equals(buf)) {
      mismatch++;
      console.error(`DIVERGE ${rel}${existing ? '' : ' (ausente)'}`);
    }
  } else {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, buf);
  }
}

if (CHECK) {
  if (mismatch) {
    console.error(`\n${mismatch} arquivo(s) divergem do que o ETL produz. Rode: node scripts/build_data.mjs`);
    process.exit(1);
  }
  console.log(`OK — ${outputs.length} arquivos gerados conferem com data/manifest.json e com o snapshot bruto.`);
}

console.log(JSON.stringify({
  datasetVersion: DATASET_VERSION,
  modifiers: CHECK ? 'check' : 'write',
  files: outputs.length,
  summary,
  changedTerritories,
  layers: Object.fromEntries(Object.entries(layersManifest).map(([id, m]) => [id, { bytes: m.bytes, gzipBytes: m.gzipBytes }])),
}, null, 2));

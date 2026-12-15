#!/usr/bin/env node
/**
 * Verificação de integridade, build determinístico e orçamento de performance.
 * Uso: node scripts/verify_data.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
const gzip = buf => zlib.gzipSync(buf, { level: 9 }).length;
const kb = n => (n / 1024).toFixed(1) + ' KB';
const failures = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK   ' : 'FALHA'} ${msg}`); if (!ok) failures.push(msg); };
const readJson = rel => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

const manifest = readJson('data/manifest.json');
check(manifest.schemaVersion === 1 && manifest.datasetVersion && manifest.layers && manifest.runtime?.tabs, 'manifesto com schema, versão, camadas e dependências');

// 1) Arquivo bruto
const raw = fs.readFileSync(path.join(root, manifest.source.rawSnapshot));
check(raw.length === manifest.source.rawBytes && sha256(raw) === manifest.source.rawSha256, `snapshot bruto: bytes e SHA-256 conferem (${kb(raw.length)})`);

// 2) Cada camada: existência, bytes, gzip e SHA-256
let totalLayerBytes = 0, totalLayerGzip = 0;
for (const [id, meta] of Object.entries(manifest.layers)) {
  let buf;
  try { buf = fs.readFileSync(path.join(root, meta.path)); } catch (err) { check(false, `camada ${id}: arquivo ausente (${meta.path})`); continue; }
  const ok = buf.length === meta.bytes && gzip(buf) === meta.gzipBytes && sha256(buf) === meta.sha256;
  check(ok, `camada ${id}: ${kb(buf.length)} (${kb(gzip(buf))} gzip) — bytes e SHA-256 conferem`);
  totalLayerBytes += buf.length; totalLayerGzip += gzip(buf);
  const payload = JSON.parse(buf.toString('utf8'));
  if (payload.schemaVersion !== 1) failures.push(`camada ${id}: schemaVersion inválido`);
}
console.log(`\nTotal das camadas: ${kb(totalLayerBytes)} (${kb(totalLayerGzip)} gzip)`);

// 3) Referências e dependências
for (const [name, rel] of Object.entries(manifest.referenceFiles || {})) check(fs.existsSync(path.join(root, rel)), `referência ${name}: ${rel}`);
for (const [tab, ids] of Object.entries(manifest.runtime.tabs)) {
  const missing = ids.filter(id => !manifest.layers[id]);
  check(missing.length === 0, `dependências de runtime da aba ${tab}: ${ids.join(' → ')}`);
}
const allLayerIds = new Set(Object.keys(manifest.layers));
check([...allLayerIds].every(id => Object.values(manifest.runtime.tabs).some(ids => ids.includes(id))), 'toda camada é usada por ao menos uma aba');

// 4) ETL determinístico (falha se os arquivos em disco não forem os mesmos que o build produz)
try {
  execFileSync(process.execPath, [path.join(root, 'scripts/build_data.mjs'), '--check'], { cwd: root, stdio: 'pipe' });
  check(true, 'ETL determinístico: data/curated/v1, referências e manifesto conferem com o snapshot bruto');
} catch (err) {
  check(false, 'ETL determinístico: arquivos divergem do build. Rode node scripts/build_data.mjs');
}

// 5) Orçamento da primeira tela (Visão geral): HTML + CSS + JS + imagens + manifesto + core
const initialAssets = [
  'index.html', 'assets/styles.css', 'assets/data-loader.js', 'assets/app.js',
  'assets/img/logo-expansao.webp', 'assets/img/logo-cimatec.png',
  'data/manifest.json', manifest.layers.core.path,
];
let initRaw = 0, initGzip = 0;
console.log('\nPeso inicial da Visão geral (arquivos transferidos até renderizar o overview):');
for (const rel of initialAssets) {
  const buf = fs.readFileSync(path.join(root, rel));
  const gz = gzip(buf);
  initRaw += buf.length; initGzip += gz;
  console.log(`  ${rel.padEnd(42)} ${kb(buf.length).padStart(10)}  (${kb(gz)} gzip)`);
}
const BUDGET_RAW = 400 * 1024, BUDGET_GZIP = 160 * 1024;
check(initRaw <= BUDGET_RAW, `orçamento inicial sem compressão: ${kb(initRaw)} ≤ ${kb(BUDGET_RAW)}`);
check(initGzip <= BUDGET_GZIP, `orçamento inicial em gzip: ${kb(initGzip)} ≤ ${kb(BUDGET_GZIP)}`);
const pamOnly = manifest.runtime.tabs.pam.reduce((s, id) => s + manifest.layers[id].gzipBytes, 0);
const panoramaOnly = manifest.runtime.tabs.panorama.reduce((s, id) => s + manifest.layers[id].gzipBytes, 0);
console.log(`\nDados sob demanda (gzip): PAM ${kb(pamOnly)} · Panorama ${kb(panoramaOnly)} · EMP ${kb(manifest.runtime.tabs.emp.reduce((s, id) => s + manifest.layers[id].gzipBytes, 0))} · overview ${kb(manifest.layers.core.gzipBytes)}`);
check(!manifest.runtime.tabs.sobre.includes('emp-list') && !manifest.runtime.tabs.pam.includes('emp-list') && !manifest.runtime.tabs.apls.includes('emp-list'), 'emp-list não é dependência da Visão geral, PAM nem APLs');

console.log(`\nResumo: ${failures.length ? failures.length + ' falha(s)' : 'todas as verificações passaram'}.`);
if (failures.length) process.exitCode = 1;

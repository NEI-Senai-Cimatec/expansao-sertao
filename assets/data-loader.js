/* ============================================================
 * Carregador de dados versionados — Expansão Sertão
 *
 * - Lê data/manifest.json (fonte única de caminhos, hashes e dependências).
 * - Carrega cada camada uma única vez (Promise cacheada).
 * - Verifica SHA-256 de cada arquivo quando Web Crypto está disponível.
 * - Mescla o payload em DATA e dispara os hooks de inicialização do app.
 * ============================================================ */
(function () {
  'use strict';

  const DATA = {};
  const MANIFEST_URL = 'data/manifest.json';
  const hooks = new Map();
  const layerPromises = new Map();
  let manifest = null;
  let manifestPromise = null;

  const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const toHex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

  async function fetchJson(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar ${url}`);
    return res.json();
  }

  function getManifest() {
    if (!manifestPromise) {
      manifestPromise = fetchJson(MANIFEST_URL).then(m => {
        if (!m || m.schemaVersion !== 1 || !m.layers || !m.runtime || !m.runtime.tabs) {
          throw new Error('Manifesto de dados inválido ou em versão incompatível.');
        }
        manifest = m;
        return m;
      }).catch(err => {
        manifestPromise = null;
        throw err;
      });
    }
    return manifestPromise;
  }

  function onLayer(id, fn) {
    if (!hooks.has(id)) hooks.set(id, []);
    hooks.get(id).push(fn);
  }

  function mergePayload(payload) {
    for (const [key, value] of Object.entries(payload)) {
      if (key === 'schemaVersion') continue;
      if (isPlainObject(value) && isPlainObject(DATA[key])) Object.assign(DATA[key], value);
      else DATA[key] = value;
    }
  }

  async function verifySha256(buf, expected) {
    if (!globalThis.crypto || !globalThis.crypto.subtle) return;
    const digest = await globalThis.crypto.subtle.digest('SHA-256', buf);
    const got = toHex(digest);
    if (got !== String(expected || '').toLowerCase()) {
      throw new Error(`Integridade divergente: o conteúdo não corresponde ao SHA-256 do manifesto (${got.slice(0, 12)}…).`);
    }
  }

  function loadLayer(id) {
    if (layerPromises.has(id)) return layerPromises.get(id);
    const p = (async () => {
      const m = await getManifest();
      const meta = m.layers[id];
      if (!meta) throw new Error(`Camada de dados não declarada no manifesto: ${id}.`);
      const url = new URL(meta.path, document.baseURI).href;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status} ao carregar a camada ${id}.`);
      const buf = await res.arrayBuffer();
      await verifySha256(buf, meta.sha256);
      let payload;
      try {
        payload = JSON.parse(new TextDecoder().decode(buf));
      } catch (err) {
        throw new Error(`JSON inválido na camada ${id}.`);
      }
      if (payload.schemaVersion !== 1) throw new Error(`Camada ${id} em versão de schema incompatível.`);
      mergePayload(payload);
      for (const fn of hooks.get(id) || []) await fn(payload);
      return payload;
    })();
    layerPromises.set(id, p);
    p.catch(() => layerPromises.delete(id));
    return p;
  }

  async function ensureLayers(ids) {
    await getManifest();
    await Promise.all([...new Set(ids)].map(loadLayer));
    return DATA;
  }

  async function ensureTab(tab) {
    const m = await getManifest();
    const ids = m.runtime.tabs[tab] || [];
    await ensureLayers(ids);
    return DATA;
  }

  async function ensureAll() {
    const m = await getManifest();
    await ensureLayers(Object.keys(m.layers));
    return DATA;
  }

  async function isTabReady(tab) {
    const m = await getManifest();
    const ids = m.runtime.tabs[tab] || [];
    return ids.every(id => layerPromises.has(id));
  }

  function isLayerLoaded(id) {
    return layerPromises.has(id);
  }

  function integrityAvailable() {
    return Boolean(globalThis.crypto && globalThis.crypto.subtle);
  }

  window.ECData = {
    DATA,
    getManifest,
    ensureLayers,
    ensureTab,
    ensureAll,
    isTabReady,
    isLayerLoaded,
    onLayer,
    integrityAvailable,
    get manifest() { return manifest; },
  };
})();

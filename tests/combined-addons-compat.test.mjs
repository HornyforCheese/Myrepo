import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const ts = require(process.env.TYPESCRIPT_LIB || 'typescript');
const source = fs.readFileSync(new URL('../src/lib/mutiny/combined-addons.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

function fixture({ stremio, nuvio, fetchManifestAt, filterEnabled = addons => addons }) {
  const state = { authKey: 'fixture', account: 'nuvio-user', profile: 2 };
  const imports = {
    '@/lib/auth': { readPrimaryStremioSession: () => ({ authKey: state.authKey }) },
    '@/lib/addons': { userAddons: stremio },
    '@/lib/addon-store': { fetchManifestAt, filterEnabled },
    '@/lib/nuvio/nuvio-client': {
      getNuvioAccountId: () => state.account,
      isNuvioSignedIn: () => state.profile !== null,
      loadNuvioState: () => ({ activeProfileIndex: state.profile }),
    },
    '@/lib/nuvio/nuvio-sync': { pullAddonsFromNuvio: nuvio },
  };
  const exports = {};
  new Function('require', 'exports', compiled)(name => {
    assert.ok(Object.hasOwn(imports, name), name);
    return imports[name];
  }, exports);
  return { state, load: exports.combinedAccountAddons };
}

const addon = transportUrl => ({ transportUrl, manifest: { id: transportUrl } });
const urls = addons => addons.map(({ transportUrl }) => transportUrl);

test('Nuvio sync failure preserves Stremio sources and opt-out makes no requests', async () => {
  const calls = [];
  const { load } = fixture({
    stremio: async key => { calls.push(key); return [addon('stremio')]; },
    nuvio: async profile => { calls.push(profile); throw Error('offline'); },
  });
  assert.deepEqual(await load(false), []);
  assert.deepEqual(calls, []);
  assert.deepEqual(urls(await load(true)), ['stremio']);
  assert.deepEqual(calls, ['fixture', 'nuvio-2']);
});

test('combined loading preserves account order, filters disabled sources, and fetches each Nuvio URL once', async () => {
  const calls = [];
  const { load } = fixture({
    stremio: async () => [addon('shared')],
    nuvio: async () => ['slow', 'broken', 'shared', 'fast', 'slow', 'disabled'].map(url => ({ url })),
    fetchManifestAt: async url => {
      calls.push(url);
      if (url === 'slow') await new Promise(resolve => setImmediate(resolve));
      if (url === 'broken') throw Error('provider unavailable');
      return addon(url).manifest;
    },
    filterEnabled: addons => addons.filter(entry => entry.transportUrl !== 'disabled'),
  });
  assert.deepEqual(urls(await load(true)), ['shared', 'slow', 'fast']);
  assert.deepEqual(calls.sort(), ['broken', 'disabled', 'fast', 'shared', 'slow']);
});

test('pending add-ons from a replaced Stremio session or Nuvio profile are discarded', async () => {
  const { load, state } = fixture({
    stremio: async () => [addon('previous-session')],
    nuvio: async () => [{ url: 'previous-profile' }],
    fetchManifestAt: async url => {
      state.authKey = 'new-session';
      state.profile = 3;
      return addon(url).manifest;
    },
  });
  assert.deepEqual(await load(true), []);
});

test('replacing a Nuvio account discards previous sources even at the same profile index', async () => {
  const { load, state } = fixture({
    stremio: async () => [addon('stremio')],
    nuvio: async () => [{ url: 'previous-account' }],
    fetchManifestAt: async url => {
      state.account = 'new-user';
      return addon(url).manifest;
    },
  });
  assert.deepEqual(urls(await load(true)), ['stremio']);
});

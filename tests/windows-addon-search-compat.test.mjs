import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';

const root = process.env.MUTINY_WINDOWS_SOURCE;
const require = createRequire(import.meta.url);

test('reconstructed app searches configured add-ons and streams partial groups', {
  skip: !root && 'Requires the reconstructed Windows source',
  timeout: 10_000,
}, async t => {
  const ts = require(process.env.TYPESCRIPT_LIB || 'typescript');
  const load = (file, imports = {}) => {
    const source = fs.readFileSync(path.join(root, 'src/lib', file), 'utf8');
    const compiled = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const exports = {};
    new Function('exports', 'require', compiled)(exports, name => {
      assert.ok(Object.hasOwn(imports, name), name);
      return imports[name];
    });
    return exports;
  };

  const received = [];
  const server = createServer((request, response) => {
    received.push(request.url);
    if (request.url.startsWith('/broken/')) {
      response.writeHead(503).end();
      return;
    }
    if (request.url.startsWith('/slow/')) return;
    response.writeHead(200, { 'content-type': 'application/json' });
    response.end(JSON.stringify({ metas: [{ id: 'tt0000001', type: 'movie', name: 'Fixture film' }] }));
  });
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const source = name => ({
    transportUrl: `${base}/${name}/manifest.json?cfg=a%26b`,
    manifest: {
      id: name, name,
      catalogs: [{ type: 'movie', id: 'en/US', extra: [{ name: 'search' }] }],
    },
  });
  const { searchAddonGroups, searchAddonCatalogs } = load('search-addons.ts', {
    './addons': { isCollectionCatalog: () => false },
    './safe-fetch': { safeFetch: fetch },
    './mutiny/addon-catalog-url': load('mutiny/addon-catalog-url.ts'),
  });

  const states = new Map();
  let announceFast;
  const fast = new Promise(resolve => { announceFast = resolve; });
  const pending = searchAddonGroups([source('fast'), source('broken')], 'film & TV', group => {
    announceFast(group);
  }, query => states.set(query.id, query.state));
  assert.deepEqual([...states.values()], ['pending', 'pending']);
  const first = await Promise.race([fast, pending.then(() => assert.fail('No partial result'))]);
  assert.equal(first.metas[0].addonOrigin.id, 'fast');
  assert.deepEqual((await pending).map(group => group.id), ['fast']);
  assert.equal(states.get('broken'), 'failed');
  assert.ok(received.includes('/fast/catalog/movie/en%2FUS/search=film%20%26%20TV.json?cfg=a%26b'));

  const controller = new AbortController();
  const started = once(server, 'request', { signal: t.signal });
  const cancelled = searchAddonCatalogs([source('slow')], 'film', controller.signal);
  await started;
  controller.abort();
  assert.deepEqual(await cancelled, { movies: [], series: [] });
});

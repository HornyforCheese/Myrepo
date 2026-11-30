import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const ts = require(process.env.TYPESCRIPT_LIB || 'typescript');
const source = fs.readFileSync(new URL('../src/lib/mutiny/addon-catalog-url.ts', import.meta.url), 'utf8');
const exports = {};
new Function('exports', ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText)(exports);
const { addonCatalogSearchUrl } = exports;

test('search retains configured manifest path and query, and encodes catalog IDs and search extras', () => {
  assert.equal(
    addonCatalogSearchUrl('https://addons.example/config%2Fa/manifest.json?cfg=one%26two#local', 'movie', 'titles:en/US', 'Film & TV?'),
    'https://addons.example/config%2Fa/catalog/movie/titles%3Aen%2FUS/search=Film%20%26%20TV%3F.json?cfg=one%26two',
  );
});

test('non-HTTP and malformed manifest paths are rejected before fetching', () => {
  for (const url of ['file:///manifest.json', 'https://addons.example/?manifest.json']) {
    assert.throws(() => addonCatalogSearchUrl(url, 'series', 'catalog', 'example'));
  }
});

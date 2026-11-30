import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';

const root = process.env.MUTINY_WINDOWS_SOURCE;
const require = createRequire(import.meta.url);
const skip = !root && 'Requires the reconstructed Windows source';

function fixture(fetch) {
  const ts = require(process.env.TYPESCRIPT_LIB || 'typescript');
  const source = fs.readFileSync(path.join(root, 'src/lib/nuvio/nuvio-client.ts'), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const store = new Map();
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  new Function('exports', 'require', 'localStorage', 'window', compiled)(exports, name => {
    assert.equal(name, '@/lib/safe-fetch');
    return { safeFetch: fetch };
  }, storage, new EventTarget());
  const signIn = user => exports.saveNuvioState({
    session: {
      access_token: `access-${user}`, refresh_token: `refresh-${user}`,
      token_type: 'bearer', expires_at: Date.now() / 1000 + 3600, user: { id: user },
    },
    activeProfileIndex: 1, profiles: [], lastSyncedAt: null,
  });
  signIn('first');
  return { ...exports, signIn };
}

test('concurrent refreshes share the request and persist a rotated token once', { skip }, async () => {
  let calls = 0;
  const client = fixture(async (url, request) => {
    calls += 1;
    assert.ok(url.endsWith('grant_type=refresh_token'));
    assert.equal(JSON.parse(request.body).refresh_token, 'refresh-first');
    return Response.json({ access_token: 'rotated', refresh_token: 'rotated-refresh' });
  });
  const replies = await Promise.all([client.refreshNuvioSession(), client.refreshNuvioSession()]);
  assert.equal(calls, 1);
  assert.deepEqual(replies.map(session => session.access_token), ['rotated', 'rotated']);
  assert.equal(client.loadNuvioState().session.refresh_token, 'rotated-refresh');
});

test('an in-flight request from an old account cannot refresh or retry on the new account', { skip }, async () => {
  let complete;
  let requests = 0;
  const client = fixture((_url, request) => {
    assert.equal(request.headers.get('authorization'), 'Bearer access-first');
    requests += 1;
    return new Promise(resolve => { complete = resolve; });
  });
  const pending = client.nuvioFetch('/rest/v1/rpc/sync_push_library', { method: 'POST', body: '{}' });
  client.signIn('second');
  complete(new Response(null, { status: 401 }));
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(requests, 1);
  assert.equal(client.loadNuvioState().session.user.id, 'second');
  await assert.rejects(client.nuvioFetch('https://unrelated.example/'), /Invalid Nuvio service URL/);
  assert.equal(requests, 1);
});

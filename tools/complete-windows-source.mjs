#!/usr/bin/env node
/** Complete missing 1.0.1 overlay contracts using existing stores and public API adapters. */
import fs from 'node:fs';
import { sameSourceContent } from './source-content-compat.mjs';
import { integrateCloudstreamLifecycle } from './integrate-cloudstream-lifecycle.mjs';
import { brandSplitWordmarks } from './split-wordmark-compat.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { integrateThemeBranding } from './integrate-theme-branding.mjs';
import { integrateAiServices } from './integrate-ai-services.mjs';
import { brandBigPictureIntro, brandBigPictureBoot } from './big-picture-branding-compat.mjs';
const root = path.resolve(process.argv[2] ?? 'windows-src');
const kit = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const config = JSON.parse(fs.readFileSync(path.join(root, 'src-tauri/tauri.conf.json'), 'utf8'));
if (pkg.name !== 'mutiny-media' || pkg.version !== '1.0.1' || config.identifier !== 'app.mutiny.media') throw Error('Expected customized Windows 1.0.1');
const writes = new Map();
{
  const file = path.join(root, 'android-extension-compat/tools/deps.sh');
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/https:\/\/github\.com\/(?:Harborofficial\/Harbor|compassstremio\/Compass)\/releases\/download\/nanojson-e9d656d\/nanojson-e9d656d.jar/g, 'https://jitpack.io/com/github/TeamNewPipe/nanojson/e9d656d/nanojson-e9d656d.jar')
    .replaceAll('d495881a322b3c72e5d43284afd7d7021520028ca8b7c6ba861e3fd8d90614d5', '7e3743401a5f4e2330f4d5f95f0f7a7772f518158e67e9cce432b1e2f2e33643');
  if (after !== before) writes.set(file, after);
}
for (const relative of ['src/chrome/sidebar.tsx', 'src/chrome/dracula-sidebar.tsx', 'src/components/onboarding/welcome-step.tsx', 'src/components/onboarding/splash-step.tsx', 'src/components/error-view.tsx']) {
  const file = path.join(root, relative);
  const before = fs.readFileSync(file, 'utf8');
  let after = brandSplitWordmarks(before);
  if (/src\/chrome\//.test(relative)) after = after.replaceAll('text-[44px]', 'text-[24px]').replaceAll('text-[42px]', 'text-[24px]').replaceAll('text-[40px]', 'text-[24px]');
  if (relative.endsWith('welcome-step.tsx')) after = after.replaceAll('text-[44px]', 'text-[32px]');
  if (relative.endsWith('splash-step.tsx')) after = after.replaceAll('text-[88px]', 'text-[48px]');
  if (after !== before) writes.set(file, after);
}
for (const [relative, rewrite] of [
  ['src/views/big-picture/bp-intro.tsx', brandBigPictureIntro],
  ['index-tv.html', brandBigPictureBoot],
]) {
  const file = path.join(root, relative);
  const before = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const after = rewrite(before);
  if (after !== before) writes.set(file, after);
}

function patch(relative, marker, edits) {
  const file = path.join(root, relative);
  const text = (writes.get(file) ?? fs.readFileSync(file, 'utf8')).toString().replace(/\r\n/g, '\n');
  if (text.includes(marker)) return;
  let next = text;
  for (const [before, after] of edits) {
    if (next.split(before).length !== 2) throw Error(`Unexpected 1.0.1 source anchor in ${relative}: ${before.slice(0, 80)}`);
    next = next.replace(before, after);
  }
  writes.set(file, next);
}
patch('src/lib/settings/types.ts', 'aiWebSource: "jina" | "keenable";', [
  ['  aiWebSearch: boolean;', '  aiWebSearch: boolean;\n  aiWebSource: "jina" | "keenable";\n  keenableKey: string;'],
  ['  classicCatalogSource: "all" | "stremio" | "nuvio";', '  classicCatalogSource: "all" | "stremio" | "nuvio";\n  nuvioAddonMode: "separate" | "combined";'],
]);
patch('src/lib/auth.tsx', 'export function readPrimaryStremioSession()', [[
  'export function readActiveStremioAuthKey()',
  `export function readPrimaryStremioSession(): Session | null {
  try {
    const saved = JSON.parse(localStorage.getItem("harbor.profiles.v1") || "{}");
    const profiles: Profile[] = Array.isArray(saved.profiles) ? saved.profiles : [];
    const primary = profiles.find(profile => profile.isPrimary) ?? null;
    const id = stremioSourceProfileId(primary, profiles);
    return id ? readProfileSession(id) : null;
  } catch { return null; }
}

export function readActiveStremioAuthKey()`,
]]);
patch('src/lib/mutiny/desktop-actions.tsx', 'from "@/lib/mutiny/live-web"', [['from "@/lib/live-web"', 'from "@/lib/mutiny/live-web"']]);
patch('src/lib/mutiny/desktop-actions.tsx', 'import { DesktopMediaActions }', [
  ['import { WebSources } from "./web-sources";', 'import { WebSources } from "./web-sources";\nimport { DesktopMediaActions } from "./desktop-media-actions";'],
  ['          <WebSources />', '          <WebSources />\n          <DesktopMediaActions />'],
  ['fixed bottom-4 end-4 z-50 flex flex-wrap', 'fixed bottom-4 end-4 z-50 flex max-w-[calc(100vw-2rem)] flex-wrap'],
]);
patch('src/chrome/nav-items.tsx', '// Mutiny: keep Movies, Shows and Anime adjacent.', [[
  `  {
    id: "kids",
    label: "nav.kids",
    render: (active) => (
      <Popcorn size={26} strokeWidth={2.2} className={active ? "" : "opacity-70"} />
    ),
    view: "kids",
  },
  {
    id: "anime",
    label: "nav.anime",
    render: (active, hovered) => (
      <NavLottie data={lotAnime} hovered={hovered} fallback={<AnimeIcon active={active} />} />
    ),
    view: "anime",
    parentalKey: "anime",
  },`,
  `  // Mutiny: keep Movies, Shows and Anime adjacent.
  {
    id: "anime",
    label: "nav.anime",
    render: (active, hovered) => (
      <NavLottie data={lotAnime} hovered={hovered} fallback={<AnimeIcon active={active} />} />
    ),
    view: "anime",
    parentalKey: "anime",
  },
  {
    id: "kids",
    label: "nav.kids",
    render: (active) => (
      <Popcorn size={26} strokeWidth={2.2} className={active ? "" : "opacity-70"} />
    ),
    view: "kids",
  },`,
]]);

patch('src/views/big-picture/bp-top-bar.tsx', '// Mutiny: Movies, Shows and Anime remain adjacent.', [[
  `  {
    kind: "anime",
    label: "Anime",
    icon: (a) => <AnimeIcon active={a} />,
    hiddenByAnime: true,
    parentalKey: "anime",
  },
  { kind: "shows", label: "Shows", icon: (a) => <TvIcon active={a} />, parentalKey: "shows" },
  {
    kind: "movies",
    label: "Movies",
    icon: (a) => <MoviesIcon active={a} />,
    parentalKey: "movies",
  },`,
  `  // Mutiny: Movies, Shows and Anime remain adjacent.
  {
    kind: "movies",
    label: "Movies",
    icon: (a) => <MoviesIcon active={a} />,
    parentalKey: "movies",
  },
  { kind: "shows", label: "Shows", icon: (a) => <TvIcon active={a} />, parentalKey: "shows" },
  {
    kind: "anime",
    label: "Anime",
    icon: (a) => <AnimeIcon active={a} />,
    hiddenByAnime: true,
    parentalKey: "anime",
  },`,
]]);

patch('src-tauri/src/browser.rs', '// Remote add-on pages never open verification popups automatically.', [[
  '                .initialization_script(&init_script);',
  `                .initialization_script(&init_script)
                // Remote add-on pages never open verification popups automatically.
                // A user must follow an explicit in-app/browser action instead.
                .on_new_window(|_, _| tauri::webview::NewWindowResponse::Deny);`,
]]);

patch('src-tauri/src/cf_solver.rs', '// MUTINY_MANUAL_CF_COMMANDS', [
  ['use std::time::{Duration, Instant};', 'use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};'],
  [`pub fn cf_invalidate(host: &str) {
    cf_cache().lock().unwrap().remove(host);
}`,
  `pub fn cf_invalidate(host: &str) {
    cf_cache().lock().unwrap().remove(host);
}

// MUTINY_MANUAL_CF_COMMANDS
#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PendingChallenge {
    host: String,
    url: String,
    detected_at: u64,
}

fn pending_challenges() -> &'static Mutex<HashMap<String, PendingChallenge>> {
    static PENDING_CHALLENGES: OnceLock<Mutex<HashMap<String, PendingChallenge>>> = OnceLock::new();
    PENDING_CHALLENGES.get_or_init(|| Mutex::new(HashMap::new()))
}

pub fn cf_note_challenge(url: &str) {
    let Ok(parsed) = Url::parse(url) else { return; };
    let Some(host) = parsed.host_str().map(str::to_ascii_lowercase) else { return; };
    let detected_at = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs();
    pending_challenges().lock().unwrap().insert(host.clone(), PendingChallenge {
        host, url: url.to_string(), detected_at,
    });
}

#[tauri::command]
pub fn cf_pending_challenges() -> Vec<PendingChallenge> {
    let mut values: Vec<_> = pending_challenges().lock().unwrap().values().cloned().collect();
    values.sort_by(|a, b| b.detected_at.cmp(&a.detected_at));
    values
}

#[tauri::command]
pub fn cf_dismiss_challenge(url: String) -> Result<(), String> {
    let host = host_of(&url).ok_or_else(|| "challenge URL has no host".to_string())?;
    pending_challenges().lock().unwrap().remove(&host.to_ascii_lowercase());
    Ok(())
}

fn validate_manual_url(url: &str) -> Result<String, String> {
    let parsed = Url::parse(url).map_err(|_| "enter a valid HTTPS provider URL".to_string())?;
    if parsed.scheme() != "https" || !parsed.username().is_empty() || parsed.password().is_some() || parsed.port().is_some() {
        return Err("only public HTTPS provider URLs without credentials or custom ports are allowed".into());
    }
    let host = parsed.host_str().ok_or_else(|| "challenge URL has no host".to_string())?.to_ascii_lowercase();
    if host == "localhost" || host.ends_with(".local") || host.ends_with(".internal") || host.parse::<std::net::IpAddr>().is_ok() || !host.contains('.') {
        return Err("local and IP-address provider URLs are not allowed".into());
    }
    Ok(host)
}

#[tauri::command]
pub async fn cf_solve_manual(app: AppHandle, url: String) -> Result<String, String> {
    let host = validate_manual_url(&url)?;
    cf_fetch(app, url).await?;
    if cf_cached(&host).is_none() { return Err("The page loaded but no Cloudflare clearance was received. Retry verification or use another provider.".into()); }
    pending_challenges().lock().unwrap().remove(&host);
    Ok(host)
}`],
]);

patch('src-tauri/src/http_fetch.rs', '// Mutiny records Cloudflare challenges; only the settings action may open the solver.', [
  [`            eprintln!("[cf] challenge detected ({}) for {}", status, args.url);
            if let Ok(solved) = crate::cf_solver::cf_fetch(app, args.url.clone()).await {
                return Ok(HarborFetchResponse {
                    status: 200,
                    ok: true,
                    body: solved,
                    content_type: None,
                    headers: HashMap::new(),
                    url: None,
                });
            }`,
  `            // Mutiny records Cloudflare challenges; only the settings action may open the solver.
            eprintln!("[cf] challenge detected ({}) for {}; awaiting manual verification", status, args.url);
            crate::cf_solver::cf_note_challenge(&args.url);`],
]);

patch('src-tauri/src/capstan.rs', '// CloudStream challenges are queued for explicit user action in Streaming Sources settings.', [
  [`    tokio::time::timeout(CHALLENGE_CEILING, crate::cf_solver::cf_fetch(app, url))
        .await
        .map_err(|_| format!("challenge for {host} timed out"))??;
    crate::cf_solver::cf_cached(&host)
        .ok_or_else(|| format!("{host} loaded but handed back no clearance cookie"))`,
  `    // CloudStream challenges are queued for explicit user action in Streaming Sources settings.
    crate::cf_solver::cf_note_challenge(&url);
    let _ = app;
    Err(format!("manual Cloudflare verification required for {host}; open Settings > Streaming sources > Cloudflare"))`],
]);

patch('src-tauri/src/lib.rs', 'cf_solver::cf_pending_challenges,', [
  ['            cf_solver::cf_report,', `            cf_solver::cf_report,
            cf_solver::cf_pending_challenges,
            cf_solver::cf_dismiss_challenge,
            cf_solver::cf_solve_manual,`],
]);

patch('src/views/settings/streaming-sources-panel.tsx', 'import { CloudflareManualTab }', [
  ['import { HomeServersTab } from "./streaming-sources-panel/home-servers-tab";', 'import { HomeServersTab } from "./streaming-sources-panel/home-servers-tab";\nimport { CloudflareManualTab } from "@/lib/mutiny/cloudflare-manual-tab";'],
  ['type Tab = "services" | "home-servers" | "filters" | "sorting" | "picker";', 'type Tab = "services" | "home-servers" | "filters" | "sorting" | "picker" | "cloudflare";'],
  ['    { id: "picker" as const, label: t("Picker") },', '    { id: "picker" as const, label: t("Picker") },\n    { id: "cloudflare" as const, label: t("Cloudflare") },'],
  ['        {tab === "picker" && <PickerTab />}', '        {tab === "picker" && <PickerTab />}\n        {tab === "cloudflare" && <CloudflareManualTab />}'],
]);

patch('scripts/fetch-binaries.mjs', '// Windows runner compatibility: tar.exe handles ZIP archives without PowerShell/.NET overloads.', [[
  `    } else if (process.platform === "win32") {
      execFileSync(
        "powershell",
        ["-NoProfile", "-NonInteractive", "-Command", \`Expand-Archive -LiteralPath "\${archive}" -DestinationPath "\${outDir}" -Force\`],
        { stdio: "inherit" },
      );`,
  `    } else if (process.platform === "win32") {
      // Windows runner compatibility: tar.exe handles ZIP archives without PowerShell/.NET overloads.
      execFileSync("tar", ["-xf", archive, "-C", outDir], { stdio: "inherit" });`,
]]);

patch('src/components/search/ai-search/use-ai-suggest.ts', 'from "@/lib/mutiny/live-web"', [
  ['import { enrichWithContent } from "@/lib/jina-search";', 'import { liveWebContext } from "@/lib/mutiny/live-web";'],
  ['await enrichWithContent(query, settings.jinaKey)', 'await liveWebContext(query, settings)'],
]);
// Official upstream release moved the identical DLL; retain the original SHA-256 pin.
patch('scripts/fetch-libmpv.mjs', '"libmpv-windows-x64"', [[
  '"community-build-dependencies-0.9.132"', '"libmpv-windows-x64"',
]]);
patch('src/views/settings/player-panel/bandwidth-section.tsx', '// Mutiny: bandwidth controls are owned by UltraLowBandwidthCard.', [[
  'import { targetKbps } from "@/lib/mutiny/low-bandwidth";', '// Mutiny: bandwidth controls are owned by UltraLowBandwidthCard.',
]]);
patch('src/views/play-picker/use-addons.ts', 'combinedAccountAddons', [
  ['import { useEffect, useState } from "react";', 'import { useEffect, useState } from "react";\nimport { combinedAccountAddons } from "@/lib/mutiny/combined-addons";'],
  ['      const merged: Addon[] = [];', '      const combined = await combinedAccountAddons(settings.nuvioAddonMode === "combined");\n      if (cancelled) return;\n      const merged: Addon[] = [];'],
  ['[...stremioAddons, ...installed]', '[...stremioAddons, ...installed, ...combined]'],
  ['    settings.rdKey,', '    settings.nuvioAddonMode,\n    settings.rdKey,'],
  ['`set(${settings.tbKey.slice(0, 8)}…)`', '"set"'],
]);
patch('src/lib/addons.ts', 'const combined = await combinedAccountAddons();', [
  ['export async function gatherCatalogAddons(authKey: string | null): Promise<Addon[]> {', 'export async function gatherCatalogAddons(authKey: string | null): Promise<Addon[]> {\n  const { combinedAccountAddons } = await import("@/lib/mutiny/combined-addons");\n  const combined = await combinedAccountAddons();'],
  ['return [...stremio, ...localFull.filter((a): a is Addon => a != null)];', 'return [...stremio, ...localFull.filter((a): a is Addon => a != null), ...combined]\n    .filter((addon, index, all) => all.findIndex(other => other.transportUrl === addon.transportUrl) === index);'],
]);
patch('src/lib/search-addons.ts', 'import { addonCatalogSearchUrl }', [
  ['import { safeFetch } from "./safe-fetch";', 'import { safeFetch } from "./safe-fetch";\nimport { addonCatalogSearchUrl } from "./mutiny/addon-catalog-url";'],
  ['      const base = addon.transportUrl.replace(/\\/manifest\\.json$/, "");\n      const url = `${base}/catalog/${type}/${id}/search=${encodeURIComponent(q)}.json`;', '      const url = addonCatalogSearchUrl(addon.transportUrl, type, id, q);'],
  ['      const base = origin.base;\n', ''],
  ['          const url = `${base}/catalog/${type}/${id}/search=${encodeURIComponent(q)}.json`;', '          const url = addonCatalogSearchUrl(addon.transportUrl, type, id, q);'],
]);
patch('src/lib/addons.ts', 'import { addonResourceUrl }', [
  ['import { fetchManifestAt, filterEnabled, loadInstalled } from "./addon-store";',
   'import { fetchManifestAt, filterEnabled, loadInstalled } from "./addon-store";\nimport { addonResourceUrl } from "./mutiny/addon-catalog-url";'],
  ['  if (extras.length === 0) return `${base}/catalog/${cat.type}/${cat.id}.json`;\n  const parts = extras.map((e) => `${encodeURIComponent(e.name)}=${encodeURIComponent(e.value)}`);\n  return `${base}/catalog/${cat.type}/${cat.id}/${parts.join("&")}.json`;',
   '  return addonResourceUrl(base, "catalog", cat.type, cat.id, extras);'],
  ['  const res = await fetchWithTimeout(`${base}/meta/${type}/${encodeURIComponent(id)}.json`);',
   '  const res = await fetchWithTimeout(addonResourceUrl(base, "meta", type, id));'],
  ['  const parts: string[] = [];\n  for (const e of extras ?? []) parts.push(`${encodeURIComponent(e.name)}=${encodeURIComponent(e.value)}`);\n  if (skip > 0) parts.push(`skip=${skip}`);\n  const seg = parts.length ? `/${parts.join("&")}` : "";\n  const res = await fetchWithTimeout(`${base}/catalog/${type}/${id}${seg}.json`);',
   '  const parts = [...(extras ?? [])];\n  if (skip > 0) parts.push({ name: "skip", value: String(skip) });\n  const res = await fetchWithTimeout(addonResourceUrl(base, "catalog", type, id, parts));'],
]);
patch('src/lib/streams/addons.ts', 'import { addonResourceUrl }', [
  ['import type { Addon } from "@/lib/addons";',
   'import type { Addon } from "@/lib/addons";\nimport { addonResourceUrl } from "@/lib/mutiny/addon-catalog-url";'],
  ['    const url = `${base}/stream/${t}/${id}.json`;\n', ''],
  ['      const res = await doFetch(url, {', '      const url = addonResourceUrl(addon.transportUrl, "stream", t, id);\n      const res = await doFetch(url, {'],
]);
patch('src/lib/search-addons.ts', '  signal?: AbortSignal,', [
  ['  query: string,\n): Promise<{ movies:', '  query: string,\n  signal?: AbortSignal,\n): Promise<{ movies:'],
  ['\n      const res = await safeFetch(url, { headers: { Accept: "application/json" } });', '\n      const res = await safeFetch(url, { signal, headers: { Accept: "application/json" } });'],
  ['  onQuery?: (query: AddonQuery) => void,', '  onQuery?: (query: AddonQuery) => void,\n  signal?: AbortSignal,'],
  ['\n              const res = await safeFetch(url, { headers: { Accept: "application/json" } });', '\n              if (signal?.aborted) return null;\n              const res = await safeFetch(url, { signal, headers: { Accept: "application/json" } });'],
]);
patch('src/lib/search-context.tsx', 'const addonRevisionRef = useRef(0);', [
  ['import { useAuth } from "@/lib/auth";', 'import { useAuth } from "@/lib/auth";\nimport { loadNuvioState } from "@/lib/nuvio/nuvio-client";'],
  [`  const addonsRef = useRef<{ key: string | null; addons: Addon[] } | null>(null);
  const ensureAddons = useCallback(async (): Promise<Addon[]> => {
    if (addonsRef.current && addonsRef.current.key === authKey) return addonsRef.current.addons;
    const a = await gatherCatalogAddons(authKey).catch(() => [] as Addon[]);
    addonsRef.current = { key: authKey, addons: a };
    return a;
  }, [authKey]);

  useEffect(() => {
    const onAddonsChanged = () => {
      addonsRef.current = null;
    };
    window.addEventListener("harbor:addons-changed", onAddonsChanged);
    return () => window.removeEventListener("harbor:addons-changed", onAddonsChanged);
  }, []);`, `  const [addonRevision, setAddonRevision] = useState(0);
  const addonRevisionRef = useRef(0);
  const addonsRef = useRef<{ key: string | null; revision: number; addons: Addon[] } | null>(null);
  const combinedAddons = settings.nuvioAddonMode === "combined";
  const ensureAddons = useCallback(async (): Promise<Addon[]> => {
    const cached = addonsRef.current;
    if (!combinedAddons && cached?.key === authKey && cached.revision === addonRevision) return cached.addons;
    const addons = await gatherCatalogAddons(authKey).catch(() => [] as Addon[]);
    if (addonRevisionRef.current !== addonRevision) return [];
    if (!combinedAddons) addonsRef.current = { key: authKey, revision: addonRevision, addons };
    return addons;
  }, [authKey, combinedAddons, addonRevision]);

  useEffect(() => {
    const invalidateAddons = () => {
      addonsRef.current = null;
      addonRevisionRef.current += 1;
      setAddonRevision(addonRevisionRef.current);
    };
    const profileKey = () => {
      const state = loadNuvioState();
      return state.session?.user?.id ? [state.session.user.id, state.activeProfileIndex].join(":") : null;
    };
    let profile = profileKey();
    const onNuvioStateChanged = () => {
      const current = profileKey();
      if (current === profile) return;
      profile = current;
      invalidateAddons();
    };
    window.addEventListener("harbor:addons-changed", invalidateAddons);
    if (combinedAddons) {
      window.addEventListener("harbor:nuvio-state-changed", onNuvioStateChanged);
      window.addEventListener("harbor:nuvio-profile-changed", invalidateAddons);
    }
    return () => {
      window.removeEventListener("harbor:addons-changed", invalidateAddons);
      window.removeEventListener("harbor:nuvio-state-changed", onNuvioStateChanged);
      window.removeEventListener("harbor:nuvio-profile-changed", invalidateAddons);
    };
  }, [combinedAddons]);`],
  ['    settings.pluginsOutsideTab,\n    authKey,', '    settings.pluginsOutsideTab,\n    ensureAddons,'],
]);
patch('src/lib/search-context.tsx', 'const addonSearch = new AbortController();', [
  ['    setStatus("typing");\n    const animeAllowed', '    setStatus("typing");\n    const addonSearch = new AbortController();\n    const animeAllowed'],
  ['addonsP.then((a) => searchAddonCatalogs(a, trimmed))', 'addonsP.then((a) => searchAddonCatalogs(a, trimmed, addonSearch.signal))'],
  ['              setAddonQueries((prev) => upsertAddonQuery(prev, { ...q, metas }));\n            },', '              setAddonQueries((prev) => upsertAddonQuery(prev, { ...q, metas }));\n            },\n            addonSearch.signal,'],
  ['    return () => {\n      if (debounceRef.current)', '    return () => {\n      addonSearch.abort();\n      if (debounceRef.current)'],
]);
patch('src/lib/nuvio/nuvio-client.ts', 'let pendingRefresh:', [
  ['export async function refreshNuvioSession(): Promise<NuvioSession | null> {\n  const state = loadNuvioState();\n  if (!state.session?.refresh_token) return null;\n  const initialRefreshToken = state.session.refresh_token;\n  const initialUserId = state.session.user?.id;',
   `let pendingRefresh: { token: string; promise: Promise<NuvioSession | null> } | null = null;

export async function refreshNuvioSession(): Promise<NuvioSession | null> {
  const session = loadNuvioState().session;
  if (!session?.refresh_token) return null;
  if (pendingRefresh?.token === session.refresh_token) return pendingRefresh.promise;
  const promise = requestNuvioRefresh(session).finally(() => {
    if (pendingRefresh?.promise === promise) pendingRefresh = null;
  });
  pendingRefresh = { token: session.refresh_token, promise };
  return promise;
}

async function requestNuvioRefresh(session: NuvioSession): Promise<NuvioSession | null> {
  const initialRefreshToken = session.refresh_token;
  const initialUserId = session.user?.id;`],
  ['    const nowSec = Math.floor(Date.now() / 1000);\n    const refreshed: NuvioSession = {',
   '    if (typeof data.access_token !== "string" || !data.access_token) return null;\n    const nowSec = Math.floor(Date.now() / 1000);\n    const refreshed: NuvioSession = {'],
  ['user: (data.user as NuvioSession["user"]) || state.session.user,',
   'user: (data.user as NuvioSession["user"]) || session.user,'],
  ['  let state = loadNuvioState();\n  let session = state.session;',
   `  const url = new URL(endpoint, NUVIO_DEFAULT_API);
  if (url.origin !== NUVIO_DEFAULT_API || url.username || url.password) {
    throw new Error("Invalid Nuvio service URL");
  }
  const startingSession = loadNuvioState().session;
  const checkAccount = () => {
    const current = loadNuvioState().session;
    const matches = startingSession?.user?.id
      ? current?.user?.id === startingSession.user.id
      : current?.access_token === startingSession?.access_token;
    if (!matches) throw new DOMException("Nuvio account changed", "AbortError");
    return current;
  };
  let session = startingSession;`],
  ['      const refreshed = await refreshNuvioSession();\n      if (refreshed) session = refreshed;',
   '      await refreshNuvioSession();\n      session = checkAccount();'],
  ['  const url = endpoint.startsWith("http") ? endpoint : `${NUVIO_DEFAULT_API}${endpoint}`;\n', ''],
  ['  let res = await fetch(url, { ...options, headers });\n\n  if (res.status === 401 && session?.refresh_token) {',
   '  let res = await fetch(url.href, { ...options, headers, redirect: "error" });\n  const current = checkAccount();\n\n  if (res.status === 401 && session?.refresh_token) {'],
  ['    const refreshed = await refreshNuvioSession();\n    if (refreshed?.access_token) {\n      headers.set("Authorization", `Bearer ${refreshed.access_token}`);\n      res = await fetch(url, { ...options, headers });\n    }',
   `    if (current?.access_token === session.access_token) await refreshNuvioSession();
    const refreshed = checkAccount();
    if (refreshed?.access_token && refreshed.access_token !== session.access_token) {
      headers.set("Authorization", "Bearer " + refreshed.access_token);
      res = await fetch(url.href, { ...options, headers, redirect: "error" });
      checkAccount();
    }`],
]);
patch('android-extension-compat/src/host/ExtensionArchive.kt', 'private const val MAX_DEX_BYTES', [
  ['    fun read(file: File): OpenArchive {\n        if (!file.isFile) throw ExtensionFormatException("not a file: $file")',
   `    private const val MAX_ARCHIVE_BYTES = 16L * 1024 * 1024
    private const val MAX_MANIFEST_BYTES = 256 * 1024
    private const val MAX_DEX_BYTES = 64 * 1024 * 1024
    private const val MAX_ENTRIES = 4096
    private const val MAX_DEX_UNITS = 32

    fun checkFileSize(file: File) {
        if (!file.isFile || file.length() !in 1..MAX_ARCHIVE_BYTES) {
            throw ExtensionFormatException("extension must be a nonempty file of at most 16 MiB")
        }
    }

    fun read(file: File): OpenArchive {
        checkFileSize(file)`],
  ['            val manifest = readManifest(zip, file)\n            val units = dexEntries(zip).map { entry -> zip.getInputStream(entry).use(InputStream::readBytes) }',
   `            if (zip.size() > MAX_ENTRIES) throw ExtensionFormatException("extension has too many ZIP entries")
            val manifest = readManifest(zip, file)
            val dex = dexEntries(zip)
            if (dex.size > MAX_DEX_UNITS) throw ExtensionFormatException("extension has too many DEX units")
            var remaining = MAX_DEX_BYTES
            val units = dex.map { entry ->
                val bytes = readBounded(zip, entry, remaining)
                remaining -= bytes.size
                if (bytes.size < 8 || !bytes.copyOfRange(0, 4).contentEquals(byteArrayOf(0x64, 0x65, 0x78, 0x0a))) {
                    throw ExtensionFormatException("invalid DEX header")
                }
                bytes
            }`],
  ['    private fun readManifest(zip: ZipFile, file: File): ExtensionManifest {',
   `    private fun readBounded(zip: ZipFile, entry: ZipEntry, limit: Int): ByteArray {
        if (entry.size !in 1..limit.toLong()) throw ExtensionFormatException("invalid extension entry size")
        val bytes = zip.getInputStream(entry).use { it.readNBytes(entry.size.toInt() + 1) }
        if (bytes.size.toLong() != entry.size) throw ExtensionFormatException("extension entry size mismatch")
        return bytes
    }

    private fun readManifest(zip: ZipFile, file: File): ExtensionManifest {`],
  ['        val text = zip.getInputStream(entry).use { it.readBytes().toString(Charsets.UTF_8) }',
   '        val text = readBounded(zip, entry, MAX_MANIFEST_BYTES).toString(Charsets.UTF_8)'],
  ['import java.io.InputStream\n', ''],
]);
patch('android-extension-compat/src/host/BridgeCatalog.kt', 'ExtensionArchive.checkFileSize(source)', [
  ['import com.harbor.capstan.ExtensionLoader', 'import com.harbor.capstan.ExtensionArchive\nimport com.harbor.capstan.ExtensionLoader'],
  ['        if (!source.isFile) throw BridgeError(CODE_INSTALL_FAILED, "no file at $path")', '        ExtensionArchive.checkFileSize(source)'],
]);
for (const relative of ['src/lib/mutiny/live-web.ts', 'src/lib/mutiny/combined-addons.ts', 'src/lib/mutiny/addon-catalog-url.ts', 'src/themes/midnight/midnight-preset.ts', 'src/assets/ai-logos/keenable.png', 'src/lib/mutiny/openrouter-error.ts', 'src/lib/mutiny/theme-branding.ts', 'src/lib/mutiny/ai-services.ts', 'src/lib/mutiny/use-ai-models.ts', 'src/lib/mutiny/ai-provider-settings.tsx', 'src/lib/mutiny/local-video.ts', 'src/lib/mutiny/desktop-media-actions.tsx', 'src/lib/mutiny/cloudflare-manual-tab.tsx', 'src/lib/mutiny/interface-polish.css']) {
  const file = path.join(root, relative);
  const data = fs.readFileSync(path.join(kit, relative));
  if (fs.existsSync(file) && !sameSourceContent(relative, fs.readFileSync(file), data)) throw Error(`Refusing to overwrite customized module: ${relative}`);
  writes.set(file, data);
}
// Every anchor is checked before writing. Retain originals for exact recovery.
const backup = path.join(root, '.mutiny-1.0.1-contract-backup');
for (const [file, text] of writes) {
  const relative = path.relative(root, file);
  if (fs.existsSync(file)) {
    const copy = path.join(backup, relative);
    if (!fs.existsSync(copy)) { fs.mkdirSync(path.dirname(copy), { recursive: true }); fs.copyFileSync(file, copy); }
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}
console.log(`Completed Windows 1.0.1 source contracts (${writes.size} files).`);

integrateAiServices(root);
integrateCloudstreamLifecycle(root);

// The welcome is silent; do not bundle the unused voice clip.
fs.rmSync(path.join(root, "public/mutiny-ahoy.mp3"), { force: true });

integrateThemeBranding(root);

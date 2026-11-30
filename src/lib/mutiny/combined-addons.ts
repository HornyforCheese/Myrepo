import type { Addon } from "@/lib/addons";

/** Adds account collections only after the user explicitly selects combined mode. */
export async function combinedAccountAddons(enabled?: boolean): Promise<Addon[]> {
  if (enabled === undefined) {
    try {
      const state = JSON.parse(localStorage.getItem("harbor.profiles.v1") || "{}");
      const id = typeof state.activeId === "string" ? state.activeId : "default";
      const profile = Array.isArray(state.profiles) ? state.profiles.find((p: { id?: string }) => p.id === id) : null;
      const { loadEffective } = await import("@/lib/settings/profile-store");
      enabled = loadEffective(id, profile?.settingsLinked !== false).nuvioAddonMode === "combined";
    } catch { enabled = false; }
  }
  if (!enabled) return [];
  const [{ readPrimaryStremioSession }, { userAddons }, { fetchManifestAt, filterEnabled }, nuvio, sync] = await Promise.all([
    import("@/lib/auth"), import("@/lib/addons"), import("@/lib/addon-store"),
    import("@/lib/nuvio/nuvio-client"), import("@/lib/nuvio/nuvio-sync"),
  ]);
  const key = readPrimaryStremioSession()?.authKey;
  const nuvioAccount = nuvio.getNuvioAccountId();
  const nuvioProfile = nuvioAccount && nuvio.isNuvioSignedIn() ? nuvio.loadNuvioState().activeProfileIndex || 1 : null;
  const [stremio, items] = await Promise.all([
    key ? userAddons(key).catch(() => [] as Addon[]) : Promise.resolve([] as Addon[]),
    nuvioProfile === null ? Promise.resolve([]) : sync.pullAddonsFromNuvio(`nuvio-${nuvioProfile}`).catch(() => []),
  ]);
  const urls = [...new Set(items.map(item => item.url))].slice(0, 200);
  const found: Array<Addon | undefined> = new Array(urls.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(4, urls.length) }, async () => {
    for (let index = next++; index < urls.length; index = next++) {
      const transportUrl = urls[index];
      try {
        const manifest = await fetchManifestAt(transportUrl);
        found[index] = { transportUrl, manifest };
      } catch { /* One unavailable manifest must not discard other account sources. */ }
    }
  }));
  const sameStremioSession = key === readPrimaryStremioSession()?.authKey;
  const sameNuvioProfile = nuvioProfile !== null && nuvio.isNuvioSignedIn() &&
    nuvio.getNuvioAccountId() === nuvioAccount &&
    (nuvio.loadNuvioState().activeProfileIndex || 1) === nuvioProfile;
  const enabledAddons = filterEnabled([
    ...(sameStremioSession ? stremio : []),
    ...(sameNuvioProfile ? found.filter((addon): addon is Addon => addon !== undefined) : []),
  ]);
  const seen = new Set<string>();
  return enabledAddons.filter(({ transportUrl }) => {
    if (seen.has(transportUrl)) return false;
    seen.add(transportUrl);
    return true;
  });
}

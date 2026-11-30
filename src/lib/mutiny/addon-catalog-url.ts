function encode(value: string): string {
  return encodeURIComponent(value)
    .replace(/[!'()*]/g, character => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
}

/** Stremio accepts configured manifest URLs and encodes resource parameters in the path. */
export function addonResourceUrl(
  transportUrl: string,
  resource: "catalog" | "meta" | "stream",
  type: string,
  id: string,
  extras: ReadonlyArray<{ name: string; value: string }> = [],
): string {
  const url = new URL(transportUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Invalid HTTP add-on URL");
  }
  const base = url.pathname.replace(/\/manifest\.json$/, "").replace(/\/$/, "");
  const extraPath = extras.map(({ name, value }) => `${encode(name)}=${encode(value)}`).join("&");
  url.pathname = `${base}/${resource}/${encode(type)}/${encode(id)}${extraPath ? `/${extraPath}` : ""}.json`;
  url.hash = "";
  return url.href;
}

export function addonCatalogSearchUrl(manifestUrl: string, type: string, id: string, query: string): string {
  if (!new URL(manifestUrl).pathname.endsWith("/manifest.json")) {
    throw new Error("Invalid add-on manifest path");
  }
  return addonResourceUrl(manifestUrl, "catalog", type, id, [{ name: "search", value: query }]);
}

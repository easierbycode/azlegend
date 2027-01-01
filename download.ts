/**
 * Server side of the player's Download button.
 *
 * `GET /api/download?url=<track url>` answers with the track's bytes and a
 * `Content-Disposition: attachment` header. That header is what makes every
 * client save the file instead of playing it: a desktop browser, Chrome on
 * Android, and — the case this exists for — a Cordova APK, where the WebView
 * drops `<a download>` and blob links, so the app hands this URL to the system
 * browser and Android's own download manager does the saving.
 *
 * It is not an open proxy: only URLs that are in the catalog are served, the
 * same-origin ones from this site and the external ones (the seed catalog's
 * and the remotely added songs) re-vetted on every redirect hop.
 */

import { checkUrl, fileNameFromUrl, MAX_BYTES } from "./songurl.ts";

/** One catalog entry, as the track-list JSON files and the Added album shape it. */
export interface CatalogTrack {
  url: string;
  file?: string;
}

const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 20_000;

/** Same-origin audio lives here; nothing outside it is ever fetched from self. */
const LOCAL_PREFIX = "/public/music/";

/** The catalog entry the client asked for, matched on its exact URL. */
export function findCatalogTrack(
  url: string,
  tracks: Iterable<CatalogTrack>,
): CatalogTrack | undefined {
  for (const track of tracks) {
    if (track.url === url) return track;
  }
  return undefined;
}

/** Whether a catalog URL is a file served by this site rather than another host. */
export function isLocalTrackUrl(url: string): boolean {
  if (!url.startsWith(LOCAL_PREFIX)) return false;
  // Catalog paths are plain; anything that could climb out of /public/music/
  // or smuggle a query is refused outright.
  return !url.includes("..") && !url.includes("?") && !url.includes("#") &&
    !url.includes("\\");
}

/** The name the saved file gets: the catalog's own, cleaned like the watch does. */
export function downloadFileName(track: CatalogTrack): string {
  const fromCatalog = track.file?.trim();
  const base = fromCatalog ||
    fileNameFromUrl(new URL(track.url, "https://local.invalid"));
  return fileNameFromUrl(new URL("/" + encodeURIComponent(base), "https://x"));
}

/**
 * RFC 6266 header: a plain ASCII `filename` for old clients and an RFC 5987
 * `filename*` for the rest. The name is already restricted to [A-Za-z0-9._-].
 */
export function contentDisposition(fileName: string): string {
  return `attachment; filename="${fileName}"; filename*=UTF-8''${
    encodeURIComponent(fileName)
  }`;
}

/**
 * Fetches an external catalog URL, following redirects by hand so each hop is
 * re-checked: a host that later redirects to a private address is refused.
 */
export async function fetchExternal(
  raw: string,
  fetcher: typeof fetch = fetch,
): Promise<Response | null> {
  let current = raw;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const checked = checkUrl(current);
    if ("reason" in checked) return null;

    const response = await fetcher(checked.url, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      await response.body?.cancel();
      current = new URL(location, checked.url).href;
      continue;
    }
    return response;
  }
  return null;
}

/** Wraps an upstream response as a download, or null if it is not one to pass on. */
export async function asAttachment(
  upstream: Response,
  fileName: string,
): Promise<Response | null> {
  if (!upstream.ok || !upstream.body) {
    await upstream.body?.cancel();
    return null;
  }
  const length = Number(upstream.headers.get("content-length") ?? "0");
  if (length > MAX_BYTES) {
    await upstream.body.cancel();
    return null;
  }

  const headers = new Headers({
    "content-type": upstream.headers.get("content-type") ?? "audio/mpeg",
    "content-disposition": contentDisposition(fileName),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    // The web player fetches this as a fallback when the track's own host
    // has no CORS headers.
    "access-control-allow-origin": "*",
    "access-control-expose-headers": "content-disposition",
  });
  if (length > 0) headers.set("content-length", String(length));
  return new Response(upstream.body, { status: 200, headers });
}

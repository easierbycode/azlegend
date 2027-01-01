import { define } from "../../utils.ts";
import { listAddedOrEmpty } from "../../added.ts";
import {
  asAttachment,
  type CatalogTrack,
  downloadFileName,
  fetchExternal,
  findCatalogTrack,
  isLocalTrackUrl,
} from "../../download.ts";
import azLegendDemo from "../../static/public/music/az_legend_demo.json" with {
  type: "json",
};
import azIsTheNewATown from "../../static/public/music/az_is_the_new_a_town.json" with {
  type: "json",
};
import miscTracks from "../../static/public/music/misc_tracks.json" with {
  type: "json",
};
import midasII from "../../static/public/music/midas_ii.json" with {
  type: "json",
};

/**
 * The seed albums' track lists (the ones `data/albums.json` points at). Keep
 * this in step when a seed album is added, or its tracks answer 404 here.
 */
const SEED_TRACKS: CatalogTrack[] = [
  ...azLegendDemo,
  ...azIsTheNewATown,
  ...miscTracks,
  ...midasII,
];

function notFound(): Response {
  return new Response("That track is not in the catalog.", {
    status: 404,
    headers: { "cache-control": "no-store" },
  });
}

/** See download.ts for why this exists and what it will and won't fetch. */
export const handler = define.handlers({
  async GET(ctx) {
    const requested = ctx.url.searchParams.get("url") ?? "";
    if (!requested) return notFound();

    const track = findCatalogTrack(requested, SEED_TRACKS) ??
      findCatalogTrack(requested, await listAddedOrEmpty());
    if (!track) return notFound();

    let upstream: Response | null;
    try {
      upstream = isLocalTrackUrl(track.url)
        // Static files are served by staticFiles(), so ask this same site.
        ? await fetch(new URL(track.url, ctx.url.origin))
        : await fetchExternal(track.url);
    } catch {
      upstream = null;
    }

    const response = upstream &&
      await asAttachment(upstream, downloadFileName(track));
    return response ??
      new Response("Could not fetch that track.", {
        status: 502,
        headers: { "cache-control": "no-store" },
      });
  },
});

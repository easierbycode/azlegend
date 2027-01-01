import { assert, assertEquals, assertFalse } from "jsr:@std/assert@1";
import {
  asAttachment,
  contentDisposition,
  downloadFileName,
  fetchExternal,
  findCatalogTrack,
  isLocalTrackUrl,
} from "./download.ts";

Deno.test("only exact catalog URLs are found", () => {
  const tracks = [
    { url: "/public/music/az_legend_demo/1._Hold_You_Down.mp3" },
    { url: "https://easierbycode.com/audio-party-vue/track-12.mp3" },
  ];
  assert(findCatalogTrack(tracks[0].url, tracks));
  assert(findCatalogTrack(tracks[1].url, tracks));
  assertEquals(
    findCatalogTrack("https://example.com/evil.mp3", tracks),
    undefined,
  );
  assertEquals(
    findCatalogTrack("/public/music/az_legend_demo/../../../main.ts", tracks),
    undefined,
  );
});

Deno.test("local track URLs stay inside /public/music/", () => {
  assert(isLocalTrackUrl("/public/music/midas/track.mp3"));
  assertFalse(isLocalTrackUrl("/public/music/../../deno.json"));
  assertFalse(isLocalTrackUrl("/public/music/x.mp3?y"));
  assertFalse(isLocalTrackUrl("https://easierbycode.com/a.mp3"));
  assertFalse(isLocalTrackUrl("//evil.example/public/music/a.mp3"));
});

Deno.test("the saved file keeps the catalog name, cleaned", () => {
  assertEquals(
    downloadFileName({ url: "/x/y.mp3", file: "1._Hold_You_Down.mp3" }),
    "1._Hold_You_Down.mp3",
  );
  assertEquals(
    downloadFileName({ url: "/public/music/a/Track_01.mp3" }),
    "Track_01.mp3",
  );
  assertEquals(
    downloadFileName({ url: "/a.mp3", file: '../"evil"\r\n.mp3' }),
    "_evil_.mp3",
  );
});

Deno.test("content-disposition forces a download", () => {
  assertEquals(
    contentDisposition("Track_01.mp3"),
    "attachment; filename=\"Track_01.mp3\"; filename*=UTF-8''Track_01.mp3",
  );
});

Deno.test("redirects to a private host are refused", async () => {
  const fake = (input: string | URL | Request) => {
    const href = String(input instanceof Request ? input.url : input);
    if (href.startsWith("https://cdn.example.com/")) {
      return Promise.resolve(
        new Response(null, {
          status: 302,
          headers: { location: "https://127.0.0.1/secret" },
        }),
      );
    }
    return Promise.resolve(new Response("should not be reached"));
  };
  const result = await fetchExternal(
    "https://cdn.example.com/song.mp3",
    fake as typeof fetch,
  );
  assertEquals(result, null);
});

Deno.test("a public redirect is followed", async () => {
  const fake = (input: string | URL | Request) => {
    const href = String(input instanceof Request ? input.url : input);
    if (href === "https://cdn.example.com/song.mp3") {
      return Promise.resolve(
        new Response(null, {
          status: 301,
          headers: { location: "/v2/song.mp3" },
        }),
      );
    }
    return Promise.resolve(new Response("audio"));
  };
  const result = await fetchExternal(
    "https://cdn.example.com/song.mp3",
    fake as typeof fetch,
  );
  assert(result);
  assertEquals(await result.text(), "audio");
});

Deno.test("the attachment response carries the download headers", async () => {
  const upstream = new Response("bytes", {
    headers: { "content-type": "audio/mpeg", "content-length": "5" },
  });
  const response = await asAttachment(upstream, "Track_01.mp3");
  assert(response);
  assertEquals(
    response.headers.get("content-disposition"),
    contentDisposition("Track_01.mp3"),
  );
  assertEquals(response.headers.get("content-type"), "audio/mpeg");
  assertEquals(await response.text(), "bytes");
});

Deno.test("an upstream error is not passed on as a download", async () => {
  const response = await asAttachment(
    new Response("nope", { status: 404 }),
    "a.mp3",
  );
  assertEquals(response, null);
});

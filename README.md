# AZLegendGolden

Fresh 2.3.3 cassette player for AZLegendGolden's tracks.

## Development

```sh
deno install
deno task dev
```

## Production build

```sh
deno task build
deno task start
```

The app is configured for Deno Deploy with the Fresh framework preset in
`deno.json`. Static assets are served from `static/`; existing public URLs such
as `/public/music/albums.json` are preserved.

## Adding songs remotely

`/add` takes the URL of an audio file and adds it to an **Added** album that
shows up in the catalog, in the web player, and on the watch. Nothing is
redeployed: the list lives in Deno KV and `/public/music/albums.json` is now
served by a route that merges it with the seed catalog in `data/albums.json`.

Two things have to be set up once on Deno Deploy before adding works:

1. **Provision a Deno KV database and assign it to the app** (Deploy dashboard →
   Databases → Provision → Deno KV → assign to `azlegend`). Until then the site
   still serves the seed catalog normally — the Added album is simply omitted.
2. **Set `ADD_SONG_SECRET`** as a secret env var. The endpoint fails closed:
   with no secret configured it refuses every write with 503.

```sh
openssl rand -base64 24      # generate the secret
```

The page asks for that secret once and keeps it in `localStorage`. From the
command line:

```sh
curl -X POST https://azlegend.easierbycode.deno.net/api/songs \
  -H 'Content-Type: application/json' \
  -H "X-Add-Token: $ADD_SONG_SECRET" \
  -d '{"url":"https://example.com/song.mp3","title":"Optional title"}'
```

Submitted URLs must be `https`, must not carry credentials, must not resolve to
a private or link-local host (re-checked after redirects), and are checked with
a `HEAD` request for an audio content type and a size under 60 MB. The file name
is always derived server-side and made unique, never taken from the client.

`DELETE /api/songs?url=...` removes one, with the same token.

## Download button

The player's deck has a Download key (the arrow after `>>`; a full-width
"Download" key on phones). It saves the track that is loaded, through
`GET /api/download?url=<track url>`, which sends the file with
`Content-Disposition: attachment`. Only catalog tracks are served: the seed
albums' files, and the Added album's URLs re-checked on every redirect.

- **Browser:** the file saves through the browser's own downloads. Tracks a game
  posted in (not from the catalog) are fetched in the page and saved as a blob,
  or opened in a new tab if their host has no CORS headers.
- **Cordova APK:** an Android WebView drops `<a download>`, blob links and
  attachment responses, so the player hands the same URL to the system browser,
  and Android's download manager saves it to Downloads with a notification. It
  calls the deployed site (`https://azlegend.easierbycode.deno.net`), since a
  bundled copy served from `https://localhost` has no `/api` routes. Override it
  with `<html data-site-origin="https://...">`.
  - Recommended: `cordova plugin add cordova-plugin-inappbrowser`, so it opens
    with `cordova.InAppBrowser.open(url, "_system")`.
  - Without it, it falls back to `window.open(url, "_system")`, which relies on
    the default `config.xml` line `<allow-intent href="https://*/*" />`. Do not
    add the site to `<allow-navigation>`, or the WebView opens it in-app and the
    download is dropped.
- **Embedded in a game's iframe:** the player posts
  `{ type: "music-player:download", url, file, title }` to its host. A Cordova
  host can save it natively with
  `cordova.InAppBrowser.open(message.url, "_system")`.

`window.MusicPlayer.download()` presses the key from script.

## Watch app

`wear/` contains a standalone Wear OS player (Pixel Watch 5) that downloads the
same catalog for offline listening. See [wear/README.md](wear/README.md) for
building and sideloading it. It picks up remotely-added songs through the
catalog it already syncs, so adding one needs no new app build.

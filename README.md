# ANIMORA

ANIMORA is a static anime discovery site built with Next.js. It uses AniList for live catalog metadata and keeps the personal library in the visitor's browser.

## Run locally

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Browse, search, filters, anime details, favorites, watchlist categories, recently viewed, and episode progress are implemented. The catalog requires a connection to AniList.

## Authorized video sources

No episode streams are bundled. Playback appears only for source URLs you are authorized to distribute (or public-domain sources). Configure `NEXT_PUBLIC_LICENSED_STREAMS_JSON` at build time as a JSON object keyed by AniList media ID:

```json
{
  "123": [
    {
      "episode": 1,
      "title": "Episode 1",
      "url": "https://media.example.org/episode-1.m3u8",
      "source": "Licensed Provider"
    }
  ]
}
```

The player supports browser-playable MP4 and HLS (`.m3u8`) URLs. These URLs are delivered to site visitors in the client bundle, so do not put credentials or private tokens in them. Confirm your provider permits browser playback and cross-origin access. Copy `.env.example` to `.env.local` for local configuration.

## Publish on GitHub Pages

This repository includes a GitHub Actions workflow for a static export. It assumes the repository path is `/anime-stream`.

1. In GitHub, open **Settings → Pages** and select **GitHub Actions** as the build and deployment source.
2. Push to the `main` branch or run **Deploy ANIMORA to GitHub Pages** from the Actions tab.
3. The site is served at `https://larper467.github.io/anime-stream/` after the workflow succeeds.

The Pages build is run with `GITHUB_PAGES=true npm run build`. GitHub Pages only hosts the static app; AniList must be reachable from visitors' browsers. GitHub Pages is not a video host.

## Checks

```bash
npm test
npm run lint
GITHUB_PAGES=true npm run build
```

Browse and search request small, paginated result sets from AniList as visitors use the site. Search, genre, format, status, season, release year, studio, community score, and sort options are applied to provider queries; pagination follows AniList's `hasNextPage` signal rather than an estimated catalogue total. Metadata requests are cached in memory for up to one hour, with a bounded cache and explicit retry/error states.

Catalog metadata is provided by [AniList](https://anilist.co); anime artwork and metadata remain subject to their respective rights holders and AniList's terms.

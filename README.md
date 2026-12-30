# Media Player

A private, local web app that plays audio and video files from your computer in the browser. The home page can also download the audio or video of a YouTube link.

Media files are opened directly by the browser and are never uploaded to the server.

## Requirements

Docker with Docker Compose. Nothing else needs to be installed; Node.js, yt-dlp, ffmpeg and all packages live inside the image.

## Run

```bash
docker compose up --build
```

Open <http://localhost:8000>. The port is only reachable from this computer.

Add `-d` to run in the background, and stop the app with:

```bash
docker compose down
```

## Keyboard shortcuts

These work on the music and video pages. Press `?` there to see them.

| Key | Action |
| --- | --- |
| `Space` or `K` | Play or pause |
| `←` / `→` | Back or forward 5 seconds |
| `↑` / `↓` | Volume up or down |
| `M` | Mute or unmute |
| `P` / `N` | Previous or next |
| `S` | Shuffle on or off |
| `F` | Full screen on or off (video) |

## Develop

```bash
docker compose --profile dev watch
```

Open <http://localhost:5173> for the frontend with live reload. Changes in `server/` restart the server. The page on port 8000 keeps showing the frontend from the last build; run `docker compose up --build` to update it.

## Test

Build the images first, because the checks run on the code inside them:

```bash
docker compose --profile dev build
docker compose run --rm app npm test
docker compose --profile dev run --rm --no-deps client npm run check
```

The first check runs the server tests. They use a stand-in for yt-dlp and need no network access. The second one runs the type check, ESLint, Prettier and the player tests.

## YouTube downloads

[yt-dlp](https://github.com/yt-dlp/yt-dlp) fetches the video and ffmpeg converts it to a real `mp3` or `mp4`. Live streams and playlists are not supported.

YouTube changes often. If downloads stop working, set `YTDLP_VERSION` and `YTDLP_SHA256` in the `Dockerfile` to the latest [release](https://github.com/yt-dlp/yt-dlp/releases) and rebuild.

Only download content you have the right to download.

## Structure

- `client/`: frontend, built with Vite and TypeScript
  - `src/player/`: playlist, playback and shortcut logic shared by music and video, independent of the page
  - `src/ui/`: controls, track list, dialogs and thumbnails
  - `src/pages/`: one entry file per page
- `server/`: Express server that serves the built frontend and the download API
  - `routes/`: HTTP endpoints
  - `services/`: link validation and yt-dlp

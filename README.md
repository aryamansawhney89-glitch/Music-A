# Musica

A free music app you can actually play. No account. No premium tier.

**Musica** is a browser player for:

- **Free full tracks** — Search and play music artists published on [Audius](https://audius.co), plus Mixkit, Internet Archive, and live radio. No account. Chart hits from major labels are not included — those aren’t free to stream.
- **Editorial mixes** — Night Drive, Deep Focus, After Hours, and more, built from [Mixkit](https://mixkit.co/license/#musicFree) royalty-free tracks
- **Live radio** — SomaFM, Radio Paradise, KEXP, FIP, NTS, plus the open [radio-browser](https://www.radio-browser.info/) directory
- **Internet Archive** — search netlabels and Creative Commons albums, then play them as albums
- **Your files** — drag in MP3 / WAV / FLAC / AAC. Tags and artwork stay on this device (IndexedDB)

Nothing is uploaded. Likes, playlists, and recents live in localStorage.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL. For a production build:

```bash
npm run build
npm run preview
```

## Keyboard

| Key | Action |
| --- | --- |
| Space | Play / pause |
| ← → | Seek 5 seconds |
| N / P | Next / previous |
| L | Like the current track |
| F | Now playing |
| / | Focus search |

## What’s legal here

This is not a pirate Spotify. Streams come from stations that publish public listen URLs, from Mixkit’s free music license, from Archive.org items the uploader marked as audio, and from files you already own.

## Stack

Vite · React · TypeScript. Audio is a single `HTMLAudioElement` with an optional Web Audio analyser for the visualizer.

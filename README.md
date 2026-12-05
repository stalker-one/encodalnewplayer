# Encodal Player

MX-style media player rewritten as a React + Vite + TypeScript + Tailwind CSS web application.

## Features

- **Media Library**: Folder & flat file views, List & Grid layouts, 10-criteria sorting, View Options fields, local file/folder import persisted in IndexedDB, and Resume Last shortcut.
- **Video Player**: HTML5 video + `hls.js` adaptive HLS (`.m3u8`) playback, MX-style swipe gestures (brightness, volume, seek scrub) + triple-zone double-tap seek/play, external `.srt`/`.vtt` subtitles, aspect ratio cycling, playback speed (`0.25×`–`3.0×`), draggable Pop-up Play window, and Picture-in-Picture.
- **Music Player & Playlists**: 5-tab Music browser (`Tracks`, `Playlists`, `Albums`, `Artists`, `Folders`), rotating vinyl deck with tonearm animation, A⇄B loop, lyrics modal, custom playlists, and persistent Mini Player.
- **Web Audio Equalizer**: 5-band equalizer (`60Hz`, `230Hz`, `910Hz`, `3.6kHz`, `14kHz`) with 10 presets and bass boost.
- **File Transfer**: QR pairing code (`encodal://connect`), BroadcastChannel peer discovery and tab-to-tab file transfer, Web Share fallback, and grouped transfer history.
- **Personal Hub (`Me`)**: PIN-locked Private Folder (SHA-256), Recycle Bin, Status Saver, Cloud Drive link mounter, Media Manager, Theme customizer (Adaptive/Light/Dark, 31 Classic swatches, 5 Art themes), and Settings with live subtitle preview and GitHub release update check.

## Development

```bash
npm install
npm run dev
```

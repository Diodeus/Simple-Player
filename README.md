# Playlist

A browser-based app to import, manage, and play music playlists with YouTube playback. Build playlists from CSV, save them locally, shuffle or sample tracks, and control playback with Material-style controls.

---

## App description (for publishing)

**Playlist** is a single-page web app that lets you:

- **Import playlists** from CSV (Artist, Song Title, Album, Year). Each import is saved as a named playlist and shown as a clickable badge.
- **Manage tracks** with full CRUD: add, edit, reorder, and delete. Deletions sync to the saved playlist.
- **Play via YouTube**: click a playlist badge or “Play List” to load and auto-play. Use previous/next, play/pause, and stop; optional “Sample this Playlist” plays the first 3–13 seconds of each track.
- **Persist locally**: playlists are stored in the browser (localStorage) and can be exported/imported as JSON for backup or transfer.

Playback uses the YouTube Data API (search) and the YouTube IFrame Player (embed). You need a free YouTube Data API key for search and play; without it, the app still supports import, edit, shuffle, and export.

**Stack:** React, Vite, Tailwind CSS, YouTube Data API v3, YouTube IFrame Player API.

---

## Installation

### Prerequisites

- **Node.js** 18+ and **npm** (or yarn/pnpm).

### 1. Clone and install

```bash
git clone <your-repo-url>
cd Playlist
npm install
```

### 2. Environment (optional, for YouTube play)

To enable search and playback:

1. Open [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create or select a project.
2. Enable **YouTube Data API v3**.
3. Create an **API key** (Credentials → Create credentials → API key).
4. In the project root, create `.env` or `.env.local`:

```env
VITE_YOUTUBE_API_KEY=your_api_key_here
```

5. Restart the dev server after changing env.

Without this key, the app still runs; only YouTube search and play are disabled.

### 3. Run locally

```bash
npm run dev
```

Open the URL shown (e.g. `http://localhost:5173`).

### 4. Build for production

```bash
npm run build
```

Output is in `dist/`. Serve that folder with any static host (e.g. Netlify, Vercel, GitHub Pages). For client-side routing, configure your host to serve `index.html` for all routes.

---

## Usage

- **Import CSV**: Use “Import CSV” and choose a file with headers `Artist`, `Song Title`, `Album`, `Year`. The playlist is saved and appears as a badge next to “Add track”.
- **Playlists**: Click a badge to load and auto-play that playlist. Right-click a badge for “Edit Name” or “Delete”.
- **Player**: “Play List” / “Play first track” start playback; use the circular controls for previous, play/pause, next, and stop. “Sample this Playlist” plays short clips (3–13 s per track).
- **Export**: “Export playlists (JSON)” downloads `playlists.json`; “Import playlists (JSON)” restores from that file.

---

## CSV format

```csv
Artist,Song Title,Album,Year
Gang of Four,To Hell with Poverty,Entertainment!,1979
Television,Marquee Moon,Marquee Moon,1977
```

---

## Scripts

| Command        | Description              |
|----------------|--------------------------|
| `npm run dev`  | Start dev server         |
| `npm run build`| Production build to `dist/` |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint               |

---

## License

Use and modify as you like. YouTube playback is subject to [YouTube Terms of Service](https://www.youtube.com/t/terms) and [Google API Terms](https://developers.google.com/terms).

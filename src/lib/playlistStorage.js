const STORAGE_KEY = 'playlist-app-saved';

/**
 * @typedef {{ id: string, name: string, tracks: Array<{ id: string, artist: string, songTitle: string, album: string, year: string }>, createdAt: string }} SavedPlaylist
 */

/**
 * @returns {SavedPlaylist[]}
 */
export function getSavedPlaylists() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * @param {SavedPlaylist} playlist
 */
export function savePlaylist(playlist) {
  const list = getSavedPlaylists();
  const idx = list.findIndex((p) => p.id === playlist.id);
  const entry = {
    id: playlist.id,
    name: playlist.name,
    tracks: playlist.tracks.map((t) => ({
      id: t.id || crypto.randomUUID(),
      artist: t.artist || '',
      songTitle: t.songTitle || '',
      album: t.album || '',
      year: t.year || '',
    })),
    createdAt: playlist.createdAt || new Date().toISOString(),
  };
  if (idx >= 0) {
    list[idx] = { ...entry, createdAt: list[idx].createdAt };
  } else {
    list.push(entry);
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return entry;
}

/**
 * @param {string} name
 * @param {SavedPlaylist['tracks']} tracks
 * @returns {SavedPlaylist}
 */
export function addPlaylist(name, tracks) {
  const playlist = {
    id: crypto.randomUUID(),
    name: name.trim() || 'Untitled playlist',
    tracks: tracks.map((t) => ({
      id: t.id || crypto.randomUUID(),
      artist: t.artist || '',
      songTitle: t.songTitle || '',
      album: t.album || '',
      year: t.year || '',
    })),
    createdAt: new Date().toISOString(),
  };
  const list = getSavedPlaylists();
  list.push(playlist);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return playlist;
}

/**
 * @param {string} id
 */
export function deletePlaylist(id) {
  const list = getSavedPlaylists().filter((p) => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

/**
 * @param {string} id
 * @returns {SavedPlaylist | null}
 */
export function getPlaylistById(id) {
  return getSavedPlaylists().find((p) => p.id === id) ?? null;
}

/**
 * @param {string} id
 * @param {string} newName
 */
export function renamePlaylist(id, newName) {
  const pl = getPlaylistById(id);
  if (!pl) return;
  savePlaylist({ ...pl, name: (newName || '').trim() || pl.name });
}

/**
 * @returns {string} JSON string of all saved playlists
 */
export function exportPlaylistsToJSON() {
  return JSON.stringify(getSavedPlaylists(), null, 2);
}

/**
 * Replace saved playlists with data from JSON string.
 * @param {string} jsonString
 * @returns {boolean} success
 */
export function importPlaylistsFromJSON(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    const list = Array.isArray(parsed) ? parsed : [];
    const valid = list.filter(
      (p) => p && typeof p.id === 'string' && typeof p.name === 'string' && Array.isArray(p.tracks)
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
    return true;
  } catch {
    return false;
  }
}

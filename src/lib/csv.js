/**
 * Parse CSV text with header row.
 * Expects: Artist, Song Title, Album, Year
 */
export function parsePlaylistCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headerParts = parseCSVLine(lines[0].trim()).map((h) => h.toLowerCase().trim());
  const rows = lines.slice(1);
  const tracks = [];

  const col = (name) => headerParts.indexOf(name);

  for (let i = 0; i < rows.length; i++) {
    const parts = parseCSVLine(rows[i]);
    if (parts.length < 2) continue;

    const get = (name) => {
      const idx = col(name);
      return idx >= 0 && parts[idx] !== undefined ? String(parts[idx]).trim() : '';
    };

    const artist = (col('artist') >= 0 ? get('artist') : parts[0]?.trim()) || '';
    const songTitle = (col('song title') >= 0 ? get('song title') : parts[1]?.trim()) || '';
    const album = (col('album') >= 0 ? get('album') : parts[2]?.trim()) || '';
    const year = (col('year') >= 0 ? get('year') : parts[3]?.trim()) || '';

    if (artist || songTitle) {
      tracks.push({
        id: crypto.randomUUID(),
        artist,
        songTitle,
        album,
        year,
      });
    }
  }

  return tracks;
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (inQuotes) {
      current += c;
    } else if (c === ',') {
      result.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  result.push(current.trim());
  return result;
}

export function exportPlaylistCSV(tracks) {
  const header = 'Artist,Song Title,Album,Year';
  const rows = tracks.map(
    (t) =>
      `"${(t.artist || '').replace(/"/g, '""')}","${(t.songTitle || '').replace(/"/g, '""')}","${(t.album || '').replace(/"/g, '""')}","${t.year || ''}"`
  );
  return [header, ...rows].join('\r\n');
}

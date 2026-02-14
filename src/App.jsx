import { useRef, useState, useEffect } from 'react';
import { usePlaylist } from './hooks/usePlaylist';
import { useYouTubePlayer } from './hooks/useYouTubePlayer';
import { exportPlaylistCSV, parsePlaylistCSV } from './lib/csv';
import {
  getSavedPlaylists,
  addPlaylist,
  savePlaylist,
  deletePlaylist,
  getPlaylistById,
  renamePlaylist,
  exportPlaylistsToJSON,
  importPlaylistsFromJSON,
} from './lib/playlistStorage';

function App() {
  const fileInputRef = useRef(null);
  const {
    tracks,
    shuffledOrder,
    addTrack,
    updateTrack,
    removeTrack,
    reorderTrack,
    importFromCSV,
    clearPlaylist,
    replaceTracks,
    shuffle,
    unshuffle,
    getPlayOrder,
    isShuffled,
  } = usePlaylist([]);

  const [savedPlaylists, setSavedPlaylists] = useState(() => getSavedPlaylists());
  const [currentPlaylistId, setCurrentPlaylistId] = useState(null);
  const [currentPlaylistName, setCurrentPlaylistName] = useState('');
  const [contextMenu, setContextMenu] = useState(null);
  const [renameDialog, setRenameDialog] = useState(null);
  const jsonInputRef = useRef(null);

  const refreshSavedPlaylists = () => setSavedPlaylists(getSavedPlaylists());

  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [contextMenu]);

  const {
    ready: ytReady,
    loading: ytLoading,
    error: ytError,
    currentVideoId,
    playing,
    loadAndPlay,
    play,
    pause,
    stop,
  } = useYouTubePlayer('youtube-player-container');

  const playOrder = getPlayOrder();
  const hasApiKey = !!import.meta.env.VITE_YOUTUBE_API_KEY;
  const [currentPlayIndex, setCurrentPlayIndex] = useState(null);
  const [sampleSeconds, setSampleSeconds] = useState(3);
  const [isSampling, setIsSampling] = useState(false);
  const sampleTimerStartedForRef = useRef(null);
  const playOrderRef = useRef(playOrder);
  playOrderRef.current = playOrder;

  const playTrackAtIndex = (index) => {
    if (index < 0 || index >= playOrder.length) return;
    setCurrentPlayIndex(index);
    loadAndPlay(playOrder[index]);
  };

  const startSampling = () => {
    if (playOrder.length === 0) return;
    setIsSampling(true);
    setCurrentPlayIndex(0);
    sampleTimerStartedForRef.current = null;
    loadAndPlay(playOrder[0]).then(() => {
      setTimeout(() => play(), 400);
    });
  };

  useEffect(() => {
    const order = playOrderRef.current;
    if (!isSampling || !playing || !currentVideoId || order.length === 0) return;
    if (sampleTimerStartedForRef.current === currentPlayIndex) return;
    sampleTimerStartedForRef.current = currentPlayIndex;
    const index = currentPlayIndex;
    const ms = sampleSeconds * 1000;
    const t = setTimeout(() => {
      stop();
      sampleTimerStartedForRef.current = null;
      const nextOrder = playOrderRef.current;
      if (index + 1 < nextOrder.length) {
        setCurrentPlayIndex(index + 1);
        loadAndPlay(nextOrder[index + 1]).then(() => {
          setTimeout(() => play(), 400);
        });
      } else {
        setIsSampling(false);
        setCurrentPlayIndex(null);
      }
    }, ms);
    return () => clearTimeout(t);
  }, [isSampling, playing, currentVideoId, currentPlayIndex, sampleSeconds, stop, loadAndPlay, play]);

  const handleLoadPlaylist = (id) => {
    const pl = getPlaylistById(id);
    if (!pl) return;
    replaceTracks(pl.tracks);
    setCurrentPlaylistId(pl.id);
    setCurrentPlaylistName(pl.name);
    setCurrentPlayIndex(null);
  };

  const handlePlayPlaylist = (id) => {
    handleLoadPlaylist(id);
    const pl = getPlaylistById(id);
    if (pl?.tracks?.length) {
      setTimeout(() => playTrackAtIndex(0), 0);
    }
  };

  const handleSavePlaylist = () => {
    if (tracks.length === 0) return;
    if (currentPlaylistId) {
      const existing = getPlaylistById(currentPlaylistId);
      savePlaylist({
        id: currentPlaylistId,
        name: (existing?.name ?? currentPlaylistName) || 'Untitled playlist',
        tracks,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      });
    } else {
      const name = window.prompt('Playlist name:', currentPlaylistName || 'My playlist')?.trim() || 'Untitled playlist';
      const added = addPlaylist(name, tracks);
      setCurrentPlaylistId(added.id);
      setCurrentPlaylistName(added.name);
    }
    refreshSavedPlaylists();
  };

  const handleDeletePlaylist = (id) => {
    if (!window.confirm('Delete this playlist?')) return;
    deletePlaylist(id);
    if (currentPlaylistId === id) {
      clearPlaylist();
      setCurrentPlaylistId(null);
      setCurrentPlaylistName('');
      setCurrentPlayIndex(null);
    }
    refreshSavedPlaylists();
  };

  const handleRenamePlaylist = (id, newName) => {
    const trimmed = (newName || '').trim();
    if (!trimmed) return;
    renamePlaylist(id, trimmed);
    if (currentPlaylistId === id) setCurrentPlaylistName(trimmed);
    refreshSavedPlaylists();
    setRenameDialog(null);
  };

  const handleExportPlaylistsJSON = () => {
    const json = exportPlaylistsToJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'playlists.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportPlaylistsJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result;
      if (typeof text === 'string' && importPlaylistsFromJSON(text)) {
        refreshSavedPlaylists();
      } else {
        alert('Invalid playlists JSON file.');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleNewPlaylist = () => {
    clearPlaylist();
    setCurrentPlaylistId(null);
    setCurrentPlaylistName('');
    setCurrentPlayIndex(null);
  };

  const handleDeleteTrack = (trackId) => {
    const newTracks = tracks.filter((t) => t.id !== trackId);
    replaceTracks(newTracks);
    if (currentPlaylistId) {
      const existing = getPlaylistById(currentPlaylistId);
      if (existing) {
        savePlaylist({ ...existing, tracks: newTracks });
        refreshSavedPlaylists();
      }
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result;
      if (typeof text !== 'string') {
        e.target.value = '';
        return;
      }
      const parsedTracks = parsePlaylistCSV(text);
      if (parsedTracks.length === 0) {
        alert('No tracks found in the CSV.');
        e.target.value = '';
        return;
      }
      const name = (file.name || '').replace(/\.csv$/i, '').trim() || 'Imported playlist';
      const added = addPlaylist(name, parsedTracks);
      replaceTracks(added.tracks);
      setCurrentPlaylistId(added.id);
      setCurrentPlaylistName(added.name);
      setCurrentPlayIndex(null);
      refreshSavedPlaylists();
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleExport = () => {
    const csv = exportPlaylistCSV(tracks);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'playlist.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Simple Playlist
          </h1>
          <p className="text-zinc-400 mt-1">
            Import CSV, manage tracks, shuffle, and play via YouTube.
          </p>
        </header>

        {/* Import / Export / Shuffle */}
        <div className="flex flex-wrap gap-3 mb-6">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportPlaylistsJSON}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium transition"
          >
            Import CSV
          </button>
          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="px-4 py-2 rounded-lg bg-zinc-600 hover:bg-zinc-500 text-white font-medium transition"
          >
            Import playlists (JSON)
          </button>
          <button
            type="button"
            onClick={handleExportPlaylistsJSON}
            className="px-4 py-2 rounded-lg bg-zinc-600 hover:bg-zinc-500 text-white font-medium transition"
          >
            Export playlists (JSON)
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={tracks.length === 0}
            className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium transition"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={isShuffled ? unshuffle : shuffle}
            disabled={tracks.length < 2}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium transition"
          >
            {isShuffled ? 'Unshuffle' : 'Shuffle'}
          </button>
          {tracks.length > 0 && (
            <>
              <button
                type="button"
                onClick={handleSavePlaylist}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
              >
                {currentPlaylistId ? 'Save playlist' : 'Save as new playlist'}
              </button>
              <button
                type="button"
                onClick={handleNewPlaylist}
                className="px-4 py-2 rounded-lg bg-zinc-600 hover:bg-zinc-500 text-zinc-200 font-medium transition"
              >
                New playlist
              </button>
              <button
                type="button"
                onClick={clearPlaylist}
                className="px-4 py-2 rounded-lg bg-red-900/50 hover:bg-red-800/50 text-red-300 font-medium transition"
              >
                Clear all
              </button>
            </>
          )}
        </div>

        {/* YouTube player */}
        <section className="mb-8">
          {!hasApiKey && (
            <p className="text-amber-500/90 text-sm mb-2">
              Set VITE_YOUTUBE_API_KEY in .env to search and play from YouTube.
            </p>
          )}
          <div
            id="youtube-player-container"
            className="rounded-xl overflow-hidden bg-black aspect-video max-h-48 w-full"
          />
          {ytReady && playOrder.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => playTrackAtIndex(0)}
                className="px-4 py-2 rounded-lg bg-zinc-600 hover:bg-zinc-500 text-white font-medium"
              >
                Play List
              </button>
              <button
                type="button"
                onClick={() => playTrackAtIndex(0)}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-medium"
              >
                Play first track
              </button>
              <span className="text-zinc-500 text-sm">Sample:</span>
              {[3, 5, 8, 13].map((sec) => (
                <label key={sec} className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="sampleSeconds"
                    value={sec}
                    checked={sampleSeconds === sec}
                    onChange={() => setSampleSeconds(sec)}
                    disabled={isSampling}
                    className="rounded-full border-zinc-600 text-amber-500 focus:ring-amber-500"
                  />
                  <span className="text-sm text-zinc-300">{sec}s</span>
                </label>
              ))}
              <button
                type="button"
                onClick={startSampling}
                disabled={isSampling}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm transition"
              >
                {isSampling ? 'Sampling…' : 'Sample this Playlist'}
              </button>
            </div>
          )}
          {/* Player controls: previous, play/pause, next, stop */}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {hasApiKey && ytReady && playOrder.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => playTrackAtIndex((currentPlayIndex ?? 0) - 1)}
                  disabled={currentPlayIndex === null || currentPlayIndex <= 0}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-700 text-zinc-200 shadow-md transition-all hover:bg-zinc-600 hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-zinc-700 disabled:hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 active:shadow active:scale-[0.98]"
                  title="Previous track"
                  aria-label="Previous track"
                >
                  <span className="sr-only">Previous</span>
                  <span className="text-xl">⏮</span>
                </button>
                <button
                  type="button"
                  onClick={currentVideoId ? (playing ? pause : play) : () => playTrackAtIndex(currentPlayIndex ?? 0)}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white shadow-lg transition-all hover:bg-red-500 hover:shadow-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 active:shadow-md active:scale-[0.97]"
                  title={playing ? 'Pause' : 'Play'}
                  aria-label={playing ? 'Pause' : 'Play'}
                >
                  <span className="sr-only">{playing ? 'Pause' : 'Play'}</span>
                  <span className="text-2xl">{playing ? '⏸' : '▶'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => playTrackAtIndex((currentPlayIndex ?? 0) + 1)}
                  disabled={currentPlayIndex === null || currentPlayIndex >= playOrder.length - 1}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-700 text-zinc-200 shadow-md transition-all hover:bg-zinc-600 hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-zinc-700 disabled:hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 active:shadow active:scale-[0.98]"
                  title="Next track"
                  aria-label="Next track"
                >
                  <span className="sr-only">Next</span>
                  <span className="text-xl">⏭</span>
                </button>
                {currentVideoId && (
                  <button
                    type="button"
                    onClick={() => { stop(); setCurrentPlayIndex(null); setIsSampling(false); }}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-700 text-zinc-200 shadow-md transition-all hover:bg-zinc-600 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900 active:shadow active:scale-[0.98]"
                    title="Stop"
                    aria-label="Stop"
                  >
                    <span className="sr-only">Stop</span>
                    <span className="text-xl">⏹</span>
                  </button>
                )}
                {currentPlayIndex !== null && playOrder[currentPlayIndex] && (
                  <span className="ml-2 text-sm text-zinc-400 truncate max-w-[200px]" title={`${playOrder[currentPlayIndex].artist} – ${playOrder[currentPlayIndex].songTitle}`}>
                    {currentPlayIndex + 1} / {playOrder.length} · {playOrder[currentPlayIndex].artist} – {playOrder[currentPlayIndex].songTitle}
                  </span>
                )}
              </>
            )}
          </div>
          {ytLoading && <p className="text-sm text-zinc-400">Searching YouTube…</p>}
          {ytError && <p className="text-sm text-red-400">{ytError}</p>}
        </section>

        {/* Add track form + playlist badges inline */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <AddTrackForm onAdd={addTrack} />
          {savedPlaylists.length > 0 && (
            <>
              <span className="text-sm text-zinc-500">Playlists:</span>
              {savedPlaylists.map((pl) => {
                const label = pl.name.length > 20 ? pl.name.slice(0, 20) + '…' : pl.name;
                return (
                  <button
                    key={pl.id}
                    type="button"
                    onClick={() => handlePlayPlaylist(pl.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setContextMenu({ x: e.clientX, y: e.clientY, playlistId: pl.id, playlistName: pl.name });
                    }}
                    title={pl.name}
                    className="px-3 py-1.5 rounded-full bg-zinc-700 hover:bg-zinc-600 text-zinc-200 text-sm font-medium max-w-[20ch] truncate transition"
                  >
                    {label}
                  </button>
                );
              })}
            </>
          )}
        </div>

        {contextMenu && (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            playlistName={contextMenu.playlistName}
            onEditName={() => {
              setRenameDialog({ playlistId: contextMenu.playlistId, currentName: contextMenu.playlistName || '' });
              setContextMenu(null);
            }}
            onDelete={() => {
              handleDeletePlaylist(contextMenu.playlistId);
              setContextMenu(null);
            }}
            onClose={() => setContextMenu(null)}
          />
        )}

        {renameDialog && (
          <RenameDialog
            currentName={renameDialog.currentName}
            onSave={(newName) => handleRenamePlaylist(renameDialog.playlistId, newName)}
            onCancel={() => setRenameDialog(null)}
          />
        )}

        {/* Play order (for playback) */}
        <section className="mb-8">
          <h2 className="text-lg font-semibold text-zinc-200 mb-3">
            Play order {isShuffled && '(shuffled)'}
          </h2>
          <ul className="space-y-1 rounded-lg bg-zinc-900/50 p-2 max-h-64 overflow-y-auto">
            {playOrder.map((track, index) => (
              <li
                key={track.id}
                className="flex items-center gap-2 py-2 px-3 rounded-md hover:bg-zinc-800/50 group"
              >
                <span className="text-zinc-500 w-6 text-sm tabular-nums">
                  {index + 1}.
                </span>
                <span className="flex-1 truncate text-zinc-200">
                  {track.artist} – {track.songTitle}
                </span>
                {hasApiKey && ytReady && (
                  <button
                    type="button"
                    onClick={() => playTrackAtIndex(index)}
                    className="opacity-0 group-hover:opacity-100 px-2 py-1 rounded bg-red-600/80 hover:bg-red-500 text-white text-sm font-medium transition"
                  >
                    Play
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Full playlist CRUD */}
        <section>
          <h2 className="text-lg font-semibold text-zinc-200 mb-3">
            All tracks ({tracks.length})
          </h2>
          <ul className="space-y-2">
            {tracks.map((track, index) => (
              <TrackRow
                key={track.id}
                track={track}
                index={index}
                total={tracks.length}
                onUpdate={(updates) => updateTrack(track.id, updates)}
                onRemove={() => handleDeleteTrack(track.id)}
                onReorder={(dir) => reorderTrack(track.id, dir)}
                onPlay={hasApiKey && ytReady ? () => {
                  const playIndex = playOrder.findIndex((t) => t.id === track.id);
                  if (playIndex >= 0) playTrackAtIndex(playIndex);
                  else loadAndPlay(track);
                } : null}
              />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

function ContextMenu({ x, y, playlistName, onEditName, onDelete, onClose }) {
  return (
    <div
      className="fixed z-50 min-w-[140px] rounded-lg bg-zinc-800 border border-zinc-700 shadow-xl py-1"
      style={{ left: x, top: y }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => { onEditName(); onClose(); }}
        className="w-full px-3 py-2 text-left text-sm text-zinc-200 hover:bg-zinc-700 rounded-t-lg"
      >
        Edit Name
      </button>
      <button
        type="button"
        onClick={() => { onDelete(); onClose(); }}
        className="w-full px-3 py-2 text-left text-sm text-red-400 hover:bg-zinc-700 rounded-b-lg"
      >
        Delete
      </button>
    </div>
  );
}

function RenameDialog({ currentName, onSave, onCancel }) {
  const [value, setValue] = useState(currentName);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(value);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onCancel}>
      <div
        className="rounded-lg bg-zinc-800 border border-zinc-700 shadow-xl p-4 w-full max-w-sm mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm font-medium text-zinc-300 mb-2">Rename playlist</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            placeholder="Playlist name"
          />
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onCancel} className="px-3 py-1.5 rounded-lg bg-zinc-700 text-zinc-300 text-sm">
              Cancel
            </button>
            <button type="submit" className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AddTrackForm({ onAdd, className = '' }) {
  const [artist, setArtist] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [album, setAlbum] = useState('');
  const [year, setYear] = useState('');
  const [editing, setEditing] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!artist.trim() && !songTitle.trim()) return;
    onAdd({ artist: artist.trim(), songTitle: songTitle.trim(), album: album.trim(), year: year.trim() });
    setArtist('');
    setSongTitle('');
    setAlbum('');
    setYear('');
    setEditing(false);
  };

  return (
    <div className={className}>
      {!editing ? (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="px-4 py-2 rounded-lg border border-dashed border-zinc-600 text-zinc-400 hover:border-amber-500/50 hover:text-amber-400 transition"
        >
          + Add track
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-3 items-end p-4 rounded-lg bg-zinc-900/50">
          <input
            type="text"
            placeholder="Artist"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            className="flex-1 min-w-[120px] px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
          <input
            type="text"
            placeholder="Song title"
            value={songTitle}
            onChange={(e) => setSongTitle(e.target.value)}
            className="flex-1 min-w-[120px] px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
          <input
            type="text"
            placeholder="Album"
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            className="w-32 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
          <input
            type="text"
            placeholder="Year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="w-16 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-white placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium"
            >
              Add
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-zinc-300"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function TrackRow({ track, index, total, onUpdate, onRemove, onReorder, onPlay }) {
  const [editing, setEditing] = useState(false);
  const [artist, setArtist] = useState(track.artist);
  const [songTitle, setSongTitle] = useState(track.songTitle);
  const [album, setAlbum] = useState(track.album);
  const [year, setYear] = useState(track.year);

  const saveEdit = () => {
    onUpdate({ artist, songTitle, album, year });
    setEditing(false);
  };

  return (
    <li className="flex items-center gap-2 py-2 px-3 rounded-lg bg-zinc-900/50 border border-zinc-800/50">
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          onClick={() => onReorder('up')}
          disabled={index === 0}
          className="p-1 rounded text-zinc-500 hover:bg-zinc-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Move up"
        >
          ↑
        </button>
        <button
          type="button"
          onClick={() => onReorder('down')}
          disabled={index === total - 1}
          className="p-1 rounded text-zinc-500 hover:bg-zinc-700 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Move down"
        >
          ↓
        </button>
      </div>
      {editing ? (
        <div className="flex-1 flex flex-wrap gap-2 items-center">
          <input
            type="text"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            className="flex-1 min-w-[100px] px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-sm text-white"
            placeholder="Artist"
          />
          <input
            type="text"
            value={songTitle}
            onChange={(e) => setSongTitle(e.target.value)}
            className="flex-1 min-w-[100px] px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-sm text-white"
            placeholder="Title"
          />
          <input
            type="text"
            value={album}
            onChange={(e) => setAlbum(e.target.value)}
            className="w-24 px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-sm text-white"
            placeholder="Album"
          />
          <input
            type="text"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="w-12 px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-sm text-white"
            placeholder="Year"
          />
          <button
            type="button"
            onClick={saveEdit}
            className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-sm"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="px-2 py-1 rounded bg-zinc-700 text-zinc-300 text-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="px-2 py-1 rounded text-sm text-red-400 hover:bg-zinc-700 hover:text-red-300 border border-red-900/50"
            title="Delete track (removes from playlist and saved playlist)"
          >
            Delete
          </button>
        </div>
      ) : (
        <>
          <div className="flex-1 min-w-0">
            <span className="text-zinc-200 font-medium truncate block">
              {track.artist || '—'}
            </span>
            <span className="text-zinc-400 text-sm truncate block">
              {track.songTitle || '—'}
              {track.album && ` · ${track.album}`}
              {track.year && ` (${track.year})`}
            </span>
          </div>
          <div className="flex items-center gap-1">
            {onPlay && (
              <button
                type="button"
                onClick={onPlay}
                className="p-1.5 rounded bg-red-600/80 hover:bg-red-500 text-white text-sm"
                title="Play on YouTube"
              >
                ▶
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="p-1.5 rounded text-zinc-500 hover:bg-zinc-700 hover:text-white"
              title="Edit"
            >
              ✎
            </button>
          </div>
        </>
      )}
    </li>
  );
}

export default App;

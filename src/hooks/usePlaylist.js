import { useState, useCallback, useRef } from 'react';
import { parsePlaylistCSV } from '../lib/csv';

export function usePlaylist(initialTracks = []) {
  const [tracks, setTracks] = useState(initialTracks);
  const [shuffledOrder, setShuffledOrder] = useState(null); // null = use original order
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;

  const addTrack = useCallback((track) => {
    const t = {
      ...track,
      id: track.id || crypto.randomUUID(),
    };
    setTracks((prev) => [...prev, t]);
    return t.id;
  }, []);

  const updateTrack = useCallback((id, updates) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
    setShuffledOrder(null);
  }, []);

  const removeTrack = useCallback((id) => {
    setTracks((prev) => prev.filter((t) => t.id !== id));
    setShuffledOrder((prev) => (prev ? prev.filter((i) => i !== id) : null));
  }, []);

  const reorderTrack = useCallback((id, direction) => {
    setTracks((prev) => {
      const idx = prev.findIndex((t) => t.id === id);
      if (idx < 0 || (direction === 'up' && idx === 0) || (direction === 'down' && idx === prev.length - 1))
        return prev;
      const next = [...prev];
      const swap = direction === 'up' ? idx - 1 : idx + 1;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return next;
    });
    setShuffledOrder(null);
  }, []);

  const importFromCSV = useCallback((csvText) => {
    const imported = parsePlaylistCSV(csvText);
    const withIds = imported.map((t) => ({ ...t, id: t.id || crypto.randomUUID() }));
    setTracks((prev) => [...prev, ...withIds]);
    setShuffledOrder(null);
    return withIds.length;
  }, []);

  const clearPlaylist = useCallback(() => {
    setTracks([]);
    setShuffledOrder(null);
  }, []);

  const replaceTracks = useCallback((newTracks) => {
    const withIds = (newTracks || []).map((t) => ({
      ...t,
      id: t.id || crypto.randomUUID(),
    }));
    setTracks(withIds);
    setShuffledOrder(null);
  }, []);

  const shuffle = useCallback(() => {
    const current = tracksRef.current;
    const ids = current.map((t) => t.id);
    const shuffled = [...ids];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setShuffledOrder(shuffled);
  }, []);

  const unshuffle = useCallback(() => {
    setShuffledOrder(null);
  }, []);

  const getPlayOrder = useCallback(() => {
    if (shuffledOrder && shuffledOrder.length === tracks.length) {
      return shuffledOrder
        .map((id) => tracks.find((t) => t.id === id))
        .filter(Boolean);
    }
    return [...tracks];
  }, [tracks, shuffledOrder]);

  return {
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
    isShuffled: shuffledOrder !== null,
  };
}

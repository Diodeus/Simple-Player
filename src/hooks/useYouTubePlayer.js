import { useState, useCallback, useRef, useEffect } from 'react';
import { loadYouTubeIframeAPI } from '../lib/youtube';
import { searchYouTube } from '../lib/youtube';

export function useYouTubePlayer(containerId = 'youtube-player-container') {
  const [ready, setReady] = useState(false);
  const [currentVideoId, setCurrentVideoId] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const playerRef = useRef(null);

  useEffect(() => {
    loadYouTubeIframeAPI(() => {
      if (window.YT && window.YT.Player) {
        setReady(true);
      }
    });
  }, []);

  const createPlayer = useCallback(
    (videoId) => {
      const container = document.getElementById(containerId);
      if (!container || !window.YT?.Player) return null;
      container.innerHTML = '';
      const player = new window.YT.Player(container, {
        height: '200',
        width: '100%',
        videoId: videoId || undefined,
        playerVars: {
          autoplay: 0,
          modestbranding: 1,
          rel: 0,
        },
        events: {
          onStateChange: (e) => {
            setPlaying(e.data === window.YT.PlayerState.PLAYING);
          },
        },
      });
      playerRef.current = player;
      return player;
    },
    [containerId]
  );

  const loadAndPlay = useCallback(
    async (videoIdOrTrack) => {
      setError(null);
      let videoId = null;

      if (typeof videoIdOrTrack === 'string') {
        videoId = videoIdOrTrack;
      } else if (videoIdOrTrack?.artist != null || videoIdOrTrack?.songTitle != null) {
        setLoading(true);
        videoId = await searchYouTube(
          videoIdOrTrack.artist || '',
          videoIdOrTrack.songTitle || ''
        );
        setLoading(false);
        if (!videoId) {
          setError(`Could not find: ${videoIdOrTrack.artist} - ${videoIdOrTrack.songTitle}`);
          return;
        }
      }

      if (!videoId) return;

      setCurrentVideoId(videoId);
      if (!playerRef.current) {
        createPlayer(videoId);
      } else {
        playerRef.current.loadVideoById(videoId);
      }
    },
    [createPlayer]
  );

  const play = useCallback(() => {
    if (playerRef.current?.playVideo) playerRef.current.playVideo();
  }, []);

  const pause = useCallback(() => {
    if (playerRef.current?.pauseVideo) playerRef.current.pauseVideo();
  }, []);

  const stop = useCallback(() => {
    if (playerRef.current?.stopVideo) playerRef.current.stopVideo();
    setPlaying(false);
    setCurrentVideoId(null);
  }, []);

  const initPlayer = useCallback(() => {
    if (ready && !playerRef.current) {
      createPlayer(currentVideoId || undefined);
    }
  }, [ready, currentVideoId, createPlayer]);

  return {
    ready,
    loading,
    error,
    currentVideoId,
    playing,
    loadAndPlay,
    play,
    pause,
    stop,
    initPlayer,
    createPlayer,
  };
}

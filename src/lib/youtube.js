const YOUTUBE_API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY || '';

/**
 * Search YouTube for a video by artist + song title.
 * Returns the first video id or null.
 */
export async function searchYouTube(artist, songTitle) {
  if (!YOUTUBE_API_KEY) {
    console.warn('VITE_YOUTUBE_API_KEY not set. Add it to .env for search/play.');
    return null;
  }
  const q = `${artist} ${songTitle}`.trim();
  if (!q) return null;

  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('type', 'video');
  url.searchParams.set('maxResults', '1');
  url.searchParams.set('q', q);
  url.searchParams.set('key', YOUTUBE_API_KEY);

  try {
    const res = await fetch(url.toString());
    const data = await res.json();
    if (data.error) {
      console.error('YouTube API error:', data.error);
      return null;
    }
    const item = data.items?.[0];
    return item?.id?.videoId || null;
  } catch (err) {
    console.error('YouTube search failed:', err);
    return null;
  }
}

/**
 * Load the YouTube IFrame API script and call onReady when done.
 */
export function loadYouTubeIframeAPI(onReady) {
  if (window.YT?.Player) {
    onReady();
    return;
  }
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  const first = document.getElementsByTagName('script')[0];
  first.parentNode.insertBefore(tag, first);
  window.onYouTubeIframeAPIReady = onReady;
}

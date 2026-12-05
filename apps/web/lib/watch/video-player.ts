import { preconnect } from "react-dom";

declare global {
  interface Window {
    YT: typeof YT;
    onYouTubeIframeAPIReady: () => void;
  }
}

export interface VideoPlayer {
  play(): void;
  pause(): void;
  seekTo(seconds: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  setPlaybackRate(rate: number): void;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  destroy(): void;
  /** Title and channel from the player (add-video preview). */
  videoInfo?(): { title: string; author: string };
  /** Caption languages the player offers, or null when it can't tell (add-video preview, F-05). */
  captionLanguages?(): Promise<string[] | null>;
}

export interface VideoPlayerEvents {
  onReady(): void;
  onPlayingChange(playing: boolean): void;
  onBuffering?(buffering: boolean): void;
  onError(code: number): void;
}

export type VideoPlayerFactory = (
  host: HTMLElement,
  options: { youtubeVideoId: string; startSeconds: number },
  events: VideoPlayerEvents,
) => Promise<VideoPlayer>;

interface CaptionsApi {
  loadModule?(module: string): void;
  getOption?(module: string, option: string): unknown;
}

export const CAPTION_TRACKS_WAIT_MS = 3000;

async function captionLanguages(player: CaptionsApi): Promise<string[] | null> {
  player.loadModule?.("captions");
  const end = Date.now() + CAPTION_TRACKS_WAIT_MS;
  while (Date.now() < end) {
    const list = player.getOption?.("captions", "tracklist");
    if (Array.isArray(list) && list.length > 0)
      return list.map((track: { languageCode?: unknown }) => String(track.languageCode ?? "")).filter(Boolean);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  return null;
}

let apiReady: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  apiReady ??= new Promise((resolve) => {
    const previous = window.onYouTubeIframeAPIReady as (() => void) | undefined;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve();
    };
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  });
  return apiReady;
}

const YOUTUBE_HOSTS = ["https://www.youtube.com", "https://i.ytimg.com", "https://www.google.com"];

export function preloadYouTube() {
  for (const host of YOUTUBE_HOSTS) preconnect(host);
  void loadYouTubeApi();
}

export const youtubePlayerFactory: VideoPlayerFactory = async (
  host,
  { youtubeVideoId, startSeconds },
  events,
) => {
  await loadYouTubeApi();
  const player = new window.YT.Player(host, {
    videoId: youtubeVideoId,
    width: "100%",
    height: "100%",
    playerVars: {
      controls: 0,
      disablekb: 1,
      rel: 0,
      playsinline: 1,
      iv_load_policy: 3,
      cc_load_policy: 0,
      start: Math.floor(startSeconds),
    },
    events: {
      onReady: () => events.onReady(),
      onStateChange: (event) => {
        const { PLAYING, PAUSED, ENDED, BUFFERING } = window.YT.PlayerState;
        events.onBuffering?.(event.data === BUFFERING);
        if (event.data === PLAYING) events.onPlayingChange(true);
        else if (event.data === PAUSED || event.data === ENDED)
          events.onPlayingChange(false);
      },
      onError: (event) => events.onError(event.data),
    },
  });
  return {
    play: () => player.playVideo(),
    pause: () => player.pauseVideo(),
    seekTo: (seconds) => player.seekTo(seconds, true),
    getCurrentTime: () => player.getCurrentTime(),
    getDuration: () => player.getDuration(),
    setPlaybackRate: (rate) => player.setPlaybackRate(rate),
    setVolume: (volume) => player.setVolume(volume),
    mute: () => player.mute(),
    unMute: () => player.unMute(),
    destroy: () => player.destroy(),
    videoInfo: () => {
      const data = (player as unknown as { getVideoData(): { title?: string; author?: string } }).getVideoData();
      return { title: data.title ?? "", author: data.author ?? "" };
    },
    captionLanguages: () => captionLanguages(player as unknown as CaptionsApi),
  };
};

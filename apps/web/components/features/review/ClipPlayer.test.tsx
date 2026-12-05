import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { VideoPlayerFactoryContext } from "@/hooks/useVideoPlayer";
import type { VideoPlayer, VideoPlayerEvents, VideoPlayerFactory } from "@/lib/watch/video-player";
import ClipPlayer from "./ClipPlayer";

function renderClip() {
  let events: VideoPlayerEvents | undefined;
  const player: VideoPlayer = {
    play: vi.fn(),
    pause: vi.fn(),
    seekTo: vi.fn(),
    getCurrentTime: () => 9,
    getDuration: () => 600,
    setPlaybackRate: vi.fn(),
    setVolume: vi.fn(),
    mute: vi.fn(),
    unMute: vi.fn(),
    destroy: vi.fn(),
  };
  const factory: VideoPlayerFactory = vi.fn(async (_host, _options, ev) => {
    events = ev;
    setTimeout(() => ev.onReady(), 0);
    return player;
  });
  const view = render(
    <VideoPlayerFactoryContext.Provider value={factory}>
      <ClipPlayer clip={{ youtube_video_id: "abc", start_ms: 9000, end_ms: 12000 }} />
    </VideoPlayerFactoryContext.Provider>,
  );
  return { view, events: () => events! };
}

describe("ClipPlayer cover", () => {
  it("shows the video's thumbnail until it plays, and a spinner while it loads after Play", async () => {
    const { view, events } = renderClip();
    const poster = () => view.container.querySelector("[data-poster]");
    expect(poster()).toHaveAttribute("src", "https://i.ytimg.com/vi/abc/hqdefault.jpg");
    const play = await screen.findByRole("button", { name: "Play clip" });
    await waitFor(() => expect(play).toBeEnabled());
    expect(screen.queryByRole("status", { name: "Loading video" })).toBeNull();

    await userEvent.setup().click(play);
    expect(screen.getByRole("status", { name: "Loading video" })).toBeInTheDocument();
    expect(poster()).not.toBeNull();

    act(() => events().onPlayingChange(true));
    expect(screen.queryByRole("status", { name: "Loading video" })).toBeNull();
    expect(poster()).toBeNull();
  });
});

import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { VideoPlayerFactoryContext } from "@/hooks/useVideoPlayer";
import type { VideoPlayer, VideoPlayerEvents, VideoPlayerFactory } from "@/lib/watch/video-player";
import AddVideoDialog from "./AddVideoDialog";

const trusted = { value: true };
vi.mock("@/lib/extension/trusted", () => ({ isTrustedClick: () => trusted.value }));

const ID = "4Ja5iJtYOPw";
const LINK = `https://www.youtube.com/watch?v=${ID}`;
const TRANSCRIPT = "0:000 SekundenHallo zusammen!\n0:044 SekundenHeute sind wir in Berlin.\n22:0122 Minuten, 1 SekundeTschüss!";

const api = { pastes: [] as unknown[], pasteStatus: 201 };
const extension = {
  installed: true,
  outdated: false,
  signedIn: true,
  result: { state: "sent", video_id: "v1" } as Record<string, unknown>,
  messages: [] as unknown[],
};
const player = { languages: ["de", "en"] as string[] | null, error: null as number | null };

function fakeFactory() {
  const created: (VideoPlayer & { events: VideoPlayerEvents })[] = [];
  const factory: VideoPlayerFactory = vi.fn(async (_host, _options, events) => {
    const p = {
      events,
      play: vi.fn(() => events.onPlayingChange(true)),
      pause: vi.fn(() => events.onPlayingChange(false)),
      seekTo: vi.fn(),
      getCurrentTime: () => 0,
      getDuration: () => 1325,
      setPlaybackRate: vi.fn(),
      setVolume: vi.fn(),
      mute: vi.fn(),
      unMute: vi.fn(),
      destroy: vi.fn(),
      videoInfo: () => ({ title: "Berlin in 24 Stunden", author: "Stadtgeflüster" }),
      captionLanguages: async () => player.languages,
    };
    created.push(p);
    setTimeout(() => (player.error === null ? events.onReady() : events.onError(player.error)), 0);
    return p;
  });
  return { factory, created };
}

function renderDialog() {
  const fake = fakeFactory();
  const Wrapper = createWrapper();
  render(
    <VideoPlayerFactoryContext.Provider value={fake.factory}>
      <Wrapper>
        <AddVideoDialog />
      </Wrapper>
    </VideoPlayerFactoryContext.Provider>,
  );
  return fake;
}

async function open(link = LINK) {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Add video" }));
  const dialog = await screen.findByRole("dialog", { name: "Add a video" });
  await user.type(within(dialog).getByLabelText("Link to a German video"), link);
  return { user, dialog: within(dialog) };
}

beforeEach(() => {
  trusted.value = true;
  api.pastes = [];
  api.pasteStatus = 201;
  Object.assign(extension, { installed: true, outdated: false, signedIn: true, result: { state: "sent", video_id: "v1" }, messages: [] });
  Object.assign(player, { languages: ["de", "en"], error: null });
  vi.stubEnv("NEXT_PUBLIC_EXTENSION_ID", "ext-id");
  vi.stubGlobal("chrome", {
    runtime: {
      get lastError() {
        return extension.installed ? undefined : { message: "Could not establish connection" };
      },
      sendMessage: (_id: string, message: { type: string }, callback: (response: unknown) => void) => {
        extension.messages.push(message);
        setTimeout(() =>
          callback(
            extension.outdated
              ? { ok: false, error: "unknown message" }
              : message.type === "ping"
                ? { installed: true, signed_in: extension.signedIn, version: "0.2.0" }
                : extension.result,
          ),
        );
      },
    },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/user")
        return Response.json({
          id: "u1",
          email: "a@b.test",
          display_name: null,
          native_language: "en",
          learning_language: "de",
          ui_language: "en",
          placement_rank: null,
          onboarded: true,
          is_admin: false,
        });
      if (url.pathname === "/api/videos/transcript") {
        api.pastes.push(JSON.parse(String(init?.body)));
        return api.pasteStatus === 201
          ? Response.json({ video_id: "v2", track_id: "t2", status: "pending" }, { status: 201 })
          : Response.json({ error: "x" }, { status: api.pasteStatus });
      }
      return Response.json({ error: "not found" }, { status: 404 });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("AddVideoDialog", () => {
  it("looks a link up in the embedded player: title, channel, length and subtitles", async () => {
    renderDialog();
    const { dialog } = await open();
    expect(await dialog.findByText("Berlin in 24 Stunden")).toBeInTheDocument();
    expect(await dialog.findByText("Stadtgeflüster · 22:05 · German subtitles found")).toBeInTheDocument();
    expect(dialog.getByText("Can be added")).toBeInTheDocument();
    expect(dialog.getByLabelText("Video preview")).toBeInTheDocument();
  });

  it("says when the link is wrong, the video forbids embedding or has no German subtitles", async () => {
    renderDialog();
    const { user, dialog } = await open("https://vimeo.com/1");
    expect(dialog.getByRole("alert")).toHaveTextContent("That isn't a YouTube video link.");
    await user.clear(dialog.getByLabelText("Link to a German video"));
    player.languages = ["en"];
    await user.type(dialog.getByLabelText("Link to a German video"), LINK);
    expect(await dialog.findByText(/No German subtitles/)).toBeInTheDocument();
    expect(dialog.queryByText("Can be added")).toBeNull();
  });

  it("refuses a video that forbids embedding", async () => {
    player.error = 150;
    renderDialog();
    const { dialog } = await open();
    expect(await dialog.findByRole("alert")).toHaveTextContent("doesn't allow embedding");
    expect(dialog.getByRole("button", { name: "Add and prepare" })).toBeDisabled();
  });

  it("asks the extension to send the embed's track, starting the player muted, and closes", async () => {
    const fake = renderDialog();
    const { user, dialog } = await open();
    await dialog.findByText(/German subtitles found/);
    await user.click(dialog.getByRole("button", { name: "Add and prepare" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(extension.messages).toContainEqual({ type: "send-embed", youtube_video_id: ID });
    expect(fake.created[0]!.mute).toHaveBeenCalled();
    expect(fake.created[0]!.play).toHaveBeenCalled();
  });

  it("shows why the extension couldn't send and keeps the dialog open", async () => {
    extension.result = { state: "no-captions" };
    renderDialog();
    const { user, dialog } = await open();
    await dialog.findByText(/German subtitles found/);
    await user.click(dialog.getByRole("button", { name: "Add and prepare" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("No German captions came through. Try Paste transcript.");
  });

  it("ignores a click that isn't the user's", async () => {
    trusted.value = false;
    renderDialog();
    const { user, dialog } = await open();
    await dialog.findByText(/German subtitles found/);
    await user.click(dialog.getByRole("button", { name: "Add and prepare" }));
    expect(extension.messages).not.toContainEqual(expect.objectContaining({ type: "send-embed" }));
  });

  it("points to the paste tab without the extension, and to connecting it when signed out", async () => {
    extension.installed = false;
    renderDialog();
    const { dialog } = await open();
    expect(await dialog.findByText(/needs the LinguaStream extension/)).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: "Add and prepare" })).toBeDisabled();
  });

  it("links to connecting a signed-out extension", async () => {
    extension.signedIn = false;
    renderDialog();
    const { dialog } = await open();
    expect(await dialog.findByRole("link", { name: "Connect the extension" })).toHaveAttribute("href", "/extension/connect");
    expect(dialog.getByRole("button", { name: "Add and prepare" })).toBeDisabled();
  });

  it("asks to update an extension that doesn't know the add-video messages", async () => {
    extension.outdated = true;
    renderDialog();
    const { dialog } = await open();
    expect(await dialog.findByText(/extension is out of date/)).toBeInTheDocument();
    await dialog.findByText(/German subtitles found/);
    expect(dialog.getByRole("button", { name: "Add and prepare" })).toBeDisabled();
  });

  it("adds a pasted transcript after showing what it read", async () => {
    renderDialog();
    const { user, dialog } = await open();
    await user.click(dialog.getByRole("tab", { name: "Paste transcript" }));
    await dialog.findByText(/German subtitles found/);
    const area = dialog.getByLabelText("Transcript from YouTube");
    await user.click(area);
    await user.paste("Hallo ohne Zeiten");
    expect(dialog.getByRole("alert")).toHaveTextContent("This text has no times.");
    expect(dialog.getByLabelText("Transcript from YouTube")).toHaveAccessibleDescription(/Select the transcript with the mouse/);
    expect(dialog.getByRole("button", { name: "Add and prepare" })).toBeDisabled();
    await user.clear(area);
    await user.click(area);
    await user.paste(TRANSCRIPT);
    expect(dialog.getByRole("status")).toHaveTextContent("3 lines, 0:00–22:01");
    await user.click(dialog.getByRole("button", { name: "Add and prepare" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.pastes).toEqual([
      {
        video: { youtube_video_id: ID, title: "Berlin in 24 Stunden", channel_name: "Stadtgeflüster", duration_ms: 1_325_000 },
        text: TRANSCRIPT,
      },
    ]);
  });

  it("says when a pasted video can't be added", async () => {
    api.pasteStatus = 451;
    renderDialog();
    const { user, dialog } = await open();
    await user.click(dialog.getByRole("tab", { name: "Paste transcript" }));
    await dialog.findByText(/German subtitles found/);
    await user.click(dialog.getByLabelText("Transcript from YouTube"));
    await user.paste(TRANSCRIPT);
    await user.click(dialog.getByRole("button", { name: "Add and prepare" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("This video can't be added.");
  });
});

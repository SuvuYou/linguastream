import { DEFAULT_PREFERENCES, mergePreferences, type UserPreferences } from "@linguastream/contracts";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SettingsDialog from "@/components/features/settings/SettingsDialog";
import { createWrapper } from "@/helpers/tests/providers";
import { useSettingsDialog } from "@/hooks/useSettingsDialog";
import PlayerSettingsMenu from "./PlayerSettingsMenu";

const api: { preferences: UserPreferences; changes: unknown[] } = { preferences: DEFAULT_PREFERENCES, changes: [] };

beforeEach(() => {
  Object.assign(api, { preferences: DEFAULT_PREFERENCES, changes: [] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "PATCH") {
        const change = JSON.parse(String(init.body));
        api.changes.push(change);
        api.preferences = mergePreferences(api.preferences, change);
      }
      return new Response(JSON.stringify(api.preferences), { status: 200 });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  useSettingsDialog.setState({ open: false, section: "word-colours" });
});

function renderMenu(rate = 1) {
  const onRate = vi.fn();
  const onLineEnd = vi.fn();
  const view = render(
    <>
      <PlayerSettingsMenu
        lineEnd="continue"
        rate={rate}
        disabled={false}
        triggerClassName=""
        onLineEnd={onLineEnd}
        onRate={onRate}
      />
      <SettingsDialog />
    </>,
    { wrapper: createWrapper() },
  );
  return { onRate, onLineEnd, ...view };
}

async function openPanel(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Player settings" }));
  return screen.findByRole("dialog", { name: "Player settings" });
}

describe("PlayerSettingsMenu", () => {
  it("shows line end, speed, sizes, transcript text and read-along, without volume", async () => {
    const user = userEvent.setup();
    renderMenu(1.25);
    const panel = await openPanel(user);
    expect(within(panel).getByRole("radio", { name: "Normal" })).toHaveAttribute("aria-checked", "true");
    expect(within(panel).getByRole("radio", { name: "1.25" })).toHaveAttribute("aria-checked", "true");
    expect(within(panel).getAllByRole("radio", { name: /^(0\.5|0\.75|1×|1\.25|1\.5)$/ })).toHaveLength(5);
    expect(within(panel).getByRole("spinbutton", { name: "Original size in pixels" })).toHaveValue("28");
    expect(within(panel).getByRole("spinbutton", { name: "Translation size in pixels" })).toHaveValue("19");
    expect(within(panel).getByRole("radio", { name: "Medium text" })).toHaveAttribute("aria-checked", "true");
    expect(within(panel).getByRole("switch", { name: "Read-along highlight" })).toBeChecked();
    expect(within(panel).getByRole("switch", { name: "Pause while reading subtitles" })).toBeChecked();
    expect(within(panel).queryByRole("slider", { name: "Volume" })).toBeNull();
    expect(within(panel).queryByText("Languages")).toBeNull();
  });

  it("changes speed and saves sizes, transcript text and read-along", async () => {
    const user = userEvent.setup();
    const { onRate } = renderMenu();
    const panel = await openPanel(user);
    await user.click(within(panel).getByRole("radio", { name: "0.75" }));
    expect(onRate).toHaveBeenCalledWith(0.75);
    await user.click(within(panel).getByRole("button", { name: "Increase Original size in pixels" }));
    await user.click(within(panel).getByRole("button", { name: "Decrease Translation size in pixels" }));
    await user.click(within(panel).getByRole("radio", { name: "Large text" }));
    await user.click(within(panel).getByRole("switch", { name: "Read-along highlight" }));
    await user.click(within(panel).getByRole("switch", { name: "Translation on hover" }));
    await waitFor(() => expect(api.changes).toHaveLength(5));
    expect(api.changes).toEqual([
      { subtitle_style: { original: { size: 29 } } },
      { subtitle_style: { translation: { size: 18 } } },
      { transcript_size: "l" },
      { mark_spoken_word: false },
      { hover_translation: false },
    ]);
  });

  it("switches pausing while reading, in sync with Settings", async () => {
    const user = userEvent.setup();
    renderMenu();
    const panel = await openPanel(user);
    await user.click(within(panel).getByRole("switch", { name: "Pause while reading subtitles" }));
    await waitFor(() => expect(api.changes).toEqual([{ pause_while_reading: false }]));
    await user.click(within(panel).getByRole("button", { name: "All settings" }));
    const settings = await screen.findByRole("dialog", { name: "Settings" });
    expect(within(settings).getByRole("switch", { name: "Pause while reading subtitles" })).not.toBeChecked();
    expect(within(settings).getByRole("switch", { name: "Resume when the pointer leaves" })).toBeDisabled();
  });

  it("opens the Settings dialog on Subtitles, in sync with the panel", async () => {
    const user = userEvent.setup();
    renderMenu();
    const panel = await openPanel(user);
    await user.click(within(panel).getByRole("button", { name: "Increase Original size in pixels" }));
    await user.click(within(panel).getByRole("radio", { name: "Small text" }));
    await user.click(within(panel).getByRole("button", { name: "All settings" }));

    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Player settings" })).toBeNull());
    const settings = await screen.findByRole("dialog", { name: "Settings" });
    expect(within(settings).getByRole("heading", { name: "Subtitles" })).toBeInTheDocument();
    expect(within(settings).getByRole("radio", { name: "Small text" })).toHaveAttribute("aria-checked", "true");
    expect(within(settings).getByText("29 px · white · background 78 %")).toBeInTheDocument();

    await user.click(within(settings).getByRole("radio", { name: "Large text" }));
    await user.keyboard("{Escape}");
    const reopened = await openPanel(user);
    await waitFor(() =>
      expect(within(reopened).getByRole("radio", { name: "Large text" })).toHaveAttribute("aria-checked", "true"),
    );
  });
});

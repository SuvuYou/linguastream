import { DEFAULT_PREFERENCES, mergePreferences, type UserPreferences } from "@linguastream/contracts";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { useSettingsDialog } from "@/hooks/useSettingsDialog";
import SubtitleStyleSettings, { styleSummary } from "./SubtitleStyleSettings";
import SettingsDialog from "./SettingsDialog";

const DEFAULTS = DEFAULT_PREFERENCES.subtitle_style;

const api: { preferences: UserPreferences; changes: unknown[] } = {
  preferences: DEFAULT_PREFERENCES,
  changes: [],
};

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

function renderSettings(preferences?: UserPreferences) {
  if (preferences) api.preferences = preferences;
  return render(<SubtitleStyleSettings />, { wrapper: createWrapper() });
}

const open = (user: ReturnType<typeof userEvent.setup>, title: RegExp) =>
  user.click(screen.getByRole("button", { name: title }));

async function pick(user: ReturnType<typeof userEvent.setup>, trigger: string, group: string, swatch: string) {
  await user.click(screen.getByRole("button", { name: trigger }));
  const picker = await screen.findByRole("radiogroup", { name: group });
  await user.click(within(picker).getByRole("radio", { name: swatch }));
}

describe("SubtitleStyleSettings", () => {
  it("summarises a track style", () => {
    expect(styleSummary(DEFAULTS.original)).toBe("28 px · white · background 78 %");
    expect(styleSummary(DEFAULTS.translation)).toBe("19 px · mist · background 60 %");
  });

  it("starts with both tracks collapsed, each with its summary and reset", async () => {
    renderSettings({
      ...DEFAULT_PREFERENCES,
      subtitle_style: { ...DEFAULTS, translation: { ...DEFAULTS.translation, size: 24, background_opacity: 30 } },
    });
    expect(screen.getByRole("heading", { name: "Subtitles" })).toBeInTheDocument();
    expect(await screen.findByText("24 px · mist · background 30 %")).toBeInTheDocument();
    expect(screen.getByText("28 px · white · background 78 %")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Original subtitle style/ })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: /Translation subtitle style/ })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("spinbutton")).toBeNull();
    expect(screen.getByRole("button", { name: "Reset original style" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reset translation style" })).toBeEnabled();
  });

  it("opens both tracks and shows the saved values", async () => {
    const user = userEvent.setup();
    renderSettings({
      ...DEFAULT_PREFERENCES,
      subtitle_style: { ...DEFAULTS, original: { ...DEFAULTS.original, size: 34, outline: "shadow" } },
    });
    await screen.findByText("34 px · white · background 78 %");
    await open(user, /Original subtitle style/);
    await open(user, /Translation subtitle style/);
    expect(screen.getByRole("spinbutton", { name: "Original size in pixels" })).toHaveValue("34");
    expect(screen.getByRole("spinbutton", { name: "Translation size in pixels" })).toHaveValue("19");
    expect(screen.getByRole("button", { name: "Original bold" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Colour for original text: White" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Colour for translation text: Mist" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Colour for original shadow: Black" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Original shadow opacity" })).toHaveAttribute("aria-valuenow", "85");
    expect(screen.queryByRole("slider", { name: /Translation (shadow|outline) opacity/ })).toBeNull();
  });

  it("saves size, bold, swatches and the outline for one track", async () => {
    const user = userEvent.setup();
    renderSettings();
    await open(user, /Original subtitle style/);
    await user.click(screen.getByRole("button", { name: "Increase Original size in pixels" }));
    await user.click(screen.getByRole("button", { name: "Original bold" }));
    await pick(user, "Colour for original text: White", "Colour for original text", "Butter");
    await pick(user, "Colour for original background: Black", "Colour for original background", "Navy");
    await user.click(screen.getByRole("radio", { name: "Outline" }));
    await pick(user, "Colour for original outline: Black", "Colour for original outline", "Charcoal");
    await waitFor(() => expect(api.changes).toHaveLength(6));
    expect(api.changes).toEqual([
      { subtitle_style: { original: { size: 29 } } },
      { subtitle_style: { original: { bold: false } } },
      { subtitle_style: { original: { colour: "butter" } } },
      { subtitle_style: { original: { background: "navy" } } },
      { subtitle_style: { original: { outline: "outline" } } },
      { subtitle_style: { original: { outline_colour: "charcoal" } } },
    ]);
  });

  it("shows the outline colour row when an outline is chosen in an open track", async () => {
    const user = userEvent.setup();
    renderSettings();
    await open(user, /Original subtitle style/);
    expect(screen.queryByRole("slider", { name: "Original shadow opacity" })).toBeNull();
    await user.click(screen.getByRole("radio", { name: "Shadow" }));
    const slider = await screen.findByRole("slider", { name: "Original shadow opacity" });
    const content = slider.closest("[data-slot=accordion-content]")!;
    expect(content.firstElementChild!.className).not.toContain("--radix-accordion-content-height");
  });

  it("picks light and dark text for coloured words and previews learning and unknown chips", async () => {
    const user = userEvent.setup();
    renderSettings();
    await open(user, /Original subtitle style/);
    const preview = screen.getByTestId("subtitle-preview");
    const learning = preview.querySelector('[data-status="learning"]') as HTMLElement;
    expect(learning).toHaveTextContent("unbedingt");
    expect(learning).toHaveStyle({ background: "#ffe08a", color: "#08080a" });
    expect(preview.querySelector('[data-status="unknown"]')).toHaveTextContent("probieren");

    await user.click(screen.getByRole("button", { name: "Colour for light word text: White" }));
    const light = await screen.findByRole("radiogroup", { name: "Colour for light word text" });
    expect(within(light).queryByRole("radio", { name: "Black" })).toBeNull();
    expect(within(light).getByRole("radio", { name: "Ivory" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await pick(user, "Colour for dark word text: Black", "Colour for dark word text", "Navy");
    await waitFor(() => expect(api.changes).toEqual([{ subtitle_style: { original: { word_ink_dark: "navy" } } }]));
    await waitFor(() => expect(learning).toHaveStyle({ color: "#1b2540" }));
  });

  it("has no word-text colours on the translation track", async () => {
    const user = userEvent.setup();
    renderSettings();
    await open(user, /Translation subtitle style/);
    expect(screen.queryByText("Text on coloured words")).toBeNull();
  });

  it("offers the word swatches plus the subtitle neutrals and dark shades", async () => {
    const user = userEvent.setup();
    renderSettings();
    await open(user, /Translation subtitle style/);
    await user.click(screen.getByRole("button", { name: "Colour for translation text: Mist" }));
    const picker = await screen.findByRole("radiogroup", { name: "Colour for translation text" });
    expect(within(picker).getAllByRole("radio")).toHaveLength(48);
    for (const name of ["White", "Black", "Coral", "Slate", "Deep sea"])
      expect(within(picker).getByRole("radio", { name })).toBeInTheDocument();
  });

  it("resets only one track", async () => {
    const user = userEvent.setup();
    renderSettings({
      ...DEFAULT_PREFERENCES,
      subtitle_style: {
        original: { ...DEFAULTS.original, size: 40 },
        translation: { ...DEFAULTS.translation, size: 24 },
      },
    });
    await screen.findByText("24 px · mist · background 60 %");
    await user.click(screen.getByRole("button", { name: "Reset translation style" }));
    await waitFor(() => expect(api.changes).toEqual([{ subtitle_style: { translation: DEFAULTS.translation } }]));
    expect(api.preferences.subtitle_style.original.size).toBe(40);
  });

  it("saves the transcript text size", async () => {
    const user = userEvent.setup();
    renderSettings({ ...DEFAULT_PREFERENCES, transcript_size: "s" });
    await waitFor(() => expect(screen.getByRole("radio", { name: "Small text" })).toHaveAttribute("aria-checked", "true"));
    await user.click(screen.getByRole("radio", { name: "Large text" }));
    await waitFor(() => expect(api.changes).toEqual([{ transcript_size: "l" }]));
  });

  it("saves the playback switches and the line-end mode", async () => {
    const user = userEvent.setup();
    renderSettings();
    expect(await screen.findByRole("switch", { name: "Pause while reading subtitles" })).toBeChecked();
    expect(screen.getByRole("switch", { name: "Resume when the pointer leaves" })).toBeEnabled();
    await user.click(screen.getByRole("switch", { name: "Resume when the pointer leaves" }));
    await user.click(screen.getByRole("combobox", { name: "When a line ends" }));
    await user.click(await screen.findByRole("option", { name: "Repeat each line" }));
    await user.click(screen.getByRole("switch", { name: "Pause while reading subtitles" }));
    await waitFor(() =>
      expect(api.changes).toEqual([{ resume_on_leave: false }, { line_end: "repeat" }, { pause_while_reading: false }]),
    );
    await waitFor(() => expect(screen.getByRole("switch", { name: "Resume when the pointer leaves" })).toBeDisabled());
  });

  it("switches idle control hiding on, off by default", async () => {
    const user = userEvent.setup();
    renderSettings();
    const toggle = await screen.findByRole("switch", { name: "Hide controls when idle" });
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    await waitFor(() => expect(api.changes).toEqual([{ hide_controls_when_idle: true }]));
    await waitFor(() => expect(toggle).toBeChecked());
  });

  it("is a section of the Settings dialog", async () => {
    const user = userEvent.setup();
    render(<SettingsDialog />, { wrapper: createWrapper() });
    await user.click(screen.getByRole("button", { name: "Settings" }));
    await user.click(await screen.findByRole("button", { name: "Subtitles" }));
    expect(await screen.findByRole("heading", { name: "Subtitles" })).toBeInTheDocument();
  });
});

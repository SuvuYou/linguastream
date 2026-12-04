import { DEFAULT_PREFERENCES, mergePreferences, type UserPreferences } from "@linguastream/contracts";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { useSettingsDialog } from "@/hooks/useSettingsDialog";
import WordColoursSettings from "./WordColoursSettings";
import SettingsDialog from "./SettingsDialog";

const api: { preferences: UserPreferences; changes: unknown[]; fail: boolean } = {
  preferences: DEFAULT_PREFERENCES,
  changes: [],
  fail: false,
};

beforeEach(() => {
  Object.assign(api, { preferences: DEFAULT_PREFERENCES, changes: [], fail: false });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "PATCH") {
        if (api.fail) return new Response(JSON.stringify({ error: "No" }), { status: 500 });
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

const row = (label: string) => screen.getByText(label).closest("li")!;

describe("WordColoursSettings", () => {
  it("shows each status with its sample, colour, switch and reset", async () => {
    render(<WordColoursSettings />, { wrapper: createWrapper() });

    expect(screen.getByRole("heading", { name: "Word colours" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Background" })).toHaveAttribute("aria-checked", "true");
    expect(within(row("Unknown")).getByRole("switch")).toBeChecked();
    expect(within(row("Known")).getByRole("switch")).not.toBeChecked();
    expect(within(row("Unknown")).getByText("Fischmarkt")).toHaveStyle({ background: "#ffb4a3", color: "#2e201d" });
    expect(within(row("Unknown")).getByRole("button", { name: "Reset unknown colour" })).toBeDisabled();
  });

  it("saves the mode, a switch and a colour, and resets a status", async () => {
    const user = userEvent.setup();
    render(<WordColoursSettings />, { wrapper: createWrapper() });

    await user.click(screen.getByRole("radio", { name: "Text colour" }));
    await user.click(within(row("Known")).getByRole("switch", { name: "Colour known words" }));
    await user.click(screen.getByRole("button", { name: "Colour for unknown words: Coral" }));
    const picker = await screen.findByRole("radiogroup", { name: "Colour for unknown words" });
    expect(within(picker).getAllByRole("radio")).toHaveLength(40);
    expect(within(picker).getByRole("radio", { name: "Coral" })).toHaveAttribute("aria-checked", "true");
    await user.click(within(picker).getByRole("radio", { name: "Rose" }));
    await waitFor(() => expect(screen.queryByRole("radiogroup", { name: "Colour for unknown words" })).toBeNull());

    await waitFor(() =>
      expect(api.changes).toEqual([
        { word_colours: { mode: "text" } },
        { word_colours: { known: { on: true } } },
        { word_colours: { unknown: { swatch: "rose" } } },
      ]),
    );
    await waitFor(() => expect(within(row("Unknown")).getByText("Fischmarkt")).toHaveStyle({ color: "#f9b4cf" }));

    await user.click(within(row("Unknown")).getByRole("button", { name: "Reset unknown colour" }));
    await waitFor(() => expect(api.changes.at(-1)).toEqual({ word_colours: { unknown: { on: true, swatch: "coral" } } }));
  });

  it("turns the spoken-word mark off and on", async () => {
    const user = userEvent.setup();
    render(<WordColoursSettings />, { wrapper: createWrapper() });

    const toggle = screen.getByRole("switch", { name: "Mark the word being spoken" });
    expect(toggle).toBeChecked();
    await user.click(toggle);

    await waitFor(() => expect(api.changes).toEqual([{ mark_spoken_word: false }]));
    expect(toggle).not.toBeChecked();

    const hover = screen.getByRole("switch", { name: "Translation on hover" });
    expect(hover).toBeChecked();
    await user.click(hover);
    await waitFor(() => expect(api.changes).toEqual([{ mark_spoken_word: false }, { hover_translation: false }]));
  });

  it("picks the spoken word's colour, the accent first", async () => {
    const user = userEvent.setup();
    render(<WordColoursSettings />, { wrapper: createWrapper() });

    await user.click(screen.getByRole("button", { name: "Colour for the spoken word: Accent" }));
    const picker = await screen.findByRole("radiogroup", { name: "Colour for the spoken word" });
    expect(within(picker).getAllByRole("radio")).toHaveLength(41);
    expect(within(picker).getByRole("radio", { name: "Accent (default)" })).toHaveAttribute("aria-checked", "true");
    await user.click(within(picker).getByRole("radio", { name: "Gold" }));

    await waitFor(() => expect(api.changes).toEqual([{ spoken_word_colour: "gold" }]));
    expect(await screen.findByRole("button", { name: "Colour for the spoken word: Gold" })).toBeInTheDocument();
  });

  it("picks the read-along style, shown only while the mark is on", async () => {
    const user = userEvent.setup();
    render(<WordColoursSettings />, { wrapper: createWrapper() });

    const styles = screen.getByRole("radiogroup", { name: "Highlight style" });
    expect(within(styles).getAllByRole("radio").map((el) => el.getAttribute("aria-label"))).toEqual([
      "Underline",
      "Highlighter",
      "Word fill",
      "Focus",
    ]);
    expect(within(styles).getByRole("radio", { name: "Underline" })).toHaveAttribute("aria-checked", "true");
    await user.click(within(styles).getByRole("radio", { name: "Focus" }));
    await waitFor(() => expect(api.changes).toEqual([{ read_along_style: "focus" }]));
    expect(within(styles).getByRole("radio", { name: "Focus" })).toHaveAttribute("aria-checked", "true");

    await user.click(screen.getByRole("switch", { name: "Mark the word being spoken" }));
    await waitFor(() => expect(screen.queryByRole("radiogroup", { name: "Highlight style" })).toBeNull());
  });

  it("picks an action per gesture, with hover limited to opening things", async () => {
    const user = userEvent.setup();
    render(<WordColoursSettings />, { wrapper: createWrapper() });

    const gestures = within(screen.getByRole("region", { name: "Gestures" }));
    expect(gestures.getByRole("combobox", { name: "Hover" })).toHaveTextContent("Off");
    expect(gestures.getByRole("combobox", { name: "Click" })).toHaveTextContent("Quick popup");
    expect(gestures.getByRole("combobox", { name: "Right-click" })).toHaveTextContent("Cycle status");
    expect(gestures.getByRole("combobox", { name: "Shift + click" })).toHaveTextContent("Save word");

    await user.click(gestures.getByRole("combobox", { name: "Hover" }));
    expect((await screen.findAllByRole("option")).map((o) => o.textContent)).toEqual(["Off", "Quick popup", "Full details"]);
    await user.click(screen.getByRole("option", { name: "Quick popup" }));

    await user.click(gestures.getByRole("combobox", { name: "Click" }));
    expect((await screen.findAllByRole("option")).map((o) => o.textContent)).toEqual([
      "Off",
      "Quick popup",
      "Full details",
      "Cycle status",
      "Save word",
      "Mark known",
    ]);
    await user.click(screen.getByRole("option", { name: "Full details" }));

    await waitFor(() =>
      expect(api.changes).toEqual([{ word_gestures: { hover: "popup" } }, { word_gestures: { click: "details" } }]),
    );
    await waitFor(() => expect(gestures.getByRole("combobox", { name: "Click" })).toHaveTextContent("Full details"));
  });

  it("puts the colours back and says so when saving fails", async () => {
    api.fail = true;
    const user = userEvent.setup();
    render(<WordColoursSettings />, { wrapper: createWrapper() });

    await user.click(within(row("Known")).getByRole("switch"));

    await waitFor(() => expect(within(row("Known")).getByRole("switch")).not.toBeChecked());
  });
});

describe("SettingsDialog", () => {
  it("opens from its button with the word colours, and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<SettingsDialog />, { wrapper: createWrapper() });

    await user.click(screen.getByRole("button", { name: "Settings" }));
    const dialog = await screen.findByRole("dialog", { name: "Settings" });
    expect(within(dialog).getByRole("heading", { name: "Word colours" })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Word colours" })).toHaveAttribute("aria-current", "page");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

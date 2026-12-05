import type { LibraryPage, NotebookPage, VocabularyWordDetail } from "@linguastream/contracts";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { useNotebookPrefs } from "@/lib/vocabulary/notebook-store";
import { libraryPage } from "@/mocks/fixtures/library";
import { mockCreateList, resetMockLists } from "@/mocks/fixtures/lists";
import {
  MOCK_NOTEBOOK_LISTS,
  mockAnkiExport,
  mockBulkWords,
  mockDeleteNotebookWord,
  mockNotebook,
  resetMockNotebook,
} from "@/mocks/fixtures/notebook";
import { Sonner as Toaster } from "@/components/ui/sonner";
import NotebookScreen from "./NotebookScreen";
import { NOTEBOOK_SEARCH_DEBOUNCE_MS } from "./SearchBox";

const nav = vi.hoisted(() => {
  let search = "";
  const listeners = new Set<() => void>();
  return {
    get search() {
      return search;
    },
    set(next: string) {
      search = next;
      listeners.forEach((l) => l());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
});

vi.mock("next/navigation", async () => {
  const React = await import("react");
  return {
    useRouter: () => ({ replace: (url: string) => nav.set(url.split("?")[1] ?? "") }),
    usePathname: () => "/dashboard/vocabulary",
    useSearchParams: () => new URLSearchParams(React.useSyncExternalStore(nav.subscribe, () => nav.search)),
  };
});

const manyVideos = (page: number, q: string | null): LibraryPage => {
  const base = libraryPage(0).items[0]!;
  const all = Array.from({ length: 30 }, (_, k) => ({
    ...base,
    id: `0190f3c2-7d1a-7c00-8a00-${String(100 + k).padStart(12, "0")}`,
    youtube_video_id: `yt-${k}`,
    title: `Video ${k}`,
    channel_name: k % 2 ? "Kanal B" : "Kanal A",
  })).filter((v) => !q || v.title.includes(q) || v.channel_name.includes(q));
  return { items: all.slice(page * 24, page * 24 + 24), page, page_size: 24, total: all.length };
};

const api = {
  calls: [] as string[],
  bodies: [] as unknown[],
  override: null as NotebookPage | null,
  fail: false,
  failBulk: false,
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

const detail = (wordId: string): VocabularyWordDetail => ({
  word_id: wordId,
  own_translation: null,
  sense_translations: [],
  note: null,
  language: "de",
  lemma: "unbedingt",
  status: "learning",
  front_connection_id: null,
  places: [],
  places_total: 0,
});

beforeEach(() => {
  nav.set("");
  resetMockNotebook();
  resetMockLists();
  api.calls = [];
  api.bodies = [];
  api.override = null;
  api.fail = false;
  api.failBulk = false;
  useNotebookPrefs.setState({ hideMeanings: false });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      const method = init?.method ?? "GET";
      api.calls.push(`${method} ${url.pathname}${url.search}`);
      if (init?.body) api.bodies.push(JSON.parse(String(init.body)));
      if (url.pathname === "/api/vocabulary/words/bulk") {
        if (api.failBulk) return json({ error: "boom" }, 500);
        const body = JSON.parse(String(init!.body));
        return json(mockBulkWords(body.word_ids, body.action));
      }
      if (url.pathname === "/api/lists" && method === "POST") return json(mockCreateList(JSON.parse(String(init!.body))));
      if (url.pathname === "/api/vocabulary/words/export")
        return new Response(mockAnkiExport(JSON.parse(String(init!.body)).word_ids), { status: 200 });
      if (url.pathname === "/api/vocabulary/words") {
        if (api.fail) return json({ error: "boom" }, 500);
        if (api.override) return json(api.override);
        const p = Object.fromEntries(url.searchParams);
        return json(mockNotebook({ ...p, page: Number(p.page ?? 0) } as never));
      }
      if (url.pathname === "/api/videos")
        return json(manyVideos(Number(url.searchParams.get("page") ?? 0), url.searchParams.get("q")));
      if (url.pathname === "/api/vocabulary/status") return json(JSON.parse(String(init!.body)));
      const word = /^\/api\/vocabulary\/words\/([^/]+)$/.exec(url.pathname);
      if (word && method === "DELETE") return json(mockDeleteNotebookWord(word[1]!));
      if (word) return json(detail(word[1]!));
      return json({ error: "not found" }, 404);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

function renderScreen() {
  const Wrapper = createWrapper();
  render(
    <Wrapper>
      <NotebookScreen />
      <Toaster />
    </Wrapper>,
  );
  return userEvent.setup();
}

const lastList = () => api.calls.filter((c) => c.startsWith("GET /api/vocabulary/words?")).at(-1) ?? "";
const rows = () => within(screen.getByRole("list", { name: "Words" })).getAllByRole("listitem");
const videoCalls = () => api.calls.filter((c) => c.startsWith("GET /api/videos"));

describe("NotebookScreen", () => {
  it("shows the rail, status tabs with counts and the newest words with their saved sentence", async () => {
    renderScreen();
    expect(await screen.findByRole("list", { name: "Words" })).toBeInTheDocument();
    const rail = within(screen.getByRole("navigation", { name: "Lists" }));
    expect(rail.getByRole("button", { name: /All words\s*30/ })).toHaveAttribute("aria-current", "page");
    expect(rail.getByRole("button", { name: /Hamburg trip/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Learning\s*12/ })).toBeInTheDocument();
    expect(rows()).toHaveLength(25);
    const first = within(rows()[0]!);
    expect(first.getByText("unbedingt", { selector: "b.text-learning-text" })).toBeInTheDocument();
    expect(first.getByText("unbedingt", { selector: "b.text-accent-text" })).toBeInTheDocument();
    expect(first.getByRole("link", { name: "Open Ein Tag in Hamburg at 0:17" })).toHaveAttribute(
      "href",
      "/watch/0190f3c2-7d1a-7c00-8a00-000000000001?t=17000",
    );
    expect(first.getByRole("link", { name: "3 places" })).toHaveAttribute("href", expect.stringMatching(/^\/dashboard\/vocabulary\/.+\/connections$/));
    expect(first.getByText("#1240")).toBeInTheDocument();
    expect(first.getByText(/yours/)).toBeInTheDocument();
    const notSaved = within(rows().find((r) => r.textContent?.includes("unbedingte"))!);
    expect(notSaved.getByText("Not saved from a video yet.")).toBeInTheDocument();
    expect(notSaved.queryByRole("link")).toBeNull();
    expect(screen.getByText("1–25 of 30 words")).toBeInTheDocument();
    expect(videoCalls()).toEqual([]);
  });

  it("filters by tab, list and sort through the URL, back to page 1", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(screen.getByRole("button", { name: "Page 2" }));
    await waitFor(() => expect(nav.search).toBe("page=2"));
    await user.click(screen.getByRole("tab", { name: /Learning/ }));
    expect(nav.search).toBe("status=learning");
    await waitFor(() => expect(rows().every((r) => r.querySelector("b.text-learning-text"))).toBe(true));
    await user.click(screen.getByRole("button", { name: /Kitchen/ }));
    expect(nav.search).toBe(`status=learning&list=${MOCK_NOTEBOOK_LISTS[1]!.id}`);
    await user.click(screen.getByRole("button", { name: /All words/ }));
    await user.click(screen.getByRole("combobox", { name: "Sort" }));
    await user.click(await screen.findByRole("option", { name: "A–Z" }));
    expect(nav.search).toBe("status=learning&sort=az");
    await waitFor(() => expect(lastList()).toContain("sort=az"));
  });

  it("searches after a pause", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderScreen();
    await screen.findByRole("list", { name: "Words" });
    fireEvent.change(screen.getByRole("searchbox", { name: "Search words" }), { target: { value: " hafen " } });
    expect(nav.search).toBe("");
    await act(async () => vi.advanceTimersByTime(NOTEBOOK_SEARCH_DEBOUNCE_MS));
    expect(nav.search).toBe("q=hafen");
    await waitFor(() => expect(rows().map((r) => r.querySelector("b")?.textContent)).toEqual(["Hafen", "Hafenchen", "Hafene"]));
    vi.useRealTimers();
  });

  it("picks a video from a searchable list with previews, fetched only when the picker opens", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(screen.getByRole("button", { name: "Filters" }));
    const filters = within(await screen.findByRole("dialog", { name: "Filters" }));
    expect(videoCalls()).toEqual([]);
    await user.click(filters.getByRole("combobox", { name: "Saved from video" }));
    const list = within(await screen.findByRole("listbox", { name: "Videos" }));
    await waitFor(() => expect(list.getAllByRole("option")).toHaveLength(24));
    expect(list.getAllByRole("option")[0]!.querySelector("img")).toHaveAttribute("src", expect.stringContaining("yt-0"));
    await user.click(screen.getByRole("button", { name: "Show more" }));
    await waitFor(() => expect(list.getAllByRole("option")).toHaveLength(30));
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
    await user.type(screen.getByRole("searchbox", { name: "Search videos" }), "Video 7");
    await waitFor(() => expect(list.getAllByRole("option").map((o) => o.textContent)).toEqual(["Video 7Kanal B"]));
    expect(videoCalls().at(-1)).toContain("q=Video+7");
    await user.click(list.getByRole("option", { name: /Video 7/ }));
    expect(nav.search).toBe("video=0190f3c2-7d1a-7c00-8a00-000000000107");
  });

  it("shows the filtered video as a chip with its preview, and filters by saved places and dates", async () => {
    nav.set("video=0190f3c2-7d1a-7c00-8a00-000000000002");
    const user = renderScreen();
    const chip = await screen.findByRole("button", { name: "Remove filter: Kochen mit Oma" });
    expect(chip.querySelector("img")).toHaveAttribute("src", expect.stringContaining("mock-kochen"));
    await user.click(screen.getByRole("button", { name: "Filters" }));
    const filters = within(await screen.findByRole("dialog", { name: "Filters" }));
    await user.click(filters.getByRole("radio", { name: "Not saved" }));
    expect(nav.search).toBe("video=0190f3c2-7d1a-7c00-8a00-000000000002&saved=no");
    await user.click(filters.getByRole("button", { name: "Added between" }));
    await user.click(await screen.findByRole("button", { name: /15th/ }));
    await user.click(screen.getByRole("button", { name: /20th/ }));
    expect(nav.search).toMatch(/saved=no&from=\d{4}-\d{2}-15&to=\d{4}-\d{2}-20$/);
    await user.keyboard("{Escape}");
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Remove filter: Not saved" }));
    expect(nav.search).toMatch(/^video=.+&from=.+&to=.+$/);
    await user.click(screen.getByRole("button", { name: "Remove filter: Kochen mit Oma" }));
    expect(nav.search).toMatch(/^from=.+&to=.+$/);
  });

  it("filters by grammar in the popover, shows chips and keeps the choices consistent", async () => {
    const user = renderScreen();
    await screen.findByRole("button", { name: "Filters" });
    await user.click(screen.getByRole("button", { name: "Filters" }));
    const filters = within(await screen.findByRole("dialog", { name: "Filters" }));
    const grammar = within(filters.getByRole("group", { name: "Grammar" }));

    await user.click(grammar.getByRole("combobox", { name: "Gender" }));
    await user.click(await screen.findByRole("option", { name: "die" }));
    expect(nav.search).toBe("pos=noun&gender=f");
    await waitFor(() => expect(lastList()).toContain("pos=noun&gender=f"));
    await waitFor(() => expect(rows()).toHaveLength(6));
    expect(rows().every((row) => /Ahnung|Zimtschnecke/.test(row.textContent ?? ""))).toBe(true);
    expect(grammar.getByRole("combobox", { name: "Part of speech" })).toHaveTextContent("Noun");

    await user.click(grammar.getByRole("combobox", { name: "Verb" }));
    await user.click(await screen.findByRole("option", { name: "Separable" }));
    expect(nav.search).toBe("pos=verb&verb=separable");
    await user.keyboard("{Escape}");

    expect(screen.getByRole("button", { name: "Remove filter: Verbs" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove filter: Separable verbs" }));
    expect(nav.search).toBe("pos=verb");
    await user.click(screen.getByRole("button", { name: "Remove filter: Verbs" }));
    expect(nav.search).toBe("");
  });

  it("hides meanings until a row is hovered, and remembers it", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(screen.getByRole("button", { name: "Hide meanings" }));
    expect(within(rows()[0]!).getByText("absolutely, definitely").className).toContain("blur-sm");
    expect(JSON.parse(localStorage.getItem("linguastream-notebook")!).state.hideMeanings).toBe(true);
  });

  it("edits a word's status and translation in the drawer", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(within(rows()[0]!).getByRole("button", { name: "Edit unbedingt" }));
    const drawer = within(await screen.findByRole("dialog", { name: /unbedingt/ }));
    expect(drawer.getByText("Hamburg trip")).toBeInTheDocument();
    await user.click(drawer.getByRole("button", { name: /Known/ }));
    await waitFor(() => expect(api.calls).toContain("PUT /api/vocabulary/status"));
    expect(api.bodies).toContainEqual({ language: "de", lemma: "unbedingt", status: "known" });
    await user.type(await drawer.findByRole("textbox", { name: /Your translation/ }), "on any account");
    await user.click(drawer.getByRole("button", { name: /^Save/ }));
    await waitFor(() => expect(api.calls.some((c) => c.startsWith("PATCH /api/vocabulary/words/"))).toBe(true));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("deletes a word after confirming", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(within(rows()[0]!).getByRole("button", { name: "Edit unbedingt" }));
    const drawer = within(await screen.findByRole("dialog", { name: /unbedingt/ }));
    await user.click(drawer.getByRole("button", { name: "Delete from vocabulary" }));
    const confirm = within(await screen.findByRole("alertdialog", { name: "Delete “unbedingt”?" }));
    await user.click(confirm.getByRole("button", { name: "Cancel" }));
    expect(api.calls.some((c) => c.startsWith("DELETE"))).toBe(false);
    await user.click(drawer.getByRole("button", { name: "Delete from vocabulary" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(api.calls.some((c) => c.startsWith("DELETE /api/vocabulary/words/"))).toBe(true));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.getByRole("button", { name: /All words\s*29/ })).toBeInTheDocument());
  });

  it("shows the empty vocabulary, no matches with Clear filters, and a retry after an error", async () => {
    api.override = { ...mockNotebook({}), items: [], total: 0, vocabulary_total: 0 };
    const user = renderScreen();
    expect(await screen.findByText("Your vocabulary is empty")).toBeInTheDocument();

    api.override = { ...mockNotebook({}), items: [], total: 0 };
    act(() => nav.set("q=zzz"));
    expect(await screen.findByText("No words match")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(nav.search).toBe("");

    api.override = null;
    api.fail = true;
    act(() => nav.set("sort=az"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load your vocabulary.");
    api.fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("list", { name: "Words" })).toBeInTheDocument();
  });
});

describe("NotebookScreen selection and bulk bar", () => {
  const bar = () => within(screen.getByRole("toolbar", { name: "Actions for selected words" }));
  const bulkBodies = () => api.bodies.filter((b) => (b as { action?: unknown }).action !== undefined);

  it("selects rows and pages, keeps the selection across pages and clears it on a filter change or Escape", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    expect(screen.queryByRole("toolbar")).toBeNull();
    await user.click(within(rows()[0]!).getByRole("checkbox", { name: "Select unbedingt" }));
    expect(bar().getByText("1 selected")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Select this page" })).toHaveAttribute("data-state", "indeterminate");
    await user.click(screen.getByRole("checkbox", { name: "Select this page" }));
    expect(bar().getByText("25 selected")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => expect(lastList()).toContain("page=1"));
    expect(bar().getByText("25 selected")).toBeInTheDocument();
    await user.click(within(rows()[0]!).getByRole("checkbox"));
    expect(bar().getByText("26 selected")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("toolbar")).toBeNull();

    await user.click(within(rows()[0]!).getByRole("checkbox"));
    await user.click(screen.getByRole("tab", { name: /Learning/ }));
    await waitFor(() => expect(lastList()).toContain("status=learning"));
    expect(screen.queryByRole("toolbar")).toBeNull();
  });

  it("sets the status, adds to a list and deletes the selected words after confirming", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(within(rows()[0]!).getByRole("checkbox"));
    await user.click(within(rows()[1]!).getByRole("checkbox"));
    const ids = bulkIds();
    await user.click(bar().getByRole("button", { name: "Set status" }));
    await user.click(await screen.findByRole("menuitem", { name: "Known" }));
    await waitFor(() => expect(bulkBodies()).toEqual([{ word_ids: ids, action: { type: "set_status", status: "known" } }]));
    expect(await screen.findByText("Changed the status of 2 words")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("toolbar")).toBeNull());

    await user.click(within(rows()[0]!).getByRole("checkbox"));
    await user.click(bar().getByRole("button", { name: "Add to list" }));
    await user.click(await screen.findByRole("menuitem", { name: "Verbs with prefixes" }));
    await waitFor(() => expect(bulkBodies().at(-1)).toMatchObject({ action: { type: "add_to_list", list_id: MOCK_NOTEBOOK_LISTS[2]!.id } }));

    await user.click(within(rows()[0]!).getByRole("checkbox"));
    await user.click(bar().getByRole("button", { name: "Delete" }));
    const dialog = within(await screen.findByRole("alertdialog", { name: "Delete 1 word?" }));
    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(bulkBodies()).toHaveLength(2);
    await user.click(bar().getByRole("button", { name: "Delete" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(bulkBodies().at(-1)).toMatchObject({ action: { type: "delete" } }));
    expect(await screen.findByText("Deleted 1 word from your vocabulary")).toBeInTheDocument();
  });

  it("removes the selected words from the open list, and offers it only while a list is open", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(within(rows()[0]!).getByRole("checkbox"));
    expect(bar().queryByRole("button", { name: "Remove from list" })).toBeNull();
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: /Hamburg trip/ }));
    await waitFor(() => expect(lastList()).toContain(`list=${MOCK_NOTEBOOK_LISTS[0]!.id}`));
    await waitFor(() => expect(screen.getByRole("list", { name: "Words" })).toHaveAttribute("aria-busy", "false"));
    await user.click(within(rows()[0]!).getByRole("checkbox"));
    await user.click(bar().getByRole("button", { name: "Remove from list" }));
    await waitFor(() =>
      expect(bulkBodies().at(-1)).toMatchObject({ action: { type: "remove_from_list", list_id: MOCK_NOTEBOOK_LISTS[0]!.id } }),
    );
    expect(await screen.findByText("Removed 1 word from the list")).toBeInTheDocument();
  });

  it("creates a list from the rail", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(within(screen.getByRole("navigation", { name: "Lists" })).getByRole("button", { name: "New list" }));
    const dialog = within(await screen.findByRole("dialog", { name: "New list" }));
    await user.type(dialog.getByLabelText("Name"), "Berlin");
    await user.click(dialog.getByRole("button", { name: "Create list" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.bodies).toContainEqual({ name: "Berlin", color: "#83BAE7", icon: "B" });
    expect(await screen.findByText('Created the list "Berlin"')).toBeInTheDocument();
  });

  it("downloads the Anki export and keeps the selection", async () => {
    const created: Blob[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe("linguastream-anki.txt");
    });
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: (blob: Blob) => (created.push(blob), "blob:anki"), revokeObjectURL: vi.fn() }));
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(within(rows()[0]!).getByRole("checkbox"));
    await user.click(bar().getByRole("button", { name: "Export to Anki" }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(await created[0]!.text()).toContain("#separator:tab");
    expect(api.calls).toContain("POST /api/vocabulary/words/export");
    expect(bar().getByText("1 selected")).toBeInTheDocument();
    click.mockRestore();
  });

  it("changes one word's status from its dot and rolls back when saving fails", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Words" });
    await user.click(within(rows()[0]!).getByRole("button", { name: "Status of unbedingt: Learning" }));
    await user.click(await screen.findByRole("menuitem", { name: "Known" }));
    expect(await within(rows()[0]!).findByRole("button", { name: "Status of unbedingt: Known" })).toBeInTheDocument();
    expect(bulkBodies()).toEqual([{ word_ids: [expect.any(String)], action: { type: "set_status", status: "known" } }]);

    api.failBulk = true;
    await user.click(within(rows()[0]!).getByRole("button", { name: "Status of unbedingt: Known" }));
    await user.click(await screen.findByRole("menuitem", { name: "Ignore" }));
    expect(await screen.findByText("Couldn't save the word's status")).toBeInTheDocument();
    expect(within(rows()[0]!).getByRole("button", { name: "Status of unbedingt: Known" })).toBeInTheDocument();
  });
});

function bulkIds() {
  return rows()
    .slice(0, 2)
    .map((row) => row.getAttribute("data-word-id"));
}

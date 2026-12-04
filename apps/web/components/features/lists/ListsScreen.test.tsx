import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sonner as Toaster } from "@/components/ui/sonner";
import { createWrapper } from "@/helpers/tests/providers";
import {
  MockListError,
  mockCreateList,
  mockDeleteList,
  mockLists,
  mockUpdateList,
  resetMockLists,
} from "@/mocks/fixtures/lists";
import ListsScreen from "./ListsScreen";

const api = { calls: [] as string[], bodies: [] as unknown[], empty: false, fail: false };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function guard(run: () => unknown) {
  try {
    const result = run();
    return result === undefined ? json({ error: "List not found" }, 404) : json(result);
  } catch (error) {
    if (error instanceof MockListError) return json({ error: error.message }, error.status);
    throw error;
  }
}

beforeEach(() => {
  resetMockLists();
  api.calls = [];
  api.bodies = [];
  api.empty = false;
  api.fail = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      const method = init?.method ?? "GET";
      api.calls.push(`${method} ${url.pathname}`);
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (body) api.bodies.push(body);
      if (url.pathname === "/api/lists" && method === "GET") {
        if (api.fail) return json({ error: "boom" }, 500);
        return json(api.empty ? { lists: [] } : mockLists());
      }
      if (url.pathname === "/api/lists" && method === "POST") return guard(() => mockCreateList(body));
      const one = /^\/api\/lists\/([^/]+)$/.exec(url.pathname);
      if (one && method === "PATCH") return guard(() => mockUpdateList(one[1]!, body));
      if (one && method === "DELETE") return guard(() => mockDeleteList(one[1]!));
      return json({ error: "not found" }, 404);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

function renderScreen() {
  const Wrapper = createWrapper();
  render(
    <Wrapper>
      <ListsScreen />
      <Toaster />
    </Wrapper>,
  );
  return userEvent.setup();
}

const covers = () => within(screen.getByRole("list", { name: "Your lists" })).getAllByRole("listitem");
const [HAMBURG, KITCHEN, VERBS] = mockLists().lists;

describe("ListsScreen", () => {
  it("shows a cover per list with its counts, linking to the list in Vocabulary", async () => {
    renderScreen();
    await screen.findByRole("list", { name: "Your lists" });
    expect(covers()).toHaveLength(3);
    const hamburg = within(covers()[0]!);
    expect(hamburg.getByRole("link", { name: /Hamburg trip/ })).toHaveAttribute("href", `/dashboard/vocabulary?list=${HAMBURG!.id}`);
    expect(hamburg.getByText("Words from the Hamburg videos")).toBeInTheDocument();
    expect(hamburg.getByText("18 words")).toBeInTheDocument();
    expect(hamburg.getByText("6 due")).toBeInTheDocument();
    expect(within(covers()[2]!).getByText("nothing due")).toBeInTheDocument();
  });

  it("reviews a list from its menu, and only when something is due", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Your lists" });
    await user.click(screen.getByRole("button", { name: `Actions for ${KITCHEN!.name}` }));
    expect(await screen.findByRole("menuitem", { name: "Review this list" })).toHaveAttribute(
      "href",
      `/dashboard/study?list=${KITCHEN!.id}`,
    );
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: `Actions for ${VERBS!.name}` }));
    expect(await screen.findByRole("menuitem", { name: "Review this list (nothing due)" })).toHaveAttribute("aria-disabled", "true");
  });

  it("creates a list with a colour and an icon, and shows the API's error in the dialog", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Your lists" });
    await user.click(screen.getByRole("button", { name: "New list" }));
    const dialog = within(await screen.findByRole("dialog", { name: "New list" }));
    expect(dialog.getByRole("button", { name: "Create list" })).toBeDisabled();
    await user.type(dialog.getByLabelText("Name"), "kitchen");
    expect(dialog.getByRole("radio", { name: "First letter of the name" })).toHaveTextContent("K");
    await user.click(dialog.getByRole("button", { name: "Create list" }));
    expect(await dialog.findByRole("alert")).toHaveTextContent("You already have a list with this name");
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.clear(dialog.getByLabelText("Name"));
    await user.type(dialog.getByLabelText("Name"), "Berlin");
    await user.type(dialog.getByLabelText("Description"), "Words for the trip in March");
    await user.click(within(dialog.getByRole("radiogroup", { name: "Colour" })).getByRole("radio", { name: "Lavender" }));
    await user.click(within(dialog.getByRole("radiogroup", { name: "Icon" })).getByRole("radio", { name: "✈" }));
    await user.click(dialog.getByRole("button", { name: "Create list" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.bodies.at(-1)).toEqual({ name: "Berlin", description: "Words for the trip in March", color: "#C4B5FD", icon: "✈" });
    expect(await screen.findByText('Created the list "Berlin"')).toBeInTheDocument();
    await waitFor(() => expect(covers()).toHaveLength(4));
    expect(within(covers()[3]!).getByText("0 words")).toBeInTheDocument();
  });

  it("edits a list in the same dialog", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Your lists" });
    await user.click(screen.getByRole("button", { name: `Actions for ${HAMBURG!.name}` }));
    await user.click(await screen.findByRole("menuitem", { name: "Edit" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Edit list" }));
    expect(dialog.getByLabelText("Name")).toHaveValue("Hamburg trip");
    expect(within(dialog.getByRole("radiogroup", { name: "Colour" })).getByRole("radio", { name: "Blue" })).toHaveAttribute("aria-checked", "true");
    await user.clear(dialog.getByLabelText("Description"));
    await user.click(within(dialog.getByRole("radiogroup", { name: "Icon" })).getByRole("radio", { name: "♥" }));
    await user.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(api.bodies.at(-1)).toEqual({ name: "Hamburg trip", description: null, color: "#83BAE7", icon: "♥" });
    await waitFor(() => expect(within(covers()[0]!).queryByText("Words from the Hamburg videos")).toBeNull());
  });

  it("deletes a list after confirming that its words stay", async () => {
    const user = renderScreen();
    await screen.findByRole("list", { name: "Your lists" });
    await user.click(screen.getByRole("button", { name: `Actions for ${KITCHEN!.name}` }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    const dialog = within(await screen.findByRole("alertdialog", { name: 'Delete the list "Kitchen"?' }));
    expect(dialog.getByText("Its 31 words stay in your vocabulary.")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(api.calls).not.toContain(`DELETE /api/lists/${KITCHEN!.id}`);
    await user.click(screen.getByRole("button", { name: `Actions for ${KITCHEN!.name}` }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    await user.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete list" }));
    expect(await screen.findByText('Deleted the list "Kitchen"')).toBeInTheDocument();
    await waitFor(() => expect(covers()).toHaveLength(2));
  });

  it("shows the empty state and a retry after an error", async () => {
    api.empty = true;
    const user = renderScreen();
    expect(await screen.findByText("No lists yet")).toBeInTheDocument();
    await user.click(within(screen.getByRole("status")).getByRole("button", { name: "New list" }));
    expect(await screen.findByRole("dialog", { name: "New list" })).toBeInTheDocument();
  });

  it("offers a retry when the lists don't load", async () => {
    api.fail = true;
    const user = renderScreen();
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load your lists.");
    api.fail = false;
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("list", { name: "Your lists" })).toBeInTheDocument();
  });
});

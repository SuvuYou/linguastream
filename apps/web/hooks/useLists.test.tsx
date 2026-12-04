import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockLists, resetMockLists } from "@/mocks/fixtures/lists";
import { useCreateList, useDeleteList, useLists, useUpdateList } from "./useLists";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { invalidate, wrapper };
}

const refreshed = (invalidate: ReturnType<typeof setup>["invalidate"]) =>
  invalidate.mock.calls.map(([filters]) => (filters as { queryKey: unknown[] }).queryKey);

beforeEach(() => {
  resetMockLists();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      const list = mockLists().lists[0]!;
      if (init?.method === "DELETE") return json({ list_id: list.id });
      if (init?.method !== "GET") return json({ ...list, ...JSON.parse(String(init?.body)) });
      return url.pathname === "/api/lists" ? json(mockLists()) : json({ error: "not found" }, 404);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("useLists", () => {
  it("loads the lists, and only when enabled", async () => {
    const { wrapper } = setup();
    const off = renderHook(() => useLists(false), { wrapper });
    expect(off.result.current.fetchStatus).toBe("idle");
    const on = renderHook(() => useLists(), { wrapper });
    await waitFor(() => expect(on.result.current.data?.lists).toHaveLength(3));
  });

  it("refreshes the lists, Vocabulary and the review queue after a change", async () => {
    const { invalidate, wrapper } = setup();
    const list = mockLists().lists[0]!;
    const create = renderHook(() => useCreateList(), { wrapper });
    const update = renderHook(() => useUpdateList(), { wrapper });
    const remove = renderHook(() => useDeleteList(), { wrapper });
    await act(() => create.result.current.mutateAsync({ name: "Berlin", color: "#83BAE7" }));
    await act(() => update.result.current.mutateAsync({ listId: list.id, change: { name: "Hamburg" } }));
    await act(() => remove.result.current.mutateAsync(list));
    expect(refreshed(invalidate)).toEqual(Array.from({ length: 3 }, () => [["lists"], ["notebook"], ["review-queue"]]).flat());
  });
});

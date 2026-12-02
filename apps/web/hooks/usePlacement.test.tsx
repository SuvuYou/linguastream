import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mockPlacementBands } from "@/mocks/fixtures/placement";
import { usePlacement, useSetPlacement } from "./usePlacement";
import { useUpdateUser } from "./useUser";
import { mockUser } from "@/mocks/fixtures/user";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

afterEach(() => vi.unstubAllGlobals());

describe("placement hooks", () => {
  it("loads the bands", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(mockPlacementBands)));
    const { wrapper } = setup();
    const { result } = renderHook(() => usePlacement(), { wrapper });
    await waitFor(() => expect(result.current.data?.bands).toHaveLength(7));
  });

  it("saves a placement and refreshes the user, the bands and the word colours", async () => {
    const fetchMock = vi.fn(async () => json({ rank: 1000, known_from_placement: 954 }));
    vi.stubGlobal("fetch", fetchMock);
    const { client, wrapper } = setup();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useSetPlacement(), { wrapper });

    await act(() => result.current.mutateAsync(1000));

    expect(fetchMock).toHaveBeenCalledWith("/api/placement", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rank: 1000 }),
    });
    expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
      ["user"],
      ["placement"],
      ["word-pack"],
      ["word-lookup"],
    ]);
  });

  it("saves languages and stores the returned user", async () => {
    const saved = { ...mockUser, native_language: "en" };
    vi.stubGlobal("fetch", vi.fn(async () => json(saved)));
    const { client, wrapper } = setup();
    const { result } = renderHook(() => useUpdateUser(), { wrapper });

    await act(() => result.current.mutateAsync({ native_language: "en" }));

    expect(client.getQueryData(["user"])).toEqual(saved);
  });
});

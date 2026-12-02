import type { CurrentUser } from "@linguastream/contracts";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { mockUser } from "@/mocks/fixtures/user";
import AccountScreen from "./AccountScreen";

const respondWith = (body: unknown, status = 200) =>
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

afterEach(() => vi.unstubAllGlobals());

const renderWith = (user: Partial<CurrentUser>) => {
  respondWith({ ...mockUser, ...user });
  render(<AccountScreen />, { wrapper: createWrapper() });
};

describe("AccountScreen", () => {
  it("shows the languages and level with links to change them that come back here", async () => {
    renderWith({ native_language: "uk", placement_rank: 1000 });

    expect(await screen.findByText("Learning German, translations in Ukrainian")).toBeInTheDocument();
    expect(screen.getByText(/About/)).toHaveTextContent(/^About 1\s000 words$/);
    expect(screen.getByRole("link", { name: "Change languages" })).toHaveAttribute(
      "href",
      "/onboarding?next=%2Faccount",
    );
    expect(screen.getByRole("link", { name: "Change level" })).toHaveAttribute(
      "href",
      "/onboarding/level?next=%2Faccount",
    );
  });

  it("names a beginner and a missing level", async () => {
    renderWith({ placement_rank: 0 });
    expect(await screen.findByText("Just starting")).toBeInTheDocument();
  });

  it("says when the level isn't set", async () => {
    renderWith({ placement_rank: null });
    expect(await screen.findByText("Not set yet")).toBeInTheDocument();
  });

  it("explains a failed load", async () => {
    respondWith({ error: "Server error" }, 500);
    render(<AccountScreen />, { wrapper: createWrapper() });
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load your account");
  });
});

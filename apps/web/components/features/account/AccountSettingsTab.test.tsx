import { DEFAULT_PREFERENCES } from "@linguastream/contracts";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { mockUser } from "@/mocks/fixtures/user";
import AccountScreen from "./AccountScreen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

afterEach(() => vi.unstubAllGlobals());

describe("Account page tabs", () => {
  it("shows the word colour settings on the Settings tab", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) =>
        new Response(JSON.stringify(String(input) === "/api/preferences" ? DEFAULT_PREFERENCES : mockUser), {
          status: 200,
        }),
      ),
    );
    render(<AccountScreen />, { wrapper: createWrapper() });

    expect(await screen.findByText("Learning German, translations in Ukrainian")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Settings" }));
    expect(await screen.findByRole("heading", { name: "Word colours" })).toBeInTheDocument();
  });
});

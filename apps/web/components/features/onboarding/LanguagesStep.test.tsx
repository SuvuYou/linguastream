import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { mockUser } from "@/mocks/fixtures/user";
import LanguagesStep from "./LanguagesStep";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const api = { saveStatus: 200, saved: [] as unknown[] };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  router.push.mockClear();
  api.saveStatus = 200;
  api.saved = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "PATCH") {
        const body = JSON.parse(String(init.body));
        api.saved.push(body);
        return api.saveStatus === 200 ? json({ ...mockUser, ...body }) : json({ error: "No" }, api.saveStatus);
      }
      return json({ ...mockUser, native_language: "uk", onboarded: false });
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("LanguagesStep", () => {
  it("starts from the user's languages, saves the choice and moves to the level", async () => {
    render(<LanguagesStep next={null} />, { wrapper: createWrapper() });

    expect(screen.getByRole("list", { name: "Steps" })).toBeInTheDocument();
    const english = await screen.findByRole("radio", { name: "English" });
    expect(screen.getByRole("radio", { name: "Українська" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("German")).toBeInTheDocument();

    await userEvent.click(english);
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(api.saved).toEqual([{ learning_language: "de", native_language: "en" }]);
    expect(router.push).toHaveBeenCalledWith("/onboarding/level");
  });

  it("goes back to where it was opened from, without the steps", async () => {
    render(<LanguagesStep next="/account" />, { wrapper: createWrapper() });

    expect(screen.queryByRole("list", { name: "Steps" })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    expect(router.push).toHaveBeenCalledWith("/account");
  });

  it("stays on the step and says so when saving fails", async () => {
    api.saveStatus = 500;
    render(<LanguagesStep next={null} />, { wrapper: createWrapper() });

    await userEvent.click(await screen.findByRole("button", { name: "Continue" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save your languages");
    expect(router.push).not.toHaveBeenCalled();
  });
});

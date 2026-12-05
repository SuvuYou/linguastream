import type { CurrentUser, UsageSummary } from "@linguastream/contracts";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { signOut } from "firebase/auth";
import { ThemeProvider } from "next-themes";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { mockUsage } from "@/mocks/fixtures/usage";
import { mockUser } from "@/mocks/fixtures/user";
import AccountScreen from "./AccountScreen";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("firebase/auth", () => ({ signOut: vi.fn(async () => undefined) }));
vi.mock("@/lib/initializations/firebase/firebase", () => ({ auth: { name: "auth" } }));

const api = { user: mockUser as CurrentUser | null, usage: mockUsage as UsageSummary | null };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  api.user = mockUser;
  api.usage = mockUsage;
  window.localStorage.clear();
  document.documentElement.className = "";
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/usage") return api.usage ? json(api.usage) : json({ error: "boom" }, 500);
      if (url.pathname === "/api/auth/session") return json({});
      return api.user ? json(api.user) : json({ error: "Server error" }, 500);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const renderWith = (user: Partial<CurrentUser> = {}) => {
  api.user = { ...mockUser, ...user };
  const Wrapper = createWrapper();
  render(
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange>
      <Wrapper>
        <AccountScreen />
      </Wrapper>
    </ThemeProvider>,
  );
  return userEvent.setup();
};

describe("AccountScreen", () => {
  it("shows the languages and level with links to change them that come back here", async () => {
    renderWith({ native_language: "uk", placement_rank: 1000 });

    expect(await screen.findByText("Learning German, translations in Ukrainian")).toBeInTheDocument();
    expect(screen.getByText(/About/)).toHaveTextContent(/^About 1\s000 words$/);
    expect(screen.getByRole("link", { name: "Change languages" })).toHaveAttribute("href", "/onboarding?next=%2Faccount");
    expect(screen.getByRole("link", { name: "Change level" })).toHaveAttribute("href", "/onboarding/level?next=%2Faccount");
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
    api.user = null;
    const Wrapper = createWrapper();
    render(<AccountScreen />, { wrapper: Wrapper });
    expect(await screen.findByText("Couldn't load your account. Reload the page to try again.")).toBeInTheDocument();
  });

  it("shows the profile and signs out", async () => {
    const user = renderWith({ display_name: "Nazar", email: "nazar@example.com" });
    expect(await screen.findByText("Nazar")).toBeInTheDocument();
    expect(screen.getByText("nazar@example.com")).toBeInTheDocument();
    expect(screen.getByText("NA")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/auth/signin"));
    expect(signOut).toHaveBeenCalledWith({ name: "auth" });
  });

  it("uses the email's name when there is no display name", async () => {
    renderWith({ display_name: null, email: "anna.k@example.com" });
    expect(await screen.findByText("anna.k")).toBeInTheDocument();
  });

  it("switches the theme, puts it on the page and remembers it", async () => {
    const user = renderWith();
    const theme = within(await screen.findByRole("radiogroup", { name: "Theme" }));
    await waitFor(() => expect(theme.getByRole("radio", { name: "Dark" })).toHaveAttribute("aria-checked", "true"));
    await user.click(theme.getByRole("radio", { name: "Light" }));
    await waitFor(() => expect(document.documentElement).toHaveClass("light"));
    expect(document.documentElement).not.toHaveClass("dark");
    expect(window.localStorage.getItem("theme")).toBe("light");
    await user.click(theme.getByRole("radio", { name: "System" }));
    await waitFor(() => expect(document.documentElement).toHaveClass("light"));
    expect(window.localStorage.getItem("theme")).toBe("system");
  });

  it("shows today's usage, the paused notice and the month's spend", async () => {
    api.usage = { ...mockUsage, paid_features_paused: true };
    renderWith();
    expect(await screen.findByRole("progressbar", { name: "AI lookups" })).toBeInTheDocument();
    expect(screen.getByText("340 / 1,000")).toBeInTheDocument();
    expect(screen.getByText("105 min left")).toBeInTheDocument();
    expect(screen.getByText("$1.84 / $10.00")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Paused: the monthly spending cap is reached");
  });

  it("lists this month's use per feature, with today's next to it and when the counts start again", async () => {
    renderWith();
    const month = within(await screen.findByRole("list", { name: "Usage this month" }));
    expect(month.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Videos added12 · 1 today",
      "Sentence translations4,100 · 380 today",
      "Word lookups1,830 · 64 today",
      "Meaning picks (AI)340 · 21 today",
      "Definitions (AI)9 · 0 today",
      "Related words (AI)27 · 2 today",
      "Usage tips (AI)51 · 3 today",
    ]);
    expect(screen.getByText("Counts start again on 1 January.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "USAGE TODAY" })).toBeInTheDocument();
  });

  it("leaves out the spend when the API doesn't send it, and says when usage doesn't load", async () => {
    api.usage = { ...mockUsage, month_spend_usd: undefined, month_spend_cap_usd: undefined };
    const { unmount } = render(
      <ThemeProvider attribute="class">
        <AccountScreen />
      </ThemeProvider>,
      { wrapper: createWrapper() },
    );
    expect(await screen.findByRole("progressbar", { name: "AI lookups" })).toBeInTheDocument();
    expect(screen.queryByRole("progressbar", { name: "Spending this month" })).toBeNull();
    unmount();
    api.usage = null;
    renderWith();
    expect(await screen.findByText("Couldn't load your usage.")).toBeInTheDocument();
  });

  it("links the privacy note and asks for deletion by email", async () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "owner@example.com");
    const user = renderWith({ email: "nazar@example.com" });
    expect(await screen.findByRole("link", { name: "Read" })).toHaveAttribute("href", "/privacy");
    await user.click(screen.getByRole("button", { name: "Delete account…" }));
    const dialog = within(await screen.findByRole("alertdialog", { name: "Delete your account?" }));
    const mail = dialog.getByRole("link", { name: "Email a deletion request" });
    expect(mail.getAttribute("href")).toMatch(/^mailto:owner@example\.com\?subject=Please%20delete/);
    expect(decodeURIComponent(mail.getAttribute("href")!)).toContain("(nazar@example.com)");
    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  it("tells the user whom to ask when no contact address is set", async () => {
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    const user = renderWith();
    await user.click(await screen.findByRole("button", { name: "Delete account…" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    expect(dialog.getByText(/Ask the person who invited you/)).toBeInTheDocument();
    expect(dialog.queryByRole("link")).toBeNull();
  });
});

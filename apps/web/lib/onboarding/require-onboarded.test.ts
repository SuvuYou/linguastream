import { beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "@linguastream/db";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/firebase/session";
import { isGroupMocked } from "@/mocks/config";
import { requireOnboarded } from "./require-onboarded";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/firebase/session", () => ({ getCurrentUser: vi.fn() }));
vi.mock("@/mocks/config", () => ({ isGroupMocked: vi.fn(() => false) }));

const user = (onboardedAt: Date | null) => ({ id: "u1", onboardedAt }) as User;

beforeEach(() => {
  vi.mocked(redirect).mockClear();
  vi.mocked(getCurrentUser).mockClear();
});

describe("requireOnboarded", () => {
  it("sends a user who hasn't finished onboarding to it", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user(null));
    await requireOnboarded();
    expect(redirect).toHaveBeenCalledWith("/onboarding");
  });

  it("lets an onboarded user through", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(user(new Date()));
    await requireOnboarded();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("skips the check when the user is mocked, like the sign-in proxy", async () => {
    vi.mocked(isGroupMocked).mockReturnValueOnce(true);
    await requireOnboarded();
    expect(getCurrentUser).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it("leaves a missing user to the sign-in proxy", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    await requireOnboarded();
    expect(redirect).not.toHaveBeenCalled();
  });
});

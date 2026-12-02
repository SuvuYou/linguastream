import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Onboarding from "./page";
import OnboardingLevel from "./level/page";

vi.mock("@/components/features/onboarding/LanguagesStep", () => ({
  default: ({ next }: { next: string | null }) => <p>languages next={String(next)}</p>,
}));
vi.mock("@/components/features/onboarding/LevelStep", () => ({
  default: ({ next }: { next: string | null }) => <p>level next={String(next)}</p>,
}));

describe("onboarding pages", () => {
  it("pass a safe next path to the steps", async () => {
    render(await Onboarding({ searchParams: Promise.resolve({ next: "/account" }) }));
    expect(screen.getByText("languages next=/account")).toBeInTheDocument();
  });

  it("pass no next path when there is none, and defuse outside links", async () => {
    render(await OnboardingLevel({ searchParams: Promise.resolve({}) }));
    expect(screen.getByText("level next=null")).toBeInTheDocument();
    render(await OnboardingLevel({ searchParams: Promise.resolve({ next: "//evil.example" }) }));
    expect(screen.getByText("level next=/")).toBeInTheDocument();
  });
});

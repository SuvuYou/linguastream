import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { requireOnboarded } from "@/lib/onboarding/require-onboarded";
import DashboardLayout from "./layout";

vi.mock("@/components/layout/TopNav", () => ({
  default: () => <header data-testid="top-nav" />,
}));

vi.mock("@/components/features/processing/ProcessingToasts", () => ({
  default: () => <section data-testid="processing-toasts" />,
}));

vi.mock("@/lib/onboarding/require-onboarded", () => ({
  requireOnboarded: vi.fn(async () => {}),
}));

describe("DashboardLayout", () => {
  it("puts the page between the top navigation and the processing toasts", async () => {
    const { container } = render(
      await DashboardLayout({ children: <div data-testid="child">Hello</div> }),
    );

    const main = container.querySelector("main")!;
    expect(main).toContainElement(screen.getByTestId("child"));
    expect(screen.getByTestId("top-nav").compareDocumentPosition(main)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByTestId("processing-toasts")).toBeInTheDocument();
  });

  it("checks onboarding before rendering", async () => {
    await DashboardLayout({ children: null });
    expect(requireOnboarded).toHaveBeenCalled();
  });
});

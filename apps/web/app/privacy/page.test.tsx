import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Privacy from "./page";

vi.mock("@/components/layout/TopNav", () => ({ default: () => <nav aria-label="Main" /> }));

describe("privacy page", () => {
  it("renders the privacy note under the top bar", () => {
    render(<Privacy />);
    expect(screen.getByRole("navigation", { name: "Main" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Privacy note" })).toBeInTheDocument();
  });
});

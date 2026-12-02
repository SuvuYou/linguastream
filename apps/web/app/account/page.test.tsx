import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import Account from "./page";

vi.mock("@/components/features/account/AccountScreen", () => ({
  default: () => <h1>Account</h1>,
}));

describe("account page", () => {
  it("renders the account screen", () => {
    render(<Account />);
    expect(screen.getByRole("heading", { name: "Account" })).toBeInTheDocument();
  });
});

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PrivacyNote from "./PrivacyNote";

describe("PrivacyNote", () => {
  it("says what is stored, by whom it is processed and how to delete it, linking only inside the app", () => {
    const { container } = render(<PrivacyNote />);
    expect(screen.getByRole("heading", { level: 1, name: "Privacy note" })).toBeInTheDocument();
    for (const title of ["What is stored", "What is never stored", "Where it is stored", "Who processes it", "Who can see it", "Deleting your data"])
      expect(screen.getByRole("heading", { level: 2, name: title })).toBeInTheDocument();
    expect(screen.getByText(/Gemini \(Google\)/)).toBeInTheDocument();
    expect(container.querySelectorAll("img, script, iframe")).toHaveLength(0);
    expect([...container.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["/account"]);
  });
});

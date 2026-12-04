import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { FormsView } from "@/lib/watch/forms";
import FormsTab from "./FormsTab";

const cell = (label: string, forms: string[], here = false) => ({ label, forms, here });
const rows = (prefix: string) =>
  ["Nominative", "Genitive", "Dative", "Accusative"].map((label) => ({
    label,
    cells: ["masculine", "feminine", "neuter", "plural"].map((c) => cell(c, [`${prefix}-${label}-${c}`])),
  }));

const ADJECTIVE: FormsView = {
  kind: "adjective",
  key: [cell("Positive", ["schnell"], true), cell("Comparative", ["schneller"]), cell("Superlative", ["am schnellsten"])],
  beforeNoun: [cell("definite", ["der schnelle"]), cell("no article", ["schneller"])],
  declension: { strong: rows("strong"), weak: rows("weak"), mixed: rows("mixed") },
};

describe("FormsTab", () => {
  it("shows comparison and forms before a noun; the declension opens behind a toggle", async () => {
    const user = userEvent.setup();
    render(<FormsTab view={ADJECTIVE} language="de" />);
    expect(screen.getByText("schnell").parentElement).toHaveAttribute("data-here", "true");
    expect(within(screen.getByRole("region", { name: "Before a noun" })).getByText("der schnelle")).toHaveAttribute("lang", "de");
    expect(screen.queryByRole("table")).toBeNull();

    const fold = screen.getByRole("button", { name: /Show declension/ });
    expect(fold).toHaveAttribute("aria-expanded", "false");
    await user.click(fold);
    expect(screen.getByRole("table", { name: "strong declension" })).toHaveTextContent("strong-Dative-feminine");
    await user.click(screen.getByRole("radio", { name: "weak" }));
    expect(screen.getByRole("table", { name: "weak declension" })).toHaveTextContent("weak-Nominative-plural");
  });

  it("opens more forms when the sentence's form is inside", () => {
    render(
      <FormsTab
        view={{
          kind: "verb",
          key: [],
          sections: [{ title: "Present", rows: [cell("ich", ["gehe"])] }],
          more: [{ title: "Subjunctive II", rows: [cell("ich", ["ginge"], true)] }],
        }}
        language="de"
      />,
    );
    expect(screen.getByRole("button", { name: /More forms/ })).toHaveAttribute("aria-expanded", "true");
    expect(within(screen.getByRole("region", { name: "Subjunctive II" })).getByText("In this sentence")).toBeInTheDocument();
  });

  it("lists other forms as rows with the source", () => {
    render(<FormsTab view={{ kind: "list", rows: [cell("comparative", ["lieber"])] }} language="de" />);
    expect(screen.getByText("lieber")).toBeInTheDocument();
    expect(screen.getByText("Source: Wiktionary (CC BY-SA)")).toBeInTheDocument();
  });
});

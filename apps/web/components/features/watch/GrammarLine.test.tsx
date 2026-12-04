import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createWrapper } from "@/helpers/tests/providers";
import { mockLineGrammar } from "@/mocks/fixtures/grammar";
import GrammarLine from "./GrammarLine";

const VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

afterEach(() => vi.unstubAllGlobals());

function renderLine() {
  const Wrapper = createWrapper();
  render(
    <Wrapper>
      <TooltipProvider>
        <GrammarLine videoId={VIDEO} index={4} language="de" />
      </TooltipProvider>
    </Wrapper>,
  );
}

describe("GrammarLine", () => {
  it("shows that it is loading, then an error with Try again, then the chips", async () => {
    let fail = true;
    const fetch = vi.fn(async () => (fail ? json({ error: "boom" }, 500) : json(mockLineGrammar(4))));
    vi.stubGlobal("fetch", fetch);
    renderLine();
    expect(screen.getByRole("status")).toHaveTextContent("Reading the grammar…");
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't analyse this line.");
    expect(String((fetch.mock.calls[0] as unknown[])[0])).toBe(`/api/videos/${VIDEO}/lines/4/grammar`);
    fail = false;
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("group", { name: "Grammar of this line" })).toBeInTheDocument();
    expect(screen.getByText("NOM?")).toBeInTheDocument();
    expect(screen.getByText("AKK")).toBeInTheDocument();
    expect(screen.getByText("Geruch")).toHaveAttribute("data-gender", "m");
  });

  it("explains a chip's case on hover", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(mockLineGrammar(4))));
    renderLine();
    const user = userEvent.setup();
    await user.hover(await screen.findByRole("button", { name: /^mich:/ }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Accusative: “mich” only fits the accusative");
  });
});

import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DateRangePicker, fromDay, rangeLabel, toDay } from "./date-range-picker";

describe("DateRangePicker", () => {
  it("converts days in local time", () => {
    expect(toDay(new Date(2026, 10, 3))).toBe("2026-11-03");
    expect(toDay(fromDay("2026-01-31"))).toBe("2026-01-31");
    expect(rangeLabel(null, null)).toBeNull();
    expect(rangeLabel("2026-11-03", "2026-11-03")).toBe(rangeLabel("2026-11-03", null)!.replace("From ", ""));
  });

  it("picks a range in the calendar and clears it", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<DateRangePicker from="2026-11-03" to={null} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: /From/ }));
    await user.click(await screen.findByRole("button", { name: /November 10th, 2026/ }));
    expect(onChange).toHaveBeenLastCalledWith({ from: "2026-11-03", to: "2026-11-10" });
    rerender(<DateRangePicker from="2026-11-03" to="2026-11-10" onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "Clear dates" }));
    expect(onChange).toHaveBeenLastCalledWith({ from: null, to: null });
  });
});

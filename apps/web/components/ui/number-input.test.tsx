import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NumberInput } from "./number-input";

function setup(value = 28) {
  const onValueChange = vi.fn();
  const user = userEvent.setup();
  const view = render(<NumberInput aria-label="Size" value={value} min={12} max={64} onValueChange={onValueChange} />);
  return { user, onValueChange, field: screen.getByRole("spinbutton", { name: "Size" }), ...view };
}

describe("NumberInput", () => {
  it("steps with the buttons and the arrow keys", async () => {
    const { user, onValueChange, field } = setup();
    expect(field).toHaveValue("28");
    await user.click(screen.getByRole("button", { name: "Increase Size" }));
    expect(onValueChange).toHaveBeenLastCalledWith(29);
    await user.click(screen.getByRole("button", { name: "Decrease Size" }));
    expect(onValueChange).toHaveBeenLastCalledWith(27);
    field.focus();
    await user.keyboard("{ArrowUp}");
    expect(onValueChange).toHaveBeenLastCalledWith(29);
    await user.keyboard("{ArrowDown}");
    expect(onValueChange).toHaveBeenLastCalledWith(27);
  });

  it("commits a typed value on Enter or blur, rounded and clamped", async () => {
    const { user, onValueChange, field } = setup();
    await user.clear(field);
    await user.type(field, "40{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(40);
    await user.clear(field);
    await user.type(field, "99");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    await user.tab();
    expect(onValueChange).toHaveBeenLastCalledWith(64);
    await user.clear(field);
    await user.type(field, "3.6{Enter}");
    expect(onValueChange).toHaveBeenLastCalledWith(12);
  });

  it("restores the last value after an empty or invalid entry", async () => {
    const { user, onValueChange, field } = setup();
    await user.clear(field);
    await user.tab();
    expect(field).toHaveValue("28");
    await user.type(field, "abc{Enter}");
    expect(field).toHaveValue("28");
    await user.clear(field);
    await user.type(field, "30{Escape}");
    expect(field).toHaveValue("28");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("disables the buttons at the bounds", () => {
    const { rerender, onValueChange } = setup(12);
    expect(screen.getByRole("button", { name: "Decrease Size" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Increase Size" })).toBeEnabled();
    rerender(<NumberInput aria-label="Size" value={64} min={12} max={64} onValueChange={onValueChange} />);
    expect(screen.getByRole("button", { name: "Increase Size" })).toBeDisabled();
  });
});

"use client";

import { WORD_SWATCHES, type SubtitleSwatch } from "@linguastream/contracts";
import { Popover, RadioGroup } from "radix-ui";
import { useCallback, useEffect, useRef, useState } from "react";
import { ACCENT, subtitleSwatchColour } from "@/lib/watch/colours";

const colourOf = (id: string) => (id === "accent" ? ACCENT : subtitleSwatchColour(id as SubtitleSwatch));

export default function SwatchPicker<T extends string>({
  label,
  value,
  onChange,
  withAccent = false,
  swatches = WORD_SWATCHES,
}: {
  label: string;
  value: T;
  onChange(swatch: T): void;
  withAccent?: boolean;
  swatches?: readonly string[];
}) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const hoverTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeSwatch = hovered ?? value;

  const clearHoverTimeout = useCallback(() => {
    if (hoverTimeout.current !== null) {
      clearTimeout(hoverTimeout.current);
      hoverTimeout.current = null;
    }
  }, []);

  const resetHover = useCallback(() => {
    clearHoverTimeout();
    setHovered(null);
  }, [clearHoverTimeout]);

  const handleItemEnter = useCallback(
    (id: string) => {
      clearHoverTimeout();
      hoverTimeout.current = setTimeout(() => {
        setHovered(id);
      }, 250);
    },
    [clearHoverTimeout],
  );

  useEffect(() => {
    return () => clearHoverTimeout();
  }, [clearHoverTimeout]);

  return (
    <Popover.Root
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) resetHover();
      }}
    >
      <Popover.Trigger
        aria-label={`Colour for ${label}: ${colourOf(value).label}`}
        className="size-[26px] cursor-pointer rounded-sm border border-foreground/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        style={{ background: colourOf(value).bg }}
      />
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={6}
          onPointerLeave={resetHover}
          className="z-50 flex flex-col gap-2 rounded-[16px] border border-border bg-popover p-3 shadow-float"
        >
          <span className="text-[13px] font-semibold first-letter:uppercase">{label}</span>
          <RadioGroup.Root
            aria-label={`Colour for ${label}`}
            value={value}
            onValueChange={(next) => {
              resetHover();
              onChange(next as T);
              setOpen(false);
            }}
            className="flex flex-col gap-2"
          >
            {withAccent && (
              <RadioGroup.Item
                value="accent"
                onPointerEnter={() => handleItemEnter("accent")}
                onPointerLeave={clearHoverTimeout}
                aria-label={`${ACCENT.label} (default)`}
                className="group/accent flex h-7 cursor-pointer items-center gap-2 rounded-md px-1 text-[13px] text-text-2 outline-offset-2 hover:bg-raised focus-visible:outline-2 focus-visible:outline-ring data-[state=checked]:text-foreground"
              >
                <span
                  aria-hidden="true"
                  style={{ background: ACCENT.bg }}
                  className="size-5 rounded-[6px] group-data-[state=checked]/accent:outline-2 group-data-[state=checked]/accent:outline-offset-2 group-data-[state=checked]/accent:outline-foreground"
                />
                {ACCENT.label} (default)
              </RadioGroup.Item>
            )}
            <div className="grid grid-flow-col grid-rows-3 gap-1.5">
              {swatches.map((id) => (
                <RadioGroup.Item
                  key={id}
                  value={id}
                  onPointerEnter={() => handleItemEnter(id)}
                  onPointerLeave={clearHoverTimeout}
                  aria-label={colourOf(id).label}
                  style={{
                    background: colourOf(id).bg,
                  }}
                  className="size-6 cursor-pointer rounded-[7px] outline-offset-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-ring data-[state=checked]:outline-2 data-[state=checked]:outline-foreground motion-reduce:transition-none"
                />
              ))}
            </div>
          </RadioGroup.Root>
          <span
            key={activeSwatch}
            className="text-[12px] text-text-3 opacity-100 transition-opacity duration-200 motion-reduce:transition-none starting:opacity-0"
          >
            {colourOf(activeSwatch).label}
          </span>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

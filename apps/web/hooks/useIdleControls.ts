"use client";

import { useEffect, useRef, useState } from "react";

export const IDLE_MS = 3000;

function held(bar: HTMLElement | null): boolean {
  if (!bar) return false;
  return bar.matches(":hover") || bar.matches(":focus-within") || bar.querySelector('[data-state="open"]') !== null;
}

export function useIdleControls(enabled: boolean) {
  const barRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<{ height: number } | null>(null);

  useEffect(() => {
    if (!enabled || !window.matchMedia("(hover: hover)").matches) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const bar = barRef.current;
        if (held(bar)) arm();
        else setHidden({ height: bar?.offsetHeight ?? 0 });
      }, IDLE_MS);
    };
    const wake = () => {
      setHidden(null);
      arm();
    };
    arm();
    window.addEventListener("pointermove", wake);
    window.addEventListener("keydown", wake);
    window.addEventListener("focusin", wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("keydown", wake);
      window.removeEventListener("focusin", wake);
      setHidden(null);
    };
  }, [enabled]);

  return { barRef, idle: hidden !== null, shift: hidden?.height ?? 0 };
}

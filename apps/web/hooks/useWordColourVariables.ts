"use client";

import type { SpokenWordColour, WordColours } from "@linguastream/contracts";
import { useEffect } from "react";
import { colourVariables } from "@/lib/watch/colours";

export function useWordColourVariables(colours: WordColours, spoken: SpokenWordColour = "accent") {
  useEffect(() => {
    const style = document.documentElement.style;
    const vars = colourVariables(colours, spoken);
    for (const [name, value] of Object.entries(vars)) style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(vars)) style.removeProperty(name);
    };
  }, [colours, spoken]);
}

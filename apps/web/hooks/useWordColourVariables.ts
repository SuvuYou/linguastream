"use client";

import type { WordColours } from "@linguastream/contracts";
import { useEffect } from "react";
import { colourVariables } from "@/lib/watch/colours";

export function useWordColourVariables(colours: WordColours) {
  useEffect(() => {
    const style = document.documentElement.style;
    const vars = colourVariables(colours);
    for (const [name, value] of Object.entries(vars)) style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(vars)) style.removeProperty(name);
    };
  }, [colours]);
}

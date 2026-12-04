"use client";

import { useCallback, useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}

const isActive = () => document.fullscreenElement === document.documentElement;
const isSupported = () => document.fullscreenEnabled === true;
const never = () => false;

export function useFullscreen() {
  const active = useSyncExternalStore(subscribe, isActive, never);
  const supported = useSyncExternalStore(subscribe, isSupported, never);

  const toggle = useCallback(() => {
    const change = isActive() ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    void change.catch(() => undefined);
  }, []);

  return { supported, active, toggle };
}

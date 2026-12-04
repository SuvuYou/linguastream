const KEY = "saved-translations";

export function readTranslationsHidden(): boolean {
  try {
    return window.localStorage.getItem(KEY) !== "shown";
  } catch {
    return true;
  }
}

export function writeTranslationsHidden(hidden: boolean) {
  try {
    window.localStorage.setItem(KEY, hidden ? "hidden" : "shown");
  } catch {
    return;
  }
}

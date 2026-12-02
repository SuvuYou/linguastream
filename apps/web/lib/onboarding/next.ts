import { safeNextPath } from "@/helpers/safe-next-path";

export function nextFromSearch(next: string | undefined): string | null {
  return next ? safeNextPath(next) : null;
}

import { NotebookSort, WordStatus } from "@linguastream/contracts";

export interface NotebookFilters {
  status: WordStatus | null;
  list: string | null;
  video: string | null;
  saved: "yes" | "no" | null;
  q: string;
  from: string | null;
  to: string | null;
  sort: NotebookSort;
  page: number;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f-]{36}$/i;

export function readFilters(params: URLSearchParams): NotebookFilters {
  const status = WordStatus.safeParse(params.get("status"));
  const sort = NotebookSort.safeParse(params.get("sort"));
  const page = Number(params.get("page"));
  const id = (key: string) => {
    const value = params.get(key);
    return value && UUID.test(value) ? value : null;
  };
  const date = (key: string) => {
    const value = params.get(key);
    return value && DATE.test(value) ? value : null;
  };
  return {
    status: status.success ? status.data : null,
    list: id("list"),
    video: id("video"),
    saved: params.get("saved") === "yes" ? "yes" : params.get("saved") === "no" ? "no" : null,
    q: params.get("q")?.trim() ?? "",
    from: date("from"),
    to: date("to"),
    sort: sort.success ? sort.data : "newest",
    page: Number.isInteger(page) && page > 1 ? page - 1 : 0,
  };
}

export function writeFilters(filters: NotebookFilters): string {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.list) params.set("list", filters.list);
  if (filters.video) params.set("video", filters.video);
  if (filters.saved) params.set("saved", filters.saved);
  if (filters.q) params.set("q", filters.q);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page > 0) params.set("page", String(filters.page + 1));
  return params.toString();
}

export function hasNarrowingFilters(filters: NotebookFilters): boolean {
  return Boolean(filters.status || filters.list || filters.video || filters.saved || filters.q || filters.from || filters.to);
}

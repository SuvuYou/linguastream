import type { Line } from "@linguastream/contracts";

/**
 * Start of each word in the line. Words that share a start (hand-made captions give every
 * word of a cue the cue's start) are spread over the time up to the next distinct start,
 * or the line's end, in proportion to their length.
 */
export function wordStarts(line: Line): number[] {
  const { words } = line;
  const starts = words.map((word) => word.start_ms);
  let from = 0;
  while (from < words.length) {
    let to = from + 1;
    while (to < words.length && words[to]!.start_ms === words[from]!.start_ms) to++;
    if (to - from > 1) {
      const begin = words[from]!.start_ms;
      const end = Math.max(begin, to < words.length ? words[to]!.start_ms : line.end_ms);
      const lengths = words.slice(from, to).map((word) => word.text.length + 1);
      const total = lengths.reduce((sum, n) => sum + n, 0);
      let before = 0;
      for (let k = from; k < to; k++) {
        starts[k] = begin + Math.round(((end - begin) * before) / total);
        before += lengths[k - from]!;
      }
    }
    from = to;
  }
  return starts;
}

export function currentWord(starts: readonly number[], ms: number): number {
  let current = -1;
  for (let k = 0; k < starts.length && starts[k]! <= ms; k++) current = k;
  return current;
}

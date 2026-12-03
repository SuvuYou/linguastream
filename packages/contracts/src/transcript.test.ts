import { describe, expect, it } from "vitest";
import { addTranscriptRoute, parseYoutubeTranscript, transcriptToJson3, youtubeVideoIdFromLink } from "./transcript.js";

const ID = "4Ja5iJtYOPw";

describe("youtubeVideoIdFromLink", () => {
  it("reads watch, short, embed, shorts and live links and bare IDs", () => {
    for (const link of [
      ID,
      `https://www.youtube.com/watch?v=${ID}&t=42s`,
      `youtube.com/watch?v=${ID}`,
      `https://m.youtube.com/watch?feature=share&v=${ID}`,
      `https://youtu.be/${ID}?si=abc`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://www.youtube-nocookie.com/embed/${ID}`,
      `https://www.youtube.com/live/${ID}`,
      `  ${ID}  `,
    ])
      expect(youtubeVideoIdFromLink(link)).toBe(ID);
  });

  it("refuses other sites, playlists and broken IDs", () => {
    for (const link of ["", "hello", "https://vimeo.com/123", `https://example.com/watch?v=${ID}`, "https://www.youtube.com/playlist?list=PL1", "https://youtu.be/short", `https://www.youtube.com/watch?v=${ID}x`])
      expect(youtubeVideoIdFromLink(link)).toBeNull();
  });
});

describe("parseYoutubeTranscript", () => {
  it("reads a time line followed by its text, skipping chapter titles and spoken times", () => {
    const text = "Einleitung\n0:00\nHallo zusammen!\n0:04\n4 Sekunden\nHeute sind wir in Hamburg.\nKapitel 2: Hafen\n1:02:03\nTschüss.\n";
    expect(parseYoutubeTranscript(text)).toEqual({
      ok: true,
      lines: [
        { start_ms: 0, text: "Hallo zusammen!" },
        { start_ms: 4000, text: "Heute sind wir in Hamburg." },
        { start_ms: 3_723_000, text: "Tschüss." },
      ],
    });
  });

  it("reads YouTube's copy: time, spoken time and text run together on one line", () => {
    const text = [
      "0:000 SekundenEs gibt so einige Dinge, die ich tue.",
      "0:044 SekundenZ.B. nach dem Händewaschen.",
      "1:051 Minute, 5 Sekundendieses Prickeln.",
      "4:014 Minuten, 1 Sekundenicht ankommen sollte.",
      "6:216 Minuten, 21 SekundenHe.",
      "1:02:031 Stunde, 2 Minuten, 3 SekundenSpät.",
      "0:099 secondsHello there.",
      "",
    ].join("\n");
    expect(parseYoutubeTranscript(text)).toEqual({
      ok: true,
      lines: [
        { start_ms: 0, text: "Es gibt so einige Dinge, die ich tue." },
        { start_ms: 4000, text: "Z.B. nach dem Händewaschen." },
        { start_ms: 9000, text: "Hello there." },
        { start_ms: 65_000, text: "dieses Prickeln." },
        { start_ms: 241_000, text: "nicht ankommen sollte." },
        { start_ms: 381_000, text: "He." },
        { start_ms: 3_723_000, text: "Spät." },
      ],
    });
  });

  it("keeps a number at the start of the text when it isn't the spoken time", () => {
    expect(parseYoutubeTranscript("0:05 3 Minuten später kam er.")).toEqual({ ok: true, lines: [{ start_ms: 5000, text: "3 Minuten später kam er." }] });
  });

  it("reads the time and text on one line and sorts by time", () => {
    expect(parseYoutubeTranscript("0:12 Zweite Zeile\r\n0:03   Erste   Zeile")).toEqual({
      ok: true,
      lines: [
        { start_ms: 3000, text: "Erste Zeile" },
        { start_ms: 12_000, text: "Zweite Zeile" },
      ],
    });
  });

  it("refuses text without times and empty input", () => {
    expect(parseYoutubeTranscript("Hallo zusammen!\nHeute sind wir in Hamburg.")).toEqual({ ok: false, error: "no-times" });
    expect(parseYoutubeTranscript("  \n ")).toEqual({ ok: false, error: "empty" });
    expect(parseYoutubeTranscript("0:00\n0:04")).toEqual({ ok: false, error: "empty" });
    expect(parseYoutubeTranscript("0:75 not a time")).toEqual({ ok: false, error: "no-times" });
  });
});

describe("transcriptToJson3", () => {
  it("ends each line at the next and the last after 5 s or at the video's end", () => {
    const lines = [
      { start_ms: 0, text: "a" },
      { start_ms: 4000, text: "b" },
    ];
    expect(JSON.parse(transcriptToJson3(lines))).toEqual({
      events: [
        { tStartMs: 0, dDurationMs: 4000, segs: [{ utf8: "a" }] },
        { tStartMs: 4000, dDurationMs: 5000, segs: [{ utf8: "b" }] },
      ],
    });
    expect(JSON.parse(transcriptToJson3(lines, 6000)).events[1].dDurationMs).toBe(2000);
    expect(JSON.parse(transcriptToJson3(lines, 3000)).events[1].dDurationMs).toBe(5000);
  });
});

describe("addTranscriptRoute", () => {
  it("posts the video and the text", () => {
    expect([addTranscriptRoute.method, addTranscriptRoute.path]).toEqual(["POST", "/api/videos/transcript"]);
    const body = addTranscriptRoute.body!;
    expect(body.safeParse({ video: { youtube_video_id: ID, title: "Berlin" }, text: "0:00 Hallo" }).success).toBe(true);
    expect(body.safeParse({ video: { youtube_video_id: "nope", title: "Berlin" }, text: "0:00 Hallo" }).success).toBe(false);
    expect(body.safeParse({ video: { youtube_video_id: ID, title: " " }, text: "0:00 Hallo" }).success).toBe(false);
    expect(body.safeParse({ video: { youtube_video_id: ID, title: "Berlin" }, text: "" }).success).toBe(false);
  });
});

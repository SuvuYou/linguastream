import { ankiFile } from "./anki";

describe("ankiFile", () => {
  it("writes Anki's headers and one escaped note per word, with one sentence, its translation and a timed link", () => {
    const file = ankiFile([
      {
        word: "anfangen",
        meaning: "to start <begin>",
        sentence: {
          text: "Wir fangen\tam Hafen an.",
          marks: [{ start: 4, end: 10 }, { start: 20, end: 22 }],
          translation: "We start at the harbour.",
          videoTitle: "Ein Tag & Hamburg",
          youtubeVideoId: "abc123",
          startMs: 77_900,
        },
      },
      { word: "Hund", meaning: null, sentence: null },
    ]);
    expect(file.split("\n")).toEqual([
      "#separator:tab",
      "#html:true",
      "#tags column:3",
      [
        "anfangen",
        'to start &lt;begin&gt;<br><br>Wir <b>fangen</b> am Hafen <b>an</b>.<br><br><i>We start at the harbour.</i><br><br><a href="https://www.youtube.com/watch?v=abc123&amp;t=77s">Ein Tag &amp; Hamburg · 1:17</a>',
        "linguastream",
      ].join("\t"),
      ["Hund", "", "linguastream"].join("\t"),
      "",
    ]);
  });
});

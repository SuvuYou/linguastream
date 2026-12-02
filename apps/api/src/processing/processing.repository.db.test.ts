import { db } from "@linguastream/db";
import { gzipSync } from "node:zlib";
import { ProcessingRepository } from "./processing.repository";
import { ANALYSIS_VERSION } from "./analyse/analysis-version";

const repo = new ProcessingRepository();

let n = 0;
async function trackFor(userId?: string, status: "pending" | "processing" | "ready" | "failed" = "pending") {
  n++;
  const owner =
    userId ??
    (
      await db.user.create({
        data: { firebaseUid: `uid-${n}`, email: `learner-${n}@example.com`, nativeLanguage: "uk", learningLanguage: "de" },
      })
    ).id;
  const video = await db.video.create({
    data: { userId: owner, youtubeVideoId: `yt-${n}`, title: `Video ${n}`, language: "de" },
  });
  return db.track.create({
    data: {
      videoId: video.id,
      youtubeTrackId: "a.de",
      language: "de",
      isAutoCaptions: true,
      rawJson3: new Uint8Array(gzipSync('{"events":[]}')),
      contentHash: `hash-${n}`,
      processingVersion: 1,
      status,
    },
    include: { video: true },
  });
}

describe("ProcessingRepository (Postgres)", () => {
  it("finds a track with its owner and title", async () => {
    const track = await trackFor();
    expect(await repo.findTrack(track.id)).toEqual({
      trackId: track.id,
      videoId: track.videoId,
      userId: track.video.userId,
      title: track.video.title,
      status: "pending",
      progress: 0,
    });
    expect(await repo.findTrack("0190f3c2-7d1a-7c00-8a00-000000000000")).toBeNull();
  });

  it("only finds a user's own tracks", async () => {
    const mine = await trackFor();
    const theirs = await trackFor();
    expect(await repo.findUserTrack(mine.video.userId, mine.id)).not.toBeNull();
    expect(await repo.findUserTrack(mine.video.userId, theirs.id)).toBeNull();
  });

  it("lists a user's pending and processing tracks only", async () => {
    const pending = await trackFor();
    const userId = pending.video.userId;
    const processing = await trackFor(userId, "processing");
    await trackFor(userId, "ready");
    await trackFor(userId, "failed");
    await trackFor(undefined, "pending");

    expect((await repo.unfinishedTracks(userId)).map((t) => t.trackId)).toEqual([pending.id, processing.id]);
  });

  it("lists pending tracks of every user for the worker's start-up sweep", async () => {
    const a = await trackFor();
    const b = await trackFor();
    await trackFor(undefined, "ready");
    expect((await repo.pendingTrackIds()).sort()).toEqual([a.id, b.id].sort());
  });

  it("moves a track through processing, progress, ready, failed and back to pending", async () => {
    const track = await trackFor();
    await repo.markProcessing(track.id);
    await repo.completeStep(track.id, 2);
    await repo.markFailed(track.id, "internal");
    expect(await db.track.findUniqueOrThrow({ where: { id: track.id } })).toMatchObject({
      status: "failed",
      progress: 2,
      errorCode: "internal",
    });

    await repo.markPendingAgain(track.id);
    expect(await db.track.findUniqueOrThrow({ where: { id: track.id } })).toMatchObject({
      status: "pending",
      progress: 2,
      errorCode: null,
    });

    await repo.markReady(track.id);
    const ready = await db.track.findUniqueOrThrow({ where: { id: track.id } });
    expect(ready.status).toBe("ready");
    expect(ready.processedAt).toBeInstanceOf(Date);
  });

  it("replaces a track's lines, so a rerun doesn't duplicate them", async () => {
    const track = await trackFor();
    const lines = [
      { index: 0, startMs: 0, endMs: 1000, text: "Eins" },
      { index: 1, startMs: 1000, endMs: 2000, text: "Zwei" },
    ];
    await repo.replaceLines(track.id, lines);
    await repo.replaceLines(track.id, lines);

    const stored = await db.line.findMany({ where: { trackId: track.id }, orderBy: { index: "asc" } });
    expect(stored.map((l) => [l.index, l.startMs, l.endMs, l.text, l.rawText])).toEqual([
      [0, 0, 1000, "Eins", "Eins"],
      [1, 1000, 2000, "Zwei", "Zwei"],
    ]);
  });

  it("reads the stored raw track", async () => {
    const track = await trackFor();
    expect(Buffer.from(await repo.rawJson3(track.id))).toEqual(gzipSync('{"events":[]}'));
  });

  it("saves the normalised text and words of each line, and the edit list on the track", async () => {
    const track = await trackFor();
    await repo.replaceLines(track.id, [
      { index: 0, startMs: 0, endMs: 1000, text: "ich weiß nicht" },
      { index: 1, startMs: 1000, endMs: 2000, text: "ob das geht" },
    ]);
    const normalisation = {
      version: 1,
      punctuated: false,
      punctuation: { status: "done" as const, chunks: 1, rejected: 0, failed: 0, salvagedEdits: 0 },
      join_rule: "off" as const,
      edits: [{ i: 0, casing: "Ich" }, { i: 2, after: "," }, { i: 5, after: ".", sentenceEnd: true }],
      sentence_ends: [5],
    };
    await repo.saveNormalisation(
      track.id,
      [
        { index: 0, text: "Ich weiß nicht,", words: [{ i: 0, text: "Ich", start_ms: 0 }] },
        { index: 1, text: "ob das geht.", words: [{ i: 5, text: "geht.", start_ms: 1500, sentence_end: true }] },
      ],
      normalisation,
    );

    const lines = await db.line.findMany({ where: { trackId: track.id }, orderBy: { index: "asc" } });
    expect(lines.map((l) => [l.text, l.rawText])).toEqual([
      ["Ich weiß nicht,", "ich weiß nicht"],
      ["ob das geht.", "ob das geht"],
    ]);
    expect(lines[1]!.words).toEqual([{ i: 5, text: "geht.", start_ms: 1500, sentence_end: true }]);
    expect((await db.track.findUniqueOrThrow({ where: { id: track.id } })).normalisation).toEqual(normalisation);
  });

  it("reads each line's words and saves the analysed words and lemma arrays", async () => {
    const track = await trackFor();
    await repo.replaceLines(track.id, [
      { index: 0, startMs: 0, endMs: 1000, text: "Ich fange" },
      { index: 1, startMs: 1000, endMs: 2000, text: "an." },
    ]);
    const words = [
      { index: 0, text: "Ich fange", words: [{ i: 0, text: "Ich", start_ms: 0 }, { i: 1, text: "fange", start_ms: 300 }] },
      { index: 1, text: "an.", words: [{ i: 2, text: "an.", start_ms: 1000, sentence_end: true as const }] },
    ];
    await repo.saveNormalisation(track.id, words, {
      version: 1,
      punctuated: true,
      punctuation: "not_needed",
      join_rule: "off",
      edits: [],
      sentence_ends: [2],
    });
    expect((await repo.lineWords(track.id)).map((l) => l.words.map((w) => w.text))).toEqual([["Ich", "fange"], ["an."]]);

    await repo.saveAnalysis(track.id, [
      { index: 0, words: [{ i: 0, text: "Ich", start_ms: 0, lemma: "ich", pos: "PRON" }, { i: 1, text: "fange", start_ms: 300, lemma: "anfangen", pos: "VERB" }], lemmas: ["ich", "anfangen"] },
      { index: 1, words: [{ i: 2, text: "an.", start_ms: 1000, lemma: "anfangen", pos: "ADP", particle_of: 1 }], lemmas: ["anfangen"] },
    ]);

    const lines = await db.line.findMany({ where: { trackId: track.id }, orderBy: { index: "asc" } });
    expect(lines.map((l) => l.lemmas)).toEqual([["ich", "anfangen"], ["anfangen"]]);
    expect(lines[1]!.words).toEqual([{ i: 2, text: "an.", start_ms: 1000, lemma: "anfangen", pos: "ADP", particle_of: 1 }]);
    expect(
      (await db.line.findMany({ where: { trackId: track.id, lemmas: { has: "anfangen" } } })).map((l) => l.index),
    ).toEqual([0, 1]);
    expect((await db.track.findUniqueOrThrow({ where: { id: track.id } })).analysisVersion).toBe(ANALYSIS_VERSION);
  });

  it("keeps one translation per language and fills its lines, resuming where it stopped", async () => {
    const track = await trackFor();
    await repo.replaceLines(track.id, [
      { index: 0, startMs: 0, endMs: 900, text: "Hallo zusammen" },
      { index: 1, startMs: 900, endMs: 1800, text: "und willkommen" },
    ]);
    expect(await repo.translationTarget(track.id)).toEqual({ sourceLanguage: "de", targetLanguage: "uk" });
    expect(await repo.translationTarget("0190f3c2-7d1a-7c00-8a00-000000000000")).toBeNull();

    const id = await repo.startTranslation(track.id, "uk");
    const lines = await repo.translationLines(track.id, id);
    expect(lines.map(({ index, text, translated }) => ({ index, text, translated }))).toEqual([
      { index: 0, text: "Hallo zusammen", translated: false },
      { index: 1, text: "und willkommen", translated: false },
    ]);

    await repo.saveLineTranslations(id, [{ lineId: lines[0]!.lineId, text: "Привіт усім" }]);
    await repo.saveLineTranslations(id, []);
    await repo.finishTranslation(id, {
      status: "failed",
      errorCode: "spend_cap",
      translatedLines: 1,
      totalLines: 2,
      chunks: 1,
      calls: 1,
      costMicroUsd: 10,
    });
    expect(await db.trackTranslation.findUniqueOrThrow({ where: { id } })).toMatchObject({
      language: "uk",
      status: "failed",
      errorCode: "spend_cap",
      progress: 1,
    });

    expect(await repo.startTranslation(track.id, "uk")).toBe(id);
    expect(await db.trackTranslation.findUniqueOrThrow({ where: { id } })).toMatchObject({
      status: "processing",
      errorCode: null,
    });
    expect((await repo.translationLines(track.id, id)).map((l) => l.translated)).toEqual([true, false]);

    await repo.saveLineTranslations(id, [
      { lineId: lines[0]!.lineId, text: "Привіт усім!" },
      { lineId: lines[1]!.lineId, text: "і ласкаво просимо" },
    ]);
    const saved = await db.lineTranslation.findMany({
      where: { translationId: id },
      include: { line: { select: { index: true } } },
      orderBy: { line: { index: "asc" } },
    });
    expect(saved.map((l) => l.text)).toEqual(["Привіт усім!", "і ласкаво просимо"]);

    const en = await repo.startTranslation(track.id, "en");
    expect(en).not.toBe(id);
    expect((await repo.translationLines(track.id, en)).map((l) => l.translated)).toEqual([false, false]);
  });

  it("finds open translations of ready tracks for the start-up sweep, and fails them", async () => {
    const ready = await trackFor(undefined, "ready");
    const processing = await trackFor(undefined, "processing");
    await db.trackTranslation.create({ data: { trackId: ready.id, language: "uk", status: "pending" } });
    await db.trackTranslation.create({ data: { trackId: ready.id, language: "en", status: "processing" } });
    await db.trackTranslation.create({ data: { trackId: processing.id, language: "uk", status: "pending" } });

    const ids = await repo.pendingTranslationTrackIds();
    expect(ids).toContain(ready.id);
    expect(ids.filter((id) => id === ready.id)).toHaveLength(1);
    expect(ids).not.toContain(processing.id);

    await repo.failOpenTranslations(ready.id);
    expect(
      (await db.trackTranslation.findMany({ where: { trackId: ready.id } })).map((t) => [t.status, t.errorCode]),
    ).toEqual([
      ["failed", "internal"],
      ["failed", "internal"],
    ]);
    expect(await repo.pendingTranslationTrackIds()).not.toContain(ready.id);
  });

  it("records translation progress and lists a user's open translations with their line count", async () => {
    const track = await trackFor(undefined, "ready");
    const userId = track.video.userId;
    await repo.replaceLines(track.id, [
      { index: 0, startMs: 0, endMs: 900, text: "eins" },
      { index: 1, startMs: 900, endMs: 1800, text: "zwei" },
      { index: 2, startMs: 1800, endMs: 2700, text: "drei" },
    ]);
    const other = await trackFor(undefined, "ready");
    await repo.startTranslation(other.id, "uk");

    const id = await repo.startTranslation(track.id, "uk");
    await repo.saveTranslationProgress(id, 2);
    expect(await repo.openTranslations(userId)).toEqual([
      {
        track: expect.objectContaining({ trackId: track.id, userId, title: track.video.title, status: "ready" }),
        done: 2,
        total: 3,
      },
    ]);

    await db.trackTranslation.update({ where: { id }, data: { status: "ready" } });
    expect(await repo.openTranslations(userId)).toEqual([]);
  });

  it("replaces a video's lemma counts and lists each video's newest ready track", async () => {
    const older = await trackFor(undefined, "ready");
    await db.track.update({ where: { id: older.id }, data: { createdAt: new Date("2026-11-01") } });
    const newer = await db.track.create({
      data: {
        videoId: older.videoId,
        youtubeTrackId: "a.de",
        language: "de",
        isAutoCaptions: true,
        rawJson3: new Uint8Array([1]),
        contentHash: `hash-newer-${older.id}`,
        processingVersion: 1,
        status: "ready",
      },
    });
    const pending = await trackFor(undefined, "pending");

    const ids = await repo.newestReadyTracks();
    expect(ids).toContain(newer.id);
    expect(ids).not.toContain(older.id);
    expect(ids).not.toContain(pending.id);

    await repo.replaceLemmaCounts(newer.id, [
      { lemma: "gehen", count: 2 },
      { lemma: "ich", count: 1 },
    ]);
    await repo.replaceLemmaCounts(newer.id, [{ lemma: "gehen", count: 3 }]);
    expect(
      (await db.videoLemmaCount.findMany({ where: { videoId: older.videoId } })).map((c) => [c.lemma, c.count]),
    ).toEqual([["gehen", 3]]);

    await repo.replaceLemmaCounts(newer.id, []);
    expect(await db.videoLemmaCount.count({ where: { videoId: older.videoId } })).toBe(0);
  });

  describe("re-analysis", () => {
    async function readyTrack(userId: string | undefined, lemmas: string[], version = 1) {
      const track = await trackFor(userId, "ready");
      await repo.replaceLines(track.id, [{ index: 0, startMs: 0, endMs: 900, text: lemmas.join(" ") }]);
      await repo.saveAnalysis(track.id, [
        {
          index: 0,
          words: lemmas.map((lemma, i) => ({ i, text: lemma, start_ms: i * 300, lemma, pos: "VERB" })),
          lemmas,
        },
      ]);
      await db.track.update({ where: { id: track.id }, data: { analysisVersion: version } });
      return track;
    }

    const analysed = (lemmas: string[]) => [
      {
        index: 0,
        words: lemmas.map((lemma, i) => ({ i, text: lemma, start_ms: i * 300, lemma, pos: "VERB" })),
        lemmas: [...new Set(lemmas)],
      },
    ];

    const status = (userId: string, lemma: string, status: "learning" | "known" = "learning") =>
      db.vocabularyWord.create({ data: { userId, language: "de", lemma, status, statusSource: "manual" } });

    const lemmasOf = async (userId: string) =>
      (await db.vocabularyWord.findMany({ where: { userId } })).map((w) => `${w.lemma}:${w.status}`).sort();

    it("lists outdated ready tracks grouped by user and language", async () => {
      const a = await readyTrack(undefined, ["mussen"]);
      const b = await readyTrack(a.video.userId, ["gehen"]);
      await readyTrack(a.video.userId, ["gehen"], ANALYSIS_VERSION);
      await trackFor(a.video.userId, "failed");
      const other = await readyTrack(undefined, ["sein"]);
      const libraries = await repo.outdatedLibraries(ANALYSIS_VERSION);
      expect(libraries).toEqual([
        { userId: a.video.userId, language: "de", trackIds: [a.id, b.id] },
        { userId: other.video.userId, language: "de", trackIds: [other.id] },
      ]);
    });

    it("replaces words, lemmas and version, keeping text and translations", async () => {
      const track = await readyTrack(undefined, ["mussen"]);
      const translationId = await repo.startTranslation(track.id, "uk");
      const [line] = await repo.translationLines(track.id, translationId);
      await repo.saveLineTranslations(translationId, [{ lineId: line!.lineId, text: "мушу" }]);

      await repo.saveReanalysis(track.video, [{ trackId: track.id, lines: analysed(["müssen"]) }], new Map(), 2);

      const [saved] = await db.line.findMany({ where: { trackId: track.id }, include: { translations: true } });
      expect(saved).toMatchObject({ text: "mussen", lemmas: ["müssen"] });
      expect((saved!.words as { lemma: string }[])[0]!.lemma).toBe("müssen");
      expect(saved!.translations.map((t) => t.text)).toEqual(["мушу"]);
      expect((await db.track.findUniqueOrThrow({ where: { id: track.id } })).analysisVersion).toBe(2);
    });

    it("moves statuses to corrected lemmas, but not onto an existing row, an ambiguous or a still used lemma", async () => {
      const track = await readyTrack(undefined, ["mussen", "vollfreuen", "weiß", "dasein", "durchmuss"]);
      const userId = track.video.userId;
      await readyTrack(userId, ["dasein"], ANALYSIS_VERSION);
      for (const lemma of ["mussen", "vollfreuen", "weiß", "dasein", "durchmuss"]) await status(userId, lemma);
      await status(userId, "durchmüssen", "known");
      const word = await db.vocabularyWord.findFirstOrThrow({ where: { userId, lemma: "mussen" } });
      await db.connection.create({
        data: { wordId: word.id, youtubeVideoId: "yt", videoTitle: "Video", startMs: 0, endMs: 900, sentence: "Ich muss." },
      });
      const theirs = await readyTrack(undefined, ["mussen"]);
      await status(theirs.video.userId, "mussen");

      const changes = new Map([
        ["mussen", new Set(["müssen"])],
        ["vollfreuen", new Set(["freuen"])],
        ["weiß", new Set(["wissen", "weißen"])],
        ["dasein", new Set(["sein"])],
        ["durchmuss", new Set(["durchmüssen"])],
      ]);
      const moves = await repo.saveReanalysis(
        track.video,
        [{ trackId: track.id, lines: analysed(["müssen", "freuen", "weiß", "sein", "durchmüssen"]) }],
        changes,
        2,
      );

      expect(moves).toEqual([
        { from: "mussen", to: "müssen" },
        { from: "vollfreuen", to: "freuen" },
      ]);
      expect(await lemmasOf(userId)).toEqual([
        "dasein:learning",
        "durchmuss:learning",
        "durchmüssen:known",
        "freuen:learning",
        "müssen:learning",
        "weiß:learning",
      ]);
      expect((await db.connection.findFirstOrThrow({ where: { wordId: word.id } })).sentence).toBe("Ich muss.");
      expect(await lemmasOf(theirs.video.userId)).toEqual(["mussen:learning"]);
    });

    it("rolls a dry run back and still reports its moves", async () => {
      const track = await readyTrack(undefined, ["mussen"]);
      await status(track.video.userId, "mussen");
      const moves = await repo.saveReanalysis(
        track.video,
        [{ trackId: track.id, lines: analysed(["müssen"]) }],
        new Map([["mussen", new Set(["müssen"])]]),
        2,
        { dryRun: true },
      );
      expect(moves).toEqual([{ from: "mussen", to: "müssen" }]);
      expect(await lemmasOf(track.video.userId)).toEqual(["mussen:learning"]);
      expect((await db.line.findFirstOrThrow({ where: { trackId: track.id } })).lemmas).toEqual(["mussen"]);
      expect((await db.track.findUniqueOrThrow({ where: { id: track.id } })).analysisVersion).toBe(1);
    });
  });
});

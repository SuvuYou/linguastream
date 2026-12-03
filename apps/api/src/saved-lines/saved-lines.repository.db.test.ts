import { db } from "@linguastream/db";
import { SavedLinesRepository } from "./saved-lines.repository";

const repo = new SavedLinesRepository();

let n = 0;
async function setup() {
  n++;
  const user = await db.user.create({
    data: { firebaseUid: `saved-${n}`, email: `saved-${n}@example.com`, nativeLanguage: "en", learningLanguage: "de" },
  });
  const video = await db.video.create({
    data: { userId: user.id, youtubeVideoId: `saved-yt-${n}`, title: "Ein Tag", durationMs: 9000, language: "de" },
  });
  const track = await db.track.create({
    data: {
      videoId: video.id,
      youtubeTrackId: "a.de",
      language: "de",
      isAutoCaptions: true,
      rawJson3: new Uint8Array([1]),
      contentHash: `saved-hash-${n}`,
      processingVersion: 1,
      status: "ready",
    },
  });
  const lines = await Promise.all(
    ["Erste Zeile.", "Zweite Zeile."].map((text, index) =>
      db.line.create({
        data: { trackId: track.id, index, startMs: index * 1000, endMs: index * 1000 + 900, text, rawText: text, words: [] },
      }),
    ),
  );
  const en = await db.trackTranslation.create({ data: { trackId: track.id, language: "en", status: "ready" } });
  await db.lineTranslation.create({ data: { translationId: en.id, lineId: lines[1]!.id, text: "Second line." } });
  return { user, video, lines };
}

describe("SavedLinesRepository (Postgres)", () => {
  it("saves a copy of the line once, lists it and deletes it per user", async () => {
    const { user, video, lines } = await setup();
    const other = await setup();

    const saved = await repo.save(user.id, video.id, 1);
    expect(saved).toMatchObject({
      video_id: video.id,
      line_id: lines[1]!.id,
      start_ms: 1000,
      end_ms: 1900,
      text: "Zweite Zeile.",
      translation: "Second line.",
    });
    expect(await repo.save(user.id, video.id, 1)).toEqual(saved);
    const first = await repo.save(user.id, video.id, 0);
    expect(first?.translation).toBeNull();

    expect((await repo.list(user.id, video.id)).map((line) => line.text)).toEqual(["Erste Zeile.", "Zweite Zeile."]);
    expect(await repo.list(other.user.id, video.id)).toEqual([]);

    expect(await repo.save(other.user.id, video.id, 0)).toBeNull();
    expect(await repo.save(user.id, video.id, 5)).toBeNull();
    expect(await repo.delete(other.user.id, saved!.id)).toBe(false);
    expect(await repo.delete(user.id, saved!.id)).toBe(true);
    expect((await repo.list(user.id, video.id)).map((line) => line.text)).toEqual(["Erste Zeile."]);
  });

  it("keeps the copy when the line goes and removes it with the video or the user", async () => {
    const { user, video, lines } = await setup();
    await repo.save(user.id, video.id, 0);
    await db.line.delete({ where: { id: lines[0]!.id } });
    expect(await repo.list(user.id, video.id)).toMatchObject([{ line_id: null, text: "Erste Zeile." }]);

    await db.video.delete({ where: { id: video.id } });
    expect(await db.savedLine.count({ where: { userId: user.id } })).toBe(0);

    const again = await setup();
    await repo.save(again.user.id, again.video.id, 0);
    await db.user.delete({ where: { id: again.user.id } });
    expect(await db.savedLine.count({ where: { videoId: again.video.id } })).toBe(0);
  });
});

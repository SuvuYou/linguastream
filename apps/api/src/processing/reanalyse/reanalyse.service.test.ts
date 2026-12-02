import { Logger } from "@nestjs/common";
import type { AnalysedLine, StoredLine } from "../analyse/analyse";
import type { OutdatedLibrary, ProcessingRepository } from "../processing.repository";
import { ReanalyseService, type LineAnalyser } from "./reanalyse.service";

const stored = (lemma: string): StoredLine[] => [
  { index: 0, words: [{ i: 0, text: "muss", start_ms: 0, lemma, pos: "VERB" }] },
];

describe("ReanalyseService", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(Logger.prototype, "log").mockImplementation(() => {});
    vi.spyOn(Logger.prototype, "warn").mockImplementation(() => {});
  });

  function setup(libraries: OutdatedLibrary[]) {
    const repository = {
      outdatedLibraries: vi.fn(async () => libraries),
      lineWords: vi.fn(async () => stored("mussen")),
      saveReanalysis: vi.fn<ProcessingRepository["saveReanalysis"]>(async (_library, _tracks, changes) =>
        [...changes].map(([from, to]) => ({ from, to: [...to][0]! })),
      ),
    };
    const analyse = vi.fn<LineAnalyser>(async (lines) =>
      lines.map((line): AnalysedLine => {
        for (const word of line.words) word.lemma = "müssen";
        return { index: line.index, words: line.words, lemmas: ["müssen"] };
      }),
    );
    const service = new ReanalyseService(repository as unknown as ProcessingRepository, analyse);
    return { repository, analyse, service };
  }

  it("analyses a library's tracks, then saves them with the lemma changes in one call", async () => {
    const { repository, service } = setup([{ userId: "u1", language: "de", trackIds: ["t1", "t2"] }]);
    await service.run(2);
    expect(repository.outdatedLibraries).toHaveBeenCalledWith(2);
    expect(repository.saveReanalysis).toHaveBeenCalledTimes(1);
    const [library, tracks, changes, version] = repository.saveReanalysis.mock.calls[0]!;
    expect(library).toMatchObject({ userId: "u1", language: "de" });
    expect((tracks as { trackId: string }[]).map((t) => t.trackId)).toEqual(["t1", "t2"]);
    expect(changes).toEqual(new Map([["mussen", new Set(["müssen"])]]));
    expect(version).toBe(2);
    expect(Logger.prototype.log).toHaveBeenCalledWith(
      "Re-analysed 2 track(s) to version 2: 1 lemma(s) changed, 1 word status(es) moved",
    );
  });

  it("saves nothing for a library whose analysis fails, and goes on with the next", async () => {
    const { repository, analyse, service } = setup([
      { userId: "u1", language: "de", trackIds: ["t1"] },
      { userId: "u2", language: "de", trackIds: ["t2"] },
    ]);
    analyse.mockRejectedValueOnce(new Error("nlp down"));
    await service.run(2);
    expect(repository.saveReanalysis).toHaveBeenCalledTimes(1);
    expect(repository.saveReanalysis.mock.calls[0]![0]).toMatchObject({ userId: "u2" });
    expect(Logger.prototype.warn).toHaveBeenCalledWith(expect.stringContaining("Re-analysis of 1 track(s) failed"));
  });

  it("passes a dry run on and logs nothing", async () => {
    const { repository, service } = setup([{ userId: "u1", language: "de", trackIds: ["t1"] }]);
    const reports = await service.run(2, { dryRun: true });
    expect(repository.saveReanalysis.mock.calls[0]![4]).toEqual({ dryRun: true });
    expect(reports).toEqual([
      { userId: "u1", language: "de", tracks: 1, changes: new Map([["mussen", new Set(["müssen"])]]), moves: [{ from: "mussen", to: "müssen" }] },
    ]);
    expect(Logger.prototype.log).not.toHaveBeenCalled();
  });

  it("does nothing when every track is current", async () => {
    const { repository, analyse, service } = setup([]);
    await service.run(2);
    expect(analyse).not.toHaveBeenCalled();
    expect(repository.saveReanalysis).not.toHaveBeenCalled();
  });
});

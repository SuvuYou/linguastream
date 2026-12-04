import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { ApiError, BulkWordAction, BulkWordsResult } from "@linguastream/contracts";
import type { StoredWord } from "../processing/analyse/analyse";
import { wordMarks } from "../search/marks";
import { ankiFile, type AnkiNote } from "./anki";
import { BulkRepository, type ExportWordRow } from "./bulk.repository";
import { NotebookService } from "./notebook.service";

@Injectable()
export class BulkService {
  constructor(
    @Inject(BulkRepository) private readonly repository: BulkRepository,
    @Inject(NotebookService) private readonly notebook: Pick<NotebookService, "meanings">,
  ) {}

  async apply(userId: string, ids: string[], action: BulkWordAction): Promise<BulkWordsResult> {
    switch (action.type) {
      case "set_status":
        return { action: action.type, affected: await this.repository.setStatus(userId, ids, action.status) };
      case "add_to_list":
      case "remove_from_list": {
        if (!(await this.repository.ownsList(userId, action.list_id)))
          throw new NotFoundException({ error: "List not found" } satisfies ApiError);
        const affected =
          action.type === "add_to_list"
            ? await this.repository.addToList(userId, ids, action.list_id)
            : await this.repository.removeFromList(userId, ids, action.list_id);
        return { action: action.type, affected };
      }
      case "delete":
        return { action: action.type, affected: await this.repository.delete(userId, ids) };
    }
  }

  async exportAnki(userId: string, ids: string[]): Promise<string> {
    const [rows, native] = await Promise.all([
      this.repository.exportWords(userId, ids),
      this.repository.nativeLanguage(userId),
    ]);
    const byLanguage = new Map<string, ExportWordRow[]>();
    for (const row of rows) byLanguage.set(row.language, [...(byLanguage.get(row.language) ?? []), row]);
    const meanings = new Map<string, string | null>();
    for (const [language, words] of byLanguage) {
      for (const [id, meaning] of await this.notebook.meanings(language, native, words)) meanings.set(id, meaning.gloss);
    }
    const byId = new Map(rows.map((row) => [row.id, row]));
    const notes = ids.flatMap((id): AnkiNote[] => {
      const row = byId.get(id);
      if (!row) return [];
      const connection = row.card?.frontConnection ?? row.connections[0] ?? null;
      const lineWords = ((connection?.line?.words as StoredWord[] | null) ?? []).filter((w) => w.particle_of === undefined);
      return [
        {
          word: row.lemma,
          meaning: meanings.get(row.id) ?? null,
          sentence: connection && {
            text: connection.sentence,
            marks: wordMarks(connection.sentence, lineWords, new Set([row.lemma])),
            translation: connection.translation,
            videoTitle: connection.videoTitle,
            youtubeVideoId: connection.youtubeVideoId,
            startMs: connection.startMs,
          },
        },
      ];
    });
    return ankiFile(notes);
  }
}

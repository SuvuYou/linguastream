import { Controller, Get, Inject, NotFoundException } from "@nestjs/common";
import {
  SensePick,
  getSavedWordsRoute,
  type ApiError,
  type RequestParams,
  type SavedVideoWords,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidParams } from "../http/valid-input.decorators";
import type { StoredWord } from "../processing/analyse/analyse";
import { wordMarks } from "../search/marks";
import { SavedWordsRepository } from "./saved-words.repository";

@Controller("videos")
export class SavedWordsController {
  constructor(@Inject(SavedWordsRepository) private readonly saved: SavedWordsRepository) {}

  @Get(":videoId/saved-words")
  async list(
    @CurrentUser() user: AuthUser,
    @ValidParams(getSavedWordsRoute) params: RequestParams<typeof getSavedWordsRoute>,
  ): Promise<SavedVideoWords> {
    if (!(await this.saved.ownsVideo(user.id, params.videoId)))
      throw new NotFoundException({ error: "Video not found" } satisfies ApiError);
    const rows = await this.saved.connections(user.id, params.videoId);
    const seen = new Set<string>();
    const words = rows.flatMap((row) => {
      if (seen.has(row.word.id)) return [];
      seen.add(row.word.id);
      const lineWords = ((row.line?.words as StoredWord[] | null) ?? []).filter((w) => w.particle_of === undefined);
      const meaning = SensePick.safeParse(row.meaning);
      return [
        {
          word_id: row.word.id,
          lemma: row.word.lemma,
          own_translation: row.word.ownTranslation,
          meaning_gloss: meaning.success ? meaning.data.gloss : null,
          start_ms: row.startMs,
          sentence: row.sentence,
          marks: wordMarks(row.sentence, lineWords, new Set([row.word.lemma])),
        },
      ];
    });
    return { words };
  }
}

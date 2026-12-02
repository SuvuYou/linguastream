import { Inject, Injectable, Logger } from "@nestjs/common";
import { SEARCH_PAGE_SIZE, type SearchClip, type SearchMatch, type SearchPage } from "@linguastream/contracts";
import type { StoredWord } from "../processing/analyse/analyse";
import { headlineMarks, wordMarks } from "./marks";
import { SearchRepository } from "./search.repository";

const KINDS: SearchMatch[] = ["word", "phrase", "words", "translation"];

const capitalised = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

@Injectable()
export class SearchService {
  private readonly logger = new Logger("Search");

  constructor(@Inject(SearchRepository) private readonly repository: SearchRepository) {}

  async search(userId: string, query: string, page: number): Promise<SearchPage> {
    const started = performance.now();
    const lemmas = /\s/.test(query) ? null : await this.lemmasOf(userId, query);
    const rows = await this.repository.search({
      userId,
      query,
      lemmas: lemmas && [...lemmas],
      limit: SEARCH_PAGE_SIZE,
      offset: page * SEARCH_PAGE_SIZE,
    });
    this.logger.debug(`Search took ${Math.round(performance.now() - started)} ms, ${rows[0]?.total ?? 0} hits`);
    return {
      query,
      items: rows.map((row): SearchClip => {
        const match = KINDS[row.kind]!;
        return {
          video_id: row.videoId,
          youtube_video_id: row.youtubeVideoId,
          video_title: row.videoTitle,
          line_index: row.lineIndex,
          start_ms: row.startMs,
          end_ms: row.endMs,
          text: row.text,
          translation: row.translation,
          match,
          marks:
            match === "word"
              ? wordMarks(row.text, (row.words as StoredWord[] | null) ?? [], lemmas ?? new Set())
              : headlineMarks((match === "translation" ? row.translationHeadline : row.headline) ?? ""),
        };
      }),
      page,
      page_size: SEARCH_PAGE_SIZE,
      total: rows[0]?.total ?? 0,
    };
  }

  private async lemmasOf(userId: string, word: string): Promise<Set<string>> {
    const language = await this.repository.learningLanguage(userId);
    const forms = language ? await this.repository.lemmasOfForm(language, word) : [];
    return new Set([word, word.toLowerCase(), capitalised(word), ...forms]);
  }
}

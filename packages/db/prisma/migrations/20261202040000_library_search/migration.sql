-- Library search (change 049, D-011, D-067): German full-text search on lines, simple on translations.
-- German stemming without the stop-word list, so phrases like "keine Ahnung" keep every word.
CREATE TEXT SEARCH DICTIONARY german_stem_all (TEMPLATE = snowball, Language = german);
CREATE TEXT SEARCH CONFIGURATION german_all (COPY = german);
ALTER TEXT SEARCH CONFIGURATION german_all
  ALTER MAPPING FOR asciiword, asciihword, hword_asciipart, word, hword, hword_part WITH german_stem_all;

ALTER TABLE "lines" ADD COLUMN "search_vector" tsvector GENERATED ALWAYS AS (to_tsvector('german_all'::regconfig, "text")) STORED;
ALTER TABLE "line_translations" ADD COLUMN "search_vector" tsvector GENERATED ALWAYS AS (to_tsvector('simple'::regconfig, "text")) STORED;

CREATE INDEX "lines_search_vector_idx" ON "lines" USING GIN ("search_vector");
CREATE INDEX "line_translations_search_vector_idx" ON "line_translations" USING GIN ("search_vector");

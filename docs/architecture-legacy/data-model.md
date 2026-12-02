# Data model (summary)

> **Replaced** by the target model in change 006 (`changes/006-data-model/spec.md`, D-092) on 2026-11-26. Kept as a record of the legacy schema.

See `packages/db/prisma/schema.prisma`.
- `User` (firebase_uid, native_language, is_admin)
- `MediaContent` (type, source_language, youtube_video_id / jellyfin_id / file_path, job_status/progress/logs). `jellyfin_id` and the `whisperx` value of `AcquisitionMethod` are unused since Foundation card [3]; they go with the new data model (card [6]).
- `SubtitleTrack` (language, is_source; unique per media + language) → `SubtitleLine` (index, start_ms, end_ms, text)
- `Deck` (name, is_default) → `Card` (word, lemma, word_translation, context_text, context_translation, media_content_id, start_ms/end_ms, SM-2 fields, word_profile_id)
- `WordProfile` (word, lemma, POS, JSON forms/lexical_family/collocations; unique per word + language)
- `StudySession` → `StudySessionCard`

`Card.media_content_id` is deliberately **not** a foreign key: cards survive when a video is deleted.

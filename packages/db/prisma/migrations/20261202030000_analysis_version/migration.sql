-- Which lemma analysis a track was made with (change 043). Kept apart from processing_version,
-- which is part of the capture dedupe key. Tracks below the current version are re-analysed by the worker.
ALTER TABLE "tracks" ADD COLUMN "analysis_version" INTEGER NOT NULL DEFAULT 1;

"use client";

import type { PersonalMeaning, ReviewConnection, UpdateVocabularyWord } from "@linguastream/contracts";
import { WORD_NOTE_MAX, WORD_TRANSLATION_MAX } from "@linguastream/contracts";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatTime } from "@/lib/watch/lines";
import type { EditableSense } from "@/lib/vocabulary/personal";
import { sameSense } from "@/lib/vocabulary/personal";

export interface FrontChoice {
  places: readonly ReviewConnection[];
  selected: string | null;
}

const RANDOM = "";

function changes(
  personal: PersonalMeaning,
  sense: EditableSense | null,
  values: { allMeanings: boolean; senseText: string; wordText: string; note: string; front: string },
  front: FrontChoice | null,
): UpdateVocabularyWord {
  const body: UpdateVocabularyWord = {};
  const current = sense && personal.sense_translations.find((t) => sameSense(t, sense.ref));
  if (sense && !values.allMeanings && values.senseText.trim() !== (current?.text ?? ""))
    body.sense_translation = { ...sense.ref, gloss: sense.gloss, text: values.senseText.trim() || null };
  if ((!sense || values.allMeanings) && values.wordText.trim() !== (personal.own_translation ?? ""))
    body.own_translation = values.wordText.trim() || null;
  if (values.note.trim() !== (personal.note ?? "")) body.note = values.note.trim() || null;
  if (front && values.front !== (front.selected ?? RANDOM)) body.front_connection_id = values.front || null;
  return body;
}

export default function WordEditForm({
  personal,
  sense,
  dictionaryGloss,
  language,
  front,
  saving,
  onSave,
  onCancel,
}: {
  personal: PersonalMeaning;
  sense: EditableSense | null;
  dictionaryGloss: string | null;
  language: string;
  front?: FrontChoice | null;
  saving: boolean;
  onSave(body: UpdateVocabularyWord): void;
  onCancel(): void;
}) {
  const id = useId();
  const existing = sense && personal.sense_translations.find((t) => sameSense(t, sense.ref));
  const [allMeanings, setAllMeanings] = useState(!sense || (!existing && personal.own_translation !== null));
  const [senseText, setSenseText] = useState(existing?.text ?? "");
  const [wordText, setWordText] = useState(personal.own_translation ?? "");
  const [note, setNote] = useState(personal.note ?? "");
  const [frontId, setFrontId] = useState(front?.selected ?? RANDOM);

  const editingSense = sense !== null && !allMeanings;
  const text = editingSense ? senseText : wordText;
  const setText = editingSense ? setSenseText : setWordText;
  const reference = editingSense ? sense.gloss : (dictionaryGloss ?? sense?.gloss ?? null);

  const submit = () => {
    const body = changes(personal, sense, { allMeanings, senseText, wordText, note, front: frontId }, front ?? null);
    if (Object.keys(body).length === 0) onCancel();
    else onSave(body);
  };

  return (
    <form
      aria-label="Edit word"
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onCancel();
        } else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          submit();
        }
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-tr`} className="text-[13px] text-text-2">
          Your translation
          {editingSense && (
            <span className="text-text-3">
              {" "}
              · meaning {sense.number}: {sense.gloss}
            </span>
          )}
        </label>
        <Input
          id={`${id}-tr`}
          autoFocus
          value={text}
          maxLength={WORD_TRANSLATION_MAX}
          placeholder={reference ?? "Your own translation"}
          onChange={(event) => setText(event.target.value)}
        />
        <span className="flex flex-wrap items-center gap-x-2 text-xs text-text-3">
          {reference && <span>Dictionary: {reference}</span>}
          {text && (
            <button
              type="button"
              onClick={() => setText("")}
              className="text-accent-text underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ring"
            >
              Reset to dictionary
            </button>
          )}
        </span>
        {sense && (
          <label className="flex items-center gap-2 pt-1 text-[13px] text-text-2">
            <input
              type="checkbox"
              checked={allMeanings}
              onChange={(event) => setAllMeanings(event.target.checked)}
              className="size-4 accent-[var(--primary)]"
            />
            Use for all meanings of <span lang={language}>{sense.ref.entry_word}</span>
          </label>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-note`} className="text-[13px] text-text-2">
          Note <span className="text-text-3">(optional)</span>
        </label>
        <textarea
          id={`${id}-note`}
          value={note}
          maxLength={WORD_NOTE_MAX}
          rows={3}
          placeholder="A reminder, example or mnemonic"
          onChange={(event) => setNote(event.target.value)}
          className="w-full rounded-md border border-border bg-inset px-2.5 py-2 text-sm outline-none placeholder:text-text-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
      </div>
      {front && front.places.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-front`} className="text-[13px] text-text-2">
            Clip on the front
          </label>
          <select
            id={`${id}-front`}
            value={frontId}
            onChange={(event) => setFrontId(event.target.value)}
            className="h-[38px] rounded-md border border-border bg-inset px-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
          >
            <option value={RANDOM}>Random from the {front.places.length} saved places</option>
            {front.places.map((place) => (
              <option key={place.id} value={place.id}>
                Always: {place.video_title} · {formatTime(place.start_ms)}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
          <kbd className="ml-1 rounded-xs border border-current/30 px-1 font-mono text-[11px]">Ctrl/⌘ ↵</kbd>
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

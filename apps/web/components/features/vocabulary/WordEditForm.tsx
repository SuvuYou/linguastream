"use client";

import type {
  PersonalMeaning,
  ReviewConnection,
  UpdateVocabularyWord,
} from "@linguastream/contracts";
import { WORD_NOTE_MAX, WORD_TRANSLATION_MAX } from "@linguastream/contracts";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatTime } from "@/lib/watch/lines";
import type { EditableSense } from "@/lib/vocabulary/personal";
import { sameSense } from "@/lib/vocabulary/personal";

export interface FrontChoice {
  places: readonly ReviewConnection[];
  selected: string | null;
}

const RANDOM = "random";

function changes(
  personal: PersonalMeaning,
  sense: EditableSense | null,
  values: {
    allMeanings: boolean;
    senseText: string;
    wordText: string;
    note: string;
    front: string;
  },
  front: FrontChoice | null,
): UpdateVocabularyWord {
  const body: UpdateVocabularyWord = {};
  const current =
    sense && personal.sense_translations.find((t) => sameSense(t, sense.ref));
  if (
    sense &&
    !values.allMeanings &&
    values.senseText.trim() !== (current?.text ?? "")
  )
    body.sense_translation = {
      ...sense.ref,
      gloss: sense.gloss,
      text: values.senseText.trim() || null,
    };

  if (
    (!sense || values.allMeanings) &&
    values.wordText.trim() !== (personal.own_translation ?? "")
  )
    body.own_translation = values.wordText.trim() || null;

  if (values.note.trim() !== (personal.note ?? ""))
    body.note = values.note.trim() || null;

  if (front && values.front !== (front.selected ?? RANDOM))
    body.front_connection_id = values.front === RANDOM ? null : values.front;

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
  const existing =
    sense && personal.sense_translations.find((t) => sameSense(t, sense.ref));
  const [allMeanings, setAllMeanings] = useState(
    !sense || (!existing && personal.own_translation !== null),
  );
  const [senseText, setSenseText] = useState(existing?.text ?? "");
  const [wordText, setWordText] = useState(personal.own_translation ?? "");
  const [note, setNote] = useState(personal.note ?? "");
  const [frontId, setFrontId] = useState(front?.selected ?? RANDOM);

  const editingSense = sense !== null && !allMeanings;
  const text = editingSense ? senseText : wordText;
  const setText = editingSense ? setSenseText : setWordText;
  const reference = editingSense
    ? sense.gloss
    : (dictionaryGloss ?? sense?.gloss ?? null);

  const submit = () => {
    const body = changes(
      personal,
      sense,
      { allMeanings, senseText, wordText, note, front: frontId },
      front ?? null,
    );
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
        <Label htmlFor={`${id}-tr`} className="block leading-normal">
          Your translation
          {editingSense && (
            <span className="text-text-3">
              {" "}
              · meaning {sense.number}: {sense.gloss}
            </span>
          )}
        </Label>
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
            <Button
              variant="link"
              onClick={() => setText("")}
              className="h-auto p-0 text-xs text-accent-text"
            >
              Reset to dictionary
            </Button>
          )}
        </span>
        {sense && (
          <Label className="pt-1 leading-normal">
            <Checkbox
              checked={allMeanings}
              onCheckedChange={(checked) => setAllMeanings(checked === true)}
            />
            <span>
              Use for all meanings of{" "}
              <span lang={language}>{sense.ref.entry_word}</span>
            </span>
          </Label>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-note`} className="block leading-normal">
          Note <span className="text-text-3">(optional)</span>
        </Label>
        <Textarea
          id={`${id}-note`}
          value={note}
          maxLength={WORD_NOTE_MAX}
          rows={3}
          placeholder="A reminder, example or mnemonic"
          onChange={(event) => setNote(event.target.value)}
          className="field-sizing-fixed text-sm"
        />
      </div>
      {front && front.places.length > 1 && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-front`} className="block leading-normal">
            Clip on the front
          </Label>
          <Select value={frontId} onValueChange={setFrontId}>
            <SelectTrigger id={`${id}-front`} className="w-full text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={RANDOM}>
                Random from the {front.places.length} saved places
              </SelectItem>
              {front.places.map((place) => (
                <SelectItem key={place.id} value={place.id}>
                  Always: {place.video_title} · {formatTime(place.start_ms)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save"}
          <Kbd className="ml-1 border-current/30 text-current">Ctrl/⌘ ↵</Kbd>
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

"use client";

import type { CurrentUser } from "@linguastream/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useUpdateUser, useUser } from "@/hooks/useUser";
import OnboardingSteps from "./OnboardingSteps";

type Native = "en" | "uk";

const NATIVE_LANGUAGES: { value: Native; label: string }[] = [
  { value: "en", label: "English" },
  { value: "uk", label: "Українська" },
];

const nativeOf = (user: CurrentUser): Native => (user.native_language === "uk" ? "uk" : "en");

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border px-4 py-3.5 last:border-b-0">
      <span className="text-sm text-text-2">{label}</span>
      {children}
    </div>
  );
}

function Form({ user, next }: { user: CurrentUser; next: string | null }) {
  const router = useRouter();
  const save = useUpdateUser();
  const [native, setNative] = useState<Native>(nativeOf(user));

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    save.mutate(
      { learning_language: "de", native_language: native },
      { onSuccess: () => router.push(next ?? "/onboarding/level") },
    );
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="rounded-xl bg-raised">
        <Row label="I'm learning">
          <span className="text-sm font-semibold">German</span>
        </Row>
        <Row label="Translations and meanings in">
          <ToggleGroup
            type="single"
            variant="segmented"
            aria-label="Translations and meanings in"
            value={native}
            onValueChange={(value) => value && setNative(value as Native)}
          >
            {NATIVE_LANGUAGES.map(({ value, label }) => (
              <ToggleGroupItem key={value} value={value} lang={value}>
                {label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Row>
        <Row label="App language">
          <span className="text-sm text-text-2">English</span>
        </Row>
      </div>
      <div className="flex flex-col gap-2">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "Saving…" : next ? "Save" : "Continue"}
        </Button>
        {save.isError && (
          <p role="alert" className="text-[13px] text-destructive">
            Couldn&apos;t save your languages. Check your connection and try again.
          </p>
        )}
      </div>
    </form>
  );
}

export default function LanguagesStep({ next }: { next: string | null }) {
  const user = useUser();

  return (
    <main className="mx-auto flex w-full max-w-[520px] flex-col gap-6 px-4 py-10">
      {!next && <OnboardingSteps current={1} />}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[26px] leading-tight font-bold tracking-[-0.01em] text-balance">
          Which languages?
        </h1>
        <p className="text-sm text-text-2">
          You can change this later on your Account page.
        </p>
      </div>
      {user.data ? (
        <Form user={user.data} next={next} />
      ) : user.isError ? (
        <p role="alert" className="text-sm text-text-2">
          Couldn&apos;t load your account. Reload the page to try again.
        </p>
      ) : (
        <Skeleton className="h-[170px] rounded-xl" />
      )}
    </main>
  );
}

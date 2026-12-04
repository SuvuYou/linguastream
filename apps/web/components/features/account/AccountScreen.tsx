"use client";

import type { CurrentUser } from "@linguastream/contracts";
import Link from "next/link";
import WordColoursSettings from "@/components/features/settings/WordColoursSettings";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUser } from "@/hooks/useUser";
import { formatCount } from "@/lib/onboarding/placement";
import DataSection from "./DataSection";
import ProfileCard from "./ProfileCard";
import ThemeRow from "./ThemeRow";
import UsageSection from "./UsageSection";

const LANGUAGE_NAMES: Record<string, string> = { de: "German", en: "English", uk: "Ukrainian" };

const nameOf = (code: string) => LANGUAGE_NAMES[code] ?? code;

function Row({ title, detail, href }: { title: string; detail: React.ReactNode; href: string }) {
  return (
    <div className="flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-sm font-semibold">{title}</b>
        <span className="text-[13px] text-text-2">{detail}</span>
      </div>
      <Button asChild size="sm" variant="secondary">
        <Link href={href} aria-label={`Change ${title.toLowerCase()}`}>
          Change
        </Link>
      </Button>
    </div>
  );
}

const BACK = `next=${encodeURIComponent("/account")}`;

export default function AccountScreen() {
  const { data: user, isError } = useUser();

  return (
    <section className="mx-auto flex w-full max-w-[720px] flex-col gap-5 p-6 max-[560px]:p-4">
      <h1 className="text-[26px] leading-tight font-bold tracking-[-0.01em]">Account</h1>
      <Tabs defaultValue="account" className="flex flex-col gap-5">
        <TabsList aria-label="Account sections">
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="account" className="flex flex-col gap-6">
          <Profile user={user} isError={isError} />
          <UsageSection />
          {user && <DataSection email={user.email} />}
        </TabsContent>
        <TabsContent value="settings">
          <WordColoursSettings />
        </TabsContent>
      </Tabs>
    </section>
  );
}

function Profile({ user, isError }: { user: CurrentUser | undefined; isError: boolean }) {
  return (
    <>
      {user ? (
        <div className="rounded-xl bg-raised">
          <ProfileCard user={user} />
          <Row
            title="Languages"
            detail={`Learning ${nameOf(user.learning_language)}, translations in ${nameOf(user.native_language)}`}
            href={`/onboarding?${BACK}`}
          />
          <Row
            title="Level"
            detail={
              user.placement_rank === null ? (
                "Not set yet"
              ) : user.placement_rank === 0 ? (
                "Just starting"
              ) : (
                <>
                  About <span className="font-mono">{formatCount(user.placement_rank)}</span> words
                </>
              )
            }
            href={`/onboarding/level?${BACK}`}
          />
          <ThemeRow />
        </div>
      ) : isError ? (
        <p role="alert" className="text-sm text-text-2">
          Couldn&apos;t load your account. Reload the page to try again.
        </p>
      ) : (
        <Skeleton className="h-[136px] rounded-xl" />
      )}
    </>
  );
}

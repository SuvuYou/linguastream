"use client";

import Link from "next/link";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

function deletionMail(address: string, email: string) {
  const subject = encodeURIComponent("Please delete my LinguaStream account");
  const body = encodeURIComponent(`Please delete my LinguaStream account (${email}) and all its data.`);
  return `mailto:${address}?subject=${subject}&body=${body}`;
}

function Row({ title, detail, children }: { title: string; detail: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="text-sm font-semibold">{title}</b>
        <span className="text-[13px] text-text-2">{detail}</span>
      </div>
      {children}
    </div>
  );
}

export default function DataSection({ email }: { email: string }) {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <section aria-labelledby="data-heading" className="flex flex-col gap-2">
      <h2 id="data-heading" className="text-[11px] font-semibold tracking-[0.06em] text-text-3">
        YOUR DATA
      </h2>
      <div className="rounded-xl bg-raised">
        <Row title="Privacy note" detail="What is stored, where, and who sees it.">
          <Button asChild size="sm" variant="secondary">
            <Link href="/privacy">Read</Link>
          </Button>
        </Row>
        <Row title="Delete my account" detail="Removes your words, cards, lists, videos and sign-in. This can't be undone.">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="destructive">
                Delete account…
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  Everything goes: your words and cards, lists and reviews, the videos you added with their subtitles, your
                  settings and your sign-in. Deletion is done by hand for now, within 30 days of your request, and you get an
                  answer when it&apos;s done.
                </AlertDialogDescription>
              </AlertDialogHeader>
              {!contact && (
                <p className="text-sm text-text-2">Ask the person who invited you to LinguaStream to delete your account.</p>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                {contact && (
                  <Button asChild variant="destructive">
                    <a href={deletionMail(contact, email)}>Email a deletion request</a>
                  </Button>
                )}
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </Row>
      </div>
    </section>
  );
}

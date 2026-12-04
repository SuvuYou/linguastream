"use client";

import type { CurrentUser } from "@linguastream/contracts";
import { LogOut } from "lucide-react";
import { initials } from "@/components/layout/AccountMenu";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useSignOut } from "@/hooks/useSignOut";

export default function ProfileCard({ user }: { user: CurrentUser }) {
  const { signOut, signingOut } = useSignOut();
  const name = user.display_name?.trim() || user.email.split("@")[0];
  return (
    <div className="flex items-center gap-3.5 border-b border-border px-4 py-3.5">
      <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-raised-2 text-sm font-semibold text-text-2">
        {initials(user.display_name, user.email)}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b className="truncate text-sm font-semibold">{name}</b>
        <span className="truncate text-[13px] text-text-2">{user.email}</span>
      </div>
      <Button size="sm" variant="secondary" disabled={signingOut} onClick={signOut}>
        {signingOut ? <Spinner className="size-4" /> : <LogOut aria-hidden="true" />}
        Sign out
      </Button>
    </div>
  );
}

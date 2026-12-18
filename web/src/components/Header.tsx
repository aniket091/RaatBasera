"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function Header() {
  const { user, signOut } = useAuth();
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
      <Link href="/" className="flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-xl bg-ember/15 text-lg">🏠</span>
        <span className="text-lg font-bold tracking-tight">Raat Basera</span>
      </Link>
      <nav className="flex items-center gap-1 text-sm text-mute">
        <Link href="/volunteer" className="rounded-lg px-3 py-2 hover:bg-panel-2 hover:text-ink">Volunteer</Link>
        <Link href="/shelter" className="rounded-lg px-3 py-2 hover:bg-panel-2 hover:text-ink">Shelter</Link>
        {user ? (
          <button onClick={signOut} title={`Signed in as ${user.email}`} className="ml-1 flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-panel-2 hover:text-ink">
            <span className="grid size-7 place-items-center rounded-full bg-cold/20 text-xs font-bold text-cold">{user.name[0]?.toUpperCase()}</span>
            <span className="hidden sm:inline">Sign out</span>
          </button>
        ) : (
          user === null && <Link href="/login" className="ml-1 rounded-lg border border-line px-3 py-2 text-ink hover:border-mute">Sign in</Link>
        )}
      </nav>
    </header>
  );
}

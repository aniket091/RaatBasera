"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";

export default function Header() {
  const { user, signOut } = useAuth();
  const { t, lang, setLang } = useT();
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
      <Link href="/" className="flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-xl bg-ember/15 text-lg">🏠</span>
        <span className="text-lg font-bold tracking-tight">Raat Basera</span>
      </Link>
      <nav className="flex items-center gap-1 text-sm text-mute">
        <button
          onClick={() => setLang(lang === "hi" ? "en" : "hi")}
          aria-label={lang === "hi" ? "Switch to English" : "हिंदी में देखें"}
          className="rounded-lg px-2.5 py-2 font-medium hover:bg-panel-2 hover:text-ink"
        >
          {lang === "hi" ? "EN" : "हिं"}
        </button>
        <Link href="/volunteer" className="rounded-lg px-3 py-2 hover:bg-panel-2 hover:text-ink">{t("nav.volunteer")}</Link>
        <Link href="/shelter" className="rounded-lg px-3 py-2 hover:bg-panel-2 hover:text-ink">{t("nav.shelter")}</Link>
        {user ? (
          <button onClick={signOut} title={`Signed in as ${user.email}`} className="ml-1 flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-panel-2 hover:text-ink">
            <span className="grid size-7 place-items-center rounded-full bg-cold/20 text-xs font-bold text-cold">{user.name[0]?.toUpperCase()}</span>
            <span className="hidden sm:inline">{t("nav.signout")}</span>
          </button>
        ) : (
          user === null && <Link href="/login" className="ml-1 rounded-lg border border-line px-3 py-2 text-ink hover:border-mute">{t("nav.signin")}</Link>
        )}
      </nav>
    </header>
  );
}

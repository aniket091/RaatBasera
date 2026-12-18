import Link from "next/link";

export default function Header() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-5">
      <Link href="/" className="flex items-center gap-2.5">
        <span className="grid size-9 place-items-center rounded-xl bg-ember/15 text-lg">🏠</span>
        <span className="text-lg font-bold tracking-tight">Raat Basera</span>
      </Link>
      <nav className="flex items-center gap-1 text-sm text-mute">
        <Link href="/volunteer" className="rounded-lg px-3 py-2 hover:bg-panel-2 hover:text-ink">Volunteer</Link>
        <Link href="/shelter" className="rounded-lg px-3 py-2 hover:bg-panel-2 hover:text-ink">Shelter</Link>
      </nav>
    </header>
  );
}

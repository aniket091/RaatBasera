"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { useT } from "@/lib/i18n";

export default function RequireAuth({ children, title, body }: { children: ReactNode; title: string; body: string }) {
  const { user } = useAuth();
  const { t } = useT();
  const path = usePathname();

  if (user === undefined) return <div className="card mx-auto mt-10 h-48 max-w-xl animate-pulse" />;
  if (user) return <>{children}</>;

  return (
    <div className="mx-auto max-w-md space-y-4 pt-16 text-center">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="text-mute">{body}</p>
      <Link href={`/login?next=${encodeURIComponent(path)}`} className="btn-ember">{t("ra.signin")}</Link>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type Stats } from "@/lib/api";
import { tonightLow } from "@/lib/weather";
import YourReports from "@/components/YourReports";
import InstallCard from "@/components/InstallCard";
import { useT, type Key } from "@/lib/i18n";

const steps = [1, 2, 3] as const;

function Stat({ label, value, tone }: { label: string; value?: number; tone: string }) {
  return (
    <div className="py-4 sm:border-l sm:border-line sm:px-5 sm:first:border-l-0 sm:first:pl-0">
      <div className={`text-3xl font-semibold tabular-nums ${tone}`}>{value ?? "–"}</div>
      <div className="mt-1 text-sm text-mute">{label}</div>
    </div>
  );
}

export default function Home() {
  const { t } = useT();
  const stats = useQuery({ queryKey: ["stats"], queryFn: () => api<Stats>("/stats"), refetchInterval: 30_000 });
  const weather = useQuery({ queryKey: ["weather"], queryFn: () => tonightLow(), staleTime: 30 * 60_000 });

  return (
    <div className="space-y-10 pt-6 sm:pt-12">
      <section className="space-y-6">
        {weather.data && (
          <p className="border-l-2 border-cold pl-3 text-sm text-cold">
            {t("home.weather.pre", { now: weather.data.now })} <b>{weather.data.low}°C</b> {t("home.weather.post")}
          </p>
        )}
        <h1 className="max-w-2xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">
          {t("home.title.pre")}
          <span className="text-ember">{t("home.title.hl")}</span>
          {t("home.title.post")}
        </h1>
        <p className="max-w-xl text-lg text-mute">
          {t("home.sub")}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/report" className="btn-ember px-6 py-4 text-lg">
            {t("home.cta")}
          </Link>
          <Link href="/volunteer" className="btn-ghost px-6 py-4 text-lg">
            {t("home.help")}
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-x-5 border-y border-line sm:grid-cols-4 sm:gap-x-0">
        <Stat label={t("stat.open")} value={stats.data?.open} tone="text-ember" />
        <Stat label={t("stat.claimed")} value={stats.data?.claimed} tone="text-cold" />
        <Stat label={t("stat.rescued")} value={stats.data?.rescued} tone="text-warm" />
        <Stat label={t("stat.beds", { n: stats.data?.shelters ?? "–" })} value={stats.data?.bedsFree} tone="text-ink" />
      </section>

      <YourReports />

      <InstallCard />

      <ol className="grid gap-8 sm:grid-cols-3">
        {steps.map((n) => (
          <li key={n} className="border-t-2 border-line pt-4">
            <span className="text-sm font-medium text-ember tabular-nums">0{n}</span>
            <h3 className="mt-2 text-lg font-semibold">{t(`step${n}.title` as Key)}</h3>
            <p className="mt-1 text-sm leading-relaxed text-mute">{t(`step${n}.body` as Key)}</p>
          </li>
        ))}
      </ol>

      <p className="text-sm text-mute">
        {t("call.pre")} <a href="tel:112" className="font-semibold text-ember">112</a> {t("call.post")}
      </p>
    </div>
  );
}

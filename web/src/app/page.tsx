"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type Stats } from "@/lib/api";
import { tonightLow } from "@/lib/weather";
import YourReports from "@/components/YourReports";
import { useT, type Key } from "@/lib/i18n";

const steps = [
  { icon: "📍", n: 1 },
  { icon: "🙋", n: 2 },
  { icon: "🛏️", n: 3 },
];

function Stat({ label, value, tone }: { label: string; value?: number; tone: string }) {
  return (
    <div className="card p-4">
      <div className={`text-3xl font-bold tabular-nums ${tone}`}>{value ?? "–"}</div>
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
          <div className="inline-flex items-center gap-2 rounded-full border border-cold/30 bg-cold/10 px-3 py-1.5 text-sm text-cold">
            <span>❄️</span>
            <span>
              {t("home.weather.pre", { now: weather.data.now })} <b>{weather.data.low}°C</b> {t("home.weather.post")}
            </span>
          </div>
        )}
        <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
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

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={t("stat.open")} value={stats.data?.open} tone="text-ember" />
        <Stat label={t("stat.claimed")} value={stats.data?.claimed} tone="text-cold" />
        <Stat label={t("stat.rescued")} value={stats.data?.rescued} tone="text-warm" />
        <Stat label={t("stat.beds", { n: stats.data?.shelters ?? "–" })} value={stats.data?.bedsFree} tone="text-ink" />
      </section>

      <YourReports />

      <section className="grid gap-3 sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n} className="card p-5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{s.icon}</span>
              <span className="text-xs font-semibold uppercase tracking-wider text-mute">{t("step", { n: s.n })}</span>
            </div>
            <h3 className="mt-3 font-semibold">{t(`step${s.n}.title` as Key)}</h3>
            <p className="mt-1 text-sm text-mute">{t(`step${s.n}.body` as Key)}</p>
          </div>
        ))}
      </section>

      <p className="text-center text-sm text-mute">
        {t("call.pre")} <a href="tel:112" className="font-semibold text-ember">112</a> {t("call.post")}
      </p>
    </div>
  );
}

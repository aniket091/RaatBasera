"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type Stats } from "@/lib/api";
import { tonightLow } from "@/lib/weather";
import YourReports from "@/components/YourReports";

const steps = [
  { icon: "📍", title: "Report", body: "Snap a photo and drop a pin. No sign up, takes ten seconds." },
  { icon: "🙋", title: "A volunteer claims it", body: "Nearby volunteers see it on a live map. Only one can take it, so no one is left waiting twice." },
  { icon: "🛏️", title: "Bed booked", body: "They bring the person to the nearest shelter with a free bed, and you see it happen." },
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
  const stats = useQuery({ queryKey: ["stats"], queryFn: () => api<Stats>("/stats"), refetchInterval: 30_000 });
  const weather = useQuery({ queryKey: ["weather"], queryFn: () => tonightLow(), staleTime: 30 * 60_000 });

  return (
    <div className="space-y-10 pt-6 sm:pt-12">
      <section className="space-y-6">
        {weather.data && (
          <div className="inline-flex items-center gap-2 rounded-full border border-cold/30 bg-cold/10 px-3 py-1.5 text-sm text-cold">
            <span>❄️</span>
            <span>
              {weather.data.now}°C in Delhi now, dropping to <b>{weather.data.low}°C</b> tonight
            </span>
          </div>
        )}
        <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-6xl">
          Someone sleeping out in the <span className="text-ember">cold</span>?
        </h1>
        <p className="max-w-xl text-lg text-mute">
          Report it in ten seconds. A volunteer nearby picks it up and gets them to the closest night shelter with a free bed.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/report" className="btn-ember px-6 py-4 text-lg">
            Report someone now
          </Link>
          <Link href="/volunteer" className="btn-ghost px-6 py-4 text-lg">
            I want to help
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="waiting for help" value={stats.data?.open} tone="text-ember" />
        <Stat label="volunteers on the way" value={stats.data?.claimed} tone="text-cold" />
        <Stat label="people sheltered today" value={stats.data?.rescued} tone="text-warm" />
        <Stat label={`free beds in ${stats.data?.shelters ?? "–"} shelters`} value={stats.data?.bedsFree} tone="text-ink" />
      </section>

      <YourReports />

      <section className="grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <div key={s.title} className="card p-5">
            <div className="flex items-center gap-3">
              <span className="text-2xl">{s.icon}</span>
              <span className="text-xs font-semibold uppercase tracking-wider text-mute">Step {i + 1}</span>
            </div>
            <h3 className="mt-3 font-semibold">{s.title}</h3>
            <p className="mt-1 text-sm text-mute">{s.body}</p>
          </div>
        ))}
      </section>

      <p className="text-center text-sm text-mute">
        If someone looks unwell or unresponsive, call <a href="tel:112" className="font-semibold text-ember">112</a> first.
      </p>
    </div>
  );
}

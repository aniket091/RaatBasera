"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { api, type TrackedReport } from "@/lib/api";
import { myReports, type Mine } from "@/lib/mine";
import { ago } from "@/lib/format";
import { useT } from "@/lib/i18n";

const LABEL = {
  open: { text: "tl.waiting", tone: "text-ember" },
  claimed: { text: "y.claimed", tone: "text-cold" },
  rescued: { text: "y.rescued", tone: "text-warm" },
  closed: { text: "tl.closed", tone: "text-mute" },
} as const;

export default function YourReports() {
  const { t, lang } = useT();
  const [mine, setMine] = useState<Mine[]>([]);
  useEffect(() => setMine(myReports().slice(0, 5)), []);

  const results = useQueries({
    queries: mine.map((m) => ({
      queryKey: ["report", m.id],
      queryFn: () => api<TrackedReport>(`/reports/${m.id}`),
      refetchInterval: 30_000,
    })),
  });

  if (!mine.length) return null;

  return (
    <section className="space-y-3">
      <h2 className="font-semibold">{t("yours")}</h2>
      <div className="card divide-y divide-line">
        {mine.map((m, i) => {
          const r = results[i]?.data;
          const label = r ? LABEL[r.status] : undefined;
          return (
            <Link key={m.id} href={`/track?id=${m.id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-panel-2/60">
              <div>
                <div className={`font-medium ${label?.tone ?? "text-mute"}`}>{t(label?.text ?? "y.checking")}</div>
                <div className="text-sm text-mute">
                  {t("y.reported", { ago: ago(m.at, lang) })}
                  {r?.shelter ? ` · ${r.shelter.name}` : ""}
                </div>
              </div>
              <span className="text-mute">→</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

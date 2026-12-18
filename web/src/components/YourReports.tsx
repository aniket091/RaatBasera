"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { api, type TrackedReport } from "@/lib/api";
import { myReports, type Mine } from "@/lib/mine";
import { ago } from "@/lib/format";
import { useT } from "@/lib/i18n";

const LABEL = {
  open: { text: "Waiting for a volunteer", tone: "text-ember" },
  claimed: { text: "Volunteer on the way", tone: "text-cold" },
  rescued: { text: "Safe in a shelter", tone: "text-warm" },
  closed: { text: "Closed", tone: "text-mute" },
};

export default function YourReports() {
  const { t } = useT();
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
                <div className={`font-medium ${label?.tone ?? "text-mute"}`}>{label?.text ?? "Checking…"}</div>
                <div className="text-sm text-mute">
                  Reported {ago(m.at)}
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

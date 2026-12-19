"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type TrackedReport } from "@/lib/api";
import Timeline from "@/components/Timeline";
import { useT } from "@/lib/i18n";

const DONE = ["rescued", "closed"];

function Track() {
  const id = useSearchParams().get("id");
  const { t } = useT();
  const report = useQuery({
    queryKey: ["report", id],
    queryFn: () => api<TrackedReport>(`/reports/${id}`),
    enabled: Boolean(id),
    refetchInterval: (q) => (q.state.data && DONE.includes(q.state.data.status) ? false : 20_000),
  });

  const share = () => {
    const url = window.location.href;
    if (navigator.share) navigator.share({ title: "Raat Basera report", url });
    else navigator.clipboard.writeText(url);
  };

  if (!id) return <p className="pt-10 text-center text-mute">{t("t.noId")}</p>;
  if (report.isPending) return <div className="card mx-auto mt-10 h-64 max-w-xl animate-pulse" />;
  if (report.error) return <p className="pt-10 text-center text-mute">{report.error.message}</p>;

  const r = report.data;
  return (
    <div className="mx-auto max-w-xl space-y-6 pt-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("t.title")}</h1>
          <p className="mt-1 text-sm text-mute">
            {DONE.includes(r.status) ? t("t.done") : t("t.live")}
          </p>
        </div>
        <button onClick={share} className="btn-ghost shrink-0 px-3 py-2 text-sm">{t("t.share")}</button>
      </div>
      <div className="card p-6">
        <Timeline report={r} />
      </div>
      <Link href="/report" className="btn-ghost w-full">{t("t.again")}</Link>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense>
      <Track />
    </Suspense>
  );
}

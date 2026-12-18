"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api, type TrackedReport } from "@/lib/api";
import Timeline from "@/components/Timeline";

const DONE = ["rescued", "closed"];

function Track() {
  const id = useSearchParams().get("id");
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

  if (!id) return <p className="pt-10 text-center text-mute">No report id in the link.</p>;
  if (report.isPending) return <div className="card mx-auto mt-10 h-64 max-w-xl animate-pulse" />;
  if (report.error) return <p className="pt-10 text-center text-mute">{report.error.message}</p>;

  const r = report.data;
  return (
    <div className="mx-auto max-w-xl space-y-6 pt-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your report</h1>
          <p className="mt-1 text-sm text-mute">
            {DONE.includes(r.status) ? "This one is wrapped up. Thank you for caring." : "Updates every 20 seconds while help is on the way."}
          </p>
        </div>
        <button onClick={share} className="btn-ghost shrink-0 px-3 py-2 text-sm">Share</button>
      </div>
      <div className="card p-6">
        <Timeline report={r} />
      </div>
      <Link href="/report" className="btn-ghost w-full">Report someone else</Link>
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

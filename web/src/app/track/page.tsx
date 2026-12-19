"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { pushSubscription, pushSupported } from "@/lib/push";
import { api, type TrackedReport } from "@/lib/api";
import Timeline from "@/components/Timeline";
import { useT } from "@/lib/i18n";

const DONE = ["rescued", "closed"];

function Track() {
  const id = useSearchParams().get("id");
  const { t, lang } = useT();
  const [watching, setWatching] = useState(false);
  const [canPush, setCanPush] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setCanPush(pushSupported());
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setWatching(Boolean(id && localStorage.getItem(`rb:watch:${id}`)));
  }, [id]);

  const watch = useMutation({
    mutationFn: async () => api(`/reports/${id}/watch`, { method: "POST", body: JSON.stringify({ ...(await pushSubscription()), lang }) }),
    onSuccess: () => {
      localStorage.setItem(`rb:watch:${id}`, "1");
      setWatching(true);
    },
  });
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
      {!DONE.includes(r.status) && (watching ? (
        <p className="border-l-2 border-warm pl-3 text-sm text-warm">{t("t.notifyOn")}</p>
      ) : canPush ? (
        <div className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">{t("t.notifyTitle")}</h2>
            <p className="text-sm text-mute">{watch.error ? (watch.error.message === "denied" ? t("push.denied") : watch.error.message) : t("t.notifyHint")}</p>
          </div>
          <button onClick={() => watch.mutate()} disabled={watch.isPending} className="btn-ember py-2 text-sm">{t("t.notify")}</button>
        </div>
      ) : ios ? (
        <p className="text-sm text-mute">{t("push.ios")}</p>
      ) : null)}
      <Link href="/report" className="btn-ghost w-full">{t("t.again")}</Link>
    </div>
  );
}

export default function TrackPage() {
  const { t } = useT();
  return (
    <>
      <title>{`${t("title.track")} · Raat Basera`}</title>
      <Suspense>
        <Track />
      </Suspense>
    </>
  );
}

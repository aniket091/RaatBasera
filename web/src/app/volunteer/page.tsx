"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type FieldReport, type Shelter } from "@/lib/api";
import { authed, useAuth } from "@/lib/auth";
import { distance } from "@/lib/geo";
import { km, ago } from "@/lib/format";
import { useLocation } from "@/lib/location";
import RequireAuth from "@/components/RequireAuth";
import ReportCard from "@/components/ReportCard";
import Sheet from "@/components/Sheet";
import Toast, { type ToastMsg } from "@/components/Toast";
import { useT } from "@/lib/i18n";
import { pushSubscription, pushSupported } from "@/lib/push";

const ReportMap = dynamic(() => import("@/components/ReportMap"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-panel-2" />,
});

const REASONS = ["not_found", "refused", "helped_onsite", "duplicate"] as const;
const DONE = { claim: "v.claimed", release: "v.released", rescue: "v.rescued", close: "v.closedToast" } as const;

function Dashboard() {
  const { user } = useAuth();
  const { t, lang } = useT();
  const qc = useQueryClient();
  const { fix } = useLocation();
  const [selected, setSelected] = useState<string>();
  const [tab, setTab] = useState<"open" | "mine">("open");
  const [rescuing, setRescuing] = useState<FieldReport>();
  const [closing, setClosing] = useState<FieldReport>();
  const [toast, setToast] = useState<ToastMsg>();
  const clearToast = useCallback(() => setToast(undefined), []);

  const reports = useQuery({ queryKey: ["field"], queryFn: () => authed<FieldReport[]>("/reports"), refetchInterval: 15_000 });
  const shelters = useQuery({
    queryKey: ["shelters", fix?.lat.toFixed(2), fix?.lng.toFixed(2)],
    queryFn: () => api<Shelter[]>(fix ? `/shelters?lat=${fix.lat}&lng=${fix.lng}` : "/shelters"),
    refetchInterval: 60_000,
  });

  const list = useMemo(() => {
    const all = (reports.data ?? []).map((r) => ({ ...r, distance: fix ? distance(fix, r) : undefined }));
    const shown = tab === "mine" ? all.filter((r) => user && r.claimedBy === user.sub) : all;
    return shown.sort((a, b) => (fix ? (a.distance ?? 0) - (b.distance ?? 0) : b.createdAt.localeCompare(a.createdAt)));
  }, [reports.data, fix, tab, user?.sub]);

  const mineCount = reports.data?.filter((r) => user && r.claimedBy === user.sub).length ?? 0;
  const openCount = reports.data?.filter((r) => r.status === "open").length ?? 0;

  const act = useMutation({
    mutationFn: ({ id, action, body }: { id: string; action: string; body?: object }) =>
      authed(`/reports/${id}/${action}`, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
    onSuccess: (_, { action }) => {
      setToast({ text: t(DONE[action as keyof typeof DONE] ?? "v.done") });
      setRescuing(undefined);
      setClosing(undefined);
    },
    onError: (e) => setToast({ text: e.message, tone: "error" }),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["field"] });
      qc.invalidateQueries({ queryKey: ["shelters"] });
    },
  });

  const push = useMutation({
    mutationFn: async () => authed("/push/volunteer", { method: "POST", body: JSON.stringify({ ...(await pushSubscription()), lang }) }),
    onSuccess: () => setToast({ text: t("v.pushOn") }),
    onError: (e) => setToast({ text: e.message === "denied" ? t("push.denied") : e.message, tone: "error" }),
  });

  const subscribe = useMutation({
    mutationFn: () => authed<{ email: string }>("/alerts/subscribe", { method: "POST" }),
    onSuccess: (r) => setToast({ text: t("v.alertsSent", { email: r.email }) }),
    onError: (e) => setToast({ text: e.message, tone: "error" }),
  });

  const rescueOptions = useMemo(() => {
    if (!rescuing) return [];
    return (shelters.data ?? [])
      .map((s) => ({ ...s, distance: distance(rescuing, s) }))
      .sort((a, b) => Number(b.bedsFree >= rescuing.people) - Number(a.bedsFree >= rescuing.people) || a.distance - b.distance)
      .slice(0, 8);
  }, [rescuing, shelters.data]);

  return (
    <div className="space-y-4 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t("v.title")}</h1>
          <p className="text-mute">
            {t("v.sub", { n: openCount })}
            {fix ? "" : t("v.noLoc")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {pushSupported() && (
            <button onClick={() => push.mutate()} disabled={push.isPending} className="btn-ghost py-2 text-sm">
              {t("v.push")}
            </button>
          )}
          <button onClick={() => subscribe.mutate()} disabled={subscribe.isPending} className="btn-ghost py-2 text-sm">
            {t("v.alerts")}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <div className="card h-[45dvh] overflow-hidden lg:h-[70dvh]">
          <ReportMap
            reports={reports.data ?? []}
            shelters={shelters.data ?? []}
            me={fix}
            selected={selected}
            mine={user?.sub}
            onSelect={setSelected}
          />
        </div>

        <div className="space-y-3 lg:h-[70dvh] lg:overflow-y-auto lg:pr-1">
          <div className="flex gap-1 rounded-lg bg-panel-2 p-1 text-sm">
            {(["open", "mine"] as const).map((k) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`flex-1 rounded-lg py-2 font-medium ${tab === k ? "bg-panel text-ink" : "text-mute"}`}
              >
                {k === "open" ? t("v.all") : t("v.mine", { n: mineCount })}
              </button>
            ))}
          </div>

          {reports.isPending && [0, 1, 2].map((i) => <div key={i} className="card h-28 animate-pulse" />)}
          {reports.error && <p className="card p-4 text-sm text-red-300">{reports.error.message}</p>}
          {reports.data && !list.length && (
            <div className="card p-6 text-center text-mute">
              {tab === "mine" ? t("v.noneMine") : t("v.none")}
            </div>
          )}

          {list.map((r) => (
            <ReportCard
              key={r.id}
              report={r}
              distance={r.distance}
              me={user?.sub ?? ""}
              selected={selected === r.id}
              busy={act.isPending}
              onSelect={() => setSelected(r.id)}
              onClaim={() => act.mutate({ id: r.id, action: "claim" })}
              onRelease={() => act.mutate({ id: r.id, action: "release" })}
              onRescue={() => setRescuing(r)}
              onClose={() => setClosing(r)}
            />
          ))}
        </div>
      </div>

      {rescuing && (
        <Sheet title={rescuing.people === 1 ? t("v.which1") : t("v.whichN", { n: rescuing.people })} onClose={() => setRescuing(undefined)}>
          <div className="space-y-2">
            {rescueOptions.map((s) => {
              const fits = s.bedsFree >= rescuing.people;
              return (
                <button
                  key={s.id}
                  disabled={!fits || act.isPending}
                  onClick={() => act.mutate({ id: rescuing.id, action: "rescue", body: { shelterId: s.id } })}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-line bg-panel-2 p-3 text-left hover:border-warm disabled:opacity-40"
                >
                  <div>
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-mute">
                      {km(s.distance)} · {t("v.updated", { ago: ago(s.bedsUpdatedAt, lang) })}
                      {s.stale && <span className="text-ember">{t("v.stale")}</span>}
                    </div>
                  </div>
                  <div className={`text-lg font-bold tabular-nums ${fits ? "text-warm" : "text-mute"}`}>{s.bedsFree}</div>
                </button>
              );
            })}
          </div>
        </Sheet>
      )}

      {closing && (
        <Sheet title={t("v.what")} onClose={() => setClosing(undefined)}>
          <div className="space-y-2">
            {REASONS.filter((x) => closing.status === "claimed" || x !== "refused").map((x) => (
              <button
                key={x}
                disabled={act.isPending}
                onClick={() => act.mutate({ id: closing.id, action: "close", body: { reason: x } })}
                className="w-full rounded-lg border border-line bg-panel-2 p-3 text-left hover:border-mute"
              >
                <div className="font-medium">{t(`v.${x}`)}</div>
                <div className="text-xs text-mute">{t(`v.${x}.hint`)}</div>
              </button>
            ))}
          </div>
        </Sheet>
      )}

      <Toast msg={toast} onDone={clearToast} />
    </div>
  );
}

export default function VolunteerPage() {
  const { t } = useT();
  return (
    <>
      <title>{`${t("title.volunteer")} · Raat Basera`}</title>
      <RequireAuth title={t("v.gate.title")} body={t("v.gate.body")}>
        <Dashboard />
      </RequireAuth>
    </>
  );
}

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

const ReportMap = dynamic(() => import("@/components/ReportMap"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-panel-2" />,
});

const REASONS = [
  { id: "not_found", label: "Couldn't find them", hint: "They may have moved on" },
  { id: "refused", label: "They didn't want to go", hint: "Offered a shelter, they said no" },
  { id: "helped_onsite", label: "Helped on the spot", hint: "Blanket, food or tea given" },
  { id: "duplicate", label: "Same as another report", hint: "Already being handled" },
] as const;

function Dashboard() {
  const { user } = useAuth();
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
      setToast({
        text: { claim: "It's yours. Head over when you can.", release: "Released for someone else", rescue: "Bed booked. Thank you!", close: "Closed" }[action] ?? "Done",
      });
      setRescuing(undefined);
      setClosing(undefined);
    },
    onError: (e) => setToast({ text: e.message, tone: "error" }),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["field"] });
      qc.invalidateQueries({ queryKey: ["shelters"] });
    },
  });

  const subscribe = useMutation({
    mutationFn: () => authed<{ email: string }>("/alerts/subscribe", { method: "POST" }),
    onSuccess: (r) => setToast({ text: `Check ${r.email} to confirm cold night alerts` }),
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
          <h1 className="text-3xl font-bold tracking-tight">Tonight's reports</h1>
          <p className="text-mute">
            {openCount} waiting · nearest first{fix ? "" : " (allow location for distances)"}
          </p>
        </div>
        <button onClick={() => subscribe.mutate()} disabled={subscribe.isPending} className="btn-ghost py-2 text-sm">
          🔔 Cold night alerts
        </button>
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
            {(["open", "mine"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 rounded-lg py-2 font-medium ${tab === t ? "bg-panel text-ink" : "text-mute"}`}
              >
                {t === "open" ? "All nearby" : `Mine (${mineCount})`}
              </button>
            ))}
          </div>

          {reports.isPending && [0, 1, 2].map((i) => <div key={i} className="card h-28 animate-pulse" />)}
          {reports.error && <p className="card p-4 text-sm text-red-300">{reports.error.message}</p>}
          {reports.data && !list.length && (
            <div className="card p-6 text-center text-mute">
              {tab === "mine" ? "You haven't taken any reports yet." : "No one is waiting right now. Stay warm 🧣"}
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
        <Sheet title={`Which shelter took ${rescuing.people === 1 ? "them" : `all ${rescuing.people}`}?`} onClose={() => setRescuing(undefined)}>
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
                      {km(s.distance)} · updated {ago(s.bedsUpdatedAt)}
                      {s.stale && <span className="text-ember"> · may be out of date</span>}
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
        <Sheet title="What happened?" onClose={() => setClosing(undefined)}>
          <div className="space-y-2">
            {REASONS.filter((x) => closing.status === "claimed" || x.id !== "refused").map((x) => (
              <button
                key={x.id}
                disabled={act.isPending}
                onClick={() => act.mutate({ id: closing.id, action: "close", body: { reason: x.id } })}
                className="w-full rounded-lg border border-line bg-panel-2 p-3 text-left hover:border-mute"
              >
                <div className="font-medium">{x.label}</div>
                <div className="text-xs text-mute">{x.hint}</div>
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
  return (
    <RequireAuth title="Help someone tonight" body="Sign in to see reports near you, claim one, and book them a bed.">
      <Dashboard />
    </RequireAuth>
  );
}

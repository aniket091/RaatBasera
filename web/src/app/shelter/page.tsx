"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Arrival, type Shelter } from "@/lib/api";
import { authed, useAuth } from "@/lib/auth";
import { ago } from "@/lib/format";
import RequireAuth from "@/components/RequireAuth";
import JoinShelter from "@/components/JoinShelter";
import Toast, { type ToastMsg } from "@/components/Toast";
import { useT } from "@/lib/i18n";

function Desk({ shelterId }: { shelterId: string }) {
  const { t, lang } = useT();
  const qc = useQueryClient();
  const [beds, setBeds] = useState<number>();
  const [toast, setToast] = useState<ToastMsg>();
  const clearToast = useCallback(() => setToast(undefined), []);

  const shelters = useQuery({ queryKey: ["shelters"], queryFn: () => api<Shelter[]>("/shelters"), refetchInterval: 30_000 });
  const arrivals = useQuery({
    queryKey: ["arrivals", shelterId],
    queryFn: () => authed<Arrival[]>(`/shelters/${shelterId}/arrivals`),
    refetchInterval: 30_000,
  });
  const shelter = shelters.data?.find((s) => s.id === shelterId);

  useEffect(() => {
    if (shelter && beds === undefined) setBeds(shelter.bedsFree);
  }, [shelter, beds]);

  const save = useMutation({
    mutationFn: (bedsFree: number) => authed<Shelter>(`/shelters/${shelterId}/beds`, { method: "PUT", body: JSON.stringify({ bedsFree }) }),
    onSuccess: (s) => {
      setBeds(s.bedsFree);
      setToast({ text: t("s.toast") });
      qc.invalidateQueries({ queryKey: ["shelters"] });
    },
    onError: (e) => setToast({ text: e.message, tone: "error" }),
  });

  if (!shelter || beds === undefined) return <div className="card mx-auto mt-10 h-72 max-w-xl animate-pulse" />;

  const dirty = beds !== shelter.bedsFree;
  const arrived = arrivals.data?.reduce((n, a) => n + a.people, 0) ?? 0;

  return (
    <div className="mx-auto max-w-xl space-y-5 pt-4">
      <div>
        <p className="text-sm text-mute">{t("s.desk")}</p>
        <h1 className="text-3xl font-bold tracking-tight">{shelter.name}</h1>
        <p className="text-mute">{shelter.address}</p>
      </div>

      {shelter.stale && !dirty && (
        <div className="card flex items-center justify-between gap-3 border-ember/50 p-4">
          <p className="text-sm">
            <span className="font-semibold text-ember">
              {t("s.old", { age: lang === "en" ? ago(shelter.bedsUpdatedAt).replace(" ago", "") : ago(shelter.bedsUpdatedAt, lang) })}
            </span>{" "}
            <span className="text-mute">{t("s.oldHint")}</span>
          </p>
          <button onClick={() => save.mutate(shelter.bedsFree)} disabled={save.isPending} className="btn-ghost shrink-0 py-2 text-sm">
            {t("s.still")}
          </button>
        </div>
      )}

      <section className="card p-6 text-center">
        <div className="text-sm text-mute">{t("s.free")}</div>
        <div className="mt-4 flex items-center justify-center gap-6">
          <button aria-label={t("s.fewer")} onClick={() => setBeds(Math.max(0, beds - 1))} className="btn-ghost size-14 p-0 text-3xl">−</button>
          <span className={`w-28 text-7xl font-extrabold tabular-nums ${beds ? "text-warm" : "text-mute"}`}>{beds}</span>
          <button aria-label={t("s.more")} onClick={() => setBeds(Math.min(shelter.capacity, beds + 1))} className="btn-ghost size-14 p-0 text-3xl">+</button>
        </div>
        <div className="mt-3 text-sm text-mute">
          {t("s.of", { cap: shelter.capacity, ago: ago(shelter.bedsUpdatedAt, lang) })}
          {shelter.bedsUpdatedBy ? t("s.by", { name: shelter.bedsUpdatedBy }) : ""}
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={() => setBeds(0)} className="btn-ghost flex-1 text-sm">{t("s.full")}</button>
          <button onClick={() => save.mutate(beds)} disabled={!dirty || save.isPending} className="btn-ember flex-[2]">
            {save.isPending ? t("s.saving") : dirty ? t("s.save", { n: beds }) : t("s.saved")}
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">{t("s.arrivals")}</h2>
          <span className="text-sm text-mute">{t("s.arrived", { n: arrived })}</span>
        </div>
        {arrivals.isPending && <div className="card h-20 animate-pulse" />}
        {arrivals.data && !arrivals.data.length && (
          <div className="card p-5 text-center text-sm text-mute">{t("s.noArrivals")}</div>
        )}
        <div className="card divide-y divide-line">
          {arrivals.data?.map((a) => (
            <div key={a.id} className="flex items-start justify-between gap-3 p-4">
              <div>
                <div className="font-medium">
                  {t(a.people === 1 ? "c.one" : "c.many", { n: a.people })}
                  {a.claimedName && <span className="font-normal text-mute">{t("s.with", { name: a.claimedName.split(" ")[0] })}</span>}
                </div>
                {a.note && <p className="mt-0.5 text-sm text-mute">{a.note}</p>}
              </div>
              <span className="shrink-0 text-xs text-mute">{ago(a.rescuedAt, lang)}</span>
            </div>
          ))}
        </div>
      </section>

      <Toast msg={toast} onDone={clearToast} />
    </div>
  );
}

function ShelterHome() {
  const { user } = useAuth();
  return user?.shelterId ? <Desk shelterId={user.shelterId} /> : <JoinShelter />;
}

export default function ShelterPage() {
  const { t } = useT();
  return (
    <>
      <title>{`${t("title.shelter")} · Raat Basera`}</title>
      <RequireAuth title={t("s.gate.title")} body={t("s.gate.body")}>
        <ShelterHome />
      </RequireAuth>
    </>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Arrival, type Shelter } from "@/lib/api";
import { authed, useAuth } from "@/lib/auth";
import { ago } from "@/lib/format";
import RequireAuth from "@/components/RequireAuth";
import JoinShelter from "@/components/JoinShelter";
import Toast, { type ToastMsg } from "@/components/Toast";

function Desk({ shelterId }: { shelterId: string }) {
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
      setToast({ text: "Volunteers now see the new count" });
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
        <p className="text-sm text-mute">Staff desk</p>
        <h1 className="text-3xl font-bold tracking-tight">{shelter.name}</h1>
        <p className="text-mute">{shelter.address}</p>
      </div>

      {shelter.stale && !dirty && (
        <div className="card flex items-center justify-between gap-3 border-ember/50 p-4">
          <p className="text-sm">
            <span className="font-semibold text-ember">Count is {ago(shelter.bedsUpdatedAt).replace(" ago", "")} old.</span>{" "}
            <span className="text-mute">Volunteers are told it may be wrong.</span>
          </p>
          <button onClick={() => save.mutate(shelter.bedsFree)} disabled={save.isPending} className="btn-ghost shrink-0 py-2 text-sm">
            Still correct
          </button>
        </div>
      )}

      <section className="card p-6 text-center">
        <div className="text-sm text-mute">Free beds right now</div>
        <div className="mt-4 flex items-center justify-center gap-6">
          <button aria-label="One fewer bed" onClick={() => setBeds(Math.max(0, beds - 1))} className="btn-ghost size-14 p-0 text-3xl">−</button>
          <span className={`w-28 text-7xl font-extrabold tabular-nums ${beds ? "text-warm" : "text-mute"}`}>{beds}</span>
          <button aria-label="One more bed" onClick={() => setBeds(Math.min(shelter.capacity, beds + 1))} className="btn-ghost size-14 p-0 text-3xl">+</button>
        </div>
        <div className="mt-3 text-sm text-mute">
          of {shelter.capacity} · updated {ago(shelter.bedsUpdatedAt)}
          {shelter.bedsUpdatedBy ? ` by ${shelter.bedsUpdatedBy}` : ""}
        </div>
        <div className="mt-5 flex gap-2">
          <button onClick={() => setBeds(0)} className="btn-ghost flex-1 text-sm">We're full</button>
          <button onClick={() => save.mutate(beds)} disabled={!dirty || save.isPending} className="btn-ember flex-[2]">
            {save.isPending ? "Saving…" : dirty ? `Save ${beds} beds` : "Saved"}
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">Brought in by volunteers</h2>
          <span className="text-sm text-mute">{arrived} people · last 24h</span>
        </div>
        {arrivals.isPending && <div className="card h-20 animate-pulse" />}
        {arrivals.data && !arrivals.data.length && (
          <div className="card p-5 text-center text-sm text-mute">No one yet tonight. New arrivals show up here and the bed count drops on its own.</div>
        )}
        <div className="card divide-y divide-line">
          {arrivals.data?.map((a) => (
            <div key={a.id} className="flex items-start justify-between gap-3 p-4">
              <div>
                <div className="font-medium">
                  {a.people} {a.people === 1 ? "person" : "people"}
                  {a.claimedName && <span className="font-normal text-mute"> with {a.claimedName.split(" ")[0]}</span>}
                </div>
                {a.note && <p className="mt-0.5 text-sm text-mute">{a.note}</p>}
              </div>
              <span className="shrink-0 text-xs text-mute">{ago(a.rescuedAt)}</span>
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
  return (
    <RequireAuth title="For shelter staff" body="Keep your free bed count fresh so volunteers bring people where there's room.">
      <ShelterHome />
    </RequireAuth>
  );
}

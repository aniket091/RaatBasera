"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api, type Shelter } from "@/lib/api";
import { authed, useAuth } from "@/lib/auth";

export default function JoinShelter() {
  const { refresh } = useAuth();
  const [shelterId, setShelterId] = useState("");
  const [code, setCode] = useState("");
  const shelters = useQuery({ queryKey: ["shelters"], queryFn: () => api<Shelter[]>("/shelters") });

  const join = useMutation({
    mutationFn: () => authed(`/shelters/${shelterId}/join`, { method: "POST", body: JSON.stringify({ code }) }),
    onSuccess: () => refresh(true),
  });

  return (
    <div className="mx-auto max-w-md space-y-6 pt-10">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Shelter staff</h1>
        <p className="mt-2 text-mute">Link your account to your shelter with the staff code from your supervisor. You only do this once.</p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          join.mutate();
        }}
        className="card space-y-3 p-5"
      >
        <select value={shelterId} onChange={(e) => setShelterId(e.target.value)} required aria-label="Your shelter" className="input">
          <option value="">Choose your shelter</option>
          {shelters.data
            ?.slice()
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </select>
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Staff code"
          aria-label="Staff code"
          required
          minLength={4}
          className="input font-mono tracking-widest uppercase"
        />
        {join.error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{join.error.message}</p>}
        <button disabled={join.isPending} className="btn-ember w-full">
          {join.isPending ? "Linking…" : "Link my shelter"}
        </button>
      </form>
    </div>
  );
}

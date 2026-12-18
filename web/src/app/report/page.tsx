"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, type CreatedReport } from "@/lib/api";
import { useLocation } from "@/lib/location";
import { compress, uploadPhoto } from "@/lib/photo";
import { remember } from "@/lib/mine";
import ShelterCard from "@/components/ShelterCard";

const CHIPS = ["Elderly", "Child with them", "No blanket", "Looks unwell", "Woman alone"];

export default function ReportPage() {
  const { fix, error: locError, loading: locating, locate } = useLocation();
  const [photo, setPhoto] = useState<Blob>();
  const [preview, setPreview] = useState<string>();
  const [people, setPeople] = useState(1);
  const [note, setNote] = useState("");
  const [chips, setChips] = useState<string[]>([]);

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    const blob = await compress(file);
    setPhoto(blob);
    setPreview(URL.createObjectURL(blob));
  };

  const toggle = (c: string) => setChips((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));

  const submit = useMutation({
    mutationFn: async () => {
      if (!fix) throw new Error("We need your location to send help");
      const photoKey = photo ? await uploadPhoto(photo) : undefined;
      const fullNote = [chips.join(", "), note.trim()].filter(Boolean).join(". ");
      const res = await api<CreatedReport>("/reports", {
        method: "POST",
        body: JSON.stringify({ lat: fix.lat, lng: fix.lng, people, note: fullNote, photoKey }),
      });
      remember(res.id);
      return res;
    },
  });

  if (submit.data) {
    const { id, merged, shelters } = submit.data;
    return (
      <div className="mx-auto max-w-xl space-y-6 pt-6">
        <div className="card border-warm/40 p-6 text-center">
          <div className="text-4xl">{merged ? "🤝" : "✅"}</div>
          <h1 className="mt-3 text-2xl font-bold">{merged ? "Already reported, thank you" : "Report sent"}</h1>
          <p className="mt-2 text-mute">
            {merged
              ? "Someone reported this spot in the last two hours. We added your sighting so volunteers know it's still urgent."
              : "Volunteers nearby can see it now. You can follow what happens next."}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link href={`/track?id=${id}`} className="btn-ember">Follow this report</Link>
            <Link href="/" className="btn-ghost">Done</Link>
          </div>
        </div>
        <div className="space-y-3">
          <h2 className="font-semibold">Nearest shelters with beds</h2>
          <p className="text-sm text-mute">If they can walk, you can point them to one of these.</p>
          {shelters.map((s, i) => (
            <ShelterCard key={s.id} shelter={s} best={i === 0 && s.bedsFree > 0} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 pt-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Report someone in the cold</h1>
        <p className="mt-1 text-mute">No sign up needed. Only volunteers see the photo.</p>
      </div>

      <section className="card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📍</span>
            <div>
              <div className="font-medium">
                {locating ? "Finding your location…" : fix ? "Location found" : "Location needed"}
              </div>
              <div className="text-sm text-mute">
                {fix ? `Accurate to about ${fix.accuracy} m` : locError ?? "Stand close to the person"}
              </div>
            </div>
          </div>
          {!locating && (
            <button onClick={locate} className="text-sm font-medium text-cold hover:underline">
              {fix ? "Refresh" : "Try again"}
            </button>
          )}
        </div>
      </section>

      <section className="card overflow-hidden">
        <label className="block cursor-pointer">
          {preview ? (
            <img src={preview} alt="Photo of the spot" className="aspect-video w-full object-cover" />
          ) : (
            <div className="grid aspect-video place-items-center bg-panel-2 text-center">
              <div>
                <div className="text-3xl">📷</div>
                <div className="mt-2 font-medium">Add a photo</div>
                <div className="text-sm text-mute">Helps volunteers find the exact spot</div>
              </div>
            </div>
          )}
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
        </label>
      </section>

      <section className="card flex items-center justify-between p-4">
        <div>
          <div className="font-medium">How many people?</div>
          <div className="text-sm text-mute">So the right number of beds get booked</div>
        </div>
        <div className="flex items-center gap-3">
          <button aria-label="Fewer" onClick={() => setPeople((p) => Math.max(1, p - 1))} className="btn-ghost size-11 p-0 text-xl">−</button>
          <span className="w-6 text-center text-xl font-bold tabular-nums">{people}</span>
          <button aria-label="More" onClick={() => setPeople((p) => Math.min(30, p + 1))} className="btn-ghost size-11 p-0 text-xl">+</button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {CHIPS.map((c) => (
            <button
              key={c}
              onClick={() => toggle(c)}
              className={`rounded-full border px-3 py-1.5 text-sm transition ${chips.includes(c) ? "border-ember bg-ember/15 text-ember" : "border-line text-mute hover:text-ink"}`}
            >
              {c}
            </button>
          ))}
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={250}
          rows={3}
          placeholder="Landmark or anything else that helps, e.g. under the flyover near gate 3"
          className="input resize-none"
        />
      </section>

      {submit.error && <p className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{submit.error.message}</p>}

      <button onClick={() => submit.mutate()} disabled={!fix || submit.isPending} className="btn-ember w-full py-4 text-lg">
        {submit.isPending ? "Sending…" : "Send report"}
      </button>
      <p className="text-center text-sm text-mute">
        Unresponsive or injured? Call <a href="tel:112" className="font-semibold text-ember">112</a> first.
      </p>
    </div>
  );
}

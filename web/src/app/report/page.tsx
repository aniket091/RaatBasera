"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, ApiError, type CreatedReport } from "@/lib/api";
import { useOnline } from "@/lib/online";
import { useLocation } from "@/lib/location";
import { compress, uploadPhoto } from "@/lib/photo";
import { remember } from "@/lib/mine";
import ShelterCard from "@/components/ShelterCard";
import { useT, type Key } from "@/lib/i18n";

const CHIPS: Key[] = ["chip.elderly", "chip.child", "chip.blanket", "chip.unwell", "chip.woman"];

function Report() {
  const { t } = useT();
  const { fix, error: locError, loading: locating, locate } = useLocation();
  const online = useOnline();
  const [photo, setPhoto] = useState<Blob>();
  const [preview, setPreview] = useState<string>();
  const [people, setPeople] = useState(1);
  const [note, setNote] = useState("");
  const [chips, setChips] = useState<Key[]>([]);

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    const blob = await compress(file);
    setPhoto(blob);
    setPreview(URL.createObjectURL(blob));
  };

  const toggle = (c: Key) => setChips((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]));

  const submit = useMutation({
    mutationFn: async () => {
      if (!fix) throw new Error(t("r.needLoc"));
      const photoKey = photo ? await uploadPhoto(photo) : undefined;
      const fullNote = [chips.map((c) => t(c)).join(", "), note.trim()].filter(Boolean).join(". ");
      const res = await api<CreatedReport>("/reports", {
        method: "POST",
        body: JSON.stringify({ lat: fix.lat, lng: fix.lng, people, note: fullNote, photoKey }),
      });
      remember(res.id);
      return res;
    },
    retry: (n, e) => n < 2 && !(e instanceof ApiError),
    retryDelay: (n) => 1500 * (n + 1),
  });

  const failure = submit.error && (submit.error instanceof ApiError || submit.error.message === t("r.needLoc") ? submit.error.message : t("r.netError"));

  if (submit.data) {
    const { id, merged, shelters } = submit.data;
    return (
      <div className="mx-auto max-w-xl space-y-6 pt-6">
        <div className="card border-l-4 border-l-warm p-6">
          <h1 className="text-2xl font-bold">{merged ? t("r.mergedTitle") : t("r.sentTitle")}</h1>
          <p className="mt-2 text-mute">
            {merged ? t("r.mergedBody") : t("r.sentBody")}
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Link href={`/track?id=${id}`} className="btn-ember">{t("r.follow")}</Link>
            <Link href="/" className="btn-ghost">{t("r.done")}</Link>
          </div>
        </div>
        <div className="space-y-3">
          <h2 className="font-semibold">{t("r.nearest")}</h2>
          <p className="text-sm text-mute">{t("r.nearestHint")}</p>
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
        <h1 className="text-3xl font-bold tracking-tight">{t("r.title")}</h1>
        <p className="mt-1 text-mute">{t("r.sub")}</p>
      </div>

      <section className="card p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`size-2.5 shrink-0 rounded-full ${fix ? "bg-warm" : locating ? "animate-pulse bg-mute" : "bg-ember"}`} />
            <div>
              <div className="font-medium">
                {locating ? t("r.locating") : fix ? t("r.located") : t("r.needed")}
              </div>
              <div className="text-sm text-mute">
                {fix ? t("r.accuracy", { m: fix.accuracy }) : t(locError ?? "r.stand")}
              </div>
            </div>
          </div>
          {!locating && (
            <button onClick={locate} className="text-sm font-medium text-cold hover:underline">
              {fix ? t("r.refresh") : t("r.retry")}
            </button>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-dashed border-line">
        <label className="block cursor-pointer">
          {preview ? (
            <img src={preview} alt="Photo of the spot" className="aspect-video w-full object-cover" />
          ) : (
            <div className="grid aspect-video place-items-center bg-panel text-center hover:bg-panel-2">
              <div>
                <div className="font-medium">{t("r.photo")}</div>
                <div className="text-sm text-mute">{t("r.photoHint")}</div>
              </div>
            </div>
          )}
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pickPhoto(e.target.files?.[0])} />
        </label>
      </section>

      <section className="card flex items-center justify-between p-4">
        <div>
          <div className="font-medium">{t("r.people")}</div>
          <div className="text-sm text-mute">{t("r.peopleHint")}</div>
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
              aria-pressed={chips.includes(c)}
              className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors ${chips.includes(c) ? "border-ember text-ink" : "border-line text-mute hover:text-ink"}`}
            >
              <span className={`size-3 rounded-sm border ${chips.includes(c) ? "border-ember bg-ember" : "border-mute"}`} />
              {t(c)}
            </button>
          ))}
        </div>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={250}
          rows={3}
          aria-label={t("r.note")}
          placeholder={t("r.note")}
          className="input resize-none"
        />
      </section>

      {!online && <p className="rounded-md border border-line bg-panel px-4 py-3 text-sm text-mute">{t("r.offline")}</p>}
      {failure && online && <p className="rounded-md bg-red-500/10 px-4 py-3 text-sm text-red-300">{failure}</p>}

      <button onClick={() => submit.mutate()} disabled={!fix || !online || submit.isPending} className="btn-ember w-full py-4 text-lg">
        {submit.isPending ? t("r.sending") : failure ? t("r.resend") : t("r.send")}
      </button>
      <p className="text-center text-sm text-mute">
        {t("r.call.pre")} <a href="tel:112" className="font-semibold text-ember">112</a> {t("call.post")}
      </p>
    </div>
  );
}

export default function ReportPage() {
  const { t } = useT();
  return (
    <>
      <title>{`${t("title.report")} · Raat Basera`}</title>
      <Report />
    </>
  );
}

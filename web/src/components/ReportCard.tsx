"use client";

import { useEffect, useState } from "react";
import type { FieldReport } from "@/lib/api";
import { ago, directions, km } from "@/lib/format";
import { useT } from "@/lib/i18n";

type Props = {
  report: FieldReport;
  distance?: number;
  me: string;
  selected: boolean;
  busy: boolean;
  onSelect: () => void;
  onClaim: () => void;
  onRelease: () => void;
  onRescue: () => void;
  onClose: () => void;
};

export default function ReportCard({ report: r, distance, me, selected, busy, onSelect, onClaim, onRelease, onRescue, onClose }: Props) {
  const { t, lang } = useT();
  const mine = r.status === "claimed" && r.claimedBy === me;
  const taken = r.status === "claimed" && !mine;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!mine) return;
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, [mine]);
  const left = r.expiresAt ? Math.max(0, Math.ceil((new Date(r.expiresAt).getTime() - now) / 60_000)) : 0;

  return (
    <article
      onClick={onSelect}
      className={`card cursor-pointer overflow-hidden transition ${selected ? "border-ember" : "hover:border-mute"} ${mine ? "ring-1 ring-cold/60" : ""}`}
    >
      <div className="flex gap-3 p-3">
        {r.photoUrl ? (
          <div className="relative size-20 shrink-0 overflow-hidden rounded-md bg-panel-2">
            <img src={r.photoUrl} alt="Reported spot" className="size-full object-cover" />
            {r.faces?.map((f, i) => (
              <span
                key={i}
                className="absolute rounded-full backdrop-blur-md"
                style={{ left: `${f.left * 100}%`, top: `${f.top * 100}%`, width: `${f.width * 100}%`, height: `${f.height * 100}%` }}
              />
            ))}
          </div>
        ) : (
          <div className="grid size-20 shrink-0 place-items-center rounded-md bg-panel-2 text-xs text-mute">{t("c.noPhoto")}</div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">{t(r.people === 1 ? "c.one" : "c.many", { n: r.people })}</span>
            <span className="text-sm text-mute">{km(distance)}</span>
          </div>
          <p className="mt-0.5 line-clamp-2 text-sm text-mute">{r.note || t("c.noNote")}</p>
          <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-mute">
            <span>{ago(r.createdAt, lang)}</span>
            {r.seenCount > 1 && <span className="text-ember">{t("c.seen", { n: r.seenCount })}</span>}
            {taken && <span className="text-cold">{t("c.onIt", { name: r.claimedName?.split(" ")[0] ?? "" })}</span>}
            {mine && <span className={left <= 10 ? "font-medium text-ember" : "text-cold"}>{t("c.left", { n: left })}</span>}
          </div>
        </div>
      </div>
      {(r.status === "open" || mine) && (
        <div className="flex gap-2 border-t border-line p-2" onClick={(e) => e.stopPropagation()}>
          {r.status === "open" && (
            <>
              <button disabled={busy} onClick={onClaim} className="btn-ember flex-1 py-2 text-sm">{t("c.go")}</button>
              <button disabled={busy} onClick={onClose} className="btn-ghost py-2 text-sm">{t("close")}</button>
            </>
          )}
          {mine && (
            <>
              <button disabled={busy} onClick={onRescue} className="btn-ember flex-1 py-2 text-sm">{t("c.sheltered")}</button>
              <a href={directions(r.lat, r.lng)} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-2 text-sm">{t("c.directions")}</a>
              <button disabled={busy} onClick={onClose} className="btn-ghost px-3 py-2 text-sm">{t("c.couldnt")}</button>
              <button disabled={busy} onClick={onRelease} className="btn-ghost px-3 py-2 text-sm">{t("c.drop")}</button>
            </>
          )}
        </div>
      )}
    </article>
  );
}

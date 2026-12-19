import type { TrackedReport } from "@/lib/api";
import { ago, directions } from "@/lib/format";
import { useT } from "@/lib/i18n";

type Step = { title: string; body?: React.ReactNode; at?: string; done: boolean; tone: string };

export default function Timeline({ report }: { report: TrackedReport }) {
  const { t, lang } = useT();
  const name = report.volunteer ?? t("tl.someone");
  const steps: Step[] = [
    {
      title: t("tl.reported"),
      body: report.seenCount > 1 ? t("tl.seen", { n: report.seenCount }) : t(report.people === 1 ? "tl.one" : "tl.many", { n: report.people }),
      at: report.createdAt,
      done: true,
      tone: "bg-ember",
    },
    {
      title: !report.claimedAt ? t("tl.waiting") : t(report.status === "claimed" ? "tl.onway" : "tl.took", { name }),
      body: report.status === "claimed" ? t("tl.claimedBody") : report.claimedAt ? undefined : t("tl.waitingBody"),
      at: report.claimedAt,
      done: Boolean(report.claimedAt),
      tone: "bg-cold",
    },
  ];

  if (report.status === "closed" && report.closedReason) {
    steps.push({ title: t("tl.closed"), body: t(`tl.${report.closedReason}`), at: report.closedAt, done: true, tone: "bg-mute" });
  } else {
    steps.push({
      title: report.shelter ? t("tl.safe", { name: report.shelter.name }) : t("tl.bed"),
      body: report.shelter ? (
        <>
          {report.shelter.address} ·{" "}
          <a className="text-cold hover:underline" href={directions(report.shelter.lat, report.shelter.lng)} target="_blank" rel="noreferrer">
            {t("tl.map")}
          </a>
        </>
      ) : (
        t("tl.bedBody")
      ),
      at: report.rescuedAt,
      done: report.status === "rescued",
      tone: "bg-warm",
    });
  }

  return (
    <ol className="relative space-y-6 pl-8">
      <span className="absolute top-2 bottom-2 left-[11px] w-px bg-line" />
      {steps.map((s) => (
        <li key={s.title} className="relative">
          <span className={`absolute top-1 -left-8 grid size-6 place-items-center rounded-full ring-4 ring-night ${s.done ? s.tone : "border border-line bg-panel-2"}`}>
            {s.done && <span className="text-xs font-bold text-night">✓</span>}
          </span>
          <div className="flex items-baseline justify-between gap-3">
            <h3 className={`font-semibold ${s.done ? "" : "text-mute"}`}>{s.title}</h3>
            {s.at && <span className="shrink-0 text-xs text-mute">{ago(s.at, lang)}</span>}
          </div>
          {s.body && <p className="mt-1 text-sm text-mute">{s.body}</p>}
        </li>
      ))}
    </ol>
  );
}

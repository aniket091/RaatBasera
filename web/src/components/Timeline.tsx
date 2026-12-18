import type { TrackedReport } from "@/lib/api";
import { ago, directions } from "@/lib/format";

const CLOSED = {
  not_found: "The volunteer reached the spot but couldn't find anyone. They may have moved somewhere warmer.",
  refused: "The volunteer met them, but they chose not to go to a shelter. They were offered help on the spot.",
  helped_onsite: "The volunteer helped them right there with blankets, food or a warm drink.",
  duplicate: "This was the same person as another report, which is being handled.",
};

type Step = { title: string; body?: React.ReactNode; at?: string; done: boolean; tone: string };

export default function Timeline({ report }: { report: TrackedReport }) {
  const steps: Step[] = [
    {
      title: "Reported",
      body: report.seenCount > 1 ? `${report.seenCount} people reported this spot` : `${report.people} ${report.people === 1 ? "person" : "people"} out in the cold`,
      at: report.createdAt,
      done: true,
      tone: "bg-ember",
    },
    {
      title: !report.claimedAt
        ? "Waiting for a volunteer"
        : report.status === "claimed"
          ? `${report.volunteer ?? "A volunteer"} is on the way`
          : `${report.volunteer ?? "A volunteer"} took it`,
      body: report.status === "claimed" ? "They claimed it so no one else doubles up." : report.claimedAt ? undefined : "Volunteers nearby can see this on their map.",
      at: report.claimedAt,
      done: Boolean(report.claimedAt),
      tone: "bg-cold",
    },
  ];

  if (report.status === "closed" && report.closedReason) {
    steps.push({ title: "Closed", body: CLOSED[report.closedReason], at: report.closedAt, done: true, tone: "bg-mute" });
  } else {
    steps.push({
      title: report.shelter ? `Safe at ${report.shelter.name}` : "Bed in a shelter",
      body: report.shelter ? (
        <>
          {report.shelter.address} ·{" "}
          <a className="text-cold hover:underline" href={directions(report.shelter.lat, report.shelter.lng)} target="_blank" rel="noreferrer">
            map
          </a>
        </>
      ) : (
        "A bed gets booked the moment they arrive."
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
            {s.at && <span className="shrink-0 text-xs text-mute">{ago(s.at)}</span>}
          </div>
          {s.body && <p className="mt-1 text-sm text-mute">{s.body}</p>}
        </li>
      ))}
    </ol>
  );
}

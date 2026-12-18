import type { Shelter } from "@/lib/api";
import { ago, directions, km } from "@/lib/format";

const TYPE = { men: "Men", women: "Women", family: "Families" };

export default function ShelterCard({ shelter, best }: { shelter: Shelter; best?: boolean }) {
  const full = shelter.bedsFree === 0;
  return (
    <div className={`card p-4 ${best ? "border-warm/50" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">{shelter.name}</h3>
            {best && <span className="rounded-full bg-warm/15 px-2 py-0.5 text-xs font-medium text-warm">Best match</span>}
          </div>
          <p className="mt-0.5 text-sm text-mute">
            {shelter.address} · {TYPE[shelter.type]}
          </p>
        </div>
        <div className="text-right">
          <div className={`text-2xl font-bold tabular-nums ${full ? "text-mute" : "text-warm"}`}>{shelter.bedsFree}</div>
          <div className="text-xs text-mute">beds free</div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className={shelter.stale ? "text-ember" : "text-mute"}>
          {shelter.stale ? "⚠ " : ""}updated {ago(shelter.bedsUpdatedAt)}
        </span>
        <span className="flex items-center gap-3">
          <span className="text-mute">{km(shelter.distance)}</span>
          <a href={directions(shelter.lat, shelter.lng)} target="_blank" rel="noreferrer" className="font-medium text-cold hover:underline">
            Directions
          </a>
        </span>
      </div>
    </div>
  );
}

"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { FieldReport, Shelter } from "@/lib/api";
import { DELHI } from "@/lib/weather";

type Props = {
  reports: FieldReport[];
  shelters: Shelter[];
  me?: { lat: number; lng: number };
  selected?: string;
  mine?: string;
  onSelect: (id: string) => void;
};

const COLOR = { open: "#ff8a3d", claimed: "#7cc4ff", rescued: "#34d399", closed: "#8d97b5" };

function Focus({ point }: { point?: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    if (point) map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
  }, [map, point]);
  return null;
}

export default function ReportMap({ reports, shelters, me, selected, mine, onSelect }: Props) {
  const focus = reports.find((r) => r.id === selected) ?? me;
  return (
    <MapContainer center={[me?.lat ?? DELHI.lat, me?.lng ?? DELHI.lng]} zoom={12} className="h-full w-full" zoomControl={false}>
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
      />
      <Focus point={focus} />
      {shelters.map((s) => (
        <CircleMarker
          key={s.id}
          center={[s.lat, s.lng]}
          radius={6}
          pathOptions={{ color: s.bedsFree ? "#34d399" : "#8d97b5", fillOpacity: 0.25, weight: 2 }}
        >
          <Tooltip>
            {s.name}: {s.bedsFree} beds
          </Tooltip>
        </CircleMarker>
      ))}
      {reports.map((r) => (
        <CircleMarker
          key={r.id}
          center={[r.lat, r.lng]}
          radius={r.id === selected ? 13 : 9}
          eventHandlers={{ click: () => onSelect(r.id) }}
          pathOptions={{
            color: r.claimedBy === mine && r.status === "claimed" ? "#ffffff" : COLOR[r.status],
            fillColor: COLOR[r.status],
            fillOpacity: 0.85,
            weight: r.id === selected ? 3 : 2,
          }}
        >
          <Tooltip>
            {r.people} {r.people === 1 ? "person" : "people"}
          </Tooltip>
        </CircleMarker>
      ))}
      {me && <CircleMarker center={[me.lat, me.lng]} radius={7} pathOptions={{ color: "#fff", fillColor: "#3b82f6", fillOpacity: 1, weight: 3 }} />}
    </MapContainer>
  );
}

import { UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { db, isConditionFailed, REPORTS } from "./lib/db";
import { byStatus } from "./lib/reports";
import { allShelters } from "./lib/shelters";
import { publish } from "./lib/alerts";
import { hoursAgo } from "./lib/geo";
import type { Point } from "./lib/types";

const CITY = { name: "Delhi", lat: 28.6139, lng: 77.209 };

export const expireClaims = async () => {
  const now = new Date().toISOString();
  const stale = (await byStatus("claimed")).filter((r) => r.expiresAt && r.expiresAt < now);
  let expired = 0;
  for (const r of stale) {
    try {
      await db.send(new UpdateCommand({
        TableName: REPORTS,
        Key: { id: r.id },
        UpdateExpression: "SET #s = :open, lastExpiredClaim = :name REMOVE claimedBy, claimedName, claimedAt, expiresAt",
        ConditionExpression: "#s = :claimed AND claimedAt = :at",
        ExpressionAttributeNames: { "#s": "status" },
        ExpressionAttributeValues: { ":open": "open", ":claimed": "claimed", ":at": r.claimedAt, ":name": r.claimedName },
      }));
      expired++;
    } catch (err) {
      if (!isConditionFailed(err)) throw err;
    }
  }
  return { expired };
};

export const tonightLow = async ({ lat, lng }: Point = CITY) => {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_min&timezone=Asia%2FKolkata&forecast_days=2`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`open-meteo ${res.status}`);
  const { daily } = (await res.json()) as { daily: { temperature_2m_min: number[] } };
  return Math.min(...daily.temperature_2m_min);
};

export const coldNight = async () => {
  const low = await tonightLow();
  if (low > Number(process.env.COLD_THRESHOLD ?? 10)) return { low, sent: false };
  const [open, shelters] = await Promise.all([byStatus("open", hoursAgo(24)), allShelters()]);
  const beds = shelters.reduce((n, s) => n + s.bedsFree, 0);
  const people = open.reduce((n, r) => n + (r.people ?? 1), 0);
  await publish(
    `${low}°C tonight in ${CITY.name}: ${open.length} reports waiting`,
    [
      `Tonight's low in ${CITY.name} is ${low}°C.`,
      `${open.length} open reports (${people} people) still need someone to reach them.`,
      `${beds} beds are free across ${shelters.length} shelters.`,
      "",
      "Open the volunteer dashboard and pick one near you.",
    ].join("\n"),
  );
  return { low, sent: true, open: open.length };
};

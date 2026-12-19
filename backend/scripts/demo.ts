import { randomUUID } from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import type { Report } from "../src/lib/types";

const table = process.env.REPORTS_TABLE;
if (!table) throw new Error("Set REPORTS_TABLE");

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const at = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

const spots = [
  { lat: 28.6448, lng: 77.2167, people: 2, note: "Under the metro pillar near gate 2, New Delhi station side", min: 6 },
  { lat: 28.6562, lng: 77.2410, people: 1, note: "Old man on the footpath outside the Red Fort parking", min: 14 },
  { lat: 28.6328, lng: 77.2197, people: 3, note: "Family with a small kid near Connaught Place inner circle, block F", min: 22, seen: 3 },
  { lat: 28.5672, lng: 77.2100, people: 1, note: "Below AIIMS flyover, next to the bus stop", min: 35 },
  { lat: 28.6692, lng: 77.2280, people: 2, note: "Two men by the ISBT exit ramp, no blankets", min: 48, seen: 2 },
  { lat: 28.5860, lng: 77.2500, people: 1, note: "Woman alone near Nizamuddin railway bridge", min: 9 },
];

const open: Report[] = spots.map((s) => ({
  id: randomUUID(),
  status: "open",
  lat: s.lat,
  lng: s.lng,
  people: s.people,
  note: s.note,
  seenCount: s.seen ?? 1,
  createdAt: at(s.min),
}));

const claimed: Report[] = [
  { lat: 28.6390, lng: 77.2085, people: 1, note: "Sleeping on the steps of the Paharganj market", name: "Riya Sharma", min: 31, took: 12 },
  { lat: 28.6510, lng: 77.2330, people: 2, note: "Two kids near Jama Masjid gate 1", name: "Arjun Mehta", min: 40, took: 25 },
].map((s) => ({
  id: randomUUID(),
  status: "claimed",
  lat: s.lat,
  lng: s.lng,
  people: s.people,
  note: s.note,
  seenCount: 1,
  createdAt: at(s.min),
  claimedBy: "demo",
  claimedName: s.name,
  claimedAt: at(s.took),
  expiresAt: new Date(Date.now() + (45 - s.took) * 60_000).toISOString(),
}));

const rescued: Report[] = [
  { lat: 28.6670, lng: 77.2300, people: 3, shelter: "kashmere-gate", min: 180 },
  { lat: 28.5920, lng: 77.2440, people: 1, shelter: "nizamuddin", min: 140 },
  { lat: 28.5890, lng: 77.2560, people: 2, shelter: "sarai-kale-khan", min: 95 },
  { lat: 28.6500, lng: 77.2360, people: 4, shelter: "jama-masjid", min: 70 },
].map((s) => ({
  id: randomUUID(),
  status: "rescued",
  lat: s.lat,
  lng: s.lng,
  people: s.people,
  note: "",
  seenCount: 1,
  createdAt: at(s.min),
  claimedBy: "demo",
  claimedName: "Riya Sharma",
  claimedAt: at(s.min - 8),
  shelterId: s.shelter,
  rescuedAt: at(s.min - 40),
}));

const items = [...open, ...claimed, ...rescued];

for (let i = 0; i < items.length; i += 25) {
  await db.send(new BatchWriteCommand({
    RequestItems: { [table]: items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } })) },
  }));
}

console.table(items.map(({ id, status, people, note }) => ({ id, status, people, note: note.slice(0, 40) })));

import { randomUUID } from "node:crypto";
import { GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import { db, queryAll, REPORTS } from "./db";
import { distance, hoursAgo } from "./geo";
import { HttpError } from "./http";
import { detectFaces } from "./faces";
import type { PublicShelter, Report, ReportStatus, Shelter } from "./types";

const s3 = new S3Client({});
export const DEDUPE_RADIUS = 75;

export const NewReport = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  people: z.number().int().min(1).max(30).default(1),
  note: z.string().trim().max(300).default(""),
  photoKey: z.string().regex(/^reports\/[0-9a-f-]{36}\.(jpg|png|webp)$/, "Invalid photo").optional(),
});

export const byStatus = (status: ReportStatus, since?: string) =>
  queryAll<Report>({
    TableName: REPORTS,
    IndexName: "byStatus",
    KeyConditionExpression: since ? "#s = :s AND createdAt >= :since" : "#s = :s",
    ExpressionAttributeNames: { "#s": "status" },
    ExpressionAttributeValues: since ? { ":s": status, ":since": since } : { ":s": status },
    ScanIndexForward: false,
  });

export const getReport = async (id: string) => {
  const { Item } = await db.send(new GetCommand({ TableName: REPORTS, Key: { id } }));
  if (!Item) throw new HttpError(404, "Report not found");
  return Item as Report;
};

export const createReport = async (input: z.infer<typeof NewReport>) => {
  const now = new Date().toISOString();
  const nearby = (await byStatus("open", hoursAgo(2))).find((r) => distance(r, input) <= DEDUPE_RADIUS);

  if (nearby) {
    await db.send(new UpdateCommand({
      TableName: REPORTS,
      Key: { id: nearby.id },
      UpdateExpression: "SET seenCount = if_not_exists(seenCount, :one) + :one, lastSeenAt = :now, people = :p",
      ExpressionAttributeValues: { ":one": 1, ":now": now, ":p": Math.max(nearby.people, input.people) },
    }));
    return { id: nearby.id, merged: true };
  }

  const faces = input.photoKey ? await detectFaces(input.photoKey) : undefined;
  const report: Report = { ...input, faces, id: randomUUID(), status: "open", seenCount: 1, createdAt: now };
  await db.send(new PutCommand({ TableName: REPORTS, Item: report }));
  return { id: report.id, merged: false };
};

export const publicView = (r: Report, shelter?: Shelter | PublicShelter) => ({
  id: r.id,
  status: r.status,
  people: r.people,
  seenCount: r.seenCount,
  createdAt: r.createdAt,
  claimedAt: r.claimedAt,
  volunteer: r.claimedName?.split(" ")[0],
  rescuedAt: r.rescuedAt,
  closedAt: r.closedAt,
  closedReason: r.closedReason,
  shelter: shelter && { name: shelter.name, address: shelter.address, lat: shelter.lat, lng: shelter.lng },
});

const photoUrl = (key?: string) =>
  key ? getSignedUrl(s3, new GetObjectCommand({ Bucket: process.env.PHOTOS_BUCKET, Key: key }), { expiresIn: 900 }) : undefined;

export const listActive = async () => {
  const [open, claimed] = await Promise.all([byStatus("open", hoursAgo(24)), byStatus("claimed")]);
  return Promise.all([...claimed, ...open].map(async (r) => ({ ...r, photoUrl: await photoUrl(r.photoKey) })));
};

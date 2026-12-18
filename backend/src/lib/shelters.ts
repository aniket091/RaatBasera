import { GetCommand, ScanCommand, UpdateCommand, type ScanCommandInput } from "@aws-sdk/lib-dynamodb";
import { AdminUpdateUserAttributesCommand, CognitoIdentityProviderClient } from "@aws-sdk/client-cognito-identity-provider";
import { z } from "zod";
import { db, queryAll, REPORTS, SHELTERS } from "./db";
import { distance, hoursAgo } from "./geo";
import { HttpError } from "./http";
import type { Point, PublicShelter, Report, Shelter, User } from "./types";

const cognito = new CognitoIdentityProviderClient({});
const STALE_AFTER = 3 * 3600_000;

export const Beds = z.object({ bedsFree: z.number().int().min(0) });
export const Join = z.object({ code: z.string().trim().min(4) });

const strip = ({ staffCode: _, ...s }: Shelter): PublicShelter => ({
  ...s,
  stale: Date.now() - new Date(s.bedsUpdatedAt).getTime() > STALE_AFTER,
});

export const allShelters = async () => {
  const items: Shelter[] = [];
  let ExclusiveStartKey: ScanCommandInput["ExclusiveStartKey"];
  do {
    const res = await db.send(new ScanCommand({ TableName: SHELTERS, ExclusiveStartKey }));
    items.push(...((res.Items ?? []) as Shelter[]));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items.map(strip);
};

export const getShelter = async (id: string) => {
  const { Item } = await db.send(new GetCommand({ TableName: SHELTERS, Key: { id } }));
  if (!Item) throw new HttpError(404, "Shelter not found");
  return Item as Shelter;
};

export const rank = (s: PublicShelter & { distance: number }, people = 1) =>
  s.distance * (s.bedsFree >= people ? 1 : 100) * (s.stale ? 2 : 1);

export const nearest = async (point: Point, limit = 3, people = 1) =>
  (await allShelters())
    .map((s) => ({ ...s, distance: distance(point, s) }))
    .sort((a, b) => rank(a, people) - rank(b, people))
    .slice(0, limit);

const staffOnly = (id: string, user: User) => {
  if (user.shelterId !== id) throw new HttpError(403, "You are not staff at this shelter");
};

export const setBeds = async (id: string, user: User, { bedsFree }: z.infer<typeof Beds>) => {
  staffOnly(id, user);
  const shelter = await getShelter(id);
  if (bedsFree > shelter.capacity) throw new HttpError(400, `Capacity is ${shelter.capacity}`);
  const { Attributes } = await db.send(new UpdateCommand({
    TableName: SHELTERS,
    Key: { id },
    UpdateExpression: "SET bedsFree = :b, bedsUpdatedAt = :now, bedsUpdatedBy = :by",
    ExpressionAttributeValues: { ":b": bedsFree, ":now": new Date().toISOString(), ":by": user.name },
    ReturnValues: "ALL_NEW",
  }));
  return strip(Attributes as Shelter);
};

export const joinShelter = async (id: string, user: User, { code }: z.infer<typeof Join>) => {
  const shelter = await getShelter(id);
  if (code.toUpperCase() !== shelter.staffCode) throw new HttpError(403, "Wrong staff code");
  await cognito.send(new AdminUpdateUserAttributesCommand({
    UserPoolId: process.env.USER_POOL_ID,
    Username: user.sub,
    UserAttributes: [{ Name: "custom:shelterId", Value: id }],
  }));
  return { shelterId: id };
};

export const arrivals = async (id: string, user: User) => {
  staffOnly(id, user);
  const items = await queryAll<Report>({
    TableName: REPORTS,
    IndexName: "byShelter",
    KeyConditionExpression: "shelterId = :id AND rescuedAt >= :since",
    ExpressionAttributeValues: { ":id": id, ":since": hoursAgo(24) },
    ScanIndexForward: false,
  });
  return items.map(({ id, people, rescuedAt, claimedName, note }) => ({ id, people, rescuedAt, claimedName, note }));
};

import { TransactWriteCommand, UpdateCommand, type UpdateCommandInput } from "@aws-sdk/lib-dynamodb";
import { z } from "zod";
import { db, isConditionFailed, REPORTS, SHELTERS } from "./db";
import { HttpError } from "./http";
import { getReport } from "./reports";
import type { Report, User } from "./types";

export const CLAIM_TTL = 45 * 60_000;

export const Rescue = z.object({ shelterId: z.string().min(1, "Pick a shelter") });
export const Close = z.object({ reason: z.enum(["not_found", "refused", "helped_onsite", "duplicate"]) });

const conditional = async (input: UpdateCommandInput, message: string) => {
  try {
    const { Attributes } = await db.send(new UpdateCommand({ ...input, ReturnValues: "ALL_NEW" }));
    return Attributes as Report;
  } catch (err) {
    if (isConditionFailed(err)) throw new HttpError(409, message);
    throw err;
  }
};

export const claim = (id: string, user: User) => {
  const now = Date.now();
  return conditional({
    TableName: REPORTS,
    Key: { id },
    UpdateExpression: "SET #s = :claimed, claimedBy = :sub, claimedName = :name, claimedAt = :now, expiresAt = :exp",
    ConditionExpression: "#s = :open",
    ExpressionAttributeNames: { "#s": "status" },
    ExpressionAttributeValues: {
      ":claimed": "claimed",
      ":open": "open",
      ":sub": user.sub,
      ":name": user.name,
      ":now": new Date(now).toISOString(),
      ":exp": new Date(now + CLAIM_TTL).toISOString(),
    },
  }, "Someone else already took this one");
};

export const release = (id: string, user: User) =>
  conditional({
    TableName: REPORTS,
    Key: { id },
    UpdateExpression: "SET #s = :open REMOVE claimedBy, claimedName, claimedAt, expiresAt",
    ConditionExpression: "#s = :claimed AND claimedBy = :sub",
    ExpressionAttributeNames: { "#s": "status" },
    ExpressionAttributeValues: { ":open": "open", ":claimed": "claimed", ":sub": user.sub },
  }, "This report is not claimed by you");

export const rescue = async (id: string, user: User, { shelterId }: z.infer<typeof Rescue>) => {
  const report = await getReport(id);
  const people = report.people ?? 1;
  try {
    await db.send(new TransactWriteCommand({
      TransactItems: [
        {
          Update: {
            TableName: REPORTS,
            Key: { id },
            UpdateExpression: "SET #s = :rescued, shelterId = :shelter, rescuedAt = :now REMOVE expiresAt",
            ConditionExpression: "#s = :claimed AND claimedBy = :sub",
            ExpressionAttributeNames: { "#s": "status" },
            ExpressionAttributeValues: {
              ":rescued": "rescued",
              ":claimed": "claimed",
              ":sub": user.sub,
              ":shelter": shelterId,
              ":now": new Date().toISOString(),
            },
          },
        },
        {
          Update: {
            TableName: SHELTERS,
            Key: { id: shelterId },
            UpdateExpression: "SET bedsFree = bedsFree - :p",
            ConditionExpression: "attribute_exists(id) AND bedsFree >= :p",
            ExpressionAttributeValues: { ":p": people },
          },
        },
      ],
    }));
  } catch (err) {
    if (!(err instanceof Error) || err.name !== "TransactionCanceledException") throw err;
    const [r, s] = (err as Error & { CancellationReasons?: { Code?: string }[] }).CancellationReasons ?? [];
    if (r?.Code === "ConditionalCheckFailed") throw new HttpError(409, "This report is not claimed by you");
    if (s?.Code === "ConditionalCheckFailed") throw new HttpError(409, `Shelter has fewer than ${people} free beds now`);
    throw err;
  }
  return getReport(id);
};

export const close = (id: string, user: User, { reason }: z.infer<typeof Close>) =>
  conditional({
    TableName: REPORTS,
    Key: { id },
    UpdateExpression: "SET #s = :closed, closedReason = :reason, closedAt = :now, closedBy = :sub REMOVE expiresAt",
    ConditionExpression: "#s = :open OR (#s = :claimed AND claimedBy = :sub)",
    ExpressionAttributeNames: { "#s": "status" },
    ExpressionAttributeValues: {
      ":closed": "closed",
      ":open": "open",
      ":claimed": "claimed",
      ":reason": reason,
      ":sub": user.sub,
      ":now": new Date().toISOString(),
    },
  }, "This report was already handled");

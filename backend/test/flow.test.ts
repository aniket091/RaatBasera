import { before, test } from "node:test";
import assert from "node:assert/strict";
import { CreateTableCommand, DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, GetCommand, PutCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";

const suffix = Date.now();
Object.assign(process.env, {
  AWS_REGION: "ap-south-1",
  AWS_ACCESS_KEY_ID: "local",
  AWS_SECRET_ACCESS_KEY: "local",
  AWS_ENDPOINT_URL_DYNAMODB: process.env.DDB_URL ?? "http://localhost:8000",
  REPORTS_TABLE: `reports-${suffix}`,
  SHELTERS_TABLE: `shelters-${suffix}`,
});

const raw = new DynamoDBClient({});
const doc = DynamoDBDocumentClient.from(raw);
const S = (name: string) => ({ AttributeName: name, AttributeType: "S" as const });

const alice = { sub: "alice", name: "Alice Sharma" };
const bob = { sub: "bob", name: "Bob Singh" };
const spot = { lat: 28.6448, lng: 77.2167 };

let reports: typeof import("../src/lib/reports");
let claims: typeof import("../src/lib/claims");
let jobs: typeof import("../src/jobs");

before(async () => {
  await raw.send(new CreateTableCommand({
    TableName: process.env.REPORTS_TABLE,
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [S("id"), S("status"), S("createdAt"), S("shelterId"), S("rescuedAt")],
    KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
    GlobalSecondaryIndexes: [
      { IndexName: "byStatus", KeySchema: [{ AttributeName: "status", KeyType: "HASH" }, { AttributeName: "createdAt", KeyType: "RANGE" }], Projection: { ProjectionType: "ALL" } },
      { IndexName: "byShelter", KeySchema: [{ AttributeName: "shelterId", KeyType: "HASH" }, { AttributeName: "rescuedAt", KeyType: "RANGE" }], Projection: { ProjectionType: "ALL" } },
    ],
  }));
  await raw.send(new CreateTableCommand({
    TableName: process.env.SHELTERS_TABLE,
    BillingMode: "PAY_PER_REQUEST",
    AttributeDefinitions: [S("id")],
    KeySchema: [{ AttributeName: "id", KeyType: "HASH" }],
  }));
  await doc.send(new PutCommand({
    TableName: process.env.SHELTERS_TABLE,
    Item: { id: "ajmeri", name: "Ajmeri Gate", address: "", lat: 28.642, lng: 77.221, capacity: 10, type: "men", bedsFree: 3, bedsUpdatedAt: new Date().toISOString(), staffCode: "ABC123" },
  }));
  reports = await import("../src/lib/reports");
  claims = await import("../src/lib/claims");
  jobs = await import("../src/jobs");
});

test("second report within 75m merges into the first", async () => {
  const a = await reports.createReport({ ...spot, people: 1, note: "" });
  const b = await reports.createReport({ lat: spot.lat + 0.0003, lng: spot.lng, people: 2, note: "" });
  assert.equal(b.merged, true);
  assert.equal(b.id, a.id);
  const r = await reports.getReport(a.id);
  assert.equal(r.seenCount, 2);
  assert.equal(r.people, 2);
});

test("only one of two simultaneous claims wins", async () => {
  const { id } = await reports.createReport({ lat: 28.7, lng: 77.1, people: 1, note: "" });
  const results = await Promise.allSettled([claims.claim(id, alice), claims.claim(id, bob)]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const lost = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
  assert.equal(lost.reason.status, 409);
});

test("rescue books beds atomically and refuses when beds run out", async () => {
  const first = await reports.createReport({ lat: 28.71, lng: 77.11, people: 2, note: "" });
  await claims.claim(first.id, alice);
  await assert.rejects(claims.rescue(first.id, bob, { shelterId: "ajmeri" }), { status: 409 });
  const done = await claims.rescue(first.id, alice, { shelterId: "ajmeri" });
  assert.equal(done.status, "rescued");

  const second = await reports.createReport({ lat: 28.72, lng: 77.12, people: 2, note: "" });
  await claims.claim(second.id, bob);
  await assert.rejects(claims.rescue(second.id, bob, { shelterId: "ajmeri" }), { status: 409 });
  assert.equal((await reports.getReport(second.id)).status, "claimed");

  const { Item } = await doc.send(new GetCommand({ TableName: process.env.SHELTERS_TABLE, Key: { id: "ajmeri" } }));
  assert.equal(Item?.bedsFree, 1);
});

test("abandoned claims go back to open", async () => {
  const { id } = await reports.createReport({ lat: 28.73, lng: 77.13, people: 1, note: "" });
  await claims.claim(id, alice);
  await doc.send(new UpdateCommand({
    TableName: process.env.REPORTS_TABLE,
    Key: { id },
    UpdateExpression: "SET expiresAt = :past",
    ExpressionAttributeValues: { ":past": new Date(Date.now() - 1000).toISOString() },
  }));
  await jobs.expireClaims();
  const r = await reports.getReport(id);
  assert.equal(r.status, "open");
  assert.equal(r.claimedBy, undefined);
});

test("close needs the claimer or an open report", async () => {
  const { id } = await reports.createReport({ lat: 28.74, lng: 77.14, people: 1, note: "" });
  await claims.claim(id, alice);
  await assert.rejects(claims.close(id, bob, { reason: "not_found" }), { status: 409 });
  assert.equal((await claims.close(id, alice, { reason: "refused" })).status, "closed");
});

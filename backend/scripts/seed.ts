import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { BatchWriteCommand, DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import shelters from "./shelters.json" with { type: "json" };

const table = process.env.SHELTERS_TABLE;
if (!table) throw new Error("Set SHELTERS_TABLE");

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const code = () => Math.random().toString(36).slice(2, 8).toUpperCase();
const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

const items = shelters.map((s, i) => ({
  ...s,
  bedsFree: i % 5 === 4 ? 0 : Math.floor(s.capacity * (0.1 + Math.random() * 0.3)),
  bedsUpdatedAt: ago(i % 4 === 3 ? 300 : 10 + i * 7),
  staffCode: code(),
}));

for (let i = 0; i < items.length; i += 25) {
  await db.send(new BatchWriteCommand({
    RequestItems: { [table]: items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } })) },
  }));
}

console.table(items.map(({ id, name, bedsFree, staffCode }) => ({ id, name, bedsFree, staffCode })));

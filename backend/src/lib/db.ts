import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, QueryCommand, type QueryCommandInput } from "@aws-sdk/lib-dynamodb";

export const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

export const REPORTS = process.env.REPORTS_TABLE!;
export const SHELTERS = process.env.SHELTERS_TABLE!;

export const queryAll = async <T>(input: QueryCommandInput) => {
  const items: T[] = [];
  let ExclusiveStartKey: QueryCommandInput["ExclusiveStartKey"];
  do {
    const res = await db.send(new QueryCommand({ ...input, ExclusiveStartKey }));
    items.push(...((res.Items ?? []) as T[]));
    ExclusiveStartKey = res.LastEvaluatedKey;
  } while (ExclusiveStartKey);
  return items;
};

export const isConditionFailed = (err: unknown) =>
  err instanceof Error && err.name === "ConditionalCheckFailedException";

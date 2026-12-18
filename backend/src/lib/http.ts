import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import { z } from "zod";
import type { User } from "./types";

export type Event = APIGatewayProxyEventV2WithJWTAuthorizer;

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (statusCode: number, data: unknown): APIGatewayProxyStructuredResultV2 => ({
  statusCode,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(data),
});

export const parse = <T extends z.ZodType>(schema: T, event: Event): z.infer<T> => {
  let raw: unknown = {};
  if (event.body) {
    try {
      raw = JSON.parse(event.isBase64Encoded ? Buffer.from(event.body, "base64").toString() : event.body);
    } catch {
      throw new HttpError(400, "Invalid JSON");
    }
  }
  const result = schema.safeParse(raw);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? "Invalid input");
  return result.data;
};

export const user = (event: Event): User => {
  const c = event.requestContext.authorizer?.jwt?.claims;
  if (!c?.sub) throw new HttpError(401, "Sign in required");
  return {
    sub: String(c.sub),
    email: c.email ? String(c.email) : undefined,
    name: String(c.name ?? c.email ?? "Volunteer"),
    shelterId: c["custom:shelterId"] ? String(c["custom:shelterId"]) : undefined,
  };
};

export const param = (event: Event, key: string) => {
  const v = event.pathParameters?.[key];
  if (!v) throw new HttpError(400, `Missing ${key}`);
  return v;
};

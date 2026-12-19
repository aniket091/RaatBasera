import { createHash } from "node:crypto";
import { DeleteCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import webpush from "web-push";
import { z } from "zod";
import { db, queryAll } from "./db";

const SUBS = process.env.SUBS_TABLE!;
const PUSH_HOSTS = ["fcm.googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com"];

export const PushSub = z.object({
  endpoint: z.url({ protocol: /^https$/ }).refine((u) => {
    const host = new URL(u).hostname;
    return PUSH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
  }, "Unsupported push service"),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
  lang: z.enum(["en", "hi"]).default("en"),
});

type Sub = z.infer<typeof PushSub> & { id: string; topic: string };

const text = {
  newReport: {
    en: (n: number) => ({ title: "Someone needs help nearby", body: n === 1 ? "1 person out in the cold" : `${n} people out in the cold` }),
    hi: (n: number) => ({ title: "पास में किसी को मदद चाहिए", body: n === 1 ? "1 व्यक्ति ठंड में बाहर" : `${n} लोग ठंड में बाहर` }),
  },
  claimed: {
    en: (name: string) => ({ title: "A volunteer is on the way", body: `${name} took your report` }),
    hi: (name: string) => ({ title: "वॉलंटियर रास्ते में हैं", body: `${name} ने आपकी रिपोर्ट ली` }),
  },
  rescued: {
    en: (shelter: string) => ({ title: "They're safe tonight", body: `A bed was booked at ${shelter}` }),
    hi: (shelter: string) => ({ title: "आज रात वे सुरक्षित हैं", body: `${shelter} में बिस्तर बुक हुआ` }),
  },
};

export const subscribe = async (topic: string, sub: z.infer<typeof PushSub>, days?: number) => {
  const id = createHash("sha256").update(`${topic}|${sub.endpoint}`).digest("hex");
  await db.send(new PutCommand({
    TableName: SUBS,
    Item: { id, topic, ...sub, createdAt: new Date().toISOString(), ttl: days ? Math.floor(Date.now() / 1000) + days * 86_400 : undefined },
  }));
  return { ok: true };
};

const send = async <A>(topic: string, kind: keyof typeof text, arg: A, url: string, tag: string) => {
  const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, WEB_ORIGIN } = process.env;
  if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) return;
  webpush.setVapidDetails(WEB_ORIGIN?.startsWith("https://") ? WEB_ORIGIN : "https://github.com/aniket091/RaatBasera", VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
  const subs = await queryAll<Sub>({ TableName: SUBS, IndexName: "byTopic", KeyConditionExpression: "topic = :t", ExpressionAttributeValues: { ":t": topic } });
  await Promise.allSettled(subs.map(async (s) => {
    const msg = (text[kind][s.lang] as (a: A) => { title: string; body: string })(arg);
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify({ ...msg, url, tag }), { TTL: 3600 });
    } catch (err) {
      const code = (err as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.send(new DeleteCommand({ TableName: SUBS, Key: { id: s.id } }));
      else console.error("push failed", code);
    }
  }));
};

export const notifyNewReport = (id: string, people: number) => send("volunteers", "newReport", people, "/volunteer/", id);
export const notifyClaimed = (id: string, name: string) => send(`report#${id}`, "claimed", name, `/track/?id=${id}`, id);
export const notifyRescued = (id: string, shelter: string) => send(`report#${id}`, "rescued", shelter, `/track/?id=${id}`, id);

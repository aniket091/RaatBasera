import { test } from "node:test";
import assert from "node:assert/strict";
import { PushSub } from "../src/lib/push";

const keys = { p256dh: "BNc", auth: "x1" };

test("accepts real push services", () => {
  for (const endpoint of [
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://web.push.apple.com/abc",
    "https://wns2-sg2p.notify.windows.com/w/?token=abc",
  ]) assert.equal(PushSub.safeParse({ endpoint, keys }).success, true, endpoint);
});

test("rejects other hosts and plain http", () => {
  for (const endpoint of [
    "https://evil.example/fcm.googleapis.com",
    "https://fcm.googleapis.com.evil.example/x",
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://169.254.169.254/latest",
  ]) assert.equal(PushSub.safeParse({ endpoint, keys }).success, false, endpoint);
});

const KEY = process.env.NEXT_PUBLIC_VAPID_KEY ?? "";

export const pushSupported = () =>
  typeof window !== "undefined" && Boolean(KEY) && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const toBytes = (b64: string) => {
  const raw = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

export const pushSubscription = async () => {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("denied");
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(KEY) }));
  return sub.toJSON();
};

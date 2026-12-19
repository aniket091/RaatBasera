import { HttpError, json, param, parse, user, type Event } from "./lib/http";
import { byStatus, createReport, getReport, listActive, NewReport, publicView } from "./lib/reports";
import { allShelters, arrivals, Beds, getShelter, Join, joinShelter, nearest, setBeds } from "./lib/shelters";
import { createUpload, Upload } from "./lib/uploads";
import { claim, Close, close, release, Rescue, rescue } from "./lib/claims";
import { subscribe } from "./lib/alerts";
import { hoursAgo } from "./lib/geo";
import { notifyClaimed, notifyNewReport, notifyRescued, PushSub, subscribe as pushSubscribe } from "./lib/push";

const routes: Record<string, (e: Event) => Promise<unknown>> = {
  "POST /reports": async (e) => {
    const input = parse(NewReport, e);
    const created = await createReport(input);
    if (!created.merged) await notifyNewReport(created.id, input.people);
    return { ...created, shelters: await nearest(input, 3, input.people) };
  },
  "GET /reports/{id}": async (e) => {
    const r = await getReport(param(e, "id"));
    const shelter = r.shelterId ? await getShelter(r.shelterId).catch(() => undefined) : undefined;
    return publicView(r, shelter);
  },
  "GET /reports": async (e) => {
    user(e);
    return listActive();
  },
  "POST /reports/{id}/claim": async (e) => {
    const r = await claim(param(e, "id"), user(e));
    await notifyClaimed(r.id, r.claimedName?.split(" ")[0] ?? "A volunteer");
    return r;
  },
  "POST /reports/{id}/release": async (e) => release(param(e, "id"), user(e)),
  "POST /reports/{id}/rescue": async (e) => {
    const r = await rescue(param(e, "id"), user(e), parse(Rescue, e));
    const shelter = await getShelter(r.shelterId!).catch(() => undefined);
    await notifyRescued(r.id, shelter?.name ?? "a shelter");
    return r;
  },
  "POST /reports/{id}/watch": async (e) => {
    const r = await getReport(param(e, "id"));
    return pushSubscribe(`report#${r.id}`, parse(PushSub, e), 2);
  },
  "POST /push/volunteer": async (e) => {
    user(e);
    return pushSubscribe("volunteers", parse(PushSub, e));
  },
  "POST /reports/{id}/close": async (e) => close(param(e, "id"), user(e), parse(Close, e)),
  "POST /uploads": async (e) => createUpload(parse(Upload, e)),
  "GET /shelters": async (e) => {
    const lat = Number(e.queryStringParameters?.lat);
    const lng = Number(e.queryStringParameters?.lng);
    return Number.isFinite(lat) && Number.isFinite(lng) ? nearest({ lat, lng }, 100) : allShelters();
  },
  "PUT /shelters/{id}/beds": async (e) => setBeds(param(e, "id"), user(e), parse(Beds, e)),
  "POST /shelters/{id}/join": async (e) => joinShelter(param(e, "id"), user(e), parse(Join, e)),
  "GET /shelters/{id}/arrivals": async (e) => arrivals(param(e, "id"), user(e)),
  "POST /alerts/subscribe": async (e) => subscribe(user(e)),
  "GET /stats": async () => {
    const [open, claimed, rescued, shelters] = await Promise.all([
      byStatus("open", hoursAgo(24)),
      byStatus("claimed"),
      byStatus("rescued", hoursAgo(24)),
      allShelters(),
    ]);
    return {
      open: open.length,
      claimed: claimed.length,
      rescued: rescued.reduce((n, r) => n + (r.people ?? 1), 0),
      bedsFree: shelters.reduce((n, s) => n + s.bedsFree, 0),
      shelters: shelters.length,
    };
  },
};

export const handler = async (event: Event) => {
  const route = routes[event.routeKey];
  if (!route) return json(404, { error: "Not found" });
  try {
    return json(200, await route(event));
  } catch (err) {
    if (err instanceof HttpError) return json(err.status, { error: err.message });
    console.error(err);
    return json(500, { error: "Something went wrong" });
  }
};

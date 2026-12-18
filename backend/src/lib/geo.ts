import type { Point } from "./types";

const R = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;

export const distance = (a: Point, b: Point) => {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
};

export const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

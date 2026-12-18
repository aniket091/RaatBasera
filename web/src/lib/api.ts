export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const api = async <T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> => {
  const { token, headers, ...rest } = init;
  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(rest.body ? { "content-type": "application/json" } : {}),
      ...(token ? { authorization: token } : {}),
      ...headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Something went wrong");
  return data as T;
};

export type Stats = { open: number; claimed: number; rescued: number; bedsFree: number; shelters: number };

export type Shelter = {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  capacity: number;
  type: "men" | "women" | "family";
  bedsFree: number;
  bedsUpdatedAt: string;
  bedsUpdatedBy?: string;
  stale: boolean;
  distance?: number;
};

export type CreatedReport = { id: string; merged: boolean; shelters: Shelter[] };

export type ReportStatus = "open" | "claimed" | "rescued" | "closed";

export type TrackedReport = {
  id: string;
  status: ReportStatus;
  people: number;
  seenCount: number;
  createdAt: string;
  claimedAt?: string;
  volunteer?: string;
  rescuedAt?: string;
  closedAt?: string;
  closedReason?: "not_found" | "refused" | "helped_onsite" | "duplicate";
  shelter?: { name: string; address: string; lat: number; lng: number };
};

export type Face = { left: number; top: number; width: number; height: number };

export type FieldReport = {
  id: string;
  status: ReportStatus;
  lat: number;
  lng: number;
  people: number;
  note: string;
  seenCount: number;
  createdAt: string;
  lastSeenAt?: string;
  claimedBy?: string;
  claimedName?: string;
  claimedAt?: string;
  expiresAt?: string;
  photoUrl?: string;
  faces?: Face[];
};

export type Arrival = { id: string; people: number; rescuedAt: string; claimedName?: string; note?: string };

export type ReportStatus = "open" | "claimed" | "rescued" | "closed";

export type Point = { lat: number; lng: number };

export type Face = { left: number; top: number; width: number; height: number };

export type Report = Point & {
  id: string;
  status: ReportStatus;
  people: number;
  note: string;
  photoKey?: string;
  faces?: Face[];
  seenCount: number;
  createdAt: string;
  lastSeenAt?: string;
  claimedBy?: string;
  claimedName?: string;
  claimedAt?: string;
  expiresAt?: string;
  shelterId?: string;
  rescuedAt?: string;
  closedReason?: string;
  closedAt?: string;
  closedBy?: string;
};

export type Shelter = Point & {
  id: string;
  name: string;
  address: string;
  capacity: number;
  type: "men" | "women" | "family";
  bedsFree: number;
  bedsUpdatedAt: string;
  bedsUpdatedBy?: string;
  staffCode: string;
};

export type PublicShelter = Omit<Shelter, "staffCode"> & { stale: boolean; distance?: number };

export type User = { sub: string; email?: string; name: string; shelterId?: string };

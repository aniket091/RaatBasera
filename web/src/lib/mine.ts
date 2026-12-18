const KEY = "rb:reports";

export type Mine = { id: string; at: string };

export const myReports = (): Mine[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};

export const remember = (id: string) => {
  const list = myReports().filter((r) => r.id !== id);
  localStorage.setItem(KEY, JSON.stringify([{ id, at: new Date().toISOString() }, ...list].slice(0, 20)));
};

export const km = (m?: number) => (m == null ? "" : m < 1000 ? `${m} m` : `${(m / 1000).toFixed(1)} km`);

export const ago = (iso?: string, lang: "en" | "hi" = "en") => {
  if (!iso) return "";
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  const h = Math.round(min / 60);
  if (lang === "hi") {
    if (min < 1) return "अभी";
    if (min < 60) return `${min} मिनट पहले`;
    return h < 24 ? `${h} घंटे पहले` : `${Math.round(h / 24)} दिन पहले`;
  }
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
};

export const directions = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

export const DELHI = { lat: 28.6139, lng: 77.209 };

export const tonightLow = async ({ lat, lng } = DELHI) => {
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_min&current=temperature_2m&timezone=Asia%2FKolkata&forecast_days=2`,
  );
  const data = (await res.json()) as { current: { temperature_2m: number }; daily: { temperature_2m_min: number[] } };
  return { now: Math.round(data.current.temperature_2m), low: Math.round(Math.min(...data.daily.temperature_2m_min)) };
};

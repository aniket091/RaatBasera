"use client";

import { useCallback, useEffect, useState } from "react";

export type Fix = { lat: number; lng: number; accuracy: number };

export const useLocation = () => {
  const [fix, setFix] = useState<Fix>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setError("This browser can't share location");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(undefined);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setFix({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) });
        setLoading(false);
      },
      (e) => {
        setError(e.code === e.PERMISSION_DENIED ? "Location permission was denied" : "Couldn't get your location");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }, []);

  useEffect(locate, [locate]);

  return { fix, error, loading, locate };
};

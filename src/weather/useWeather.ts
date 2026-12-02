import { useCallback, useEffect, useState } from 'react';
import { l } from '../i18n/l10n';
import { fetchWeather, STOCKHOLM, type Weather } from './smhi';

const MINE = 'paw-promise-weather-mine';

/**
 * Today's weather for the scene. Stockholm by default; "my location" only after the person asks
 * (the browser shows its own permission prompt). The choice lasts for this browser session.
 */
export function useWeather() {
  const [weather, setWeather] = useState<Weather | null>(null);
  const [locating, setLocating] = useState(false);

  const load = useCallback(async (lat: number, lon: number, mine: boolean) => {
    const w = await fetchWeather(lat, lon, mine ? l('din plats', 'your location') : STOCKHOLM.place);
    if (w) setWeather(w);
  }, []);

  useEffect(() => {
    let mine: { lat: number; lon: number } | null = null;
    try {
      mine = JSON.parse(sessionStorage.getItem(MINE) ?? 'null');
    } catch {
      mine = null;
    }
    void load(mine?.lat ?? STOCKHOLM.lat, mine?.lon ?? STOCKHOLM.lon, Boolean(mine));
    const t = window.setInterval(() => void load(mine?.lat ?? STOCKHOLM.lat, mine?.lon ?? STOCKHOLM.lon, Boolean(mine)), 15 * 60 * 1000);
    return () => window.clearInterval(t);
  }, [load]);

  const locateMe = useCallback(() => {
    if (!('geolocation' in navigator)) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 100) / 100;
        const lon = Math.round(pos.coords.longitude * 100) / 100;
        try {
          sessionStorage.setItem(MINE, JSON.stringify({ lat, lon }));
        } catch {
          /* ignore */
        }
        void load(lat, lon, true).finally(() => setLocating(false));
      },
      () => setLocating(false),
      { maximumAge: 30 * 60 * 1000, timeout: 8000 },
    );
  }, [load]);

  return { weather, locateMe, locating };
}

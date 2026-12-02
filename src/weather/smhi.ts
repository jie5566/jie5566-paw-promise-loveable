import { l, type L } from '../i18n/l10n';

/**
 * Live weather for "today" in Memory Echo — from SMHI's open point forecast (SNOW1g v1, CC BY 4.0).
 * Free, no key, called straight from the browser. Only rounded coordinates are sent; nothing is stored
 * beyond this browser session (a 30-minute cache).
 */

export type WeatherKind = 'clear' | 'cloudy' | 'fog' | 'rain' | 'storm' | 'sleet' | 'snow';

export interface Weather {
  kind: WeatherKind;
  /** SMHI weather symbol 1–27. */
  symbol: number;
  temperature: number;
  description: L;
  place: L;
  night: boolean;
}

export const STOCKHOLM = { lat: 59.33, lon: 18.07, place: l('Stockholm', 'Stockholm') };

const words: Record<number, L> = {
  1: l('klart', 'clear'),
  2: l('nästan klart', 'mostly clear'),
  3: l('växlande molnighet', 'variable cloud'),
  4: l('halvklart', 'partly cloudy'),
  5: l('molnigt', 'cloudy'),
  6: l('mulet', 'overcast'),
  7: l('dimma', 'fog'),
  8: l('lätta regnskurar', 'light rain showers'),
  9: l('regnskurar', 'rain showers'),
  10: l('kraftiga regnskurar', 'heavy rain showers'),
  11: l('åskskurar', 'thunder showers'),
  12: l('lätta byar av snöblandat regn', 'light sleet showers'),
  13: l('byar av snöblandat regn', 'sleet showers'),
  14: l('kraftiga byar av snöblandat regn', 'heavy sleet showers'),
  15: l('lätta snöbyar', 'light snow showers'),
  16: l('snöbyar', 'snow showers'),
  17: l('kraftiga snöbyar', 'heavy snow showers'),
  18: l('lätt regn', 'light rain'),
  19: l('regn', 'rain'),
  20: l('kraftigt regn', 'heavy rain'),
  21: l('åska', 'thunder'),
  22: l('lätt snöblandat regn', 'light sleet'),
  23: l('snöblandat regn', 'sleet'),
  24: l('kraftigt snöblandat regn', 'heavy sleet'),
  25: l('lätt snöfall', 'light snowfall'),
  26: l('snöfall', 'snowfall'),
  27: l('kraftigt snöfall', 'heavy snowfall'),
};

function kindOf(symbol: number): WeatherKind {
  if (symbol <= 2) return 'clear';
  if (symbol <= 6) return 'cloudy';
  if (symbol === 7) return 'fog';
  if (symbol === 11 || symbol === 21) return 'storm';
  if ((symbol >= 12 && symbol <= 14) || (symbol >= 22 && symbol <= 24)) return 'sleet';
  if ((symbol >= 15 && symbol <= 17) || symbol >= 25) return 'snow';
  return 'rain';
}

/** Is the sun up? (Solar elevation from date and position; good to a few minutes.) */
export function isDark(lat: number, lon: number, d = new Date()): boolean {
  const rad = Math.PI / 180;
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  const day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - start) / 864e5;
  const decl = -23.44 * Math.cos(((2 * Math.PI) / 365) * (day + 10));
  const solarHours = d.getUTCHours() + d.getUTCMinutes() / 60 + lon / 15;
  const hourAngle = (solarHours - 12) * 15;
  const elevation =
    Math.asin(Math.sin(lat * rad) * Math.sin(decl * rad) + Math.cos(lat * rad) * Math.cos(decl * rad) * Math.cos(hourAngle * rad)) / rad;
  return elevation < -0.83;
}

const short: Record<WeatherKind, L> = {
  clear: l('klart', 'clear'),
  cloudy: l('mulet', 'cloudy'),
  fog: l('dimmigt', 'foggy'),
  rain: l('regnigt', 'rainy'),
  storm: l('stormigt', 'stormy'),
  sleet: l('slaskigt', 'sleety'),
  snow: l('snöigt', 'snowy'),
};

/** One or two words for the scene: "Regnigt", "Kallt och mulet", "Snöigt". */
export function weatherWord(w: Weather): L {
  const word = short[w.kind];
  const cold = w.temperature <= 0 && w.kind !== 'snow' && w.kind !== 'sleet';
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  return cold ? l(`Kallt och ${word.sv}`, `Cold and ${word.en}`) : l(cap(word.sv), cap(word.en));
}

const CACHE = 'paw-promise-weather';

export async function fetchWeather(lat: number, lon: number, place: L): Promise<Weather | null> {
  const la = Math.round(lat * 100) / 100;
  const lo = Math.round(lon * 100) / 100;
  const key = `${la},${lo}`;
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE) ?? 'null') as { key: string; at: number; w: Weather } | null;
    if (cached && cached.key === key && Date.now() - cached.at < 30 * 60 * 1000) return { ...cached.w, night: isDark(la, lo) };
  } catch {
    /* ignore */
  }
  try {
    const r = await fetch(`https://opendata-download-metfcst.smhi.se/api/category/snow1g/version/1/geotype/point/lon/${lo}/lat/${la}/data.json`, {
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { timeSeries?: { time: string; data: { symbol_code?: number; air_temperature?: number } }[] };
    const now = Date.now();
    const step = (j.timeSeries ?? []).reduce<{ time: string; data: { symbol_code?: number; air_temperature?: number } } | null>(
      (best, s) => (!best || Math.abs(Date.parse(s.time) - now) < Math.abs(Date.parse(best.time) - now) ? s : best),
      null,
    );
    const symbol = step?.data.symbol_code;
    if (!symbol || symbol < 1 || symbol > 27) return null;
    const w: Weather = {
      kind: kindOf(symbol),
      symbol,
      temperature: Math.round(step!.data.air_temperature ?? 0),
      description: words[symbol]!,
      place,
      night: isDark(la, lo),
    };
    try {
      sessionStorage.setItem(CACHE, JSON.stringify({ key, at: Date.now(), w }));
    } catch {
      /* ignore */
    }
    return w;
  } catch {
    return null;
  }
}

/**
 * The Site map's weather: the outdoor temperature, hour by hour over one year, that the heat sinks' profiles, the
 * network's heating curve and its design day run on (quickAnalysis.ts yearOutdoor, sinkKw). Measured Frankfurt years
 * of the Deutscher Wetterdienst (station 01420, the airport; scripts/dwd_weather.py), the synthetic typical year, or
 * a year from a file. Chosen in this browser (localStorage), the same for every site.
 */
import { useSyncExternalStore } from "react";
import { syntheticOutdoor } from "../../lib/demand";
import { readJson, writeJson } from "../../lib/storage";
import { weatherValues } from "../../lib/weatherGen";
import dwd from "./frankfurtDwd.json";

const HOURS = 8760;

export interface WeatherYear {
  id: string;
  label: string;
  temps: number[] | null; // 8760 hours from 1 January 00:00 UTC; null: the synthetic typical year
}

export const BUILT_IN: WeatherYear[] = [
  { id: "dwd-2025", label: "Frankfurt 2025 (DWD)", temps: dwd["2025"] },
  { id: "dwd-2024", label: "Frankfurt 2024 (DWD)", temps: dwd["2024"] },
  { id: "typical", label: "Typical year (synthetic)", temps: null },
];

const KEY = "site-weather";
const stored = readJson<WeatherYear | string | null>(KEY, null);
let current: WeatherYear =
  (typeof stored === "string" ? BUILT_IN.find((w) => w.id === stored) : stored?.temps?.length === HOURS ? stored : null) ?? BUILT_IN[0];
const subs = new Set<() => void>();

export const weatherYear = () => current;

/** Choose the weather: a built-in one is kept by its id, a file's with its hours. */
export function setWeatherYear(w: WeatherYear) {
  current = w;
  writeJson(KEY, BUILT_IN.includes(w) ? w.id : w);
  subs.forEach((f) => f());
}

/** The chosen weather, re-rendering on a change: put it in the dependencies of what is computed on it. */
export const useWeatherYear = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => current,
  );

// any time's hour in the 365-day year (29 February read as the 28th, the years before and after as the same year)
const Y0 = Date.UTC(2025, 0, 1);
const hourOf = (t: number) => {
  const d = new Date(t * 1000);
  const m = d.getUTCMonth();
  return Math.round((Date.UTC(2025, m, m === 1 ? Math.min(d.getUTCDate(), 28) : d.getUTCDate(), d.getUTCHours()) - Y0) / 3.6e6);
};

/** The chosen weather's outdoor temperature at given times (unix seconds), as lib/profile.ts generate asks for it. */
export const outdoorAt = (times: number[]): number[] => {
  const t = current.temps;
  return t ? times.map((x) => t[hourOf(x)]) : syntheticOutdoor(times);
};

/** A year from a file: one temperature (°C) per hour from 1 January 00:00, the last number on each line (lib/weatherGen.ts);
 * a leap year's 8784 hours without 29 February. A message when it is not a whole year of temperatures. */
export function weatherFromFile(name: string, text: string): WeatherYear | string {
  const v = weatherValues(text);
  if (v.length < HOURS) return `${name}: ${v.length} values; a whole year needs 8760 hours (8784 in a leap year), one temperature per line.`;
  const temps = v.length === HOURS + 24 ? [...v.slice(0, 59 * 24), ...v.slice(60 * 24)] : v.slice(0, HOURS);
  if (temps.some((x) => x < -60 || x > 60)) return `${name}: values outside −60 … 60 °C; the file needs the outdoor temperature in °C.`;
  return { id: `file:${name}:${Date.now()}`, label: name, temps };
}

/**
 * The heat sources report of the Site map (HeatReport.tsx): the data centers and the industrial waste heat (Plattform
 * für Abwärme) in the view as one list, its totals, and the heat by temperature class. Pure.
 */
import type { ExampleDataCenter, HeatSource } from "../../api";
import { DC_WASTE_HEAT_C, tempOf, TEMP_CLASSES } from "./pfa";

export interface ReportRow {
  kind: "This data center" | "Data center" | "Industry";
  name: string;
  place: string;
  kw: number | null; // a data center's capacity, a source's largest output
  mwh: number | null; // heat a year: reported (industry), or the capacity all year (a data center: an upper bound)
  tempC: number | null;
  km: number | null; // from the data center worked on
  basis: string; // what the figure is, or the potential's name
  source: string; // a link, or the register
}

export interface Point {
  name: string;
  lat: number;
  lon: number;
  kw: number;
  tempC?: number | null; // its waste heat's temperature, if known
}

/** Kilometres between two points (equirectangular: enough within a region). */
export function km(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const k = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return Math.hypot(a.lat - b.lat, k * (a.lon - b.lon)) * 111.32;
}

/** One row per data center and source, the largest heat first (the data center worked on at the top). */
export function reportRows(main: Point | null, dcs: ExampleDataCenter[], sources: HeatSource[]): ReportRow[] {
  const dist = (p: { lat: number; lon: number }) => (main ? km(main, p) : null);
  const own: ReportRow[] = main
    ? [{ kind: "This data center", name: main.name, place: "", kw: main.kw, mwh: (main.kw * 8760) / 1000, tempC: main.tempC ?? DC_WASTE_HEAT_C, km: 0, basis: "installed capacity, all year", source: "" }]
    : [];
  const rows: ReportRow[] = [
    ...dcs
      .filter((d) => d.name !== main?.name)
      .map((d) => ({ kind: "Data center" as const, name: d.name, place: d.address, kw: d.heatKw, mwh: (d.heatKw * 8760) / 1000, tempC: DC_WASTE_HEAT_C, km: dist(d), basis: d.basis, source: d.source })),
    ...sources.map((s) => ({
      kind: "Industry" as const,
      name: s.company ?? s.site ?? "–",
      place: [s.street, [s.plz, s.city].filter(Boolean).join(" ")].filter(Boolean).join(", "),
      kw: s.max_kw,
      mwh: s.mwh,
      tempC: tempOf(s),
      km: dist(s),
      basis: s.name ?? "",
      source: "Plattform für Abwärme",
    })),
  ];
  return [...own, ...rows.sort((a, b) => (b.mwh ?? 0) - (a.mwh ?? 0))];
}

/** Totals per kind and per temperature class (TEMP_CLASSES, then "unknown"): count, kW and MWh a year. */
export function reportTotals(rows: ReportRow[]) {
  const sum = (rs: ReportRow[]) => ({ n: rs.length, kw: rs.reduce((a, r) => a + (r.kw ?? 0), 0), mwh: rs.reduce((a, r) => a + (r.mwh ?? 0), 0) });
  const dcs = rows.filter((r) => r.kind !== "Industry");
  const industry = rows.filter((r) => r.kind === "Industry");
  const classOf = (t: number | null) => (t == null ? -1 : TEMP_CLASSES.findIndex((c) => t < c.upTo));
  const classes = [...TEMP_CLASSES.map((c, i) => ({ ...c, i })), { upTo: NaN, color: "#969696", label: "unknown", i: -1 }].map((c) => ({
    label: c.label,
    color: c.color,
    dcs: sum(dcs.filter((r) => classOf(r.tempC) === c.i)),
    industry: sum(industry.filter((r) => classOf(r.tempC) === c.i)),
  }));
  return { dcs: sum(dcs), industry: sum(industry), classes };
}

const cell = (v: string | number | null) => {
  const s = v == null ? "" : String(v);
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** The rows as CSV (semicolons, as German spreadsheets read them; plain decimal points). */
export function reportCsv(rows: ReportRow[]): string {
  const head = ["kind", "name", "place", "kw", "mwh_per_year", "temperature_c", "km", "basis", "source"];
  const lines = rows.map((r) => [r.kind, r.name, r.place, r.kw, r.mwh == null ? null : Math.round(r.mwh), r.tempC, r.km == null ? null : Math.round(r.km * 10) / 10, r.basis, r.source].map(cell).join(";"));
  return [head.join(";"), ...lines].join("\n") + "\n";
}

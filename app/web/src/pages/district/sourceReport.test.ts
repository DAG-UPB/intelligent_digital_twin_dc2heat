import { describe, expect, it } from "vitest";
import type { ExampleDataCenter, HeatSource } from "../../api";
import { km, reportCsv, reportRows, reportTotals } from "./sourceReport";

const dc = (name: string, heatKw: number, lat = 50.1, lon = 8.7): ExampleDataCenter => ({ name, address: "A 1", lat, lon, heatKw, basis: "IT", source: "https://x" });
const src = (mwh: number, temp_c: number | null, lat = 50.2): HeatSource =>
  ({ id: 1, company: "Works; Ltd", site: null, street: "B 2", plz: "60311", city: "Frankfurt", name: "Kühlturm", mwh, max_kw: 500, temp_c, temp_range: null, lat, lon: 8.7 }) as HeatSource;

describe("heat sources report", () => {
  const main = { name: "Ours", lat: 50.1, lon: 8.7, kw: 1000 };
  const rows = reportRows(main, [dc("Ours", 1000), dc("Small", 100), dc("Big", 5000)], [src(20_000, 95), src(10, null)]);

  it("puts the data center worked on first, once, then the largest heat", () => {
    expect(rows.map((r) => r.name)).toEqual(["Ours", "Big", "Works; Ltd", "Small", "Works; Ltd"]);
    expect(rows[1].mwh).toBe(43_800); // 5 MW all year: the upper bound
    expect(rows[2].km).toBeCloseTo(km(main, { lat: 50.2, lon: 8.7 }), 6);
    expect(rows[2].km).toBeCloseTo(11.1, 1);
  });

  it("adds up per kind and per temperature class", () => {
    const t = reportTotals(rows);
    expect(t.dcs).toEqual({ n: 3, kw: 6100, mwh: 6100 * 8.76 });
    expect(t.industry.mwh).toBe(20_010);
    expect(t.classes.find((c) => c.label === "≥ 90 °C")!.industry.mwh).toBe(20_000);
    expect(t.classes.find((c) => c.label === "unknown")!.industry.n).toBe(1);
    expect(t.classes.find((c) => c.label === "25–60 °C")!.dcs.n).toBe(3);
  });

  it("writes CSV a spreadsheet reads, quoting a semicolon", () => {
    const csv = reportCsv(rows).split("\n");
    expect(csv[0]).toBe("kind;name;place;kw;mwh_per_year;temperature_c;km;basis;source");
    expect(csv[3]).toBe('Industry;"Works; Ltd";B 2, 60311 Frankfurt;500;20000;95;11.1;Kühlturm;Plattform für Abwärme');
  });
});

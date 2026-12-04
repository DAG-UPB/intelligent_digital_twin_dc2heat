import { describe, expect, it } from "vitest";
import { DEFAULT_DISTRICT } from "../../lib/demand";
import { sinkKw, yearOutdoor } from "./quickAnalysis";
import { buildingKw } from "./network";
import { BUILT_IN, outdoorAt, setWeatherYear, weatherFromFile, weatherYear } from "./weatherYear";

const byId = (id: string) => BUILT_IN.find((w) => w.id === id)!;

describe("the Site map's weather", () => {
  it("defaults to the measured Frankfurt 2025; both DWD years are whole and plausible", () => {
    expect(weatherYear().id).toBe("dwd-2025");
    for (const id of ["dwd-2024", "dwd-2025"]) {
      const t = byId(id).temps!;
      expect(t).toHaveLength(8760);
      const mean = t.reduce((a, b) => a + b, 0) / t.length;
      expect(mean).toBeGreaterThan(10);
      expect(mean).toBeLessThan(14);
      expect(Math.min(...t)).toBeLessThan(-5);
    }
  });

  it("reads any time as its hour of the year: 1 January 00:00 UTC is the first, 29 February the 28th", () => {
    setWeatherYear(byId("dwd-2024"));
    const t = byId("dwd-2024").temps!;
    const at = (y: number, m: number, d: number, h: number) => outdoorAt([Date.UTC(y, m, d, h) / 1000])[0];
    expect(at(2025, 0, 1, 0)).toBe(t[0]);
    expect(at(2024, 11, 31, 23)).toBe(t[8759]);
    expect(at(2024, 1, 29, 5)).toBe(at(2024, 1, 28, 5));
  });

  it("a change of weather reaches the sinks' years and the network's cached ones", () => {
    const s = { ...DEFAULT_DISTRICT, houses: 10 };
    setWeatherYear(byId("typical"));
    const typical = { out: Math.min(...yearOutdoor()), peak: Math.max(...sinkKw(s)), net: Math.max(...buildingKw(s)) };
    setWeatherYear(byId("dwd-2025"));
    expect(Math.min(...yearOutdoor())).toBe(Math.min(...byId("dwd-2025").temps!));
    expect(Math.min(...yearOutdoor())).toBeLessThan(typical.out);
    expect(Math.max(...sinkKw(s))).not.toBeCloseTo(typical.peak, 3);
    expect(Math.max(...buildingKw(s))).toBeCloseTo(Math.max(...sinkKw(s)), 6);
  });

  it("a file: a whole year of hourly °C, a leap year without 29 February, else a message", () => {
    const lines = (n: number, v = (i: number) => i / 1000) => ["time;temp", ...Array.from({ length: n }, (_, i) => `h${i};${String(v(i)).replace(".", ",")}`)].join("\n");
    const year = weatherFromFile("a.csv", lines(8760));
    expect(typeof year).toBe("object");
    expect((year as { temps: number[] }).temps[8759]).toBeCloseTo(8.759);
    const leap = weatherFromFile("b.csv", lines(8784)) as { temps: number[] };
    expect(leap.temps).toHaveLength(8760);
    expect(leap.temps[59 * 24]).toBeCloseTo((60 * 24) / 1000); // 1 March follows 28 February
    expect(weatherFromFile("c.csv", lines(100))).toMatch(/100 values/);
    expect(weatherFromFile("d.csv", lines(8760, () => 290))).toMatch(/°C/);
  });
});

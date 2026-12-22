import { expect, test } from "vitest";
import { newDataCenter, withDataCenter } from "./dcForm";

const form = { name: " DC A ", mw: 2.5, source: "https://example.org/a", basis: "" };

test("a filled form becomes an entry in kW at the spot; a missing name, capacity or bad link says why", () => {
  expect(newDataCenter(form, [50.1234567, 8.7654321])).toEqual({
    name: "DC A",
    address: "",
    lat: 50.123457,
    lon: 8.765432,
    heatKw: 2500,
    basis: "2.5 MW, added by hand",
    source: "https://example.org/a",
  });
  expect(newDataCenter({ ...form, name: " " }, [50, 8])).toBe("Give it a name");
  expect(newDataCenter({ ...form, mw: 0 }, [50, 8])).toBe("Give its capacity in MW");
  expect(newDataCenter({ ...form, source: "javascript:x" }, [50, 8])).toMatch(/web link/);
  expect(newDataCenter({ ...form, source: "" }, [50, 8])).toMatchObject({ source: "" });
});

test("adding one of the same name replaces it", () => {
  const a = newDataCenter(form, [50, 8]) as Exclude<ReturnType<typeof newDataCenter>, string>;
  const b = { ...a, heatKw: 9000 };
  expect(withDataCenter([a], b)).toEqual([b]);
  expect(withDataCenter([a], { ...a, name: "B" })).toHaveLength(2);
});

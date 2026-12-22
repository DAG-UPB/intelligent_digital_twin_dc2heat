/**
 * The Site map's own data centers, added by hand: the form's fields → an entry of the machine-local examples file
 * (PUT /api/district/examples, the same list an assistant writes with save_examples).
 */
import type { ExampleDataCenter } from "../../api";

export interface DcForm {
  name: string;
  mw: number; // installed capacity, MW
  source: string; // where the figure comes from, a web link (optional)
  basis: string; // what the figure is (optional)
}

/** The entry for a spot on the map, or the reason it cannot be one (shown under the form). */
export function newDataCenter(f: DcForm, at: [number, number], address = ""): ExampleDataCenter | string {
  const name = f.name.trim();
  if (!name) return "Give it a name";
  if (!(f.mw > 0)) return "Give its capacity in MW";
  const source = f.source.trim();
  if (source && !/^https?:\/\//.test(source)) return "The source must be a web link (https://…)";
  return { name, address, lat: +at[0].toFixed(6), lon: +at[1].toFixed(6), heatKw: Math.round(f.mw * 1000), basis: f.basis.trim() || `${f.mw} MW, added by hand`, source };
}

/** The list with one data center added, replacing one of the same name (names are what the list shows). */
export const withDataCenter = (list: ExampleDataCenter[], d: ExampleDataCenter) => [...list.filter((e) => e.name !== d.name), d];

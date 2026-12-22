/**
 * Site map: the other data centers around, added by hand (or by an assistant: save_examples). "+ Data center", a click
 * on the map, then name, capacity and source: saved in the machine-local examples file (never committed) and drawn
 * with the example data centers. Each can be removed again.
 */
import { useState } from "react";
import { saveMapExamples, type ExampleDataCenter } from "../../api";
import { errorMessage } from "../../lib/errors";
import { NumberField } from "../../ui/NumberField";
import { heatLabel } from "./frankfurtDataCenters";
import { newDataCenter, withDataCenter } from "./dcForm";

interface Props {
  list: ExampleDataCenter[]; // the data centers (useOtherLayers keeps them and draws them)
  setList: (l: ExampleDataCenter[]) => void;
  placing: boolean; // the next map click picks the spot
  onPlacing: (on: boolean) => void;
  spot: [number, number] | null; // the spot picked
  onSpot: (at: [number, number] | null) => void;
  onUseAsMain: (d: ExampleDataCenter) => void; // the site's data center moves there
  setStatus: (s: string | null) => void;
}

export default function OtherDataCenters({ list, setList, placing, onPlacing, spot, onSpot, onUseAsMain, setStatus }: Props) {
  const [form, setForm] = useState({ name: "", mw: 1, source: "", basis: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (next: ExampleDataCenter[], done: string) => {
    setBusy(true);
    setError(null);
    try {
      const stored = await saveMapExamples(next);
      setList(stored);
      setStatus(done);
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const add = async () => {
    const d = spot && newDataCenter(form, spot);
    if (typeof d === "string" || !d) return setError(d || "Click its place on the map first");
    if (await save(withDataCenter(list, d), `Added ${d.name} to the map`)) {
      onSpot(null);
      setForm({ name: "", mw: 1, source: "", basis: "" });
    }
  };
  const remove = (d: ExampleDataCenter) =>
    confirm(`Remove ${d.name} from the map?`) && save(list.filter((e) => e !== d), `Removed ${d.name} from the map`);
  const cancel = () => (onSpot(null), onPlacing(false), setError(null));

  return (
    <div className="site__atlas" aria-label="Other data centers">
      <span className="caps">Other data centers ({list.length})</span>
      {list.length > 0 && (
        <ul className="site__dcs">
          {list.map((d) => (
            <li key={d.name}>
              <span title={d.basis}>
                {d.name} · {heatLabel(d.heatKw)}
              </span>
              <button type="button" className="btn btn--xs" onClick={() => onUseAsMain(d)} aria-label={`Use ${d.name} as the main data center`} title="Make it the site's data center (unsaved until Save)">
                Use as main
              </button>
              <button type="button" className="btn btn--xs" onClick={() => remove(d)} disabled={busy} aria-label={`Remove ${d.name}`} title="Remove from the map">
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {!spot && (
        <div className="site__buttons">
          <button type="button" className={`btn btn--sm${placing ? " btn--on" : ""}`} aria-pressed={placing} onClick={() => (placing ? cancel() : onPlacing(true))}>
            {placing ? "Click its place on the map… (cancel)" : "+ Data center"}
          </button>
        </div>
      )}
      {spot && (
        <form
          className="site__atlas"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input className="field field--sm" placeholder="Name, e.g. operator and site" aria-label="Data center name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
          <NumberField label="Installed capacity" unit="MW" step={0.1} value={form.mw} onChange={(mw) => setForm({ ...form, mw })} />
          <input className="field field--sm" placeholder="Source link (https://…)" aria-label="Source link" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
          <input className="field field--sm" placeholder="What the figure is, e.g. IT capacity 2024" aria-label="What the figure is" value={form.basis} onChange={(e) => setForm({ ...form, basis: e.target.value })} />
          <div className="site__buttons">
            <button type="submit" className="btn btn--sm btn--primary" disabled={busy}>
              Add
            </button>
            <button type="button" className="btn btn--sm" onClick={cancel}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {error && (
        <div className="site__hint" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}

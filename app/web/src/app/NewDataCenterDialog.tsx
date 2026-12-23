/**
 * "New data center…": a data center without measurements yet, for a site to plan (its place, its heat consumers, a P&ID to draw),
 * started from the Blank example; or from a saved project file (Save project, of any data center), whose site, graphs and models it
 * takes. The backend makes it in the data version open (POST /api/data-versions/new); then the app opens it.
 */
import { useState } from "react";
import { newDataCenter } from "../api";
import { switchDataset } from "../dataset";
import { errorMessage } from "../lib/errors";
import { Dialog } from "../ui/Dialog";
import { ErrorBanner } from "../ui/ErrorBanner";
import { Field } from "../ui/Field";

export function NewDataCenterDialog({ version, onClose, project: given }: { version: string; onClose: () => void; project?: { file: string; doc: unknown } }) {
  const [name, setName] = useState(given ? given.file.replace(/\.json$/i, "").replace(/[_-]+/g, " ") : "");
  const [kind, setKind] = useState("real");
  const [project, setProject] = useState(given ?? null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const pick = async (f: File | undefined) => {
    if (!f) return setProject(null);
    try {
      setProject({ file: f.name, doc: JSON.parse(await f.text()) });
      if (!name.trim()) setName(f.name.replace(/\.json$/i, "").replace(/[_-]+/g, " "));
    } catch (e) {
      setError(`${f.name}: ${errorMessage(e)}`);
    }
  };
  const make = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await newDataCenter({ name: name.trim(), kind, project: project?.doc });
      switchDataset(r.id); // reloads into the new data center
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  return (
    <Dialog label="New data center" onClose={onClose} className="dialog--narrow">
      <h2>New data center</h2>
      <p>
        A data center without measurements yet, for a site to plan: place it and its heat consumers on the Site map, draw its plant. Its data comes later. It is made
        in {version}.
      </p>
      <div className="add-dc__fields">
        <Field label="Name">
          <input type="text" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="e.g. Solmsstraße 18 · Frankfurt" />
        </Field>
        <Field label="Kind">
          <select className="field" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="real">Real data center</option>
            <option value="testbed">Testbed</option>
            <option value="simulation">Simulation</option>
          </select>
        </Field>
        <Field label="Start from a project file (optional)">
          <input type="file" className="field" accept=".json,application/json" onChange={(e) => void pick(e.target.files?.[0])} aria-label="Project file" />
        </Field>
      </div>
      {project && <p className="muted">{`From ${project.file}: its site, graphs, equations and models.`}</p>}
      <ErrorBanner error={error} />
      <div className="dialog__actions">
        <button type="button" className="btn btn--pill" onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--pill btn--primary" onClick={make} disabled={busy || !name.trim()}>
          {busy ? "Making it…" : "Make data center"}
        </button>
      </div>
    </Dialog>
  );
}

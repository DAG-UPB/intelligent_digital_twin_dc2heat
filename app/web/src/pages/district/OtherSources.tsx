/**
 * Site map: other heat sources around the data center, in a window of their own over the map (the panel's "Other
 * sources" opens it), so the panel's steps stay as they are. Each kind is switched on with its box: the other data
 * centers (the example layer, and adding one by hand: OtherDataCenters) and industrial waste heat (the Plattform für
 * Abwärme: HeatSourcesPanel). Closing the window keeps what is on the map; it is only hidden. `MapKey`, at the map's
 * bottom right, says which circle is which and switches each kind on and off (the same switches as the window's).
 */
import { useEffect, useRef, useState } from "react";
import type L from "leaflet";
import { fetchMapExamples, type ExampleDataCenter, type HeatSource } from "../../api";
import { drawExampleDataCenters } from "./drawSite";
import HeatSourcesPanel from "./HeatSourcesPanel";
import { TEMP_CLASSES } from "./pfa";
import OtherDataCenters from "./OtherDataCenters";

/** What of the other sources is on the map: the data centers' layer and the PfA's (both off until switched on); the
 * data centers of the local file, drawn without the one that is the site's own (`current`, its bubble shows it). */
export function useOtherLayers(map: { current: L.Map | null }, examples: L.LayerGroup, current: string | null) {
  const [dcs, setDcs] = useState(false); // as useSiteMap leaves the layer off at first
  const [industry, setIndustry] = useState(false);
  const [list, setList] = useState<ExampleDataCenter[]>([]);
  useEffect(() => void fetchMapExamples().then(setList, () => undefined), []);
  // redrawn only when what it shows changes: useSiteMap drew the built-in ones, and a redraw re-creates every label
  const drawn = useRef("");
  useEffect(() => {
    const shown = list.filter((d) => d.name !== current);
    const key = JSON.stringify(shown);
    if (key === drawn.current || (!drawn.current && !shown.length)) return;
    drawn.current = key;
    drawExampleDataCenters(examples, shown);
  }, [examples, list, current]);
  // the layer control (top right) switches the same layer: the key's checkbox follows it
  useEffect(() => {
    const m = map.current;
    const follow = (e: L.LayersControlEvent) => void (e.layer === examples && setDcs(e.type === "overlayadd"));
    m?.on("overlayadd overlayremove", follow as L.LeafletEventHandlerFn);
    return () => void m?.off("overlayadd overlayremove", follow as L.LeafletEventHandlerFn);
  }, [map, examples]);
  const showDcs = (on: boolean) => {
    setDcs(on);
    const m = map.current;
    if (m) void (on ? examples.addTo(m) : m.removeLayer(examples));
  };
  return { dcs, showDcs, industry, setIndustry, list, setList };
}
export type OtherLayers = ReturnType<typeof useOtherLayers>;

interface Props {
  shown: OtherLayers;
  open: boolean;
  onClose: () => void;
  map: { current: L.Map | null };
  bounds: L.LatLngBounds | null;
  extra: HeatSource | null; // the PfA source taken as a second source
  onExtra: (s: HeatSource | null) => void;
  placing: boolean;
  onPlacing: (on: boolean) => void;
  spot: [number, number] | null;
  onSpot: (at: [number, number] | null) => void;
  onUseAsMain: (d: ExampleDataCenter) => void;
  setStatus: (s: string | null) => void;
}

export default function OtherSources({ shown, open, onClose, map, bounds, extra, onExtra, placing, onPlacing, spot, onSpot, onUseAsMain, setStatus }: Props) {
  const { dcs, showDcs, industry, setIndustry } = shown;
  return (
    <section className="quick others" aria-label="Other heat sources" hidden={!open}>
      <header className="quick__head">
        <span className="caps">Other heat sources</span>
        <button type="button" className="btn btn--xs" aria-label="Close other heat sources" title="Close (what is shown stays on the map)" onClick={onClose}>
          ×
        </button>
      </header>
      <div className="quick__body">
        <label className="net__show">
          <input type="checkbox" checked={dcs} onChange={(e) => showDcs(e.target.checked)} /> Data centers
        </label>
        {dcs && <OtherDataCenters list={shown.list} setList={shown.setList} placing={placing} onPlacing={onPlacing} spot={spot} onSpot={onSpot} onUseAsMain={onUseAsMain} setStatus={setStatus} />}
        <label className="net__show">
          <input type="checkbox" checked={industry} onChange={(e) => setIndustry(e.target.checked)} /> Industrial waste heat
          (Plattform für Abwärme)
        </label>
        {industry && <HeatSourcesPanel map={map} bounds={bounds} selected={extra} onSelect={onExtra} setStatus={setStatus} autoLoad />}
      </div>
    </section>
  );
}

/** The map's key at its bottom right: which circle is which, each kind switched on or off here; the data center worked
 * on picked from the data centers on the map (the site's moves there: an unsaved edit); the window for more. */
export function MapKey({ shown, current, onPick, sinks, onSinks, onMore, onReport }: { shown: OtherLayers; current: string | null; onPick: (d: ExampleDataCenter) => void; sinks: boolean; onSinks: (on: boolean) => void; onMore: () => void; onReport: () => void }) {
  const row = (dot: string, label: string, on: boolean, set: (on: boolean) => void) => (
    <label className="mapkey__row">
      <input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} aria-label={label} />
      <i className={`mapkey__dot mapkey__dot--${dot}`} />
      {label}
    </label>
  );
  const others = shown.list.filter((d) => d.name !== current);
  const [min, setMin] = useState(() => localStorage.getItem("site-mapkey-min") !== "0"); // folded until the user opens it; then as they left it
  const fold = (m: boolean) => {
    setMin(m);
    localStorage.setItem("site-mapkey-min", m ? "1" : "0");
  };
  if (min)
    return (
      <section className="mapkey mapkey--min" aria-label="Map key">
        <div className="mapkey__head">
          <span className="caps">Map key</span>
          <button type="button" className="btn btn--xs site__min" onClick={() => fold(false)} aria-expanded={false} aria-label="Show the map key" title="Show the map key">
            +
          </button>
        </div>
      </section>
    );
  return (
    <section className="mapkey" aria-label="Map key">
      <div className="mapkey__head">
        <span className="caps">Map key</span>
        <button type="button" className="btn btn--xs site__min" onClick={() => fold(true)} aria-expanded aria-label="Minimise the map key" title="Minimise the map key">
          −
        </button>
      </div>
      <label className="mapkey__row" title="The data center you work on: pick another one on the map (Save keeps it)">
        <span className="mapkey__pad" />
        <i className="mapkey__dot mapkey__dot--main" />
        <select
          className="field field--sm mapkey__select"
          aria-label="This data center"
          value=""
          onChange={(e) => {
            const d = others.find((o) => o.name === e.target.value);
            if (d) onPick(d);
          }}
        >
          <option value="">{current ?? "This data center"}</option>
          {others.map((d) => (
            <option key={d.name} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      {row("dc", "Other data centers", shown.dcs, shown.showDcs)}
      {row("industry", "Industrial waste heat", shown.industry, shown.setIndustry)}
      {shown.industry && (
        <div className="site__legend mapkey__temps" aria-label="Temperature of the waste heat">
          {TEMP_CLASSES.map((c) => (
            <span key={c.color}>
              <i style={{ background: c.color }} />
              {c.label}
            </span>
          ))}
        </div>
      )}
      {row("sink", "Heat sinks", sinks, onSinks)}
      <button type="button" className="btn btn--xs" onClick={onMore} title="Add a data center, load the industrial waste heat of the view">
        Other sources…
      </button>
      <button type="button" className="btn btn--xs" onClick={onReport} title="Every heat source in the view as a table, its totals and temperatures; export it">
        Report…
      </button>
    </section>
  );
}

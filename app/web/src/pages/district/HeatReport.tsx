/**
 * Site map › Map key › Report: every heat source in the view, the data centers (the one worked on, the others on the
 * map) and the industrial waste heat of the Plattform für Abwärme, as a table with its totals and the heat by
 * temperature; exported as an HTML report or a CSV file. The industrial sources are read for the view when it opens.
 */
import { useEffect, useState } from "react";
import type L from "leaflet";
import { fetchHeatSources, type ExampleDataCenter, type HeatSource } from "../../api";
import { exportDialog } from "../../lib/exportHtml";
import { errorMessage } from "../../lib/errors";
import { fmt } from "../../lib/format";
import { BarChart } from "../../ui/BarChart";
import { Dialog } from "../../ui/Dialog";
import { reportCsv, reportRows, reportTotals, type Point } from "./sourceReport";
import { ATTRIBUTION, MAX_BOX_KM, tempColor } from "./pfa";
import { boxKm } from "./waermeatlas";

export default function HeatReport({ bounds, main, dcs, onClose }: { bounds: L.LatLngBounds; main: Point | null; dcs: ExampleDataCenter[]; onClose: () => void }) {
  // the view, or, zoomed out further than the sources are read, the 40 × 40 km around the data center
  const seen: [number, number, number, number] = [bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast()];
  const around = main && Math.max(boxKm(seen).width, boxKm(seen).height) > MAX_BOX_KM;
  const half = MAX_BOX_KM / 2 / 111.32;
  const box: [number, number, number, number] = around
    ? [main.lat - half, main.lon - half / Math.cos((main.lat * Math.PI) / 180), main.lat + half, main.lon + half / Math.cos((main.lat * Math.PI) / 180)]
    : seen;
  const view = boxKm(box);
  const tooBig = Math.max(view.width, view.height) > MAX_BOX_KM + 0.1;
  const [sources, setSources] = useState<HeatSource[] | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (tooBig) return setNote(`Industrial waste heat: zoom in, it is read for at most ${MAX_BOX_KM} × ${MAX_BOX_KM} km.`);
    fetchHeatSources(box).then(
      (b) => {
        setSources(b.sources);
        if (b.truncated) setNote("Industrial waste heat: only the largest sources of the view.");
      },
      (e) => setNote(`Industrial waste heat: ${errorMessage(e)}`),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the view as the report was opened
  }, []);

  const inView = dcs.filter((d) => d.lat >= box[0] && d.lon >= box[1] && d.lat <= box[2] && d.lon <= box[3]);
  const rows = reportRows(main, inView, sources ?? []);
  const t = reportTotals(rows);
  const gwh = (mwh: number) => fmt(mwh / 1000, 1);
  const title = around ? "Heat sources around the data center" : "Heat sources in the view";

  const csv = () => {
    const url = URL.createObjectURL(new Blob(["\ufeff" + reportCsv(rows)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `heat-sources-${new Date().toISOString().slice(0, 10)}.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <Dialog label={title} onClose={onClose} className="net__dialog">
      <div className="net__dialog-head">
        <h2>{title}</h2>
        <div className="net__dialog-head" data-no-export>
          <button type="button" className="btn btn--sm" onClick={(e) => exportDialog(e.currentTarget, main?.name)} title="This report as an HTML file, to open in any browser or print">
            Export as HTML
          </button>
          <button type="button" className="btn btn--sm" onClick={csv} title="The table as a CSV file for a spreadsheet">
            Table as CSV
          </button>
          <button type="button" className="btn btn--ghost" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
      </div>
      <p className="muted">
        {`${fmt(view.width, 1)} × ${fmt(view.height, 1)} km${main ? ` around ${main.name}` : ""}.`}{" "}
        A data center&apos;s heat a year is its capacity all year: an upper bound, its real heat follows its load.
        {note && ` ${note}`}
      </p>

      <div className="report__kpis">
        <div className="kpi">
          <span className="caps">Data centers</span>
          <b>{`${fmt(t.dcs.n)} · ${fmt(t.dcs.kw / 1000, 1)} MW`}</b>
          <span className="muted">{`up to ${gwh(t.dcs.mwh)} GWh/a`}</span>
        </div>
        <div className="kpi">
          <span className="caps">Industrial waste heat</span>
          <b>{sources ? `${fmt(t.industry.n)} · ${gwh(t.industry.mwh)} GWh/a` : "–"}</b>
          <span className="muted">reported, Plattform für Abwärme</span>
        </div>
        <div className="kpi">
          <span className="caps">Together</span>
          <b>{`${gwh(t.dcs.mwh + t.industry.mwh)} GWh/a`}</b>
          <span className="muted">{`${fmt(rows.length)} sources`}</span>
        </div>
      </div>

      <BarChart
        label="Heat a year by temperature, GWh/a"
        groups={t.classes
          .filter((c) => c.dcs.n || c.industry.n)
          .map((c) => ({
            label: c.label,
            bars: [
              { label: "Industrial waste heat, GWh/a", value: c.industry.mwh / 1000, color: "#e34a33", text: gwh(c.industry.mwh) },
              { label: "Data centers at full capacity, GWh/a", value: c.dcs.mwh / 1000, color: "#7f1d1d", text: gwh(c.dcs.mwh) },
            ],
          }))}
      />

      <table className="report__table">
        <thead>
          <tr>
            <th>Source</th>
            <th>Where</th>
            <th className="num">kW</th>
            <th className="num">MWh/a</th>
            <th className="num">°C</th>
            <th className="num">km</th>
            <th>What</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td>
                <i className="report__dot" style={{ background: r.kind === "Industry" ? tempColor(r.tempC) : "#fc8d59", borderColor: r.kind === "Industry" ? undefined : "#7f1d1d" }} />
                {r.source.startsWith("https://") ? (
                  <a href={r.source} target="_blank" rel="noreferrer">
                    {r.name}
                  </a>
                ) : (
                  r.name
                )}
                <span className="muted">{` · ${r.kind}`}</span>
              </td>
              <td>{r.place}</td>
              <td className="num">{r.kw == null ? "–" : fmt(r.kw)}</td>
              <td className="num">{r.mwh == null ? "–" : fmt(r.mwh)}</td>
              <td className="num">{r.tempC == null ? "–" : fmt(r.tempC)}</td>
              <td className="num">{r.km == null ? "–" : fmt(r.km, 1)}</td>
              <td>{r.basis}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted">{`Data centers: public web pages (each linked), places from OpenStreetMap (ODbL). ${ATTRIBUTION}.`}</p>
    </Dialog>
  );
}

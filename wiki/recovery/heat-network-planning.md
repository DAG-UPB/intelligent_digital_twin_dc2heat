---
title: Heat-network planning on the Site map (route, sizes, costs, BEW, NPV)
tags: [district-heating, network, pipes, routing, heat-pump, costs, npv, lcoh, bew, funding, osm, streets, weather, dwd]
summary: How the Site map's Heat distribution card lays a network along the streets (transmission line, heat-pump station, distribution, house connections), picks the buildings, sizes the pipes and the heat pump, and turns it into investment, BEW aid, NPV, break-even and cost of heat; on a chosen weather year (DWD Frankfurt 2024/2025, the typical year or a CSV); with the defaults, their sources and the example's numbers.
---

# Heat-network planning (Site map › Heat distribution)

A fast first estimate of how the data center's heat reaches buildings and whether it pays, on one weather year (the card's
*Weather*: measured Frankfurt 2025 by default, Frankfurt 2024, the synthetic typical year, or a CSV; `weatherYear.ts`).
Not a feasibility study: one heat price, a greedy route, a city's view (no taxes, no financing).

## Layout

`DC → transmission line (warm, the DC's water, along the streets) → heat-pump station (+ gas peak boiler) → distribution
pipes under the streets (70/40 °C) → house connections (straight from the street into the outline) → substations`.

## Streets

| Where | What |
|---|---|
| `streets.json` in the dataset (examples only) | `{about, source, bbox, ways}`; ways as `[lat, lon]` lines, rounded to 6 decimals (shared points join); ODbL attribution in `source`; `GET /api/datasets/{id}/site/streets`, 404 if none |
| `sim_recovery_air` | 750 ways over the sinks' box + 150 m, one Overpass query; copy of `app/examples/recovery_air_cooled/district_streets.json` |
| other sites | *Load streets from OpenStreetMap*: `streetsIn(box)` in `app/web/src/pages/district/osm.ts`, on click only; box ≤ 3 km; 45 s timeout; kept in the page, never saved |

Ways used: every road rank but motorways, service, pedestrian, footway, path, cycleway, track; no steps, corridors,
platforms; no road tunnels (`tunnel=yes`); bridges kept.

## Route and buildings (`planNetwork`, pure)

| Step | Rule |
|---|---|
| Graph | ways split at shared points; edge length haversine (`distanceM`); sidewalks and crossings left out; in the choice of a way (never in the metres) a footpath counts × 1.3, a dense street less (Wärmeatlas heat lines, *Prefer dense streets*); the connected part most of the demand is near |
| Join | DC, buildings, a dragged station: nearest point of the nearest segment (splits it); house connection straight to the nearest outline point; a building > 150 m from any street → unreached |
| Transmission | straight across the DC's grounds (≤ 150 m), then along the streets. No street within 150 m: one straight line of any length, planned and costed, with `HeatNetwork.warning` shown in red |
| Choose | grow from the station (Dijkstra); each step the building with most MWh/a per metre added, while it is within the reach (500 m along the streets) and the heat pump the DC allows in each hour still gives ≥ 90 % of the year's heat (demand + 25 W/m losses, hourly on the weather year; 90 %: BEW 4.2.1 allows ≤ 10 % from a gas boiler) |
| Prune, regrow | bottom-up, cut a branch / house connection below `minDensity` MWh/(m·a) (default 1.5); then grow again without them (≤ 3 rounds) |
| Tree | the shorter of two Steiner trees, cleaned up; no building fed more than 1.5 × its shortest way + 50 m (in metres) |
| Station | if not dragged: 8 points along the street path DC → node nearest the demand-weighted centre; least pipe m per MWh; tie → nearer the load |
| Simultaneity | g(n) = a + (1 − a)/(1 + (n/b)^c), a 0.4497, b 53.84, c 1.762 (Winter, Haslauer, Obernberger 2001): ≈1 for 1, 0.527 for 150, → 0.45; a run's design peak = Σ design peaks below × g(n); a building's design peak: its largest hour on the weather year's coldest day (Frankfurt 2025: 22 Nov; typical year: 16 Jan) at −12 °C (`designKw`), ≥ its peak on the weather year (~1.7× on the typical year) |
| Density | MWh/a ÷ (distribution + house-connection m); transmission not counted |
| Options | *Heat pump for the full peak*: only the buildings the heat pump covers at the peak; *All the data center's heat*: the heat pump as large as the DC allows, no reach |

Unreached reasons: "N m from the nearest street", "its street is not connected to the network's", "N m along the streets
from the station". No network when there are no streets.

## Sizes and the year (`hpSizing.ts`, `networkCost.ts`)

- **Supply**: hour by hour on Heat Matching's heating curve at its defaults (`lib/networkTemps.ts` `defaultCurve`; no
  setting on the site): the hottest sink's supply at −12 °C outside and below, 15 K less (≥ return + 10 K, ≥ 65 °C for
  hot water, DVGW W 551: `HOT_WATER_SUPPLY`) at 15 °C and above; 70 → 65 °C. `quickAnalysis.ts` `yearSupply`.
- **COP** per hour = η·(T_sup + 273.15)/max(T_sup − T_src, 5), clamped 1.1–8; η 57 % (*Heat pump quality*, KWW Tab 26
  Gütegrad), T_src the DC water's mean in the heat pump (T_DC − ΔT_loop/2: 19 → 14 °C); seasonal COP ~3.7 (DEA 3.6,
  KWW 3.9). Heat Matching and the Quick analysis keep 50 % at the inlet. The DC's heat is the heat used: no exchanger
  share off it. **Ceiling** per hour P_DC·COP_h/(COP_h − 1) (`capacityHours`, used hour by hour by the planner and
  the year); the station's ceiling its largest (`capacityOnCurve`): the coldest hour's.
- **Heat pump** (`heatPumpKw`, shared with the Quick analysis): 50 % of the peak hour, raised until it gives 90 % of the
  year's heat (the Quick analysis: 75 %), never above the hour's ceiling. Source ≥ supply + 5 K: direct HEX, at most the station's size ("direct, no heat
  pump"; costed as an "Exchanger station": KWW Tab 40 a·P^0.38 at its size, no grid connection, no heat-pump O&M).
- **DN**: smallest that carries the run's largest hour of the weather year, at least its design peak (design day); table `PIPE_DNS`
  (DN20–300, KWW table 36 € per trench metre inner city / suburban; kW at 150 Pa/m and 30 K, scaled ×ΔT/30).
  Transmission: the most the heat pump draws from the DC in an hour (≤ all its heat) at the loop's ΔT (10 K). Above
  DN 300's capacity: n = ⌈kW / capacity⌉ DN 300s side by side, cost and loss × n, said in the costs dialog (`pipesOver`).
- **Losses**: table W/m × (T_mean − T_ground)/45; hot pipes (T_sup + T_ret)/2 at the design temperatures, transmission T_src − ΔT/2.
- **Year**: `matchHeat` hourly on the chosen sinks' profiles + losses, heat pump of the station's size, no tank, DC heat flat
  minus the transmission loss → HP heat and electricity, seasonal COP (shown as "seasonal COP"), gas boiler (largest unmet
  hour, at least the design hour less the heat pump, rounded up to 10 kW; no backup for a heat-pump outage). The view's hours are Frankfurt's clock (`atHour`: spring's skipped 02:00 → 03:00, autumn's repeated 02:00 → the first).

## Money

| Part | Rule |
|---|---|
| Investment | HP €/kW; grid (BKZ) €/kW_el; pipes m × €/m by DN; substations a·P^0.379 each; pumps €/kW peak; boiler a·P^0.699 (KWW Tab 20, a 920 €); planning (18 %) % of pipes, pumps, substations; contingency % of all; study € |
| BEW conditions | > 16 buildings or > 100 dwellings, ≥ 75 % of the heat (sold + losses) from the HP (its electricity included), and ≤ 10 % from the gas boiler (guideline 4.2.1: gas- or oil-fired, not CHP) |
| Modul 1 | ½ of the study |
| Modul 4 | (5.5 − (6.8 − 17/SCOP)·0.75) ct/kWh heat, ≤ 9.2 ct/kWh waste heat, 0 below SCOP 2.5; 10 years; ≤ 90 % of the HP's electricity cost. ~38.7 €/MWh at SCOP 3.7 |
| Modul 2 | ≤ 40 % of eligible (not boiler, not study) |
| Cap | total aid ≤ funding gap = −NPV without BEW (the network's own, no comparison case); Modul 2 first (≤ its 40 %, ≤ the gap); then the operating aid, scaled, for the rest. No gap → no aid but Modul 1 |
| Pump electricity | Σ_h flow (Q_h ÷ ρc_p·(T_sup,h − T_ret)) × head ÷ η; head = longest station→building path × 2 × 150 Pa/m + 1 bar fixed (estimate); η 0.7 (estimate); constant head all year; the DC's loop not counted. Case 1 (Frankfurt 2025): 62 MWh/a |
| Cash flows | prices +2 %/a, CO₂ +8 €/t·a, demand −1.3 %/a (the losses not: HP, boiler, pumps × (sold·d + loss)/(sold + loss)); gas billed on Hs (1.11 × the boiler's Hi); boiler O&M 2 %/a + 2 €/MWh (KWW Tab 20); renewals at the end of a life within the horizon; residual straight-line at year N (none for planning, contingency, study) |
| NPV | 20 years at 5 %, a nominal rate, the operator's (an estimate: KWW's 5 % is real, ~7.1 % nominal); horizon and lives in whole years; pipes 40 a, network pumps 40 a (KWW Tab 39) |
| Break-even | first year the cumulative discounted cash flow ≥ 0; also simple payback = the year the undiscounted flows (no residual) have summed to the investment |
| LCOH | first-year heat price at which NPV = 0 (PV costs ÷ PV heat with the price rising): above it, it pays; beside it `lcohFlat` = PV costs ÷ PV MWh (flat, higher) |

Defaults (43 numbers, 4 switches) with sources: `PARAMS` / `DEFAULT_PARAMS` in `networkCost.ts`; table with sources in
`docs/concepts/heat-network.md`. Main sources: KWW-Technikkatalog 1.1, Danish Energy Agency, BEW guideline, BAFA Modul 4,
BDEW, AGFW/ZfK, Jürgens et al. 2024. "estimate": contingency, study, CO₂ rise, price rise, loop ΔT, ground, metering, horizon,
gas price, discount rate. Weather: DWD CDC station 01420 Frankfurt/Main, hourly TT_TU, CC BY 4.0 (`app/scripts/dwd_weather.py`).

## Example (`sim_recovery_air`, defaults, Frankfurt 2025, no heat lines; 2026-12-04)

| | |
|---|---|
| Supplied | 123 of 150 buildings (23 beyond what the DC's heat gives at 90 %, 4 beyond the reach), 17,684 MWh/a sold, 1,967 apartments, 43 % of the DC's heat used |
| Pipes | 3,587 m: 196 transmission (DN250), 2,177 distribution (DN200–32), 1,214 house connections (DN65–32) |
| Plant | HP 4,467 kW (the ceiling), seasonal COP 3.7, 16,485 MWh (90 %), 4,483 MWh electricity; boiler 5,830 kW, 1,826 MWh (10 %) |
| Density, losses | 5.2 MWh/(m·a), 3.4 % |
| Money | capex 16.82 M€; funding gap 1.29 M€ closed by Modul 2 → 15.48 M€; NPV 0 with it (−1.34 M€ without BEW); break-even year 20, payback 14.2 a; LCOH 136 €/MWh (158 flat) vs 130 sold |

Weather: Frankfurt 2024 → 122 buildings, boiler 6,860 kW, gap 1.60 M€, LCOH 137; typical year → 135 buildings, boiler
3,520 kW, no gap, NPV +1.03 M€, LCOH 126. Sensitivity (2025): heat 110 €/MWh → gap 5.94 M€ closed by Modul 2 alone;
heat 90 → the full 40 % grant + Modul 4 at 33.6 €/MWh, NPV 0; heat 70 → −4.04 M€ with full aid; heat 160 → +5.69 M€ /
year 15; pipe × 0.6 → +1.50 M€; suburban +0.73; 3 % → +2.24; HP share 75 % → 145 buildings but 16.7 % boiler heat: no
BEW, −1.14 M€. Quick analysis on the same site (all 150 sinks, a tank, 75 %, 50 % Carnot at the inlet): 21.5 GWh
delivered of 30.2, 6.0 GWh electricity, 2,479 t CO₂.

## Traps

- Sidewalks and crossings are left out, but OSM's separate carriageways and paths beside roads still give parallel pipes: metres overstated.
- Pipes, pumps, boiler: design day (−12 °C) × simultaneity, at least the weather year's largest hour. One measured year is not a design-reference year: a colder winter needs more boiler. The profiles share one weather, so on the typical year the summed hour still decides for trunk, pumps and boiler (design × 0.53 is 9 % short); the design peak decides for house connections and short runs.
- The heating curve has no setting on the Site map (Heat Matching's defaults). The grid connection is sized for the year's largest hour of heat-pump electricity.
- Funding gap ≠ BAFA's calculation (comparison case, lives); the BEW guideline runs until 2028. How it counts the HP's electricity toward the 75 % it does not say.
- Unchecked: the pipe losses of DN 250/300 (estimates), the simultaneity coefficients.
- The unit tests of the economics run on the typical year (`setWeatherYear` in `networkCost.test.ts`); the app's default is Frankfurt 2025.
- Not modelled: connection rate < 100 %, connection fees, storage.
- KfW 271's old minimum was 500 kWh per metre of trench a year (0.5 MWh/(m·a)); the default 1.5 is a planning rule of thumb.

## In this app

- Card and map layer: `app/web/src/pages/district/HeatNetwork.tsx` (in `SitePage.tsx`, group `network`, under the Quick analysis); dialog `NetworkCosts.tsx`.
- Routing: `app/web/src/pages/district/network.ts`; the heat pump's size: `hpSizing.ts`; money: `app/web/src/pages/district/networkCost.ts`; streets: `osm.ts` `streetsIn`, `app/web/src/api/site.ts` `fetchStreets`, `app/backend/routers/site.py` `get_streets`, schema `Streets` (`app/backend/schemas.py`).
- Browser keys: `site-network` (assumptions), `site-network-station:<dataset>` (dragged station). Nothing in `site.json`.
- Assistant: page snapshot `heat_network` (lengths, buildings, sizes, every cost line, NPV, break-even, funding gap, parameters); no page command: click the buttons with `ui_do`.
- Tests: `app/web/src/pages/district/network.test.ts`, `hpSizing.test.ts`, `networkCost.test.ts`, `networkView.test.ts`, `app/web/e2e/network.spec.ts`.

## See also

- [Heat matching](heat-matching.md) (the `matchHeat` year, CO₂ factors)
- [Heat pumps and storage](heat-pumps-and-storage.md)
- [District heating and heat pumps](../temperatures/district-heating-and-heat-pumps.md)
- [The example datasets](../datasets/examples.md)
- Human docs: `docs/concepts/heat-network.md`, `docs/user-guide.md` (Site map)

## Sources

- KWW-Technikkatalog Wärmeplanung 1.1 and Begleitdokument (dena / KWW, 2026).
- Danish Energy Agency: Technology Data for Energy Transport; Technology Data, waste-heat heat pumps (2025).
- Bundesförderung für effiziente Wärmenetze (BEW), BAnz AT 18.08.2022 B1; BAFA, Merkblatt BEW Modul 4 (2023).
- Jürgens et al. 2024, data-centre waste heat in Frankfurt, Int. J. Sustainable Energy Planning and Management 41.
- Winter, Haslauer, Obernberger 2001, Gleichzeitigkeit in Nahwärmenetzen, Euroheat & Power 30.
- Nussbaumer, Thalmann 2017 (pressure drop 150–200 Pa/m); KfW Programm 271/281 Merkblatt (500 kWh/(m·a)).
- © OpenStreetMap contributors, ODbL 1.0 (streets).

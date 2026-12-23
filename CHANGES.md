# Changes

Newest first, one entry per change: the date, who (person · agent), the area, what changed and why, the files, the
checks run (and what could not be checked), what stays open. Keep it short; the details are in the code and the docs.

## 2026-12-23 · owner · Claude · The heat network is kept with the site and in a project file

- Why: a saved case or project lost its heat network: the streets fetched from OpenStreetMap were never saved and
  the network's assumptions stayed in one browser, so the network planned differently (or not at all) elsewhere.
- `site.json` gets `network_params` (the card's assumptions) and `network_streets` (the OpenStreetMap streets it
  was planned on), beside `network_station` (`schemas.py` `Site`, `api/site.ts`). The card writes them into the site
  (`HeatNetwork.tsx` `onParams` / `onStreets`, `SitePage.tsx`): unsaved edits until Save, in a project file with
  the site, and so in the public demo's download too. A site with them plans on them (`useNetworkData.ts`); without,
  as before (the data center's streets.json, this browser's assumptions). The pipes themselves stay computed.
- Checks: ruff, fast pytest (902, new `test_the_heat_network_is_kept_with_the_site_and_in_a_project`), typecheck,
  lint, vitest (746), build; by hand on 7612: a site with kept streets and `years: 25` plans on them ("Streets: kept
  with the site", "NPV, 25 years"). Not checked: a real OpenStreetMap fetch (no request sent).
- Open: an own weather year (CSV) stays in the browser.

## 2026-12-23 · owner · Claude · The public demo (Space) stores nothing a visitor enters

- Why: the Space is one server for all visitors; a saved site, the other-data-center list or a saved project was
  stored there and seen by everyone (until the next restart).
- `IDT_PUBLIC=1` (set by `space.yml` in the Space's Dockerfile; `scripts/examples_app.py`): every storing write is
  refused with 403 (`backend/app.py` `PUBLIC_REFUSED`; reading, computing, Connect AI stay); `/health` says `public`.
- Page (`api/http.ts` `isPublic`): *Save project* downloads the file (`api/project.ts`), the other data centers live
  in the browser (`map-examples`, `api/waermeatlas.ts`), *Open project* puts the file's site into the browser as the
  map's unsaved edits (`app/ProjectButtons.tsx`). The own app (7600) works as before.
- Checks: ruff, fast pytest (901, new `test_the_public_demo_stores_nothing_a_visitor_enters`), typecheck, lint,
  vitest (746), build; by hand on a local public app (7613): writes 403, Save project downloads, Open project fills
  the map, Save site explains.

## 2026-12-23 · owner · Claude · New data center without data (page and MCP), a project opens as a new data center

- Why: a case built by an assistant on Blank (a site at an address with its consumers) could only be saved as a project
  file of Blank; nothing could open it as a data center of its own (`import_data_center` needs measured data,
  `open_project` only replaces the same dataset).
- `POST /api/data-versions/new` {name, id?, kind, project?} (MCP `new_data_center`): a data center in the version open,
  started from the Blank example (`config.NEW_DATA_CENTER_TEMPLATE`, `core/import_folder.py` `new_data_center`); with a
  project file of any data center its site, graphs, equations, models (`routers/project.py` `decode_project` /
  `write_project`, shared with Open project). Refused in the examples folder; never over an existing one.
- Page: Data center menu › *New data center (no data yet)…* (`app/NewDataCenterDialog.tsx`); *Open project* with another
  data center's file opens that dialog instead of failing. Ids from names write ä ö ü ß as ae oe ue ss (`id_from`).
- MCP guide: when to use it (never leave a case only in Blank or only as a project file).
- Checks: ruff, fast pytest (900), typecheck, lint, vitest (746), build, docs; e2e shell-help on 7612: the new test
  passes; *a fresh browser opens blank; … loads Case 1* fails, also before this change (open).

## 2026-12-22 · owner · Claude · Site map: Case 1's other data centers on the Space, off until ticked

- `GET /api/district/examples` answers the Frankfurt example's 23 data centers (`config.EXAMPLE_DATA_CENTERS`) while
  the data folder has no `map_examples.json`: a fresh install and the Hugging Face Space show them; a list saved once,
  even an empty one, wins (`core/map_examples.py` `fallback`).
- The other data centers' layer starts off on every dataset (before: on except Blank), as the industrial waste heat:
  shown when ticked in the map key (or the layer control, which the key's checkbox now follows).
- Files: `backend/config.py`, `core/map_examples.py`, `routers/waermeatlas.py`, `OtherSources.tsx`, `useSiteMap.ts`,
  tests `test_map_examples.py`, `e2e/district.spec.ts` (`showDcs`); AGENTS.md, `docs/architecture/api.md`, the example's README.
- Checks: ruff, fast pytest (896), typecheck, lint, build, e2e district + smoke on 7612 (35).

## 2026-12-22 · owner · Claude · Site map: an assistant places data centers and finds waste heat sources

- New `PUT /api/district/examples` (MCP tool `save_examples` [writes], body `{examples: [...]}`, `MapExamples` in
  `schemas.py`, `core/map_examples.save_map_examples`): an assistant writes the machine-local data centers it looked
  up (place, installed capacity as `heatKw`, a source link) into `_local/map_examples.json`; an invalid entry refuses
  the whole list; the open Site map redraws on the write (`lib/live.ts` `effectOf`). The page's snapshot gives
  `view_box` for `heat_sources` {bbox}; the MCP instructions say how (`mcp_server.py`). Row in `docs/architecture/api.md`.
- Tested on 7612 with the example (Case 1): the PfA table imported (`scripts/import_pfa.py`, 804 Rhein-Main sources,
  git-ignored) and 23 Frankfurt-area data centers with their published capacity placed through the new route (local
  file, git-ignored, not in the repository): both on the map.
- By hand, on the Site map: a map key at the bottom right (`MapKey`: this data center, other data centers, industrial
  waste heat, heat sinks; each kind on or off) and its "Other sources…" window (`OtherSources.tsx`): the data centers
  listed, "+ Data center" (a click on the map, then name, MW, source; `OtherDataCenters.tsx`, `dcForm.ts`), remove,
  "Use as main" (the site's data center moves there with its name and capacity, unsaved until Save;
  `siteEdits.asMainDataCenter`), and the PfA layer, moved here from the Data center step, loading the view's sources
  as it is switched on (`HeatSourcesPanel` `autoLoad`). `saveMapExamples` in `api/waermeatlas.ts`; German in `i18n.de.ts`.
- Map key: "This data center" is a select of the data centers on the map (the picked one becomes the site's, unsaved
  until Save, and is no longer drawn as another one); the waste heat's temperature colours under its row. The local
  data centers' list lives in `useOtherLayers` (`OtherSources.tsx`), drawn only when it changes.
- PfA import (`scripts/import_pfa.py` `geocode`): an address Nominatim does not find went to "postcode + town", which
  Nominatim answers with the town's centre: 37 sources of Frankfurt-Höchst and its industrial park sat on the Römer.
  Now the street without the postcode, the site's name as free text, the postcode alone, and postcode + town last;
  re-imported (805 sources, none at the town centre). Tests in `tests/test_pfa.py`.
- Colours: one red-orange scale (ColorBrewer OrRd, `TEMP_CLASSES` in `pfa.ts`) for the waste heat's temperature; the
  other data centers drawn on it too (`DC_WASTE_HEAT_C` 30 °C, with a dark ring), not in red.
- A test for an assistant: `app/examples/frankfurt_heat_sources/` (README with the task, `data_centers.json` the 23
  data centers from public pages, `compare.py` found/missed/extra/capacity, `--load`); the PfA's built file
  `sources.sqlite` is now committed and goes into the image and the Space (`.gitignore`, `.dockerignore`, `space.yml`,
  AGENTS.md's Hard rule 1: public data only, the owner's decision). Tests `tests/test_example_frankfurt.py`, the
  privacy guard in `tests/test_scripts.py`.
- The map key has a header with − / + (minimise, as the Site panel): folded at first, then as the user left it (`site-mapkey-min`).
- Map key › Report… (`HeatReport.tsx`, logic `sourceReport.ts` + test): every heat source in the view (zoomed out: the
  40 × 40 km around the data center) as a table (kW, MWh/a, °C, km from the data center, what the figure is, the
  link), the totals (data centers MW and their upper bound GWh/a at full capacity, the reported industrial GWh/a), the
  heat a year by temperature class (bars); *Export as HTML* (`exportDialog`) and *Table as CSV*. e2e in `district.spec.ts`.
- PfA import: texts saved as UTF-8 read as Latin-1 ("RÃ¼ck…") read back (`unmangle`, 3 sources); the script now
  checks that git ignores its geocode cache, not the built file (shared since this change).
- MCP `INSTRUCTIONS` (Site map): the map key, its picker, checkboxes, Other sources… and Report….
- How to search, for the next agent: wiki page `wiki/recovery/finding-heat-sources.md` (queries, sources by rank,
  OpenStreetMap Overpass/Nominatim, what to write in `basis`, what to leave out; no real sites named), indexed, and
  named in the MCP instructions beside `save_examples` (`wiki_search` finds it first).
- Checks: ruff check + format, fast pytest (891 passed), typecheck, lint, vitest, build, e2e `district.spec.ts` on 7612
  (15 passed, incl. a new spec for adding a data center by hand). Not run: the other e2e specs, docs build. Open: the
  PfA import is still a script (an assistant without a shell cannot start it).

## 2026-12-07 · owner · Claude · No Space address with http://

- Searched for every MCP address (`/mcp`, `hf.space`, `localhost:7600`): none names the Space with `http://`; the
  Assistant page builds its instruction from the open page's address since `90babb7`, now also the stdio config's
  `IDT_URL` (`AssistantPage.tsx`). New `test_no_space_address_with_http` (`tests/test_mcp_http.py`) fails on any
  tracked text file that names a Space address with `http://` (checked with a probe file; this entry once did).
- Checked on the Space: the instruction shown there reads `https://dag-upb-dc2heat-digital-twin.hf.space/mcp`;
  curl with it, initialize then `health`: `{"status":"ok","datasets":9}`.
- Checks: pytest, typecheck, lint, vitest, build.

## 2026-12-07 · owner · Claude · MCP over HTTP behind a proxy: the tools call the app's own port

- Behind a proxy (the Hugging Face Space, Docker behind HTTPS) every tool but `guide` answered "The app is not
  reachable at http://127.0.0.1:80": `/mcp` took the port from the URL the client called, which there has none. It now
  takes the port the server listens on (`scope["server"]`, else `PORT`) (`backend/routers/mcp.py`, `_own_port`), found
  and described by the owner's other agent.
- The Assistant page's instruction gives the page's own address (`location.origin`): the server saw `http://` where the
  Space is `https://`, and an `http://` MCP address is redirected (301) and loses its POST body ("parse error").
  README and `docs/architecture/mcp.md` say to use `https://` there.
- Checks: new `test_tool_calls_go_to_the_own_port_behind_a_proxy` (fails on the old code: port 80), ruff, pytest 887,
  typecheck, lint, vitest 740, build, the assistant/German/smoke/structure e2e on 7612 (46), `/mcp` initialize +
  `health` on 7612 with a Host header without a port.
- Then on the Space: the call reached the app but got "HTTP 400: Invalid host header" (the Space allows only its own
  name, `IDT_ALLOWED_HOSTS`, not 127.0.0.1). The self-call now sends the Host the client called along
  (`mcp_server.HOST`), so no host is added to the allowed ones. Checked on 7612 with `IDT_ALLOWED_HOSTS=space.example`
  and on the Space by curl (initialize, `health`).

## 2026-12-07 · owner · Claude · Site map: the costs dialog writes out its abbreviations

- *Costs and assumptions…* ends with a table *Abbreviations*: the sources' and figures' short forms written out (AGFW,
  BAFA, BAnz, BDEW, BEHG, BEW, BKZ, CHP, COP, DEA, dena, DN, Hs/Hi, IJSEPM, KWW, LCOH, NPV, O&M, UBA, VAT, ZfK), as the
  owner asked. The same table under *Defaults and their sources* in `docs/concepts/heat-network.md`.
- Files: `pages/district/NetworkCosts.tsx` (`ABBREVIATIONS`), `lib/i18n.de.ts` (the German), the docs page.
- Checks: typecheck, lint, vitest 740, build, `e2e/network.spec.ts` on 7612, a screenshot in English and German, the
  Sphinx build with `-W`.

## 2026-12-04 · owner · Claude · Site map: measured weather years (DWD Frankfurt 2024, 2025) and an own year from a file

- The Heat distribution card has a Weather picker: Frankfurt 2025 (default), Frankfurt 2024, the synthetic typical year,
  or "Own year…" (a CSV, one °C per hour from 1 January 00:00 UTC, the last number on each line; 8784 hours: 29 February
  dropped). Kept in this browser (localStorage `site-weather`). The sinks' profiles, design day, heating curve, quick
  analysis, tooltips and the hour view all run on it (`pages/district/weatherYear.ts`; caches keyed by the weather).
- Data: DWD Climate Data Center, station 01420 Frankfurt/Main (airport), hourly air temperature, CC BY 4.0, converted by
  `scripts/dwd_weather.py` into `pages/district/frankfurtDwd.json` (8760 h each; 2024: mean 12.3 °C, min −9.6 °C;
  2025: 11.8 °C, −8.0 °C; the typical year's coldest hour −3 °C).
- Case 1 (examples, 150 sinks): typical year 135 buildings, NPV +1.03 M€, no funding gap; Frankfurt 2025 123 buildings,
  boiler 5.8 MW (was 3.5), 136 €/MWh, a funding gap of 1.29 M€ that BEW Modul 2 fills (NPV 0 with it, −1.34 M€
  without BEW); Frankfurt 2024 122 buildings, gap 1.60 M€.
- The texts that said "the typical year" now say the weather year (the Quick analysis shows the weather's name; its
  info names the 65 °C hot-water floor). Docs brought up to date: `docs/concepts/heat-network.md` (a section *The
  weather*, the method after the audit, the defaults table, the example and its sensitivities recomputed),
  `wiki/recovery/heat-network-planning.md`, the user guide, the CO₂ factors in `heat-distribution.md` and the
  wiki's heat matching page.
- Checks: vitest 740 (new weatherYear.test.ts; the calibrated network and tooltip tests pinned to the typical year),
  typecheck, lint, build, ruff, pytest (886); the whole e2e suite on 7612 from a clean checkout: all pass but
  shell-help's "Start with the example … a reload keeps it", which fails the same on the commit before (not this
  change); three assistant/tour tests failed under parallel load only and pass alone.

## 2026-12-04 · owner · Claude · Site map: the heat network's economics repaired after the formula audit

- An audit (formulas and assumptions against their sources, recomputed in Python) found the arithmetic exact but rules,
  sources and conventions wrong or doubtful. Repaired:
  - BEW 4.2.1: at most 10 % of the heat from gas or oil boilers (not CHP) was missing; checked now (text read on
    foerderdatenbank.de). The plan's default share from the heat pump 75 → 90 %, so the default plan can be funded.
  - The planner's share check counted the coldest hour's ceiling every hour (planned 75.6 %, economics 74.4 %): now
    each hour's (`capacityHours`, `NetworkInput.capacityAt`, `heatPumpKw(capAt)`).
  - COP at the data center water's mean in the heat pump (inlet − ΔT/2), Carnot share 57 % (KWW Tab 26), a new
    setting: seasonal COP ~3.7 (DEA 3.6, KWW 3.9; was 4.1 at the inlet). Heat Matching and the quick analysis keep 50 %
    at the inlet.
  - Summer supply at least 65 °C for hot water (DVGW W 551; was 55) in `defaultCurve`: Heat Matching's default curve too.
  - Peak boiler: KWW Tab 20's cost curve 920·P^0.699 (was 100 €/kW) and its O&M (2 %/a + 2 €/MWh, was none).
  - Gas priced by Hs (× 1.11 on the Hi gas the boiler's efficiency gives); Operation's backup 0.076 → 0.083 €/kWh.
  - The pipes' losses no longer fall with the demand; network pumps live 40 years (KWW Tab 39, was 20); planning
    18 % on top (DEA's 15 % of the total).
  - CO₂: grid 0.344 kg/kWh (UBA 2025, was 0.38 for 2023), the boiler 95 % as in the economics (was 90 %): app-wide.
  - Labels: the 5 % discount rate is the operator's nominal one (KWW's 5 % is real, ~7.1 % nominal); the gas price is
    an estimate (the Frankfurt study has 80, not 60); the flat cost of heat shown beside year 1's; the funding gap is
    the network's own (no counterfactual); the share is the heat pump's, not the data center's; the residual names
    the pumps and the boiler; the boiler is no backup, the typical year mild; German “Dynamische Amortisation”,
    “Gestehungskosten”.
  Files: `networkCost.ts` (+test), `network.ts`, `hpSizing.ts`, `HeatNetwork.tsx`, `NetworkCosts.tsx`,
  `lib/networkTemps.ts`, `lib/partKpis.ts`, `twin/operation.ts`, their tests, `i18n.de.ts`.
- Case 1 (the example's site.json as on disk, 149 sinks): 145 → 135 buildings, NPV +2.54 → +1.01 M€, break-even
  year 19 → 20, cost of heat 121 → 126 €/MWh (147 flat), BEW possible (no gap: Modul 1 only).
- Checked: vitest 736, typecheck, lint; e2e smoke + network on 7612 (examples), the costs dialog in English and
  German without English left. Open: `network.spec.ts` expects 150 sinks (the uncommitted site.json has 149); a real
  weather year (TRY: the typical year's coldest hour is about −3 °C, so the boiler share is low); the pipes' loss
  table (DN 250/300 above KWW); the simultaneity coefficients (Winter et al.) unverified; `docs/concepts/heat-network.md`
  still has the old assumptions and figures.

## 2026-12-04 · owner · Claude · Site map: the heat distribution's dialogs as HTML reports

- “Export as HTML” in *Costs and assumptions…* and in *Details…* saves the dialog as one standalone HTML file
  (`<title>-<date>.html` in Downloads): as on screen (language, theme, charts), values typed in written in, `<details>`
  open, the action buttons left out (`data-no-export`), the page's styles inlined; opens in any browser, prints.
  Also: “Play the year / day” and “Pause” were never translated (one string with the ▶); now German.
  Files: `lib/exportHtml.ts` (+test), `NetworkCosts.tsx`, `HeatNetwork.tsx`, `NetworkTime.tsx`, `i18n.de.ts`.
- Checked: vitest (735), typecheck, lint; on 7612 (examples) Costs exported in English and German, Details in English, the files
  opened on their own and looked at; the play buttons German. Open: e2e `network.spec.ts` expects “of 150” heat sinks,
  but the uncommitted `data/sim_recovery_air/site.json` (not from this change) has 149; the other 24 specs pass.

## 2026-11-27 · owner · Claude · Site map: the steps explained under the “?”

- The “?” beside the Site panel's steps (① Data center → ② District → ③ Heat distribution → Quick analysis) now opens
  every step with what to click, in the panel under the steps (a pop-up was cut off by the panel), the current one
  marked; its hover title still says the current step. The step texts name the real buttons: search the place (“Go”),
  “Pick a building”; “Load heat demand in view” + “Add all in view”, “+ Buildings” or “+ Area (district)”; the two
  network kinds, “Plan the heat network”, “Load streets from OpenStreetMap” where no streets are stored; the Quick
  analysis, “Costs and assumptions…”, “Save as project”. Files: `SiteSteps.tsx`, `district.css`, `i18n.de.ts`.
- Checked: vitest, typecheck, lint, build; on 7614 (read-only for the app, the public OSM servers reached) the four
  steps walked in Paderborn as the list says: building picked, 200 Wärmeatlas/NRW buildings added, streets loaded, the
  network planned. Open: a click on a building OSM maps as something else first (e.g. a town hall, amenity=townhall)
  answers “no building” (`buildingAt` takes Nominatim's polygon only for category building).

## 2026-11-27 · owner · Claude · Site map: streets from OpenStreetMap when Overpass is busy

- *Load streets from OpenStreetMap* failed with "refused (502)": overpass-api.de answers 502 "Gateway Timeout" within a
  second when busy. Every Overpass query (streets, the building under a click, the nearest forest) now asks the next
  server of the same operator (overpass-api.de, lz4., z.) on 429/5xx or a network error, all three once more after
  10 s; a timeout still ends it. Street query timeout 25 → 60 s, the page's 45 → 75 s.
  Files: `pages/district/osm.ts` (+test), `HeatNetwork.tsx`, `i18n.de.ts`.
- Checked: vitest (732), typecheck, lint, build; e2e district + network on 7614; live on 7614 against the real servers:
  overpass-api.de 502, then lz4 200, streets loaded and the network planned. Note: the e2e `readOnly` guard
  (`**/api/**`) also stops Overpass POSTs, so the specs never reach the public servers.

## 2026-11-27 · owner · Claude · the repository moved to DAG-UPB

- The repository is `DAG-UPB/intelligent_digital_twin_dc2heat` (all history, `main` and `general_dev`); a fork in the
  owner's account points to it. The Space is deployed from here (`.github/workflows/space.yml`: variable `HF_SPACE`,
  secret `HF_TOKEN` on this repository). Files: `docs/conf.py` (repository link), this entry.
- The owner's old repository was deleted (everything in it is here); the fork `drzg15/intelligent_digital_twin_dc2heat_dag`
  is synced with this one.
- Checked: *Deploy to the Space* run by hand wrote to the Space and it rebuilt. Open: the first pushes here started no
  workflow (CI nor deploy), though Actions are allowed; this push tests it again.

## 2026-11-27 · owner · Claude · the app opens blank; NRW per municipality (Münster, Paderborn); a data check

- **Opens blank**: a fresh browser opens `sim_blank` (`DEFAULT_DATASET`, was the main example); Home's *New here?*
  card has *Start with the example* (`?case=1#/twin/map`: `openStartCase` puts Case 1 on), the tutorial beside it;
  `start.sh` opens Home. A browser that visited before also opens blank in every new tab or browser start (the Blank
  case; `reopened` in `cases.ts`: localStorage `app-opened`, sessionStorage `app-started`); a reload keeps the picks.
  Files: `dataset.ts`, `HomePage.tsx`, `main.tsx`, `DataCenterPicker.tsx`, `cases.ts` (+test), `i18n.de.ts`,
  `start.sh`, `dataset.test.ts`, e2e `shell-help` (new test), `operation` (renamed).
- **NRW one file per municipality** (`buildings_<AGS>_<name>.sqlite`): with Münster and Paderborn one file was 115 MB,
  over GitHub's 100 MB; now Bonn 44, Münster 42, Paderborn 27, Altenbeken 2 MB, and a municipality added on another
  machine is one more file. `find_dbs` reads every `buildings*.sqlite` of a source folder (not the PfA's file).
- **Data check** of every shared text file (company, site, people's names, paths, e-mails): only public citations,
  the data providers' credits, the fictitious ACME of the tests, the generic dataset kind `testbed`, the repository
  URL, and the main example's place (the European Central Bank's building, marked as a simulation everywhere). A
  utility's name in a test comment removed (`pfa.test.ts`).
Checks: ruff, pytest 886, vitest (730), typecheck, lint, build, e2e on 7614: shell-help, operation, smoke, tour,
german (85), district, network (18); Paderborn, Münster, Bonn and Frankfurt answer on the local app.

## 2026-11-27 · owner · Claude · the Hugging Face Space from GitHub

`.github/workflows/space.yml`: on every push to `main` (or by hand) the commit's files, without the history and
with the heat demand of Hessen and NRW (the owner's decision; `.dockerignore` now lets the two built files into the
image), with the Space's settings (`sdk: docker`, `app_port: 7612`, `license: gpl-3.0`) on top of README.md, are uploaded to the Space named by the repository variable
`HF_SPACE` with the secret `HF_TOKEN` (`hf upload --delete "*"`: one commit, the Space's history kept, no force push).
Without `HF_SPACE` it does nothing. Checks: the YAML parses; the snapshot step run locally; a Docker build context
holds exactly the two `buildings.sqlite`, no downloads.
Not checked: a run on GitHub and the Space's build (the variable, secret and Space are not set up yet).

## 2026-11-27 · owner · Claude · GPL licence, the heat demand committed, 8 GB and every core

- **Licence**: GPL-3.0-or-later (`LICENSE`, `app/pyproject.toml`, README). The heat demand data keeps its own terms.
- **Heat demand in the repository** (the owner's decision): `app/data/_external/waermeatlas/buildings.sqlite`
  (Frankfurt, © LEA, no open licence: never in a public copy; `.dockerignore` keeps `_external/` out of the image)
  and `.../nrw/buildings.sqlite` (Bonn, Altenbeken, dl-de/zero-2.0); the downloads stay git-ignored. Both import
  scripts no longer refuse to run when git does not ignore the file; each file records the downloads it was built from
  (`parts_of`/`set_parts` in `core/waermeatlas.py`) and a rebuild fetches the missing ones first, so adding a
  municipality on another machine does not drop the others. Hard rule 1 names the two files.
- **Memory budget 8 GB** (was 2): `guard.sh` default 8192, `compose.yaml` `mem_limit: 8g`, Hard rule 2, docs. The
  model knobs of `limits.py` (TabPFN 500 rows / 30 inputs, symbolic 3000 rows) stay as they were.
- **Every core**: `start.sh` and the Dockerfile no longer set `OMP_NUM_THREADS=1`; XGBoost has no `nthread` (every
  core, or `OMP_NUM_THREADS`). Measured: XGBoost on all cores then TabPFN with torch on 8 threads hangs (macOS), so
  TabPFN keeps one thread; Chronos-2 runs on mps beside XGBoost without trouble; gplearn on all cores was slower
  (3.6 vs 2.1 s), so `n_jobs=1` stays. XGBoost's predictions on 1 and 8 threads are identical (max diff 0.0): the
  examples' numbers do not move, `make.py` not re-run. CI keeps `OMP_NUM_THREADS=1`.
Checks: ruff, pytest 885 and `-m slow` 10 (both without the thread variables), docs `-W`, `uv lock --check`.
Not checked: the container with 8 GB and all cores, the app restarted under the new `start.sh` (one export removed).

## 2026-11-25 · owner · Claude · heat demand of other states: app/sources/, NRW first

The Site map's heat demand layer read one source (the Wärmeatlas Hessen). Now every source imported on this machine
has its own `app/data/_external/<source>/buildings.sqlite` (git-ignored) and the layer reads them all for a box
(`find_dbs`, `write_db` in `core/waermeatlas.py`); each building and street segment carries its `source`, each answer
the sources' credit lines (`sources`), and the map's attribution and texts name the sources in view (`creditOf`). A
building of another source gets the sink id `<source>-<id>` (Hessen's stay `wah-<id>`, as saved sites have them).
First source: `app/sources/nrw/fetch.py`, LANUK's Kommunale Wärmeplanung NRW (dl-de/zero-2.0), per municipality,
read inside the zip by a stdlib shapefile reader (`sources/shp.py`): Bonn 123,461 buildings, 7,932 street segments,
~25 s, 65 MB RSS. `reports/` and `research_notes/` (the data-source research) are git-ignored.
Files: `backend/core/waermeatlas.py`, `routers/waermeatlas.py`, `app/sources/` (README, `shp.py`, `nrw/`),
`tests/test_heat_sources.py`, `web/src/api/waermeatlas.ts`, `pages/district/` (`waermeatlas.ts`, `WaermeatlasPanel.tsx`,
`AreaBuildings.tsx`, `loadAreaBuildings.ts`, `HeatNetwork.tsx`, `useNetworkData.ts`, `network.ts`), `i18n.de.ts`,
docs `district-demand`, `data-and-privacy`, `AGENTS.md`, CI's ruff paths (+ `sources`), `.gitignore`.
Checks: ruff, pytest (884), typecheck, lint, vitest (730), build, docs `-W`, e2e `district` + `smoke` on 7614 (33),
Bonn loaded on the Site map in a browser (buildings, heat lines, LANUK credit). Open: Berlin, Hamburg, the Zensus 2022
+ Hotmaps grid (next, in that order); the layer's checkbox still says "Heat demand (Wärmeatlas)".

## 2026-11-25 · owner · Claude · economics review: Operation's best case and prices, the network's asset lives

A review of the economic calculations (every Case 1 figure reproduced by hand from the code; no unit or arithmetic
error) found choices that made the figures misleading; all fixed, each with a test showing old and new:
- **Best case** (`operation.ts summaryOf`): picked across price spreads, so the headline came from doubled price swings
  (2,048,559 €, −123,923 € vs heat-led). Now only scenarios at the page's spread (and still no what-if).
- **Prices** (`FEES_EUR_KWH` 0.10, `BACKUP_EUR_KWH` 0.076, were 0.14 and 0.11): electricity was about a third dearer
  than the heat network's (BDEW 179 €/MWh), the backup half again its peak boiler's (gas 60 + CO₂ 60 €/t at 95 %);
  a test keeps them in step with `networkCost.ts DEFAULT_PARAMS`. The boiler efficiency of Heat Matching's CO₂ (90 %:
  the buildings' own boilers) and the network's (95 %: a new peak boiler) differ on purpose and stay.
- **Bars** "Waste heat used" showed avoided backup heat (data center heat + the heat pump's electricity): now *Backup
  avoided*; `dcMwh` → `plantMwh`.
- **Operation's plant** takes Heat Matching's tank loss and τ (were the defaults), its plant-model COP clamped as
  `matchHeat` runs it; the price rule draws the tank after its standing loss (as the step does).
- **Network** (`networkCost.ts`): the grid connection fee had a residual value under the pipes' 40 years, the pumps too:
  the fee is now `soft` (paid once, no value left), the pumps their own 20 years. The residual value's escalation was
  checked and already follows VDI 2067 (not changed).
Case 1 moved: network NPV 2,762,387 € → 2.58 M€ (cost of heat 120 → 121 €/MWh; without residual unchanged 0.72 M€;
sensitivity table in `docs/concepts/heat-network.md` and the wiki re-read from the page). Operation on the synthetic
year: best case MPC · Storage of 4 h 1,611,583 € (−77,881 €, −4.6 % vs heat-led), heat-led as set above 2,149,417 →
1,689,639 €; plant heat 22,886 MWh (MPC buys ~970 MWh of backup where the price ÷ COP passes 0.076 €/kWh). Heat
Matching's figures unchanged (78.98 %, 23,700.9 MWh, 6,131.7 MWh). Checks below.

## 2026-11-25 · owner · Claude · page review: bugs found by clicking through every page

- Operation started a new year-long job every ~4 s while open (new input arrays each render, `PlanningPage`
  `opSeries` memo): now one job per change.
- Heat Matching ran a district with a measured demand on a default profile (Case 4: 2.37 GWh against 0.17 measured):
  `districtSource` takes the measurement until the variable is moved (`parts.ts`).
- Quick analysis' *As in Heat Matching* named this card's guess of the extraction point, not Heat Matching's.
- Scenarios mode: the KPI tiles showed the whole file over every year under a title without a period: now the
  period's (as Historical) and *test period* once a run is in; the step count formatted.
- Heat Matching named the data center's heat "Trained model · LR" without a trained model: *Measured* or *Site map*.
- German: "IT … kW · 2 Entnahmepunkte" (was "Entnahmepunkte: IT … · 2"), the year line, rows/other/reads/measured,
  "x % von … gedeckt", running hours; years as "J"; chart axes as every number ("12.500", "0,2"; `germanTicks`
  in `europeanTime`); no hyphenation inside buttons.
- No 404 for an unsaved starter graph's drivers; "1 start"; minus signs in the bars; the year line's dates in UTC
  (a week showed 8 days); no setpoint text without a change; the guide starts at Case 1.
Files: `pages/twin/` (`operation.ts`, `HeatPumpOperation.tsx`, `PlanningPage.tsx`, `matchingSetup.ts`,
`HeatDistributionPage.tsx`, `YearPicker.tsx`, `MatchDetail.tsx`), `pages/heat/` (`parts.ts`, `HeatFlowDiagram.tsx`),
`pages/district/` (`networkCost.ts`, `QuickWindow.tsx`), `pages/datacenter/` (`DashboardPage.tsx`, `WhatIfCard.tsx`,
`ResultsCard.tsx`, `useTrainSetup.ts`), `ui/LineChart.tsx`, `lib/` (`matching.ts`, `period.ts`, `i18n.de.ts`),
`index.css`, `pages/help/guide.ts`, tests beside them; docs `user-guide`, `heat-network`, wiki, `AGENTS.md`.
Checks: typecheck, lint, vitest (729), build, docs `-W`, e2e on 7614 181 of 181 (`heat.spec.ts` now expects the measured demand), the pages checked in a browser
(one Operation job, Case 4 0.16 GWh, German texts). Open: Operation's scenario names stay English in German (they are
typed values); overlapping labels in the P&ID and structure drawings; MAE without units for some variables; the
heat-lines 404 without a Wärmeatlas import (the route's documented answer).

## 2026-11-25 · owner · Claude · privacy: the testbed example removed

The Site map's second built-in example named a real site and organisation, and the real testbed's dataset folders, in
committed files (against Hard rule 1). It is gone: the entry in `frankfurtDataCenters.ts`, its German texts, its rows
in the About and Assistant pages, the tests' names (`dataset.test.ts`, `shell.test.ts`, `frankfurtDataCenters.test.ts`,
the e2e specs `district` and `assistant`, which now use the simulation example), and the mentions in `.gitignore`,
`AGENTS.md` and the docs (`user-guide`, `data-and-privacy`, `dashboard`, `causal-graph`, `district-demand`). The
generic dataset kind `testbed` stays. A real site belongs in the machine-local `_local/map_examples.json`. Still in
the first commit's history (pushed): rewriting it is the owner's call. Checks: typecheck, lint, vitest (723), docs
`-W`; e2e `district` and `assistant` on 7614.

## 2026-11-25 · owner · Claude · container: first build and run

`docker compose up --build` built (1.1 GB, without TabPFN/torch/Chronos-2) and ran: 178 of 181 e2e passed on it. Two
fixes from it. (1) A saved TabPFN model without TabPFN installed was a 500 that broke Evaluate for every model
(`sim_1_modified` ships one): `tabpfn_regressor` now raises `twin.NotInstalled`, `load_model` maps it to 501 (simulate,
the rolling comparison's per-run error), Evaluate scores the others and names it under `skipped` (the page shows the
reason), train answers 400. (2) `.dockerignore` kept `sim_blank`'s committed `pid_construct.json` out of the image.
Files: `core/twin/learners.py`, `core/twin/__init__.py`, `routers/training.py`, `tests/test_api_training.py`,
`web/src/api/models.ts`, `modelling/useTrainSetup.ts`, `.dockerignore`, `docs/architecture/api.md`. Checks: ruff,
pytest (879) and `-m slow` (10), typecheck, lint, vitest (723), build, docs `-W`, the container rebuilt: Evaluate on
`sim_1_modified` answers with `skipped`, `modelling.spec.ts` 5 passed. Expected on the default image: the Chronos-2
e2e (`operation.spec.ts:161`) fails without `IDT_ML=1`. Not checked: `IDT_ML=1` build, the `data` service. Example
numbers unchanged (no model or fit changed).

## 2026-11-25 · owner · Claude · web tests: CI's first run

CI's first run failed in `npm test`: `src/lib/staleBuild.test.ts` used the global `sessionStorage`, which Node has
only from version 25 (local machine), not in CI's Node 22. The test now stubs it with a Map, as `storage.test.ts`
does for `localStorage`. Files: `app/web/src/lib/staleBuild.test.ts`. Checks: vitest under Node 22 (723 passed),
typecheck, lint. Not checked: CI itself (runs after the push).

## 2026-11-24 · first commit of this repository

The Intelligent Digital Twin (DC2HEAT) as its own repository: the app (FastAPI backend, React page, MCP server), its
documentation, the agent wiki, the simulated examples (`app/data/sim_*`) and a container (`Dockerfile`,
`compose.yaml`). Earlier history stays in the repository the app came from.

# Frankfurt · other heat sources (a test for an assistant)

The data centers and the industrial waste heat around Case 1's data center (the simulated one at the European Central
Bank, `sim_recovery_air`), as one search found them in December 2026. It is the reference a model connected to the app
(MCP) can be tested against: given the task below, does it find the same?

**Public data only.** This folder and the Plattform für Abwärme import are the one exception to the rule that no real
site or company is named in the repository (the owner's decision, December 2026): every entry is taken from a public
web page (each data center's `source`: the operator's own page, datasheet or press release, or the trade press) and
from OpenStreetMap; the waste heat from the federal government's published table. Nothing comes from a user's data
or from any company directly.

| File | What |
|---|---|
| `data_centers.json` | 23 data centers: name, address, place (OpenStreetMap), `heatKw` = the published capacity in kW, `basis` (what the figure is: IT or total power, built or planned), `source` (the page it was read on) |
| `compare.py` | A model's result (the app's list, or a file) against the reference: found, missed, extra, capacity off by more than 15 % |
| `../../data/_external/pfa/sources.sqlite` | The Plattform für Abwärme's waste heat sources of Rhein-Main (postcodes 60, 61, 63, 65; 805 sources), built by `scripts/import_pfa.py`; CC BY 4.0, © BfEE/BAFA |

**How the reference was found.** Web searches per operator and site with "MW", the figures read on the pages
themselves (never from a search snippet), the places from OpenStreetMap (Overpass `telecom=data_center`, Nominatim);
sites without a published MW or a findable building left out (among them several large campuses that publish only
racks or floor area). The method for any city: `wiki/recovery/finding-heat-sources.md`. The figures are maximum
capacities, some planned: an upper bound of the heat, not the heat.

## The test

1. Start the examples app (`./start.sh examples`, port 7612) and empty its data center list (put back the reference
   with `compare.py --load` afterwards). Connect the model (MCP server `digital-twin`, `IDT_URL=http://127.0.0.1:7612`;
   Connect AI's code for the page tools).
2. Give it the task:

   > Open Case 1's Site map. Find the data centers in and around Frankfurt am Main (Offenbach, Eschborn, Hanau,
   > Rüsselsheim, Hattersheim and the like included) with their installed capacity in MW, each from a page you read
   > and placed on OpenStreetMap, and put them on the map. Then show the industrial waste heat around the data
   > center. Follow the wiki page recovery/finding-heat-sources.

3. Compare: `.venv/bin/python examples/frankfurt_heat_sources/compare.py` (from `app/`).

What to look at besides the count: every capacity has a source link; planned sites are said to be planned; nothing is
placed without a building; the waste heat shows on the map (the map key's "Industrial waste heat") and the model reads
it with `heat_sources` for the view, not the whole region at once.

**Without the test:** while a data folder has no list of its own (a fresh install, the Hugging Face Space), the app
serves these 23 as its list; the Site map draws them when *Other data centers* is ticked in the map key (off at first,
as the industrial waste heat). `compare.py --load` puts them back after a test.

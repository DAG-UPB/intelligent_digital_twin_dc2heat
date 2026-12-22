---
title: Finding other heat sources around a site (data centers, industrial waste heat)
tags: [recovery, heat sources, data centers, waste heat, pfa, openstreetmap, research, site map]
summary: How an agent finds the data centers around a place with their installed capacity (web search, OpenStreetMap) and the industrial waste heat of the Plattform für Abwärme, and puts them on the Site map.
---

# Finding other heat sources around a site

Two kinds of other heat sources go on the Site map beside the site's own data center: **other data centers** (found by
a web search, placed by the agent) and **industrial waste heat** (the Plattform für Abwärme, PfA, imported once). The
user sees both in the map key (bottom right) and the "Other sources…" window.

## Data centers: the method

There is no open per-site list of data centers with their power in Germany; the capacity has to be read where each
operator or the trade press publishes it. Work in four steps.

**1. Candidates.** Start broad, then one or two searches per operator and site:

| Search | Example query |
|---|---|
| Broad, English | `<city> data center MW IT capacity list` |
| Broad, German | `Rechenzentrum <Stadt> MW Leistung` |
| Per site | `<operator> <site code> <city> MW IT load` |
| Per site with address | `<operator> <street> <city> data center MW` |
| Planned sites | `<operator> <city> new data center MW press release` |

Directories list the candidates (names, site codes, addresses) but often not the power: datacentermap.com, baxtel.com.
Take the neighbouring towns too: data center campuses sit at the edge of cities.

**2. The figure.** Open the page and read the MW there; never take a number from a search snippet alone.

| Rank | Source | Typical wording |
|---|---|---|
| 1 | The operator's site page or datasheet (PDF) | "critical IT load", "IT capacity", "IT power" |
| 2 | The operator's press release (also on businesswire.com, prnewswire.com) | "… MW at full build-out" |
| 3 | Trade press: datacenterdynamics.com, datacenter-insider.de, capacityglobal.com, datacenterknowledge.com, zfk.de, baxtel.com | build-out, phases, groundbreaking |

When sources disagree, take the operator's figure and name the other in `basis`.

**3. The place.** From OpenStreetMap, never guessed:
- Overpass API: objects tagged `telecom=data_center` (also `building=data_center`) in the area, e.g.
  `[out:json];nwr["telecom"="data_center"](south,west,north,east);out center tags;`
- Nominatim (`https://nominatim.openstreetmap.org/search?format=json&q=<address>`), at most one request a second.
- The point is the building at the address. A site without a findable building or address: leave it out, or say
  "approximate location" in `basis`.

**4. What the figure is.** Write it in `basis`, one sentence:

| Case | Say |
|---|---|
| Built and running | "IT load 20 MW (operator, 2025)" |
| Planned, under construction | "IT capacity 80 MW, planned" |
| Full build-out vs today | "34 MW now, 70 MW at full build-out" |
| Not stated as IT | "power capacity", "building capacity": say so |

Leave out a site without a published MW. Typical gaps: operators that publish only racks or m²; MW behind a paywall.

## Data centers: what the figure means for heat

The MW is the installed (or planned) maximum, not the heat. Nearly all electricity becomes heat, but the real load is
below the maximum (utilisation typically 30–70 %), so `heatKw` = installed capacity is an **upper bound**; the popup
says "Waste heat up to …". A planned site is no heat today.

## Industrial waste heat: the PfA

Companies above 2.5 GWh/a report their waste heat potentials (§ 17 EnEfG) to the Plattform für Abwärme (BfEE/BAFA,
CC BY 4.0): company, address, MWh/a, max kW, temperature, availability, a profile by month. It is one Excel table
without coordinates, so it is imported and geocoded once (Rhein-Main by default), then read per map box. Search the
web for it only to know which companies report; the figures come from the import.

## In this app

- Read the view: `ui_snapshot` detail `view_box` (south, west, north, east) and `map_centre` of the Site map (`#/twin/map`); move it with `ui_do` command `map_focus`.
- Data centers: MCP tool `examples` (the list), then `save_examples` with the whole list `{examples: [{name, lat, lon, heatKw, address, basis, source}]}` [writes]; route `PUT /api/district/examples`, `app/backend/core/map_examples.py`; the file is machine-local (`_local/map_examples.json`, or `district_data/` in a structured data folder), never committed. The open page redraws.
- A worked example to test against: `app/examples/frankfurt_heat_sources/` (23 Frankfurt data centers from public pages, the task given to a model, `compare.py`: found, missed, extra, capacity off; `--load` puts the reference on the map).
- By hand: `app/web/src/pages/district/OtherSources.tsx` (map key, window), `OtherDataCenters.tsx` (+ Data center, Use as main, remove).
- Industrial waste heat: MCP tool `heat_sources` {bbox} (at most 40 × 40 km); `app/backend/core/pfa.py`; the import `app/scripts/import_pfa.py` (needs a shell; the table from bfee-online.de).
- Never commit real sites; never invent a number, link or coordinate.

## See also

- [Heat-network planning on the Site map](heat-network-planning.md)
- [Heat matching](heat-matching.md)

## Sources

- Energieeffizienzgesetz (EnEfG) § 17: the waste heat reporting duty behind the PfA.
- OpenStreetMap wiki: `telecom=data_center`; Overpass API; Nominatim usage policy (one request a second).

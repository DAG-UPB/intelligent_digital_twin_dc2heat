"""Frankfurt's measured hourly outdoor temperature for the Site map's heat network (pages/district/weatherYear.ts).

Source: Deutscher Wetterdienst, Climate Data Center, station 01420 Frankfurt/Main (airport), hourly air temperature
(TT_TU, 2 m, UTC), https://opendata.dwd.de/climate_environment/CDC/observations_germany/climate/hourly/air_temperature/
historical/ (licence CC BY 4.0, "Datenbasis: Deutscher Wetterdienst"). Each year as 8760 hours from 1 January 00:00
UTC, 29 February dropped, a missing hour (-999) linear between its neighbours.

    curl -O <the directory above>/stundenwerte_TU_01420_19810101_20251231_hist.zip
    unzip stundenwerte_TU_01420_19810101_20251231_hist.zip 'produkt_*'
    python scripts/dwd_weather.py produkt_tu_stunde_19810101_20251231_01420.txt 2024 2025
"""

import json
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[1] / "web/src/pages/district/frankfurtDwd.json"


def year_of(rows: dict[str, float], year: int) -> list[float]:
    hours = []
    for month, days in enumerate([31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], 1):
        for day in range(1, days + 1):
            for h in range(24):
                hours.append(rows.get(f"{year}{month:02d}{day:02d}{h:02d}"))
    known = [i for i, v in enumerate(hours) if v is not None]
    if len(known) < 0.95 * len(hours):
        sys.exit(f"{year}: only {len(known)} of {len(hours)} hours")
    for i, v in enumerate(hours):
        if v is None:  # linear between the nearest known hours
            a = max((k for k in known if k < i), default=None)
            b = min((k for k in known if k > i), default=None)
            a, b = a if a is not None else b, b if b is not None else a
            hours[i] = hours[a] if a == b else hours[a] + (hours[b] - hours[a]) * (i - a) / (b - a)
    return [round(v, 1) for v in hours]


def main(path: str, *years: str) -> None:
    rows = {}
    for line in Path(path).read_text(encoding="latin-1").splitlines()[1:]:
        f = [x.strip() for x in line.split(";")]
        if float(f[3]) > -999:
            rows[f[1]] = float(f[3])
    data = {y: year_of(rows, int(y)) for y in years}
    OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    for y, v in data.items():
        print(y, len(v), "h, mean", round(sum(v) / len(v), 1), "°C, min", min(v), "max", max(v))


if __name__ == "__main__":
    main(*sys.argv[1:])

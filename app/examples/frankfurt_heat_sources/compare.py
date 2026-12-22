"""Frankfurt's other heat sources: the reference list of data centers, and a model's result compared with it.

`data_centers.json` is the result of one search (December 2026, README.md): 23 data centers in and around Frankfurt
with their published capacity, each from a public web page (its `source`) and placed on OpenStreetMap. A model given
the same task (README.md) writes its list into the app with `save_examples`; this script compares that list with the
reference: found (same name, or within MATCH_M of a reference point), missed, extra, and where the MW differ.

Run from app/ (the app running; IDT_URL, default http://127.0.0.1:7612, the examples app):
  .venv/bin/python examples/frankfurt_heat_sources/compare.py            # the app's list against the reference
  .venv/bin/python examples/frankfurt_heat_sources/compare.py --file x.json  # a list in a file instead
  .venv/bin/python examples/frankfurt_heat_sources/compare.py --load     # put the reference into the app (replaces its list)
Stdlib only.
"""

import json
import math
import os
import sys
import urllib.request
from pathlib import Path

REFERENCE = Path(__file__).with_name("data_centers.json")
MATCH_M = 300  # a data center found at another point of its campus still counts
MW_OFF = 0.15  # a capacity more than 15 % off the reference is listed


def distance_m(a: dict, b: dict) -> float:
    """Metres between two entries' points (equirectangular: enough over a few hundred metres)."""
    k = math.cos(math.radians((a["lat"] + b["lat"]) / 2))
    return 6_371_000 * math.hypot(math.radians(a["lat"] - b["lat"]), k * math.radians(a["lon"] - b["lon"]))


def compare(found: list[dict], reference: list[dict]) -> dict:
    """{"found": [(reference, result)], "missed": [reference], "extra": [result], "mw_off": [(reference, result)]}.

    A result matches the reference entry of the same name (case ignored), else the nearest within MATCH_M; each result
    matches one reference entry at most.
    """
    left = list(found)
    pairs, missed = [], []
    for ref in reference:
        same = [r for r in left if r["name"].strip().lower() == ref["name"].strip().lower()]
        near = sorted((r for r in left if distance_m(r, ref) <= MATCH_M), key=lambda r: distance_m(r, ref))
        hit = (same or near or [None])[0]
        if hit is None:
            missed.append(ref)
        else:
            left.remove(hit)
            pairs.append((ref, hit))
    off = [(ref, r) for ref, r in pairs if abs(r["heatKw"] - ref["heatKw"]) > MW_OFF * ref["heatKw"]]
    return {"found": pairs, "missed": missed, "extra": left, "mw_off": off}


def _app(path: str, body: object | None = None) -> object:
    base = os.environ.get("IDT_URL", "http://127.0.0.1:7612").rstrip("/")
    data = None if body is None else json.dumps(body).encode()
    headers = {"Content-Type": "application/json", "Origin": base} if data else {}
    req = urllib.request.Request(base + path, data=data, method="PUT" if data else "GET", headers=headers)
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


def main() -> None:
    reference = json.loads(REFERENCE.read_text(encoding="utf-8"))
    if "--load" in sys.argv:
        stored = _app("/api/district/examples", {"examples": reference})
        print(f"The reference's {len(stored)} data centers are now the app's list.")
        return
    if "--file" in sys.argv:
        found = json.loads(Path(sys.argv[sys.argv.index("--file") + 1]).read_text(encoding="utf-8"))
    else:
        found = _app("/api/district/examples")
    r = compare(found, reference)
    mw = lambda d: f"{d['heatKw'] / 1000:g} MW"  # noqa: E731
    print(f"Found {len(r['found'])} of {len(reference)} reference data centers; {len(r['extra'])} more not in it.")
    for ref in r["missed"]:
        print(f"  missed: {ref['name']} ({mw(ref)})")
    for ref, got in r["mw_off"]:
        print(f"  capacity: {got['name']} {mw(got)}, reference {ref['name']} {mw(ref)}")
    for got in r["extra"]:
        print(f"  extra: {got['name']} ({mw(got)}) {got.get('source', '')}")


if __name__ == "__main__":
    main()

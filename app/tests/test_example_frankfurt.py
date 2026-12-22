"""The Frankfurt heat sources example (examples/frankfurt_heat_sources): the reference is a valid map list, and the
comparison finds, misses and flags as a reviewer would (synthetic lists)."""

import json

from backend.core.map_examples import _entry
from examples.frankfurt_heat_sources import compare as fhs

A = {"name": "Site A", "lat": 50.1, "lon": 8.6, "heatKw": 10_000}
B = {"name": "Site B", "lat": 50.2, "lon": 8.7, "heatKw": 2_000}


def test_the_reference_is_a_valid_list_with_a_source_for_every_figure() -> None:
    ref = json.loads(fhs.REFERENCE.read_text(encoding="utf-8"))
    assert len(ref) >= 20
    assert all(_entry(d) == {k: d[k] for k in _entry(d)} for d in ref)  # stored as the app reads it
    assert all(d["source"].startswith("https://") and d["basis"] and d["heatKw"] > 0 for d in ref)


def test_found_by_name_or_place_missed_extra_and_capacity_off() -> None:
    near_a = {"name": "Another name", "lat": 50.1015, "lon": 8.6, "heatKw": 13_000}  # ~170 m away, 30 % more
    other = {"name": "Site C", "lat": 50.3, "lon": 8.8, "heatKw": 1_000}
    r = fhs.compare([near_a, other], [A, B])
    assert [(a["name"], b["name"]) for a, b in r["found"]] == [("Site A", "Another name")]
    assert r["missed"] == [B] and r["extra"] == [other]
    assert [a["name"] for a, _ in r["mw_off"]] == ["Site A"]
    same_name_far = {**B, "lat": 51.0}
    assert fhs.compare([same_name_far], [B])["found"] == [(B, same_name_far)]  # a name counts wherever it was placed

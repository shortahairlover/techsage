"""Build human-readable explanations for a recommendation."""

from __future__ import annotations

from .constraints import StackCheck

STRENGTH_COUNT = 2


def _rule_item(rule: dict) -> dict:
    return {
        "id": rule["id"],
        "nama": rule["nama"],
        "penjelasan": rule["penjelasan"],
        "kekuatan": rule["kekuatan"],
    }


def explain(check: StackCheck, scored: dict) -> dict:
    # Rule R01 (project type supported) holds for every candidate, so it goes last.
    hard = sorted(check.satisfied_hard, key=lambda r: r["id"] == "R01")
    alasan = [_rule_item(r) for r in check.satisfied_soft] + [_rule_item(r) for r in hard]

    strongest = sorted(scored["rincian"], key=lambda b: b["kontribusi"], reverse=True)[:STRENGTH_COUNT]
    keunggulan = [
        f"{b['label']}: {round(b['nilai'] * 100)}% dari nilai maksimal" for b in strongest
    ]

    catatan = [r.get("catatan_gagal", f"Belum memenuhi: {r['nama']}") for r in check.missed_soft]

    return {"alasan": alasan, "keunggulan": keunggulan, "catatan": catatan}

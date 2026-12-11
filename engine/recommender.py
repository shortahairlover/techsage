"""Main entry point: answers in, ranked and explained recommendations out."""

from __future__ import annotations

from . import maut
from .constraints import active_rules, compatibility_warnings, filter_stacks
from .critique import build_critique_rules
from .explain import explain
from .knowledge import Knowledge
from .relax import find_relaxations

TOP_N = 5
BOOLEAN_ANSWERS = ("butuh_realtime", "butuh_auth", "butuh_offline")


def normalise_answers(answers: dict) -> dict:
    clean = dict(answers or {})
    for key in BOOLEAN_ANSWERS:
        clean[key] = bool(clean.get(key, False))
    langs = clean.get("bahasa_dikuasai") or []
    clean["bahasa_dikuasai"] = [langs] if isinstance(langs, str) else list(langs)
    if clean.get("jenis_proyek") != "mobile_app":
        clean.pop("platform_mobile", None)
    return clean


def _stack_summary(stack: dict) -> dict:
    keys = (
        "id", "nama", "deskripsi", "komponen", "bahasa", "platform", "ikon",
        "biaya_min_bulan", "biaya_produk_bulan", "catatan_biaya",
        "learning_curve", "dev_speed", "performa", "skalabilitas", "komunitas", "kepuasan",
    )
    return {k: stack.get(k) for k in keys}


def recommend(
    knowledge: Knowledge,
    answers: dict,
    critiques: list[dict] | None = None,
    relaxed: list[str] | None = None,
    top_n: int = TOP_N,
) -> dict:
    answers = normalise_answers(answers)
    relaxed_ids = set(relaxed or [])

    critique_rules = build_critique_rules(critiques or [], knowledge.stack)
    rules = active_rules(knowledge.filter_rules + critique_rules, answers, relaxed_ids)
    warnings = compatibility_warnings(knowledge.compat_rules, answers)

    passing = filter_stacks(knowledge.stacks, rules, answers)
    weights = maut.normalise_weights(answers.get("prioritas"))
    cost_ref = maut.cost_reference(knowledge.stacks, answers)

    ranked = []
    for check in passing:
        scored = maut.score(check.stack, answers, weights, cost_ref, maut.soft_bonus(check.satisfied_soft))
        ranked.append((check, scored))
    ranked.sort(key=lambda item: (-item[1]["total"], -item[0].stack["komunitas"], item[0].stack["nama"]))

    results = []
    for rank, (check, scored) in enumerate(ranked[:top_n], start=1):
        results.append({
            "peringkat": rank,
            "stack": _stack_summary(check.stack),
            "skor": scored,
            "penjelasan": explain(check, scored),
        })

    return {
        "hasil": results,
        "jumlah_kandidat": len(passing),
        "peringatan": warnings,
        "relaxation": [] if passing else find_relaxations(knowledge.stacks, rules, answers),
        "rule_aktif": [
            {"id": r["id"], "nama": r["nama"], "kekuatan": r["kekuatan"]} for r in rules
        ],
        "dilonggarkan": sorted(relaxed_ids),
        "bobot": {k: round(v, 3) for k, v in weights.items()},
    }

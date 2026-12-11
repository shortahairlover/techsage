"""Multi-Attribute Utility Theory (MAUT) scoring.

U(stack) = sum(w_i * v_i(stack)) + sum(bonus of each soft rule satisfied)

Weights w_i come from the user's priority sliders (1-5), normalised to sum to 1.
Values v_i are attribute values mapped to the range 0-1.
"""

from __future__ import annotations

DIMENSIONS = {
    "kemudahan": "Mudah dipelajari",
    "kecepatan_develop": "Cepat dikembangkan",
    "performa": "Performa",
    "skalabilitas": "Siap untuk banyak pengguna",
    "komunitas": "Komunitas besar",
    "kepuasan": "Disukai developer",
    "biaya": "Biaya murah",
}
DEFAULT_PRIORITY = 3
DEFAULT_SOFT_BONUS = 0.05
BUDGET_LIMITS = {"le50k": 50_000, "le200k": 200_000}


def normalise_weights(priorities: dict | None) -> dict[str, float]:
    priorities = priorities or {}
    raw = {}
    for dim in DIMENSIONS:
        value = priorities.get(dim, DEFAULT_PRIORITY)
        try:
            value = float(value)
        except (TypeError, ValueError):
            value = DEFAULT_PRIORITY
        raw[dim] = min(5.0, max(1.0, value))
    total = sum(raw.values())
    return {dim: value / total for dim, value in raw.items()}


def cost_attribute(answers: dict) -> str:
    """Production projects are compared on always-on cost, others on starting cost."""
    return "biaya_produk_bulan" if answers.get("skala") == "produk_nyata" else "biaya_min_bulan"


def cost_reference(stacks: list[dict], answers: dict) -> int:
    """Cost that maps to a value of 0: the user's budget limit, or the most expensive stack."""
    limit = BUDGET_LIMITS.get(answers.get("budget_hosting"))
    if limit:
        return limit
    attr = cost_attribute(answers)
    return max((s[attr] for s in stacks), default=0)


def attribute_value(stack: dict, dim: str, answers: dict, cost_ref: int) -> float:
    if dim == "kemudahan":
        return (6 - stack["learning_curve"]) / 5
    if dim == "kecepatan_develop":
        return stack["dev_speed"] / 5
    if dim in ("performa", "skalabilitas", "komunitas", "kepuasan"):
        return stack[dim] / 5
    if dim == "biaya":
        cost = stack[cost_attribute(answers)]
        if cost_ref <= 0:
            return 1.0
        return max(0.0, 1 - cost / cost_ref)
    raise KeyError(dim)


def soft_bonus(rules: list[dict]) -> float:
    return sum(r.get("bonus", DEFAULT_SOFT_BONUS) for r in rules)


def score(stack: dict, answers: dict, weights: dict[str, float], cost_ref: int, bonus: float = 0.0) -> dict:
    breakdown = []
    for dim, label in DIMENSIONS.items():
        value = attribute_value(stack, dim, answers, cost_ref)
        breakdown.append({
            "dimensi": dim,
            "label": label,
            "nilai": round(value, 3),
            "bobot": round(weights[dim], 3),
            "kontribusi": round(weights[dim] * value, 4),
        })
    utility = sum(b["kontribusi"] for b in breakdown)
    return {
        "utility": round(utility, 4),
        "bonus": round(bonus, 4),
        "total": round(utility + bonus, 4),
        "rincian": breakdown,
    }

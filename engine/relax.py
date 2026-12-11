"""Constraint relaxation: when no stack fits, find the smallest set of rules to loosen."""

from __future__ import annotations

from itertools import combinations

from .constraints import filter_stacks

MAX_RELAXED_RULES = 2
MAX_SUGGESTIONS = 5


def find_relaxations(
    stacks: list[dict],
    rules: list[dict],
    answers: dict,
    max_size: int = MAX_RELAXED_RULES,
    limit: int = MAX_SUGGESTIONS,
) -> list[dict]:
    """Return minimal sets of relaxable hard rules whose removal yields at least one stack.

    A set is minimal when none of its subsets already yields a result, so a
    suggestion to drop two rules only appears when no single rule is enough.
    """
    relaxable = [r for r in rules if r["kekuatan"] == "hard" and r.get("bisa_dilonggarkan")]
    found: list[tuple[frozenset, list]] = []

    for size in range(1, max_size + 1):
        for combo in combinations(relaxable, size):
            ids = frozenset(r["id"] for r in combo)
            if any(prev <= ids for prev, _ in found):
                continue
            remaining = [r for r in rules if r["id"] not in ids]
            passing = filter_stacks(stacks, remaining, answers)
            if passing:
                found.append((ids, passing))

    suggestions = []
    for ids, passing in found:
        dropped = [r for r in rules if r["id"] in ids]
        suggestions.append({
            "rule": [
                {"id": r["id"], "nama": r["nama"], "label": r.get("label_longgar", f"Abaikan {r['nama']}")}
                for r in dropped
            ],
            "jumlah_stack": len(passing),
            "contoh": [c.stack["nama"] for c in passing[:3]],
        })
    suggestions.sort(key=lambda s: (len(s["rule"]), -s["jumlah_stack"]))
    return suggestions[:limit]

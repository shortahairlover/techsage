"""Validate user answers against the question definitions in questions.json."""

from __future__ import annotations

from .constraints import eval_condition
from .critique import CRITIQUES


def _is_visible(question: dict, answers: dict) -> bool:
    cond = question.get("tampil_jika")
    return cond is None or eval_condition(cond, answers)


def validate_answers(questions: list[dict], answers) -> list[dict]:
    """Return a list of {"field", "pesan"} errors; an empty list means the answers are valid."""
    if not isinstance(answers, dict):
        return [{"field": "jawaban", "pesan": "Answers must be an object."}]

    errors = []
    known = {q["id"] for q in questions}
    for key in answers:
        if key not in known:
            errors.append({"field": key, "pesan": "Unknown question."})

    for q in questions:
        qid = q["id"]
        visible = _is_visible(q, answers)
        value = answers.get(qid)

        if value is None:
            if visible and q.get("wajib") and q["tipe"] != "sliders":
                errors.append({"field": qid, "pesan": "Answer this question to continue."})
            continue

        kind = q["tipe"]
        if kind == "single":
            allowed = {o["nilai"] for o in q["opsi"]}
            if value not in allowed:
                errors.append({"field": qid, "pesan": "That option is not available."})
        elif kind == "multi":
            allowed = {o["nilai"] for o in q["opsi"]}
            if not isinstance(value, list) or not all(v in allowed for v in value):
                errors.append({"field": qid, "pesan": "That option is not available."})
        elif kind == "boolean":
            if not isinstance(value, bool):
                errors.append({"field": qid, "pesan": "The answer must be yes or no."})
        elif kind == "sliders":
            dims = {d["nilai"] for d in q["dimensi"]}
            if not isinstance(value, dict):
                errors.append({"field": qid, "pesan": "Priorities must be an object."})
                continue
            for dim, level in value.items():
                ok_level = isinstance(level, int) and not isinstance(level, bool) and q["min"] <= level <= q["max"]
                if dim not in dims or not ok_level:
                    errors.append({
                        "field": f"{qid}.{dim}",
                        "pesan": f"Priorities must be whole numbers from {q['min']} to {q['max']}.",
                    })
    return errors


def validate_critiques(critiques) -> list[dict]:
    if critiques is None:
        return []
    if not isinstance(critiques, list):
        return [{"field": "critiques", "pesan": "Critiques must be a list."}]
    errors = []
    for i, item in enumerate(critiques):
        if not isinstance(item, dict) or item.get("jenis") not in CRITIQUES:
            errors.append({"field": f"critiques.{i}", "pesan": "Unknown critique type."})
        elif CRITIQUES[item["jenis"]]["atribut"] is not None and not item.get("acuan"):
            errors.append({"field": f"critiques.{i}", "pesan": "This critique needs a reference stack."})
    return errors


def validate_relaxed(relaxed, rule_ids: set[str]) -> list[dict]:
    if relaxed is None:
        return []
    if not isinstance(relaxed, list) or not all(isinstance(r, str) for r in relaxed):
        return [{"field": "dilonggarkan", "pesan": "The list of relaxed rules is not valid."}]
    unknown = [r for r in relaxed if r not in rule_ids and not r.startswith("C")]
    return [{"field": "dilonggarkan", "pesan": f"Unknown rule: {r}"} for r in unknown]

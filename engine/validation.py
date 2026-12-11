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
        return [{"field": "jawaban", "pesan": "Jawaban harus berupa objek."}]

    errors = []
    known = {q["id"] for q in questions}
    for key in answers:
        if key not in known:
            errors.append({"field": key, "pesan": "Pertanyaan ini tidak dikenal."})

    for q in questions:
        qid = q["id"]
        visible = _is_visible(q, answers)
        value = answers.get(qid)

        if value is None:
            if visible and q.get("wajib") and q["tipe"] != "sliders":
                errors.append({"field": qid, "pesan": "Pertanyaan ini wajib dijawab."})
            continue

        kind = q["tipe"]
        if kind == "single":
            allowed = {o["nilai"] for o in q["opsi"]}
            if value not in allowed:
                errors.append({"field": qid, "pesan": "Pilihan tidak tersedia."})
        elif kind == "multi":
            allowed = {o["nilai"] for o in q["opsi"]}
            if not isinstance(value, list) or not all(v in allowed for v in value):
                errors.append({"field": qid, "pesan": "Pilihan tidak tersedia."})
        elif kind == "boolean":
            if not isinstance(value, bool):
                errors.append({"field": qid, "pesan": "Jawaban harus ya atau tidak."})
        elif kind == "sliders":
            dims = {d["nilai"] for d in q["dimensi"]}
            if not isinstance(value, dict):
                errors.append({"field": qid, "pesan": "Prioritas harus berupa objek."})
                continue
            for dim, level in value.items():
                ok_level = isinstance(level, int) and not isinstance(level, bool) and q["min"] <= level <= q["max"]
                if dim not in dims or not ok_level:
                    errors.append({
                        "field": f"{qid}.{dim}",
                        "pesan": f"Prioritas harus angka {q['min']} sampai {q['max']}.",
                    })
    return errors


def validate_critiques(critiques) -> list[dict]:
    if critiques is None:
        return []
    if not isinstance(critiques, list):
        return [{"field": "critiques", "pesan": "Critique harus berupa daftar."}]
    errors = []
    for i, item in enumerate(critiques):
        if not isinstance(item, dict) or item.get("jenis") not in CRITIQUES:
            errors.append({"field": f"critiques.{i}", "pesan": "Jenis critique tidak dikenal."})
        elif CRITIQUES[item["jenis"]]["atribut"] is not None and not item.get("acuan"):
            errors.append({"field": f"critiques.{i}", "pesan": "Critique ini butuh stack acuan."})
    return errors


def validate_relaxed(relaxed, rule_ids: set[str]) -> list[dict]:
    if relaxed is None:
        return []
    if not isinstance(relaxed, list) or not all(isinstance(r, str) for r in relaxed):
        return [{"field": "dilonggarkan", "pesan": "Daftar rule yang dilonggarkan tidak valid."}]
    unknown = [r for r in relaxed if r not in rule_ids and not r.startswith("C")]
    return [{"field": "dilonggarkan", "pesan": f"Rule tidak dikenal: {r}"} for r in unknown]

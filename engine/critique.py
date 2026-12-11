"""Critiquing: turn "show me something easier / cheaper / ..." into extra hard rules.

A critique is relative to a reference stack the user is looking at, for example
"easier to learn than Next.js + Supabase" becomes learning_curve < 2.
"""

from __future__ import annotations

CRITIQUES = {
    "lebih_mudah": {
        "label": "Easier to learn",
        "atribut": "learning_curve",
        "op": "<",
        "kalimat": "is easier to learn than {acuan}",
    },
    "lebih_cepat": {
        "label": "Faster to build",
        "atribut": "dev_speed",
        "op": ">",
        "kalimat": "is faster to build than {acuan}",
    },
    "lebih_kencang": {
        "label": "Higher performance",
        "atribut": "performa",
        "op": ">",
        "kalimat": "performs better than {acuan}",
    },
    "lebih_scalable": {
        "label": "Ready for more users",
        "atribut": "skalabilitas",
        "op": ">",
        "kalimat": "handles more users than {acuan}",
    },
    "lebih_murah": {
        "label": "Cheaper",
        "atribut": "biaya_produk_bulan",
        "op": "<",
        "kalimat": "costs less to host than {acuan}",
    },
    "bahasa_saya": {
        "label": "Uses a language I know",
        "atribut": None,
        "kalimat": "uses a language you know",
    },
}


class CritiqueError(ValueError):
    pass


def critique_rule(kind: str, reference: dict | None, index: int) -> dict:
    """Build a hard rule for one critique. Critiques can be relaxed like other rules."""
    spec = CRITIQUES.get(kind)
    if spec is None:
        raise CritiqueError(f"Unknown critique: {kind}")

    rule_id = f"C{index}"
    if spec["atribut"] is None:
        maka = {"atribut": "bahasa", "op": "intersects", "nilai": {"var": "bahasa_dikuasai"}}
        acuan_nama = None
    else:
        if reference is None:
            raise CritiqueError(f"Critique '{kind}' needs a reference stack")
        maka = {"atribut": spec["atribut"], "op": spec["op"], "nilai": reference[spec["atribut"]]}
        acuan_nama = reference["nama"]

    kalimat = spec["kalimat"].format(acuan=acuan_nama)
    return {
        "id": rule_id,
        "nama": spec["label"],
        "kekuatan": "hard",
        "bisa_dilonggarkan": True,
        "jika": [],
        "maka": maka,
        "penjelasan": f"As you asked, this stack {kalimat}.",
        "label_longgar": f"Cancel the request \"{spec['label'].lower()}\"",
        "critique": {"jenis": kind, "acuan": reference["id"] if reference else None},
    }


def build_critique_rules(critiques: list[dict], find_stack) -> list[dict]:
    """critiques: [{"jenis": "lebih_mudah", "acuan": "nextjs-supabase"}, ...]"""
    rules = []
    for i, item in enumerate(critiques or [], start=1):
        kind = item.get("jenis")
        ref_id = item.get("acuan")
        reference = find_stack(ref_id) if ref_id else None
        if ref_id and reference is None:
            raise CritiqueError(f"Unknown reference stack: {ref_id}")
        rules.append(critique_rule(kind, reference, i))
    return rules

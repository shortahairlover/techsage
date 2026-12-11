"""Critiquing: turn "show me something easier / cheaper / ..." into extra hard rules.

A critique is relative to a reference stack the user is looking at, for example
"easier to learn than Next.js + Supabase" becomes learning_curve < 2.
"""

from __future__ import annotations

CRITIQUES = {
    "lebih_mudah": {
        "label": "Lebih mudah dipelajari",
        "atribut": "learning_curve",
        "op": "<",
        "kalimat": "lebih mudah dipelajari daripada {acuan}",
    },
    "lebih_cepat": {
        "label": "Lebih cepat dikembangkan",
        "atribut": "dev_speed",
        "op": ">",
        "kalimat": "lebih cepat dikembangkan daripada {acuan}",
    },
    "lebih_kencang": {
        "label": "Performa lebih tinggi",
        "atribut": "performa",
        "op": ">",
        "kalimat": "performanya lebih tinggi daripada {acuan}",
    },
    "lebih_scalable": {
        "label": "Lebih siap untuk banyak pengguna",
        "atribut": "skalabilitas",
        "op": ">",
        "kalimat": "lebih siap untuk banyak pengguna daripada {acuan}",
    },
    "lebih_murah": {
        "label": "Lebih murah",
        "atribut": "biaya_produk_bulan",
        "op": "<",
        "kalimat": "biaya hostingnya lebih murah daripada {acuan}",
    },
    "bahasa_saya": {
        "label": "Pakai bahasa yang saya kuasai",
        "atribut": None,
        "kalimat": "memakai bahasa yang kamu kuasai",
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
        "penjelasan": f"Sesuai permintaanmu, stack ini {kalimat}.",
        "label_longgar": f"Batalkan permintaan \"{spec['label'].lower()}\"",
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

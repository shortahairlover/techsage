"""Load and validate the knowledge base (stack catalog, rules, questions)."""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"

REQUIRED_STACK_FIELDS = {
    "id": str,
    "nama": str,
    "deskripsi": str,
    "komponen": dict,
    "jenis_didukung": list,
    "bahasa": list,
    "platform": list,
    "tipe_db": str,
    "cross_platform": bool,
    "realtime_bawaan": bool,
    "auth_bawaan": bool,
    "offline_support": bool,
    "free_tier": bool,
    "biaya_min_bulan": int,
    "biaya_produk_bulan": int,
    "dev_speed": int,
    "performa": int,
    "skalabilitas": int,
    "komunitas": int,
    "kepuasan": int,
    "learning_curve": int,
}
SCORED_FIELDS = ("dev_speed", "performa", "skalabilitas", "komunitas", "kepuasan", "learning_curve")
REQUIRED_RULE_FIELDS = ("id", "nama", "kekuatan", "bisa_dilonggarkan", "jika", "maka", "penjelasan")


class KnowledgeError(ValueError):
    """Raised when a data file is missing fields or has invalid values."""


@dataclass(frozen=True)
class Knowledge:
    stacks: list[dict]
    filter_rules: list[dict]
    compat_rules: list[dict]
    questions: list[dict]

    def stack(self, stack_id: str) -> dict | None:
        return next((s for s in self.stacks if s["id"] == stack_id), None)

    def rule(self, rule_id: str) -> dict | None:
        return next((r for r in self.filter_rules if r["id"] == rule_id), None)


def _read(path: Path) -> dict:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise KnowledgeError(f"File not found: {path}") from exc
    except json.JSONDecodeError as exc:
        raise KnowledgeError(f"Invalid JSON in {path.name}: {exc}") from exc


def _validate_stacks(stacks: list[dict]) -> None:
    seen = set()
    for stack in stacks:
        sid = stack.get("id", "?")
        for field, kind in REQUIRED_STACK_FIELDS.items():
            if field not in stack:
                raise KnowledgeError(f"Stack '{sid}' is missing '{field}'")
            if not isinstance(stack[field], kind) or (kind is int and isinstance(stack[field], bool)):
                raise KnowledgeError(f"Stack '{sid}': '{field}' must be {kind.__name__}")
        for field in SCORED_FIELDS:
            if not 1 <= stack[field] <= 5:
                raise KnowledgeError(f"Stack '{sid}': '{field}' must be between 1 and 5")
        if sid in seen:
            raise KnowledgeError(f"Duplicate stack id '{sid}'")
        seen.add(sid)


def _validate_rules(rules: list[dict], compat: list[dict]) -> None:
    seen = set()
    for rule in rules:
        for field in REQUIRED_RULE_FIELDS:
            if field not in rule:
                raise KnowledgeError(f"Rule '{rule.get('id', '?')}' is missing '{field}'")
        if rule["kekuatan"] not in ("hard", "soft"):
            raise KnowledgeError(f"Rule '{rule['id']}': kekuatan must be 'hard' or 'soft'")
        if rule["id"] in seen:
            raise KnowledgeError(f"Duplicate rule id '{rule['id']}'")
        seen.add(rule["id"])
    for rule in compat:
        for field in ("id", "nama", "jika", "pesan"):
            if field not in rule:
                raise KnowledgeError(f"Compatibility rule '{rule.get('id', '?')}' is missing '{field}'")


def load_knowledge(data_dir: Path | str = DATA_DIR) -> Knowledge:
    data_dir = Path(data_dir)
    stacks = _read(data_dir / "stacks.json")["stack"]
    rules = _read(data_dir / "rules.json")
    questions = _read(data_dir / "questions.json")["pertanyaan"]

    _validate_stacks(stacks)
    _validate_rules(rules["filter"], rules["kompatibilitas"])

    return Knowledge(
        stacks=stacks,
        filter_rules=rules["filter"],
        compat_rules=rules["kompatibilitas"],
        questions=questions,
    )

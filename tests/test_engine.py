import json

import pytest

from engine import maut
from engine.constraints import (
    active_rules,
    check_stack,
    compatibility_warnings,
    eval_condition,
    eval_expr,
    rule_applies,
)
from engine.critique import CritiqueError, build_critique_rules
from engine.knowledge import DATA_DIR, KnowledgeError, load_knowledge
from engine.relax import find_relaxations


# Knowledge base ------------------------------------------------------------

def test_knowledge_loads(kb):
    assert len(kb.stacks) >= 30
    assert {r["id"] for r in kb.filter_rules} >= {f"R{i:02d}" for i in range(1, 21)}


def test_every_project_type_has_three_stacks(kb):
    types = [o["nilai"] for o in kb.questions[0]["opsi"]]
    for t in types:
        assert sum(t in s["jenis_didukung"] for s in kb.stacks) >= 3, t


def test_invalid_stack_is_rejected(tmp_path, kb):
    for name in ("rules.json", "questions.json"):
        src = DATA_DIR / name
        (tmp_path / name).write_text(src.read_text(encoding="utf-8"), encoding="utf-8")
    broken = dict(kb.stacks[0], dev_speed=9)
    (tmp_path / "stacks.json").write_text(json.dumps({"stack": [broken]}), encoding="utf-8")
    with pytest.raises(KnowledgeError):
        load_knowledge(tmp_path)


# Conditions and expressions --------------------------------------------------

@pytest.mark.parametrize("cond, answers, expected", [
    ({"var": "x", "op": "==", "nilai": 1}, {"x": 1}, True),
    ({"var": "x", "op": "!=", "nilai": 1}, {"x": 2}, True),
    ({"var": "x", "op": "in", "nilai": [1, 2]}, {"x": 3}, False),
    ({"var": "x", "op": "intersects", "nilai": ["a"]}, {"x": ["a", "b"]}, True),
    ({"var": "x", "op": "not_intersects", "nilai": ["a"]}, {"x": ["b"]}, True),
    ({"var": "x", "op": "nonempty"}, {"x": []}, False),
    ({"var": "x", "op": "==", "nilai": 1}, {}, False),
    ({"var": "x", "op": "!=", "nilai": 1}, {}, True),
])
def test_eval_condition(cond, answers, expected):
    assert eval_condition(cond, answers) is expected


@pytest.mark.parametrize("expr, expected", [
    ({"atribut": "n", "op": "<=", "nilai": 2}, True),
    ({"atribut": "n", "op": ">", "nilai": 2}, False),
    ({"atribut": "tags", "op": "contains", "nilai": "a"}, True),
    ({"atribut": "tags", "op": "subset", "nilai": {"var": "known"}}, True),
    ({"atribut": "tags", "op": "subset", "nilai": []}, False),
    ({"atribut": "kind", "op": "in", "nilai": ["x", "y"]}, True),
    ({"any": [{"atribut": "n", "op": ">", "nilai": 5}, {"atribut": "kind", "op": "==", "nilai": "x"}]}, True),
    ({"all": [{"atribut": "n", "op": ">", "nilai": 5}, {"atribut": "kind", "op": "==", "nilai": "x"}]}, False),
])
def test_eval_expr(expr, expected):
    stack = {"n": 2, "tags": ["a", "b"], "kind": "x"}
    assert eval_expr(expr, stack, {"known": ["a", "b", "c"]}) is expected


def test_short_deadline_accepts_known_language(kb):
    rule = next(r for r in kb.filter_rules if r["id"] == "R02")
    answers = {"deadline": "le2", "bahasa_dikuasai": ["java"]}
    spring = kb.stack("springboot-postgresql")
    assert rule_applies(rule, answers)
    assert check_stack(spring, [rule], answers).passes
    assert not check_stack(spring, [rule], {"deadline": "le2", "bahasa_dikuasai": ["php"]}).passes


def test_relaxed_rule_is_not_active(kb, personas):
    ids = {r["id"] for r in active_rules(kb.filter_rules, personas["A"], {"R03"})}
    assert "R03" not in ids and "R02" in ids


def test_budget_rules_depend_on_scale(kb, personas):
    a = personas["A"]
    assert "R03" in {r["id"] for r in active_rules(kb.filter_rules, a)}
    a["skala"] = "produk_nyata"
    ids = {r["id"] for r in active_rules(kb.filter_rules, a)}
    assert "R18" in ids and "R03" not in ids


def test_compatibility_warning(kb, personas):
    assert {w["id"] for w in compatibility_warnings(kb.compat_rules, personas["D"])} == {"K01", "K03"}


# MAUT ----------------------------------------------------------------------

def test_weights_are_normalised():
    w = maut.normalise_weights({"kemudahan": 5, "biaya": 1})
    assert pytest.approx(sum(w.values())) == 1
    assert w["kemudahan"] == pytest.approx(5 * w["biaya"])


def test_weights_clamp_bad_input():
    w = maut.normalise_weights({"kemudahan": 99, "biaya": "abc"})
    assert w["kemudahan"] == pytest.approx(5 / (5 + 3 * 6))


def test_cost_value_uses_scale(kb):
    supabase = kb.stack("nextjs-supabase")
    kuliah = {"skala": "tugas_kuliah", "budget_hosting": "bebas"}
    produk = {"skala": "produk_nyata", "budget_hosting": "bebas"}
    assert maut.attribute_value(supabase, "biaya", kuliah, maut.cost_reference(kb.stacks, kuliah)) == 1.0
    assert maut.attribute_value(supabase, "biaya", produk, maut.cost_reference(kb.stacks, produk)) == 0.0


def test_score_adds_soft_bonus(kb):
    w = maut.normalise_weights({})
    stack = kb.stack("laravel-mysql")
    plain = maut.score(stack, {}, w, 1)
    boosted = maut.score(stack, {}, w, 1, bonus=0.1)
    assert boosted["total"] == pytest.approx(plain["total"] + 0.1)


# Relaxation and critique ---------------------------------------------------

def test_relaxation_returns_minimal_sets(kb, personas):
    answers = personas["D"]
    rules = active_rules(kb.filter_rules, answers)
    suggestions = find_relaxations(kb.stacks, rules, answers)
    assert suggestions
    sets = [frozenset(r["id"] for r in s["rule"]) for s in suggestions]
    for a in sets:
        assert not any(b < a for b in sets), "suggestion is not minimal"
    assert all(s["jumlah_stack"] >= 1 for s in suggestions)


def test_critique_builds_relative_rule(kb):
    [rule] = build_critique_rules([{"jenis": "lebih_mudah", "acuan": "springboot-postgresql"}], kb.stack)
    assert rule["maka"] == {"atribut": "learning_curve", "op": "<", "nilai": 5}


def test_unknown_critique_is_rejected(kb):
    with pytest.raises(CritiqueError):
        build_critique_rules([{"jenis": "lebih_keren", "acuan": "unity"}], kb.stack)
    with pytest.raises(CritiqueError):
        build_critique_rules([{"jenis": "lebih_mudah", "acuan": "tidak-ada"}], kb.stack)

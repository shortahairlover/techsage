"""Evaluate rule conditions against user answers and rule consequences against stacks.

A rule has two parts:
    jika: conditions on the user's answers (all must hold for the rule to apply)
    maka: an expression on stack attributes that must hold when the rule applies
"""

from __future__ import annotations

from dataclasses import dataclass, field


def _as_set(value) -> set:
    if value is None:
        return set()
    if isinstance(value, (list, tuple, set)):
        return set(value)
    return {value}


def resolve(value, answers: dict):
    """Replace {"var": name} with the user's answer for that name."""
    if isinstance(value, dict) and "var" in value:
        return answers.get(value["var"])
    return value


# Conditions on user answers ------------------------------------------------

def eval_condition(cond: dict, answers: dict) -> bool:
    actual = answers.get(cond["var"])
    op = cond["op"]
    expected = cond.get("nilai")

    if op == "nonempty":
        return bool(actual)
    if actual is None:
        # Unanswered (e.g. a question that was not shown): only negative checks hold.
        return op in ("!=", "not_intersects")
    if op == "==":
        return actual == expected
    if op == "!=":
        return actual != expected
    if op == "in":
        return actual in expected
    if op == "intersects":
        return bool(_as_set(actual) & _as_set(expected))
    if op == "not_intersects":
        return not (_as_set(actual) & _as_set(expected))
    raise ValueError(f"Unknown condition operator: {op}")


def rule_applies(rule: dict, answers: dict) -> bool:
    return all(eval_condition(c, answers) for c in rule.get("jika", []))


# Expressions on stack attributes -------------------------------------------

def eval_expr(expr: dict, stack: dict, answers: dict) -> bool:
    if "all" in expr:
        return all(eval_expr(e, stack, answers) for e in expr["all"])
    if "any" in expr:
        return any(eval_expr(e, stack, answers) for e in expr["any"])

    actual = stack.get(expr["atribut"])
    expected = resolve(expr["nilai"], answers)
    op = expr["op"]

    if op == "==":
        return actual == expected
    if op == "!=":
        return actual != expected
    if op in ("<=", ">=", "<", ">"):
        if actual is None or expected is None:
            return False
        return {
            "<=": actual <= expected,
            ">=": actual >= expected,
            "<": actual < expected,
            ">": actual > expected,
        }[op]
    if op == "in":
        return actual in (expected or [])
    if op == "contains":
        return expected in (actual or [])
    if op == "subset":
        wanted = _as_set(expected)
        return bool(wanted) and _as_set(actual) <= wanted
    if op == "intersects":
        return bool(_as_set(actual) & _as_set(expected))
    raise ValueError(f"Unknown expression operator: {op}")


# Checking a stack against the active rules ---------------------------------

@dataclass
class StackCheck:
    stack: dict
    passes: bool
    violated: list[dict] = field(default_factory=list)
    satisfied_hard: list[dict] = field(default_factory=list)
    satisfied_soft: list[dict] = field(default_factory=list)
    missed_soft: list[dict] = field(default_factory=list)


def active_rules(rules: list[dict], answers: dict, relaxed: set[str] | None = None) -> list[dict]:
    """Rules whose conditions hold for these answers, minus rules the user relaxed."""
    relaxed = relaxed or set()
    return [r for r in rules if r["id"] not in relaxed and rule_applies(r, answers)]


def check_stack(stack: dict, rules: list[dict], answers: dict) -> StackCheck:
    """Check one stack against rules that already apply to the answers."""
    result = StackCheck(stack=stack, passes=True)
    for rule in rules:
        ok = eval_expr(rule["maka"], stack, answers)
        if rule["kekuatan"] == "hard":
            if ok:
                result.satisfied_hard.append(rule)
            else:
                result.violated.append(rule)
                result.passes = False
        else:
            (result.satisfied_soft if ok else result.missed_soft).append(rule)
    return result


def filter_stacks(stacks: list[dict], rules: list[dict], answers: dict) -> list[StackCheck]:
    """Return checks for stacks that satisfy every hard rule."""
    checks = (check_stack(s, rules, answers) for s in stacks)
    return [c for c in checks if c.passes]


def compatibility_warnings(compat_rules: list[dict], answers: dict) -> list[dict]:
    return [
        {"id": r["id"], "nama": r["nama"], "pesan": r["pesan"]}
        for r in compat_rules
        if rule_applies(r, answers)
    ]

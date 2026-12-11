"""End-to-end scenarios that mirror how a real user would use TechSage."""

from engine.recommender import recommend


def ids(result):
    return [h["stack"]["id"] for h in result["hasil"]]


def test_a_solo_php_web_project(kb, personas):
    result = recommend(kb, personas["A"])
    assert ids(result)[:2] == ["codeigniter-mysql", "laravel-mysql"]
    reasons = {r["id"] for r in result["hasil"][0]["penjelasan"]["alasan"]}
    assert {"R02", "R03", "R09", "R17"} <= reasons
    assert result["relaxation"] == []


def test_b_cross_platform_chat_app(kb, personas):
    result = recommend(kb, personas["B"])
    assert ids(result)[0] == "reactnative-expo-firebase"
    for hit in result["hasil"]:
        assert hit["stack"]["platform"] and {"android", "ios"} <= set(hit["stack"]["platform"])
    assert "R06" in {r["id"] for r in result["rule_aktif"]}


def test_c_machine_learning_uses_python(kb, personas):
    result = recommend(kb, personas["C"])
    assert len(result["hasil"]) == 5
    assert all("python" in h["stack"]["bahasa"] for h in result["hasil"])
    assert "streamlit-sqlite" in ids(result)


def test_d_conflicting_needs_suggest_relaxation(kb, personas):
    result = recommend(kb, personas["D"])
    assert result["hasil"] == []
    assert {w["id"] for w in result["peringatan"]} == {"K01", "K03"}
    first = result["relaxation"][0]
    assert [r["id"] for r in first["rule"]] == ["R09"]

    relaxed = recommend(kb, personas["D"], relaxed=["R09"])
    assert ids(relaxed) == ["flutter-firebase"]
    assert relaxed["dilonggarkan"] == ["R09"]


def test_e_critique_changes_ranking(kb, personas):
    first = recommend(kb, personas["B"])
    top = first["hasil"][0]["stack"]
    after = recommend(kb, personas["B"], critiques=[{"jenis": "lebih_mudah", "acuan": top["id"]}])
    assert top["id"] not in ids(after)
    assert all(h["stack"]["learning_curve"] < top["learning_curve"] for h in after["hasil"])
    assert any(r["id"] == "C1" for r in after["rule_aktif"])


def test_impossible_critique_can_be_relaxed(kb, personas):
    critiques = [{"jenis": "lebih_murah", "acuan": "flutter-firebase"}]
    result = recommend(kb, personas["B"], critiques=critiques)
    assert result["hasil"] == []
    assert any(r["id"] == "C1" for s in result["relaxation"] for r in s["rule"])


def test_priorities_change_order(kb, personas):
    answers = personas["C"]
    answers["prioritas"] = {"performa": 5, "skalabilitas": 5, "kemudahan": 1, "kecepatan_develop": 1}
    assert ids(recommend(kb, answers))[0] == "fastapi-react-postgresql"
    answers["prioritas"] = {"kemudahan": 5, "kecepatan_develop": 5, "performa": 1, "skalabilitas": 1}
    assert ids(recommend(kb, answers))[0] == "streamlit-sqlite"


def test_platform_answer_ignored_for_non_mobile(kb, personas):
    answers = dict(personas["A"], platform_mobile="ios")
    assert ids(recommend(kb, answers)) == ids(recommend(kb, personas["A"]))

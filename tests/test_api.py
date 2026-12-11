import pytest

from app import create_app


@pytest.fixture
def client(kb):
    app = create_app(kb)
    app.config["TESTING"] = True
    return app.test_client()


@pytest.mark.parametrize("path", ["/", "/wizard", "/hasil", "/basis-pengetahuan"])
def test_pages_render(client, path):
    response = client.get(path)
    assert response.status_code == 200
    assert "text/html" in response.content_type
    assert b"js/common.js" in response.data


def test_home_counts_come_from_knowledge(client, kb):
    html = client.get("/").get_data(as_text=True)
    assert f"{len(kb.filter_rules)} aturan" in html
    assert f"{len(kb.stacks)} stack" in html


def test_static_assets_exist(client, kb):
    for path in ["/static/css/app.css", "/static/img/logo.svg", "/static/fonts/plus-jakarta-sans-latin-wght.woff2"]:
        assert client.get(path).status_code == 200
    for stack in kb.stacks:
        for name in stack["ikon"]:
            assert client.get(f"/static/icons/tech/{name}.svg").status_code == 200, name


def test_questions(client):
    data = client.get("/api/questions").get_json()
    assert data["pertanyaan"][0]["id"] == "jenis_proyek"


def test_knowledge(client):
    data = client.get("/api/knowledge").get_json()
    assert len(data["stack"]) >= 30
    assert len(data["rules"]["filter"]) == 20
    assert "lebih_mudah" in data["critiques"]
    assert data["survei"]["total_responden"] > 0


def test_recommend(client, personas):
    response = client.post("/api/recommend", json={"jawaban": personas["A"]})
    assert response.status_code == 200
    data = response.get_json()
    assert data["hasil"][0]["stack"]["id"] == "codeigniter-mysql"
    assert data["hasil"][0]["penjelasan"]["alasan"]


def test_recommend_with_critique_and_relaxation(client, personas):
    critique = client.post("/api/recommend", json={
        "jawaban": personas["B"],
        "critiques": [{"jenis": "lebih_mudah", "acuan": "reactnative-expo-firebase"}],
    }).get_json()
    assert "reactnative-expo-firebase" not in [h["stack"]["id"] for h in critique["hasil"]]

    relaxed = client.post("/api/recommend", json={"jawaban": personas["D"], "dilonggarkan": ["R09"]}).get_json()
    assert relaxed["hasil"][0]["stack"]["id"] == "flutter-firebase"


def test_non_json_body(client):
    response = client.post("/api/recommend", data="halo", content_type="text/plain")
    assert response.status_code == 400
    assert response.get_json()["error"]


def test_missing_required_answer(client, personas):
    answers = dict(personas["A"])
    del answers["deadline"]
    data = client.post("/api/recommend", json={"jawaban": answers}).get_json()
    assert {"field": "deadline", "pesan": "Pertanyaan ini wajib dijawab."} in data["detail"]


def test_platform_required_only_for_mobile(client, personas):
    answers = dict(personas["B"])
    del answers["platform_mobile"]
    data = client.post("/api/recommend", json={"jawaban": answers}).get_json()
    assert any(e["field"] == "platform_mobile" for e in data["detail"])
    assert client.post("/api/recommend", json={"jawaban": personas["A"]}).status_code == 200


@pytest.mark.parametrize("patch, field", [
    ({"jenis_proyek": "roket"}, "jenis_proyek"),
    ({"bahasa_dikuasai": ["cobol"]}, "bahasa_dikuasai"),
    ({"butuh_auth": "ya"}, "butuh_auth"),
    ({"prioritas": {"biaya": 9}}, "prioritas.biaya"),
    ({"warna_favorit": "biru"}, "warna_favorit"),
])
def test_invalid_answers(client, personas, patch, field):
    data = client.post("/api/recommend", json={"jawaban": {**personas["A"], **patch}}).get_json()
    assert any(e["field"] == field for e in data["detail"])


def test_invalid_critique_and_relaxation(client, personas):
    bad_kind = client.post("/api/recommend", json={
        "jawaban": personas["A"], "critiques": [{"jenis": "lebih_keren"}]})
    assert bad_kind.status_code == 400
    bad_ref = client.post("/api/recommend", json={
        "jawaban": personas["A"], "critiques": [{"jenis": "lebih_mudah", "acuan": "tidak-ada"}]})
    assert bad_ref.status_code == 400
    bad_rule = client.post("/api/recommend", json={"jawaban": personas["A"], "dilonggarkan": ["R99"]})
    assert bad_rule.status_code == 400


def test_api_404_is_json(client):
    response = client.get("/api/tidak-ada")
    assert response.status_code == 404
    assert response.get_json()["error"]

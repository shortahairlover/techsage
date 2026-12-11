"""TechSage web app: JSON API plus the pages that use it."""

from __future__ import annotations

import json

from flask import Flask, jsonify, render_template, request
from werkzeug.exceptions import HTTPException

from engine.critique import CRITIQUES, CritiqueError
from engine.knowledge import DATA_DIR, Knowledge, load_knowledge
from engine.recommender import recommend
from engine.validation import validate_answers, validate_critiques, validate_relaxed


def _survey_meta() -> dict:
    path = DATA_DIR / "survey_scores.json"
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8")).get("meta", {})


def create_app(knowledge: Knowledge | None = None) -> Flask:
    app = Flask(__name__)
    app.json.ensure_ascii = False
    app.json.sort_keys = False
    kb = knowledge or load_knowledge()
    survey_meta = _survey_meta()
    rule_ids = {r["id"] for r in kb.filter_rules}

    def bad_request(message: str, detail: list | None = None):
        return jsonify({"error": message, "detail": detail or []}), 400

    # Pages -------------------------------------------------------------------

    @app.template_filter("ribuan")
    def thousands(value: int) -> str:
        return f"{int(value):,}".replace(",", ".")

    @app.get("/")
    def home():
        return render_template(
            "index.html",
            jumlah_stack=len(kb.stacks),
            jumlah_aturan=len(kb.filter_rules),
            survei=survey_meta,
        )

    @app.get("/wizard")
    def wizard():
        return render_template("wizard.html")

    @app.get("/hasil")
    def results():
        return render_template("results.html")

    @app.get("/basis-pengetahuan")
    def knowledge_page():
        return render_template("knowledge.html")

    # API ---------------------------------------------------------------------

    @app.get("/api/questions")
    def api_questions():
        return jsonify({"pertanyaan": kb.questions})

    @app.get("/api/knowledge")
    def api_knowledge():
        return jsonify({
            "stack": kb.stacks,
            "rules": {"filter": kb.filter_rules, "kompatibilitas": kb.compat_rules},
            "critiques": {k: v["label"] for k, v in CRITIQUES.items()},
            "survei": survey_meta,
        })

    @app.post("/api/recommend")
    def api_recommend():
        body = request.get_json(silent=True)
        if not isinstance(body, dict):
            return bad_request("Body harus berupa JSON.")

        answers = body.get("jawaban")
        critiques = body.get("critiques")
        relaxed = body.get("dilonggarkan")

        errors = (
            validate_answers(kb.questions, answers)
            + validate_critiques(critiques)
            + validate_relaxed(relaxed, rule_ids)
        )
        if errors:
            return bad_request("Jawaban belum valid.", errors)

        try:
            result = recommend(kb, answers, critiques=critiques, relaxed=relaxed)
        except CritiqueError as exc:
            return bad_request("Critique tidak valid.", [{"field": "critiques", "pesan": str(exc)}])
        return jsonify(result)

    @app.errorhandler(HTTPException)
    def http_error(exc: HTTPException):
        if request.path.startswith("/api/"):
            return jsonify({"error": exc.description, "detail": []}), exc.code
        return exc

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)

import pytest

from engine.knowledge import load_knowledge

BASE = {
    "ukuran_tim": "1",
    "skala": "tugas_kuliah",
    "butuh_realtime": False,
    "butuh_auth": False,
    "tipe_data": "tidak_tahu",
    "butuh_offline": False,
    "budget_hosting": "gratis",
}

PERSONAS = {
    # A: solo web project, knows PHP, 2-week deadline, free hosting, relational data
    "A": {**BASE, "jenis_proyek": "web_app", "bahasa_dikuasai": ["php"], "deadline": "le2",
          "butuh_auth": True, "tipe_data": "relasional"},
    # B: final-year chat app for Android and iOS, knows JavaScript
    "B": {**BASE, "jenis_proyek": "mobile_app", "platform_mobile": "keduanya",
          "bahasa_dikuasai": ["javascript"], "ukuran_tim": "2-3", "deadline": "7-12",
          "skala": "tugas_akhir", "butuh_realtime": True, "butuh_auth": True, "tipe_data": "dokumen"},
    # C: machine learning project with a demo, knows Python
    "C": {**BASE, "jenis_proyek": "ml_data", "bahasa_dikuasai": ["python"], "deadline": "3-6"},
    # D: conflicting needs, nothing fits without relaxing something
    "D": {**BASE, "jenis_proyek": "mobile_app", "platform_mobile": "ios", "bahasa_dikuasai": ["php"],
          "deadline": "le2", "skala": "produk_nyata", "tipe_data": "relasional", "butuh_offline": True},
}


@pytest.fixture(scope="session")
def kb():
    return load_knowledge()


@pytest.fixture
def personas():
    return {k: dict(v) for k, v in PERSONAS.items()}

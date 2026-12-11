"""Derive technology scores from the Stack Overflow Developer Survey.

The survey is used as a knowledge source, not as training data. This script runs
once to turn survey answers into 1-5 scores, then writes them into the stack
catalog (komunitas, kepuasan, learning_curve).

Usage:
    1. Download survey_results_public.csv for the chosen year from
       https://survey.stackoverflow.co/ into data/raw/
    2. pip install -r requirements-dev.txt
    3. python tools/derive_scores.py
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
RAW_CSV = ROOT / "data" / "raw" / "survey_results_public.csv"
SCORES_OUT = ROOT / "data" / "survey_scores.json"
STACKS_FILE = ROOT / "data" / "stacks.json"

SURVEY_YEAR = 2026
SURVEY_URL = "https://survey.stackoverflow.co/2026"
SURVEY_LICENSE = "Open Database License (ODbL) 1.0"

# Survey category -> (have worked with column, admired column)
CATEGORIES = {
    "Languages": ("LanguagesHaveWorkedWith", "LanguagesAdmired"),
    "Databases": ("DatabasesHaveWorkedWith", "DatabasesAdmired"),
    "WebFramework": ("WebFrameworkHaveWorkedWith", "WebFrameworkAdmired"),
    "CloudPlat": ("CloudPlatHaveWorkedWith", "CloudPlatAdmired"),
}

IGNORED = {"Other, please specify"}
LEARNER_MAX_YEARS = 3
MIN_SAMPLE = 100
PROXY_KOMUNITAS_MAX = 4


def round_half_up(x: float) -> int:
    return int(math.floor(x + 0.5))


def to_score(percentile: float) -> int:
    """Map a percentile rank (0, 1] to a 1-5 score using quintiles."""
    return min(5, int(percentile * 5 - 1e-9) + 1)


def split_counts(series: pd.Series) -> pd.Series:
    values = series.dropna().str.split(";").explode().str.strip()
    return values[~values.isin(IGNORED)].value_counts()


def derive(df: pd.DataFrame) -> dict:
    years = pd.to_numeric(df["YearsCode"], errors="coerce")
    is_learner = (df["Role"] == "Student") | (years <= LEARNER_MAX_YEARS)

    result: dict[str, dict] = {}
    for category, (have_col, admired_col) in CATEGORIES.items():
        answered = df[have_col].notna()
        base_n = int(answered.sum())
        learner_n = int((answered & is_learner).sum())

        have = split_counts(df.loc[answered, have_col])
        admired = split_counts(df.loc[answered, admired_col])
        learner_have = split_counts(df.loc[answered & is_learner, have_col])

        table = pd.DataFrame({"pengguna": have})
        table["usage_pct"] = table["pengguna"] / base_n * 100
        table["admired_pct"] = admired.reindex(table.index).fillna(0) / table["pengguna"] * 100
        learner_pct = learner_have.reindex(table.index).fillna(0) / learner_n * 100
        table["learner_index"] = learner_pct / table["usage_pct"]

        table["skor_usage"] = table["usage_pct"].rank(pct=True).map(to_score)
        table["skor_admired"] = table["admired_pct"].rank(pct=True).map(to_score)
        table["skor_learner"] = table["learner_index"].rank(pct=True).map(to_score)

        result[category] = {
            "responden_menjawab": base_n,
            "responden_pemula": learner_n,
            "teknologi": {
                name: {
                    "pengguna": int(row.pengguna),
                    "usage_pct": round(float(row.usage_pct), 2),
                    "admired_pct": round(float(row.admired_pct), 2),
                    "learner_index": round(float(row.learner_index), 3),
                    "skor_usage": int(row.skor_usage),
                    "skor_admired": int(row.skor_admired),
                    "skor_learner": int(row.skor_learner),
                    "sampel_kecil": bool(row.pengguna < MIN_SAMPLE),
                }
                for name, row in table.sort_values("pengguna", ascending=False).iterrows()
            },
        }
    return result


def apply_to_stacks(scores: dict) -> list[str]:
    catalog = json.loads(STACKS_FILE.read_text(encoding="utf-8"))
    report = []
    for stack in catalog["stack"]:
        refs = stack["survei"]
        rows = []
        for ref in refs:
            tech = scores[ref["kategori"]]["teknologi"].get(ref["nama"])
            if tech is None:
                raise SystemExit(f"{stack['id']}: '{ref['nama']}' not found in {ref['kategori']}")
            rows.append(tech)

        # True when the stack's main framework is not in the survey, so language data stands in for it.
        uses_proxy = stack.get("proksi", False)

        def mean(key: str) -> float:
            return sum(r[key] for r in rows) / len(rows)

        komunitas = round_half_up(mean("skor_usage"))
        if uses_proxy:
            # A framework missing from the survey only has part of its language's users.
            komunitas = min(komunitas, PROXY_KOMUNITAS_MAX)
        kepuasan = round_half_up(mean("skor_admired"))
        lc_base = 6 - round_half_up(mean("skor_learner"))
        adj = stack.get("penyesuaian_learning_curve", {}).get("nilai", 0)
        learning_curve = max(1, min(5, lc_base + adj))

        stack["komunitas"] = komunitas
        stack["kepuasan"] = kepuasan
        stack["learning_curve"] = learning_curve
        stack["skor_survei"] = {
            "rata_usage": round(mean("skor_usage"), 2),
            "rata_admired": round(mean("skor_admired"), 2),
            "rata_learner": round(mean("skor_learner"), 2),
            "learning_curve_dasar": lc_base,
        }
        stack["sumber"] = {
            "komunitas": "survei (proksi bahasa)" if uses_proxy else "survei",
            "kepuasan": "survei (proksi bahasa)" if uses_proxy else "survei",
            "learning_curve": "survei + penyesuaian tim" if adj else "survei",
            "dev_speed": "penilaian tim",
            "performa": "penilaian tim",
            "skalabilitas": "penilaian tim",
            "fitur_dan_biaya": "dokumentasi resmi",
        }
        report.append(
            f"{stack['id']:<28} komunitas={komunitas} kepuasan={kepuasan} "
            f"learning_curve={learning_curve} (dasar {lc_base}, penyesuaian {adj:+d})"
        )

    STACKS_FILE.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--csv", type=Path, default=RAW_CSV)
    args = parser.parse_args()

    if not args.csv.exists():
        raise SystemExit(f"Survey file not found: {args.csv}")

    columns = ["Role", "YearsCode"] + [c for pair in CATEGORIES.values() for c in pair]
    df = pd.read_csv(args.csv, usecols=columns, low_memory=False)

    scores = {
        "meta": {
            "sumber": f"Stack Overflow Developer Survey {SURVEY_YEAR}",
            "url": SURVEY_URL,
            "lisensi": SURVEY_LICENSE,
            "total_responden": int(len(df)),
            "definisi": {
                "usage_pct": "Persentase responden (yang menjawab kategori itu) yang pernah memakai teknologi tersebut.",
                "admired_pct": "Persentase pemakai yang ingin tetap memakai teknologi tersebut.",
                "learner_index": f"Usage di kalangan pemula (Role = Student atau pengalaman coding <= {LEARNER_MAX_YEARS} tahun) dibagi usage semua responden. Di atas 1 berarti relatif lebih populer di kalangan pemula.",
                "proksi": f"Stack yang frameworknya tidak ada di survei memakai data bahasanya; nilai komunitas dibatasi maksimal {PROXY_KOMUNITAS_MAX}.",
                "skor": "Peringkat persentil dalam satu kategori dibagi lima kuantil: 20% terbawah = 1, 20% teratas = 5.",
            },
        },
        "kategori": derive(df),
    }
    SCORES_OUT.write_text(json.dumps(scores, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {SCORES_OUT.relative_to(ROOT)}")

    for line in apply_to_stacks(scores["kategori"]):
        print(line)
    print(f"Updated {STACKS_FILE.relative_to(ROOT)}")


if __name__ == "__main__":
    main()

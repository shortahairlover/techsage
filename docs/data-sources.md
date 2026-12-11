# Sumber Data dan Metodologi

TechSage adalah sistem rekomendasi berbasis pengetahuan. Sistem ini **tidak dilatih** dengan data interaksi pengguna. Pengetahuannya terdiri dari tiga bagian:

| Bagian | File | Asal |
|---|---|---|
| Katalog stack (atribut produk) | `data/stacks.json` | Dokumentasi resmi, penilaian tim, dan Stack Overflow Developer Survey 2026 |
| Rule rekomendasi | `data/rules.json` | Pengetahuan pakar (tim) |
| Pertanyaan kebutuhan pengguna | `data/questions.json` | Disusun tim |

Data survei hanya diolah **sekali** untuk mengisi nilai beberapa atribut katalog. Setelah itu mesin rekomendasi bekerja dengan rule dan perhitungan utility, tanpa membaca data survei lagi.

## 1. Dataset survei

- **Sumber:** Stack Overflow Developer Survey 2026, https://survey.stackoverflow.co/2026
- **File:** `survey_results_public.csv` (122 MB, tidak disimpan di repo)
- **Lisensi:** Open Database License (ODbL) 1.0
- **Total responden:** 30.903

Kolom yang dipakai:

| Kolom | Isi |
|---|---|
| `LanguagesHaveWorkedWith`, `LanguagesAdmired` | Bahasa pemrograman yang pernah dipakai dan yang ingin tetap dipakai |
| `DatabasesHaveWorkedWith`, `DatabasesAdmired` | Database |
| `WebFrameworkHaveWorkedWith`, `WebFrameworkAdmired` | Web framework |
| `CloudPlatHaveWorkedWith`, `CloudPlatAdmired` | Platform cloud dan tooling |
| `Role`, `YearsCode` | Untuk menandai responden pemula |

Jumlah responden yang menjawab tiap kategori:

| Kategori | Menjawab | Pemula |
|---|---|---|
| Languages | 13.924 | 1.392 |
| Databases | 11.852 | 896 |
| WebFramework | 9.957 | 851 |
| CloudPlat | 10.759 | 777 |

## 2. Metrik per teknologi

Dihitung oleh `tools/derive_scores.py` untuk setiap teknologi dalam satu kategori:

| Metrik | Rumus | Arti |
|---|---|---|
| `usage_pct` | pemakai / responden yang menjawab kategori x 100 | Seberapa luas dipakai (ukuran komunitas) |
| `admired_pct` | pemakai yang ingin tetap memakai / pemakai x 100 | Seberapa puas pemakainya |
| `learner_index` | usage di kalangan pemula / usage semua responden | Di atas 1 berarti relatif lebih populer di kalangan pemula, dipakai sebagai indikasi mudah dipelajari |

Pemula didefinisikan sebagai responden dengan `Role = Student` atau pengalaman coding (`YearsCode`) paling lama 3 tahun.

Setiap metrik lalu diubah menjadi skor 1 sampai 5 dengan **kuantil di dalam kategorinya**: teknologi diurutkan, 20% terbawah mendapat 1, 20% teratas mendapat 5. Hasil lengkap ada di `data/survey_scores.json`.

## 3. Dari teknologi ke stack

Satu stack terdiri dari beberapa teknologi (misalnya Next.js dan Supabase). Nilai stack adalah rata-rata skor teknologi penyusunnya, dibulatkan:

| Atribut stack | Perhitungan |
|---|---|
| `komunitas` | rata-rata skor usage |
| `kepuasan` | rata-rata skor admired |
| `learning_curve` | 6 dikurangi rata-rata skor learner, lalu disesuaikan paling banyak 1 poin dengan alasan tertulis |

**Proksi bahasa.** Survei 2026 tidak memuat framework mobile, game, desktop, IoT, dan alat data science (misalnya Flutter, Unity, Electron, Streamlit). Untuk stack seperti ini dipakai data bahasanya (Flutter memakai Dart, Unity memakai C#, Streamlit memakai Python). Stack tersebut ditandai `"proksi": true`, dan nilai `komunitas`-nya dibatasi paling tinggi 4, karena pemakai sebuah framework hanya sebagian dari pemakai bahasanya.

**Penyesuaian learning curve.** Indikator pemula kadang menyesatkan, misalnya bahasa yang banyak dipakai profesional enterprise mendapat skor sulit walaupun ada jalur belajar yang ramah pemula. Penyesuaian dicatat di field `penyesuaian_learning_curve` beserta alasannya.

## 4. Atribut lain

| Atribut | Sumber |
|---|---|
| `realtime_bawaan`, `auth_bawaan`, `offline_support`, `cross_platform`, `platform`, `tipe_db` | Dokumentasi resmi tiap framework dan layanan |
| `free_tier`, `biaya_min_bulan` | Halaman harga layanan hosting (paket gratis atau paket termurah) |
| `dev_speed`, `performa`, `skalabilitas` | Penilaian tim, alasannya ditulis di field `alasan` |

Setiap stack menyimpan asal nilainya di field `sumber`.

## 5. Teknologi survei yang dipakai

| Kategori | Teknologi | Pengguna | Usage % | Admired % | Learner index | Skor usage | Skor admired | Skor learner |
|---|---|---|---|---|---|---|---|---|
| Databases | Cloud Firestore | 582 | 4.91 | 34.02 | 1.227 | 3 | 2 | 4 |
| Databases | Firebase Realtime Database | 504 | 4.25 | 38.69 | 1.785 | 2 | 3 | 5 |
| Databases | Microsoft SQL Server | 3270 | 27.59 | 41.77 | 0.607 | 5 | 4 | 1 |
| Databases | MongoDB | 2297 | 19.38 | 38.53 | 1.29 | 4 | 3 | 4 |
| Databases | MySQL | 4235 | 35.73 | 38.23 | 1.193 | 5 | 3 | 4 |
| Databases | Pocketbase | 128 | 1.08 | 45.31 | 2.17 | 1 | 4 | 5 |
| Databases | PostgreSQL | 6983 | 58.92 | 62.25 | 0.907 | 5 | 5 | 2 |
| Databases | SQLite | 5081 | 42.87 | 56.37 | 1.27 | 5 | 5 | 4 |
| Databases | Supabase | 933 | 7.87 | 41.26 | 1.886 | 4 | 4 | 5 |
| Languages | C# | 3818 | 27.42 | 50.08 | 0.849 | 5 | 4 | 1 |
| Languages | C++ | 3425 | 24.6 | 45.81 | 1.729 | 5 | 3 | 4 |
| Languages | Dart | 694 | 4.98 | 42.22 | 1.283 | 4 | 3 | 3 |
| Languages | GDScript | 571 | 4.1 | 53.77 | 2.435 | 3 | 5 | 5 |
| Languages | Go | 2328 | 16.72 | 49.48 | 0.859 | 4 | 4 | 2 |
| Languages | JavaScript | 8742 | 62.78 | 42.03 | 0.951 | 5 | 3 | 2 |
| Languages | Kotlin | 1524 | 10.95 | 43.11 | 1.063 | 4 | 3 | 2 |
| Languages | MicroPython | 384 | 2.76 | 36.98 | 2.292 | 2 | 2 | 5 |
| Languages | PHP | 2490 | 17.88 | 35.7 | 0.86 | 4 | 2 | 2 |
| Languages | Python | 8182 | 58.76 | 50.61 | 1.196 | 5 | 4 | 3 |
| Languages | Rust | 2540 | 18.24 | 67.4 | 1.449 | 4 | 5 | 3 |
| Languages | Swift | 827 | 5.94 | 48.25 | 0.835 | 4 | 4 | 1 |
| Languages | TypeScript | 6169 | 44.3 | 53.01 | 0.759 | 5 | 5 | 1 |
| WebFramework | ASP.NET Core | 2045 | 20.54 | 58.0 | 0.515 | 5 | 5 | 1 |
| WebFramework | Django | 1160 | 11.65 | 43.79 | 1.372 | 4 | 2 | 4 |
| WebFramework | Express | 1604 | 16.11 | 39.78 | 1.379 | 4 | 2 | 4 |
| WebFramework | FastAPI | 1903 | 19.11 | 51.34 | 1.162 | 5 | 4 | 3 |
| WebFramework | Flask | 1284 | 12.9 | 38.08 | 1.504 | 4 | 1 | 5 |
| WebFramework | Laravel | 785 | 7.88 | 45.22 | 0.745 | 3 | 3 | 2 |
| WebFramework | Next.js | 2117 | 21.26 | 39.3 | 1.194 | 5 | 2 | 4 |
| WebFramework | Node.js | 4769 | 47.9 | 46.11 | 1.17 | 5 | 3 | 3 |
| WebFramework | React | 4263 | 42.81 | 46.7 | 0.985 | 5 | 3 | 3 |
| WebFramework | Spring Boot | 1314 | 13.2 | 50.15 | 0.899 | 4 | 4 | 2 |
| WebFramework | Svelte | 802 | 8.05 | 59.35 | 1.838 | 3 | 5 | 5 |
| WebFramework | SvelteKit | 576 | 5.78 | 64.41 | 1.991 | 2 | 5 | 5 |
| WebFramework | Vue.js | 1773 | 17.81 | 47.15 | 0.845 | 5 | 3 | 2 |

## 6. Hasil per stack

| Stack | Teknologi survei | Proksi | Komunitas | Kepuasan | Learning curve (dasar, penyesuaian) |
|---|---|---|---|---|---|
| Laravel + MySQL | Laravel, MySQL | tidak | 4 | 3 | 3 (3, +0) |
| CodeIgniter 4 + MySQL | PHP, MySQL | ya | 4 | 3 | 2 (3, -1) |
| Django + PostgreSQL | Django, PostgreSQL | tidak | 5 | 4 | 3 (3, +0) |
| Flask + SQLite | Flask, SQLite | tidak | 5 | 3 | 1 (1, +0) |
| FastAPI + React + PostgreSQL | FastAPI, React, PostgreSQL | tidak | 5 | 4 | 3 (3, +0) |
| MERN (MongoDB, Express, React, Node.js) | React, Express, Node.js, MongoDB | tidak | 5 | 3 | 2 (2, +0) |
| Next.js + Supabase | Next.js, Supabase | tidak | 5 | 3 | 2 (1, +1) |
| Next.js + Prisma + PostgreSQL | Next.js, TypeScript, PostgreSQL | tidak | 5 | 4 | 4 (4, +0) |
| SvelteKit + PocketBase | SvelteKit, Pocketbase | tidak | 2 | 5 | 1 (1, +0) |
| Vue + Firebase | Vue.js, Cloud Firestore | tidak | 4 | 3 | 3 (3, +0) |
| Spring Boot + PostgreSQL | Spring Boot, PostgreSQL | tidak | 5 | 5 | 5 (4, +1) |
| Go (Gin) + PostgreSQL | Go, PostgreSQL | ya | 4 | 5 | 4 (4, +0) |
| ASP.NET Core + SQL Server | ASP.NET Core, Microsoft SQL Server | tidak | 5 | 5 | 5 (5, +0) |
| Flutter + Firebase | Dart, Cloud Firestore | ya | 4 | 3 | 2 (2, +0) |
| Flutter + Supabase | Dart, Supabase | ya | 4 | 4 | 2 (2, +0) |
| React Native (Expo) + Firebase | JavaScript, React, Cloud Firestore | ya | 4 | 3 | 3 (3, +0) |
| Kotlin (Jetpack Compose) + Room | Kotlin, SQLite | ya | 4 | 4 | 3 (3, +0) |
| SwiftUI + CloudKit | Swift | ya | 4 | 4 | 4 (5, -1) |
| Ionic + Capacitor + SQLite | JavaScript, SQLite | ya | 4 | 4 | 3 (3, +0) |
| Streamlit + SQLite | Python, SQLite | ya | 4 | 5 | 1 (2, -1) |
| Gradio + Hugging Face Spaces | Python | ya | 4 | 4 | 2 (3, -1) |
| Jupyter + pandas + scikit-learn | Python | ya | 4 | 4 | 3 (3, +0) |
| Arduino + MQTT + Node-RED | C++, JavaScript | ya | 4 | 3 | 3 (3, +0) |
| ESP32 + Firebase Realtime Database | C++, Firebase Realtime Database | ya | 4 | 3 | 2 (1, +1) |
| Raspberry Pi + Python + MQTT | Python, SQLite | ya | 4 | 5 | 2 (2, +0) |
| MicroPython + ESP32 + MQTT | MicroPython | ya | 2 | 2 | 1 (1, +0) |
| Unity (C#) | C# | ya | 4 | 4 | 4 (5, -1) |
| Godot (GDScript) | GDScript | ya | 3 | 5 | 1 (1, +0) |
| Phaser (JavaScript) | JavaScript | ya | 4 | 3 | 3 (4, -1) |
| Electron + React | JavaScript, React | ya | 4 | 3 | 3 (3, +0) |
| Tauri + Svelte | Rust, Svelte | ya | 4 | 5 | 3 (2, +1) |
| Python + PySide6 (Qt) | Python | ya | 4 | 4 | 3 (3, +0) |

## 7. Keterbatasan

- Responden survei didominasi developer profesional, sehingga indikator pemula hanya perkiraan kasar tingkat kesulitan.
- Stack berlabel proksi memakai data bahasa, bukan data framework itu sendiri.
- Harga hosting dapat berubah; nilai di katalog adalah paket gratis atau paket termurah saat data disusun.
- Skor kuantil bersifat relatif di dalam kategori: skor 2 berarti lebih rendah dari kebanyakan teknologi lain di kategori yang sama, bukan berarti buruk.

## 8. Menjalankan ulang

```bash
pip install -r requirements-dev.txt
# unduh survey_results_public.csv ke data/raw/
python tools/derive_scores.py
```

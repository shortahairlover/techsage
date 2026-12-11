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
| `free_tier`, `biaya_min_bulan`, `biaya_produk_bulan` | Halaman harga resmi layanan hosting, dicek Desember 2026 (lihat bagian 7) |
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

## 7. Biaya hosting

Ada dua angka biaya per stack:

| Atribut | Arti | Dipakai saat |
|---|---|---|
| `biaya_min_bulan` | Biaya termurah untuk mulai. Boleh memakai paket gratis walaupun aplikasinya tidur saat sepi atau dibatasi kuota. | Skala proyek kuliah, tugas akhir, atau lomba |
| `biaya_produk_bulan` | Paket termurah yang **selalu aktif**: tidak tidur, tidak di-pause, dan tidak kedaluwarsa. | Skala produk nyata |

Harga dalam USD dikonversi dengan **kurs asumsi Rp16.500 per USD** dan dibulatkan ke ribuan. Biaya pendaftaran toko aplikasi (Google Play, Apple Developer Program) dan perangkat keras IoT tidak dihitung.

Harga yang dicek di halaman resmi (Desember 2026):

| Layanan | Paket gratis | Paket berbayar termurah yang dipakai |
|---|---|---|
| Render | Web service tidur setelah 15 menit tanpa trafik; PostgreSQL gratis kedaluwarsa 30 hari | Web service 512 MB USD 7/bulan; PostgreSQL 256 MB USD 6/bulan |
| Supabase | Proyek di-pause setelah 1 minggu tidak aktif | Pro USD 25/bulan |
| Neon | Tidak di-pause, compute dihentikan sementara bila kuota 100 CU-jam habis | Tidak dipakai (paket gratis dianggap cukup) |
| MongoDB Atlas | M0 gratis selamanya, 512 MB | Tidak dipakai (M0 dianggap cukup) |
| PythonAnywhere | 100 detik CPU per hari | Developer USD 10/bulan |
| Hugging Face Spaces | CPU Basic gratis | CPU Upgrade USD 22/bulan |
| Firebase | Spark gratis dengan kuota harian, tanpa batas waktu | Tidak dipakai (Spark dianggap cukup) |
| Vercel | Hobby gratis dengan batas pemakaian | Tidak dipakai |
| Azure | Paket F1 tidak didukung untuk produksi | App Service B1 + SQL Basic, perkiraan USD 18/bulan (harga tidak terbaca dari halaman, jadi ditandai perkiraan) |
| Shared hosting PHP dan VPS lokal | - | Perkiraan Rp25.000 dan Rp60.000 per bulan |

| Stack | Biaya mulai | Biaya produk nyata | Catatan |
|---|---|---|---|
| Laravel + MySQL | Rp0 | Rp25.000 | Perkiraan shared hosting PHP lokal yang selalu aktif. |
| CodeIgniter 4 + MySQL | Rp0 | Rp25.000 | Perkiraan shared hosting PHP lokal yang selalu aktif. |
| Django + PostgreSQL | Rp0 | Rp214.000 | Render web service 512 MB (USD 7) + Render PostgreSQL 256 MB (USD 6). Paket gratis Render tidur setelah 15 menit dan database gratisnya kedaluwarsa 30 hari. |
| Flask + SQLite | Rp0 | Rp165.000 | PythonAnywhere Developer (USD 10). Paket gratis dibatasi 100 detik CPU per hari. |
| FastAPI + React + PostgreSQL | Rp0 | Rp214.000 | Render web service (USD 7) + Render PostgreSQL (USD 6); frontend di Vercel Hobby gratis. |
| MERN (MongoDB, Express, React, Node.js) | Rp0 | Rp116.000 | Render web service (USD 7); MongoDB Atlas M0 gratis selamanya (512 MB). |
| Next.js + Supabase | Rp0 | Rp412.000 | Supabase Pro (USD 25). Proyek Supabase gratis di-pause setelah 1 minggu tidak aktif. |
| Next.js + Prisma + PostgreSQL | Rp0 | Rp0 | Vercel Hobby dan Neon Free tidak tidur; Neon menghentikan sementara compute bila kuota 100 CU-jam per bulan habis. |
| SvelteKit + PocketBase | Rp60.000 | Rp60.000 | Perkiraan VPS kecil lokal. |
| Vue + Firebase | Rp0 | Rp0 | Firebase Spark gratis tanpa batas waktu; bayar sesuai pemakaian (Blaze) bila melewati kuota. |
| Spring Boot + PostgreSQL | Rp0 | Rp214.000 | Render web service (USD 7) + Render PostgreSQL (USD 6). |
| Go (Gin) + PostgreSQL | Rp0 | Rp214.000 | Render web service (USD 7) + Render PostgreSQL (USD 6). |
| ASP.NET Core + SQL Server | Rp0 | Rp297.000 | Perkiraan Azure App Service B1 + Azure SQL Basic. Paket gratis F1 tidak didukung untuk produksi. |
| Flutter + Firebase | Rp0 | Rp0 | Firebase Spark gratis. Biaya pendaftaran toko aplikasi tidak dihitung. |
| Flutter + Supabase | Rp0 | Rp412.000 | Supabase Pro (USD 25) agar proyek tidak di-pause. |
| React Native (Expo) + Firebase | Rp0 | Rp0 | Firebase Spark dan paket gratis Expo. Biaya pendaftaran toko aplikasi tidak dihitung. |
| Kotlin (Jetpack Compose) + Room | Rp0 | Rp0 | Data disimpan di perangkat, tidak perlu hosting. |
| SwiftUI + CloudKit | Rp0 | Rp0 | Kuota gratis CloudKit. Biaya Apple Developer Program untuk rilis tidak dihitung. |
| Ionic + Capacitor + SQLite | Rp0 | Rp0 | Data disimpan di perangkat, tidak perlu hosting. |
| Streamlit + SQLite | Rp0 | Rp116.000 | Render web service (USD 7) agar aplikasi selalu aktif; Streamlit Community Cloud gratis tetapi aplikasi bisa tidur bila sepi. |
| Gradio + Hugging Face Spaces | Rp0 | Rp363.000 | Hugging Face Spaces CPU Upgrade (USD 22). CPU Basic gratis bisa tidur bila tidak dipakai. |
| Jupyter + pandas + scikit-learn | Rp0 | Rp0 | Dijalankan lokal atau di Google Colab. |
| Arduino + MQTT + Node-RED | Rp0 | Rp0 | Broker dan dashboard di jaringan lokal; biaya perangkat keras tidak dihitung. |
| ESP32 + Firebase Realtime Database | Rp0 | Rp0 | Kuota gratis Firebase Realtime Database; biaya perangkat keras tidak dihitung. |
| Raspberry Pi + Python + MQTT | Rp0 | Rp0 | Berjalan di Raspberry Pi sendiri; biaya perangkat keras tidak dihitung. |
| MicroPython + ESP32 + MQTT | Rp0 | Rp0 | Broker lokal; biaya perangkat keras tidak dihitung. |
| Unity (C#) | Rp0 | Rp0 | Unity Personal gratis; distribusi lewat itch.io. |
| Godot (GDScript) | Rp0 | Rp0 | Open source; distribusi lewat itch.io. |
| Phaser (JavaScript) | Rp0 | Rp0 | Hosting statis gratis (GitHub Pages atau itch.io). |
| Electron + React | Rp0 | Rp0 | Aplikasi desktop, tidak perlu hosting. |
| Tauri + Svelte | Rp0 | Rp0 | Aplikasi desktop, tidak perlu hosting. |
| Python + PySide6 (Qt) | Rp0 | Rp0 | Aplikasi desktop, tidak perlu hosting. |

## 8. Keterbatasan

- Responden survei didominasi developer profesional, sehingga indikator pemula hanya perkiraan kasar tingkat kesulitan.
- Stack berlabel proksi memakai data bahasa, bukan data framework itu sendiri.
- Harga hosting dapat berubah dan kurs USD ke Rupiah adalah asumsi. Beberapa nilai (shared hosting, VPS, Azure) adalah perkiraan.
- Skor kuantil bersifat relatif di dalam kategori: skor 2 berarti lebih rendah dari kebanyakan teknologi lain di kategori yang sama, bukan berarti buruk.

## 9. Menjalankan ulang

```bash
pip install -r requirements-dev.txt
# unduh survey_results_public.csv ke data/raw/
python tools/derive_scores.py
```

# Desain TechSage

## 1. Subjek, audiens, tugas utama

| | |
|---|---|
| **Subjek** | Keputusan arsitektur: memilih lapisan teknologi (frontend, backend, database, hosting) untuk sebuah proyek. |
| **Audiens** | Mahasiswa IT di Indonesia yang sedang memulai proyek kuliah, tugas akhir, lomba, atau produk kecil. Paham istilah dasar, belum tentu paham trade-off antar stack. |
| **Tugas utama** | Dalam sekitar dua menit, pengguna mendapat stack yang realistis untuk kondisinya, tahu alasannya, dan bisa meminta alternatif. |

**Dunia visual subjek.** Keputusan stack biasanya dibahas di depan papan tulis: seseorang menggambar kotak bertumpuk dengan spidol biru, hijau, merah, dan hitam, lalu menulis catatan di sampingnya. Seluruh identitas TechSage diambil dari momen itu: **papan tulis konsultasi**.

## 2. Token

### 2.1 Warna

Warna spidol bukan dekorasi: setiap warna **mewakili satu lapisan stack** dan dipakai konsisten di diagram, katalog, dan filter.

| Nama | Hex | Peran | Kontras di Papan |
|---|---|---|---|
| Papan | `#F4F6F5` | Latar halaman, putih papan tulis yang sedikit dingin | - |
| Tinta | `#1F2A44` | Teks utama, tombol utama, lapisan **Hosting** | 13,1 : 1 |
| Spidol biru | `#2F5FD0` | Lapisan **Frontend**, tautan, fokus keyboard | 5,3 : 1 |
| Spidol hijau | `#1F7A50` | Lapisan **Backend**, tanda aturan terpenuhi | 4,9 : 1 |
| Spidol merah | `#B8382F` | Lapisan **Database**, pesan error validasi | 5,3 : 1 |
| Garis | `#D3D9DF` | Garis pemisah dan bingkai non-interaktif | - |

Turunan (bukan warna inti):
- Tinta pudar `#5B6678` untuk teks sekunder dan bingkai input (kontras 5,4 : 1).
- Permukaan `#FFFFFF` untuk panel yang perlu menonjol dari papan.
- Tint lapisan: warna spidol dengan opasitas 10% untuk isi slab diagram.

Tidak ada gradien dan tidak ada bayangan. Kedalaman dibuat dari garis dan warna permukaan.

### 2.2 Tipografi

| Peran | Font | Alasan |
|---|---|---|
| Semua teks | **Plus Jakarta Sans** (SIL OFL, self-host) | Dirancang oleh studio Indonesia (Tokotype) untuk identitas kota Jakarta. Cocok untuk audiens Indonesia, bentuknya geometris dan terbuka sehingga tetap jelas di ukuran kecil. |

Satu keluarga saja. Hierarki dibangun dari ukuran, tebal, dan spasi, bukan dari font kedua. Tidak memakai monospace untuk label data; angka skor memakai `font-variant-numeric: tabular-nums`.

Skala ukuran (mengikuti skala klasik The Elements of Typographic Style):

| Token | Ukuran | Tebal | Line height | Dipakai untuk |
|---|---|---|---|---|
| `--fs-1` | 48 px | 750 | 1,08 | Judul halaman hasil dan basis pengetahuan (judul beranda dibesarkan ke 56 px) |
| `--fs-2` | 36 px | 700 | 1,15 | Pertanyaan wizard, nama stack peringkat 1 |
| `--fs-3` | 24 px | 650 | 1,25 | Judul bagian |
| `--fs-4` | 18 px | 600 | 1,4 | Nama stack di daftar, label opsi |
| `--fs-5` | 16 px | 450 | 1,6 | Teks isi |
| `--fs-6` | 14 px | 500 | 1,45 | Teks pendukung, isi tabel |

Judul memakai `letter-spacing: -0.02em`. Lebar baris isi maksimal `66ch`. Huruf kapital penuh tidak dipakai untuk label.

Di HP, `--fs-1` turun ke 34 px dan `--fs-2` ke 28 px.

### 2.3 Bentuk dan ruang

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `--r-slab` | 3 px | Slab lapisan di diagram (seperti kotak yang digambar) |
| `--r-control` | 8 px | Tombol, input, opsi pilihan |
| `--r-panel` | 14 px | Panel besar (hasil peringkat 1, catatan konsultasi) |
| `--space` | 4, 8, 12, 16, 24, 32, 48, 72 px | Skala spasi |
| `--measure` | 66ch | Lebar teks |
| `--page` | 1120 px | Lebar konten maksimal |

Radius berbeda menurut hierarki, bukan satu radius untuk semuanya.

### 2.4 Gerak

- **Satu momen terorkestrasi:** saat hasil muncul, diagram stack peringkat 1 "digambar" dari bawah ke atas (Hosting, Database, Backend, Frontend). Garis slab ditarik dengan `stroke-dashoffset`, 120 ms per lapisan, total di bawah 700 ms.
- **Gerak sebagai jawaban aksi:** baris hasil yang dibuka melebar memperlihatkan diagramnya; setelah critique diterapkan, stack yang baru masuk ditandai sebentar.
- Tidak ada fade-in per section dan tidak ada efek hover pada setiap kartu.
- `prefers-reduced-motion: reduce` mematikan semua animasi; diagram langsung tampil utuh.

## 3. Konsep layout

**Satu kalimat:** halaman terasa seperti sesi konsultasi di papan tulis, dengan pertanyaan di kiri, catatan yang terus bertambah di kanan, dan hasil berupa diagram stack yang digambar dengan spidol.

Perataan: **rata kiri** di semua halaman. Tidak ada teks rata tengah kecuali angka di dalam slab diagram.

### Elemen yang diingat: diagram stack

Empat slab bertumpuk, masing-masing dengan garis tepi berwarna spidol yang sedikit bergelombang (filter SVG `feTurbulence` + `feDisplacementMap` berskala kecil) sehingga terlihat digambar tangan, sementara teks di dalamnya tetap tajam dan rapi. Hanya diagram ini yang "bergaya tangan"; elemen lain tenang dan rapi.

```
  +--------------------------------------------+
 ||  Frontend   React Native (Expo)            |   biru
  +--------------------------------------------+
 ||  Backend    Firebase                       |   hijau
  +--------------------------------------------+
 ||  Database   Cloud Firestore                |   merah
  +--------------------------------------------+
 ||  Hosting    Firebase + Expo                |   tinta
  +--------------------------------------------+
```

## 4. Wireframe

### 4.1 Beranda

Hero langsung menunjukkan hal paling khas dari dunia subjek: sebuah diagram stack nyata beserta catatan alasannya, bukan angka besar atau ilustrasi abstrak. Contoh di hero dihitung langsung oleh mesin rekomendasi untuk satu kasus (proyek web, bisa PHP, deadline 2 minggu), jadi isinya selalu sama dengan hasil sebenarnya.

```
+----------------------------------------------------------------------+
| [logo] TechSage                       Cari stack   Basis pengetahuan |
+----------------------------------------------------------------------+
|                                                                      |
|  Stack apa yang cocok             +--------------------------------+ |
|  untuk proyekmu?                  | Contoh: proyek web, bisa PHP,  | |
|                                   | deadline 2 minggu               | |
|  Jawab beberapa pertanyaan        |  [diagram 4 slab hasil mesin,  | |
|  singkat. TechSage memilih        |   mis. CodeIgniter + MySQL]    | |
|  kombinasi teknologi yang         |  catatan:                      | |
|  realistis, lengkap dengan        |  - kamu sudah bisa PHP          | |
|  alasannya.                       |  - cepat untuk dikerjakan       | |
|                                   |    sendiri                      | |
|  [ Cari stack saya ]              +--------------------------------+ |
|  Lihat aturan yang dipakai                                           |
|                                                                      |
+----------------------------------------------------------------------+
|  Cara kerjanya (3 langkah berurutan, jadi penomoran dipakai)         |
|  1 Ceritakan proyekmu   2 Sistem menyaring dengan 20 aturan          |
|  3 Pilih, atau minta alternatif                                      |
+----------------------------------------------------------------------+
|  Data: 32 stack, Stack Overflow Developer Survey 2026 (30.903        |
|  responden), harga hosting resmi.          Footer: kredit aset       |
+----------------------------------------------------------------------+
```

### 4.2 Wizard

Satu pertanyaan per layar. Di desktop, kolom kanan adalah **catatan konsultasi**: ringkasan jawaban dan aturan yang aktif karena jawaban itu, diperbarui setiap kali pengguna memilih. Ini memperlihatkan cara kerja sistem berbasis pengetahuan secara langsung.

```
+----------------------------------------------------------------------+
| [logo] TechSage                                                      |
+----------------------------------------------------------------------+
|  Pertanyaan 5 dari 12   [=========-----------]                       |
|                                                                      |
|  Kapan proyeknya harus jadi?            | Catatan konsultasi         |
|  Deadline pendek membuat sistem         |                            |
|  memilih stack yang cepat dipelajari.   | Proyek: aplikasi web       |
|                                         | Bahasa: PHP                |
|  ( ) 2 minggu atau kurang               | Tim: sendiri               |
|  ( ) 3 sampai 6 minggu                  |                            |
|  ( ) 7 sampai 12 minggu                 | Aturan aktif               |
|  ( ) Lebih dari 12 minggu               | R16 Cepat untuk tim kecil  |
|                                         | R17 Bahasa yang dikuasai   |
|  [ Kembali ]          [ Lanjut ]        |                            |
+----------------------------------------------------------------------+
```

- Opsi berupa baris lebar yang bisa diklik (input radio asli, bisa dipakai dengan keyboard).
- Pertanyaan terakhir: 7 slider prioritas, tombol akhirnya "Cari stack saya".
- Di HP, catatan konsultasi menjadi panel yang bisa dibuka di bawah pertanyaan.

### 4.3 Hasil

Peringkat 1 mendapat ruang penuh; peringkat 2 sampai 5 berupa baris ringkas yang bisa dibuka. Hierarki dibuat jelas, bukan lima kartu identik.

```
+----------------------------------------------------------------------+
|  Untuk aplikasi web, sendiri, deadline 2 minggu, gratis  Ubah jawaban|
|  4 stack memenuhi semua aturan wajib.                                |
|                                                                      |
|  .- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -.     |
|  ' Catatan: produk nyata di hosting gratis berisiko kena kuota. '    |
|  '- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -'     |
|                                                                      |
|  +----------------------------------------------------------------+  |
|  | Pilihan utama                                                  |  |
|  | CodeIgniter 4 + MySQL                     Skor 97 dari 100     |  |
|  | Framework PHP ringan ...                                       |  |
|  |  [diagram 4 slab, digambar saat muncul]  | Kenapa stack ini     |  |
|  |                                          | + Bahasa yang kamu   |  |
|  |                                          |   kuasai (R17)       |  |
|  |                                          | + Deadline pendek    |  |
|  |                                          |   (R02) ...          |  |
|  | Rincian skor                                                   |  |
|  |  Mudah dipelajari   ======----  0,80 x bobot 0,14             |  |
|  |  ... 7 baris                                                   |  |
|  | Biaya: mulai Rp0, produk nyata Rp25.000/bulan                  |  |
|  | Cari yang: [lebih mudah] [lebih cepat] [lebih murah] ...       |  |
|  +----------------------------------------------------------------+  |
|                                                                      |
|  2  Laravel + MySQL          [b][h][m][t] strip lapisan   97   [v]  |
|  3  Next.js + Supabase       [b][h][m][t]                 96   [v]  |
|  4  Flask + SQLite           [b][h][m][t]                 82   [v]  |
|                                                                      |
|  Permintaanmu: lebih mudah dipelajari dari Laravel  [Hapus]          |
+----------------------------------------------------------------------+
```

Penomoran 1 sampai 5 dipakai karena hasil memang berurutan (peringkat).

### 4.4 Tidak ada hasil (relaxation)

```
+----------------------------------------------------------------------+
|  Belum ada stack yang memenuhi semua kebutuhanmu.                    |
|  Longgarkan salah satu kebutuhan di bawah untuk melihat pilihan.     |
|                                                                      |
|  [ Izinkan database dokumen ]                                        |
|    Memunculkan 1 stack: Flutter + Firebase                           |
|  [ Abaikan batas deadline pendek + Mulai dari skala kecil dulu ]     |
|    Memunculkan 1 stack: Ionic + Capacitor + SQLite                   |
|                                                                      |
|  Atau ubah jawaban                                                   |
+----------------------------------------------------------------------+
```

### 4.5 Basis pengetahuan

```
+----------------------------------------------------------------------+
|  Basis pengetahuan                                                   |
|  Semua aturan dan data yang dipakai TechSage.                        |
|                                                                      |
|  [Aturan] [Katalog stack] [Sumber data]      (tab)                  |
|                                                                      |
|  Aturan wajib dan pilihan                                            |
|  ID   Nama                 Jika              Maka           Jenis   |
|  R01  Jenis proyek ...     selalu            ...            wajib   |
|  R02  Deadline pendek      deadline <= 2 mg  mudah / bahasa wajib   |
|  ...                                                                 |
|                                                                      |
|  Katalog: filter [Semua] [Web] [Mobile] [ML] [IoT] [Game] [Desktop]  |
|  Stack          Lapisan (strip warna)   Mudah  Komunitas  Biaya      |
+----------------------------------------------------------------------+
```

## 5. Copy

- Antarmuka berbahasa Inggris (diputuskan setelah wireframe dibuat; teks Indonesia di wireframe bagian 4 hanya draf). Kalimat aktif, sentence case, tanpa emoji dan tanpa em dash.
- Satu nama untuk satu aksi di seluruh alur: tombol **"Find my stack"** menghasilkan judul **"Stacks for your project"**.
- Tombol critique menyebut hasilnya: "Cheaper", "Easier to learn", bukan "Critique".
- Error menjelaskan yang terjadi dan cara memperbaikinya: "Choose an answer to continue."
- Kosong adalah ajakan bertindak, lihat 4.4.
- Istilah teknis (MAUT, constraint) hanya muncul di halaman Knowledge base; halaman lain memakai bahasa pengguna ("score", "rules").
- Biaya tetap dalam Rupiah karena audiensnya mahasiswa Indonesia, ditulis dengan format Inggris (Rp25,000).

## 6. Kualitas dasar

- Responsif: 1440, 1024, 768, 390 px. Di bawah 768 px semua kolom menjadi satu.
- Fokus keyboard terlihat: garis 2 px Spidol biru dengan offset 2 px.
- Target sentuh minimal 44 px di HP.
- Diagram punya alternatif teks (daftar lapisan) untuk pembaca layar.
- Kontras teks minimal 4,5 : 1 (lihat tabel warna).

## 7. Review terhadap pola desain generik

Rencana pertama dicek terhadap daftar pola yang biasa muncul di desain buatan AI. Yang direvisi:

| Rencana awal | Masalah | Revisi |
|---|---|---|
| Latar biru blueprint dengan garis putih | Gaya "engineering" default yang dipakai untuk produk teknis apa saja | Diganti papan tulis putih dengan warna spidol, karena keputusan stack memang dibahas di papan tulis |
| Space Grotesk untuk judul + JetBrains Mono untuk label data | Pasangan font "developer" yang generik; monospace untuk label kecil adalah ciri template | Satu keluarga, Plus Jakarta Sans, buatan studio Indonesia; angka memakai tabular nums |
| Lima kartu hasil yang identik dengan bayangan lembut | Kit kartu SaaS | Peringkat 1 berupa panel penuh, sisanya baris ringkas yang bisa dibuka |
| Label kapital kecil di atas setiap judul | Template chrome | Dihapus; judul berdiri sendiri |
| Penomoran 01 / 02 / 03 di semua bagian | Penomoran dekoratif | Hanya dipakai untuk urutan nyata: langkah cara kerja, nomor pertanyaan, peringkat |
| Font tulisan tangan untuk catatan | Terlalu ramai, mengurangi keterbacaan | Dibuang; efek "digambar tangan" hanya di garis slab diagram |
| Warna merah untuk peringatan | Bentrok dengan merah lapisan Database | Peringatan memakai bingkai putus-putus Tinta, seperti catatan yang dilingkari di papan |

Hal yang sengaja dipertahankan: warna merah tetap dipakai untuk lapisan Database karena warna spidol papan tulis memang biru, hijau, merah, dan hitam; maknanya dijaga konsisten di seluruh aplikasi.

Daftar aset ada di [assets.md](assets.md).

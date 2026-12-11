# Aset

Semua aset dibuat sendiri atau diambil dari sumber berlisensi bebas. Tidak ada emoji; semua ikon berupa SVG.

## 1. Logo teknologi

Dipakai di diagram stack, daftar hasil, dan katalog. Disimpan di `static/icons/tech/`.

| Sumber | Lisensi | Logo |
|---|---|---|
| [Devicon](https://github.com/devicons/devicon) | MIT | android, apple, arduino, codeigniter, csharp, django, dotnetcore, electron, express, fastapi, firebase, flask, flutter, go, godot, huggingface, ionic, javascript, jupyter, kotlin, laravel, microsoftsqlserver, mongodb, mysql, nextjs, nodejs, nodered, postgresql, prisma, python, qt, raspberrypi, react, scikitlearn, spring, sqlite, streamlit, supabase, svelte, swift, tauri, unity, vuejs |
| [Simple Icons](https://github.com/simple-icons/simple-icons) | CC0 1.0 | gradio, micropython, mqtt, pocketbase |
| Dibuat sendiri | Bagian dari proyek (MIT) | phaser (tidak ada di kedua sumber; dibuat sebagai monogram huruf "P" dalam slab) |

Logo adalah merek dagang pemiliknya masing-masing dan dipakai hanya untuk menandai teknologi yang dimaksud.

Format yang dipakai: varian `original` (berwarna) dari Devicon. Simple Icons hanya menyediakan versi satu warna, jadi diwarnai dengan warna merek resmi yang tercantum di data Simple Icons.

## 2. Ikon antarmuka

Disimpan di `static/icons/ui/`.

| Sumber | Lisensi | Ikon |
|---|---|---|
| [Lucide](https://lucide.dev) | ISC | arrow-left (kembali), check (aturan terpenuhi), x (hapus permintaan), circle-alert (catatan peringatan), chevron-down (buka baris hasil), sliders-horizontal (prioritas), book-open (basis pengetahuan), rotate-ccw (ubah jawaban), layers (lapisan) |

## 3. Font

| Font | Sumber | Lisensi | Berkas |
|---|---|---|---|
| Plus Jakarta Sans (variable, 200 sampai 800) | [Google Fonts / Tokotype](https://github.com/tokotype/PlusJakartaSans) | SIL Open Font License 1.1 | `static/fonts/` (self-host, supaya demo tetap jalan tanpa internet) |

## 4. Dibuat sendiri

| Aset | Keterangan |
|---|---|
| Logo TechSage | Tiga slab bertumpuk dengan warna spidol biru, hijau, merah, ditambah wordmark "TechSage". SVG. |
| Favicon | Versi kecil logo (tiga slab). SVG. |
| Filter "digambar tangan" | Filter SVG `feTurbulence` + `feDisplacementMap` untuk garis slab diagram. |
| Diagram stack | Dibangun dari HTML dan SVG di halaman, bukan gambar. |

Tidak ada ilustrasi atau foto stok. Hero beranda memakai diagram stack hasil mesin rekomendasi untuk satu contoh kasus, sehingga contoh yang tampil selalu sama dengan hasil sebenarnya.

## 5. Kredit

Kredit singkat ditampilkan di footer setiap halaman: "Logo teknologi dari Devicon (MIT) dan Simple Icons (CC0). Ikon dari Lucide (ISC). Font Plus Jakarta Sans (OFL)."

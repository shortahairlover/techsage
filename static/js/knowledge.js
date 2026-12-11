/* Knowledge base: rules in readable form, the stack catalog, and data sources. */
(function () {
  "use strict";
  const { el, logos, rupiah, api, LAYERS } = window.TS;

  const ATTR = {
    jenis_didukung: "jenis proyek yang didukung",
    learning_curve: "kurva belajar",
    bahasa: "bahasa stack",
    free_tier: "punya paket gratis",
    biaya_min_bulan: "biaya minimum per bulan",
    biaya_produk_bulan: "biaya produk nyata per bulan",
    cross_platform: "cross-platform",
    platform: "platform",
    tipe_db: "tipe database",
    offline_support: "bisa offline",
    skalabilitas: "skalabilitas",
    dev_speed: "kecepatan develop",
    realtime_bawaan: "realtime bawaan",
    auth_bawaan: "login bawaan",
    performa: "performa",
  };
  const OP = {
    "==": "=", "!=": "bukan", "<=": "<=", ">=": ">=", "<": "<", ">": ">",
    in: "salah satu dari", contains: "memuat", subset: "seluruhnya termasuk",
    intersects: "ada yang sama dengan", not_intersects: "tidak ada yang sama dengan", nonempty: "diisi",
  };
  const JENIS = [
    ["semua", "Semua"], ["web_app", "Web"], ["api_backend", "API"], ["mobile_app", "Mobile"],
    ["ml_data", "ML dan data"], ["iot", "IoT"], ["game", "Game"], ["desktop", "Desktop"],
  ];

  let questions = [];

  const VAR = {
    jenis_proyek: "jenis proyek", platform_mobile: "platform", bahasa_dikuasai: "bahasa yang dikuasai",
    ukuran_tim: "ukuran tim", deadline: "deadline", skala: "tujuan", butuh_realtime: "butuh realtime",
    butuh_auth: "butuh login", tipe_data: "tipe data", butuh_offline: "butuh offline", budget_hosting: "budget hosting",
  };
  const lcFirst = (t) => t.charAt(0).toLowerCase() + t.slice(1);

  function questionLabel(id) {
    return VAR[id] || id;
  }

  function valueText(varName, value) {
    if (value && typeof value === "object" && !Array.isArray(value) && value.var) {
      return questionLabel(value.var);
    }
    if (Array.isArray(value)) return value.map((v) => valueText(varName, v)).join(", ");
    if (typeof value === "boolean") return value ? "ya" : "tidak";
    if (typeof value === "number" && /biaya/.test(varName)) return rupiah(value);
    const q = questions.find((x) => x.id === varName);
    const opt = q && (q.opsi || []).find((o) => o.nilai === value);
    if (!opt) return String(value);
    return ["bahasa_dikuasai", "platform_mobile"].includes(varName) ? opt.label : lcFirst(opt.label);
  }

  function conditionText(c) {
    if (c.op === "nonempty") return `${questionLabel(c.var)} diisi`;
    return `${questionLabel(c.var)} ${OP[c.op] || c.op} ${valueText(c.var, c.nilai)}`;
  }

  function exprText(e) {
    if (e.all) return e.all.map(exprText).join(" dan ");
    if (e.any) return e.any.map(exprText).join(" atau ");
    return `${ATTR[e.atribut] || e.atribut} ${OP[e.op] || e.op} ${valueText(e.atribut, e.nilai)}`;
  }

  function logic(rule, withThen) {
    const parts = [el("b", { text: "jika " }),
      rule.jika.length ? rule.jika.map(conditionText).join(" dan ") : "selalu berlaku"];
    if (withThen) parts.push(el("b", { text: " maka " }), exprText(rule.maka));
    return el("td", { class: "logika" }, parts);
  }

  /* Rules tab ------------------------------------------------------------- */

  function rulesPanel(k) {
    const hard = k.rules.filter.filter((r) => r.kekuatan === "hard").length;
    const soft = k.rules.filter.length - hard;
    return [
      el("section", { class: "kb-section" },
        el("h2", { text: "Cara TechSage memilih" }),
        el("ol", { class: "cara" },
          el("li", {}, el("div", {}, el("strong", { text: "Saring dengan aturan wajib. " }),
            `Ada ${hard} aturan wajib (hard constraint). Stack yang melanggar salah satunya tidak ditampilkan.`)),
          el("li", {}, el("div", {}, el("strong", { text: "Urutkan dengan MAUT. " }),
            "Setiap stack dinilai pada 7 dimensi bernilai 0 sampai 1, dikali bobot dari slider prioritasmu, lalu ditambah bonus untuk tiap aturan pilihan yang terpenuhi.",
            el("br"), el("span", { class: "formula", text: "skor = jumlah (bobot x nilai) + bonus aturan pilihan" }))),
          el("li", {}, el("div", {}, el("strong", { text: "Longgarkan kalau kosong. " }),
            "Kalau tidak ada stack yang lolos, sistem mencari kombinasi terkecil aturan wajib yang bisa dilonggarkan (paling banyak 2) supaya muncul pilihan.")),
          el("li", {}, el("div", {}, el("strong", { text: "Minta alternatif. " }),
            "Tombol seperti \"Lebih murah\" menambah aturan wajib sementara berdasarkan stack acuan (critiquing).")))),
      el("section", { class: "kb-section" },
        el("h2", { text: `Aturan penyaring (${k.rules.filter.length})` }),
        el("p", { text: `${hard} aturan wajib dan ${soft} aturan pilihan. Aturan pilihan tidak membuang stack, hanya memberi bonus skor.` }),
        el("div", { class: "table-wrap" }, el("table", {},
          el("thead", {}, el("tr", {},
            el("th", { scope: "col", text: "Kode" }), el("th", { scope: "col", text: "Aturan" }),
            el("th", { scope: "col", text: "Logika" }), el("th", { scope: "col", text: "Jenis" }))),
          el("tbody", {}, k.rules.filter.map((r) => el("tr", {},
            el("td", { class: "kode", text: r.id }),
            el("td", {}, el("strong", { text: r.nama }), el("br"), el("span", { class: "muted", text: r.penjelasan })),
            logic(r, true),
            el("td", {}, el("span", { class: "tag" + (r.kekuatan === "soft" ? " soft" : ""),
              text: r.kekuatan === "hard" ? "Wajib" : `Pilihan, bonus ${Math.round((r.bonus || 0.05) * 100)}` }),
            r.kekuatan === "hard" ? el("br") : null,
            r.kekuatan === "hard" ? el("span", { class: "small muted", text: r.bisa_dilonggarkan ? "bisa dilonggarkan" : "tidak bisa dilonggarkan" }) : null))))))),
      el("section", { class: "kb-section" },
        el("h2", { text: `Aturan kecocokan (${k.rules.kompatibilitas.length})` }),
        el("p", { text: "Aturan ini tidak membuang stack. Kalau kondisinya terpenuhi, hasil menampilkan catatan peringatan." }),
        el("div", { class: "table-wrap" }, el("table", {},
          el("thead", {}, el("tr", {},
            el("th", { scope: "col", text: "Kode" }), el("th", { scope: "col", text: "Aturan" }), el("th", { scope: "col", text: "Kondisi" }))),
          el("tbody", {}, k.rules.kompatibilitas.map((r) => el("tr", {},
            el("td", { class: "kode", text: r.id }),
            el("td", {}, el("strong", { text: r.nama }), el("br"), el("span", { class: "muted", text: r.pesan })),
            logic(r, false))))))),
    ];
  }

  /* Catalog tab ----------------------------------------------------------- */

  function catalogPanel(k) {
    const body = el("tbody");
    const count = el("p", { class: "small muted", "aria-live": "polite" });
    const buttons = JENIS.map(([key, label]) => el("button", {
      type: "button", class: "btn btn-sec btn-small", "aria-pressed": key === "semua" ? "true" : "false", text: label,
      onclick: () => { buttons.forEach((b) => b.setAttribute("aria-pressed", "false")); buttons[JENIS.findIndex((j) => j[0] === key)].setAttribute("aria-pressed", "true"); fill(key); },
    }));

    function fill(key) {
      const rows = k.stack.filter((s) => key === "semua" || s.jenis_didukung.includes(key));
      count.textContent = `${rows.length} stack`;
      body.replaceChildren(...rows.map((s) => el("tr", {},
        el("td", { class: "stack-cell" }, logos(s.ikon), el("strong", { text: s.nama })),
        el("td", {}, el("ul", { class: "komp" }, LAYERS.map(([lk, ll]) =>
          el("li", { "data-layer": lk }, el("span", {}, el("span", { class: "sr-only", text: ll + ": " }), s.komponen[lk] || "Tidak ada"))))),
        ...["learning_curve", "dev_speed", "performa", "skalabilitas", "komunitas", "kepuasan"].map((a) => el("td", { class: "num", text: String(s[a]) })),
        el("td", { class: "num", text: rupiah(s.biaya_produk_bulan) }))));
    }
    fill("semua");

    return [el("section", { class: "kb-section" },
      el("h2", { text: `Katalog stack (${k.stack.length})` }),
      el("p", { text: "Nilai 1 sampai 5. Kurva belajar: makin kecil makin mudah. Komunitas, kepuasan, dan kurva belajar berasal dari survei; kecepatan, performa, dan skalabilitas dari penilaian tim. Biaya adalah perkiraan hosting produk nyata per bulan." }),
      el("div", { class: "filter-bar", role: "group", "aria-label": "Saring menurut jenis proyek" }, buttons),
      count,
      el("div", { class: "table-wrap" }, el("table", {},
        el("thead", {}, el("tr", {},
          ["Stack", "Lapisan", "Kurva belajar", "Kecepatan", "Performa", "Skalabilitas", "Komunitas", "Kepuasan", "Biaya per bulan"]
            .map((h, i) => el("th", { scope: "col", class: i > 1 ? "num" : null, text: h })))),
        body)))];
  }

  /* Sources tab ----------------------------------------------------------- */

  const DEF_LABEL = {
    usage_pct: "Tingkat pemakaian",
    admired_pct: "Tingkat kepuasan",
    learner_index: "Indeks pemula",
    proksi: "Stack proksi",
  };

  function sourcesPanel(k) {
    const s = k.survei || {};
    const def = s.definisi || {};
    return [el("section", { class: "kb-section sumber" },
      el("h2", { text: "Sumber data" }),
      el("p", { text: "Survei dipakai sebagai sumber pengetahuan untuk mengisi nilai atribut, bukan untuk melatih model." }),
      el("dl", {},
        el("dt", { text: "Survei" }),
        el("dd", {}, s.url ? el("a", { href: s.url, text: s.sumber || s.url }) : (s.sumber || "-")),
        el("dt", { text: "Lisensi data" }), el("dd", { text: s.lisensi || "-" }),
        el("dt", { text: "Jumlah responden" }), el("dd", { text: s.total_responden ? Number(s.total_responden).toLocaleString("id-ID") : "-" }),
        Object.entries(def).map(([key, text]) => [el("dt", { text: DEF_LABEL[key] || key }), el("dd", { text })]),
        el("dt", { text: "Biaya hosting" }),
        el("dd", { text: "Diambil dari halaman harga resmi tiap layanan dengan kurs Rp16.500 per USD. Harga yang tidak tercantum resmi ditandai sebagai perkiraan di catatan biaya tiap stack." }),
        el("dt", { text: "Kecepatan, performa, skalabilitas" }),
        el("dd", { text: "Penilaian tim berdasarkan dokumentasi resmi; alasan tiap nilai tersimpan di data stack." })))];
  }

  /* Tabs ------------------------------------------------------------------ */

  const tabs = [...document.querySelectorAll('[role="tab"]')];
  function select(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => select(t, false));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") select(tabs[(i + 1) % tabs.length], true);
      if (e.key === "ArrowLeft") select(tabs[(i - 1 + tabs.length) % tabs.length], true);
    });
  });

  Promise.all([api("/api/knowledge"), api("/api/questions")])
    .then(([k, q]) => {
      questions = q.pertanyaan;
      document.getElementById("panel-aturan").replaceChildren(...rulesPanel(k));
      document.getElementById("panel-katalog").replaceChildren(...catalogPanel(k));
      document.getElementById("panel-sumber").replaceChildren(...sourcesPanel(k));
    })
    .catch(() => {
      document.getElementById("panel-aturan").replaceChildren(el("p", { class: "error-text", text: "Basis pengetahuan belum bisa dimuat. Muat ulang halaman ini." }));
    });
})();

/* Results: ranked stacks, explanations, critiquing and relaxation. */
(function () {
  "use strict";
  const { el, icon, logos, diagram, rupiah, api, store, reasons } = window.TS;

  const root = document.getElementById("results");
  const answers = store.get("jawaban", null);
  let critiques = store.get("critiques", []) || [];
  let relaxed = store.get("dilonggarkan", []) || [];
  let knowledge = null;
  let questions = [];
  let previousIds = null;
  let requestError = "";

  const pct = (x) => Math.round(x * 100);
  const lcFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);
  const ucFirst = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function stackName(id) {
    const s = knowledge.stack.find((x) => x.id === id);
    return s ? s.nama : id;
  }

  function optionLabel(id) {
    const q = questions.find((x) => x.id === id);
    if (!q || !(id in answers)) return null;
    const opt = (q.opsi || []).find((o) => o.nilai === answers[id]);
    return opt ? opt.label : null;
  }

  function summary() {
    const parts = [];
    const add = (id, prefix) => {
      const label = optionLabel(id);
      if (label) parts.push((prefix || "") + (parts.length || prefix ? lcFirst(label) : label));
    };
    add("jenis_proyek");
    add("platform_mobile");
    add("ukuran_tim", "dikerjakan ");
    add("deadline", "deadline ");
    add("skala");
    add("budget_hosting", "hosting ");
    return ucFirst(parts.join(", ")) + ".";
  }

  function save() {
    store.set("critiques", critiques);
    store.set("dilonggarkan", relaxed);
  }

  function dropCritiqueRelaxations() {
    relaxed = relaxed.filter((id) => !id.startsWith("C"));
  }

  /* Detail of one result ---------------------------------------------------- */

  function scoreBreakdown(skor) {
    const total = pct(skor.total);
    const base = pct(skor.utility);
    const bonus = total - base;
    return el("div", { class: "detail-block" },
      el("h3", { text: "Rincian skor" }),
      el("div", { class: "rincian" }, skor.rincian.map((r) => el("div", { class: "rincian-row" },
        el("span", { text: r.label }),
        el("span", { class: "bar", "aria-hidden": "true" }, el("span", { style: `width:${pct(r.nilai)}%` })),
        el("span", { class: "num", text: `${pct(r.nilai)}%` }),
        el("span", { class: "num muted", text: `bobot ${pct(r.bobot)}%` })))),
      el("p", { class: "rincian-total", text: bonus > 0
        ? `Skor ${total}: nilai dasar ${base} ditambah bonus ${bonus} dari aturan pilihan yang terpenuhi.`
        : `Skor ${total} berasal dari nilai dasar. Tidak ada bonus aturan pilihan.` }));
  }

  function critiqueButtons(stack) {
    const hasLanguage = (answers.bahasa_dikuasai || []).length > 0;
    const buttons = Object.entries(knowledge.critiques)
      .filter(([key]) => key !== "bahasa_saya" || hasLanguage)
      .map(([key, label]) => el("button", {
        type: "button",
        class: "btn btn-sec btn-small",
        text: label,
        onclick: () => {
          critiques = critiques.concat([{ jenis: key, acuan: stack.id }]);
          dropCritiqueRelaxations();
          save();
          load(true);
        },
      }));
    return el("div", { class: "critique", role: "group", "aria-labelledby": `cr-${stack.id}` },
      el("h3", { id: `cr-${stack.id}`, text: `Cari alternatif dari ${stack.nama} yang` }),
      el("div", { class: "critique-buttons" }, buttons));
  }

  function detail(item, animate) {
    const s = item.stack;
    const p = item.penjelasan;
    const right = [
      el("div", { class: "detail-block" }, el("h3", { text: "Kenapa stack ini" }), reasons(p.alasan)),
    ];
    if (p.catatan.length) {
      right.push(el("div", { class: "detail-block" }, el("h3", { text: "Perlu diperhatikan" }),
        el("ul", { class: "alasan perhatian" }, p.catatan.map((c) => el("li", {}, icon("x"), el("span", { text: c }))))));
    }
    right.push(el("div", { class: "detail-block biaya" }, el("h3", { text: "Biaya hosting" }),
      el("p", {}, `${rupiah(s.biaya_min_bulan)} per bulan untuk demo, ${rupiah(s.biaya_produk_bulan)} per bulan untuk produk nyata.`),
      s.catatan_biaya ? el("p", { class: "small muted", text: s.catatan_biaya }) : null));

    return el("div", {},
      el("div", { class: "detail-grid" },
        el("div", {}, diagram(s.komponen, { animate }), el("div", { class: "detail-block", style: "margin-top:28px" }, scoreBreakdown(item.skor))),
        el("div", {}, right)),
      critiqueButtons(s));
  }

  function topPick(item, isNew) {
    const s = item.stack;
    return el("section", { class: "panel top-pick" + (isNew ? " baru" : ""), "aria-labelledby": "top-name" },
      el("div", { class: "head" },
        el("div", {},
          el("p", { class: "peringkat-label" }, logos(s.ikon), "Pilihan utama"),
          el("h2", { id: "top-name" }, s.nama),
          el("p", { class: "deskripsi", text: s.deskripsi })),
        el("p", { class: "skor-besar" }, el("span", { text: "Skor" }), el("strong", { text: String(pct(item.skor.total)) }))),
      detail(item, true));
  }

  function otherRow(item, isNew) {
    const s = item.stack;
    const panelId = `detail-${s.id}`;
    const panel = el("div", { class: "row-detail", id: panelId, hidden: true });
    const toggle = el("button", {
      type: "button", class: "row-toggle", "aria-expanded": "false", "aria-controls": panelId,
      onclick: () => {
        const open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        panel.hidden = !open;
        if (open) panel.replaceChildren(el("p", { class: "deskripsi muted", text: s.deskripsi }), detail(item, true));
      },
    },
    el("span", { class: "row-rank", text: String(item.peringkat) }),
    el("span", {}, el("span", { class: "row-name", text: s.nama }),
      el("span", { class: "row-sub", text: item.penjelasan.keunggulan[0] || s.deskripsi })),
    logos(s.ikon),
    el("span", { class: "row-score" }, el("span", { class: "sr-only", text: "skor " }), String(pct(item.skor.total))),
    icon("chevron-down"));
    return el("li", { class: isNew ? "baru" : null }, toggle, panel);
  }

  /* Requests the user has added on top of their answers ------------------------ */

  function requestChips() {
    const chips = [];
    critiques.forEach((c, i) => {
      chips.push(el("span", { class: "chip" },
        `${knowledge.critiques[c.jenis] || c.jenis}, dibanding ${stackName(c.acuan)}`,
        el("button", { type: "button", "aria-label": "Hapus permintaan ini", onclick: () => {
          critiques = critiques.filter((_, j) => j !== i);
          dropCritiqueRelaxations();
          save();
          load(true);
        } }, icon("x"))));
    });
    relaxed.forEach((id) => {
      const rule = knowledge.rules.filter.find((r) => r.id === id);
      const label = rule ? rule.label_longgar : `Longgarkan permintaan ${id.slice(1)}`;
      chips.push(el("span", { class: "chip" }, label,
        el("button", { type: "button", "aria-label": "Kembalikan kebutuhan ini", onclick: () => {
          relaxed = relaxed.filter((x) => x !== id);
          save();
          load(true);
        } }, icon("x"))));
    });
    if (!chips.length && !requestError) return null;
    return el("div", { class: "permintaan" },
      chips.length ? el("span", { class: "muted", text: "Permintaanmu:" }) : null,
      chips,
      requestError ? el("p", { class: "error-text", role: "alert", style: "flex-basis:100%", text: requestError }) : null);
  }

  function relaxation(data) {
    const options = data.relaxation || [];
    return el("section", { class: "relax", "aria-labelledby": "relax-title" },
      el("h2", { id: "relax-title", text: "Belum ada stack yang memenuhi semua kebutuhanmu" }),
      el("p", { text: options.length
        ? "Longgarkan salah satu kebutuhan di bawah untuk melihat pilihan."
        : "Tidak ada kebutuhan yang bisa dilonggarkan untuk jawaban ini. Ubah jawaban untuk melihat pilihan lain." }),
      options.length ? el("ul", { class: "relax-list" }, options.map((o) => el("li", {},
        el("button", { type: "button", class: "btn btn-sec", text: o.rule.map((r, i) => (i ? lcFirst(r.label) : r.label)).join(" dan "), onclick: () => {
          relaxed = relaxed.concat(o.rule.map((r) => r.id).filter((id) => !relaxed.includes(id)));
          save();
          load(true);
        } }),
        el("span", { class: "small muted", text: `Memunculkan ${o.jumlah_stack} stack${o.jumlah_stack > o.contoh.length ? ", antara lain" : ""}: ${o.contoh.join(", ")}` })))) : null,
      el("p", { style: "margin-top:28px" }, el("a", { href: "/wizard", text: "Ubah jawaban" })));
  }

  function render(data, moveFocus) {
    const ids = data.hasil.map((h) => h.stack.id);
    const isNew = (id) => previousIds !== null && !previousIds.includes(id);

    const status = data.hasil.length
      ? `${data.jumlah_kandidat} stack memenuhi semua aturan wajib.` + (data.jumlah_kandidat > data.hasil.length ? ` Ini ${data.hasil.length} yang paling cocok.` : "")
      : "Tidak ada stack yang memenuhi semua aturan wajib.";
    const statusLine = el("p", { class: "status-line", id: "status", tabindex: "-1", text: status });

    const parts = [
      el("div", { class: "results-head" },
        el("div", {},
          el("h1", { text: "Stack untuk proyekmu" }),
          el("p", { class: "ringkasan", text: summary() }),
          statusLine),
        el("a", { class: "btn btn-sec", href: "/wizard" }, icon("rotate-ccw"), "Ubah jawaban")),
    ];
    if (data.peringatan.length) {
      parts.push(el("div", { class: "notes-stack" }, data.peringatan.map((w) => el("div", { class: "catatan" },
        el("strong", { text: w.nama + ". " }), w.pesan))));
    }
    parts.push(requestChips());

    if (!data.hasil.length) {
      parts.push(relaxation(data));
    } else {
      const [first, ...rest] = data.hasil;
      parts.push(topPick(first, isNew(first.stack.id)));
      if (rest.length) {
        parts.push(el("section", { style: "margin-top:40px", "aria-labelledby": "others-title" },
          el("h2", { id: "others-title", style: "font-size:var(--fs-3)", text: "Pilihan lain" }),
          el("ol", { class: "others" }, rest.map((item) => otherRow(item, isNew(item.stack.id))))));
      }
    }
    root.replaceChildren(...parts.filter(Boolean));
    previousIds = ids;
    if (moveFocus) {
      statusLine.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function load(moveFocus) {
    requestError = "";
    return api("/api/recommend", { jawaban: answers, critiques, dilonggarkan: relaxed })
      .then((data) => render(data, moveFocus))
      .catch((error) => {
        const detail = (error.detail || []).map((d) => d.pesan).join(" ");
        if (critiques.length || relaxed.length) {
          /* Undo the last request so the page stays usable. */
          critiques = critiques.slice(0, -1);
          dropCritiqueRelaxations();
          save();
          requestError = `Permintaan terakhir tidak bisa dipakai. ${detail}`.trim();
          return api("/api/recommend", { jawaban: answers, critiques, dilonggarkan: relaxed })
            .then((data) => render(data, moveFocus));
        }
        root.replaceChildren(el("div", { class: "empty" },
          el("h1", { text: "Jawabanmu perlu dilengkapi" }),
          el("p", { text: detail || error.message }),
          el("a", { class: "btn", href: "/wizard", text: "Ubah jawaban" })));
      });
  }

  if (!answers) {
    root.replaceChildren(el("div", { class: "empty" },
      el("h1", { text: "Ceritakan proyekmu dulu" }),
      el("p", { text: "Jawab beberapa pertanyaan singkat, lalu TechSage menampilkan stack yang cocok di halaman ini." }),
      el("a", { class: "btn", href: "/wizard", text: "Cari stack saya" })));
    return;
  }

  Promise.all([api("/api/knowledge"), api("/api/questions")])
    .then(([k, q]) => {
      knowledge = k;
      questions = q.pertanyaan;
      return load(false);
    })
    .catch(() => {
      root.replaceChildren(el("div", { class: "empty" },
        el("h1", { text: "Hasil belum bisa dimuat" }),
        el("p", { text: "Server tidak merespons. Muat ulang halaman ini." })));
    });
})();

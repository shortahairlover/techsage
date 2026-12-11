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

  const TEAM = { "1": "working alone", "2-3": "team of 2 to 3", "4+": "team of 4 or more" };

  function summary() {
    const parts = [];
    const add = (text) => { if (text) parts.push(text); };
    add(optionLabel("jenis_proyek"));
    add(optionLabel("platform_mobile"));
    add(TEAM[answers.ukuran_tim]);
    if (optionLabel("deadline")) add("deadline " + lcFirst(optionLabel("deadline")));
    if (optionLabel("skala")) add(lcFirst(optionLabel("skala")));
    if (optionLabel("budget_hosting")) add("hosting budget " + lcFirst(optionLabel("budget_hosting")));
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
      el("h3", { text: "Score breakdown" }),
      el("p", { class: "rincian-intro small muted", text: "Value: how well this stack does on each point. Weight: how much that point counts, taken from your priority sliders (a 5 counts five times as much as a 1). All weights add up to 100%." }),
      el("div", { class: "rincian" },
        el("div", { class: "rincian-row rincian-head", "aria-hidden": "true" },
          el("span", {}), el("span", {}), el("span", { class: "num", text: "Value" }), el("span", { class: "num", text: "Weight" })),
        skor.rincian.map((r) => el("div", { class: "rincian-row" },
        el("span", { text: r.label }),
        el("span", { class: "bar", "aria-hidden": "true" }, el("span", { style: `width:${pct(r.nilai)}%` })),
        el("span", { class: "num", "aria-label": `value ${pct(r.nilai)}%`, text: `${pct(r.nilai)}%` }),
        el("span", { class: "num muted", "aria-label": `weight ${pct(r.bobot)}%`, text: `${pct(r.bobot)}%` })))),
      el("p", { class: "rincian-total", text: bonus > 0
        ? `Score ${total}: a base of ${base} (each value times its weight, added up) plus a ${bonus} bonus for optional rules this stack meets.`
        : `Score ${total}: each value times its weight, added up. No optional rule bonus.` }));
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
      el("h3", { id: `cr-${stack.id}`, text: `Find an alternative to ${stack.nama}` }),
      el("div", { class: "critique-buttons" }, buttons));
  }

  function detail(item, animate) {
    const s = item.stack;
    const p = item.penjelasan;
    const right = [
      el("div", { class: "detail-block" }, el("h3", { text: "Why this stack" }), reasons(p.alasan)),
    ];
    if (p.catatan.length) {
      right.push(el("div", { class: "detail-block" }, el("h3", { text: "Worth noting" }),
        el("ul", { class: "alasan perhatian" }, p.catatan.map((c) => el("li", {}, icon("x"), el("span", { text: c }))))));
    }
    right.push(el("div", { class: "detail-block biaya" }, el("h3", { text: "Hosting cost" }),
      el("p", {}, `${rupiah(s.biaya_min_bulan)} per month for a demo, ${rupiah(s.biaya_produk_bulan)} per month for a real product.`),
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
          el("p", { class: "peringkat-label" }, logos(s.ikon), "Top pick"),
          el("h2", { id: "top-name" }, s.nama),
          el("p", { class: "deskripsi", text: s.deskripsi })),
        el("p", { class: "skor-besar" }, el("span", { text: "Score" }), el("strong", { text: String(pct(item.skor.total)) }))),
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
    el("span", { class: "row-score" }, el("span", { class: "sr-only", text: "score " }), String(pct(item.skor.total))),
    icon("chevron-down"));
    return el("li", { class: isNew ? "baru" : null }, toggle, panel);
  }

  /* Requests the user has added on top of their answers ------------------------ */

  function requestChips() {
    const chips = [];
    critiques.forEach((c, i) => {
      chips.push(el("span", { class: "chip" },
        `${knowledge.critiques[c.jenis] || c.jenis}, compared with ${stackName(c.acuan)}`,
        el("button", { type: "button", "aria-label": "Remove this request", onclick: () => {
          critiques = critiques.filter((_, j) => j !== i);
          dropCritiqueRelaxations();
          save();
          load(true);
        } }, icon("x"))));
    });
    relaxed.forEach((id) => {
      const rule = knowledge.rules.filter.find((r) => r.id === id);
      const label = rule ? rule.label_longgar : `Relax request ${id.slice(1)}`;
      chips.push(el("span", { class: "chip" }, label,
        el("button", { type: "button", "aria-label": "Restore this requirement", onclick: () => {
          relaxed = relaxed.filter((x) => x !== id);
          save();
          load(true);
        } }, icon("x"))));
    });
    if (!chips.length && !requestError) return null;
    return el("div", { class: "permintaan" },
      chips.length ? el("span", { class: "muted", text: "Your requests:" }) : null,
      chips,
      requestError ? el("p", { class: "error-text", role: "alert", style: "flex-basis:100%", text: requestError }) : null);
  }

  function relaxation(data) {
    const options = data.relaxation || [];
    return el("section", { class: "relax", "aria-labelledby": "relax-title" },
      el("h2", { id: "relax-title", text: "No stack meets all your needs yet" }),
      el("p", { text: options.length
        ? "Relax one of the needs below to see options."
        : "None of these needs can be relaxed. Edit your answers to see other options." }),
      options.length ? el("ul", { class: "relax-list" }, options.map((o) => el("li", {},
        el("button", { type: "button", class: "btn btn-sec", text: o.rule.map((r, i) => (i ? lcFirst(r.label) : r.label)).join(" and "), onclick: () => {
          relaxed = relaxed.concat(o.rule.map((r) => r.id).filter((id) => !relaxed.includes(id)));
          save();
          load(true);
        } }),
        el("span", { class: "small muted", text: `Shows ${o.jumlah_stack} ${o.jumlah_stack === 1 ? "stack" : "stacks"}${o.jumlah_stack > o.contoh.length ? ", including" : ""}: ${o.contoh.join(", ")}` })))) : null,
      el("p", { style: "margin-top:28px" }, el("a", { href: "/wizard", text: "Edit answers" })));
  }

  function render(data, moveFocus) {
    const ids = data.hasil.map((h) => h.stack.id);
    const isNew = (id) => previousIds !== null && !previousIds.includes(id);

    const status = data.hasil.length
      ? `${data.jumlah_kandidat} ${data.jumlah_kandidat === 1 ? "stack meets" : "stacks meet"} every required rule.` + (data.jumlah_kandidat > data.hasil.length ? ` Here are the ${data.hasil.length} best fits.` : "")
      : "No stack meets every required rule.";
    const statusLine = el("p", { class: "status-line", id: "status", tabindex: "-1", text: status });

    const parts = [
      el("div", { class: "results-head" },
        el("div", {},
          el("h1", { text: "Stacks for your project" }),
          el("p", { class: "ringkasan", text: summary() }),
          statusLine),
        el("a", { class: "btn btn-sec", href: "/wizard" }, icon("rotate-ccw"), "Edit answers")),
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
          el("h2", { id: "others-title", style: "font-size:var(--fs-3)", text: "Other options" }),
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
          requestError = `Your last request could not be applied. ${detail}`.trim();
          return api("/api/recommend", { jawaban: answers, critiques, dilonggarkan: relaxed })
            .then((data) => render(data, moveFocus));
        }
        root.replaceChildren(el("div", { class: "empty" },
          el("h1", { text: "Some answers are missing" }),
          el("p", { text: detail || error.message }),
          el("a", { class: "btn", href: "/wizard", text: "Edit answers" })));
      });
  }

  if (!answers) {
    root.replaceChildren(el("div", { class: "empty" },
      el("h1", { text: "Tell us about your project first" }),
      el("p", { text: "Answer a few short questions and TechSage shows the stacks that fit on this page." }),
      el("a", { class: "btn", href: "/wizard", text: "Find my stack" })));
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
        el("h1", { text: "Results could not load" }),
        el("p", { text: "The server did not respond. Reload this page." })));
    });
})();

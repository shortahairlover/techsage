/* Wizard: one question per screen, with a live consultation note. */
(function () {
  "use strict";
  const { el, api, store } = window.TS;

  const SHORT = {
    jenis_proyek: "Proyek",
    platform_mobile: "Platform",
    bahasa_dikuasai: "Bahasa",
    ukuran_tim: "Tim",
    deadline: "Deadline",
    skala: "Tujuan",
    butuh_realtime: "Realtime",
    butuh_auth: "Login",
    tipe_data: "Data",
    butuh_offline: "Offline",
    budget_hosting: "Hosting",
    prioritas: "Prioritas",
  };
  const BOOL_OPTIONS = [
    { nilai: true, label: "Ya" },
    { nilai: false, label: "Tidak" },
  ];

  const form = document.getElementById("wizard-form");
  const box = document.getElementById("question");
  const progressText = document.getElementById("progress-text");
  const progressBar = document.getElementById("progress-bar");
  const btnBack = document.getElementById("btn-back");
  const btnNext = document.getElementById("btn-next");
  const errorBox = document.getElementById("error");
  const notes = document.getElementById("notes");
  const notesAnswers = document.getElementById("notes-answers");
  const notesRules = document.getElementById("notes-rules");
  const notesCount = document.getElementById("notes-count");

  let questions = [];
  let rules = { filter: [], kompatibilitas: [] };
  let answers = store.get("jawaban", {}) || {};
  let step = 0;
  let shownRules = new Set();

  /* Rule conditions, same semantics as engine/constraints.py. */
  function asList(v) { return Array.isArray(v) ? v : (v === undefined || v === null ? [] : [v]); }
  function evalCondition(c) {
    const v = answers[c.var];
    switch (c.op) {
      case "==": return v === c.nilai;
      case "!=": return v !== c.nilai;
      case "in": return asList(c.nilai).includes(v);
      case "intersects": return asList(v).some((x) => asList(c.nilai).includes(x));
      case "not_intersects": return !asList(v).some((x) => asList(c.nilai).includes(x));
      case "nonempty": return asList(v).length > 0;
      default: return false;
    }
  }
  function referencedVars(rule) {
    const vars = new Set((rule.jika || []).map((c) => c.var));
    (function walk(expr) {
      if (!expr) return;
      if (expr.all) expr.all.forEach(walk);
      if (expr.any) expr.any.forEach(walk);
      if (expr.nilai && typeof expr.nilai === "object" && expr.nilai.var) vars.add(expr.nilai.var);
    })(rule.maka);
    return vars;
  }
  function isActive(rule) {
    for (const v of referencedVars(rule)) if (!(v in answers)) return false;
    return (rule.jika || []).every(evalCondition);
  }

  function visibleQuestions() {
    return questions.filter((q) => !q.tampil_jika || evalCondition(q.tampil_jika));
  }

  function optionLabel(q, value) {
    if (q.tipe === "boolean") return value ? "Ya" : "Tidak";
    const opt = (q.opsi || []).find((o) => o.nilai === value);
    return opt ? opt.label : String(value);
  }

  function answerText(q) {
    const v = answers[q.id];
    if (q.tipe === "multi") return v.length ? v.map((x) => optionLabel(q, x)).join(", ") : "Belum ada";
    if (q.tipe === "sliders") {
      const top = q.dimensi.filter((d) => (v[d.nilai] || d.default) >= 4).map((d) => d.label);
      return top.length ? "Utamakan " + top.join(", ").toLowerCase() : "Seimbang";
    }
    return optionLabel(q, v);
  }

  /* Consultation note ------------------------------------------------------ */

  function renderNotes() {
    const answered = visibleQuestions().filter((q) => q.id in answers);
    if (!answered.length) {
      notesAnswers.replaceChildren(el("p", { class: "kosong", text: "Jawabanmu dan aturan yang aktif akan muncul di sini." }));
    } else {
      notesAnswers.replaceChildren(el("dl", {}, answered.map((q) => [
        el("dt", { text: SHORT[q.id] || q.id }),
        el("dd", { text: answerText(q) }),
      ])));
    }

    const active = rules.filter.filter(isActive);
    const warnings = rules.kompatibilitas.filter(isActive);
    const fresh = new Set();
    const items = active.map((r) => {
      const li = el("li", {},
        el("span", { class: "rid", text: r.id }),
        el("span", { text: r.nama }),
        el("span", { class: "rjenis", text: r.kekuatan === "hard" ? "wajib" : "pilihan" }));
      if (!shownRules.has(r.id)) { li.classList.add("baru"); }
      fresh.add(r.id);
      return li;
    });
    shownRules = fresh;
    notesCount.textContent = active.length ? `(${active.length} aturan aktif)` : "";

    const parts = [];
    if (active.length) parts.push(el("h3", { text: "Aturan aktif" }), el("ul", { class: "rule-list" }, items));
    if (warnings.length) {
      parts.push(el("h3", { text: "Perlu diperhatikan" }),
        el("ul", { class: "rule-list" }, warnings.map((w) => el("li", {},
          el("span", { class: "rid", text: w.id }),
          el("span", { text: w.nama }),
          el("span", {})))));
    }
    notesRules.replaceChildren(...parts);
  }

  /* Questions -------------------------------------------------------------- */

  function choiceList(q, multiple) {
    const name = q.id;
    const opts = q.tipe === "boolean" ? BOOL_OPTIONS : q.opsi;
    const current = answers[q.id];
    return el("fieldset", { class: "options" + (multiple ? " multi" : "") },
      el("legend", { class: "sr-only", text: q.teks }),
      opts.map((o, i) => {
        const checked = multiple ? asList(current).includes(o.nilai) : current === o.nilai;
        const input = el("input", {
          type: multiple ? "checkbox" : "radio",
          name, value: String(i), checked,
          onchange: () => {
            if (multiple) {
              const chosen = [...box.querySelectorAll(`input[name="${name}"]:checked`)].map((x) => opts[Number(x.value)].nilai);
              answers[q.id] = chosen;
            } else {
              answers[q.id] = o.nilai;
            }
            if (q.id === "jenis_proyek" && answers.jenis_proyek !== "mobile_app") delete answers.platform_mobile;
            hideError();
            updateNextLabel(q);
            renderNotes();
          },
        });
        return el("label", { class: "opsi" }, input,
          el("span", {}, el("span", { class: "opsi-label", text: o.label }),
            o.keterangan ? el("span", { class: "opsi-ket", text: o.keterangan }) : null));
      }));
  }

  function sliderList(q) {
    const current = Object.assign({}, ...q.dimensi.map((d) => ({ [d.nilai]: d.default })), answers[q.id] || {});
    answers[q.id] = current;
    return el("div", { class: "sliders" },
      el("p", { class: "slider-scale", "aria-hidden": "true", text: "1 tidak penting, 5 sangat penting" }),
      q.dimensi.map((d) => {
        const id = "s-" + d.nilai;
        const out = el("output", { for: id, text: String(current[d.nilai]) });
        const input = el("input", {
          type: "range", id, min: q.min, max: q.max, step: 1, value: current[d.nilai],
          "aria-valuetext": `${current[d.nilai]} dari 5`,
          oninput: (e) => {
            const v = Number(e.target.value);
            answers[q.id][d.nilai] = v;
            out.textContent = String(v);
            e.target.setAttribute("aria-valuetext", `${v} dari 5`);
            renderNotes();
          },
        });
        return el("div", { class: "slider" }, el("label", { for: id, text: d.label }), input, out);
      }));
  }

  function updateNextLabel(q) {
    const list = visibleQuestions();
    if (step === list.length - 1) btnNext.textContent = "Cari stack saya";
    else if (q.tipe === "multi" && !asList(answers[q.id]).length) btnNext.textContent = "Lewati";
    else btnNext.textContent = "Lanjut";
  }

  function render(focus) {
    const list = visibleQuestions();
    step = Math.max(0, Math.min(step, list.length - 1));
    const q = list[step];
    progressText.textContent = `Pertanyaan ${step + 1} dari ${list.length}`;
    progressBar.style.width = `${((step + 1) / list.length) * 100}%`;

    let body;
    if (q.tipe === "sliders") body = sliderList(q);
    else body = choiceList(q, q.tipe === "multi");

    const heading = el("h2", { id: "q-title", tabindex: "-1", text: q.teks });
    box.replaceChildren(heading, q.bantuan ? el("p", { class: "bantuan", text: q.bantuan }) : null, body);
    btnBack.hidden = step === 0;
    btnNext.disabled = false;
    hideError();
    updateNextLabel(q);
    renderNotes();
    if (focus) heading.focus();
  }

  function showError(text) { errorBox.textContent = text; errorBox.hidden = false; }
  function hideError() { errorBox.hidden = true; errorBox.textContent = ""; }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const list = visibleQuestions();
    const q = list[step];
    if (q.tipe === "multi" && !(q.id in answers)) answers[q.id] = [];
    if (q.wajib && q.tipe !== "multi" && !(q.id in answers)) {
      showError("Pilih salah satu jawaban untuk lanjut.");
      return;
    }
    if (step < list.length - 1) {
      step += 1;
      store.set("jawaban", answers);
      render(true);
      return;
    }
    finish(list);
  });

  btnBack.addEventListener("click", () => { step -= 1; render(true); });

  function finish(list) {
    const clean = {};
    for (const q of list) if (q.id in answers) clean[q.id] = answers[q.id];
    store.set("jawaban", clean);
    store.remove("critiques");
    store.remove("dilonggarkan");
    window.location.href = "/hasil";
  }

  /* The note is a collapsible panel on narrow screens; CSS keeps it open on wide ones. */
  const notesToggle = document.getElementById("notes-toggle");
  notesToggle.addEventListener("click", () => {
    const open = notes.classList.toggle("open");
    notesToggle.setAttribute("aria-expanded", String(open));
  });

  Promise.all([api("/api/questions"), api("/api/knowledge")])
    .then(([q, k]) => {
      questions = q.pertanyaan;
      rules = k.rules;
      const known = new Set(questions.map((x) => x.id));
      for (const key of Object.keys(answers)) if (!known.has(key)) delete answers[key];
      shownRules = new Set(rules.filter.filter(isActive).map((r) => r.id));
      render(false);
    })
    .catch(() => {
      progressText.textContent = "Pertanyaan belum bisa dimuat. Muat ulang halaman ini.";
    });
})();

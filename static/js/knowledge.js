/* Knowledge base: rules in readable form, the stack catalog, and data sources. */
(function () {
  "use strict";
  const { el, logos, rupiah, api, LAYERS } = window.TS;

  const ATTR = {
    jenis_didukung: "supported project types",
    learning_curve: "learning curve",
    bahasa: "stack languages",
    free_tier: "has a free plan",
    biaya_min_bulan: "starting cost per month",
    biaya_produk_bulan: "real product cost per month",
    cross_platform: "cross-platform",
    platform: "platforms",
    tipe_db: "database type",
    offline_support: "works offline",
    skalabilitas: "scalability",
    dev_speed: "build speed",
    realtime_bawaan: "built-in realtime",
    auth_bawaan: "built-in login",
    performa: "performance",
  };
  const OP = {
    "==": "=", "!=": "is not", "<=": "<=", ">=": ">=", "<": "<", ">": ">",
    in: "is one of", contains: "includes", subset: "are all within",
    intersects: "shares one with", not_intersects: "shares none with", nonempty: "is filled in",
  };
  const JENIS = [
    ["semua", "All"], ["web_app", "Web"], ["api_backend", "API"], ["mobile_app", "Mobile"],
    ["ml_data", "ML and data"], ["iot", "IoT"], ["game", "Game"], ["desktop", "Desktop"],
  ];

  let questions = [];

  const VAR = {
    jenis_proyek: "project type", platform_mobile: "platform", bahasa_dikuasai: "languages you know",
    ukuran_tim: "team size", deadline: "deadline", skala: "purpose", butuh_realtime: "needs realtime",
    butuh_auth: "needs login", tipe_data: "data type", butuh_offline: "needs offline", budget_hosting: "hosting budget",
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
    if (typeof value === "boolean") return value ? "yes" : "no";
    if (typeof value === "number" && /biaya/.test(varName)) return rupiah(value);
    const q = questions.find((x) => x.id === varName);
    const opt = q && (q.opsi || []).find((o) => o.nilai === value);
    if (!opt) return String(value);
    return ["bahasa_dikuasai", "platform_mobile"].includes(varName) ? opt.label : lcFirst(opt.label);
  }

  function conditionText(c) {
    if (c.op === "nonempty") return `${questionLabel(c.var)} is filled in`;
    return `${questionLabel(c.var)} ${OP[c.op] || c.op} ${valueText(c.var, c.nilai)}`;
  }

  function exprText(e) {
    if (e.all) return e.all.map(exprText).join(" and ");
    if (e.any) return e.any.map(exprText).join(" or ");
    return `${ATTR[e.atribut] || e.atribut} ${OP[e.op] || e.op} ${valueText(e.atribut, e.nilai)}`;
  }

  function logic(rule, withThen) {
    const parts = [el("b", { text: "if " }),
      rule.jika.length ? rule.jika.map(conditionText).join(" and ") : "always"];
    if (withThen) parts.push(el("b", { text: " then " }), exprText(rule.maka));
    return el("td", { class: "logika" }, parts);
  }

  /* Rules tab ------------------------------------------------------------- */

  function rulesPanel(k) {
    const hard = k.rules.filter.filter((r) => r.kekuatan === "hard").length;
    const soft = k.rules.filter.length - hard;
    return [
      el("section", { class: "kb-section" },
        el("h2", { text: "How TechSage chooses" }),
        el("ol", { class: "cara" },
          el("li", {}, el("div", {}, el("strong", { text: "Filter with required rules. " }),
            `There are ${hard} required rules (hard constraints). A stack that breaks any of them is not shown.`)),
          el("li", {}, el("div", {}, el("strong", { text: "Rank with MAUT. " }),
            "Each stack gets a value from 0 to 1 on 7 dimensions. Each value is multiplied by a weight, which is your priority slider divided by the sum of all sliders, then a bonus is added for every optional rule it meets.",
            el("br"), el("span", { class: "formula", text: "score = sum of (weight x value) + optional rule bonus" }))),
          el("li", {}, el("div", {}, el("strong", { text: "Relax when nothing fits. " }),
            "If no stack passes, the system looks for the smallest set of required rules (at most 2) that can be relaxed so options appear.")),
          el("li", {}, el("div", {}, el("strong", { text: "Ask for alternatives. " }),
            "Buttons like \"Cheaper\" add a temporary required rule based on the stack you are looking at (critiquing).")))),
      el("section", { class: "kb-section" },
        el("h2", { text: `Filter rules (${k.rules.filter.length})` }),
        el("p", { text: `${hard} required rules and ${soft} optional rules. Optional rules never remove a stack; they only add a score bonus.` }),
        el("div", { class: "table-wrap" }, el("table", {},
          el("thead", {}, el("tr", {},
            el("th", { scope: "col", text: "Code" }), el("th", { scope: "col", text: "Rule" }),
            el("th", { scope: "col", text: "Logic" }), el("th", { scope: "col", text: "Type" }))),
          el("tbody", {}, k.rules.filter.map((r) => el("tr", {},
            el("td", { class: "kode", text: r.id }),
            el("td", {}, el("strong", { text: r.nama }), el("br"), el("span", { class: "muted", text: r.penjelasan })),
            logic(r, true),
            el("td", {}, el("span", { class: "tag" + (r.kekuatan === "soft" ? " soft" : ""),
              text: r.kekuatan === "hard" ? "Required" : `Optional, bonus ${Math.round((r.bonus || 0.05) * 100)}` }),
            r.kekuatan === "hard" ? el("br") : null,
            r.kekuatan === "hard" ? el("span", { class: "small muted", text: r.bisa_dilonggarkan ? "can be relaxed" : "cannot be relaxed" }) : null))))))),
      el("section", { class: "kb-section" },
        el("h2", { text: `Compatibility rules (${k.rules.kompatibilitas.length})` }),
        el("p", { text: "These rules never remove a stack. When their condition is met, the results show a warning note." }),
        el("div", { class: "table-wrap" }, el("table", {},
          el("thead", {}, el("tr", {},
            el("th", { scope: "col", text: "Code" }), el("th", { scope: "col", text: "Rule" }), el("th", { scope: "col", text: "Condition" }))),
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
      count.textContent = `${rows.length} ${rows.length === 1 ? "stack" : "stacks"}`;
      body.replaceChildren(...rows.map((s) => el("tr", {},
        el("td", { class: "stack-cell" }, logos(s.ikon), el("strong", { text: s.nama })),
        el("td", {}, el("ul", { class: "komp" }, LAYERS.map(([lk, ll]) =>
          el("li", { "data-layer": lk }, el("span", {}, el("span", { class: "sr-only", text: ll + ": " }), s.komponen[lk] || "None"))))),
        ...["learning_curve", "dev_speed", "performa", "skalabilitas", "komunitas", "kepuasan"].map((a) => el("td", { class: "num", text: String(s[a]) })),
        el("td", { class: "num", text: rupiah(s.biaya_produk_bulan) }))));
    }
    fill("semua");

    return [el("section", { class: "kb-section" },
      el("h2", { text: `Stack catalog (${k.stack.length})` }),
      el("p", { text: "Scores run from 1 to 5. Learning curve: lower is easier. Community, satisfaction, and learning curve come from the survey; build speed, performance, and scalability are maintainer ratings. Cost is the estimated monthly hosting for a real product." }),
      el("div", { class: "filter-bar", role: "group", "aria-label": "Filter by project type" }, buttons),
      count,
      el("div", { class: "table-wrap" }, el("table", {},
        el("thead", {}, el("tr", {},
          ["Stack", "Layers", "Learning curve", "Build speed", "Performance", "Scalability", "Community", "Satisfaction", "Cost per month"]
            .map((h, i) => el("th", { scope: "col", class: i > 1 ? "num" : null, text: h })))),
        body)))];
  }

  /* Sources tab ----------------------------------------------------------- */

  const DEF_LABEL = {
    usage_pct: "Usage",
    admired_pct: "Admiration",
    learner_index: "Learner index",
    proksi: "Proxy stacks",
    skor: "Scores",
  };

  function sourcesPanel(k) {
    const s = k.survei || {};
    const def = s.definisi || {};
    return [el("section", { class: "kb-section sumber" },
      el("h2", { text: "Data sources" }),
      el("p", { text: "The survey is used as a knowledge source to fill in attribute values, not to train a model." }),
      el("dl", {},
        el("dt", { text: "Survey" }),
        el("dd", {}, s.url ? el("a", { href: s.url, text: s.sumber || s.url }) : (s.sumber || "-")),
        el("dt", { text: "Data license" }), el("dd", { text: s.lisensi || "-" }),
        el("dt", { text: "Respondents" }), el("dd", { text: s.total_responden ? Number(s.total_responden).toLocaleString("en-US") : "-" }),
        Object.entries(def).map(([key, text]) => [el("dt", { text: DEF_LABEL[key] || key }), el("dd", { text })]),
        el("dt", { text: "Hosting costs" }),
        el("dd", { text: "Taken from each service's official pricing page at Rp16,500 per USD. Prices without an official listing are marked as estimates in each stack's cost note." }),
        el("dt", { text: "Build speed, performance, scalability" }),
        el("dd", { text: "Maintainer ratings based on official documentation; the reason for each rating is stored in the stack data." })))];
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
      document.getElementById("panel-aturan").replaceChildren(el("p", { class: "error-text", text: "The knowledge base could not load. Reload this page." }));
    });
})();

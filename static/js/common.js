/* Shared helpers for every TechSage page. */
(function () {
  "use strict";

  const STATIC = "/static/";
  const LAYERS = [
    ["frontend", "Frontend"],
    ["backend", "Backend"],
    ["database", "Database"],
    ["hosting", "Hosting"],
  ];
  const SVG_NS = "http://www.w3.org/2000/svg";

  /* Build an element. Children may be nodes or strings (always text). */
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs || {})) {
      if (value === null || value === undefined || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else if (key === "style") node.setAttribute("style", value);
      else node.setAttribute(key, value === true ? "" : value);
    }
    for (const child of children.flat(Infinity)) {
      if (child === null || child === undefined || child === false) continue;
      node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
  }

  function icon(name) {
    return el("span", {
      class: "ico",
      "aria-hidden": "true",
      style: `--i:url(${STATIC}icons/ui/${name}.svg)`,
    });
  }

  function logos(names) {
    return el("span", { class: "logos", "aria-hidden": "true" },
      (names || []).map((n) => el("img", {
        src: `${STATIC}icons/tech/${n}.svg`, alt: "", width: 24, height: 24, loading: "lazy",
      })));
  }

  function isEmptyLayer(value) {
    return !value || /^(tidak ada|tidak perlu)$/i.test(value.trim());
  }

  /* Four stacked slabs, Frontend on top. With animate, they are drawn bottom up. */
  function diagram(komponen, options) {
    const opts = options || {};
    const list = el("ul", { class: "diagram" + (opts.animate ? " gambar" : ""), "aria-label": "Lapisan stack" });
    LAYERS.forEach(([key, label], index) => {
      const value = (komponen || {})[key];
      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      const rect = document.createElementNS(SVG_NS, "rect");
      rect.setAttribute("pathLength", "1");
      rect.setAttribute("filter", "url(#spidol)");
      svg.append(rect);
      list.append(el("li", {
        class: "slab", "data-layer": key, style: `--n:${LAYERS.length - 1 - index}`,
      },
      svg,
      el("span", { class: "slab-layer", text: label }),
      el("span", { class: "slab-value" + (isEmptyLayer(value) ? " kosong" : ""), text: value || "Tidak ada" })));
    });
    return list;
  }

  function rupiah(n) {
    return "Rp" + Number(n || 0).toLocaleString("id-ID");
  }

  async function api(path, body) {
    const init = body === undefined
      ? {}
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
    const response = await fetch(path, init);
    let data = null;
    try { data = await response.json(); } catch (e) { data = null; }
    if (!response.ok) {
      const error = new Error((data && data.error) || "Server tidak merespons dengan benar.");
      error.detail = (data && data.detail) || [];
      throw error;
    }
    return data;
  }

  const KEY = "techsage.";
  const store = {
    get(name, fallback) {
      try {
        const raw = sessionStorage.getItem(KEY + name);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(name, value) {
      try { sessionStorage.setItem(KEY + name, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
    },
    remove(name) {
      try { sessionStorage.removeItem(KEY + name); } catch (e) { /* ignore */ }
    },
  };

  /* Reasons list: check mark plus the rule id that produced it. */
  function reasons(items, limit) {
    const shown = limit ? items.slice(0, limit) : items;
    return el("ul", { class: "alasan" }, shown.map((a) => el("li", {},
      icon("check"),
      el("span", {}, a.penjelasan, " ", el("span", { class: "rule-id", text: `(${a.id})` })))));
  }

  window.TS = { el, icon, logos, diagram, rupiah, api, store, reasons, LAYERS };
})();

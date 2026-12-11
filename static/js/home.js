/* Home: render a live example so the hero always matches the real engine. */
(function () {
  "use strict";
  const { el, api, diagram, logos, reasons } = window.TS;

  const EXAMPLE = {
    jenis_proyek: "web_app",
    bahasa_dikuasai: ["php"],
    ukuran_tim: "1",
    deadline: "le2",
    skala: "tugas_kuliah",
    butuh_realtime: false,
    butuh_auth: true,
    tipe_data: "relasional",
    butuh_offline: false,
    budget_hosting: "gratis",
  };

  const target = document.getElementById("contoh-isi");

  api("/api/recommend", { jawaban: EXAMPLE })
    .then((data) => {
      const top = data.hasil[0];
      if (!top) throw new Error("no result");
      const soft = top.penjelasan.alasan.filter((a) => a.kekuatan === "soft");
      target.replaceChildren(
        el("h2", { class: "contoh-nama", style: "font-size:var(--fs-3)" }, logos(top.stack.ikon), top.stack.nama),
        diagram(top.stack.komponen, { animate: true }),
        el("h3", { class: "sr-only", text: "Alasan" }),
        reasons(soft.length ? soft : top.penjelasan.alasan, 3),
      );
    })
    .catch(() => {
      target.replaceChildren(el("p", { class: "muted small", text: "Contoh belum bisa dimuat. Mulai dengan jawabanmu sendiri lewat tombol Cari stack saya." }));
    });
})();

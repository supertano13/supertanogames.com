// Un admin può togliere foto e banner dalla pagina pubblica.
try {
  if (localStorage.getItem("connesso")) {
    const io = await fetch("/api/immagini").then((r) => (r.ok ? r.json() : {}));
    if (io.admin) document.querySelectorAll("[data-codice]").forEach((li) => {
      for (const [tipo, img] of [["foto", li.querySelector(".volto img")], ["banner", li.querySelector(".banner")]]) {
        if (!img) continue;
        const b = document.createElement("button");
        b.type = "button"; b.className = "btn white small"; b.textContent = `Togli ${tipo}`;
        b.addEventListener("click", async () => {
          if (!confirm(`Togliere ${tipo === "foto" ? "la foto" : "il banner"} di questo profilo?`)) return;
          const r = await fetch(`/api/immagini?tipo=${tipo}&di=${li.dataset.codice}`, { method: "DELETE" }).catch(() => null);
          if (r?.ok) { img.remove(); b.remove(); } else b.textContent = "Non riuscito, riprova";
        });
        li.append(b);
      }
    });
  }
} catch (e) { console.warn(e); }

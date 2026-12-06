/* Tattevin · mode démo (chargé après l'app)
   - le paiement par carte ouvre un terminal simulé au lieu de l'app de paiement ;
   - un bandeau rappelle que les données sont fictives et permet de les réinitialiser. */
(function () {
  "use strict";
  const fmtEur = n => (Number(n) || 0).toFixed(2).replace(".", ",") + " €";
  const echap = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- terminal de paiement simulé ---------- */
  if (typeof window.ouvrirSumUp === "function") {
    window.ouvrirSumUp = async function (x) {
      try { if (!x.facture) { const r = await sb.rpc("numero_facture", { tx: x.id }); if (r.data) x.facture = r.data; } } catch (e) {}
      document.getElementById("sumup-modal")?.remove();
      const m = document.createElement("div"); m.className = "modal"; m.id = "sumup-modal";
      m.innerHTML = `<div class="sheet"><h2 class="sheet-title">Paiement par carte · simulation</h2>
        <div class="total"><small>Montant à encaisser</small><strong class="num">${echap(fmtEur(x.total))}</strong></div>
        <p class="muted">Démo : aucun terminal n'est branché et aucune carte n'est débitée. Choisissez le résultat du paiement.</p>
        <div class="demo-tpe" aria-hidden="true">💳 <span>Présentez la carte…</span></div></div>`;
      const sh = m.querySelector(".sheet");
      const bouton = (cls, texte, action) => { const b = document.createElement("button"); b.className = cls; b.type = "button"; b.textContent = texte; b.onclick = action; sh.appendChild(b); return b; };
      bouton("btn go full", "✅ Simuler un paiement accepté", () => {
        m.remove(); reglerPaiement(x, "payee", "DEMO" + Math.floor(1000 + Math.random() * 9000));
      });
      bouton("btn ghost full", "❌ Simuler un paiement refusé", () => { m.remove(); paiementNonAbouti(x, "Carte refusée (simulation)"); });
      bouton("link", "Fermer (la vente reste en attente)", () => m.remove());
      document.body.appendChild(m);
    };
  }

  /* ---------- bandeau « démo » ---------- */
  const style = document.createElement("style");
  style.textContent = `.nav-item[data-nav="genealogie"],.nav-item[data-nav="chambres"]{display:none!important}
  .demo-bandeau{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:60;display:flex;align-items:center;gap:8px;
    background:var(--accent,#7b1e3a);color:var(--on-accent,#fff);border-radius:999px;padding:6px 8px 6px 14px;font:600 12px/1.2 var(--font,system-ui);box-shadow:0 2px 8px rgba(0,0,0,.18)}
  .demo-bandeau button{border:0;border-radius:999px;padding:5px 10px;font:inherit;cursor:pointer;background:rgba(255,255,255,.18);color:inherit}
  .demo-bandeau button:hover{background:rgba(255,255,255,.3)}
  .demo-tpe{margin:12px 0;padding:18px;border-radius:14px;background:var(--sunk);text-align:center;font-size:15px}
  .demo-tpe span{animation:demo-clign 1.4s ease-in-out infinite}
  @keyframes demo-clign{50%{opacity:.35}}
  @media print{.demo-bandeau{display:none}}`;
  document.head.appendChild(style);
  const b = document.createElement("div"); b.className = "demo-bandeau"; b.setAttribute("role", "note");
  b.innerHTML = `<span>Démo · données fictives</span>`;
  const reset = document.createElement("button"); reset.type = "button"; reset.textContent = "Réinitialiser";
  reset.title = "Efface les ventes saisies et remet les données de démonstration";
  reset.onclick = () => { if (confirm("Remettre les données de démonstration ? Tout ce que vous avez saisi sera effacé.")) window.TattevinDemo.reinitialiser(); };
  b.appendChild(reset);
  document.body.appendChild(b);
})();

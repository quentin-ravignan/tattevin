/* Tattevin · mode démo
   Remplace le client de base de données distant par une base locale, gardée dans le navigateur
   (localStorage). Aucune donnée ne quitte l'appareil : ventes, caisse, paiements carte, envois de
   factures et synchronisations sont simulés. Le compte de démonstration se connecte sans mot de passe. */
(function () {
  "use strict";
  const CLE = "tattevin-demo-v1";
  const USER = { id: "demo-user", email: "demo@tattevin.example", user_metadata: { full_name: "Camille Démo" } };
  const maintenant = () => new Date().toISOString();
  const copie = o => (o == null ? o : JSON.parse(JSON.stringify(o)));
  const attendre = ms => new Promise(r => setTimeout(r, ms));
  const CLES = { docs: ["collection", "id"], membres: ["email"] };

  /* ---------- données fictives de départ ---------- */
  function jour(decalage) {
    const d = new Date(); d.setDate(d.getDate() + decalage); d.setHours(12, 0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }
  function graine() {
    const base = { docs: [], membres: [], seq: { factures: 0, avoirs: 0 }, connecte: true, fichiers: {} };
    const ajouter = (collection, id, data) => base.docs.push({ collection, id, data, updated_at: maintenant() });
    base.membres = [
      { email: USER.email, role: "admin", nom: "Camille", photo: null },
      { email: "louis@tattevin.example", role: "membre", nom: "Louis", photo: null },
      { email: "ines@tattevin.example", role: "membre", nom: "Inès", photo: null },
    ];
    const P = {
      m2020: { id: "m_2020_75cl", nom: "Millésime 2020", format: "75cl", prix: 26 },
      m2018: { id: "m_2018_75cl", nom: "Millésime 2018", format: "75cl", prix: 34 },
      m2015: { id: "m_2015_150cl", nom: "Millésime 2015", format: "150cl", prix: 96 },
      m2022: { id: "m_2022_50cl", nom: "Millésime 2022", format: "50cl", prix: 15 },
      cre: { id: "af", nom: "Crémant de la maison", format: "75cl", prix: 17 },
      ros: { id: "fl", nom: "Rosé de la maison", format: "75cl", prix: 12 },
      cof: { id: "tr", nom: "Les Trois Cuvées (3×75cl)", format: "Coffret", prix: 79 },
    };
    const ref = (p, stock) => ({ ...p, stock });
    const ventes = [
      { id: "vdemo1", nom: "Vente privée de Noël", lieu: "Paris 8e", dateDebut: jour(-1), dateFin: jour(1), vendeurPrincipal: "Camille", vendeurs: ["Camille", "Louis"],
        refs: [ref(P.m2020, 48), ref(P.m2018, 24), ref(P.m2015, 6), ref(P.cre, 36), ref(P.cof, 10)], cloturee: false, createdAt: jour(-6) + "T09:00:00.000Z" },
      { id: "vdemo2", nom: "Salon des vins d'automne", lieu: "Lyon", dateDebut: jour(-40), dateFin: jour(-38), vendeurPrincipal: "Inès", vendeurs: ["Inès", "Camille"],
        refs: [ref(P.m2022, 60), ref(P.m2020, 48), ref(P.m2018, 24), ref(P.ros, 36)], cloturee: true, createdAt: jour(-50) + "T09:00:00.000Z" },
      { id: "vdemo3", nom: "Dégustation entre amis", lieu: "Nantes", dateDebut: jour(12), dateFin: jour(12), vendeurPrincipal: "Louis", vendeurs: ["Louis"],
        refs: [ref(P.m2020, 24), ref(P.m2016 || { id: "m_2016_75cl", nom: "Millésime 2016", format: "75cl", prix: 39 }, 12), ref(P.cre, 12)], cloturee: false, createdAt: jour(-3) + "T09:00:00.000Z" },
    ];
    ventes.forEach(v => { const { id, ...d } = v; ajouter("ventes", id, d); });

    const gens = [
      ["Alice", "Martin", "75008", "Paris"], ["Bruno", "Petit", "92200", "Neuilly-sur-Seine"], ["Chloé", "Bernard", "75017", "Paris"],
      ["David", "Moreau", "69003", "Lyon"], ["Emma", "Laurent", "69006", "Lyon"], ["François", "Girard", "38000", "Grenoble"],
      ["Gabrielle", "Roux", "69001", "Lyon"], ["Hugo", "Fontaine", "75016", "Paris"], ["Isabelle", "Mercier", "78000", "Versailles"],
      ["Jules", "Lambert", "69002", "Lyon"], ["Léa", "Garnier", "01000", "Bourg-en-Bresse"], ["Marc", "Faure", "75007", "Paris"],
    ];
    const ventesTx = [
      // [vente, personne, lignes [produit, qté], paiement, vendeur, jour, heure]
      ["vdemo1", 0, [[P.m2020, 6], [P.cre, 2]], "CB", "Camille", -1, 10],
      ["vdemo1", 1, [[P.m2018, 3]], "Espèces", "Louis", -1, 11],
      ["vdemo1", 2, [[P.cof, 1], [P.m2015, 1]], "CB", "Camille", -1, 15],
      ["vdemo1", 7, [[P.m2020, 12]], "Virement", "Louis", 0, 10],
      ["vdemo1", 8, [[P.m2018, 6], [P.cre, 6]], "Chèque", "Camille", 0, 11],
      ["vdemo2", 3, [[P.m2022, 6], [P.ros, 6]], "CB", "Inès", -40, 10],
      ["vdemo2", 4, [[P.m2020, 3]], "CB", "Inès", -40, 11],
      ["vdemo2", 5, [[P.m2018, 6]], "Chèque", "Camille", -40, 14],
      ["vdemo2", 6, [[P.m2022, 12], [P.m2020, 6]], "CB", "Inès", -39, 10],
      ["vdemo2", 9, [[P.ros, 12]], "Espèces", "Camille", -39, 16],
      ["vdemo2", 10, [[P.m2018, 3], [P.m2020, 3]], "CB", "Inès", -38, 11],
      ["vdemo2", 11, [[P.m2020, 6]], "Virement", "Camille", -38, 15],
    ];
    ventesTx.forEach(([venteId, i, lignes, paiement, vendeur, j, h], n) => {
      const [prenom, nom, cp, ville] = gens[i];
      const id = "tdemo" + (n + 1);
      const date = new Date(jour(j) + "T" + String(h).padStart(2, "0") + ":" + String(10 + n * 3).padStart(2, "0") + ":00").toISOString();
      const l = lignes.map(([p, qte]) => ({ refId: p.id, nom: p.nom, format: p.format, qte, prix: p.prix }));
      base.seq.factures++;
      const facture = jour(j) + "-" + String(base.seq.factures).padStart(4, "0");
      const email = (prenom + "." + nom).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") + "@example.com";
      const tx = { venteId, client: { prenom, initiale: nom[0] }, lignes: l, paiement, total: l.reduce((s, x) => s + x.qte * x.prix, 0), vendeurPrenom: vendeur, date, facture, facture_date: date,
        facture_envois: [{ date, a: email, canal: "email" }] };
      if (paiement === "CB") { tx.statut = "payee"; tx.sumup = { code: "DEMO" + (1000 + n), date, manuel: false }; }
      if (paiement === "Virement" && j < -1) tx.virementRecu = date;
      ajouter("transactions", id, tx);
      ajouter("clients", id, { prenom, nom, email, tel: "06 00 00 00 " + String(10 + i), cp, ville, opposition: false, venteId, date });
    });
    gens.slice(0, 6).forEach(([prenom, nom, cp, ville], i) => {
      const email = (prenom + "." + nom).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") + "@example.com";
      ajouter("crm", "cdemo" + (i + 1), { prenom, nom, email, tel: "06 00 00 00 " + String(10 + i), cp, ville, source: "Démo" });
    });
    ajouter("reglages", "caisse", {});
    return base;
  }

  /* ---------- stockage ---------- */
  function charger() {
    try { const s = localStorage.getItem(CLE); if (s) return JSON.parse(s); } catch (e) {}
    const d = graine(); try { localStorage.setItem(CLE, JSON.stringify(d)); } catch (e) {}
    return d;
  }
  let base = charger();
  const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(base)); } catch (e) { console.warn("démo : stockage plein", e); } };
  const table = t => (base[t] || (base[t] = []));

  /* ---------- « temps réel » : changements diffusés à l'onglet et aux autres onglets ---------- */
  const abonnes = [];
  const canal = "BroadcastChannel" in window ? new BroadcastChannel("tattevin-demo") : null;
  const diffuser = (t, eventType, nouveau, ancien) => {
    const p = { table: t, eventType, new: copie(nouveau) || {}, old: copie(ancien) || {} };
    setTimeout(() => abonnes.forEach(a => { if (a.table === t) try { a.cb(p); } catch (e) { console.error(e); } }), 0);
    if (canal) canal.postMessage(p);
  };
  if (canal) canal.onmessage = e => { base = charger(); abonnes.forEach(a => { if (a.table === e.data.table) try { a.cb(e.data); } catch (_) {} }); };

  /* ---------- requêtes (sous-ensemble de l'API du client) ---------- */
  class Requete {
    constructor(t) { this.t = t; this.op = "select"; this.filtres = []; this.tri = []; this.plage = null; this.un = null; this.charge = null; this.opts = {}; }
    select() { return this; }
    eq(k, v) { this.filtres.push(r => r[k] === v); return this; }
    neq(k, v) { this.filtres.push(r => r[k] !== v); return this; }
    in(k, l) { this.filtres.push(r => (l || []).includes(r[k])); return this; }
    is(k, v) { this.filtres.push(r => (r[k] ?? null) === v); return this; }
    order(k, o = {}) { this.tri.push([k, o.ascending !== false, !!o.nullsFirst]); return this; }
    range(a, b) { this.plage = [a, b]; return this; }
    limit(n) { this.plage = [0, n - 1]; return this; }
    maybeSingle() { this.un = "maybe"; return this; }
    single() { this.un = "single"; return this; }
    insert(p) { this.op = "insert"; this.charge = p; return this; }
    upsert(p, o) { this.op = "upsert"; this.charge = p; this.opts = o || {}; return this; }
    update(p) { this.op = "update"; this.charge = p; return this; }
    delete() { this.op = "delete"; return this; }
    then(ok, ko) { return attendre(30).then(() => this.executer()).then(ok, ko); }
    executer() {
      const t = table(this.t), cles = CLES[this.t] || ["id"];
      const meme = (a, b) => cles.every(k => a[k] === b[k]);
      const garde = r => this.filtres.every(f => f(r));
      if (this.op === "select") {
        let rows = t.filter(garde);
        for (const [k, asc, nf] of [...this.tri].reverse()) rows = [...rows].sort((a, b) => {
          const x = a[k], y = b[k];
          if (x == null || y == null) return x == y ? 0 : (x == null) === nf ? -1 : 1;
          return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1);
        });
        if (this.plage) rows = rows.slice(this.plage[0], this.plage[1] + 1);
        rows = copie(rows);
        if (this.un === "maybe") return { data: rows[0] || null, error: null };
        if (this.un === "single") return rows[0] ? { data: rows[0], error: null } : { data: null, error: { code: "PGRST116", message: "Aucune ligne" } };
        return { data: rows, error: null, count: rows.length };
      }
      if (this.op === "insert" || this.op === "upsert") {
        const lignes = (Array.isArray(this.charge) ? this.charge : [this.charge]).map(copie);
        if (this.op === "insert" && lignes.some(l => t.some(r => meme(r, l))))
          return { data: null, error: { code: "23505", message: "duplicate key value violates unique constraint" } };
        for (const l of lignes) {
          if (this.t === "docs") l.updated_at = l.updated_at || maintenant();
          const i = t.findIndex(r => meme(r, l));
          if (i >= 0) { const ancien = t[i]; t[i] = { ...ancien, ...l }; diffuser(this.t, "UPDATE", t[i], ancien); }
          else { t.push(l); diffuser(this.t, "INSERT", l, null); }
        }
        sauver(); return { data: copie(lignes), error: null };
      }
      if (this.op === "update") {
        const touches = [];
        t.forEach((r, i) => { if (garde(r)) { const ancien = r; t[i] = { ...r, ...copie(this.charge) }; touches.push(t[i]); diffuser(this.t, "UPDATE", t[i], ancien); } });
        sauver(); return { data: copie(touches), error: null };
      }
      if (this.op === "delete") {
        const partis = t.filter(garde);
        base[this.t] = t.filter(r => !garde(r));
        partis.forEach(r => diffuser(this.t, "DELETE", null, r));
        sauver(); return { data: copie(partis), error: null };
      }
      return { data: null, error: { message: "opération inconnue" } };
    }
  }

  /* ---------- fonctions de la base (rpc), réécrites en local ---------- */
  const doc = (c, id) => table("docs").find(r => r.collection === c && r.id === id);
  const majDoc = (c, id, data) => {
    const t = table("docs"), i = t.findIndex(r => r.collection === c && r.id === id);
    const ancien = i >= 0 ? t[i] : null, nouveau = { collection: c, id, data, updated_at: maintenant() };
    if (i >= 0) t[i] = nouveau; else t.push(nouveau);
    diffuser("docs", ancien ? "UPDATE" : "INSERT", nouveau, ancien); sauver();
  };
  const supprDoc = (c, id) => {
    const t = table("docs"), i = t.findIndex(r => r.collection === c && r.id === id);
    if (i < 0) return; const [ancien] = t.splice(i, 1); diffuser("docs", "DELETE", null, ancien); sauver();
  };
  const erreur = message => ({ data: null, error: { message } });
  const jourParis = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const RPC = {
    // le compte démo est administrateur (les pages Généalogie et Plan des chambres sont masquées par demo-after.js)
    acces_prive: () => ({ data: base.connecte !== false && (table("membres").find(m => m.email === USER.email) || {}).role === "admin", error: null }),
    liste_vendeurs: () => ({ data: [...new Set(table("membres").map(m => m.nom).filter(Boolean))].sort(), error: null }),
    photos_vendeurs: () => ({ data: table("membres").filter(m => m.nom && m.photo).map(m => ({ nom: m.nom, photo: m.photo })), error: null }),
    maj_ma_photo: () => ({ data: null, error: null }),
    numero_facture({ tx }) {
      const d = doc("transactions", tx); if (!d) return erreur("transaction inconnue");
      if (d.data.statut === "abandonnee") return erreur("vente abandonnée");
      if (d.data.facture) return { data: d.data.facture, error: null };
      const avoir = d.data.type === "avoir";
      base.seq[avoir ? "avoirs" : "factures"]++;
      const n = (avoir ? "AV-" : "") + jourParis() + "-" + String(base.seq[avoir ? "avoirs" : "factures"]).padStart(4, "0");
      majDoc("transactions", tx, { ...d.data, facture: n, facture_date: maintenant() });
      return { data: n, error: null };
    },
    regler_paiement({ tx, action, code, mode }) {
      const d = doc("transactions", tx); if (!d) return erreur("transaction inconnue");
      const st = d.data.statut;
      if (st !== "attente") { if (action === "payee" && st === "payee") return { data: null, error: null }; return erreur("paiement déjà réglé"); }
      if (action === "payee") majDoc("transactions", tx, { ...d.data, statut: "payee", sumup: { code: code ? String(code).slice(0, 64) : null, date: maintenant(), manuel: !code } });
      else if (action === "mode" && ["Espèces", "Chèque", "Caisse centrale"].includes(mode)) { const { statut, ...r } = d.data; majDoc("transactions", tx, { ...r, paiement: mode }); }
      else if (action === "annuler") {
        if (d.data.facture) majDoc("transactions", tx, { ...d.data, statut: "abandonnee", lignes_abandonnees: d.data.lignes, lignes: [], total: 0, abandon_date: maintenant() });
        else { supprDoc("transactions", tx); supprDoc("clients", tx); }
      } else return erreur("action inconnue");
      return { data: null, error: null };
    },
    maj_transaction({ tx, patch }) {
      const ok = ["avoirs", "annuleePar", "virementRecu", "livree", "remboursementSumUp"];
      if (!patch || Object.keys(patch).some(k => !ok.includes(k))) return erreur("champ non autorisé");
      const d = doc("transactions", tx); if (!d) return erreur("transaction inconnue");
      majDoc("transactions", tx, { ...d.data, ...patch }); return { data: null, error: null };
    },
    maj_coordonnees({ personne, champs }) {
      const d = doc("coordonnees", personne); majDoc("coordonnees", personne, { ...(d ? d.data : {}), ...(champs || {}) });
      return { data: null, error: null };
    },
  };

  /* ---------- fonctions serveur (envois, synchronisations, paiements) : simulées ---------- */
  const FONCTIONS = {
    "envoyer-facture"({ tx }) {
      const c = (doc("clients", tx) || {}).data || {};
      const a = c.email || c.tel; if (!a) return { ok: false, erreur: "Pas d'email ni de portable pour ce client." };
      const rep = { ok: true, a: a + " (démo : rien n'est envoyé)", canal: c.email ? "email" : "sms" };
      const d = doc("transactions", tx);
      if (d) majDoc("transactions", tx, { ...d.data, facture_envois: [...(d.data.facture_envois || []), { date: maintenant(), a: rep.a, canal: rep.canal }] });
      return rep;
    },
    remerciements({ vente }) {
      const n = table("docs").filter(r => r.collection === "clients" && r.data.venteId === vente && r.data.email).length;
      const v = doc("ventes", vente); if (v) majDoc("ventes", vente, { ...v.data, remerciements: { date: maintenant(), n, echecs: 0, demo: true } });
      return { ok: true, ventes: [{ n, echecs: 0 }] };
    },
    "sumup-remboursement"({ avoir }) {
      const d = doc("transactions", avoir); if (!d) return { erreur: "Avoir introuvable." };
      const montant = Math.abs(d.data.total || 0);
      majDoc("transactions", avoir, { ...d.data, remboursementSumUp: { statut: "ok", montant, date: maintenant(), demo: true } });
      return { ok: true, montant };
    },
    "mot-de-passe"() { return { ok: true, cree: false }; },
  };

  /* ---------- fichiers (photos) : gardés dans le navigateur ---------- */
  const lireDataUrl = blob => new Promise(ok => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => ok(""); f.readAsDataURL(blob); });
  const stockage = seau => ({
    async upload(chemin, blob) {
      await attendre(50);
      if (seau !== "archives" && blob && blob.size < 400000) { base.fichiers[seau + "/" + chemin] = await lireDataUrl(blob); sauver(); }
      return { data: { path: chemin }, error: null };
    },
    getPublicUrl(chemin) { return { data: { publicUrl: base.fichiers[seau + "/" + chemin] || "images/logo.jpg" } }; },
  });

  /* ---------- connexion : compte de démonstration ---------- */
  const ecouteurs = [];
  const session = () => (base.connecte === false ? null : { user: copie(USER), access_token: "demo", token_type: "bearer" });
  const annoncer = ev => setTimeout(() => ecouteurs.forEach(cb => { try { cb(ev, session()); } catch (e) { console.error(e); } }), 0);
  const seConnecter = async () => { await attendre(200); base.connecte = true; sauver(); annoncer("SIGNED_IN"); return { data: { session: session(), user: copie(USER) }, error: null }; };

  function createClient() {
    return {
      from: t => new Requete(t),
      async rpc(nom, args) { await attendre(40); const f = RPC[nom]; return f ? f(args || {}) : erreur("Fonction « " + nom + " » indisponible en démo"); },
      functions: {
        async invoke(nom, opts) {
          await attendre(600);
          const f = FONCTIONS[nom];
          const data = f ? f((opts && opts.body) || {}) : { ok: true, n: 0, demo: true };
          return { data, error: null };
        },
      },
      storage: { from: stockage },
      channel() {
        const c = { _abonnements: [],
          on(_type, filtre, cb) { abonnes.push({ table: (filtre && filtre.table) || "docs", cb }); return c; },
          subscribe(cb) { if (cb) setTimeout(() => cb("SUBSCRIBED"), 0); return c; },
          unsubscribe() { return Promise.resolve("ok"); } };
        return c;
      },
      removeChannel() { return Promise.resolve("ok"); },
      auth: {
        async getSession() { return { data: { session: session() }, error: null }; },
        async getUser() { return { data: { user: session() ? copie(USER) : null }, error: null }; },
        onAuthStateChange(cb) { ecouteurs.push(cb); setTimeout(() => cb("INITIAL_SESSION", session()), 0); return { data: { subscription: { unsubscribe() {} } } }; },
        signInWithOAuth: seConnecter,
        signInWithPassword: seConnecter,
        signInWithOtp: seConnecter,
        async signOut() { base.connecte = false; sauver(); annoncer("SIGNED_OUT"); return { error: null }; },
      },
    };
  }

  window.supabase = { createClient };
  window.TattevinDemo = {
    reinitialiser() { try { localStorage.removeItem(CLE); } catch (e) {} location.reload(); },
  };
})();

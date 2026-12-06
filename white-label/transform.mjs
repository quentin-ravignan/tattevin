// Marque blanche « Tattevin » : recopie l'app de caisse source, applique la marque, les couleurs
// bordeaux et le mode démo, puis vérifie qu'il ne reste aucune trace de la marque d'origine.
//
//   node white-label/transform.mjs <dossier-source> <dossier-sortie>
//
// Le script s'arrête en erreur (code 1) si une trace interdite subsiste : rien n'est alors publié.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ici = path.dirname(fileURLToPath(import.meta.url));
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error("usage : node transform.mjs <source> <sortie>"); process.exit(2); }

const avertissements = [];
const lire = f => fs.readFileSync(path.join(src, f), "utf8");

/* ---------- 1. Remplacements ciblés (blocs de code) ---------- */
const MILL = `const MILL=[
  {an:"2022",formats:[{f:"50cl",p:15},{f:"75cl",p:21},{f:"150cl",p:46}]},
  {an:"2020",formats:[{f:"50cl",p:18},{f:"75cl",p:26},{f:"150cl",p:56}]},
  {an:"2019",formats:[{f:"50cl",p:20},{f:"75cl",p:29},{f:"150cl",p:62}]},
  {an:"2018",formats:[{f:"75cl",p:34},{f:"150cl",p:72}]},
  {an:"2016",formats:[{f:"50cl",p:27},{f:"75cl",p:39},{f:"150cl",p:84}]},
  {an:"2015",formats:[{f:"75cl",p:45},{f:"150cl",p:96}]},
  {an:"2010",formats:[{f:"75cl",p:58},{f:"150cl",p:124}]},
];`;
const AUTRES = `const AUTRES=[
  {id:"br",nom:"Coffret découverte (3×37,5cl)",format:"Coffret",prix:39},
  {id:"af",nom:"Crémant de la maison",format:"75cl",prix:17},
  {id:"fl",nom:"Rosé de la maison",format:"75cl",prix:12},
  {id:"fr",nom:"Gelée de raisin",format:"Pot",prix:7},
  {id:"tr",nom:"Les Trois Cuvées (3×75cl)",format:"Coffret",prix:79},
  {id:"cb70",nom:"Caissette bois",format:"75cl",prix:8},
  {id:"cb150",nom:"Caissette bois",format:"Magnum",prix:10},
];`;
const SOCIETE = `const SOCIETE=["Tattevin SAS (société fictive, démonstration) · 1 rue de l'Exemple, 00000 Démoville",
  "SIREN 000 000 000 · TVA FR00 000 000 000 · Document de démonstration sans valeur",
  "00 00 00 00 00 · contact@tattevin.example"];`;

// [motif, remplacement, obligatoire?] : un motif « obligatoire » absent donne un avertissement
const BLOCS = [
  [/<script src="[^"]*supabase-js[^"]*"><\/script>/g, '<script src="demo.js"></script>', true],
  [/const SUPA_URL="[^"]*",\s*SUPA_KEY="[^"]*";/g, 'const SUPA_URL="demo", SUPA_KEY="demo"; // mode démo : aucune base distante', true],
  [/const MILL=\[[\s\S]*?\n\];/g, MILL, true],
  [/const AUTRES=\[[\s\S]*?\n\];/g, AUTRES, true],
  [/const SOCIETE=\[[\s\S]*?\];/g, SOCIETE, true],
  [/const IBAN="[^"]*";/g, 'const IBAN="IBAN : FR00 0000 0000 0000 0000 0000 000 - BIC : DEMOFRPPXXX (démonstration)";', true],
  [/const AVIS_GOOGLE="[^"]*";[^\n]*/g, 'const AVIS_GOOGLE="https://example.com/avis";', true],
  [/<title>[^<]*<\/title>/, "<title>Tattevin · démo</title>", true],
  [/<span class="brand-mark">[^<]*<\/span><span class="brand-name">[^<]*<\/span>/g, '<span class="brand-mark">Vins · démo</span><span class="brand-name">Tattevin</span>', true],
  [/<link rel="icon" type="image\/jpeg"/g, '<link rel="icon" type="image/jpeg"', false],
  [/Connectez-vous avec votre compte Google\./g, "Démo : chaque bouton vous connecte avec le compte de démonstration, sans mot de passe.", false],
  [/<\/body>/, '<script src="demo-after.js"></script>\n</body>', true],
];

/* ---------- 2. Ressources (images remplacées) ---------- */
const RESSOURCES = [
  [/\/?images\/blason\.jpg/g, "images/logo.jpg"],
  [/images\/logo-facture\.jpg/g, "images/logo.jpg"],
  [/images\/chai-bandeau\.jpg/g, "images/bandeau.svg"],
  [/images\/(alambic|chai)\.jpg/g, "images/cave.svg"],
  [/(["'`])chateau\.webp\1/g, "$1images/bandeau.svg$1"],
];

/* ---------- 3. Couleurs : brun du blason -> bordeaux ---------- */
const COULEURS = {
  "#5a2f28": "#7b1e3a", "#4a2520": "#5e1229", "#f6efed": "#f8eaee", "#f8f5f4": "#faf5f6", "#eee7e4": "#efe3e7",
  "#1e1513": "#1f1216", "#7b6b66": "#7a6369", "#8f6f67": "#946a77", "#d6a196": "#e59ab1", "#ecc7be": "#f2c6d3",
  "#2e1d1a": "#35161f", "#1a0f0d": "#1d0a11", "#b48c83": "#c48a9c", "#8c3f08": "#7b1e3a", "#ead9d2": "#ecd6dd",
  "#d9bfb4": "#dcbcc6", "#b0826f": "#b07385", "#c98a64": "#c4738b", "#16120e": "#160f12", "#211b15": "#22171b",
  "#1b1611": "#1b1215", "#382e25": "#3a2a30", "#f2eae0": "#f3e8ec", "#a8998a": "#a8939a", "#f6d9b2": "#f6d0dc",
};
const THEME = `<style id="theme-tattevin">
/* Tattevin : palette bordeaux (appliquée après le thème d'origine) */
:root{--accent:#7b1e3a;--accent-ink:#5e1229;--accent-soft:#f8eaee;--hdr-ink:#5e1229;--hdr-soft:#946a77;--sunk:#faf5f6;--line:#efe3e7;--fg:#1f1216;--muted:#7a6369;--shadow:0 1px 3px rgba(70,15,30,.08)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--accent:#e59ab1;--accent-ink:#f2c6d3;--accent-soft:#35161f;--on-accent:#1d0a11;--hdr-ink:#f2c6d3;--hdr-soft:#c48a9c}}
:root[data-theme="dark"]{--accent:#e59ab1;--accent-ink:#f2c6d3;--accent-soft:#35161f;--on-accent:#1d0a11;--hdr-ink:#f2c6d3;--hdr-soft:#c48a9c}
</style>
</head>`;

/* ---------- 4. Textes : marque et produit ---------- */
// ordre important : du plus précis au plus général
const TEXTES = [
  [/https?:\/\/(www\.)?armagnac-ravignan\.com[^\s"'`)<]*/g, "https://tattevin.example"],
  [/(www\.)?armagnac-ravignan\.com/g, "tattevin.example"],
  [/maps\.google\.com\/\?cid=\d+/g, "example.com/avis"],
  [/0?5 58 45 33 07/g, "00 00 00 00 00"],
  [/SCEA du Domaine de Ravignan/g, "Tattevin SAS"],
  [/de la famille de Ravignan, propriétaire du\s+château de Ravignan à Perquie, dans le Bas-Armagnac, depuis 1732/g, "de la Maison Tattevin, maison de vins fictive créée pour cette démonstration"],
  [/[Ll]a famille de Ravignan/g, m => m[0] === "L" ? "La Maison Tattevin" : "la Maison Tattevin"],
  [/[Cc]h[aâ]teau de Ravignan/g, m => m[0] === "C" ? "Maison Tattevin" : "maison Tattevin"],
  [/[Dd]omaine de Ravignan/g, m => m[0] === "D" ? "Maison Tattevin" : "maison Tattevin"],
  [/Blason de Tattevin|Blason de Ravignan/g, "Logo Tattevin"],
  [/\b([Bb])lason\b/g, (m, b) => (b === "B" ? "L" : "l") + "ogo"],
  [/IArmagnac/g, "IA Tattevin"],
  [/I Armagnac/g, "IA Tattevin"],
  [/i-armagnac/g, "i-assistant"],
  [/RAVIGNAN/g, "TATTEVIN"], [/Ravignan/g, "Tattevin"], [/ravignan/g, "tattevin"],
  [/Bas-Armagnacs?/g, "vignoble"],
  [/Floc de Gascogne/g, "Rosé de la maison"],
  [/[Ff]ramboises à l'[Aa]rmagnac/g, "gelée de raisin"],
  [/Armafizz/g, "Crémant de la maison"],
  [/Les Triplettes/g, "Les Trois Cuvées"],
  [/positionnement_armagnac/g, "positionnement_vin"],
  [/\b([Ll])'[Aa]rmagnac\b/g, (m, l) => (l === "L" ? "Le" : "le") + " vin"],
  [/\b([Dd])'[Aa]rmagnacs\b/g, (m, d) => d + "e vins"],
  [/\b([Dd])'[Aa]rmagnac\b/g, (m, d) => d + "e vin"],
  [/\bArmagnacs\b/g, "Vins"], [/\barmagnacs\b/g, "vins"],
  [/\bArmagnac\b/g, "Vin"], [/\barmagnac\b/g, "vin"],
  [/\beaux-de-vie\b/g, "vins"], [/\beau-de-vie\b/g, "vin"],
  [/\bPerquie\b/g, "Démoville"], [/\b40190\b/g, "00000"], [/Mont-de-Marsan/g, "Démoville"],
  [/depuis 1732/g, "depuis 1900"], [/\b1732\b/g, "1900"],
  [/Crédit Agricole/g, "Banque Démo"],
  [/Plan du Château/g, "Plan des chambres"],
  [/\b70 ?cl\b/g, m => m.replace("70", "75")],
  // finitions (grammaire et détails propres au produit d'origine)
  [/Une famille, un domaine, un alambic de \d{4}\.\s*Des millésimes de \d{4} à \d{4}\./g, "Une maison fictive, des millésimes de 2010 à 2022."],
  [/L'alambic du domaine/g, "La cave de la maison"],
  [/L'alambic ambulant, chaque hiver/g, "La cave de la maison"],
  [/\balambics?\b/g, "pressoir"],
  [/carte des digestifs/g, "carte des vins"],
  [/sauf les framboises/g, "sauf la gelée de raisin"],
  [/\bdu Maison Tattevin/g, "de la Maison Tattevin"], [/\bau Maison Tattevin/g, "à la Maison Tattevin"],
  [/\bpar la Tattevin SAS/g, "par Tattevin SAS"], [/\bla Tattevin SAS/g, "Tattevin SAS"],
  [/\bde le vin\b/g, "du vin"], [/\bà le vin\b/g, "au vin"],
  [/faites au château/g, "faites à la maison"],
];

/* ---------- 5. Traces interdites dans le site publié ---------- */
const INTERDITS = [
  /ravignan/i, /armagnac/i, /perquie/i, /\b40190\b/, /mont-de-marsan/i, /478 ?355/, /05 ?58 ?45/,
  /zvrzpfyxtqygzsihjccu/i, /supabase\.co\b/i, /supabase-js/i, /eyJhbGci/, /blason/i, /chateau\.webp/i,
  /9627672053882881379/, /FR76 ?1330/i, /AGRIFRPP/i, /quentin/i, /acted\.org/i, /skurnik/i,
  /logo-facture\.jpg/, /chai-bandeau/, /alambic\.jpg/, /@gmail\.com/i,
];

function transformer(code, nom) {
  for (const [re, rep, oblig] of BLOCS) {
    const avant = code; code = code.replace(re, rep);
    if (oblig && avant === code && nom === "index.html") avertissements.push(`${nom} : motif introuvable ${re}`);
  }
  for (const [re, rep] of RESSOURCES) code = code.replace(re, rep);
  for (const [de, vers] of Object.entries(COULEURS)) code = code.replace(new RegExp(de, "gi"), vers);
  code = code.replace(/rgba\(60,35,10,/g, "rgba(70,15,30,");
  for (const [re, rep] of TEXTES) code = code.replace(re, rep);
  if (nom.endsWith(".html")) code = code.replace("</head>", THEME);
  return code;
}

/* ---------- copie ---------- */
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// code de l'app : index.html et tous les scripts .js à la racine de la source
const fichiers = ["index.html", ...fs.readdirSync(src).filter(f => f.endsWith(".js"))];
for (const f of fichiers) fs.writeFileSync(path.join(out, f), transformer(lire(f), f));
// sons (effets sonores de l'app, sans lien avec la marque)
if (fs.existsSync(path.join(src, "sons"))) fs.cpSync(path.join(src, "sons"), path.join(out, "sons"), { recursive: true });
// fichiers propres à Tattevin : mode démo, logo, contenus fictifs
fs.cpSync(path.join(ici, "static"), out, { recursive: true });
fs.writeFileSync(path.join(out, ".nojekyll"), "");

/* ---------- vérifications ---------- */
const traces = [];
const parcourir = d => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { parcourir(p); continue; }
    if (/ravignan|armagnac|blason|chateau/i.test(e.name)) traces.push(`${path.relative(out, p)} : nom de fichier`);
    if (!/\.(html|js|json|css|svg|txt|md)$/i.test(e.name)) continue;
    const t = fs.readFileSync(p, "utf8");
    for (const re of INTERDITS) {
      const m = t.match(re);
      if (m) { const i = m.index; traces.push(`${path.relative(out, p)} : « ${t.slice(Math.max(0, i - 40), i + 40).replace(/\s+/g, " ")} » (${re})`); }
    }
  }
};
parcourir(out);

// ressources locales référencées mais absentes (avertissement seulement)
const html = fs.readFileSync(path.join(out, "index.html"), "utf8");
for (const m of html.matchAll(/(?:src|href)="((?:images|photos|sons|contenu)\/[^"?#]+)"/g))
  if (!fs.existsSync(path.join(out, m[1]))) avertissements.push(`ressource absente : ${m[1]}`);

for (const a of avertissements) console.warn("⚠️  " + a);
if (traces.length) {
  console.error("❌ Traces de la marque d'origine dans le site Tattevin :\n - " + traces.join("\n - "));
  process.exit(1);
}
console.log(`✅ Tattevin généré dans ${out} (${fichiers.length} fichiers de code transformés, aucune trace interdite).`);

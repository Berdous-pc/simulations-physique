// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  netlist.js — Du dessin sur la grille aux nœuds (socle commun des pages
//  de circuits ; chargé après catalogue.js). Repris de circuits/js/moteur.js.
//
//  Règles :
//  - un fil relie ses deux extrémités ;
//  - un fil relie aussi tout point de son tracé où se trouve une borne de
//    composant ou une extrémité d'un autre fil (jonction en T) ; deux fils
//    qui se CROISENT en leur milieu ne sont pas reliés. L'éditeur, lui,
//    coupe le fil en deux au point de départ d'un nouveau fil : la jonction
//    est alors explicite, mais une signature écrite à la main reste lue
//    comme on l'attend ;
//  - les interrupteurs ne fusionnent jamais de nœuds (ce sont des
//    composants) : basculer un interrupteur ne renumérote rien.
// ═══════════════════════════════════════════════════════════════════════

class UnionFind {
  constructor() { this.parent = new Map(); }
  trouver(k) {
    if (!this.parent.has(k)) this.parent.set(k, k);
    let r = k;
    while (this.parent.get(r) !== r) r = this.parent.get(r);
    while (this.parent.get(k) !== r) { const s = this.parent.get(k); this.parent.set(k, r); k = s; }
    return r;
  }
  unir(a, b) {
    const ra = this.trouver(a), rb = this.trouver(b);
    if (ra !== rb) this.parent.set(ra, rb);
    return ra !== rb;
  }
}

function cleDePoint(p) { return p[0] + ',' + p[1]; }

// Points intérieurs du tracé d'un fil (extrémités exclues)
function pointsDuTrace(a, b) {
  const pts = [];
  const dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
  const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
  for (let k = 1; k < n; k++) pts.push([a[0] + k * dx, a[1] + k * dy]);
  return pts;
}

// construireNetlist(circuit) →
//   { N, composants: [{ id, type, el, n: [nœuds], inverseur? }],
//     noeudDuPoint: Map(« x,y » → nœud), isoles: [id] }
// Nœud 0 = masse (élément M), sinon borne − du premier générateur ou de la
// première pile, sinon première borne du premier composant.
function construireNetlist(circuit) {
  const elements = circuit.elements;
  const uf = new UnionFind();

  // Tous les points « actifs » : bornes et extrémités de fils
  const actifs = new Set();
  for (const el of elements) for (const p of bornesDe(el)) actifs.add(cleDePoint(p));
  for (const k of actifs) uf.trouver(k);

  for (const el of elements) {
    if (el.type !== 'W') continue;
    const ka = cleDePoint(el.a);
    uf.unir(ka, cleDePoint(el.b));
    for (const p of pointsDuTrace(el.a, el.b)) {
      const k = cleDePoint(p);
      if (actifs.has(k)) uf.unir(ka, k);
    }
  }

  // ── Masse ──
  let racineMasse = null;
  const masse = elements.find(e => e.type === 'M');
  if (masse) racineMasse = uf.trouver(cleDePoint(masse.p));
  else {
    const g = elements.find(e => e.type === 'G' || e.type === 'PILE');
    const premier = g || elements.find(e => e.type !== 'W');
    if (premier) racineMasse = uf.trouver(cleDePoint(g ? g.a : bornesDe(premier)[0]));
  }

  // ── Numérotation : masse = 0, autres 1..N dans l'ordre d'apparition ──
  const numero = new Map();
  if (racineMasse !== null) numero.set(racineMasse, 0);
  let N = 0;
  const noeudDe = p => {
    const r = uf.trouver(cleDePoint(p));
    if (!numero.has(r)) numero.set(r, ++N);
    return numero.get(r);
  };

  const composants = [];
  for (const el of elements) {
    if (el.type === 'W' || el.type === 'M') continue;
    const ent = { id: el.id, type: el.type, el, n: bornesDe(el).map(noeudDe) };
    if (el.type === 'K' && el.c) ent.inverseur = true;
    composants.push(ent);
  }

  // Nœud de chaque point actif (pour le dessin)
  const noeudDuPoint = new Map();
  for (const k of actifs) {
    const r = uf.trouver(k);
    if (!numero.has(r)) numero.set(r, ++N);
    noeudDuPoint.set(k, numero.get(r));
  }

  // ── Composants pendants : une borne seule sur son nœud ──
  const degre = new Map();
  for (const c of composants) for (const nd of c.n) degre.set(nd, (degre.get(nd) || 0) + 1);
  const isoles = composants
    .filter(c => c.n.some(nd => degre.get(nd) === 1))
    .map(c => c.id);

  return { N, composants, noeudDuPoint, isoles };
}

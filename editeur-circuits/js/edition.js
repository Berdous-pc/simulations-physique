// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  edition.js — Opérations d'édition sur un circuit (socle commun des
//  pages de circuits ; chargé après netlist.js)
//
//  Fonctions PURES sur le modèle de catalogue.js : ni DOM ni dessin, donc
//  testables au banc. editeur.js les appelle sur une copie du circuit.
//
//  Règle des nœuds (décision du 19 décembre) : un fil qui part d'un fil
//  existant, ou qui s'y termine, le COUPE en deux à ce point. Après chaque
//  opération, normaliser() rend toutes les jonctions explicites : un fil
//  n'a plus aucune borne ni extrémité de fil à l'intérieur de son tracé.
//  Les connexions passent alors toutes par des extrémités communes, ce qui
//  permet de faire suivre les fils quand on déplace ou fait pivoter un
//  composant. (Deux fils qui se croisent en leur milieu restent sans lien.)
// ═══════════════════════════════════════════════════════════════════════

const EDITION = {
  // Directions des 4 orientations : 0 droite, 1 bas, 2 gauche, 3 haut
  DIRS: [[1, 0], [0, 1], [-1, 0], [0, -1]]
};

function copierCircuit(c) { return JSON.parse(JSON.stringify(c)); }

const _egal = (p, q) => p[0] === q[0] && p[1] === q[1];
const _plus = (p, q) => [p[0] + q[0], p[1] + q[1]];

function estComposant(el) { return el.type !== 'W' && el.type !== 'M'; }

// Milieu d'un dipôle (point de grille : les dipôles font 2 pas)
function milieuDipole(el) { return [(el.a[0] + el.b[0]) / 2, (el.a[1] + el.b[1]) / 2]; }

// Centre de rotation d'un élément (point de grille)
function centreElement(el) {
  if (el.type === 'K' && el.c) {
    const mx = (el.p1[0] + el.p2[0]) / 2, my = (el.p1[1] + el.p2[1]) / 2;
    return [Math.round((el.c[0] + mx) / 2), Math.round((el.c[1] + my) / 2)];
  }
  if (el.type === 'M') return el.p.slice();
  return milieuDipole(el);
}

// Points occupés par le corps d'un composant (bornes comprises) : deux
// composants ne peuvent pas partager le milieu de l'un d'eux. Partager une
// borne est permis (deux dipôles branchés directement l'un à l'autre).
function pointsDuCorps(el) {
  if (el.type === 'K' && el.c) return [el.c, el.p1, el.p2];
  if (el.type === 'M') return [el.p];
  return [el.a, milieuDipole(el), el.b];
}
function milieuxDe(el) {
  if (el.type === 'K' && el.c) return [];
  if (el.type === 'M') return [];
  return [milieuDipole(el)];
}

// Identifiant libre pour un type (préfixe + plus petit numéro non pris)
function idLibre(circuit, type) {
  const prefixe = CATALOGUE[type].prefixe;
  const re = new RegExp('^' + prefixe + '(\\d+)$');
  const pris = new Set();
  for (const el of circuit.elements) { const m = re.exec(el.id); if (m) pris.add(parseInt(m[1], 10)); }
  let n = 1;
  while (pris.has(n)) n++;
  return prefixe + n;
}

// Composant neuf centré sur `centre`, orientation 0..3 (cf. EDITION.DIRS).
// Inverseur : commun en amont, les deux contacts en aval, de part et d'autre.
function creerComposant(type, variante, centre, orientation) {
  const d = EDITION.DIRS[((orientation || 0) % 4 + 4) % 4];
  const perp = [-d[1], d[0]];
  const el = Object.assign({ id: null, type }, CATALOGUE[type].defaut(variante === 'inverseur'));
  if (type === 'K' && variante === 'inverseur') {
    el.c = [centre[0] - d[0], centre[1] - d[1]];
    el.p1 = [centre[0] + d[0] - perp[0], centre[1] + d[1] - perp[1]];
    el.p2 = [centre[0] + d[0] + perp[0], centre[1] + d[1] + perp[1]];
  } else if (type === 'M') {
    el.p = centre.slice();
  } else {
    el.a = [centre[0] - d[0], centre[1] - d[1]];
    el.b = [centre[0] + d[0], centre[1] + d[1]];
  }
  return el;
}

function dansGrille(el, gx, gy) {
  return bornesDe(el).every(p => p[0] >= 0 && p[1] >= 0 && p[0] <= gx && p[1] <= gy);
}

// L'élément el chevauche-t-il un autre composant du circuit ?
function chevauche(circuit, el, ignorer) {
  if (!estComposant(el)) return false;
  const corps = pointsDuCorps(el), milieux = milieuxDe(el);
  for (const o of circuit.elements) {
    if (o === el || !estComposant(o) || (ignorer && ignorer.has(o.id))) continue;
    const oc = pointsDuCorps(o), om = milieuxDe(o);
    if (milieux.some(m => oc.some(p => _egal(p, m)))) return true;
    if (om.some(m => corps.some(p => _egal(p, m)))) return true;
    // Inverseurs : aucun point commun hors bornes partagées avec un dipôle
    if (el.type === 'K' && el.c && o.type === 'K' && o.c && corps.some(p => oc.some(q => _egal(p, q)))) return true;
  }
  return false;
}


// ═══════════════════════════════════════════════════════════════════════
//  Normalisation : jonctions explicites
// ═══════════════════════════════════════════════════════════════════════
function normaliser(circuit) {
  const fils = () => circuit.elements.filter(e => e.type === 'W');
  let change = true, tours = 0;
  while (change && tours++ < 2000) {
    change = false;
    // Points actifs : bornes de composants et extrémités de fils
    const actifs = new Map();
    for (const el of circuit.elements) for (const p of bornesDe(el)) actifs.set(cleDePoint(p), p);
    for (const w of fils()) {
      const coupe = pointsDuTrace(w.a, w.b).find(p => actifs.has(cleDePoint(p)));
      if (!coupe) continue;
      const fin = w.b;
      w.b = coupe.slice();
      const w2 = { id: idLibre(circuit, 'W'), type: 'W', a: coupe.slice(), b: fin };
      circuit.elements.splice(circuit.elements.indexOf(w) + 1, 0, w2);
      change = true;
      break;
    }
  }
  // Fils de longueur nulle et doublons (mêmes extrémités, dans un sens ou l'autre)
  const vus = new Set();
  circuit.elements = circuit.elements.filter(el => {
    if (el.type !== 'W') return true;
    if (_egal(el.a, el.b)) return false;
    const k1 = cleDePoint(el.a) + '|' + cleDePoint(el.b), k2 = cleDePoint(el.b) + '|' + cleDePoint(el.a);
    if (vus.has(k1) || vus.has(k2)) return false;
    vus.add(k1);
    return true;
  });
  return circuit;
}

// Ajoute un fil de P à Q avec un coude : 'h' (horizontal d'abord) ou 'v'.
// Les fils touchés à leurs extrémités sont coupés (nœuds) par normaliser.
function ajouterFil(circuit, P, Q, coude) {
  if (_egal(P, Q)) return 0;
  const K = coude === 'v' ? [P[0], Q[1]] : [Q[0], P[1]];
  let n = 0;
  for (const [u, v] of [[P, K], [K, Q]]) {
    if (_egal(u, v)) continue;
    circuit.elements.push({ id: idLibre(circuit, 'W'), type: 'W', a: u.slice(), b: v.slice() });
    n++;
  }
  normaliser(circuit);
  return n;
}

// Coude à choisir pour un fil de P vers Q : celui dont le tracé (hors P et
// Q) passe sur le moins de points occupés (corps de composant, borne, fil),
// pour ne pas se raccorder sans le vouloir ni court-circuiter un composant
// en le longeant ; à égalité, le sens indiqué (celui du premier geste).
function choisirCoude(circuit, P, Q, prefere) {
  if (P[0] === Q[0] || P[1] === Q[1]) return prefere;
  const occupes = new Set();
  for (const el of circuit.elements) {
    if (el.type === 'W') {
      occupes.add(cleDePoint(el.a)); occupes.add(cleDePoint(el.b));
      for (const p of pointsDuTrace(el.a, el.b)) occupes.add(cleDePoint(p));
    } else {
      for (const p of pointsDuCorps(el)) occupes.add(cleDePoint(p));
    }
  }
  const obstacles = c => {
    const K = c === 'v' ? [P[0], Q[1]] : [Q[0], P[1]];
    const pts = pointsDuTrace(P, K).concat([K], pointsDuTrace(K, Q));
    return pts.filter(p => occupes.has(cleDePoint(p))).length;
  };
  const autre = prefere === 'h' ? 'v' : 'h';
  return obstacles(autre) < obstacles(prefere) ? autre : prefere;
}


// ═══════════════════════════════════════════════════════════════════════
//  Déplacement et rotation, fils qui suivent
//
//  transformer(circuit, id, f) : applique f (point → point) aux bornes du
//  composant id. Chaque fil dont une extrémité était sur une ancienne borne
//  la suit ; s'il n'est plus horizontal ou vertical, il est remplacé par
//  deux segments (coude du côté de son extrémité fixe, qui garde sa
//  direction d'origine).
// ═══════════════════════════════════════════════════════════════════════
function transformer(circuit, id, f) {
  const el = circuit.elements.find(e => e.id === id);
  if (!el) return false;
  const champs = el.type === 'K' && el.c ? ['c', 'p1', 'p2'] : (el.type === 'M' ? ['p'] : ['a', 'b']);
  const anciens = champs.map(k => el[k].slice());
  if (anciens.every(p => _egal(f(p), p))) return true;
  // Bornes d'autres composants posées sur une borne de celui-ci (dipôles
  // branchés directement l'un à l'autre) : un fil les raccordera
  const autres = new Set();
  for (const o of circuit.elements) {
    if (o !== el && estComposant(o)) for (const p of bornesDe(o)) autres.add(cleDePoint(p));
  }
  for (const k of champs) el[k] = f(el[k]);
  const nouveaux = champs.map(k => el[k]);
  const ajouts = [];
  anciens.forEach((p, i) => {
    if (!autres.has(cleDePoint(p))) return;
    const q = nouveaux[i];
    const K = choisirCoude(circuit, p, q, 'h') === 'h' ? [q[0], p[1]] : [p[0], q[1]];
    if (!_egal(p, K)) ajouts.push({ id: null, type: 'W', a: p.slice(), b: K.slice() });
    if (!_egal(K, q)) ajouts.push({ id: null, type: 'W', a: K.slice(), b: q.slice() });
  });
  for (const w of circuit.elements) {
    if (w.type !== 'W' || ajouts.includes(w)) continue;
    const ia = anciens.findIndex(p => _egal(p, w.a)), ib = anciens.findIndex(p => _egal(p, w.b));
    if (ia < 0 && ib < 0) continue;
    const horizontal = w.a[1] === w.b[1];
    if (ia >= 0 && ib >= 0) { w.a = nouveaux[ia].slice(); w.b = nouveaux[ib].slice(); continue; }
    const fixe = ia >= 0 ? w.b : w.a, mobile = (ia >= 0 ? nouveaux[ia] : nouveaux[ib]).slice();
    if (fixe[0] === mobile[0] || fixe[1] === mobile[1]) {
      if (ia >= 0) w.a = mobile; else w.b = mobile;
      continue;
    }
    // Coude : de préférence, la partie qui part de l'extrémité fixe garde
    // sa direction ; sinon l'autre, si elle évite un composant ou une borne
    const sansLui = { elements: circuit.elements.filter(e => e !== w) };
    const coude = choisirCoude(sansLui, fixe, mobile, horizontal ? 'h' : 'v');
    const K = coude === 'h' ? [mobile[0], fixe[1]] : [fixe[0], mobile[1]];
    if (ia >= 0) w.a = K.slice(); else w.b = K.slice();
    ajouts.push({ id: null, type: 'W', a: K.slice(), b: mobile });
  }
  for (const w of ajouts) { w.id = idLibre(circuit, 'W'); circuit.elements.push(w); }
  normaliser(circuit);
  return true;
}

function deplacer(circuit, id, dx, dy) {
  return transformer(circuit, id, p => [p[0] + dx, p[1] + dy]);
}

// Rotation d'un quart de tour dans le sens horaire (y vers le bas)
function pivoter(circuit, id) {
  const el = circuit.elements.find(e => e.id === id);
  if (!el || !estComposant(el)) return false;
  const c = centreElement(el);
  return transformer(circuit, id, p => [c[0] - (p[1] - c[1]), c[1] + (p[0] - c[0])]);
}

function supprimer(circuit, id) {
  const i = circuit.elements.findIndex(e => e.id === id);
  if (i < 0) return false;
  circuit.elements.splice(i, 1);
  return true;
}

// Décale le circuit pour le centrer dans une grille gx × gy
function centrer(circuit, gx, gy) {
  const pts = [];
  for (const el of circuit.elements) for (const p of bornesDe(el)) pts.push(p);
  if (!pts.length) return circuit;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const dx = Math.round((gx - (Math.max(...xs) + Math.min(...xs))) / 2);
  const dy = Math.round((gy - (Math.max(...ys) + Math.min(...ys))) / 2);
  for (const el of circuit.elements) {
    for (const k of ['a', 'b', 'c', 'p1', 'p2', 'p']) if (el[k]) el[k] = [el[k][0] + dx, el[k][1] + dy];
  }
  return circuit;
}

// Nombre de connexions en chaque point (bornes et extrémités de fils) :
// ≥ 3 → point de jonction à dessiner ; 1 sur une borne → borne libre.
function degresDesPoints(circuit) {
  const d = new Map();
  for (const el of circuit.elements) {
    for (const p of bornesDe(el)) { const k = cleDePoint(p); d.set(k, (d.get(k) || 0) + 1); }
  }
  return d;
}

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


// Extrémité de fil au milieu du corps d'un composant (circuit normalisé) :
// fil accroché au milieu d'un symbole, sans borne. Position refusée par
// l'éditeur, comme un chevauchement.
function filSousCorps(circuit, el) {
  const m = milieuxDe(el);
  return circuit.elements.some(w => w.type === 'W' && m.some(p => _egal(p, w.a) || _egal(p, w.b)));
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
  // Morceaux de fil couverts par le corps d'un dipôle (dipôle posé sur un
  // fil ou sur le bout d'un fil) : retirés. Après le découpage ci-dessus,
  // un tel morceau a ses deux extrémités sur le segment a–b du dipôle. Poser
  // un dipôle au milieu d'un fil l'insère donc en série ; le poser sur le
  // bout d'un fil le branche, sans fil caché sous lui.
  const corps = circuit.elements.filter(el => estComposant(el) && el.a && el.b);
  const dansCorps = (p, d) => (d.a[0] === d.b[0] ? p[0] === d.a[0] && p[1] >= Math.min(d.a[1], d.b[1]) && p[1] <= Math.max(d.a[1], d.b[1])
                                                 : p[1] === d.a[1] && p[0] >= Math.min(d.a[0], d.b[0]) && p[0] <= Math.max(d.a[0], d.b[0]));
  const couvert = w => corps.some(d => dansCorps(w.a, d) && dansCorps(w.b, d));
  // Fils de longueur nulle, couverts, et doublons (mêmes extrémités, dans un sens ou l'autre)
  const vus = new Set();
  circuit.elements = circuit.elements.filter(el => {
    if (el.type !== 'W') return true;
    if (_egal(el.a, el.b) || couvert(el)) return false;
    const k1 = cleDePoint(el.a) + '|' + cleDePoint(el.b), k2 = cleDePoint(el.b) + '|' + cleDePoint(el.a);
    if (vus.has(k1) || vus.has(k2)) return false;
    vus.add(k1);
    return true;
  });
  _nettoyerNoms(circuit);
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
  // Coût d'un point du tracé : traverser le corps d'un composant le
  // court-circuiterait (100) ; passer sur une borne la raccorderait (10) ;
  // longer un fil est le moindre mal (1)
  const cout = new Map();
  const noter = (p, c) => { const k = cleDePoint(p); cout.set(k, Math.max(cout.get(k) || 0, c)); };
  for (const el of circuit.elements) {
    if (el.type === 'W') {
      for (const p of [el.a, el.b].concat(pointsDuTrace(el.a, el.b))) noter(p, 1);
    } else {
      for (const p of milieuxDe(el)) noter(p, 100);
      for (const p of bornesDe(el)) noter(p, 10);
    }
  }
  const obstacles = c => {
    const K = c === 'v' ? [P[0], Q[1]] : [Q[0], P[1]];
    const pts = pointsDuTrace(P, K).concat([K], pointsDuTrace(K, Q));
    return pts.reduce((s, p) => s + (cout.get(cleDePoint(p)) || 0), 0);
  };
  const autre = prefere === 'h' ? 'v' : 'h';
  return obstacles(autre) < obstacles(prefere) ? autre : prefere;
}


// ─────────────────────────────────────────────────────────────────────
//  Routage d'un fil sur la grille (fils qui suivent un composant déplacé
//  ou pivoté) : plus court chemin où chaque pas coûte 1 et chaque virage 2 ;
//  le corps d'un composant est interdit (il serait court-circuité) ; passer
//  sur une borne ou une extrémité de fil d'un autre nœud, longer un fil
//  d'un autre nœud ou tourner sur lui coûte 50, car il serait raccordé ;
//  croiser un tel fil à angle droit en son milieu est permis (deux fils qui
//  se croisent ne sont pas reliés). Renvoie [P, coins…, Q], ou null.
// ─────────────────────────────────────────────────────────────────────
function _routerFil(occ, P, Q, noeud, dir0) {
  let xmax = Math.max(P[0], Q[0]), ymax = Math.max(P[1], Q[1]);
  for (const k of occ.keys()) { const [x, y] = k.split(',').map(Number); if (x > xmax) xmax = x; if (y > ymax) ymax = y; }
  xmax += 2; ymax += 2;
  const W = xmax + 1, H = ymax + 1;
  const D = EDITION.DIRS;   // [dx, dy] × 4
  const N = W * H * 4, dist = new Float64Array(N).fill(Infinity), prec = new Int32Array(N).fill(-1);
  // Coût d'entrer en (x, y) dans la direction d
  const coutPoint = (x, y, d) => {
    if (x === Q[0] && y === Q[1]) return 0;
    const o = occ.get(x + ',' + y);
    if (!o) return 0;
    if (o.interdit) return Infinity;
    for (const n of o.noeuds) if (n !== noeud) return 50;
    let c = 0;
    for (const t of o.traverses) {
      if (t.n === noeud) continue;
      c = Math.max(c, t.horizontal === (D[d][1] === 0) ? 50 : 1);
    }
    return c;
  };
  // Tourner en (x, y) sur un fil d'un autre nœud le raccorderait
  const tournerInterdit = (x, y) => {
    const o = occ.get(x + ',' + y);
    return !!o && o.traverses.some(t => t.n !== noeud);
  };
  // Tas binaire minimal
  const tas = [];
  const pousser = (c, e) => { tas.push([c, e]); let i = tas.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
  const tirer = () => { const r = tas[0], d = tas.pop(); if (tas.length) { tas[0] = d; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < tas.length && tas[a][0] < tas[m][0]) m = a; if (b < tas.length && tas[b][0] < tas[m][0]) m = b; if (m === i) break; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; } } return r; };
  for (let d = 0; d < 4; d++) {
    const x = P[0] + D[d][0], y = P[1] + D[d][1];
    if (x < 0 || y < 0 || x > xmax || y > ymax) continue;
    const c = 1 + coutPoint(x, y, d) + (dir0 != null && d !== dir0 ? 0.5 : 0);
    if (c === Infinity) continue;
    const e = ((y * W) + x) * 4 + d;
    if (c < dist[e]) { dist[e] = c; prec[e] = -2; pousser(c, e); }
  }
  let fin = -1;
  while (tas.length) {
    const [c, e] = tirer();
    if (c > dist[e]) continue;
    const d = e & 3, k = e >> 2, x = k % W, y = (k - x) / W;
    if (x === Q[0] && y === Q[1]) { fin = e; break; }
    for (let d2 = 0; d2 < 4; d2++) {
      if (D[d2][0] === -D[d][0] && D[d2][1] === -D[d][1]) continue;
      const x2 = x + D[d2][0], y2 = y + D[d2][1];
      if (x2 < 0 || y2 < 0 || x2 > xmax || y2 > ymax) continue;
      const c2 = c + 1 + (d2 !== d ? (tournerInterdit(x, y) ? 52 : 2) : 0) + coutPoint(x2, y2, d2);
      const e2 = ((y2 * W) + x2) * 4 + d2;
      if (c2 < dist[e2]) { dist[e2] = c2; prec[e2] = e; pousser(c2, e2); }
    }
  }
  if (fin < 0) return null;
  // Remontée : ne garder que P, les coins et Q
  const pts = [];
  for (let e = fin; e >= 0; e = prec[e]) { const k = e >> 2; pts.push([k % W, (k - k % W) / W, e & 3]); }
  pts.push([P[0], P[1], -1]);
  pts.reverse();
  const res = [P.slice()];
  for (let i = 1; i < pts.length - 1; i++) if (pts[i][2] !== pts[i + 1][2]) res.push([pts[i][0], pts[i][1]]);
  res.push(Q.slice());
  return res;
}

// Champs de position d'un élément (fil, dipôle, inverseur, masse)
function _champs(el) {
  return el.type === 'K' && el.c ? ['c', 'p1', 'p2'] : (el.type === 'M' ? ['p'] : ['a', 'b']);
}

// Applique la transformation f aux éléments du groupe ids (composants et
// fils) ; les fils extérieurs qui y sont attachés suivent (reroutés autour
// des composants), et un fil raccorde un composant extérieur dont une
// borne était posée sur une borne du groupe.
function transformerGroupe(circuit, ids, f) {
  const groupe = new Set(ids);
  const membres = circuit.elements.filter(e => groupe.has(e.id));
  if (!membres.length) return false;
  // Points du groupe (bornes, extrémités de fils), avant et après
  const anciensMap = new Map();
  for (const m of membres) for (const p of bornesDe(m)) anciensMap.set(cleDePoint(p), p.slice());
  const anciens = [...anciensMap.values()];
  if (anciens.every(p => _egal(f(p), p))) return true;
  const indice = new Map(anciens.map((p, i) => [cleDePoint(p), i]));
  const nouveaux = anciens.map(f);
  const nomsMobiles = _nomsQuiSuivent(circuit, groupe, anciensMap);

  // Nœuds du circuit avant la transformation (fils seuls ; les composants
  // séparent les nœuds)
  const parent = new Map();
  const trouver = k => { while (parent.has(k) && parent.get(k) !== k) k = parent.get(k); return k; };
  const unir = (a, b) => { const ra = trouver(a), rb = trouver(b); if (ra !== rb) parent.set(ra, rb); };
  for (const w of circuit.elements) if (w.type === 'W') unir(cleDePoint(w.a), cleDePoint(w.b));
  const etiquettes = new Map();   // élément → nœud de chacune de ses bornes
  for (const o of circuit.elements) etiquettes.set(o, bornesDe(o).map(p => trouver(cleDePoint(p))));

  // Bornes de composants extérieurs posées sur un point du groupe (dipôles
  // branchés directement l'un à l'autre) : un fil les raccordera
  const autres = new Set();
  for (const o of circuit.elements) {
    if (!groupe.has(o.id) && estComposant(o)) for (const p of bornesDe(o)) autres.add(cleDePoint(p));
  }
  // Fils extérieurs attachés par une seule extrémité : retirés, puis
  // reroutés ; attachés par les deux : ils suivent tels quels
  const aRouter = [];
  for (const w of circuit.elements) {
    if (w.type !== 'W' || groupe.has(w.id)) continue;
    const ia = indice.has(cleDePoint(w.a)) ? indice.get(cleDePoint(w.a)) : -1;
    const ib = indice.has(cleDePoint(w.b)) ? indice.get(cleDePoint(w.b)) : -1;
    if (ia >= 0 && ib >= 0) { w.a = f(w.a); w.b = f(w.b); continue; }
    if (ia < 0 && ib < 0) continue;
    aRouter.push({ w, fixe: (ia >= 0 ? w.b : w.a).slice(), i: ia >= 0 ? ia : ib, dir0: _direction(ia >= 0 ? w.b : w.a, ia >= 0 ? w.a : w.b) });
  }
  circuit.elements = circuit.elements.filter(e => !aRouter.some(r => r.w === e));
  for (const m of membres) for (const k of _champs(m)) m[k] = f(m[k]);
  for (const n of nomsMobiles) n.p = f(n.p);

  // Occupation de la grille après le mouvement
  const occ = new Map();
  const point = p => { const k = cleDePoint(p); let o = occ.get(k); if (!o) occ.set(k, o = { interdit: false, noeuds: new Set(), traverses: [] }); return o; };
  const marquer = (p, n) => { const o = point(p); if (n === null) o.interdit = true; else o.noeuds.add(n); };
  const marquerFil = (a, b, n) => {
    marquer(a, n); marquer(b, n);
    for (const p of pointsDuTrace(a, b)) point(p).traverses.push({ n, horizontal: a[1] === b[1] });
  };
  for (const o of circuit.elements) {
    const et = etiquettes.get(o);
    if (o.type === 'W') { marquerFil(o.a, o.b, et[0]); continue; }
    bornesDe(o).forEach((p, j) => marquer(p, et[j]));
    for (const m of milieuxDe(o)) marquer(m, null);
  }

  const relier = (P, Q, n, dir0) => {
    if (_egal(P, Q)) return;
    let pts = _routerFil(occ, P, Q, n, dir0);
    if (!pts) pts = P[0] === Q[0] || P[1] === Q[1] ? [P, Q] : [P, [Q[0], P[1]], Q];
    for (let i = 0; i + 1 < pts.length; i++) {
      circuit.elements.push({ id: idLibre(circuit, 'W'), type: 'W', a: pts[i].slice(), b: pts[i + 1].slice() });
      marquerFil(pts[i], pts[i + 1], n);
    }
  };
  // Plus longs d'abord : ils ont le plus besoin de place
  const longueur = r => Math.abs(r.fixe[0] - nouveaux[r.i][0]) + Math.abs(r.fixe[1] - nouveaux[r.i][1]);
  aRouter.sort((r1, r2) => longueur(r2) - longueur(r1));
  for (const r of aRouter) relier(r.fixe, nouveaux[r.i], etiquettes.get(r.w)[0], r.dir0);
  anciens.forEach((p, i) => { if (autres.has(cleDePoint(p))) relier(p, nouveaux[i], trouver(cleDePoint(p)), null); });
  normaliser(circuit);
  return true;
}

function transformer(circuit, id, f) { return transformerGroupe(circuit, [id], f); }

// Indice dans EDITION.DIRS de la direction de A vers B (alignés), ou null
function _direction(A, B) {
  const dx = Math.sign(B[0] - A[0]), dy = Math.sign(B[1] - A[1]);
  const i = EDITION.DIRS.findIndex(d => d[0] === dx && d[1] === dy);
  return i < 0 ? null : i;
}

// Applique f aux éléments du groupe ids sans toucher aux autres fils. Une
// borne posée sur une extrémité de fil s'y raccorde (raccord par position).
function _transformerSeul(circuit, ids, f) {
  const groupe = new Set(Array.isArray(ids) ? ids : [ids]);
  const nomsMobiles = _nomsQuiSuivent(circuit, groupe, null);
  let n = 0;
  for (const el of circuit.elements) {
    if (!groupe.has(el.id)) continue;
    for (const k of _champs(el)) el[k] = f(el[k]);
    n++;
  }
  for (const nm of nomsMobiles) nm.p = f(nm.p);
  normaliser(circuit);
  return n > 0;
}

// Déplace le composant id. Par défaut il est arraché de ses fils, qui ne
// bougent pas (leurs extrémités restent libres) ; suivre : les fils le
// suivent, reroutés autour des autres composants (Maj pendant le glissé).
function deplacer(circuit, id, dx, dy, suivre) {
  return deplacerGroupe(circuit, [id], dx, dy, suivre);
}

// Même chose pour un groupe : les fils entre éléments du groupe en font
// partie et bougent avec lui ; ceux qui le relient au reste sont arrachés,
// ou suivent (suivre).
function deplacerGroupe(circuit, ids, dx, dy, suivre) {
  const f = p => [p[0] + dx, p[1] + dy];
  return suivre ? transformerGroupe(circuit, ids, f) : _transformerSeul(circuit, ids, f);
}

// Quart de tour du composant seul, autour de son centre ; les fils ne
// bougent pas. sens : 1 = horaire à l'écran (défaut), -1 = antihoraire.
// Un quart de tour détache donc le dipôle ; un demi-tour le rebranche aux
// mêmes fils, bornes inversées.
function _quartDeTour(c, sens) {
  return sens === -1 ? p => [c[0] + (p[1] - c[1]), c[1] - (p[0] - c[0])]
                     : p => [c[0] - (p[1] - c[1]), c[1] + (p[0] - c[0])];
}
function pivoter(circuit, id, sens) {
  const el = circuit.elements.find(e => e.id === id);
  if (!el || !estComposant(el)) return false;
  return _transformerSeul(circuit, [id], _quartDeTour(centreElement(el), sens));
}

// Cadre (points extrêmes) d'une liste d'éléments
function cadreDe(elements) {
  const pts = [];
  for (const el of elements) for (const p of bornesDe(el)) pts.push(p);
  if (!pts.length) return null;
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

// Quart de tour d'un groupe autour du centre de son cadre (un seul
// composant : autour de son propre centre). Les fils extérieurs ne bougent
// pas. Le centre est pris pour que les points restent sur la grille.
function pivoterGroupe(circuit, ids, sens) {
  const c = _centreDuGroupe(circuit, ids);
  return !!c && _transformerSeul(circuit, ids, _quartDeTour(c, sens));
}
function _centreDuGroupe(circuit, ids) {
  const membres = circuit.elements.filter(e => ids.includes(e.id));
  if (membres.length === 1 && estComposant(membres[0])) return centreElement(membres[0]);
  const k = cadreDe(membres);
  if (!k) return null;
  let cx = (k.x0 + k.x1) / 2, cy = (k.y0 + k.y1) / 2;
  if ((cx % 1 !== 0) !== (cy % 1 !== 0)) { if (cx % 1 !== 0) cx -= 0.5; else cy -= 0.5; }
  return [cx, cy];
}

// Éléments « en main » (pivotés là où la place manque, cf. editeur.js) :
// `quarts` quarts de tour horaires puis un décalage, d'un seul coup.
function _mouvementBloc(circuit, ids, quarts, dx, dy) {
  const quart = _quartDeTour(_centreDuGroupe(circuit, ids), 1);
  return p => {
    let q = p;
    for (let i = 0; i < quarts; i++) q = quart(q);
    return [q[0] + dx, q[1] + dy];
  };
}
function bougerBloc(circuit, ids, quarts, dx, dy) {
  return _transformerSeul(circuit, ids, _mouvementBloc(circuit, ids, quarts, dx, dy));
}
// Copies des éléments ainsi placés, sans toucher au circuit (dessin)
function blocBouge(circuit, ids, quarts, dx, dy) {
  const f = _mouvementBloc(circuit, ids, quarts, dx, dy);
  return circuit.elements.filter(e => ids.includes(e.id)).map(e => {
    const x = JSON.parse(JSON.stringify(e));
    for (const k of _champs(x)) x[k] = f(x[k]);
    return x;
  });
}

function supprimer(circuit, id) {
  const i = circuit.elements.findIndex(e => e.id === id);
  if (i < 0) return false;
  circuit.elements.splice(i, 1);
  _nettoyerNoms(circuit);
  return true;
}

function supprimerGroupe(circuit, ids) {
  const groupe = new Set(ids);
  const n = circuit.elements.length;
  circuit.elements = circuit.elements.filter(e => !groupe.has(e.id));
  _nettoyerNoms(circuit);
  return circuit.elements.length < n;
}

// ─────────────────────────────────────────────────────────────────────
//  Copier, coller
//  Un morceau est une copie des éléments, en coordonnées relatives à un
//  point de référence entier (centre arrondi de son cadre).
// ─────────────────────────────────────────────────────────────────────
function extraireMorceau(circuit, ids) {
  const groupe = new Set(ids);
  const elements = circuit.elements.filter(e => groupe.has(e.id)).map(e => JSON.parse(JSON.stringify(e)));
  const k = cadreDe(elements);
  if (!k) return null;
  const R = [Math.round((k.x0 + k.x1) / 2), Math.round((k.y0 + k.y1) / 2)];
  for (const el of elements) for (const c of _champs(el)) el[c] = [el[c][0] - R[0], el[c][1] - R[1]];
  // Noms des points qui n'appartiennent qu'au morceau
  const noeuds = _nomsQuiSuivent(circuit, groupe, null).map(n => ({ nom: n.nom, p: [n.p[0] - R[0], n.p[1] - R[1]] }));
  return { elements, noeuds };
}

// Morceau tourné d'un quart de tour autour de son point de référence
function tournerMorceau(morceau, sens) {
  const f = _quartDeTour([0, 0], sens);
  const elements = morceau.elements.map(e => {
    const x = JSON.parse(JSON.stringify(e));
    for (const c of _champs(x)) x[c] = f(x[c]).map(v => v + 0);   // + 0 : pas de -0
    return x;
  });
  const noeuds = (morceau.noeuds || []).map(n => ({ nom: n.nom, p: f(n.p).map(v => v + 0) }));
  return { elements, noeuds };
}

// Éléments du morceau placés au point P, avec de nouveaux identifiants
// (pas encore ajoutés au circuit)
function placerMorceau(circuit, morceau, P) {
  const tmp = { elements: circuit.elements.slice() };
  const res = [];
  for (const e of morceau.elements) {
    const x = JSON.parse(JSON.stringify(e));
    for (const c of _champs(x)) x[c] = [x[c][0] + P[0], x[c][1] + P[1]];
    x.id = idLibre(tmp, x.type);
    tmp.elements.push(x);
    res.push(x);
  }
  return res;
}

// Colle le morceau au point P ; renvoie les identifiants des éléments collés
// encore présents après normalisation
function collerMorceau(circuit, morceau, P) {
  const nv = placerMorceau(circuit, morceau, P);
  circuit.elements.push(...nv);
  // Noms collés : gardés s'ils sont libres, sinon un nouveau nom
  for (const n of morceau.noeuds || []) {
    const q = [n.p[0] + P[0], n.p[1] + P[1]];
    if (nomDuPoint(circuit, q) !== null) continue;
    const nom = nomsDe(circuit).some(x => x.nom === n.nom) ? nomLibre(circuit) : n.nom;
    nomsDe(circuit).push({ nom, p: q });
  }
  normaliser(circuit);
  const ids = new Set(circuit.elements.map(e => e.id));
  return nv.map(e => e.id).filter(id => ids.has(id));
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
  for (const n of circuit.noeuds || []) n.p = [n.p[0] + dx, n.p[1] + dy];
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


// ═══════════════════════════════════════════════════════════════════════
//  Noms des nœuds
//  circuit.noeuds = [{ nom, p }] : un nom attaché à un point de la grille
//  (extrémité ou tracé d'un fil, borne d'un composant). Il désigne le point,
//  et à travers lui tout le nœud électrique (les fils reliés entre eux) ;
//  plusieurs points d'un même nœud peuvent avoir chacun un nom (A et A′ aux
//  deux bouts d'un fil). Les noms sont uniques dans le circuit.
// ═══════════════════════════════════════════════════════════════════════
// (RE_NOM_NOEUD : règle d'écriture d'un nom, dans catalogue.js)

function nomsDe(circuit) { return circuit.noeuds || (circuit.noeuds = []); }

// Éléments qui passent par le point p : fils (extrémités et tracé),
// composants (bornes)
function proprietairesDuPoint(circuit, p) {
  return circuit.elements.filter(el => el.type === 'W'
    ? _egal(el.a, p) || _egal(el.b, p) || pointsDuTrace(el.a, el.b).some(q => _egal(q, p))
    : bornesDe(el).some(q => _egal(q, p)));
}

function pointSurCircuit(circuit, p) { return proprietairesDuPoint(circuit, p).length > 0; }

// Noms qui suivent un groupe déplacé : ceux dont le point n'appartient
// qu'au groupe, et (fils reroutés) ceux posés sur un point du groupe
function _nomsQuiSuivent(circuit, groupe, pointsGroupe) {
  return (circuit.noeuds || []).filter(n => {
    if (pointsGroupe && pointsGroupe.has(cleDePoint(n.p))) return true;
    const props = proprietairesDuPoint(circuit, n.p);
    return props.length > 0 && props.every(e => groupe.has(e.id));
  });
}

// Retire les noms dont le point n'est plus sur le circuit, et les doublons
function _nettoyerNoms(circuit) {
  if (!circuit.noeuds) return;
  const vus = new Set();
  circuit.noeuds = circuit.noeuds.filter(n => {
    const k = cleDePoint(n.p);
    if (vus.has(k) || !pointSurCircuit(circuit, n.p)) return false;
    vus.add(k);
    return true;
  });
}

function nomDuPoint(circuit, p) {
  const n = (circuit.noeuds || []).find(x => _egal(x.p, p));
  return n ? n.nom : null;
}

// Message d'erreur si le nom ne peut pas être donné au point p, sinon null
function verifierNom(circuit, p, nom) {
  if (nom === '') return null;
  if (!RE_NOM_NOEUD.test(nom)) return trad('une lettre, puis au plus deux lettres ou chiffres et deux \' (ex. A, B1, A\')');
  if ((circuit.noeuds || []).some(x => x.nom === nom && !_egal(x.p, p))) return trad('nom déjà donné à un autre point');
  if (!pointSurCircuit(circuit, p)) return trad('ce point n\'est sur aucun fil ni aucune borne');
  return null;
}

// Donne le nom au point p ('' : retire le nom). → message d'erreur ou null
function nommerPoint(circuit, p, nom) {
  nom = String(nom || '').trim();
  const err = verifierNom(circuit, p, nom);
  if (err) return err;
  const noms = nomsDe(circuit);
  const i = noms.findIndex(x => _egal(x.p, p));
  if (nom === '') { if (i >= 0) noms.splice(i, 1); }
  else if (i >= 0) noms[i].nom = nom;
  else noms.push({ nom, p: p.slice() });
  return null;
}

// Premier nom libre : A, B… Z, puis A1, B1…
function nomLibre(circuit) {
  const pris = new Set((circuit.noeuds || []).map(n => n.nom));
  for (let i = 0; ; i++) {
    const nom = String.fromCharCode(65 + i % 26) + (i >= 26 ? Math.floor(i / 26) : '');
    if (!pris.has(nom)) return nom;
  }
}

// Nœud électrique du point p : fils reliés entre eux (les composants, même
// un interrupteur fermé, séparent les nœuds). → { points (clés), fils (ids) }
function equipotentielle(circuit, p) {
  const parent = new Map();
  const trouver = k => { while (parent.has(k) && parent.get(k) !== k) k = parent.get(k); return k; };
  const unir = (a, b) => { const ra = trouver(a), rb = trouver(b); if (ra !== rb) parent.set(ra, rb); };
  const fils = circuit.elements.filter(e => e.type === 'W');
  for (const w of fils) unir(cleDePoint(w.a), cleDePoint(w.b));
  const depart = proprietairesDuPoint(circuit, p).find(e => e.type === 'W');
  const points = new Set([cleDePoint(p)]), ids = new Set();
  if (!depart) return { points, fils: ids };
  const r = trouver(cleDePoint(depart.a));
  for (const w of fils) {
    if (trouver(cleDePoint(w.a)) !== r) continue;
    ids.add(w.id);
    for (const q of [w.a, w.b].concat(pointsDuTrace(w.a, w.b))) points.add(cleDePoint(q));
  }
  return { points, fils: ids };
}

// Noms portés par les points du nœud électrique de p
function nomsDuNoeud(circuit, p) {
  const eq = equipotentielle(circuit, p);
  return (circuit.noeuds || []).filter(n => eq.points.has(cleDePoint(n.p)));
}

// Nœuds électriques du circuit : fils reliés entre eux (comme
// equipotentielle, pour tout le circuit d'un coup). Les nœuds sans fil
// (deux bornes qui se touchent) ne sont pas listés.
// → [{ fils: Set d'ids, points: Set de clés « x,y » }]
function noeudsElectriques(circuit) {
  const parent = new Map();
  const trouver = k => { while (parent.has(k) && parent.get(k) !== k) k = parent.get(k); return k; };
  const unir = (a, b) => { const ra = trouver(a), rb = trouver(b); if (ra !== rb) parent.set(ra, rb); };
  const fils = circuit.elements.filter(e => e.type === 'W');
  for (const w of fils) unir(cleDePoint(w.a), cleDePoint(w.b));
  const parRacine = new Map();
  for (const w of fils) {
    const r = trouver(cleDePoint(w.a));
    let n = parRacine.get(r);
    if (!n) parRacine.set(r, n = { fils: new Set(), points: new Set() });
    n.fils.add(w.id);
    for (const q of [w.a, w.b].concat(pointsDuTrace(w.a, w.b))) n.points.add(cleDePoint(q));
  }
  return [...parRacine.values()];
}

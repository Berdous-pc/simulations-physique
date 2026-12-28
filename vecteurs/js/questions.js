// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  questions.js — Questions aléatoires du mode test
//  Dépend de sim.js (mise en forme). Ne touche ni au plan ni à la page.
//
//  Chaque modèle est une fonction qui tire une question :
//    enonce      HTML
//    vecteurs    vecteurs dessinés { nom, x, y, ox, oy, coul } ; caches: true
//                pour ne les montrer qu'à la correction
//    points, arcs, decor   compléments du dessin (plan.js, planTest)
//    type 'trace'   attendu { x, y } (et ox, oy si l'origine compte), nomReponse
//    type 'saisie'  champs [{ avant, apres, att, tol }] ou colonne: true
//    type 'choix'   choix [HTML…], bon : indice
//    erreurs     [{ si: réponse => booléen, msg }] : première erreur reconnue
//    explication HTML, montrée une fois la question terminée
//    corrige     vecteur montré à la correction : { termes: [[k, nom]…] } pour
//                rejouer la construction, ou { x, y } ; avec ox, oy
//  Une réponse vaut { x, y, ox, oy } pour un tracé, le tableau des nombres
//  pour une saisie.
// ══════════════════════════════════════════════════════════════════════

'use strict';

const BLEU = '#2a6aaa', ROUGE = '#c05020', VERT = '#1f8a45', VIOLET = '#7a4ab0', GRIS = '#4a5a68';

// ══════════════════════════════════════════════════════════════════════
//  Tirages
// ══════════════════════════════════════════════════════════════════════

const entier = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const parmi = l => l[Math.floor(Math.random() * l.length)];
function melange(l) {
  l = l.slice();
  for (let i = l.length - 1; i > 0; i--) { const j = entier(0, i); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
// Tire jusqu'à ce que la condition soit remplie
function tire(f, ok) { for (let i = 0; i < 3000; i++) { const r = f(); if (ok(r)) return r; } throw new Error('tirage impossible'); }

const memes = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-6);
const memeVec = (r, x, y) => memes(r.x, x) && memes(r.y, y);
// Coordonnées ni nulles ni égales entre elles : x et y ne se confondent pas
const franc = v => v.x && v.y && Math.abs(v.x) !== Math.abs(v.y);
function alea(mx, my) { return tire(() => ({ x: entier(-mx, mx), y: entier(-my, my) }), franc); }
const nonColi = (u, v) => u.x * v.y - u.y * v.x !== 0;
const somme = (a, u, b, v) => ({ x: a * u.x + b * v.x, y: a * u.y + b * v.y });
const tient = (v, m) => Math.abs(v.x) <= (m || 9) && Math.abs(v.y) <= (m ? m : 6) && (v.x || v.y);

// Place des vecteurs dans |x| <= 8, |y| <= 5, le plus loin possible les uns des autres
function place(liste) {
  const pts = v => [0, 0.25, 0.5, 0.75, 1].map(t => [v.ox + t * v.x, v.oy + t * v.y]);
  const poses = [];
  liste.forEach(v => {
    let mieux = null;
    for (let i = 0; i < 60; i++) {
      const c = { ...v, ox: entier(Math.max(-8, -8 - v.x), Math.min(8, 8 - v.x)), oy: entier(Math.max(-5, -5 - v.y), Math.min(5, 5 - v.y)) };
      let d = 5;
      pts(c).forEach(p => {
        poses.forEach(o => pts(o).forEach(q => { d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1])); }));
      });
      d += Math.random();
      if (!mieux || d > mieux.d) mieux = { d: d, c: c };
    }
    poses.push(mieux.c);
  });
  return poses;
}

// ══════════════════════════════════════════════════════════════════════
//  Écriture
// ══════════════════════════════════════════════════════════════════════

const U = () => vecH('u', BLEU), V = () => vecH('v', ROUGE), W = () => vecH('w');
const par = x => x < 0 ? '(' + fmt(x) + ')' : fmt(x);
const combi = (a, b) => expressionH([{ k: a, nom: 'u', coul: BLEU }, { k: b, nom: 'v', coul: ROUGE }]);
const pt = (n, p) => pointTxt(n, p.x, p.y);
const arrondi = (x, n) => +x.toFixed(n);

// Erreurs communes à plusieurs questions, formulées une seule fois
const ERR = {
  inverse: () => trad('x et y sont inversés. La première coordonnée se lit horizontalement.'),
  oppose: () => trad('Le sens est inversé : aller de l\'origine vers la pointe.'),
  signe: () => trad('Attention aux signes.'),
  radian: () => trad('La calculatrice est en radians. La régler en degrés.')
};
const errVec = (x, y) => [
  { si: r => memeVec(r, y, x), msg: ERR.inverse() },
  { si: r => memeVec(r, -x, -y), msg: ERR.oppose() },
  { si: r => memes(Math.abs(r.x), Math.abs(x)) && memes(Math.abs(r.y), Math.abs(y)), msg: ERR.signe() }
];
// Une saisie en colonne se compare comme un vecteur
const enVec = l => l.map(e => ({ si: r => e.si({ x: r[0], y: r[1] }), msg: e.msg }));
const colonne = v => [{ att: v.x }, { att: v.y }];

// ══════════════════════════════════════════════════════════════════════
//  Coordonnées et norme
// ══════════════════════════════════════════════════════════════════════

const Q_COORD = [
  function lire() {
    const u = place([{ nom: 'u', ...alea(6, 5), coul: BLEU }])[0];
    return { enonce: trad('Quelles sont les coordonnées du vecteur {u} ?', { u: U() }), vecteurs: [u], type: 'saisie', colonne: true, avant: U(), champs: colonne(u),
      erreurs: enVec([{ si: r => memeVec(r, u.ox + u.x, u.oy + u.y), msg: trad('Ce sont les coordonnées de la pointe. Compter les carreaux entre l\'origine et la pointe du vecteur.') }].concat(errVec(u.x, u.y))),
      explication: U() + ' ' + colonneH(u.x, u.y), composantes: true };
  },
  function tracer() {
    const w = alea(6, 4);
    return { enonce: trad('Tracer un vecteur {w} de coordonnées {c}.', { w: W(), c: colonneH(w.x, w.y) }), vecteurs: [], type: 'trace', nomReponse: 'w', attendu: w,
      erreurs: errVec(w.x, w.y), corrige: { ...w, ox: 0, oy: 0 },
      explication: trad('{x} carreaux suivant x, puis {y} carreaux suivant y.', { x: fmt(w.x), y: fmt(w.y) }), composantes: true };
  },
  function deuxPoints() {
    const [A, B] = tire(() => [0, 0].map(() => ({ x: entier(-7, 7), y: entier(-5, 5) })), ([a, b]) => franc({ x: b.x - a.x, y: b.y - a.y }) && a.x && a.y && Math.abs(b.x - a.x) > 1);
    const v = { x: B.x - A.x, y: B.y - A.y };
    return { enonce: trad('{A} et {B}. Quelles sont les coordonnées du vecteur {v} ?', { A: pt('A', A), B: pt('B', B), v: vecH('AB') }),
      vecteurs: [{ nom: 'AB', ...v, ox: A.x, oy: A.y, coul: BLEU }], caches: true, points: deuxNoms(A, B), type: 'saisie', colonne: true, avant: vecH('AB'), champs: colonne(v),
      erreurs: enVec([{ si: r => memeVec(r, -v.x, -v.y), msg: trad('Ce sont les coordonnées de {v}. Calculer B moins A.', { v: vecH('BA') }) },
        { si: r => memeVec(r, A.x + B.x, A.y + B.y), msg: trad('Les coordonnées se soustraient : B moins A.') }].concat(errVec(v.x, v.y))),
      explication: '<i>x</i><sub>B</sub> − <i>x</i><sub>A</sub> = ' + fmt(B.x) + ' − ' + par(A.x) + ' = ' + fmt(v.x) + ' &emsp; <i>y</i><sub>B</sub> − <i>y</i><sub>A</sub> = ' + fmt(B.y) + ' − ' + par(A.y) + ' = ' + fmt(v.y) };
  },
  function calculNorme() {
    const juste = Math.random() < 0.6;
    const [a, b] = juste ? parmi([[3, 4], [4, 3], [8, 6]]) : parmi([[1, 2], [2, 3], [5, 2], [4, 1], [3, 5], [6, 3]]);
    const v = { x: a * parmi([1, -1]), y: b * parmi([1, -1]) }, n = Math.hypot(a, b);
    const u = place([{ nom: 'u', ...v, coul: BLEU }])[0];
    return { enonce: trad('Calculer la norme du vecteur {u} {c}.', { u: U(), c: colonneH(v.x, v.y) }) + (juste ? '' : ' <span class="test-consigne">' + trad('Arrondir au dixième.') + '</span>'),
      vecteurs: [u], type: 'saisie', champs: [{ avant: normeH('u', BLEU) + ' =', att: n, tol: juste ? 1e-6 : 0.0501 }],
      erreurs: [{ si: r => memes(r[0], a + b), msg: trad('La norme n\'est pas la somme des coordonnées. Utiliser le théorème de Pythagore.') },
        { si: r => memes(r[0], a * a + b * b), msg: trad('Il manque la racine carrée.') },
        { si: r => memes(r[0], Math.sqrt(Math.abs(a * a - b * b)), 0.06), msg: trad('Un carré est toujours positif : les deux carrés s\'ajoutent.') }],
      explication: normeH('u', BLEU) + ' = √(' + par(v.x) + '² + ' + par(v.y) + '²) = √' + (a * a + b * b) + ' ' + (juste ? '= ' + fmt(n) : '≈ ' + fmt(arrondi(n, 1))), composantes: true };
  },
  function representant() {
    const u = place([{ nom: 'u', ...alea(5, 4), coul: BLEU }])[0];
    const A = tire(() => ({ x: entier(-8, 8), y: entier(-5, 5) }), p => Math.abs(p.x + u.x) <= 8 && Math.abs(p.y + u.y) <= 6 && Math.hypot(p.x - u.ox, p.y - u.oy) > 3);
    return { enonce: trad('Tracer le représentant du vecteur {u} d\'origine A.', { u: U() }), vecteurs: [{ ...u, ancre: true }], points: [{ nom: 'A', ...A, sx: u.x > 0 ? -1 : 1, sy: u.y > 0 ? -1 : 1 }],
      type: 'trace', nomReponse: 'u', attendu: { x: u.x, y: u.y, ox: A.x, oy: A.y },
      erreurs: [{ si: r => memeVec(r, u.x, u.y), msg: trad('Le vecteur est juste, mais son origine doit être le point A.') },
        { si: r => memes(r.ox + r.x, A.x) && memes(r.oy + r.y, A.y), msg: trad('A doit être l\'origine du vecteur, pas sa pointe.') }].concat(errVec(u.x, u.y)),
      corrige: { x: u.x, y: u.y, ox: A.x, oy: A.y }, explication: trad('Même direction, même sens, même norme : seule l\'origine change.') };
  }
];

// Noms de deux points placés du côté extérieur au segment
function deuxNoms(A, B) {
  const sx = B.x >= A.x ? 1 : -1, sy = B.y >= A.y ? 1 : -1;
  return [{ nom: 'A', ...A, sx: -sx, sy: -sy }, { nom: 'B', ...B, sx: sx, sy: sy }];
}

// ══════════════════════════════════════════════════════════════════════
//  Somme et différence
// ══════════════════════════════════════════════════════════════════════

function couple(b, m) {
  return tire(() => [alea(5, 4), alea(5, 4)], ([u, v]) => {
    const s = somme(1, u, b, v), autre = somme(1, u, -b, v);
    return nonColi(u, v) && franc(s) && tient(s, m) && !memeVec(autre, -s.x, -s.y);
  });
}
const dessinCouple = (u, v) => place([{ nom: 'u', ...u, coul: BLEU }, { nom: 'v', ...v, coul: ROUGE }]);

function errSomme(u, v, b) {
  const s = somme(1, u, b, v), autre = somme(1, u, -b, v);
  return (b < 0
    ? [{ si: r => memeVec(r, autre.x, autre.y), msg: trad('C\'est la somme. Pour soustraire {v}, ajouter son opposé.', { v: V() }) },
       { si: r => memeVec(r, -s.x, -s.y), msg: trad('C\'est {e}. L\'ordre compte dans une différence.', { e: expressionH([{ k: 1, nom: 'v', coul: ROUGE }, { k: -1, nom: 'u', coul: BLEU }]) }) }]
    : [{ si: r => memeVec(r, autre.x, autre.y) || memeVec(r, -autre.x, -autre.y), msg: trad('C\'est une différence. Pour la somme, mettre les vecteurs bout à bout.') }]
  ).concat(errVec(s.x, s.y));
}
const calculColonne = (a, u, b, v) => {
  const l = (n, x, y, r) => '<i>' + n + '</i> = ' + (a === 1 ? fmt(x) : fmt(a) + ' × ' + par(x)) + (b < 0 ? ' − ' : ' + ') + (Math.abs(b) === 1 ? par(y) : fmt(Math.abs(b)) + ' × ' + par(y)) + ' = ' + fmt(r);
  const s = somme(a, u, b, v);
  return l('x', u.x, v.x, s.x) + ' &emsp; ' + l('y', u.y, v.y, s.y);
};

function traceOperation(b) {
  const [u, v] = couple(b), s = somme(1, u, b, v);
  return { enonce: trad('Tracer le vecteur {e}.', { e: W() + ' = ' + combi(1, b) }), vecteurs: dessinCouple(u, v), type: 'trace', nomReponse: 'w', attendu: s,
    erreurs: errSomme(u, v, b), corrige: { termes: [[1, 'u'], [b, 'v']] }, explication: calculColonne(1, u, b, v) };
}

const Q_SOMME = [
  function traceSomme() { return traceOperation(1); },
  function traceDifference() { return traceOperation(-1); },
  function coordonneesOperation() {
    const b = parmi([1, -1]), [u, v] = couple(b), s = somme(1, u, b, v);
    return { enonce: trad('{u} et {v}. Calculer les coordonnées de {e}.', { u: U() + ' ' + colonneH(u.x, u.y), v: V() + ' ' + colonneH(v.x, v.y), e: combi(1, b) }),
      vecteurs: dessinCouple(u, v), caches: true, type: 'saisie', colonne: true, avant: combi(1, b), champs: colonne(s), erreurs: enVec(errSomme(u, v, b)),
      corrige: { termes: [[1, 'u'], [b, 'v']] }, explication: calculColonne(1, u, b, v) };
  },
  function manquant() {
    const [u, v] = couple(1), w = somme(1, u, 1, v);
    const o = tire(() => ({ ox: entier(-8, 8), oy: entier(-5, 5) }), p => [u, w].every(a => Math.abs(p.ox + a.x) <= 8 && Math.abs(p.oy + a.y) <= 6));
    return { enonce: trad('Tracer le vecteur {v} tel que {e}.', { v: V(), e: combi(1, 1) + ' = ' + vecH('w', GRIS) }),
      vecteurs: [{ nom: 'u', ...u, ...o, coul: BLEU }, { nom: 'w', ...w, ...o, coul: GRIS }], type: 'trace', nomReponse: 'v', attendu: v,
      erreurs: [{ si: r => memeVec(r, -v.x, -v.y), msg: trad('Le sens est inversé : partir de la pointe de {u} pour arriver à celle de {w}.', { u: U(), w: vecH('w', GRIS) }) },
        { si: r => memeVec(r, u.x + w.x, u.y + w.y), msg: trad('C\'est la somme de {u} et de {w}.', { u: U(), w: vecH('w', GRIS) }) }].concat(errVec(v.x, v.y)),
      corrige: { ...v, ox: o.ox + u.x, oy: o.oy + u.y }, explication: trad('{v} va de la pointe de {u} à la pointe de {w}.', { v: V(), u: U(), w: vecH('w', GRIS) }) };
  },
  function chasles() {
    const [A, B, C] = tire(() => [0, 0, 0].map(() => ({ x: entier(-7, 7), y: entier(-5, 5) })), ([a, b, c]) =>
      [[a, b], [b, c], [a, c]].every(([p, q]) => Math.hypot(p.x - q.x, p.y - q.y) > 5) && Math.abs((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x)) > 25);
    const P = { A: A, B: B, C: C }, [a, b, c] = melange(['A', 'B', 'C']);
    // Écritures d'un même vecteur ac : ab + bc, bc + ab, ab − cb
    const [g, s, d] = parmi([[a + b, '+', b + c], [b + c, '+', a + b], [a + b, '−', c + b]]), bon = a + c;
    const choix = melange([bon, c + a, ...melange([a + b, b + a, b + c, c + b]).filter(n => n !== g && n !== d).slice(0, 2)]);
    const gx = (A.x + B.x + C.x) / 3, gy = (A.y + B.y + C.y) / 3;
    return { enonce: trad('Quel vecteur est égal à {e} ?', { e: vecH(g) + ' ' + s + ' ' + vecH(d) }), vecteurs: [{ nom: bon, x: P[c].x - P[a].x, y: P[c].y - P[a].y, ox: P[a].x, oy: P[a].y, coul: VERT }], caches: true,
      points: Object.keys(P).map(n => ({ nom: n, ...P[n], sx: P[n].x >= gx ? 1 : -1, sy: P[n].y >= gy ? 1 : -1 })), type: 'choix', choix: choix.map(n => vecH(n)), bon: choix.indexOf(bon),
      erreurs: [{ si: r => choix[r] === c + a, msg: trad('Le sens est inversé.') }],
      explication: (s === '−' ? vecH(a + b) + ' − ' + vecH(c + b) + ' = ' : '') + vecH(a + b) + ' + ' + vecH(b + c) + ' = ' + vecH(bon) + ' <span class="test-consigne">' + trad('Relation de Chasles') + '</span>' };
  }
];

// ══════════════════════════════════════════════════════════════════════
//  Produit par un nombre et colinéarité
// ══════════════════════════════════════════════════════════════════════

function coupleK() {
  return tire(() => { const u = alea(6, 4), k = parmi([2, -1, -2, 0.5, -0.5, 3, -3, 1.5]); return { u: u, k: k, v: { x: k * u.x, y: k * u.y } }; },
    o => Number.isInteger(o.v.x) && Number.isInteger(o.v.y) && tient(o.v, 9) && Math.abs(o.v.y) <= 7 && Math.abs(o.v.x) + Math.abs(o.v.y) > 2);
}

const Q_PRODUIT = [
  function traceProduit() {
    const { u, k, v } = coupleK(), e = expressionH([{ k: k, nom: 'u', coul: BLEU }]);
    return { enonce: trad('Tracer le vecteur {e}.', { e: W() + ' = ' + e }), vecteurs: place([{ nom: 'u', ...u, coul: BLEU }]), type: 'trace', nomReponse: 'w', attendu: v,
      erreurs: [{ si: r => memeVec(r, -v.x, -v.y), msg: k < 0 ? trad('Le coefficient est négatif : le sens s\'inverse.') : trad('Le coefficient est positif : le sens ne change pas.') },
        { si: r => memes(r.x * u.y, r.y * u.x), msg: trad('La direction est juste, mais pas la norme.') }].concat(errVec(v.x, v.y)),
      corrige: { termes: [[k, 'u']] }, explication: '<i>x</i> = ' + fmt(k) + ' × ' + par(u.x) + ' = ' + fmt(v.x) + ' &emsp; <i>y</i> = ' + fmt(k) + ' × ' + par(u.y) + ' = ' + fmt(v.y) };
  },
  function trouveK() {
    const { u, k, v } = coupleK();
    return { enonce: trad('Trouver le nombre k tel que {e}.', { e: V() + ' = <i>k</i> ' + U() }), vecteurs: dessinCouple(u, v), type: 'saisie', champs: [{ avant: '<i>k</i> =', att: k }],
      erreurs: [{ si: r => memes(r[0], -k), msg: k < 0 ? trad('Les deux vecteurs sont de sens contraires : k est négatif.') : trad('Les deux vecteurs sont de même sens : k est positif.') },
        { si: r => memes(Math.abs(r[0]), Math.abs(1 / k), 0.01), msg: trad('C\'est le nombre par lequel multiplier {v} pour obtenir {u}.', { u: U(), v: V() }) }],
      explication: '<i>k</i> = ' + fmt(v.x) + ' / ' + par(u.x) + ' = ' + fmt(v.y) + ' / ' + par(u.y) + ' = ' + fmt(k) };
  },
  function colineaires() {
    const oui = Math.random() < 0.5;
    const [u, v] = tire(() => {
      const p = parmi([[1, 2], [2, 3], [3, 1], [3, 2], [1, 3], [2, 1]]), a = entier(1, 2) * parmi([1, -1]), b = entier(2, 3) * parmi([1, -1]), s = parmi([1, -1]);
      const v = { x: b * p[0], y: b * p[1] * s };
      // Presque colinéaires : une coordonnée décalée, ou un signe changé
      if (!oui) { if (Math.random() < 0.4) v.y = -v.y; else v.y += parmi([1, -1]); }
      return [{ x: a * p[0], y: a * p[1] * s }, v];
    }, ([u, v]) => v.y && !memeVec(u, v.x, v.y) && nonColi(u, v) !== oui && Math.abs(v.y) <= 9);
    const det = u.x * v.y - u.y * v.x;
    return { enonce: trad('{u} et {v} sont-ils colinéaires ?', { u: U() + ' ' + colonneH(u.x, u.y), v: V() + ' ' + colonneH(v.x, v.y) }), vecteurs: dessinCouple(u, v), caches: true,
      type: 'choix', choix: [trad('Oui'), trad('Non')], bon: oui ? 0 : 1, erreurs: [], unEssai: true,
      explication: trad('Déterminant') + trad(' :') + ' ' + fmt(u.x) + ' × ' + par(v.y) + ' − ' + par(u.y) + ' × ' + par(v.x) + ' = ' + fmt(det) + '. ' + (oui ? trad('Il est nul : les vecteurs sont colinéaires.') : trad('Il n\'est pas nul : les vecteurs ne sont pas colinéaires.')) };
  },
  function coordonneeManquante() {
    const { u, k, v } = tire(coupleK, o => o.k !== -1);
    return { enonce: trad('{u} et {v} sont colinéaires. Trouver le nombre m.', { u: U() + ' ' + colonneH(u.x, u.y), v: V() + ' ' + colonneH(v.x, '<i>m</i>') }), vecteurs: dessinCouple(u, v), caches: true,
      type: 'saisie', champs: [{ avant: '<i>m</i> =', att: v.y }],
      erreurs: [{ si: r => memes(r[0], -v.y), msg: ERR.signe() }, { si: r => memes(r[0], u.y + v.x - u.x), msg: trad('On passe de {u} à {v} par une multiplication, pas par une addition.', { u: U(), v: V() }) }],
      explication: trad('Coefficient') + trad(' :') + ' ' + fmt(v.x) + ' / ' + par(u.x) + ' = ' + fmt(k) + ' &emsp; <i>m</i> = ' + fmt(k) + ' × ' + par(u.y) + ' = ' + fmt(v.y) };
  }
];

// ══════════════════════════════════════════════════════════════════════
//  Décomposition
// ══════════════════════════════════════════════════════════════════════

function combinaison() {
  return tire(() => { const u = { x: entier(-4, 4), y: entier(-3, 3) }, v = { x: entier(-4, 4), y: entier(-3, 3) }, a = parmi([-2, -1, 1, 2, 3]), b = parmi([-2, -1, 1, 2, 3]); return { u: u, v: v, a: a, b: b, w: somme(a, u, b, v) }; },
    // Angle franc entre u et v, coefficients différents, tout tient dans le plan
    o => o.a !== o.b && Math.abs(o.a) + Math.abs(o.b) > 2 && norme(o.u) >= 2 && norme(o.v) >= 2 && Math.abs(o.u.x * o.v.y - o.u.y * o.v.x) > 0.6 * norme(o.u) * norme(o.v) &&
      Math.abs(o.w.x) <= 8 && Math.abs(o.w.y) <= 6 && norme(o.w) > 2 && Math.abs(o.a * o.u.x) <= 8 && Math.abs(o.a * o.u.y) <= 6 && Math.abs(o.b * o.v.x) <= 8 && Math.abs(o.b * o.v.y) <= 6);
}
function errCombi({ u, v, a, b, w }) {
  const simple = somme(Math.sign(a), u, Math.sign(b), v), signe = somme(a, u, -b, v), echange = somme(b, u, a, v);
  return [{ si: r => memeVec(r, echange.x, echange.y), msg: trad('Les coefficients de {u} et de {v} sont échangés.', { u: U(), v: V() }) },
    { si: r => memeVec(r, signe.x, signe.y), msg: ERR.signe() },
    { si: r => memeVec(r, simple.x, simple.y), msg: trad('Les coefficients ont été oubliés.') }].concat(errVec(w.x, w.y));
}

const Q_DECOMP = [
  function lireCoefficients() {
    const o = combinaison(), { u, v, a, b, w } = o;
    return { enonce: trad('Exprimer {w} en fonction de {u} et de {v}.', { w: vecH('w', VERT), u: U(), v: V() }),
      vecteurs: [{ nom: 'u', ...u, ox: 0, oy: 0, coul: BLEU }, { nom: 'v', ...v, ox: 0, oy: 0, coul: ROUGE }, { nom: 'w', ...w, ox: 0, oy: 0, coul: VERT }],
      type: 'saisie', champs: [{ avant: vecH('w', VERT) + ' =', att: a, apres: U() + ' +' }, { att: b, apres: V() }],
      erreurs: [{ si: r => memes(r[0], b) && memes(r[1], a), msg: trad('Les coefficients de {u} et de {v} sont échangés.', { u: U(), v: V() }) },
        { si: r => memes(Math.abs(r[0]), Math.abs(a)) && memes(Math.abs(r[1]), Math.abs(b)), msg: ERR.signe() }],
      corrige: { surResultat: 'w', termes: [[a, 'u'], [b, 'v']] }, explication: vecH('w', VERT) + ' = ' + combi(a, b) };
  },
  function traceCombinaison() {
    const o = combinaison(), { u, v, a, b, w } = o;
    return { enonce: trad('Tracer le vecteur {e}.', { e: W() + ' = ' + combi(a, b) }), vecteurs: dessinCouple(u, v), type: 'trace', nomReponse: 'w', attendu: w,
      erreurs: errCombi(o), corrige: { termes: [[a, 'u'], [b, 'v']] }, explication: calculColonne(a, u, b, v) };
  },
  function coordonneesCombinaison() {
    const o = combinaison(), { u, v, a, b, w } = o;
    return { enonce: trad('{u} et {v}. Calculer les coordonnées de {e}.', { u: U() + ' ' + colonneH(u.x, u.y), v: V() + ' ' + colonneH(v.x, v.y), e: combi(a, b) }),
      vecteurs: dessinCouple(u, v), caches: true, type: 'saisie', colonne: true, avant: combi(a, b), champs: colonne(w), erreurs: enVec(errCombi(o)),
      corrige: { termes: [[a, 'u'], [b, 'v']] }, explication: calculColonne(a, u, b, v) };
  }
];

// ══════════════════════════════════════════════════════════════════════
//  Angle et projections
// ══════════════════════════════════════════════════════════════════════

const RAD = Math.PI / 180;
const polaire = (n, deg) => ({ x: net(n * Math.cos(deg * RAD)), y: net(n * Math.sin(deg * RAD)) });

const Q_ANGLE = [
  function composantes() {
    const n = entier(4, 6), t = parmi([20, 25, 30, 35, 40, 50, 55, 60, 65, 70, 110, 120, 130, 140, 150]), v = polaire(n, t), rad = polaire(n, t / RAD);
    const x = arrondi(v.x, 1), y = arrondi(v.y, 1);
    return { enonce: trad('{n} et θ = {t}°. Calculer les coordonnées de {u}.', { n: normeH('u', BLEU) + ' = ' + n, t: t, u: U() }) + ' <span class="test-consigne">' + trad('Arrondir au dixième.') + '</span>',
      vecteurs: [{ nom: 'u', ...v, ox: 0, oy: 0, coul: BLEU, ancre: true }], arcs: [{ x: 0, y: 0, a: 0, d: t * RAD, txt: 'θ' }], type: 'saisie', colonne: true, avant: U(),
      champs: [{ att: v.x, tol: 0.0501 }, { att: v.y, tol: 0.0501 }],
      erreurs: [{ si: r => memes(r[0], v.y, 0.06) && memes(r[1], v.x, 0.06), msg: trad('Le cosinus et le sinus sont échangés.') },
        { si: r => memes(r[0], rad.x, 0.06) || memes(r[1], rad.y, 0.06), msg: ERR.radian() },
        { si: r => memes(Math.abs(r[0]), Math.abs(x), 0.06) && memes(Math.abs(r[1]), Math.abs(y), 0.06), msg: ERR.signe() }],
      explication: '<i>x</i> = ' + n + ' × cos(' + t + '°) ' + egal1(v.x) + ' &emsp; <i>y</i> = ' + n + ' × sin(' + t + '°) ' + egal1(v.y), composantes: true };
  },
  function expression() {
    // Angle repéré par rapport à l'un des axes : cosinus du côté de cet axe
    const a = entier(25, 40), n = 6, sx = parmi([1, -1]), sy = parmi([1, -1]), surX = Math.random() < 0.5, axe = parmi(['x', 'y']);
    const c = Math.cos(a * RAD) * n, s = Math.sin(a * RAD) * n, v = surX ? { x: sx * c, y: sy * s } : { x: sx * s, y: sy * c };
    const depart = surX ? (sx > 0 ? 0 : Math.PI) : (sy > 0 ? 1 : -1) * Math.PI / 2, d = a * RAD * (surX ? sx * sy : -sx * sy);
    const cosinus = (axe === 'x') === surX, neg = (axe === 'x' ? sx : sy) < 0, N = normeH('F', ROUGE);
    const e = (moins, f) => (moins ? '−' : '') + N + ' ' + f + ' α', liste = melange([[0, 'cos'], [0, 'sin'], [1, 'cos'], [1, 'sin']]);
    return { enonce: trad('Quelle est l\'expression de la coordonnée {a} de {F} ?', { a: '<i>' + axe + '</i>', F: vecH('F', ROUGE) }), vecteurs: [{ nom: 'F', x: net(v.x), y: net(v.y), ox: 0, oy: 0, coul: ROUGE, ancre: true }],
      arcs: [{ x: 0, y: 0, a: depart, d: d, txt: 'α' }], type: 'choix', choix: liste.map(l => e(l[0], l[1])), bon: liste.findIndex(l => !!l[0] === neg && (l[1] === 'cos') === cosinus),
      erreurs: [{ si: r => (liste[r][1] === 'cos') !== cosinus, msg: trad('Repérer le côté adjacent et le côté opposé à l\'angle α.') }, { si: () => true, msg: trad('Vérifier le signe de la coordonnée.') }],
      explication: '<i>' + axe + '</i> = ' + e(neg, cosinus ? 'cos' : 'sin') + '. ' + (cosinus ? trad('La projection est le côté adjacent à l\'angle.') : trad('La projection est le côté opposé à l\'angle.')), composantes: true, sansValeurs: true };
  },
  function trouveAngle() {
    const v = parmi([[4, 3], [3, 4], [2, 5], [5, 2], [6, 2], [4, 1], [3, 5], [5, 4], [2, 3], [6, 5]]), u = { x: v[0], y: v[1] }, t = angleDeg(u);
    return { enonce: trad('Calculer l\'angle θ entre l\'axe des x et le vecteur {u} {c}.', { u: U(), c: colonneH(u.x, u.y) }) + ' <span class="test-consigne">' + trad('Arrondir au degré.') + '</span>',
      vecteurs: [{ nom: 'u', ...u, ox: 0, oy: 0, coul: BLEU, ancre: true }], arcs: [{ x: 0, y: 0, a: 0, d: t * RAD, txt: 'θ' }], type: 'saisie', champs: [{ avant: 'θ =', att: t, tol: 1, apres: '°' }],
      erreurs: [{ si: r => memes(r[0], 90 - t, 1), msg: trad('C\'est l\'angle avec l\'axe des y.') }, { si: r => memes(r[0], t * RAD, 0.05), msg: ERR.radian() }],
      explication: 'tan θ = <i>y</i> / <i>x</i> = ' + u.y + ' / ' + u.x + ' &emsp; θ ≈ ' + Math.round(t) + '°' };
  }
];
// Résultat arrondi au dixième
function egal1(x) { const a = arrondi(x, 1); return (Math.abs(a - x) < 1e-7 ? '= ' : '≈ ') + fmt(a); }

// ══════════════════════════════════════════════════════════════════════
//  Produit scalaire
// ══════════════════════════════════════════════════════════════════════

const UV = () => U() + ' · ' + V();

const Q_SCALAIRE = [
  function parCoordonnees() {
    const [u, v] = tire(() => [alea(5, 4), alea(5, 4)], ([u, v]) => nonColi(u, v) && Math.abs(scalaire(u, v)) < 25), s = scalaire(u, v);
    return { enonce: trad('{u} et {v}. Calculer {p}.', { u: U() + ' ' + colonneH(u.x, u.y), v: V() + ' ' + colonneH(v.x, v.y), p: UV() }), vecteurs: dessinCouple(u, v), caches: true,
      type: 'saisie', champs: [{ avant: UV() + ' =', att: s }],
      erreurs: [{ si: r => memes(Math.abs(r[0]), Math.abs(determinant(u, v))), msg: trad('C\'est le déterminant. Multiplier les x entre eux et les y entre eux.') },
        { si: r => memes(r[0], u.x * v.y + u.y * v.x), msg: trad('Multiplier les x entre eux et les y entre eux.') },
        { si: r => memes(r[0], u.x * v.x - u.y * v.y) || memes(r[0], -s), msg: ERR.signe() }],
      explication: UV() + ' = ' + fmt(u.x) + ' × ' + par(v.x) + ' + ' + par(u.y) + ' × ' + par(v.y) + ' = ' + fmt(s) };
  },
  function parNormes() {
    const a = entier(3, 6), b = parmi([3, 4, 5, 6].filter(x => x !== a)), t = parmi([0, 60, 60, 90, 120, 120, 180]), d0 = parmi([0, 15, 30, -20]), s = net(a * b * Math.cos(t * RAD));
    return { enonce: trad('{a}, {b} et θ = {t}°. Calculer {p}.', { a: normeH('u', BLEU) + ' = ' + a, b: normeH('v', ROUGE) + ' = ' + b, t: t, p: UV() }),
      vecteurs: [{ nom: 'u', ...polaire(a, d0), ox: 0, oy: 0, coul: BLEU, ancre: true }, { nom: 'v', ...polaire(b, d0 + t), ox: 0, oy: 0, coul: ROUGE, ancre: true }], arcs: t ? [{ x: 0, y: 0, a: d0 * RAD, d: t * RAD, txt: 'θ' }] : [],
      type: 'saisie', champs: [{ avant: UV() + ' =', att: s }],
      erreurs: [{ si: r => memes(r[0], a * b), msg: trad('Il manque le cosinus de l\'angle.') }, { si: r => memes(r[0], -s), msg: trad('Vérifier le signe du cosinus.') },
        { si: r => memes(r[0], a * b * Math.sin(t * RAD), 0.1), msg: trad('C\'est le cosinus, et non le sinus.') }, { si: r => memes(r[0], a * b * Math.cos(t), 0.1), msg: ERR.radian() }],
      explication: UV() + ' = ' + a + ' × ' + b + ' × cos(' + t + '°) = ' + fmt(s) };
  },
  function signe() {
    const cas = entier(0, 2);
    const [u, v] = tire(() => { const u = alea(5, 4), k = parmi([1, -1]); return [u, cas === 1 ? { x: -k * u.y, y: k * u.x } : alea(5, 4)]; }, ([u, v]) => {
      const c = scalaire(u, v) / norme(u) / norme(v);
      return Math.abs(v.y) <= 5 && norme(u) > 2.5 && norme(v) > 2.5 && (cas === 1 || (cas === 0 ? c > 0.25 && c < 0.95 : c < -0.25 && c > -0.95));
    });
    return { enonce: trad('Le produit scalaire {p} est…', { p: UV() }), vecteurs: [{ nom: 'u', ...u, ox: 0, oy: 0, coul: BLEU }, { nom: 'v', ...v, ox: 0, oy: 0, coul: ROUGE }], type: 'choix',
      choix: [trad('Positif'), trad('Nul'), trad('Négatif')], bon: cas, erreurs: [{ si: () => true, msg: trad('Comparer l\'angle entre les deux vecteurs à un angle droit.') }],
      explication: [trad('L\'angle est aigu : le produit scalaire est positif.'), trad('L\'angle est droit : le produit scalaire est nul.'), trad('L\'angle est obtus : le produit scalaire est négatif.')][cas] };
  },
  function orthogonaux() {
    const [u, v] = tire(() => { const u = alea(6, 4), k = parmi([1, -1, 2, -2, 0.5, -0.5]); return [u, { x: -k * u.y, y: k * u.x }]; }, ([u, v]) => Number.isInteger(v.x) && Number.isInteger(v.y) && Math.abs(v.y) <= 6 && Math.abs(v.x) <= 8);
    return { enonce: trad('{u} et {v} sont orthogonaux. Trouver le nombre m.', { u: U() + ' ' + colonneH(u.x, u.y), v: V() + ' ' + colonneH(v.x, '<i>m</i>') }),
      vecteurs: [{ nom: 'u', ...u, ox: 0, oy: 0, coul: BLEU }, { nom: 'v', ...v, ox: 0, oy: 0, coul: ROUGE }], caches: true, type: 'saisie', champs: [{ avant: '<i>m</i> =', att: v.y }],
      erreurs: [{ si: r => memes(r[0], -v.y), msg: ERR.signe() }, { si: r => memes(r[0], v.x * u.y / u.x, 0.01), msg: trad('Avec cette valeur, les vecteurs sont colinéaires.') }],
      explication: fmt(u.x) + ' × ' + par(v.x) + ' + ' + par(u.y) + ' × <i>m</i> = 0 &emsp; <i>m</i> = ' + fmt(-u.x * v.x) + ' / ' + par(u.y) + ' = ' + fmt(v.y) };
  }
];

// ══════════════════════════════════════════════════════════════════════
//  Forces et vitesses
// ══════════════════════════════════════════════════════════════════════

const F = (i, c) => vecH(i ? 'F_' + i : 'F', c);

const Q_PHYSIQUE = [
  function equilibre() {
    const [a, b] = couple(1, 6), s = somme(1, a, 1, b);
    return { enonce: trad('L\'objet est immobile. Tracer la troisième force {f}, à partir de l\'objet.', { f: F(3, VIOLET) }), decor: 'objet',
      vecteurs: [{ nom: 'F_1', ...a, ox: 0, oy: 0, coul: BLEU }, { nom: 'F_2', ...b, ox: 0, oy: 0, coul: ROUGE }], type: 'trace', nomReponse: 'F_3', attendu: { x: -s.x, y: -s.y, ox: 0, oy: 0 },
      erreurs: [{ si: r => memeVec(r, s.x, s.y), msg: trad('C\'est la somme des deux forces. La troisième doit la compenser.') },
        { si: r => memeVec(r, -s.x, -s.y), msg: trad('La force est juste, mais elle doit partir de l\'objet.') }],
      corrige: { termes: [[-1, 'F_1'], [-1, 'F_2']], ox: 0, oy: 0 }, explication: F(1, BLEU) + ' + ' + F(2, ROUGE) + ' + ' + F(3, VERT) + ' = ' + vecH('0') + ' &emsp; ' + F(3, VERT) + ' = −(' + F(1, BLEU) + ' + ' + F(2, ROUGE) + ')' };
  },
  function deltaV() {
    const [v2, v1] = couple(-1, 6), d = somme(1, v2, -1, v1), n1 = () => vecH('v_1', BLEU), n2 = () => vecH('v_2', ROUGE);
    const p = place([{ nom: 'v_1', ...v1, coul: BLEU }, { nom: 'v_2', ...v2, coul: ROUGE }]);
    return { enonce: trad('La vitesse d\'un objet passe de {a} à {b}. Tracer le vecteur variation de vitesse {d}.', { a: n1(), b: n2(), d: vecH('Δv', VIOLET) }), vecteurs: p, type: 'trace', nomReponse: 'Δv', attendu: d,
      erreurs: [{ si: r => memeVec(r, -d.x, -d.y), msg: trad('Le sens est inversé : vitesse finale moins vitesse initiale.') }, { si: r => memeVec(r, v1.x + v2.x, v1.y + v2.y), msg: trad('C\'est la somme. Une variation est une différence.') }],
      corrige: { termes: [[1, 'v_2'], [-1, 'v_1']] }, explication: vecH('Δv', VERT) + ' = ' + n2() + ' − ' + n1() };
  },
  function echelle() {
    const [a, b] = parmi([[3, 4], [4, 3], [5, 0], [0, 4], [8, 6], [6, 0]]), k = parmi([2, 5, 10, 0.5]), n = Math.hypot(a, b);
    const f = place([{ nom: 'F', x: a * parmi([1, -1]) || 0, y: b * parmi([1, -1]) || 0, coul: ROUGE }])[0];
    return { enonce: trad('Échelle : 1 carreau représente {k} N. Quelle est la valeur de la force {f} ?', { k: fmt(k), f: F(0, ROUGE) }), vecteurs: [f], type: 'saisie', champs: [{ avant: '<i>F</i> =', att: n * k, apres: 'N' }],
      erreurs: [{ si: r => memes(r[0], n), msg: trad('Il manque l\'échelle.') }, { si: r => memes(r[0], (a + b) * k) || memes(r[0], a + b), msg: trad('La longueur de la flèche se calcule avec le théorème de Pythagore.') },
        { si: r => memes(r[0], n / k), msg: trad('Multiplier la longueur par l\'échelle.') }],
      explication: trad('Longueur : {n} carreaux.', { n: fmt(n) }) + ' <i>F</i> = ' + fmt(n) + ' × ' + fmt(k) + ' = ' + fmt(n * k) + ' N' };
  },
  function resultante() {
    const [a, b] = parmi([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]), n = Math.hypot(a, b), e = n > 9 ? 0.5 : 1, sx = parmi([1, -1]), sy = parmi([1, -1]);
    return { enonce: trad('Deux forces perpendiculaires ont pour valeurs {a} N et {b} N. Quelle est la valeur de leur somme {f} ?', { a: a, b: b, f: F(0, VERT) }), decor: 'objet',
      vecteurs: [{ nom: 'F_1', x: sx * a * e, y: 0, ox: 0, oy: 0, coul: BLEU, ancre: true }, { nom: 'F_2', x: 0, y: sy * b * e, ox: 0, oy: 0, coul: ROUGE, ancre: true }], type: 'saisie', champs: [{ avant: '<i>F</i> =', att: n, apres: 'N' }],
      erreurs: [{ si: r => memes(r[0], a + b), msg: trad('Les valeurs ne s\'ajoutent pas : les forces n\'ont pas la même direction.') }, { si: r => memes(r[0], n * n), msg: trad('Il manque la racine carrée.') }],
      corrige: { termes: [[1, 'F_1'], [1, 'F_2']], nom: 'F' }, explication: '<i>F</i> = √(' + a + '² + ' + b + '²) = ' + fmt(n) + ' N' };
  },
  function travail() {
    const f = parmi([10, 20, 40, 50]), d = parmi([2, 3, 4, 5]), t = parmi([0, 60, 60, 90, 120, 180]), s = net(f * d * Math.cos(t * RAD));
    return { enonce: trad('Force : {f} N. Déplacement AB : {d} m. Angle : {t}°. Calculer le travail de la force.', { f: f, d: d, t: t }),
      vecteurs: [{ nom: 'AB', x: 6, y: 0, ox: 0, oy: 0, coul: BLEU, ancre: true }, { nom: 'F', ...polaire(4, t), ox: 0, oy: 0, coul: ROUGE, ancre: true }], arcs: t ? [{ x: 0, y: 0, a: 0, d: t * RAD, txt: t + '°' }] : [], type: 'saisie',
      champs: [{ avant: '<i>W</i> =', att: s, apres: 'J' }],
      erreurs: [{ si: r => memes(r[0], f * d), msg: trad('Il manque le cosinus de l\'angle.') }, { si: r => memes(r[0], -s), msg: trad('Vérifier le signe du cosinus.') }, { si: r => memes(r[0], f * d * Math.cos(t), 0.5), msg: ERR.radian() }],
      explication: '<i>W</i> = <i>F</i> × AB × cos θ = ' + f + ' × ' + d + ' × cos(' + t + '°) = ' + fmt(s) + ' J' };
  }
];

// ══════════════════════════════════════════════════════════════════════
//  Thèmes et séries
// ══════════════════════════════════════════════════════════════════════

const THEMES = [
  { id: 'coordonnees', titre: () => trad('Coordonnées et norme'), niveau: () => trad('Seconde'), modeles: Q_COORD },
  { id: 'somme', titre: () => trad('Somme et différence'), niveau: () => trad('Seconde'), modeles: Q_SOMME },
  { id: 'produit', titre: () => trad('Produit par un nombre, colinéarité'), niveau: () => trad('Seconde'), modeles: Q_PRODUIT },
  { id: 'decomposition', titre: () => trad('Décomposition'), niveau: () => trad('Seconde'), modeles: Q_DECOMP },
  { id: 'angle', titre: () => trad('Angle et projections'), niveau: () => trad('Première'), modeles: Q_ANGLE },
  { id: 'physique', titre: () => trad('Forces et vitesses'), niveau: () => trad('Première'), modeles: Q_PHYSIQUE },
  { id: 'scalaire', titre: () => trad('Produit scalaire'), niveau: () => trad('Première'), modeles: Q_SCALAIRE }
];
const TEST_N = 10;

// Dix questions : tous les modèles du thème reviennent à parts égales, deux
// modèles identiques ne se suivent pas. Mélange : chaque thème au moins une fois.
function tireSerie(idTheme) {
  let plan = [];
  if (idTheme === 'melange') {
    const themes = melange(THEMES).concat(melange(THEMES).slice(0, TEST_N - THEMES.length)), pris = new Set();
    plan = themes.map(t => { const m = melange(t.modeles).find(x => !pris.has(x)); pris.add(m); return { theme: t.id, modele: m }; });
  } else {
    const t = THEMES.find(x => x.id === idTheme);
    while (plan.length < TEST_N) {
      let l = melange(t.modeles);
      if (plan.length && l[0] === plan[plan.length - 1].modele) l = l.slice(1).concat(l[0]);
      plan = plan.concat(l.map(m => ({ theme: t.id, modele: m })));
    }
    plan = plan.slice(0, TEST_N);
  }
  const vus = new Set();
  return plan.map(p => {
    let q;
    for (let i = 0; i < 30; i++) {     // pas deux fois la même question
      q = p.modele();
      const cle = q.enonce + JSON.stringify([q.attendu, (q.champs || []).map(c => c.att), q.type === 'choix' && q.vecteurs]);
      if (!vus.has(cle)) { vus.add(cle); break; }
    }
    q.theme = p.theme;
    return q;
  });
}

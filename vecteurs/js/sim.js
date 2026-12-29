// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  sim.js — État, calcul vectoriel, mise en forme, exemples physiques
//  Chargé en premier (après i18n.js). Ne touche ni au canvas ni au panneau.
// ══════════════════════════════════════════════════════════════════════

'use strict';

// ══════════════════════════════════════════════════════════════════════
//  État
//  Un vecteur : { id, nom, coul, ox, oy, x, y, termes, unite }
//    ox, oy : origine du représentant dessiné ; x, y : coordonnées
//    termes : null pour un vecteur libre, sinon [{ k, id }…] : le vecteur est
//             la somme des k·vecteur(id), recalculée à chaque modification.
//             Les vecteurs utilisés sont toujours avant lui dans la liste.
// ══════════════════════════════════════════════════════════════════════

const COULEURS = ['#2a6aaa', '#c05020', '#2a8a50', '#7a4ab0', '#b03070', '#0f8a92', '#a07810', '#5a6a78'];
const NOMS = ['u', 'v', 'w', 't', 'r', 's', 'p', 'q'];
const NB_MAX = 8;
const COORD_MAX = 100;                 // coordonnée la plus grande acceptée à la saisie
const DEMI_HAUTEUR = 7.5;              // unités visibles au-dessus et au-dessous du centre, à l'ouverture

const sim = {
  vecteurs: [],
  prochainId: 1,
  sel: null,                           // id du vecteur sélectionné
  exemple: '',                         // id de l'exemple physique affiché
  combi: [],                           // combinaison en préparation : [{ k, id }…], sans terme nul
  choix: { a: null, b: null, w: null, u: null, v: null },  // Comparer (a, b), Décomposer (w selon u, v)
  comparer: false, decomposer: false,  // section dépliée : ses tracés sont visibles dans le plan
  cons: null,                          // construction animée : { id, p }, p de 0 à 1
  trace: false,                        // « + Vecteur » enfoncé : le prochain glisser trace un vecteur
  aff: { coord: true, norme: false, angle: false, comp: false, cons: false, points: false, base: false, grille: true, aimant: true },
  vue: { x: 0, y: 0, e: 40 }           // centre de la vue (unités) et échelle (px par unité)
};

let needsDraw = true;
function requestDraw() { needsDraw = true; }

// ══════════════════════════════════════════════════════════════════════
//  Calcul vectoriel
// ══════════════════════════════════════════════════════════════════════

// Supprime les résidus de calcul (0,30000000000000004)
function net(x) { const r = Math.round(x * 1e9) / 1e9; return r === 0 ? 0 : r; }

// Vecteurs de base : utilisables dans les calculs, ni modifiables ni déplaçables
const BASE = [{ id: -1, nom: 'i', x: 1, y: 0, ox: 0, oy: 0, coul: '#2c3e50' }, { id: -2, nom: 'j', x: 0, y: 1, ox: 0, oy: 0, coul: '#2c3e50' }];

function vec(id) { return sim.vecteurs.find(v => v.id === id) || BASE.find(v => v.id === id) || null; }
// i ou j dessiné : case cochée, ou choisi dans la section ouverte (Comparer, Décomposer)
function baseVisible(id) {
  const c = sim.choix;
  return sim.aff.base || (!planTest && ((sim.comparer && (c.a === id || c.b === id)) || (sim.decomposer && (c.u === id || c.v === id || c.w === id))));
}
// Vecteurs proposés par Combiner (Comparer et Décomposer proposent toujours i et j)
function disponibles() { return sim.aff.base ? sim.vecteurs.concat(BASE) : sim.vecteurs; }
function norme(v) { return Math.hypot(v.x, v.y); }
function estNul(v) { return norme(v) < 1e-9; }
function angleDeg(v) { return net(Math.atan2(v.y, v.x) * 180 / Math.PI); }        // -180 < θ <= 180
function scalaire(u, v) { return net(u.x * v.x + u.y * v.y); }
function determinant(u, v) { return net(u.x * v.y - u.y * v.x); }
// Seuil relatif : des vecteurs réglés par norme et angle ont des coordonnées arrondies
function sontColineaires(u, v) { return Math.abs(determinant(u, v)) <= 1e-7 * Math.max(1, norme(u) * norme(v)); }

function combine(termes) {
  let x = 0, y = 0;
  termes.forEach(t => { const v = vec(t.id); if (v) { x += t.k * v.x; y += t.k * v.y; } });
  return { x: net(x), y: net(y) };
}

// w = a·u + b·v ; null si u et v sont colinéaires
function decompose(w, u, v) {
  if (sontColineaires(u, v)) return null;
  const d = u.x * v.y - u.y * v.x;
  return { a: net((w.x * v.y - w.y * v.x) / d), b: net((u.x * w.y - u.y * w.x) / d) };
}

// Met à jour les vecteurs calculés (ordre de la liste : opérandes d'abord)
function recalcule() {
  sim.vecteurs.forEach(v => { if (v.termes) Object.assign(v, combine(v.termes)); });
}

// ══════════════════════════════════════════════════════════════════════
//  Ajout, suppression
// ══════════════════════════════════════════════════════════════════════

function nomLibre(souhaite) {
  const pris = n => sim.vecteurs.some(v => v.nom === n);
  if (souhaite && !pris(souhaite)) return souhaite;
  return NOMS.find(n => !pris(n)) || 'u';
}
// Nom tapé par l'utilisateur : « F1 » devient « F_1 » (indice). null si refusé.
function nomSaisi(txt, id) {
  const m = /^(\p{L}{1,3})_?(\d{1,2})$/u.exec(txt.trim()) || /^(\p{L}{1,2})_(\p{L})$/u.exec(txt.trim()) || /^(\p{L}{1,3})()$/u.exec(txt.trim());
  if (!m || m[1].length + m[2].length > 3) return null;
  const n = m[1] + (m[2] ? '_' + m[2] : '');
  return n === 'i' || n === 'j' || sim.vecteurs.some(v => v.nom === n && v.id !== id) ? null : n;
}
function couleurLibre() {
  return COULEURS.find(c => !sim.vecteurs.some(v => v.coul === c)) || COULEURS[0];
}

function ajoute(o) {
  if (sim.vecteurs.length >= NB_MAX) return null;
  const v = { id: sim.prochainId++, nom: nomLibre(o.nom), coul: o.coul || couleurLibre(), ox: net(o.ox || 0), oy: net(o.oy || 0),
    x: net(o.x || 0), y: net(o.y || 0), termes: o.termes || null, unite: o.unite || '' };
  sim.vecteurs.push(v);
  recalcule();
  return v;
}

// Les vecteurs calculés à partir du vecteur supprimé gardent leur valeur et
// deviennent libres.
function supprime(id) {
  sim.vecteurs = sim.vecteurs.filter(v => v.id !== id);
  sim.vecteurs.forEach(v => { if (v.termes && v.termes.some(t => t.id === id)) v.termes = null; });
  if (sim.sel === id) sim.sel = null;
  sim.combi = sim.combi.filter(t => t.id !== id);
  if (sim.cons && !(vec(sim.cons.id) && vec(sim.cons.id).termes)) sim.cons = null;
}

// ══════════════════════════════════════════════════════════════════════
//  Annuler
// ══════════════════════════════════════════════════════════════════════

const historique = [];
function photo() {
  return JSON.stringify({ vecteurs: sim.vecteurs, prochainId: sim.prochainId, sel: sim.sel, exemple: sim.exemple,
    cons: sim.cons && { id: sim.cons.id, p: 1 } });
}
// À appeler avant une modification, avec l'état d'avant
function memorise(etat) {
  const p = etat || photo();
  if (historique[historique.length - 1] === p) return;
  historique.push(p);
  if (historique.length > 60) historique.shift();
}
function restaure(p) { Object.assign(sim, JSON.parse(p)); }

// ══════════════════════════════════════════════════════════════════════
//  Mise en forme
// ══════════════════════════════════════════════════════════════════════

const MOINS = '\u2212';

// Nombre à deux décimales au plus, sans zéro inutile
function fmt(x) {
  const s = I18n.decimal(String(+Math.abs(x).toFixed(2)));
  return (x < 0 && s !== '0' ? MOINS : '') + s;
}
// « = 5 » ou « ≈ 3,16 »
function egal(x) { return (Math.abs(x - +x.toFixed(2)) < 1e-7 ? '= ' : '≈ ') + fmt(x); }

// Lit « 2,5 », « −3 », « 3/4 » ; NaN sinon
function lit(txt) {
  const s = String(txt).replace(/\s/g, '').replace(',', '.').replace(/[\u2212\u2013]/g, '-');
  const f = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s);
  if (f) return +f[2] ? f[1] / f[2] : NaN;
  return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
}

// Nom « v_1 » : base et indice
function decoupeNom(nom) { const i = nom.indexOf('_'); return i < 0 ? [nom, ''] : [nom.slice(0, i), nom.slice(i + 1)]; }

// Nom surmonté d'une flèche, en HTML
function vecH(nom, coul) {
  const [b, i] = decoupeNom(nom);
  return '<span class="vec"' + (coul ? ' style="color:' + coul + '"' : '') + '><span class="vec-f">' + b + '</span>' +
    (i ? '<sub>' + i + '</sub>' : '') + '</span>';
}
function normeH(nom, coul) { return '‖' + vecH(nom, coul) + '‖'; }

// Coefficient devant un vecteur : 1 → «  », -1 → « − », 2 → « 2 »
function coefTxt(k) { return k === 1 ? '' : k === -1 ? MOINS : fmt(k); }

// Expression « 2u − v » en HTML. liste : [{ k, nom, coul }…] ; classe :
// chaque terme est entouré d'un <span> de cette classe
function expressionH(liste, classe) {
  liste = liste.filter(t => t.k);
  if (!liste.length) return vecH('0');
  return liste.map((t, i) => {
    const signe = i === 0 ? '' : t.k < 0 ? MOINS + ' ' : '+ ', h = signe + coefTxt(i === 0 ? t.k : Math.abs(t.k)) + vecH(t.nom, t.coul);
    return (i ? ' ' : '') + (classe ? '<span class="' + classe + '">' + h + '</span>' : h);
  }).join('');
}
function termesNommes(termes) {
  return termes.map(t => { const v = vec(t.id); return { k: t.k, nom: v.nom, coul: v.coul }; });
}

// Coordonnées en colonne, en HTML
function colonneH(x, y) {
  return '<span class="col"><span>' + (typeof x === 'number' ? fmt(x) : x) + '</span><span>' + (typeof y === 'number' ? fmt(y) : y) + '</span></span>';
}
function pointTxt(nom, x, y) { return nom + '(' + fmt(x) + trad(' ;') + ' ' + fmt(y) + ')'; }

// ══════════════════════════════════════════════════════════════════════
//  Exemples physiques
//  decor : dessin de fond (plan.js) ; prepare : combinaison réglée
//  d'avance dans « Combiner », à tracer d'un clic ; comparer : couple comparé ; resultat : nom
//  donné au vecteur créé. Coordonnées choisies pour tomber sur la grille.
// ══════════════════════════════════════════════════════════════════════

const EXEMPLES = {
  fils: {
    decor: 'fils', unite: 'N', resultat: 'F',
    // Poids compensé par deux tensions symétriques : T1 + T2 = -P
    vecteurs: [{ nom: 'P', x: 0, y: -6, coul: '#2a8a50' }, { nom: 'T_1', x: -4, y: 3, coul: '#2a6aaa' }, { nom: 'T_2', x: 4, y: 3, coul: '#c05020' }],
    prepare: [[1, 'T_1'], [1, 'T_2']]
  },
  plan: {
    decor: 'plan', unite: 'N', resultat: 'F',
    // Pente 3/4 : R et f tombent sur des dixièmes, et R + f = -P
    vecteurs: [{ nom: 'P', x: 0, y: -5, coul: '#2a8a50' }, { nom: 'R', x: -2.4, y: 3.2, coul: '#2a6aaa' }, { nom: 'f', x: 2.4, y: 1.8, coul: '#c05020' }],
    prepare: [[1, 'P'], [1, 'R'], [1, 'f']]
  },
  vitesse: {
    decor: 'virage', unite: 'm/s', resultat: 'Δv',
    // Même valeur (5 m/s) aux deux points : seule la direction change
    vecteurs: [{ nom: 'v_1', x: 4, y: 3, ox: -5, oy: 1, coul: '#2a6aaa' }, { nom: 'v_2', x: 4, y: -3, ox: 1, oy: 1, coul: '#c05020' }],
    prepare: [[1, 'v_2'], [-1, 'v_1']]
  },
  riviere: {
    decor: 'riviere', unite: 'm/s', resultat: 'v',
    vecteurs: [{ nom: 'v_b', x: 0, y: 4, ox: -2, oy: -4, coul: '#2a6aaa' }, { nom: 'v_c', x: 3, y: 0, ox: -2, oy: -4, coul: '#c05020' }],
    prepare: [[1, 'v_b'], [1, 'v_c']]
  },
  travail: {
    decor: 'sol', unite: 'N', resultat: 'F',
    vecteurs: [{ nom: 'F', x: 4, y: 3, ox: -4, oy: 0, coul: '#c05020' }, { nom: 'AB', x: 7, y: 0, ox: -4, oy: 0, coul: '#2a6aaa', unite: 'm' }],
    comparer: ['AB', 'F']
  }
};

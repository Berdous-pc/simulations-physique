// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  sim.js — État global, calcul des tirs, échelle de la vue
//  Chargé en PREMIER (scope global, pas de modules ES).
//
//  Repère : centre de la Terre en (0, 0), montagne sur l'axe +y, tir vers
//  +x. Longueurs en km, durées en s, vitesses en km/s.
//  Seule force : l'attraction gravitationnelle de la Terre. Ni atmosphère
//  ni rotation de la Terre.
// ══════════════════════════════════════════════════════════════════════

'use strict';

var R_TERRE = 6371;       // rayon de la Terre (km)
var MU = 398600.4;        // G·M de la Terre (km³/s²)
var R_LIBRE = 120 * R_TERRE;   // au-delà, un boulet qui ne revient pas n'est plus suivi

// Réglages du tir : valeurs d'ouverture et bornes
var REGLAGES = {
  H:     { defaut: 10,  min: 0, max: 1000 },   // km
  alpha: { defaut: 0,   min: 0, max: 90 },     // degrés au-dessus de l'horizontale
  v0:    { defaut: 0.3, min: 0, max: 12 }      // km/s
};

// Crans de la vitesse d'animation (secondes simulées par seconde réelle) :
// une chute dure quelques minutes, une orbite basse 1 h 30, une orbite
// allongée plus de 10 h, et près de 4 jours à 11 km/s.
var VITESSES = [
  { v: 10,   label: trad('10 s/s') },
  { v: 60,   label: trad('1 min/s') },
  { v: 300,  label: trad('5 min/s') },
  { v: 1800, label: trad('30 min/s') },
  { v: 10800, label: trad('3 h/s') },
  { v: 43200, label: trad('12 h/s') }
];

var sim = {
  H: 10, alpha: 0, v0: 0.3,
  zoom: 1,                // 0 (vue la plus large) à 1 (au ras du sol), échelle logarithmique
  centre: 'canon',        // la vue suit 'canon' ou 'boulet'
  speedIdx: 1,
  t: 0,                   // durée écoulée depuis le tir (s)
  play: false,
  fini: false,            // boulet au sol, ou trop loin pour être suivi
  tir: null,              // tir en cours, calculé par calculeTir()
  anciens: [],            // tirs précédents : { tir, t, couleur }
  reperes: false,         // vitesses repères sous le curseur de v0
  vecV: false, vecA: false, vecF: false
};

var NB_ANCIENS_MAX = 12;

// ══════════════════════════════════════════════════════════════════════
//  Montagne : flancs un peu creusés, à la même échelle que la Terre
// ══════════════════════════════════════════════════════════════════════

// Demi-largeur (km, mesurée le long du sol) de la montagne à l'altitude z.
var FLANC = 1.35;
function demiBase(H) { return 0.36 * H; }
function demiLargeur(z, H) { return demiBase(H) * Math.pow(1 - z / H, FLANC); }

// Altitude (km) du relief à la distance s du pied de l'axe, le long du sol.
function relief(s, H) {
  s = Math.abs(s);
  var b = demiBase(H);
  if (!(H > 0) || s >= b) return 0;
  return H * (1 - Math.pow(s / b, 1 / FLANC));
}

// ══════════════════════════════════════════════════════════════════════
//  Mouvement dans le champ de gravitation : solution exacte
//
//  La position s'écrit avec l'anomalie universelle χ, qui convient à tous
//  les cas : ellipse, parabole, hyperbole et tir vertical. La date t(χ) est
//  explicite, et une orbite fermée se referme exactement, sans dérive.
// ══════════════════════════════════════════════════════════════════════

// Fonctions de Stumpff C(z) et S(z).
function stumpff(z) {
  if (Math.abs(z) < 0.1) {          // développement : évite 0/0 près de z = 0
    var C = 0, S = 0, c = 1 / 2, s = 1 / 6;
    for (var k = 1; k < 8; k++) {
      C += c; S += s;
      c *= -z / ((2 * k + 1) * (2 * k + 2));
      s *= -z / ((2 * k + 2) * (2 * k + 3));
    }
    return { C: C, S: S };
  }
  var q = Math.sqrt(Math.abs(z));
  return z > 0
    ? { C: (1 - Math.cos(q)) / z, S: (q - Math.sin(q)) / (q * q * q) }
    : { C: (1 - Math.cosh(q)) / z, S: (Math.sinh(q) - q) / (q * q * q) };
}

// Date et position pour une anomalie χ, à partir des conditions initiales c.
function etatChi(c, chi) {
  var z = c.inv * chi * chi, st = stumpff(z), rm = Math.sqrt(MU);
  var t = (c.rv / rm * chi * chi * st.C + (1 - c.inv * c.r0) * chi * chi * chi * st.S + c.r0 * chi) / rm;
  var f = 1 - chi * chi / c.r0 * st.C;
  var g = t - chi * chi * chi / rm * st.S;
  var x = g * c.vx, y = f * c.r0 + g * c.vy, r = Math.hypot(x, y);
  var fp = rm / (r * c.r0) * chi * (z * st.S - 1);
  var gp = 1 - chi * chi / r * st.C;
  return { t: t, x: x, y: y, r: r, vx: gp * c.vx, vy: fp * c.r0 + gp * c.vy };
}

// Hauteur (km) au-dessus du sol ou du flanc de la montagne.
function hauteurLibre(e, H) {
  return e.r - R_TERRE - relief(Math.atan2(e.x, e.y) * R_TERRE, H);
}

// Calcule un tir complet : points de la trajectoire jusqu'au sol, jusqu'à la
// fin du premier tour, ou jusqu'à R_LIBRE. Le boulet ne heurte pas le canon.
//   type : 'sol' (retombe), 'orbite' (fait le tour), 'libre' (s'éloigne)
function calculeTir(H, alpha, v0) {
  var a = alpha * Math.PI / 180, r0 = R_TERRE + H;
  var c = { r0: r0, vx: v0 * Math.cos(a), vy: v0 * Math.sin(a) };
  c.rv = r0 * c.vy;
  c.inv = 2 / r0 - v0 * v0 / MU;      // inverse du demi-grand axe
  var tir = { H: H, alpha: alpha, v0: v0, c: c, chi: [0], T: [0], X: [0], Y: [r0], L: [0], type: 'libre', periode: Infinity };
  var chiMax = c.inv > 1e-9 ? 2 * Math.PI / Math.sqrt(c.inv) : Infinity;
  var TOL = 1e-6, chi = 0, pas = 1e-5, r = r0;

  // L : longueur parcourue (km), pour des pointillés qui ne glissent pas
  function ajoute(k, e) {
    var i = tir.X.length - 1;
    tir.L.push(tir.L[i] + Math.hypot(e.x - tir.X[i], e.y - tir.Y[i]));
    tir.chi.push(k); tir.T.push(e.t); tir.X.push(e.x); tir.Y.push(e.y);
  }

  for (var n = 0; n < 60000; n++) {
    // Pas minuscule au départ (tirs très courts), puis proportionnel à √r
    pas = Math.min(pas * 1.03, 0.004 * Math.sqrt(r));
    var k = Math.min(chi + pas, chiMax), e = etatChi(c, k);
    if (k < chiMax && hauteurLibre(e, H) < -TOL) {
      var bas = chi, haut = k;        // dichotomie sur le point de chute
      for (var i = 0; i < 50; i++) {
        var m = (bas + haut) / 2;
        if (hauteurLibre(etatChi(c, m), H) < -TOL) haut = m; else bas = m;
      }
      ajoute(bas, etatChi(c, bas));
      tir.type = 'sol';
      break;
    }
    ajoute(k, e);
    if (k >= chiMax) { tir.type = 'orbite'; tir.periode = e.t; break; }
    if (e.r > R_LIBRE && c.inv <= 1e-9) break;
    chi = k; r = e.r;
  }
  tir.tFin = tir.type === 'orbite' ? Infinity : tir.T[tir.T.length - 1];
  return tir;
}

// Vitesses repères (km/s) pour une hauteur et un angle donnés, arrondies
// juste au-dessus du seuil : à la valeur rendue, l'effet a bien lieu.
//   liberation : v² = 2µ/r₀, quel que soit l'angle
//   orbite     : le point le plus bas de l'orbite frôle le sol (conservation
//                de l'énergie et du moment cinétique) ; null si aucune
//                vitesse ne donne d'orbite avec cet angle
function vitessesReperes(H, alpha) {
  function auDessus(v) { return Math.ceil(v * 100 + 1e-6) / 100; }
  var r0 = R_TERRE + H, lib = Math.sqrt(2 * MU / r0), orb = null;
  var q = r0 * Math.cos(alpha * Math.PI / 180) / R_TERRE;
  if (H === 0) { if (alpha === 0) orb = Math.sqrt(MU / R_TERRE); }
  else if (q > 1) orb = Math.sqrt(2 * MU * (1 / R_TERRE - 1 / r0) / (q * q - 1));
  if (orb !== null) { orb = auDessus(orb); if (orb >= lib) orb = null; }
  return { orbite: orb, liberation: auDessus(lib) };
}

// Indice du dernier point calculé avant la date t.
function indiceA(tir, t) {
  var a = 0, b = tir.T.length - 1;
  while (b - a > 1) { var m = (a + b) >> 1; if (tir.T[m] <= t) a = m; else b = m; }
  return a;
}

// Position et vitesse du boulet à la date t.
function etatA(tir, t) {
  if (tir.type === 'orbite') t = t % tir.periode;
  t = Math.max(0, Math.min(t, tir.T[tir.T.length - 1]));
  var i = indiceA(tir, t), bas = tir.chi[i], haut = tir.chi[Math.min(i + 1, tir.chi.length - 1)];
  var ta = tir.T[i], tb = tir.T[Math.min(i + 1, tir.T.length - 1)];
  var chi = tb > ta ? bas + (haut - bas) * (t - ta) / (tb - ta) : bas;
  // Newton : la dérivée de t par rapport à χ vaut r/√µ
  for (var k = 0; k < 4; k++) {
    var e = etatChi(tir.c, chi);
    chi -= (e.t - t) * Math.sqrt(MU) / e.r;
    chi = Math.max(bas, Math.min(haut, chi));
  }
  return etatChi(tir.c, chi);
}

// Accélération (km/s²) à la distance r du centre de la Terre.
function accel(r) { return MU / (r * r); }

// ══════════════════════════════════════════════════════════════════════
//  Vue : du ras du sol à la Terre entière
// ══════════════════════════════════════════════════════════════════════

// Vue la plus large : diamètre de la Terre / hauteur de la zone. Assez petit
// pour voir revenir un boulet tiré à 11 km/s, qui s'éloigne à 31 rayons terrestres.
var D_MIN = 0.02;
var ZOOM_OUVERTURE = 1;   // vue d'ouverture : au ras du sol
var KM_MIN = 40;          // vue la plus serrée : hauteur de la zone, en km

function _lisse(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

// Échelle s (px/km), et place à l'écran du pied de la montagne (xc, yPied).
// Vue Boulet : le boulet est au centre de l'écran, sans rotation de la vue.
// Vue Canon : la montagne reste au milieu de la largeur. Vue large : elle est en haut, pour laisser voir
// la Terre et les orbites dessous. Vue serrée : le sol est vers le bas,
// et le canon reste toujours visible.
function calculeVue(W, Hpx) {
  var base = Math.min(Hpx, W * 0.95);
  var dMax = 2 * R_TERRE / KM_MIN;
  var d = D_MIN * Math.pow(dMax / D_MIN, sim.zoom);
  var s = d * base / (2 * R_TERRE);
  if (sim.centre === 'boulet') {
    var e = etatA(sim.tir, sim.t);
    return { s: s, d: d, xc: W / 2 - e.x * s, yPied: Hpx / 2 + (e.y - R_TERRE) * s, W: W, H: Hpx };
  }
  var u = _lisse(Math.log(d / 0.65) / Math.log(12 / 0.65));
  var pied = Hpx * (0.19 + 0.55 * u);
  var haut = Hpx * (0.09 + 0.25 * u);           // place gardée au-dessus du canon
  return { s: s, d: d, xc: W / 2, yPied: Math.max(pied, haut + sim.H * s), W: W, H: Hpx };
}
function zoomPour(d) { return Math.log(d / D_MIN) / Math.log(2 * R_TERRE / KM_MIN / D_MIN); }

// ══════════════════════════════════════════════════════════════════════
//  Outils
// ══════════════════════════════════════════════════════════════════════

// Nombre écrit sans zéros inutiles : 7,5 ; 500
function fmtNombre(x) { return I18n.decimal(String(+x.toFixed(3))); }
// Distance (km) arrondie, milliers séparés : 250 000 en français, 250,000 en anglais
function fmtDistance(x) {
  var p = x < 1e5 ? 10 : 1000;
  return String(Math.round(x / p) * p).replace(/\B(?=(\d{3})+$)/g, I18n.langue === 'fr' ? '\u202f' : ',');
}
function parseSaisie(txt) { return parseFloat(String(txt).replace(',', '.').replace('−', '-')); }

var needsDraw = true;
function requestDraw() { needsDraw = true; }

function sizeCanvas(canvas) {
  var dpr = window.devicePixelRatio || 1;
  var w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
}

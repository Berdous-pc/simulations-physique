// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  sim.js — État et modèle de l'onglet Principe (vue de profil, 1D)
//  Chargé en PREMIER. Tout est analytique : la scène entière se déduit
//  de la date t, ce qui permet de parcourir le temps dans les deux sens.
//  L'eau est plate à t = 0 : l'émetteur se met alors à osciller, et l'on suit
//  le front de l'onde (émis à t = 0) et le début du motif 2 (émis à t = T_E).
//  Unités : centimètres, secondes, hertz.
// ══════════════════════════════════════════════════════════════════════

'use strict';

// ── Constantes de la scène ────────────────────────────────────────────
var V_ONDE      = 20;    // célérité de l'onde (cm/s), fixe
var SCENE_L     = 120;   // largeur de la scène (cm)
var X_RECEPTEUR = 108;   // abscisse du récepteur fixe (cm)
var X_E0_APPROCHE = 14; // abscisse de l'émetteur à t = 0 quand il se rapproche : tout à gauche
var D_ELOIGNE  = 1.5;   // quand il s'éloigne, il part à 1,5 λ_E du récepteur (T_E < t₁ : l'ordre des étapes tient)
var MARGE_BORD = 5;     // l'émetteur s'arrête à 5 cm du bord gauche (cm)
var MARGE_R    = 8;     // … ou à 8 cm du récepteur (cm)
var N_RECEP    = 6;     // débuts de motif reçus avant la fin de l'animation (au plus)
var SON_CONTRASTE = 0.9;  // mode Son : 2π·a/λ dans la zone la plus serrée (< 1 : les particules ne se doublent pas)
var VE_MAX      = 10;    // vitesse maximale de l'émetteur (cm/s) — synchronisé avec index.html
var X_E0_LIBRE_ELOIGNE = 78; // mode Libre : départ quand l'émetteur s'éloigne (cm)
var X_LIBRE_MIN = -2;    // mode Libre : l'émetteur a quitté l'écran (cm)
var X_LIBRE_MAX = X_RECEPTEUR - 1; // mode Libre : l'émetteur a atteint le récepteur (cm)
var T_LIBRE_MIN = 20;    // mode Libre, émetteur immobile : échelle de temps de départ (s), doublée au besoin
var T_FIN_MARGE = 0.3;   // l'animation se poursuit 0,3 T_E après la dernière réception
// ── État ──────────────────────────────────────────────────────────────
var simD = {
  mode: 'libre',     // 'libre' : une seule bande ; 'demo' : témoin + émetteur mobile, étapes
  trajet: [],        // mode Libre : mouvement de l'émetteur, par tronçons (voir trajSeg)
  t: 0,              // date courante (s)
  lecture: false,    // animation en cours
  cible: -1,         // indice de l'instant clé où s'arrêter (-1 : fin de l'animation)
  vitesse: 0.5,      // facteur de vitesse de l'animation
  sens: 1,           // +1 : l'émetteur se rapproche du récepteur ; -1 : il s'éloigne
  vE: 0,             // vitesse de l'émetteur (cm/s), toujours positive
  fE: 1,             // fréquence d'émission (Hz)
  rendu: 'son',      // 'son' : membrane et particules ; 'vague' : surface de l'eau (même modèle)
  showCotes: false,  // cotes λ_E, λ_R et v_E·T_E sur la scène
  showFrise: false,  // frise du temps sous la scène
  showLiens: false,  // frise : trait reliant chaque émission à sa réception
  showDemo: false    // démonstration écrite sous la scène
};

// ══════════════════════════════════════════════════════════════════════
//  Grandeurs dérivées
// ══════════════════════════════════════════════════════════════════════

function dopTE()      { return 1 / simD.fE; }                        // période d'émission
function dopVEs()     { return simD.sens * simD.vE; }                // vitesse algébrique (+ vers R)
function dopLambda()  { return V_ONDE * dopTE(); }                   // λ_E = c·T_E
function dopLambdaP() { return (V_ONDE - dopVEs()) * dopTE(); }      // λ_R = (c ∓ v_E)·T_E
function dopTR()      { return dopLambdaP() / V_ONDE; }              // période reçue
function dopFR()      { return 1 / dopTR(); }                        // fréquence reçue

// Abscisse de l'émetteur à t = 0 : loin du récepteur quand il s'en rapproche,
// près de lui quand il s'en éloigne, pour que plusieurs motifs soient reçus.
function dopXE0() {
  if (simD.mode === 'libre' && simD.sens < 0) return X_E0_LIBRE_ELOIGNE;
  return simD.sens > 0 ? X_E0_APPROCHE : X_RECEPTEUR - D_ELOIGNE * dopLambda();
}
function dopXE(t) { return dopXE0() + dopVEs() * t; }

// Instants clés : émission du front, émission du début du motif 2, réception du front,
// réception du début du motif 2, fin de l'animation (dernière étape : la lecture va au bout)
function dopT1()   { return (X_RECEPTEUR - dopXE0()) / V_ONDE; }
function dopT2()   { return dopT1() + dopTR(); }
// Date à laquelle l'émetteur atteint sa butée (bord gauche ou abords du récepteur)
function dopTLimite() {
  if (simD.vE <= 0) return Infinity;
  return (simD.sens > 0 ? X_RECEPTEUR - MARGE_R - dopXE0() : dopXE0() - MARGE_BORD) / simD.vE;
}
// Nombre de débuts de motif reçus pendant l'animation : N_RECEP, moins si
// l'émetteur atteint sa butée avant (jamais moins de 2 : la démonstration en demande deux)
function dopNRecep() {
  var lim = dopTLimite() - T_FIN_MARGE * dopTE();
  var n = Math.floor((lim - dopT1()) / dopTR() + 1e-9) + 1;
  return Math.max(2, Math.min(N_RECEP, n));
}
function dopTFin() {
  if (simD.mode === 'libre') return libreTFin();
  return dopT1() + (dopNRecep() - 1) * dopTR() + T_FIN_MARGE * dopTE();
}
function dopCles() {
  if (simD.mode === 'libre') return [0, dopTFin()];
  return [0, dopTE(), dopT1(), dopT2(), dopTFin()];
}

// Indice de l'instant clé égal à t (à 1e-6 près), ou -1
function dopIndiceCle(t) {
  var c = dopCles();
  for (var i = 0; i < c.length; i++) if (Math.abs(t - c[i]) < 1e-6) return i;
  return -1;
}

// ══════════════════════════════════════════════════════════════════════
//  Champ de l'onde (eau plate à t = 0, puis l'émetteur oscille)
// ══════════════════════════════════════════════════════════════════════

// Un « trajet » décrit un émetteur : une liste de tronçons à vitesse et fréquence
// constantes. Un seul tronçon en mode Démonstration ; en mode Libre, un de plus à
// chaque réglage modifié en cours de route, pour que l'onde déjà émise ne change
// pas et que l'on puisse toujours parcourir le temps dans les deux sens.
// Tronçon : { t, x : date et abscisse de départ ; v : vitesse algébrique ;
//   f : fréquence ; n : nombre de périodes émises avant lui ;
//   a0, a : amplitude du mode Son au départ, puis visée (cm) }

function trajSimple(vE) {
  var a = dopAmplitudeSon();
  return [{ t: 0, x: dopXE0(), v: vE, f: simD.fE, n: 0, a0: a, a: a }];
}

// Tronçon en cours à la date t
function trajSeg(tr, t) {
  for (var i = tr.length - 1; i > 0; i--) if (tr[i].t <= t + 1e-9) return tr[i];
  return tr[0];
}
function trajX(tr, t) { var s = trajSeg(tr, t); return s.x + s.v * (t - s.t); }
// Nombre de périodes émises à la date t
function trajCycles(tr, t) { var s = trajSeg(tr, t); return s.n + s.f * (t - s.t); }
// Élongation normalisée de l'émetteur (entre −1 et 1), nulle avant t = 0. Il part
// de l'altitude 0 en montant, et y repasse en montant à chaque début de motif.
function trajElong(tr, t) { return t > 0 ? Math.sin(2 * Math.PI * trajCycles(tr, t)) : 0; }
// Déplacement de la membrane (cm), mode Son : l'amplitude passe en douceur d'un tronçon à l'autre
function trajDepl(tr, t) {
  if (t <= 0) return 0;
  var s = trajSeg(tr, t);
  return (s.a + (s.a0 - s.a) * Math.exp(-(t - s.t) / 0.25)) * Math.sin(2 * Math.PI * (s.n + s.f * (t - s.t)));
}
// Date du début du motif n° k + 1 (k = 0 : départ du front)
function trajDateMotif(tr, k) {
  var i = tr.length - 1;
  while (i > 0 && tr[i].n > k + 1e-9) i--;
  return tr[i].t + (k - tr[i].n) / tr[i].f;
}
// Date d'émission de ce qui se trouve en x à la date t (négative : l'onde n'y
// est pas encore arrivée).
// Devant l'émetteur (côté R) : x − x_E(te) = c·(t − te) ;
// derrière : x_E(te) − x = c·(t − te).
function trajDateEmission(tr, x, t) {
  var devant = x >= trajX(tr, t), te = 0;
  for (var i = tr.length - 1; i >= 0; i--) {
    var s = tr[i];
    if (s.t > t + 1e-9) continue;
    te = devant ? s.t + (V_ONDE * (t - s.t) - (x - s.x)) / (V_ONDE - s.v)
                : s.t + (V_ONDE * (t - s.t) + (x - s.x)) / (V_ONDE + s.v);
    if (te >= s.t) break;
  }
  return te;
}
// Date de réception par R du début du motif n° k + 1
function trajDateRecep(tr, k) {
  var tk = trajDateMotif(tr, k);
  return tk + (X_RECEPTEUR - trajX(tr, tk)) / V_ONDE;
}

// ── Mode Libre ────────────────────────────────────────────────────────

// Nouveau départ avec les réglages courants
function libreDepart() {
  simD.t = 0;
  simD.trajet = trajSimple(dopVEs());
}

// Les réglages courants s'appliquent à partir de la date courante ; ce qui avait
// été joué au-delà (retour en arrière) est oublié.
function libreNouveauTroncon() {
  var t = simD.t, tr = simD.trajet;
  if (t <= 1e-9) { libreDepart(); return; }
  var s = trajSeg(tr, t);
  var seg = {
    t: t, x: trajX(tr, t), v: dopVEs(), f: simD.fE, n: trajCycles(tr, t),
    a0: s.a + (s.a0 - s.a) * Math.exp(-(t - s.t) / 0.25), a: dopAmplitudeSon()
  };
  simD.trajet = tr.filter(function (q) { return q.t < t - 1e-9; });
  simD.trajet.push(seg);
}

// Fin : l'émetteur atteint le récepteur ou quitte l'écran. Immobile, il n'y en a
// pas : la durée affichée double chaque fois qu'elle est dépassée.
function libreTFin() {
  var s = simD.trajet[simD.trajet.length - 1];
  if (s.v > 0) return s.t + Math.max(0, X_LIBRE_MAX - s.x) / s.v;
  if (s.v < 0) return s.t + Math.max(0, s.x - X_LIBRE_MIN) / -s.v;
  var d = T_LIBRE_MIN;
  while (d <= simD.t) d *= 2;
  return d;
}

// Mode Son : amplitude a (cm) du mouvement de la membrane et des particules.
// Réglée sur la plus petite longueur d'onde de la scène, λ_E − v_E·T_E (du côté
// vers lequel va l'émetteur). Commune aux deux bandes : c'est le même émetteur.
// En mode Libre elle ne dépend pas de la vitesse, qui peut changer en route.
function dopAmplitudeSon() {
  return SON_CONTRASTE * (V_ONDE - (simD.mode === 'libre' ? VE_MAX : simD.vE)) * dopTE() / (2 * Math.PI);
}

// Abscisse à la date t du début du motif n + 1 émis vers le récepteur (n = 0 :
// front de l'onde, n = 1 : début du motif 2) ; null tant qu'il n'est pas émis.
function dopXRepere(n, t) {
  var te = n * dopTE();
  if (t < te - 1e-9) return null;
  return dopXE(te) + V_ONDE * (t - te);
}

// ══════════════════════════════════════════════════════════════════════
//  Utilitaires
// ══════════════════════════════════════════════════════════════════════

// Nombre à la française (virgule décimale) : pour tout nombre affiché à l'élève
function fmtFR(v, decimales) {
  return v.toFixed(decimales).replace('.', I18n.virgule).replace('-', '−');
}

function borner(v, a, b) { return v < a ? a : (v > b ? b : v); }

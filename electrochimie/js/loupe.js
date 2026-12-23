// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  loupe.js — Onglet Oxydoréduction : modèle microscopique scénarisé
//  Dépend de sim.js et becher.js (disposition, position de la lame).
//
//  La loupe grossit la surface de la lame plongée. Elle déroule un CYCLE
//  toujours identique, pour que l'élève sache où regarder :
//
//    1. approche    : l'ion oxydant (Cu²⁺), un ion de la solution, mis en
//                     avant, vient se coller contre la lame (Zn) ou contre
//                     un grain du dépôt (Cu) ;
//    2. contact     : l'ion et l'atome qui va s'oxyder sont signalés ;
//    3. transfert   : les électrons (visibles sur option) vont de l'atome
//                     à l'ion à travers le métal : en ligne droite s'il le
//                     touche, sinon par la lame puis d'atome en atome dans
//                     le dépôt (lame et dépôt sont conducteurs) ;
//    4. transformation : Cu²⁺ devient Cu, Zn devient Zn²⁺, sur place ;
//    5. départ      : Zn²⁺ s'écarte de la lame en ligne droite, derrière
//                     le dépôt (la scène est la projection d'un volume), et
//                     rejoint les ions de la solution (comme dans l'onglet
//                     Pile) ; l'atome Cu reste là où l'ion s'est collé
//                     (dépôt hors grille).
//
//  Un cycle correspond à l'équation de la réaction. Les ions se posent
//  sur des SITES tirés au hasard parmi les places libres de la surface
//  métallique : contre la lame (nouveau grain) ou contre le dépôt (le
//  grain grossit), sans préférence ; les ions d'un même cycle restent
//  limitrophes (ou entourent une excroissance). Les atomes de la lame les
//  plus proches des ions s'oxydent. Le dépôt, poreux, laisse les ions
//  passer derrière lui pour atteindre la lame.
//
//  Le dépôt pousse ainsi en GRUMEAUX. La lame se ronge de façon
//  irrégulière (creux bornés en profondeur). Un amas tient tant qu'il touche un atome de la lame :
//  quand ceux qui le retenaient se sont oxydés, il est DÉCHAUSSÉ ; trop
//  lourd pour ses accroches, il casse et son morceau externe part. Il
//  tombe alors dans le liquide (vitesse limite, légère dérive, rotation
//  lente) jusqu'à sortir par le bas de la loupe. Quand la couche externe
//  est entièrement rongée, la vue suit la lame.
//
//  Le cycle suivant commence dès le départ du précédent : au plus deux
//  cycles visibles, légèrement décalés. Sans transformation possible,
//  l'ion touche la lame puis retourne dans la solution sans échange. Quelques ions estompés
//  flottent en fond pour rappeler la solution.
//
//  Coordonnées : en « cases » (côté d'un atome), origine au coin haut
//  gauche du carré circonscrit à la loupe. Réseau de la lame
//  `loupe.grille[r][c]` : '' vide, 'M' atome de la lame, 'O' atome engagé
//  dans un cycle. Le dépôt n'est pas sur la grille : `loupe.depots` garde
//  la position exacte de chaque atome déposé.
// ══════════════════════════════════════════════════════════════════════

'use strict';

// ── Géométrie (en cases) ──────────────────────────────────────────────
var NR = 11, NC = 11;            // lignes, colonnes du réseau
var RC = 5.5;                    // rayon de la loupe
var CU = 5.5, CV = 5.5;          // centre de la loupe
var COL_INIT = 4;                // colonnes de métal au départ
var U_COULOIR = 7.7;             // abscisse au-delà de laquelle la solution reste libre de dépôt
var U_MAX_DEPOT = U_COULOIR - 1.4; // le dépôt ne pousse pas jusqu'au couloir

// ── Tailles des particules (en cases) ─────────────────────────────────
// L'ion métallique est plus petit que l'atome (il a perdu ses électrons
// les plus externes) : différence volontairement visible.
var R_ATOME = 0.47, R_ION = 0.37, R_ANION = 0.42, R_ELECTRON = 0.17;
var DIST_CONTACT = R_ATOME + R_ION;   // ion collé contre un atome
var ESPACE_IONS = 0.9;                // écart vertical entre ions côte à côte

// ── Ions de fond (estompés, ne participent pas aux cycles) ────────────
// Leur nombre suit l'avancement macroscopique (macro.avancement) : au
// départ, N_FOND_OX ions oxydants et aucun ion du métal (la lame n'a pas
// encore réagi) ; les ions oxydants disparaissent peu à peu, les ions du
// métal apparaissent dans le rapport stœchiométrique (Cu + 2 Ag⁺ : 14 Ag⁺
// au départ, 7 Cu²⁺ à la fin). Assez d'ions pour que l'évolution des
// concentrations se voie nettement. Les anions spectateurs restent en
// nombre constant.
var N_FOND_OX = 14, N_FOND_ANION = 10;
var ALPHA_FOND = 0.42;
var ALPHA_ANION = 0.85;          // spectateurs : plus opaques que les ions, pour que l’étiquette reste lisible
var D_FONDU = 0.9;               // apparition / disparition d'un ion de fond (s)
var GAMMA = 1.0, SIGMA = 1.2;    // mouvement brownien lent (Ornstein-Uhlenbeck)

// ── Durées des étapes (s de temps simulé, donc soumises à la vitesse) ──
var D_ARRIVEE   = 1.0;           // lame qui vient d'être plongée
var D_APPROCHE  = 2.4;
var D_DECALAGE  = 0.45;          // entre deux ions d'un même cycle
var D_CONTACT   = 0.8;
var D_TRANSFERT = 0.4;
var D_TRANSFO   = 1.0;           // après le transfert : H₂ qui se forme, I⁻ qui s'écartent, pause
// Chaque espèce change (atome ↔ ion) au moment où ses électrons la
// quittent ou l'atteignent : de D_CHANGE avant le premier à D_CHANGE après
// le dernier, au moins D_CHANGE_MIN (centré) ; jamais d'électron disparu
// sans que la charge de l'espèce ait changé (cf. PL_D_CHANGE, onglet Pile)
var D_CHANGE = 0.12, D_CHANGE_MIN = 0.3;
var D_DEPART    = 1.6;           // court écart de l'ion formé vers la solution (comme l'onglet Pile)
var D_REBOND    = 1.6;           // ion sans réaction qui retourne dans la solution
var D_RAVIVE    = 0.9;           // ion de fond choisi par un cycle : il passe de l'aspect estompé à l'aspect plein

// ── Relief de la surface et dépôt en îlots ────────────────────────────
// Une zone peut puiser jusqu'à TOL_RUGO couches sous la couche la plus
// externe : la surface se creuse un peu par endroits (creux bornés, pour
// que toute la couche externe finisse rongée et que la vue suive la lame).
var TOL_RUGO = 2;
// Le dépôt croît sur lui-même : l'ion oxydant peut se réduire contre un
// atome du dépôt, les électrons venant d'un atome de la lame à travers
// le métal (lame et dépôt sont conducteurs). Le dépôt pousse ainsi en
// grumeaux ; à partir de TAILLE_ILOT_MAX atomes, un amas peut casser.
var TAILLE_ILOT_MAX = 6;
var D_GROUPE = 1.35;             // ions d'un même cycle : limitrophes
var D_SITE_DEPOT = 2 * R_ATOME - 0.04;   // ion posé contre un atome du dépôt
var D_VOISINS = 2 * R_ATOME + 0.15;      // deux atomes du dépôt soudés
var D_PROCHE_DEPOT = 2 * R_ATOME - 0.06; // ion au plus près du dépôt (il deviendra atome)
var V_ELECTRON = 6;              // vitesse des électrons dans le métal (cases/s)

// ── Détachement par déchaussement ─────────────────────────────────────
// Un amas du dépôt tient tant qu'un de ses atomes touche (à ANCRAGE près)
// un atome de la lame. Quand les atomes de la lame qui le retenaient se
// sont oxydés, il se détache et tombe dans la solution.
var ANCRAGE = 1.4;               // distance de centre à centre
var N_POINT_UNIQUE = 3;          // amas tenu par un seul point : casse dès ce nombre d'atomes
var RAPPORT_POIDS = 2.5;         // atomes par accroche au-delà desquels l'amas casse
var TAILLE_MORCEAU = 4;          // atomes au plus dans le morceau qui casse
var D_ENTRE_CASSES = 1.5;        // délai minimal entre deux cassures (s)

// ── Chute d'un amas dans le liquide ───────────────────────────────────
// Frottement visqueux : la vitesse atteint vite une valeur limite ; légère
// dérive latérale et rotation lente de l'amas, qui reste soudé.
var V_LIM_CHUTE = 2.0;           // vitesse limite (cases/s)
var TAU_CHUTE = 0.3;             // temps de mise en vitesse (s)
var D_DECOLLE = 0.15;            // décollement de la lame avant la chute (s)

// Couleurs des rôles (mêmes teintes que les demi-équations du bloc HTML)
var COUL_OX  = [176, 64, 32];    // oxydation : atome de la lame qui perd des électrons
var COUL_RED = [42, 106, 170];   // réduction : ion oxydant qui en gagne

// ══════════════════════════════════════════════════════════════════════
//  État
// ══════════════════════════════════════════════════════════════════════

var loupe = {
  grille: [],
  depots: [],          // atomes déposés, hors grille : { u, v } (coordonnées du réseau)
  fond: [],            // ions estompés : { u, v, vu, vv, type, sym, r, vis, etat }
                       //   vis : visibilité 0 → 1 ; etat : '' | 'entre' | 'sort'
  cycles: [],
  chutes: [],          // amas détachés qui tombent (coordonnées de la loupe) :
                       //   { atomes: [{du, dv}], u, v, vu, vv, ang, om, phi, t, sym }
  fantomes: [],        // ions d'un cycle interrompu, qui s'effacent
  bulleH2: null,       // acide : bulle accrochée à la lame { n, attendus }
  bullesH2: [],        // bulles détachées qui montent (coordonnées de la loupe) { u, v, n }
  offX: 0, offY: -NR - 2,
  presente: false,     // réseau visible (lame dans le bécher)
  enPlace: false,      // lame plongée à sa place : les cycles peuvent tourner
  tArrivee: 0,
  tCasse: 0            // délai avant la prochaine cassure d'amas
};

function _gauss() {
  var u = 1 - Math.random(), v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function _lisse(s) { s = Math.max(0, Math.min(1, s)); return s * s * (3 - 2 * s); }

function resetLoupe() {
  var r, c, i;
  loupe.grille = [];
  for (r = 0; r < NR; r++) {
    var ligne = [];
    for (c = 0; c < NC; c++) ligne.push(c < COL_INIT ? 'M' : '');
    loupe.grille.push(ligne);
  }
  loupe.depots = [];
  loupe.fond = [];
  loupe.cycles = [];
  loupe.chutes = [];
  loupe.tCasse = 0;
  loupe.fantomes = [];
  loupe.bulleH2 = null;
  loupe.bullesH2 = [];
  loupe.offX = 0;
  loupe.offY = -NR - 2;
  loupe.presente = false;
  loupe.enPlace = false;
  loupe.tArrivee = D_ARRIVEE;

  // Aucun ion du métal au départ : ils n'apparaissent qu'avec la réaction.
  // Eau iodée : moins de molécules (chacune donne deux ions iodure), et
  // aucun ion spectateur
  var O = oxydant(sim.solution);
  for (i = 0; i < _nFondOx(); i++) _ajouterFond('ox', sim.solution, O.molecule ? R_MOL_OX : R_ION, 1);
  if (O.anion) for (i = 0; i < N_FOND_ANION; i++) _ajouterFond('anion', O.anion, R_ANION, 1);
}
// Lente rotation d'une espèce de la solution (visible pour la molécule
// I₂ ; cf. onglet Pile)
function _vRotation() { return (Math.random() - 0.5) * 0.8; }
function _nFondOx() { return oxydant(sim.solution).nFond || N_FOND_OX; }
var R_MOL_OX = 0.75;               // encombrement d'une molécule oxydante (I₂) dans le fond

function _ajouterFond(type, sym, r, vis) {
  var pos = _positionLibre(r);
  var f = { u: pos.u, v: pos.v, vu: _gauss() * 0.5, vv: _gauss() * 0.5,
            ang: Math.random() * Math.PI, va: _vRotation(),
            type: type, sym: sym, r: r, vis: vis, etat: vis < 1 ? 'entre' : '' };
  loupe.fond.push(f);
  return f;
}

// ── Nombre d'ions de fond imposé par l'avancement ─────────────────────
// red : forme réduite dissoute de l'oxydant (Fe²⁺, I⁻), s'il y en a une
function _ciblesFond() {
  var p = macro.avancement, prod = 0, red = 0, n = _nFondOx();
  if (reactionPossible(sim.metal, sim.solution)) {
    var st = stoechiometrie(sim.metal, sim.solution);
    prod = Math.round(n * p * st.coefMetal / st.coefIon);
    if (formeReduite(sim.solution) === 'dissous') red = Math.round(n * p * st.coefProduit / st.coefIon);
  }
  return { ox: Math.round(n * (1 - p)), prod: prod, red: red };
}

// Ions de fond d'un type, sans compter ceux qui disparaissent
function _compterFond(type) {
  var n = 0;
  for (var i = 0; i < loupe.fond.length; i++) {
    if (loupe.fond[i].type === type && loupe.fond[i].etat !== 'sort') n++;
  }
  return n;
}

// Ions du métal que les cycles en cours vont apporter au fond : ceux déjà
// en route (phase de départ, s'ils sont gardés) et ceux dont l'atome est
// encore dans la lame (comptés d'avance, pour que le fondu ne fasse pas
// double emploi avec eux). sauf : cycle à ne pas compter.
function _prodEnRoute(sauf) {
  var n = 0;
  for (var i = 0; i < loupe.cycles.length; i++) {
    var cy = loupe.cycles[i];
    if (cy === sauf || !cy.reagit) continue;
    for (var k = 0; k < cy.atomes.length; k++) {
      if (cy.phase !== 'depart' || cy.atomes[k].garder) n++;
    }
  }
  return n;
}
// Même chose pour la forme réduite dissoute de l'oxydant : cy.reduits,
// créés à la fin de la phase 'transfo' (avant, cy.nRed sont attendus)
function _redEnRoute(sauf) {
  var n = 0;
  for (var i = 0; i < loupe.cycles.length; i++) {
    var cy = loupe.cycles[i];
    if (cy === sauf || !cy.reagit) continue;
    if (cy.phase !== 'depart') n += cy.nRed || 0;
    else for (var k = 0; k < (cy.reduits || []).length; k++) if (cy.reduits[k].garder) n++;
  }
  return n;
}

// Ions oxydants de fond déjà réservés par un cycle qui réagit (ils vont
// se réduire)
function _oxReserves() {
  var n = 0;
  for (var i = 0; i < loupe.fond.length; i++) if (loupe.fond[i].pris && !loupe.fond[i].retour) n++;
  return n;
}
// Ions oxydants partis du fond vers la lame sans réaction : ils y
// retourneront (phase 'rebond')
function _oxEnRetour() {
  var n = 0;
  for (var i = 0; i < loupe.cycles.length; i++) {
    var cy = loupe.cycles[i];
    if (cy.reagit || cy.phase === 'fini') continue;
    for (var k = 0; k < cy.ions.length; k++) if (cy.ions[k].duFond) n++;
  }
  return n;
}
// Ion oxydant qui retourne dans la solution, là où il est arrivé
function _oxVersFond(io) {
  loupe.fond.push({ u: io.u, v: io.v, vu: _gauss() * 0.3, vv: _gauss() * 0.3, ang: io.ang, va: io.va || _vRotation(),
                    type: 'ox', sym: sim.solution,
                    r: oxydant(sim.solution).molecule ? R_MOL_OX : R_ION, vis: 1, etat: '' });
}

// Ajuste la population du fond à l'avancement : un ion oxydant consommé
// s'efface (le plus proche de la lame d'abord) ; un ion du métal formé
// vient en général d'un cycle (il reste dans la solution au lieu de
// sortir de la loupe, cf. phase 'transfo'), sinon il apparaît en fondu.
function _majPopulation(dt) {
  var cible = _ciblesFond(), i, f;
  // Les cycles consomment et fournissent l'essentiel des ions ; le fondu
  // ne sert que si la loupe ne tourne pas (lame à peine plongée) ou si les
  // cycles prennent du retard. Les ions déjà réservés par un cycle ne
  // comptent plus dans le fond : ils sont déjà « consommés ».
  var retard = loupe.enPlace ? 2 : 1;
  var excesOx = _compterFond('ox') - _oxReserves() + _oxEnRetour() - cible.ox;
  if (excesOx >= retard) {
    var choisi = null;
    for (i = 0; i < loupe.fond.length; i++) {
      f = loupe.fond[i];
      if (f.type === 'ox' && f.etat === '' && !f.pris && (!choisi || f.u < choisi.u)) choisi = f;
    }
    if (choisi) choisi.etat = 'sort';
  } else if (-excesOx >= retard) {
    // Un ion pris par un cycle est remplacé par un autre, venu du reste
    // de la solution : il apparaît contre le bord de la loupe
    var O = oxydant(sim.solution), nv = _ajouterFond('ox', sim.solution, O.molecule ? R_MOL_OX : R_ION, 0);
    var pb = _placeAuBord(nv.r);
    nv.u = pb.u; nv.v = pb.v;
  }
  // Les ions formés restent tous dans la loupe (comme dans l'onglet Pile) :
  // en manque (ceux en route comptés d'avance), un ion apparaît en fondu ;
  // en excès dans la solution même, le plus éloigné de la lame s'efface
  var nProd = _compterFond('prod') + _prodEnRoute(null);
  if (cible.prod - nProd >= retard) _ajouterFond('prod', sim.metal, R_ION, 0);
  else if (_compterFond('prod') - cible.prod >= 1) _effacerLePlusLoin('prod');
  var nRed = _compterFond('red') + _redEnRoute(null);
  if (cible.red - nRed >= retard) _ajouterRed(null);
  else if (_compterFond('red') - cible.red >= 1) _effacerLePlusLoin('red');

  for (i = loupe.fond.length - 1; i >= 0; i--) {
    f = loupe.fond[i];
    if (f.etat === 'entre') {
      f.vis = Math.min(1, f.vis + dt / D_FONDU);
      if (f.vis >= 1) f.etat = '';
    } else if (f.etat === 'sort') {
      f.vis -= dt / D_FONDU;
      if (f.vis <= 0) loupe.fond.splice(i, 1);
    }
  }
}

// Ion de fond d'un type, le plus éloigné de la lame, qui s'efface
function _effacerLePlusLoin(type) {
  var choisi = null;
  for (var i = 0; i < loupe.fond.length; i++) {
    var f = loupe.fond[i];
    if (f.type === type && f.etat === '' && (!choisi || f.u > choisi.u)) choisi = f;
  }
  if (choisi) choisi.etat = 'sort';
}

// Un ion formé par un cycle rejoint les ions de fond, là où il est arrivé
function _versFond(at) {
  loupe.fond.push({ u: at.u, v: at.v, vu: _gauss() * 0.3, vv: _gauss() * 0.3,
                    type: 'prod', sym: sim.metal, r: R_ION, vis: 1, etat: '' });
}

// Forme réduite dissoute (Fe²⁺, I⁻) qui rejoint le fond là où elle est
// arrivée (at), ou y apparaît en fondu (at nul) ; k : cation ou anion
function _ajouterRed(at) {
  var R = oxydant(sim.solution).red, r = R.k === 'anion' ? R_ANION : R_ION, f;
  if (at) {
    f = { u: at.u, v: at.v, vu: _gauss() * 0.3, vv: _gauss() * 0.3, type: 'red', sym: R.sym, r: r, vis: 1, etat: '' };
    loupe.fond.push(f);
  } else f = _ajouterFond('red', R.sym, r, 0);
  f.k = R.k;
}

// Position tirée au hasard dans la partie « solution » de la loupe
function _positionLibre(r) {
  for (var essai = 0; essai < 200; essai++) {
    var u = COL_INIT + 0.3 + r + Math.random() * (2 * RC - COL_INIT - 0.3 - 2 * r);
    var v = r + Math.random() * (2 * RC - 2 * r);
    if (Math.hypot(u - CU, v - CV) > RC - r - 0.1) continue;
    var libre = true;
    for (var i = 0; i < loupe.fond.length; i++) {
      var q = loupe.fond[i];
      if (Math.hypot(q.u - u, q.v - v) < q.r + r + 0.1) { libre = false; break; }
    }
    if (libre) return { u: u, v: v };
  }
  return { u: CU + 2, v: CV };
}

// Point d'arrivée d'une espèce qui s'éloigne de la lame (comme dans
// l'onglet Pile) : court écart (du, dv) depuis (u, v), au-delà de la zone
// du dépôt, ramené dans la loupe. Ensuite, le mouvement brownien prend le relais.
function _pointEloigne(u, v, du, dv) {
  var fu = Math.max(u + du, U_MAX_DEPOT + DIST_CONTACT);
  var fv = Math.max(0.6, Math.min(2 * RC - 0.6, v + dv));
  var dC = Math.hypot(fu - CU, fv - CV), dMax = RC - 1;
  if (dC > dMax) { fu = CU + (fu - CU) * dMax / dC; fv = CV + (fv - CV) * dMax / dC; }
  return { u: fu, v: fv };
}

// Place contre le bord droit de la loupe : un ion qui arrive du reste de
// la solution y apparaît en fondu (comme dans l'onglet Pile)
function _placeAuBord(r) {
  var a = (Math.random() - 0.5) * 2.2, R = RC - r - 0.05;
  return { u: CU + Math.cos(a) * R, v: CV + Math.sin(a) * R };
}

// ══════════════════════════════════════════════════════════════════════
//  Accès au réseau
// ══════════════════════════════════════════════════════════════════════

// Contenu de la case (c, r) ; à gauche de la grille, la lame continue.
function _case(c, r) {
  if (!loupe.presente || r < 0 || r >= NR) return '';
  if (c < 0) return 'M';
  if (c >= NC) return '';
  return loupe.grille[r][c];
}

function _caseSous(u, v) {
  return { c: Math.floor(u - loupe.offX), r: Math.floor(v - loupe.offY) };
}

function _compter(ch) {
  var n = 0;
  for (var r = 0; r < NR; r++) for (var c = 0; c < NC; c++) if (loupe.grille[r][c] === ch) n++;
  return n;
}

// Colonne de la case pleine la plus à droite de chaque ligne (−1 si aucune)
function _fronts() {
  var f = [];
  for (var r = 0; r < NR; r++) {
    var c = NC - 1;
    while (c >= 0 && loupe.grille[r][c] === '') c--;
    f.push(c);
  }
  return f;
}

// Niveau de la couche externe : on ignore les N_RESTES lignes les plus en
// avant (quelques atomes isolés qui n'ont pas été rongés ne doivent pas
// retarder le recul de la lame quand tout le reste a été consommé).
var N_RESTES = 2;
function _niveauSurface(front) {
  var tri = front.slice().sort(function (a, b) { return b - a; });
  return tri[Math.min(N_RESTES, tri.length - 1)];
}

// ══════════════════════════════════════════════════════════════════════
//  Courbes (trajets des ions et des électrons)
// ══════════════════════════════════════════════════════════════════════

// Point de paramètre s sur une courbe de Bézier de contrôle pts (de Casteljau)
function _bezier(pts, s) {
  var p = pts.slice();
  while (p.length > 1) {
    var q = [];
    for (var i = 0; i < p.length - 1; i++) {
      q.push({ u: p[i].u + (p[i + 1].u - p[i].u) * s, v: p[i].v + (p[i + 1].v - p[i].v) * s });
    }
    p = q;
  }
  return p[0];
}

// Point à la fraction s de la longueur d'une ligne brisée
function _surLigne(pts, s) {
  var L = 0, i, seg = [];
  for (i = 0; i < pts.length - 1; i++) {
    var d = Math.hypot(pts[i + 1].u - pts[i].u, pts[i + 1].v - pts[i].v);
    seg.push(d); L += d;
  }
  var x = s * L;
  for (i = 0; i < seg.length; i++) {
    if (x <= seg[i] || i === seg.length - 1) {
      var k = seg[i] > 0 ? Math.min(1, x / seg[i]) : 1;
      return { u: pts[i].u + (pts[i + 1].u - pts[i].u) * k, v: pts[i].v + (pts[i + 1].v - pts[i].v) * k };
    }
    x -= seg[i];
  }
  return pts[pts.length - 1];
}

// Point du bord de la loupe (un peu au-delà) dans la direction `angle`
// (radians, y vers le bas : angle négatif = vers le haut)
function _bord(angle, marge) {
  return { u: CU + Math.cos(angle) * (RC + marge), v: CV + Math.sin(angle) * (RC + marge) };
}

// ══════════════════════════════════════════════════════════════════════
//  Mise à jour
// ══════════════════════════════════════════════════════════════════════

function majLoupe(dtSim) {
  // ── Position verticale du réseau (suit la lame) ──
  var bas = basLameDansLoupe();
  if (bas < 0) {
    loupe.presente = false;
    loupe.offY = -NR - 2;
  } else {
    loupe.offY = Math.min(0, bas * RC - NR);
    loupe.presente = loupe.offY > -NR;
  }
  var enPlace = loupe.presente && loupe.offY === 0 && fractionImmergee() > 0.5;
  if (!enPlace && loupe.enPlace) _interrompre();          // lame retirée en plein cycle
  if (enPlace && !loupe.enPlace) loupe.tArrivee = D_ARRIVEE;
  loupe.enPlace = enPlace;

  if (dtSim > 0) {
    _brownien(dtSim);
    _majPopulation(dtSim);
    _majFantomes(dtSim);
    if (loupe.offX !== 0) {
      loupe.offX *= Math.exp(-dtSim / 0.3);
      if (Math.abs(loupe.offX) < 0.002) loupe.offX = 0;
    }
    _majChutes(dtSim);
    _majBullesLoupe(dtSim);
    for (var i = loupe.cycles.length - 1; i >= 0; i--) {
      _majCycle(loupe.cycles[i], dtSim);
      if (loupe.cycles[i].phase === 'fini') loupe.cycles.splice(i, 1);
    }
    if (enPlace) {
      _detacherAmas(dtSim);
      _ordonnancer(dtSim);
    }
  }

  // Même en pause, la lame peut bouger : les ions de fond qu'elle
  // recouvre sont repoussés hors du métal.
  for (var j = 0; j < loupe.fond.length; j++) _sortirDuSolide(loupe.fond[j]);
}

// ── Lancement des cycles ──────────────────────────────────────────────
function _ordonnancer(dt) {
  if (loupe.tArrivee > 0) { loupe.tArrivee -= dt; return; }
  if (loupe.offX !== 0) return;
  // Un seul cycle à la surface à la fois : le suivant démarre quand le
  // précédent en est au départ de ses ions.
  for (var i = 0; i < loupe.cycles.length; i++) {
    var ph = loupe.cycles[i].phase;
    if (ph !== 'depart' && ph !== 'rebond') return;
  }
  // La couche externe est entièrement rongée : la vue suit la lame pour
  // garder la surface en place (aucun cycle n'occupe alors la grille)
  var recul = (COL_INIT - 1) - _niveauSurface(_fronts());
  if (recul > 0) { _glisser(recul); return; }

  var cy = _nouveauCycle();
  if (cy) { loupe.cycles.push(cy); return; }
  // Plus de zone disponible (le dépôt masque les atomes de surface) :
  // l'amas le moins bien accroché finit par se détacher
  if (loupe.cycles.length === 0 && loupe.depots.length > 0) _detacherPlusFaible();
}

// ── Amas du dépôt ─────────────────────────────────────────────────────
// Regroupe les atomes du dépôt soudés entre eux (distance < D_VOISINS).
// Renvoie la liste des amas (tableaux d'indices dans loupe.depots) et,
// pour chaque atome, l'indice de son amas.
function _amas() {
  var D = loupe.depots, n = D.length, id = [], liste = [], i, j;
  for (i = 0; i < n; i++) id.push(-1);
  for (i = 0; i < n; i++) {
    if (id[i] >= 0) continue;
    var a = [i], pile = [i];
    id[i] = liste.length;
    while (pile.length) {
      var k = pile.pop();
      for (j = 0; j < n; j++) {
        if (id[j] >= 0) continue;
        if (Math.hypot(D[j].u - D[k].u, D[j].v - D[k].v) < D_VOISINS) {
          id[j] = liste.length; a.push(j); pile.push(j);
        }
      }
    }
    liste.push(a);
  }
  return { liste: liste, id: id };
}

// Nombre de points d'accroche d'un amas : couples (atome du dépôt, atome
// de la lame) à moins d'ANCRAGE
function _accroches(amas) {
  var n = 0;
  for (var k = 0; k < amas.length; k++) {
    var d = loupe.depots[amas[k]];
    var r0 = Math.floor(d.v), c0 = Math.floor(d.u);
    for (var r = r0 - 2; r <= r0 + 2; r++) {
      if (r < 0 || r >= NR) continue;
      for (var c = c0 - 2; c <= c0 + 2; c++) {
        if (c < 0 || c >= NC || loupe.grille[r][c] === '') continue;
        if (Math.hypot(c + 0.5 - d.u, r + 0.5 - d.v) < ANCRAGE) n++;
      }
    }
  }
  return n;
}

// Déchaussement : tout amas qui ne touche plus la lame se détache aussitôt.
// Un amas tenu par un seul point casse à ce point dès N_POINT_UNIQUE
// atomes. Un amas trop lourd pour ses accroches (dépôt spongieux, peu
// adhérent) se casse : seul son morceau le plus éloigné de la lame tombe.
// Un amas contre lequel un ion est en train de se réduire attend la fin
// de la réaction (l'atome formé en fera partie).
function _detacherAmas(dt) {
  if (loupe.tCasse > 0) loupe.tCasse -= dt;
  if (!loupe.depots.length) return;
  var A = _amas().liste, partants = [], hotes = [], i, k;
  for (i = 0; i < loupe.cycles.length; i++) {
    var cy = loupe.cycles[i];
    if (cy.phase === 'depart' || cy.phase === 'rebond') continue;
    for (k = 0; k < cy.ions.length; k++) if (cy.ions[k].depotHote) hotes.push(cy.ions[k].depotHote);
  }
  for (i = 0; i < A.length; i++) {
    var occupe = false;
    for (k = 0; k < A[i].length; k++) if (hotes.indexOf(loupe.depots[A[i][k]]) >= 0) occupe = true;
    if (occupe) continue;
    var n = _accroches(A[i]);
    if (n === 0 || (n === 1 && A[i].length >= N_POINT_UNIQUE)) partants.push(A[i]);
    else if (loupe.tCasse <= 0 && A[i].length >= TAILLE_ILOT_MAX && A[i].length > RAPPORT_POIDS * n) {
      var m = _morceauExterne(A[i]);
      if (m.length) { partants.push(m); loupe.tCasse = D_ENTRE_CASSES; }
    }
  }
  _lancerChutes(partants);
}

// Morceau d'un amas le plus éloigné de la lame : on part de l'atome le
// plus loin (en sauts) des atomes accrochés et on lui adjoint ses voisins
// non accrochés les plus éloignés, jusqu'à TAILLE_MORCEAU atomes
function _morceauExterne(amas) {
  var D = loupe.depots, dist = {}, file = [], i, j, k;
  for (i = 0; i < amas.length; i++) {
    if (_accroches([amas[i]]) > 0) { dist[amas[i]] = 0; file.push(amas[i]); }
  }
  for (var t = 0; t < file.length; t++) {
    for (i = 0; i < amas.length; i++) {
      k = amas[i];
      if (dist[k] !== undefined) continue;
      if (Math.hypot(D[k].u - D[file[t]].u, D[k].v - D[file[t]].v) < D_VOISINS) {
        dist[k] = dist[file[t]] + 1; file.push(k);
      }
    }
  }
  var loin = file[file.length - 1];
  if (loin === undefined || !dist[loin]) return [];
  var morceau = [loin];
  while (morceau.length < TAILLE_MORCEAU) {
    var best = -1;
    for (i = 0; i < amas.length; i++) {
      k = amas[i];
      if (!dist[k] || morceau.indexOf(k) >= 0) continue;
      var voisin = false;
      for (j = 0; j < morceau.length; j++) {
        if (Math.hypot(D[k].u - D[morceau[j]].u, D[k].v - D[morceau[j]].v) < D_VOISINS) voisin = true;
      }
      if (voisin && (best < 0 || dist[k] > dist[best])) best = k;
    }
    if (best < 0) break;
    morceau.push(best);
  }
  return morceau;
}

// Secours (aucune zone disponible) : l'amas le moins accroché se détache
function _detacherPlusFaible() {
  var A = _amas().liste, choisi = null, min = Infinity;
  for (var i = 0; i < A.length; i++) {
    var n = _accroches(A[i]) + Math.random() * 0.5;
    if (n < min) { min = n; choisi = A[i]; }
  }
  if (choisi) _lancerChutes([choisi]);
}

// Zone d'un cycle : d'abord les nI sites où se posent les ions oxydants,
// tirés AU HASARD parmi les places libres de la surface métallique (lame
// ou dépôt, sans préférence) ; les ions d'un même cycle restent groupés.
// Puis les nA atomes de la lame qui offrent aux électrons le trajet le plus
// COURT jusqu'aux ions (longueur du trajet dans le métal, pas la distance
// à vol d'oiseau) s'oxydent ; les électrons vont de ces atomes aux ions.
function _choisirZone(nA, nI, reagit) {
  var g = _reseauMetal(), cand = _sitesLibres(g, reagit), i, k;
  // Ordre de tirage du premier site
  for (i = cand.length - 1; i > 0; i--) {
    k = Math.floor(Math.random() * (i + 1));
    var tmp = cand[i]; cand[i] = cand[k]; cand[k] = tmp;
  }
  for (i = 0; i < cand.length && i < 40; i++) {
    var ions = _grouperSites(cand, cand[i], nI);
    if (!ions) continue;
    var atomes = _atomesProches(g, ions, nA);
    if (atomes) return { atomes: atomes, ions: ions, graphe: g };
  }
  return null;
}

// Complète le groupe des nI ions autour du premier site : chaque nouvel
// ion est tiré au hasard parmi les sites limitrophes d'un ion déjà placé
// (à moins de D_GROUPE) ou posés contre le même atome (ions qui entourent
// une excroissance), sans chevaucher les autres ions. Molécules (I₂,
// couchées contre la surface) : plus espacées
var ESPACE_MOL = 1.75, D_GROUPE_MOL = 2.3;
function _grouperSites(cand, premier, nI) {
  var groupe = [premier], mol = oxydant(sim.solution).molecule;
  var esp = mol ? ESPACE_MOL : ESPACE_IONS, dg = mol ? D_GROUPE_MOL : D_GROUPE;
  while (groupe.length < nI) {
    var options = [];
    for (var i = 0; i < cand.length; i++) {
      var s = cand[i], ok = true, proche = false;
      for (var k = 0; k < groupe.length; k++) {
        var d = Math.hypot(s.u - groupe[k].u, s.v - groupe[k].v);
        if (d < esp) { ok = false; break; }
        if (d < dg || s.hote === groupe[k].hote) proche = true;
      }
      if (ok && proche) options.push(s);
    }
    if (!options.length) return null;
    groupe.push(options[Math.floor(Math.random() * options.length)]);
  }
  return groupe;
}

// Les nA atomes de surface de la lame dont le trajet des électrons vers le
// groupe d'ions (le plus court des trajets vers l'un des ions, tel que le
// dessine _trajetElectron) est le plus court. Érosion bornée : seulement
// jusqu'à TOL_RUGO couches sous la couche la plus externe (une de plus si
// c'est impossible autrement), pour que le creux ne s'enfonce pas et que
// toute la couche externe finisse rongée (la vue peut alors suivre la lame).
function _atomesProches(g, ions, nA) {
  var front = _fronts(), couche = _niveauSurface(front), hotes = [], i, r, c;
  for (i = 0; i < ions.length; i++) hotes.push(ions[i].hote);
  var relie = _parcours(g, hotes).dist;
  for (var tol = TOL_RUGO; tol <= TOL_RUGO + 1; tol++) {
    var cand = [];
    for (r = 0; r < NR; r++) {
      // Atome de surface de la ligne : son ion pourra quitter la lame
      c = front[r];
      if (c < 0 || c + 2 >= NC || loupe.grille[r][c] !== 'M' || c < couche - tol) continue;
      if (relie[g.idx[r + ',' + c]] < 0) continue;
      var src = g.idx[r + ',' + c], dmin = Infinity;
      for (i = 0; i < ions.length; i++) {
        var L = _longueurChemin(_trajetElectron(g, src, ions[i].hote, ions[i]));
        if (L < dmin) dmin = L;
      }
      cand.push({ c: c, r: r, d: dmin });
    }
    if (cand.length < nA) continue;
    cand.sort(function (a, b) { return a.d - b.d; });
    return cand.slice(0, nA).sort(function (a, b) { return a.r - b.r; });
  }
  return null;
}

// ── Sites des ions oxydants ───────────────────────────────────────────
// Toutes les places libres contre la surface métallique : contre chaque
// atome de la lame qui touche la solution et contre chaque atome du dépôt,
// sur sa face droite, celle que voit arriver l'ion (5 directions de −60°
// à +60° : jamais sur la moitié gauche, l'ion aurait l'air de contourner
// l'atome pour s'accrocher derrière ; deux places quasi confondues ne
// comptent qu'une fois). Sans réaction, seulement contre la
// lame (l'ion vient la toucher puis repart).
function _sitesLibres(g, reagit) {
  var cand = [], r, c, k, a;
  for (r = 0; r < NR; r++) for (c = 0; c < NC; c++) {
    if (loupe.grille[r][c] === '') continue;
    // Atome au contact de la solution (case vide à droite, en haut ou en bas)
    if (_case(c + 1, r) !== '' && _case(c, r - 1) !== '' && _case(c, r + 1) !== '') continue;
    for (a = -60; a <= 60; a += 30) {
      var cs = Math.cos(a * Math.PI / 180), sn = Math.sin(a * Math.PI / 180);
      _ajouterSite(cand, g, { u: c + 0.5 + DIST_CONTACT * cs, v: r + 0.5 + DIST_CONTACT * sn },
                   cs, sn, g.idx[r + ',' + c]);
    }
  }
  if (reagit) {
    for (k = 0; k < loupe.depots.length; k++) {
      var d = loupe.depots[k];
      for (a = -60; a <= 60; a += 30) {
        var cs2 = Math.cos(a * Math.PI / 180), sn2 = Math.sin(a * Math.PI / 180);
        _ajouterSite(cand, g, { u: d.u + D_SITE_DEPOT * cs2, v: d.v + D_SITE_DEPOT * sn2 },
                     cs2, sn2, g.d0 + k);
      }
    }
  }
  return cand;
}

// Ajoute le site p (normale nu, nv, posé contre le nœud hote) s'il est
// libre. Refusé s'il chevauche la lame ou le dépôt, si l'ion ne peut pas
// l'atteindre sans traverser la lame, ou (dépôt) s'il sort du cercle
// visible ou empiète sur le couloir ; s'il traverse le dépôt (poreux,
// projection d'un volume), l'ion est dessiné derrière lui.
function _ajouterSite(cand, g, p, nu, nv, hote) {
  if (p.v < -0.2 || p.v > NR + 0.2) return;
  if (!g.N[hote].lame) {
    if (p.u > U_MAX_DEPOT || Math.hypot(p.u - CU, p.v - CV) > RC - 0.45) return;
  }
  var i, r, c, derriere = false;
  // Pas deux fois la même place
  for (i = 0; i < cand.length; i++) {
    if (Math.hypot(cand[i].u - p.u, cand[i].v - p.v) < 0.35) return;
  }
  // Ni sur la lame…
  for (r = Math.floor(p.v) - 1; r <= Math.floor(p.v) + 1; r++) {
    if (r < 0 || r >= NR) continue;
    for (c = Math.floor(p.u) - 1; c <= Math.floor(p.u) + 1; c++) {
      if (c < 0 || c >= NC || loupe.grille[r][c] === '') continue;
      if (Math.hypot(c + 0.5 - p.u, r + 0.5 - p.v) < DIST_CONTACT - 0.02) return;
    }
  }
  // … ni sur le dépôt (contre lui seulement)
  for (i = 0; i < loupe.depots.length; i++) {
    if (Math.hypot(loupe.depots[i].u - p.u, loupe.depots[i].v - p.v) < D_PROCHE_DEPOT) return;
  }
  // Arrivée de l'ion le long de la normale : la lame l'arrête, le dépôt non
  for (var s = 0.35; s <= 1.8; s += 0.35) {
    var qu = p.u + nu * s, qv = p.v + nv * s;
    var cs = _caseSous(qu, qv);
    for (r = cs.r - 1; r <= cs.r + 1; r++) for (c = cs.c - 1; c <= cs.c + 1; c++) {
      if (_case(c, r) !== '' && Math.hypot(c + 0.5 - qu, r + 0.5 - qv) < DIST_CONTACT - 0.04) return;
    }
    for (i = 0; i < loupe.depots.length; i++) {
      if (Math.hypot(loupe.depots[i].u - qu, loupe.depots[i].v - qv) < DIST_CONTACT) derriere = true;
    }
  }
  cand.push({ u: p.u, v: p.v, nu: nu, nv: nv, hote: hote, derriere: derriere });
}

// ── Réseau conducteur : lame + dépôt ──────────────────────────────────
// Nœuds : atomes de la lame (cases pleines, plus la colonne −1 : le métal
// massif qui continue à gauche de la grille relie toutes les lignes, même
// rongées jusqu'au bord) puis atomes du dépôt ; liens : cases voisines de
// la lame, dépôt accroché à la lame (ANCRAGE), atomes du dépôt soudés
// (D_VOISINS). Sert au trajet des électrons.
function _reseauMetal() {
  var N = [], adj = [], idx = {}, r, c, k, j;
  for (r = 0; r < NR; r++) for (c = -1; c < NC; c++) {
    if (c >= 0 && loupe.grille[r][c] === '') continue;
    idx[r + ',' + c] = N.length;
    N.push({ u: c + 0.5, v: r + 0.5, lame: true });
    adj.push([]);
  }
  var d0 = N.length;
  for (k = 0; k < loupe.depots.length; k++) {
    N.push({ u: loupe.depots[k].u, v: loupe.depots[k].v, lame: false, k: k });
    adj.push([]);
  }
  var lier = function (a, b) { adj[a].push(b); adj[b].push(a); };
  for (r = 0; r < NR; r++) for (c = -1; c < NC; c++) {
    var a = idx[r + ',' + c];
    if (a === undefined) continue;
    if (idx[r + ',' + (c + 1)] !== undefined) lier(a, idx[r + ',' + (c + 1)]);
    if (idx[(r + 1) + ',' + c] !== undefined) lier(a, idx[(r + 1) + ',' + c]);
  }
  for (k = d0; k < N.length; k++) {
    var r0 = Math.floor(N[k].v), c0 = Math.floor(N[k].u);
    for (r = r0 - 2; r <= r0 + 2; r++) for (c = c0 - 2; c <= c0 + 2; c++) {
      var b = idx[r + ',' + c];
      if (b !== undefined && Math.hypot(N[b].u - N[k].u, N[b].v - N[k].v) < ANCRAGE) lier(k, b);
    }
    for (j = k + 1; j < N.length; j++) {
      if (Math.hypot(N[j].u - N[k].u, N[j].v - N[k].v) < D_VOISINS) lier(k, j);
    }
  }
  return { N: N, adj: adj, idx: idx, d0: d0 };
}

// Parcours en largeur depuis les nœuds sources : nombre de sauts et
// prédécesseur de chaque nœud (−1 si inaccessible)
function _parcours(g, sources) {
  var dist = [], prec = [], file = [], i;
  for (i = 0; i < g.N.length; i++) { dist.push(-1); prec.push(-1); }
  for (i = 0; i < sources.length; i++) { dist[sources[i]] = 0; file.push(sources[i]); }
  for (var t = 0; t < file.length; t++) {
    var a = file[t];
    for (i = 0; i < g.adj[a].length; i++) {
      var b = g.adj[a][i];
      if (dist[b] >= 0) continue;
      dist[b] = dist[a] + 1; prec[b] = a; file.push(b);
    }
  }
  return { dist: dist, prec: prec };
}

// Trajet d'un électron, de l'atome qui s'oxyde (nœud src) à l'ion posé
// contre le nœud hote : dans la lame, en lignes droites tant qu'elles
// restent dans le métal (jamais à travers la solution), puis d'atome en
// atome dans le dépôt
function _trajetElectron(g, src, hote, site) {
  var p = _parcours(g, [src]), noeuds = [], n = hote;
  while (n >= 0) { noeuds.unshift(n); n = p.prec[n]; }
  var pts = [{ u: g.N[src].u, v: g.N[src].v }], i = 0;
  while (i < noeuds.length - 1) {
    // Nœud de la lame le plus loin qu'on atteint en ligne droite
    var j = i + 1;
    if (g.N[noeuds[i]].lame) {
      for (var k = i + 2; k < noeuds.length && g.N[noeuds[k]].lame; k++) {
        if (_segmentDansLame(g.N[noeuds[i]], g.N[noeuds[k]])) j = k;
      }
    }
    pts.push({ u: g.N[noeuds[j]].u, v: g.N[noeuds[j]].v });
    i = j;
  }
  pts.push({ u: site.u, v: site.v });
  return pts;
}

// Longueur d'une ligne brisée de points {u, v}
function _longueurChemin(pts) {
  var L = 0;
  for (var k = 1; k < pts.length; k++) L += Math.hypot(pts[k].u - pts[k - 1].u, pts[k].v - pts[k - 1].v);
  return L;
}

// Segment entièrement dans les cases pleines de la lame (coordonnées du
// réseau ; la lame continue à gauche de la grille)
function _segmentDansLame(a, b) {
  var L = Math.hypot(b.u - a.u, b.v - a.v), n = Math.ceil(L / 0.2);
  for (var s = 1; s < n; s++) {
    var u = a.u + (b.u - a.u) * s / n, v = a.v + (b.v - a.v) * s / n;
    var r = Math.floor(v), c = Math.floor(u);
    if (r < 0 || r >= NR || (c >= 0 && (c >= NC || loupe.grille[r][c] === ''))) return false;
  }
  return true;
}

function _nouveauCycle() {
  var X = sim.metal, Y = sim.solution;
  var reagit = reactionPossible(X, Y);
  var nI = 1, nA = 1, i, k;
  if (reagit) {
    var st = stoechiometrie(X, Y);
    nI = st.coefIon; nA = st.coefMetal;
  }
  var zone = _choisirZone(nA, nI, reagit);
  if (!zone) return null;

  // nRed : entités de la forme réduite dissoute que le cycle formera
  var cy = { phase: 'approche', t: 0, reagit: reagit, ions: [], atomes: [], electrons: [],
             dTransfert: D_TRANSFERT,
             nRed: reagit && formeReduite(Y) === 'dissous' ? st.coefProduit : 0 };

  // ── Atomes de la zone ──
  for (i = 0; i < zone.atomes.length; i++) {
    var za = zone.atomes[i];
    cy.atomes.push({ c: za.c, r: za.r, u: za.c + 0.5, v: za.r + 0.5, alpha: 1 });
    if (reagit) loupe.grille[za.r][za.c] = 'O';
  }

  // ── Ions : chacun à son site, contre la lame ou contre le dépôt ; il
  //    arrive le long de la normale au site ──
  for (i = 0; i < nI; i++) {
    var si = zone.ions[i], pu = si.u, pv = si.v;
    cy.ions.push({
      pu: pu, pv: pv,                 // position de contact
      nu: si.nu, nv: si.nv,           // normale à la surface au site
      hote: si.hote,                  // nœud du réseau conducteur contre lequel il se pose
      depotHote: zone.graphe.N[si.hote].lame ? null : loupe.depots[zone.graphe.N[si.hote].k],
      derriere: si.derriere,          // passe derrière le dépôt (dessiné dessous)
      // (sans ion de la solution disponible, il entre par le bord droit)
      chemin: [_bord((Math.random() - 0.5) * 1.6, 0.9),
               { u: pu + 1.6 * si.nu, v: pv + 1.6 * si.nv },
               { u: pu, v: pv }],
      retard: i * D_DECALAGE,
      arrivee: { u: pu + 1.6 * si.nu, v: pv + 1.6 * si.nv },
      fond: null,                     // ion de fond qui se réduit (sinon l'ion vient de l'extérieur)
      u: 0, v: 0, alpha: 0, ang0: Math.random() * Math.PI, ang: 0
    });
  }
  // Les ions se posent de haut en bas : leurs trajets ne se croisent pas
  cy.ions.sort(function (a, b) { return a.pv - b.pv; });
  for (i = 0; i < cy.ions.length; i++) cy.ions[i].retard = i * D_DECALAGE;

  // L'ion qui vient sur la lame est un ion oxydant de la solution, le plus
  // proche de son site (comme dans l'onglet Pile) ; s'il n'y en a plus, il
  // arrive de l'extérieur : la réaction n'est jamais limitée. Un autre ion
  // entre ensuite par le bord pour le remplacer, tant que l'avancement le
  // veut (_majPopulation). Sans réaction, l'ion retourne dans la solution.
  for (i = 0; i < cy.ions.length; i++) {
    var meilleur = null, dm = 1e9;
    for (k = 0; k < loupe.fond.length; k++) {
      var fo = loupe.fond[k];
      if (fo.type !== 'ox' || fo.etat !== '' || fo.pris) continue;
      var dd = Math.hypot(fo.u - cy.ions[i].pu, fo.v - cy.ions[i].pv);
      if (dd < dm) { dm = dd; meilleur = fo; }
    }
    if (!meilleur) break;
    meilleur.pris = true;
    meilleur.retour = !reagit;
    cy.ions[i].fond = meilleur;
  }

  if (reagit) {
    // Électrons : chaque atome en cède b, chaque ion en reçoit a, dans
    // l'ordre (Al + Cu²⁺ : le 1er atome donne 2 e⁻ au 1er ion et 1 au 2e…).
    // Trajet dans le métal : en ligne droite si l'ion touche l'atome,
    // sinon à travers la lame puis d'atome en atome dans le dépôt.
    var b = METAUX[X].charge, a = st.eParOx, n = 0, g = zone.graphe, Lmax = 0;
    for (i = 0; i < cy.atomes.length; i++) {
      var noeud = g.idx[cy.atomes[i].r + ',' + cy.atomes[i].c];
      for (var j = 0; j < b; j++) {
        var src = cy.atomes[i], dst = cy.ions[Math.floor(n / a)];
        var ch = _trajetElectron(g, noeud, dst.hote, { u: dst.pu, v: dst.pv });
        ch[0].v += (j - (b - 1) / 2) * 0.2;
        var L = 0;
        for (k = 1; k < ch.length; k++) L += Math.hypot(ch[k].u - ch[k - 1].u, ch[k].v - ch[k - 1].v);
        Lmax = Math.max(Lmax, L);
        cy.electrons.push({ chemin: ch, L: L, src: i, dst: Math.floor(n / a), retard: 0, s: 0 });
        n++;
      }
    }
    // Départs échelonnés (6 électrons au plus) ; durée du transfert à
    // vitesse constante : 0,4 s quand l'ion touche l'atome, plus si les
    // électrons traversent le dépôt
    var ecart = Lmax > 1.5 ? 0.08 : 0.03;
    for (i = 0; i < cy.electrons.length; i++) cy.electrons[i].retard = i * ecart;
    cy.dTransfert = Math.max(D_TRANSFERT, 0.1 + Lmax / V_ELECTRON + (cy.electrons.length - 1) * ecart);
    // Instants (depuis le début du transfert) où les électrons sortent de
    // chaque atome et atteignent chaque ion (ils disparaissent alors) :
    // l'atome devient ion, l'ion devient atome, à ces instants-là
    var dureeE = _dureeElectrons(cy), tous = cy.atomes.concat(cy.ions);
    for (i = 0; i < tous.length; i++) { tous[i].tE0 = 1e9; tous[i].tE1 = -1e9; }
    for (i = 0; i < cy.electrons.length; i++) {
      var e = cy.electrons[i], at0 = cy.atomes[e.src], io0 = cy.ions[e.dst];
      var sortie = e.retard + dureeE * _lisseInverse(Math.min(1, (R_ATOME + 0.05) / e.L));
      var arrivee = e.retard + dureeE;
      at0.tE0 = Math.min(at0.tE0, sortie);  at0.tE1 = Math.max(at0.tE1, sortie);
      io0.tE0 = Math.min(io0.tE0, arrivee); io0.tE1 = Math.max(io0.tE1, arrivee);
    }
    cy.tFinChange = 0;
    for (i = 0; i < tous.length; i++) {
      _horaireChange(tous[i]);
      cy.tFinChange = Math.max(cy.tFinChange, tous[i].t1);
    }
  }
  _majCycle(cy, 0);
  return cy;
}

// ── Déroulement d'un cycle ────────────────────────────────────────────
function _dureeApproche(cy) { return D_APPROCHE + (cy.ions.length - 1) * D_DECALAGE; }

// Durée du trajet de chaque électron (le dernier part plus tard)
function _dureeElectrons(cy) {
  var N = cy.electrons.length;
  return cy.dTransfert - 0.05 - (N > 0 ? cy.electrons[N - 1].retard : 0);
}

// Réciproque de _lisse sur [0, 1] (dichotomie)
function _lisseInverse(y) {
  var a = 0, b = 1;
  for (var i = 0; i < 20; i++) {
    var m = (a + b) / 2;
    if (_lisse(m) < y) a = m; else b = m;
  }
  return (a + b) / 2;
}

// Intervalle [t0, t1] du changement d'une espèce, autour des instants
// [tE0, tE1] où ses électrons la quittent ou l'atteignent
function _horaireChange(x) {
  if (x.tE1 < x.tE0) { x.t0 = 0; x.t1 = D_CHANGE_MIN; return; }   // (sans électron : ne devrait pas arriver)
  x.t0 = x.tE0 - D_CHANGE; x.t1 = x.tE1 + D_CHANGE;
  if (x.t1 - x.t0 < D_CHANGE_MIN) {
    var c = (x.tE0 + x.tE1) / 2;
    x.t0 = c - D_CHANGE_MIN / 2; x.t1 = c + D_CHANGE_MIN / 2;
  }
}
// Avancement 0 → 1 du changement d'une espèce du cycle (atome → ion pour
// un atome de la lame, ion → atome ou forme réduite pour un ion oxydant).
// tTransfert : temps écoulé depuis le début du transfert.
function _kChange(x, tTransfert) {
  return Math.max(0, Math.min(1, (tTransfert - x.t0) / (x.t1 - x.t0)));
}
function _kOx(cy, at, tTransfert) { return _kChange(at, tTransfert); }
// Durée de la phase 'transfo' : changements achevés, H₂ formé, I⁻
// écartés, puis courte pause avant le départ
function _dureeTransfo(cy) { return Math.max(D_TRANSFO, (cy.tFinChange || 0) - cy.dTransfert + 0.3); }

// Atome devenu ion : il ne fait plus partie de la lame (le dépôt qu'il
// retenait peut se détacher aussitôt)
function _libererAtomesOxydes(cy, tTransfert) {
  for (var i = 0; i < cy.atomes.length; i++) {
    var at = cy.atomes[i];
    if (_kOx(cy, at, tTransfert) >= 1 && loupe.grille[at.r][at.c] === 'O') loupe.grille[at.r][at.c] = '';
  }
}

function _majCycle(cy, dt) {
  var i, s, io, at;
  cy.t += dt;
  switch (cy.phase) {
    case 'approche':
      for (i = 0; i < cy.ions.length; i++) {
        io = cy.ions[i];
        // L'ion de fond réservé quitte la solution et part de là où il est
        if (io.fond && cy.t >= io.retard) {
          var pf = loupe.fond.indexOf(io.fond);
          if (pf >= 0) loupe.fond.splice(pf, 1);
          io.chemin = [{ u: io.fond.u, v: io.fond.v }, io.arrivee, { u: io.pu, v: io.pv }];
          io.depart = ALPHA_FOND;
          io.ang0 = io.fond.ang || 0;
          io.duFond = true;
          io.fond = null;
        }
        s = (cy.t - io.retard) / D_APPROCHE;
        var p = _bezier(io.chemin, _lisse(s));
        io.u = p.u; io.v = p.v;
        // Molécule I₂ : elle pivote peu à peu pendant le trajet, pour se
        // coucher contre la surface en arrivant
        io.ang = _angVersSym(io.ang0, _angContact(io), _lisse(s));
        // Ion de la solution : il se détache peu à peu des ions de fond
        var a0 = io.depart || 0, dA = a0 ? D_RAVIVE : 0.35;
        io.alpha = a0 + (1 - a0) * Math.max(0, Math.min(1, (cy.t - io.retard) / dA));
        if (cy.t < io.retard && io.fond) { io.u = io.fond.u; io.v = io.fond.v; io.alpha = 0; }
      }
      if (cy.t >= _dureeApproche(cy)) _phase(cy, 'contact');
      break;

    case 'contact':
      if (cy.t >= D_CONTACT) {
        if (cy.reagit) _phase(cy, 'transfert');
        else {
          // Pas d'échange : l'ion s'écarte de la lame et retourne dans la
          // solution (court trajet, puis mouvement brownien)
          io = cy.ions[0];
          var ec = 2.2 + Math.random() * 1.0;
          io.chemin = [{ u: io.pu, v: io.pv },
                       _pointEloigne(io.pu, io.pv, ec * (io.nu || 1), ec * (io.nv || 0) + (Math.random() - 0.5) * 1.6)];
          io.va = _vRotation();
          _phase(cy, 'rebond');
        }
      }
      break;

    case 'transfert':
      var dureeE = _dureeElectrons(cy);
      for (i = 0; i < cy.electrons.length; i++) {
        cy.electrons[i].s = Math.max(0, Math.min(1, (cy.t - cy.electrons[i].retard) / dureeE));
      }
      _libererAtomesOxydes(cy, cy.t);
      if (cy.t >= cy.dTransfert) _phase(cy, 'transfo');
      break;

    case 'transfo':
      _libererAtomesOxydes(cy, cy.dTransfert + cy.t);
      if (cy.t >= _dureeTransfo(cy)) {
        // Les atomes formés restent là où les ions se sont collés ; acide :
        // les molécules de dihydrogène formées s'éloignent vers le haut
        _deposer(cy);
        if (sim.solution === 'H') _lancerH2(cy);
        if (formeReduite(sim.solution) === 'dissous') _lancerReduits(cy);
        // Les ions formés quittent leur case comme dans l'onglet Pile :
        // court écart en ligne droite vers la solution (derrière le dépôt,
        // la scène étant la projection d'un volume), puis ils rejoignent
        // les ions de fond là où ils sont arrivés. La population du fond
        // est ensuite ajustée à l'avancement (_majPopulation).
        for (i = 0; i < cy.atomes.length; i++) {
          at = cy.atomes[i];
          loupe.grille[at.r][at.c] = '';
          at.garder = true;
          at.chemin = [{ u: at.u, v: at.v },
                       _pointEloigne(at.u, at.v, 2.6 + Math.random() * 1.2, (Math.random() - 0.5) * 2.4)];
          at.retard = i * 0.3;
        }
        _phase(cy, 'depart');
      }
      break;

    case 'depart':
      var fin = 0;
      for (i = 0; i < cy.atomes.length; i++) {
        at = cy.atomes[i];
        s = (cy.t - at.retard) / D_DEPART;
        var q = _bezier(at.chemin, _lisse(s));
        at.u = q.u; at.v = q.v;
        // Il prend peu à peu l'aspect des ions de fond
        at.alpha = 1 - (1 - ALPHA_FOND) * _lisse((s - 0.35) / 0.65);
        fin = Math.max(fin, at.retard + D_DEPART);
      }
      // Forme réduite dissoute : même trajet que les ions du métal
      for (i = 0; i < (cy.reduits || []).length; i++) {
        var rd = cy.reduits[i], sr = (cy.t - rd.retard) / D_DEPART;
        var qr = _bezier(rd.chemin, _lisse(sr));
        rd.u = qr.u; rd.v = qr.v;
        rd.alpha = 1 - (1 - ALPHA_FOND) * _lisse((sr - 0.35) / 0.65);
        fin = Math.max(fin, rd.retard + D_DEPART);
      }
      var h2Arrives = _majH2(cy, dt);
      if (cy.t >= fin && h2Arrives) {
        for (i = 0; i < cy.atomes.length; i++) if (cy.atomes[i].garder) _versFond(cy.atomes[i]);
        for (i = 0; i < (cy.reduits || []).length; i++) if (cy.reduits[i].garder) _ajouterRed(cy.reduits[i]);
        _phase(cy, 'fini');
      }
      break;

    case 'rebond':
      io = cy.ions[0];
      s = cy.t / D_REBOND;
      var w = _bezier(io.chemin, _lisse(s));
      io.u = w.u; io.v = w.v;
      io.ang = _angContact(io) + io.va * cy.t;    // elle reprend sa lente rotation
      io.alpha = 1 - (1 - ALPHA_FOND) * _lisse((s - 0.35) / 0.65);
      if (cy.t >= D_REBOND) { _oxVersFond(io); _phase(cy, 'fini'); }
      break;
  }
}

function _phase(cy, ph) { cy.phase = ph; cy.t = 0; }

// Les ions réduits deviennent des atomes du dépôt, à leur point de
// contact. Ce point est en coordonnées du réseau (un cycle ne démarre
// que réseau immobile, offX = offY = 0) : le dépôt suit la lame.
function _deposer(cy) {
  if (formeReduite(sim.solution) !== 'depot') return;   // dihydrogène, ou forme réduite dissoute
  for (var i = 0; i < cy.ions.length; i++) {
    loupe.depots.push({ u: cy.ions[i].pu, v: cy.ions[i].pv });
  }
}

// ── Acide : ions H⁺ réduits deux à deux en molécules H₂ ───────────────
// Les ions du cycle sont rangés de haut en bas (sites limitrophes) : ils
// s'associent par paires voisines, (0, 1), (2, 3)… Pendant la phase
// 'transfo', chaque H⁺ devient un atome H (première moitié) puis les deux
// atomes se rapprochent jusqu'à former la molécule (seconde moitié), un
// peu écartée de la surface.
var D_LIAISON_H2 = 0.27;            // demi-longueur de la molécule (cf. PL_MOTIFS.H2)
function _pairesH2(cy) {
  var L = [];
  for (var i = 0; i + 1 < cy.ions.length; i += 2) {
    var a = cy.ions[i], b = cy.ions[i + 1];
    var du = b.pu - a.pu, dv = b.pv - a.pv, d = Math.hypot(du, dv) || 1;
    // Écart de la surface : le long de la normale moyenne des deux sites
    var nu = (a.nu || 1) + (b.nu || 1), nv = (a.nv || 0) + (b.nv || 0), n = Math.hypot(nu, nv) || 1;
    L.push({ a: a, b: b, u: (a.pu + b.pu) / 2 + 0.3 * nu / n, v: (a.pv + b.pv) / 2 + 0.3 * nv / n,
             eu: du / d, ev: dv / d, ang: Math.atan2(dv, du) });
  }
  return L;
}
// Position de l'ion io de la paire P à l'instant k (0 → 1) de la phase 'transfo'
function _posTransfoH(P, io, k) {
  var s = _lisse(Math.max(0, 2 * k - 1)), sg = io === P.a ? -1 : 1;
  var cu = P.u + sg * D_LIAISON_H2 * P.eu, cv = P.v + sg * D_LIAISON_H2 * P.ev;
  return { u: io.pu + (cu - io.pu) * s, v: io.pv + (cv - io.pv) * s };
}
// Molécules formées : elles remontent le long de la lame jusqu'à la bulle
// accrochée en haut de la loupe, où une place leur est réservée (plusieurs
// molécules d'un même cycle y vont en même temps)
function _lancerH2(cy) {
  var P = _pairesH2(cy);
  cy.h2 = [];
  if (!loupe.bulleH2) loupe.bulleH2 = { n: 0, attendus: 0 };
  for (var i = 0; i < P.length; i++) {
    cy.h2.push({ u0: P[i].u, v0: P[i].v, u: P[i].u, v: P[i].v, ang0: P[i].ang, ang: P[i].ang,
                 retard: i * 0.25, t: 0, rang: loupe.bulleH2.n + loupe.bulleH2.attendus++, arrive: false,
                 duree: Math.max(1.2, Math.abs(P[i].v - V_BULLE_LOUPE) / 2.2) });
  }
}

// ── Oxydant dont la forme réduite reste dissoute (Fe³⁺ → Fe²⁺, I₂ → 2 I⁻)
// Pas de dépôt : en phase 'transfo', Fe³⁺ devient Fe²⁺ sur place ; la
// molécule I₂, couchée contre la surface, se scinde en deux ions I⁻ qui
// s'écartent. Puis, en phase 'depart', ces espèces quittent la lame comme
// les ions du métal (cy.reduits) : elles restent dans la loupe tant que le
// fond en compte moins que ne le veut l'avancement, sinon elles en sortent.
var ECART_I = 0.38;                 // demi-longueur de la molécule I₂ (cf. PL_MOTIFS.I2)
var ECART_I_FINAL = 0.7;            // ions iodure écartés en fin de transformation

// Positions des entités réduites d'une entité oxydante io, à l'instant k
// (0 → 1) de la phase 'transfo' ; molécule couchée le long de la surface
function _posReduits(io, k) {
  if (!oxydant(sim.solution).molecule) return [{ u: io.pu, v: io.pv }];
  var e = ECART_I + (ECART_I_FINAL - ECART_I) * _lisse(k), tu = -(io.nv || 0), tv = io.nu || 1;
  return [{ u: io.pu - e * tu, v: io.pv - e * tv }, { u: io.pu + e * tu, v: io.pv + e * tv }];
}
function _lancerReduits(cy) {
  var n = 0;
  cy.reduits = [];
  for (var i = 0; i < cy.ions.length; i++) {
    var P = _posReduits(cy.ions[i], 1);
    for (var j = 0; j < P.length; j++, n++) {
      var dest = _pointEloigne(P[j].u, P[j].v, 2.6 + Math.random() * 1.2, (Math.random() - 0.5) * 2.4);
      cy.reduits.push({ u: P[j].u, v: P[j].v, alpha: 1, garder: true, retard: 0.15 + n * 0.25,
                        chemin: [{ u: P[j].u, v: P[j].v }, dest] });
    }
  }
}

// Oxydant de la solution, dessiné tel quel : ion, ou molécule I₂ (ang :
// orientation ; par défaut couchée le long de la verticale)
function _dessinerOxydant(ctx, x, y, alpha, ang) {
  if (alpha <= 0) return;
  if (!oxydant(sim.solution).molecule) { _dessinerIon(ctx, x, y, sim.solution, alpha, R_ION); return; }
  var a = ang === undefined ? Math.PI / 2 : ang;
  var cu = Math.cos(a) * ECART_I, cv = Math.sin(a) * ECART_I;
  _dessinerAtomeL(ctx, x - cu, y - cv, 'I', null, alpha);
  _dessinerAtomeL(ctx, x + cu, y + cv, 'I', null, alpha);
}
// Entité réduite dissoute (Fe²⁺ : ion du fer ; I⁻ : anion)
function _dessinerReduit(ctx, x, y, alpha) {
  var R = oxydant(sim.solution).red;
  if (R.k === 'anion') _dessinerAnion(ctx, x, y, R.sym, alpha);
  else _dessinerIon(ctx, x, y, R.sym, alpha, R_ION);
}
// Transformation sur place (Fe³⁺ → Fe²⁺ ; I₂ → 2 I⁻) : kM règle l'écart
// des ions I⁻ (phase 'transfo'), k le changement d'aspect et de charge
// (au moment où les électrons arrivent)
function _dessinerTransfoReduit(ctx, io, kM, k, dx, dy) {
  var O = oxydant(sim.solution), P = _posReduits(io, kM), s = _lisse(k), i;
  if (O.molecule) {
    // Atomes I qui deviennent ions iodure (couleur, étiquette)
    var rgbA = couleurRGB(PL_ATOMES_MOL.I.couleur), rgbI = couleurRGB(ANIONS.I.couleur);
    for (i = 0; i < P.length; i++) {
      var rgb = melange(rgbA, rgbI, s), r = PL_ATOMES_MOL.I.r + (R_ANION - PL_ATOMES_MOL.I.r) * s;
      _sphere(ctx, P[i].u + dx, P[i].v + dy, r, rgb, 1);
      ctx.strokeStyle = rgbCss(nuance(rgb, -0.4), 0.7);
      ctx.lineWidth = 0.03;
      ctx.stroke();
      _etiquette(ctx, P[i].u + dx, P[i].v + dy, s > 0.5 ? O.redTexte : 'I', 0.3, rgb, 1);
    }
    return;
  }
  var rgb2 = melange(couleurRGB(O.ion), couleurRGB(METAUX[O.red.sym].ion), s);
  _sphere(ctx, P[0].u + dx, P[0].v + dy, R_ION, rgb2, 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 0.05;
  ctx.stroke();
  _etiquette(ctx, P[0].u + dx, P[0].v + dy, s > 0.5 ? O.redTexte : O.texte, 0.27, rgb2, 1);
}

// ── Bulle de dihydrogène accrochée à la lame (comme dans l'onglet Pile) ──
// Elle se forme en haut de la loupe, contre la surface, et grossit à
// chaque molécule reçue ; à N_BULLE_LOUPE molécules, plus aucune en route,
// elle se détache et monte. On voit ses molécules à l'intérieur (même
// dessin que les loupes de l'onglet Pile : _rayonBulle, _placesBulle).
var N_BULLE_LOUPE = 3;
var V_BULLE_LOUPE = 1.5;           // hauteur (cases) du centre de la bulle accrochée
var V_MONTEE_LOUPE = 1.6;          // montée d'une bulle détachée (cases/s)

// Centre de la bulle accrochée (n molécules), en coordonnées du réseau :
// elle touche la surface de la lame à sa hauteur
function _centreBulleH2(n) {
  var f = _fronts(), r = Math.floor(V_BULLE_LOUPE);
  return { u: Math.max(f[r], -1) + 0.5 + R_ATOME + _rayonBulle(Math.max(1, n)), v: V_BULLE_LOUPE };
}
function _placeBulleH2(i, n) {
  var c = _centreBulleH2(n), p = _placesBulle(i, n);
  return { u: c.u + p.du, v: c.v + p.dv, ang: p.ang };
}
function _gonflerBulleH2() {
  var b = loupe.bulleH2;
  b.n++;
  b.attendus = Math.max(0, b.attendus - 1);
  if (b.n >= N_BULLE_LOUPE && !b.attendus) _detacherBulleH2();
}
// La bulle part (assez grosse, ou lame retirée) : elle ne suit plus la lame
function _detacherBulleH2() {
  var b = loupe.bulleH2;
  if (b && b.n > 0) {
    var c = _centreBulleH2(b.n);
    loupe.bullesH2.push({ u: c.u + loupe.offX, v: c.v + loupe.offY, n: b.n });
  }
  loupe.bulleH2 = null;
}
function _majBullesLoupe(dt) {
  var B = loupe.bullesH2;
  for (var k = B.length - 1; k >= 0; k--) {
    B[k].v -= V_MONTEE_LOUPE * dt;
    B[k].u += 0.35 * dt;
    if (B[k].v < -_rayonBulle(B[k].n) - 0.5) B.splice(k, 1);
  }
}
// Molécules d'un cycle qui rejoignent la bulle ; renvoie vrai quand
// toutes y sont
function _majH2(cy, dt) {
  var fini = true;
  for (var i = 0; i < (cy.h2 || []).length; i++) {
    var m = cy.h2[i];
    if (m.arrive) continue;
    fini = false;
    m.t += dt;
    var s = _lisse((m.t - m.retard) / m.duree);
    var pl = loupe.bulleH2 ? _placeBulleH2(m.rang, m.rang + 1) : { u: m.u0, v: m.v0, ang: m.ang0 };
    m.u = m.u0 + (pl.u - m.u0) * s;
    m.v = m.v0 + (pl.v - m.v0) * s;
    m.ang = _angVers(m.ang0, pl.ang, s);
    if (m.t - m.retard >= m.duree) {
      m.arrive = true;
      if (loupe.bulleH2) _gonflerBulleH2();
    }
  }
  return fini;
}

// Bulle : enveloppe claire où l'on voit ses molécules, reflet (cf.
// _dessinerBulleL de pile-loupe.js, sans le miroir des électrodes de droite)
function _dessinerBulleH2(ctx, x, y, n, alpha) {
  var r = _rayonBulle(n);
  ctx.fillStyle = 'rgba(255,255,255,' + 0.5 * alpha + ')';
  ctx.strokeStyle = 'rgba(70,100,130,' + 0.75 * alpha + ')';
  ctx.lineWidth = 0.05;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  for (var i = 0; i < n; i++) {
    var p = _placesBulle(i, n);
    _dessinerH2(ctx, x + p.du, y + p.dv, p.ang, alpha);
  }
  ctx.strokeStyle = 'rgba(255,255,255,' + 0.9 * alpha + ')';
  ctx.lineWidth = 0.06;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.86, -2.6, -1.8);
  ctx.stroke();
}

// Atome H en cours de formation (t : 0 ion H⁺ → 1 atome H) et molécule H₂
// (atomes dessinés comme dans les loupes de l'onglet Pile)
function _dessinerTransitionH(ctx, x, y, t) {
  var k = _lisse(t), A = PL_ATOMES_MOL.H;
  var r = R_ION + (A.r - R_ION) * k;
  var rgb = melange(couleurRGB(AUTRES_OXYDANTS.H.ion), couleurRGB(A.couleur), k);
  _sphere(ctx, x, y, r, rgb, 1);
  ctx.strokeStyle = k < 0.5 ? 'rgba(255,255,255,' + 0.9 * (1 - k) + ')' : rgbCss(nuance(rgb, -0.4), 0.7);
  ctx.lineWidth = 0.04;
  ctx.stroke();
  _etiquette(ctx, x, y, k > 0.5 ? 'H' : 'H⁺', k > 0.5 ? A.r * 0.85 : 0.27, rgb, 1);
}
function _dessinerH2(ctx, x, y, ang, alpha) {
  var cu = Math.cos(ang) * D_LIAISON_H2, cv = Math.sin(ang) * D_LIAISON_H2;
  _dessinerAtomeL(ctx, x - cu, y - cv, 'H', null, alpha);
  _dessinerAtomeL(ctx, x + cu, y + cv, 'H', null, alpha);
}

// Lame retirée pendant un cycle : un échange commencé est mené à son terme
// (il a déjà eu lieu), un ion encore en approche s'efface.
function _interrompre() {
  for (var i = 0; i < loupe.cycles.length; i++) {
    var cy = loupe.cycles[i], k, io, at;
    var echange = cy.reagit && (cy.phase === 'transfert' || cy.phase === 'transfo' || cy.phase === 'depart');
    if (echange) {
      for (k = 0; k < cy.atomes.length; k++) {
        at = cy.atomes[k];
        if (cy.phase !== 'depart') loupe.grille[at.r][at.c] = '';
        else if (at.garder) _versFond(at);
        else if (at.alpha > 0) loupe.fantomes.push({ u: at.u, v: at.v, sym: sim.metal, alpha: at.alpha });
      }
      if (cy.phase !== 'depart') _deposer(cy);   // en départ, c'est déjà fait
    } else {
      for (k = 0; k < cy.ions.length; k++) {
        io = cy.ions[k];
        if (io.fond) { io.fond.pris = false; io.fond.retour = false; }   // ion de fond jamais parti : il reste
        else if (cy.phase === 'rebond') _oxVersFond(io);                 // il retournait dans la solution
        else if (io.alpha > 0) loupe.fantomes.push({ u: io.u, v: io.v, sym: sim.solution, alpha: io.alpha, ang: io.ang });
      }
      for (k = 0; k < cy.atomes.length; k++) {
        at = cy.atomes[k];
        if (loupe.grille[at.r][at.c] === 'O') loupe.grille[at.r][at.c] = 'M';
      }
    }
  }
  loupe.cycles = [];
  // Acide : la bulle accrochée part avec ce qu'elle contient (les
  // molécules encore en route disparaissent avec leur cycle)
  _detacherBulleH2();
}

function _majFantomes(dt) {
  for (var i = loupe.fantomes.length - 1; i >= 0; i--) {
    loupe.fantomes[i].alpha -= dt / 0.5;
    if (loupe.fantomes[i].alpha <= 0) loupe.fantomes.splice(i, 1);
  }
}

// ── Amas du dépôt qui se détachent et tombent ─────────────────────────
// Seul le dépôt tombe : les atomes de la lame ne partent qu'en s'oxydant.
// Chaque amas devient un solide rigide (positions relatives à son centre),
// en coordonnées de la loupe : il ne suit plus la lame.
function _lancerChutes(liste) {
  if (!liste.length) return;
  var retirer = {}, i, k;
  for (i = 0; i < liste.length; i++) {
    var a = liste[i], cu = 0, cv = 0;
    for (k = 0; k < a.length; k++) {
      cu += loupe.depots[a[k]].u / a.length;
      cv += loupe.depots[a[k]].v / a.length;
      retirer[a[k]] = true;
    }
    var atomes = [];
    for (k = 0; k < a.length; k++) {
      atomes.push({ du: loupe.depots[a[k]].u - cu, dv: loupe.depots[a[k]].v - cv });
    }
    loupe.chutes.push({
      atomes: atomes, u: cu + loupe.offX, v: cv + loupe.offY,
      vu: 0.5 + Math.random() * 0.3, vv: 0.4 * V_LIM_CHUTE, // s'écarte de la lame en tombant
      ang: 0, om: (Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.35),
      phi: Math.random() * 6.28, t: 0, sym: sim.solution
    });
  }
  var reste = [];
  for (i = 0; i < loupe.depots.length; i++) if (!retirer[i]) reste.push(loupe.depots[i]);
  loupe.depots = reste;
}

// Position (coordonnées de la loupe) de l'atome k d'un amas qui tombe
function _posChute(ch, k) {
  var a = ch.atomes[k], cs = Math.cos(ch.ang), sn = Math.sin(ch.ang);
  return { u: ch.u + a.du * cs - a.dv * sn, v: ch.v + a.du * sn + a.dv * cs };
}

function _majChutes(dt) {
  var amort = Math.exp(-dt / TAU_CHUTE);
  for (var i = loupe.chutes.length - 1; i >= 0; i--) {
    var ch = loupe.chutes[i], k;
    ch.t += dt;
    var go = _lisse(ch.t / D_DECOLLE);         // 0 pendant le décollement → 1
    // Vitesse limite atteinte en douceur (frottement visqueux) ; dérive
    // latérale lente, qui oscille un peu
    var cibleV = V_LIM_CHUTE * go, cibleU = 0.18 * go * Math.sin(1.6 * ch.t + ch.phi);
    ch.vv = cibleV + (ch.vv - cibleV) * amort;
    ch.vu = cibleU + (ch.vu - cibleU) * amort;
    ch.u += ch.vu * dt;
    ch.v += ch.vv * dt;
    ch.ang += ch.om * go * dt;
    _chuteHorsSolide(ch);
    // Sorti par le bas de la loupe
    var bas = true;
    for (k = 0; k < ch.atomes.length; k++) {
      if (_posChute(ch, k).v < CV + RC + R_ATOME + 0.2) { bas = false; break; }
    }
    if (bas || ch.t > 15) loupe.chutes.splice(i, 1);
  }
}

// L'amas qui tombe glisse le long de la lame et du dépôt resté accroché
// au lieu de les traverser : il est repoussé hors des atomes qu'il touche,
// plutôt vers la solution (droite), pour ne jamais rester posé dessus.
function _chuteHorsSolide(ch) {
  var dmin = 2 * R_ATOME, j, k;
  for (k = 0; k < ch.atomes.length; k++) {
    var p = _posChute(ch, k);
    var obst = [];
    if (loupe.presente) {
      var cs = _caseSous(p.u, p.v);
      for (var r = cs.r - 1; r <= cs.r + 1; r++) {
        for (var c = cs.c - 1; c <= cs.c + 1; c++) {
          if (_case(c, r) !== '') obst.push({ u: c + 0.5 + loupe.offX, v: r + 0.5 + loupe.offY });
        }
      }
      for (j = 0; j < loupe.depots.length; j++) {
        obst.push({ u: loupe.depots[j].u + loupe.offX, v: loupe.depots[j].v + loupe.offY });
      }
    }
    for (j = 0; j < obst.length; j++) {
      var du = p.u - obst[j].u, dv = p.v - obst[j].v, d = Math.hypot(du, dv);
      if (d >= dmin) continue;
      var nu = d > 1e-6 ? du / d : 1, nv = d > 1e-6 ? dv / d : 0;
      if (nu < 0.5) { nu = 0.5; var n = Math.hypot(nu, nv); nu /= n; nv /= n; }
      ch.u += nu * (dmin - d);
      ch.v += nv * (dmin - d);
      p.u += nu * (dmin - d);
      p.v += nv * (dmin - d);
      ch.vu = Math.max(ch.vu, 0.3);
    }
  }
}

// La lame rongée recule : on décale le réseau de n colonnes (du métal
// massif entre par la gauche) et il glisse en douceur grâce à offX.
function _glisser(n) {
  for (var k = 0; k < n; k++) {
    for (var r = 0; r < NR; r++) {
      loupe.grille[r].pop();
      loupe.grille[r].unshift('M');
    }
  }
  for (var i = 0; i < loupe.depots.length; i++) loupe.depots[i].u += n;
  loupe.offX -= n;
}

// ── Ions de fond : mouvement brownien lent ────────────────────────────
function _brownien(dt) {
  var P = loupe.fond, i, j, p, q;
  var amort = Math.exp(-GAMMA * dt), bruit = SIGMA * Math.sqrt(dt);
  for (i = 0; i < P.length; i++) {
    p = P[i];
    p.vu = p.vu * amort + bruit * _gauss();
    p.vv = p.vv * amort + bruit * _gauss();
    p.u += p.vu * dt;
    p.v += p.vv * dt;
    if (p.va) p.ang += p.va * dt;
  }
  // Chocs entre ions de fond (les spectateurs masqués n'interviennent pas)
  for (i = 0; i < P.length; i++) {
    p = P[i];
    if (p.type === 'anion' && !sim.showSpectateurs) continue;
    for (j = i + 1; j < P.length; j++) {
      q = P[j];
      if (q.type === 'anion' && !sim.showSpectateurs) continue;
      var du = q.u - p.u, dv = q.v - p.v;
      var d = Math.sqrt(du * du + dv * dv), dmin = p.r + q.r + 0.04;
      if (d < dmin && d > 1e-6) {
        var nu = du / d, nv = dv / d, rec = (dmin - d) / 2;
        p.u -= nu * rec; p.v -= nv * rec;
        q.u += nu * rec; q.v += nv * rec;
      }
    }
  }
  // Bord de la loupe
  for (i = 0; i < P.length; i++) {
    p = P[i];
    var dx = p.u - CU, dy = p.v - CV, dc = Math.sqrt(dx * dx + dy * dy), lim = RC - p.r;
    if (dc > lim) {
      var nx = dx / dc, ny = dy / dc;
      p.u = CU + nx * lim; p.v = CV + ny * lim;
      var vr = p.vu * nx + p.vv * ny;
      if (vr > 0) { p.vu -= 2 * vr * nx; p.vv -= 2 * vr * ny; }
    }
  }
}

// Repousse un ion de fond hors des cases occupées du réseau
function _sortirDuSolide(p) {
  if (!loupe.presente) return;
  var cs = _caseSous(p.u, p.v);
  if (_case(cs.c, cs.r) !== '') {
    // Centre dans une case pleine (la lame descend sur lui, ou le réseau
    // glisse) : on le replace dans la première case libre à droite.
    var k = cs.c + 1;
    while (k < NC + 1 && _case(k, cs.r) !== '') k++;
    p.u = k + 0.5 + loupe.offX;
    p.vu = Math.abs(p.vu);
    cs = _caseSous(p.u, p.v);
  }
  for (var dc = -1; dc <= 1; dc++) {
    for (var dr = -1; dr <= 1; dr++) {
      var c = cs.c + dc, r = cs.r + dr;
      if (_case(c, r) === '') continue;
      var x0 = c + loupe.offX, y0 = r + loupe.offY;
      var px = Math.max(x0, Math.min(x0 + 1, p.u));
      var py = Math.max(y0, Math.min(y0 + 1, p.v));
      var du = p.u - px, dv = p.v - py, d = Math.sqrt(du * du + dv * dv);
      if (d < p.r && d > 1e-6) {
        var nu = du / d, nv = dv / d;
        p.u += nu * (p.r - d); p.v += nv * (p.r - d);
        var vn = p.vu * nu + p.vv * nv;
        if (vn < 0) { p.vu -= 2 * vn * nu; p.vv -= 2 * vn * nv; }
      }
    }
  }
  // Atomes du dépôt (hors grille)
  for (var i = 0; i < loupe.depots.length; i++) {
    var ex = p.u - (loupe.depots[i].u + loupe.offX), ey = p.v - (loupe.depots[i].v + loupe.offY);
    var de = Math.sqrt(ex * ex + ey * ey), dm = R_ATOME + p.r;
    if (de < dm && de > 1e-6) {
      var mx = ex / de, my = ey / de;
      p.u += mx * (dm - de); p.v += my * (dm - de);
      var vm = p.vu * mx + p.vv * my;
      if (vm < 0) { p.vu -= 2 * vm * mx; p.vv -= 2 * vm * my; }
    }
  }
  // (les amas qui tombent ne repoussent pas les ions de fond : ils passent
  // devant eux, la scène étant la projection d'un volume)
}

// ══════════════════════════════════════════════════════════════════════
//  Rendu
// ══════════════════════════════════════════════════════════════════════

function dessinerLoupe(ctx) {
  var s = disp.lr / RC;                 // taille d'une case en px
  var ox = disp.lx - RC * s, oy = disp.ly - RC * s;
  var i;
  echelleParticules = s;

  _dessinerTraitsLoupe(ctx);

  ctx.save();
  ctx.beginPath();
  ctx.arc(disp.lx, disp.ly, disp.lr, 0, Math.PI * 2);
  ctx.clip();

  // Fond : la solution, teintée comme dans le bécher mais plus clair (les
  // ions doivent rester lisibles) ; bleu pâle si incolore
  var sol = couleurSolution();
  ctx.fillStyle = rgbCss(melange([255, 255, 255], sol.rgb, 0.3 - 0.08 * sol.intensite));
  ctx.fillRect(disp.lx - disp.lr, disp.ly - disp.lr, 2 * disp.lr, 2 * disp.lr);

  ctx.translate(ox, oy);
  ctx.scale(s, s);

  // ── Ions de fond, estompés ──
  for (i = 0; i < loupe.fond.length; i++) {
    var f = loupe.fond[i];
    if (f.type === 'anion') {
      if (sim.showSpectateurs) _dessinerAnion(ctx, f.u, f.v, f.sym, ALPHA_ANION);
    } else if (f.type === 'ox') {
      _dessinerOxydant(ctx, f.u, f.v, ALPHA_FOND * f.vis, f.ang);
    } else if (f.type === 'red') {
      _dessinerReduit(ctx, f.u, f.v, ALPHA_FOND * f.vis);
    } else {
      _dessinerIon(ctx, f.u, f.v, f.sym, ALPHA_FOND * f.vis, R_ION);
    }
  }

  // ── Bulles de dihydrogène détachées qui montent (acide) ──
  for (i = 0; i < loupe.bullesH2.length; i++) {
    var bl = loupe.bullesH2[i];
    _dessinerBulleH2(ctx, bl.u, bl.v, bl.n, Math.max(0, Math.min(1, (bl.v + _rayonBulle(bl.n) + 0.5) / 1.5)));
  }

  // ── Ions formés qui quittent la lame : DERRIÈRE le réseau et les
  //    atomes formés (ils glissent derrière eux, comme dans un volume) ──
  for (i = 0; i < loupe.cycles.length; i++) {
    var cy = loupe.cycles[i];
    if (cy.phase !== 'depart') continue;
    for (var k = 0; k < cy.atomes.length; k++) {
      var at = cy.atomes[k];
      if (at.alpha <= 0) continue;
      _halo(ctx, at.u, at.v, R_ION, COUL_OX, Math.max(0, 1 - cy.t / 1.3) * at.alpha, 0.5);
      _dessinerIon(ctx, at.u, at.v, sim.metal, at.alpha, R_ION);
    }
  }

  // ── Réseau métallique ──
  if (loupe.presente) {
    var dx = loupe.offX, dy = loupe.offY;
    var colM = couleurRGB(METAUX[sim.metal].atome);
    // Masse métallique derrière les atomes de la lame
    ctx.fillStyle = rgbCss(nuance(colM, 0.55));
    for (var r = 0; r < NR; r++) {
      var y = r + dy;
      if (y > NR || y + 1 < 0) continue;
      var cmax = -1;
      while (cmax + 1 < NC && (loupe.grille[r][cmax + 1] === 'M' || loupe.grille[r][cmax + 1] === 'O')) cmax++;
      ctx.fillRect(-1.5 + dx, y, cmax + 2.5, 1.02);
    }
    for (r = 0; r < NR; r++) {
      for (var c = -1; c < NC; c++) {
        var ch = c < 0 ? 'M' : loupe.grille[r][c];
        if (ch === 'M') _dessinerAtome(ctx, c + 0.5 + dx, r + 0.5 + dy, sim.metal, 1);
      }
    }
    // Ions en approche qui se glissent derrière le dépôt (dépôt poreux,
    // projection d'un volume) : dessinés sous lui
    for (i = 0; i < loupe.cycles.length; i++) {
      if (loupe.cycles[i].phase === 'approche') _dessinerIonsApproche(ctx, loupe.cycles[i], true);
    }
    // Dépôt : atomes restés là où les ions se sont collés
    for (i = 0; i < loupe.depots.length; i++) {
      _dessinerAtome(ctx, loupe.depots[i].u + dx, loupe.depots[i].v + dy, sim.solution, 1);
    }
    // Bulle de dihydrogène accrochée à la lame (acide)
    if (loupe.bulleH2 && loupe.bulleH2.n > 0) {
      var cb = _centreBulleH2(loupe.bulleH2.n);
      _dessinerBulleH2(ctx, cb.u + dx, cb.v + dy, loupe.bulleH2.n, 1);
    }
  }

  // ── Amas de dépôt qui tombent (ils sortent par le bas de la loupe) ──
  for (i = 0; i < loupe.chutes.length; i++) {
    var ch = loupe.chutes[i];
    for (var a = 0; a < ch.atomes.length; a++) {
      var pc = _posChute(ch, a);
      _dessinerAtome(ctx, pc.u, pc.v, ch.sym, 1);
    }
  }

  for (i = 0; i < loupe.fantomes.length; i++) {
    var g = loupe.fantomes[i];
    if (g.sym === sim.solution) _dessinerOxydant(ctx, g.u, g.v, Math.max(0, g.alpha), g.ang);
    else _dessinerIon(ctx, g.u, g.v, g.sym, Math.max(0, g.alpha), R_ION);
  }

  // ── Acteurs des cycles ──
  for (i = 0; i < loupe.cycles.length; i++) _dessinerCycle(ctx, loupe.cycles[i]);

  ctx.restore();

  // Cadre de la loupe
  ctx.strokeStyle = '#5a6a78';
  ctx.lineWidth = Math.max(2, disp.lr * 0.022);
  ctx.beginPath();
  ctx.arc(disp.lx, disp.ly, disp.lr, 0, Math.PI * 2);
  ctx.stroke();

  _dessinerTextesLoupe(ctx);
}

function _dessinerCycle(ctx, cy) {
  var i, io, at, dx = loupe.offX, dy = loupe.offY;
  var pulse = 0.5 + 0.5 * Math.sin(performance.now() / 170);

  switch (cy.phase) {
    case 'approche':
      // Les atomes engagés dans ce cycle restent dessinés à leur place
      if (cy.reagit) {
        for (i = 0; i < cy.atomes.length; i++) {
          at = cy.atomes[i];
          _dessinerAtome(ctx, at.u + dx, at.v + dy, sim.metal, 1);
        }
      }
      _dessinerIonsApproche(ctx, cy, false);
      break;

    case 'contact':
    case 'transfert':
      // Ions collés contre le métal, atomes qui vont s'oxyder : signalés ;
      // un atome devient ion dès que ses électrons l'ont quitté
      for (i = 0; i < cy.atomes.length; i++) {
        at = cy.atomes[i];
        if (cy.reagit) {
          var kOx = cy.phase === 'transfert' ? _kOx(cy, at, cy.t) : 0;
          _halo(ctx, at.u + dx, at.v + dy, R_ATOME, COUL_OX, 0.9, kOx > 0 ? 1 : pulse);
          if (kOx > 0) _dessinerTransition(ctx, at.u + dx, at.v + dy, sim.metal, kOx, true);
          else _dessinerAtome(ctx, at.u + dx, at.v + dy, sim.metal, 1);
        }
      }
      // Ions oxydants : ils changent au moment où leurs électrons arrivent
      _dessinerIonsReduits(ctx, cy, cy.phase === 'transfert' ? cy.t : -1, 0, dx, dy, pulse);
      if (cy.phase === 'transfert' && sim.showElectrons) {
        for (i = 0; i < cy.electrons.length; i++) {
          var e = cy.electrons[i];
          if (e.s >= 1) continue;
          var p = _surLigne(e.chemin, _lisse(e.s));
          _dessinerElectron(ctx, p.u + dx, p.v + dy);
        }
      }
      break;

    case 'transfo':
      var k = Math.min(1, cy.t / D_TRANSFO);
      for (i = 0; i < cy.atomes.length; i++) {
        at = cy.atomes[i];
        _halo(ctx, at.u + dx, at.v + dy, R_ATOME, COUL_OX, 0.9, 1);
        _dessinerTransition(ctx, at.u + dx, at.v + dy, sim.metal, _kOx(cy, at, cy.dTransfert + cy.t), true);
      }
      _dessinerIonsReduits(ctx, cy, cy.dTransfert + cy.t, k, dx, dy, 1);
      break;

    case 'depart':
      // Les ions formés sont dessinés derrière le réseau et les atomes
      // formés font déjà partie du dépôt (cf. dessinerLoupe) ; acide : les
      // molécules de dihydrogène remontent jusqu'à la bulle
      for (i = 0; i < (cy.h2 || []).length; i++) {
        var m = cy.h2[i];
        if (!m.arrive) _dessinerH2(ctx, m.u + dx, m.v + dy, m.ang, 1);
      }
      // Forme réduite dissoute (Fe²⁺, I⁻) qui s'éloigne
      for (i = 0; i < (cy.reduits || []).length; i++) {
        var rd = cy.reduits[i];
        if (rd.alpha <= 0) continue;
        _halo(ctx, rd.u, rd.v, R_ION, COUL_RED, Math.max(0, 1 - cy.t / 1.3) * rd.alpha, 0.5);
        _dessinerReduit(ctx, rd.u, rd.v, rd.alpha);
      }
      break;

    case 'rebond':
      io = cy.ions[0];
      if (io.alpha > 0) {
        _haloOx(ctx, io.u, io.v, io.ang, io.alpha * Math.max(0, 1 - cy.t / 1.3), 0.5);
        _dessinerOxydant(ctx, io.u, io.v, io.alpha, io.ang);
      }
      break;
  }
}

// Ions oxydants d'un cycle contre la surface. T : temps depuis le début du
// transfert (négatif avant), qui règle leur changement (_kChange : au
// moment où leurs électrons arrivent) ; kM : 0 → 1 au cours de la phase
// 'transfo', qui règle les mouvements qui suivent (atomes H qui se lient
// en H₂, ions I⁻ qui s'écartent).
function _dessinerIonsReduits(ctx, cy, T, kM, dx, dy, pulse) {
  var i, io, kR;
  if (sim.solution === 'H') {
    // H⁺ → H, puis les deux atomes de chaque paire se lient en H₂
    var P = _pairesH2(cy);
    for (i = 0; i < P.length; i++) {
      [P[i].a, P[i].b].forEach(function (ioH) {
        var q = _posTransfoH(P[i], ioH, kM), kH = T < 0 ? 0 : _kChange(ioH, T);
        _halo(ctx, q.u + dx, q.v + dy, R_ION, COUL_RED, 0.9 * (1 - kH), kH > 0 ? 1 : pulse);
        _dessinerTransitionH(ctx, q.u + dx, q.v + dy, kH);
      });
    }
    return;
  }
  for (i = 0; i < cy.ions.length; i++) {
    io = cy.ions[i];
    kR = T < 0 ? 0 : _kChange(io, T);
    _haloOx(ctx, io.pu + dx, io.pv + dy, _angContact(io), 0.9 * (1 - kR), kR > 0 ? 1 : pulse);
    if (kR <= 0) _dessinerOxydant(ctx, io.pu + dx, io.pv + dy, 1, _angContact(io));
    else if (formeReduite(sim.solution) === 'dissous') _dessinerTransfoReduit(ctx, io, kM, kR, dx, dy);
    else _dessinerTransition(ctx, io.pu + dx, io.pv + dy, sim.solution, kR, false);
  }
}

// Ions d'un cycle en approche : ceux qui passent derrière le dépôt
// (derriere = true) ou les autres
function _dessinerIonsApproche(ctx, cy, derriere) {
  for (var i = 0; i < cy.ions.length; i++) {
    var io = cy.ions[i];
    if (io.alpha <= 0 || !!io.derriere !== derriere) continue;
    _haloOx(ctx, io.u, io.v, io.ang, io.alpha * 0.8, 0.5);
    _dessinerOxydant(ctx, io.u, io.v, io.alpha, io.ang);
  }
}

// Halo autour de l'oxydant : cercle autour d'un ion, ovale qui épouse la
// molécule I₂ (ang : son orientation)
function _haloOx(ctx, x, y, ang, alpha, pulse) {
  if (!oxydant(sim.solution).molecule) { _halo(ctx, x, y, R_ION, COUL_RED, alpha, pulse); return; }
  var rI = PL_ATOMES_MOL.I.r;
  _haloAllonge(ctx, x, y, ang === undefined ? Math.PI / 2 : ang, ECART_I + rI, rI, COUL_RED, alpha, pulse);
}

// Halo ovale (molécule de deux atomes) : demi-axes a (le long de ang) et b,
// même marge et même dégradé que _halo
function _haloAllonge(ctx, x, y, ang, a, b, rgb, alpha, pulse) {
  if (alpha <= 0) return;
  var m = 0.1 + 0.07 * pulse, Ra = a + m, Rb = b + m, ext = 0.18;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.scale(1, (Rb + ext) / (Ra + ext));
  var g = ctx.createRadialGradient(0, 0, a * 0.8, 0, 0, Ra + ext);
  g.addColorStop(0, rgbCss(rgb, 0.45 * alpha));
  g.addColorStop(1, rgbCss(rgb, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, Ra + ext, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = rgbCss(rgb, 0.85 * alpha);
  ctx.lineWidth = 0.06;
  ctx.beginPath();
  ctx.ellipse(x, y, Ra, Rb, ang, 0, Math.PI * 2);
  ctx.stroke();
}

// Orientation d'une molécule symétrique (I₂) : de a vers b, à la fraction
// s, par le plus court chemin (à un demi-tour près)
function _angVersSym(a, b, s) {
  var d = Math.atan2(Math.sin(2 * (b - a)), Math.cos(2 * (b - a))) / 2;
  return a + d * s;
}
// Orientation de la molécule posée : couchée le long de la surface
function _angContact(io) { return Math.atan2(io.nu || 1, -(io.nv || 0)); }

// Halo coloré autour d'un acteur du cycle (pulse : 0 → 1)
function _halo(ctx, x, y, r, rgb, alpha, pulse) {
  if (alpha <= 0) return;
  var R = r + 0.1 + 0.07 * pulse;
  var g = ctx.createRadialGradient(x, y, r * 0.8, x, y, R + 0.18);
  g.addColorStop(0, rgbCss(rgb, 0.45 * alpha));
  g.addColorStop(1, rgbCss(rgb, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, R + 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgbCss(rgb, 0.85 * alpha);
  ctx.lineWidth = 0.06;
  ctx.beginPath();
  ctx.arc(x, y, R, 0, Math.PI * 2);
  ctx.stroke();
}

// ── Traits reliant le point visé dans le bécher au cercle de la loupe ──
function _dessinerTraitsLoupe(ctx) {
  var P = sceneVersPx(LOUPE_PX, LOUPE_PY);
  var rs = 2.4 * disp.k;
  var ux = disp.lx - P.x, uy = disp.ly - P.y, d = Math.sqrt(ux * ux + uy * uy);
  if (d < 1) return;
  ux /= d; uy /= d;
  var nx = -uy, ny = ux;
  ctx.save();
  ctx.strokeStyle = 'rgba(90,106,120,0.75)';
  ctx.lineWidth = Math.max(1.2, disp.k * 0.22);
  ctx.setLineDash([disp.k * 1.0, disp.k * 0.8]);
  ctx.beginPath();
  ctx.moveTo(P.x + nx * rs, P.y + ny * rs); ctx.lineTo(disp.lx + nx * disp.lr, disp.ly + ny * disp.lr);
  ctx.moveTo(P.x - nx * rs, P.y - ny * rs); ctx.lineTo(disp.lx - nx * disp.lr, disp.ly - ny * disp.lr);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#5a6a78';
  ctx.lineWidth = Math.max(1.5, disp.k * 0.3);
  ctx.beginPath();
  ctx.arc(P.x, P.y, rs, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ── Particules (coordonnées en cases) ─────────────────────────────────
function _sphere(ctx, x, y, r, rgb, alpha) {
  var g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, rgbCss(nuance(rgb, 0.55), alpha));
  g.addColorStop(0.55, rgbCss(rgb, alpha));
  g.addColorStop(1, rgbCss(nuance(rgb, -0.3), alpha));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Texte lisible sur la couleur de fond (blanc sur foncé, sombre sur clair)
function _couleurTexte(rgb, alpha) {
  var lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  return lum > 165 ? 'rgba(44,62,80,' + alpha + ')' : 'rgba(255,255,255,' + alpha + ')';
}

// Taille d'une case en px de la loupe en cours de dessin : les fonctions
// de dessin des particules servent aussi aux loupes de l'onglet Pile
// (pile-loupe.js), dont le rayon n'est pas celui de disp.
var echelleParticules = 1;

function _etiquette(ctx, x, y, txt, taille, rgb, alpha) {
  ctx.fillStyle = _couleurTexte(rgb, alpha);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  texteEchelle(ctx, txt, x, y + taille * 0.04, taille, '700', echelleParticules);
}

function _dessinerAtome(ctx, x, y, sym, alpha) {
  if (alpha <= 0) return;
  var rgb = couleurRGB(METAUX[sym].atome);
  _sphere(ctx, x, y, R_ATOME, rgb, alpha);
  ctx.strokeStyle = rgbCss(nuance(rgb, -0.45), alpha * 0.8);
  ctx.lineWidth = 0.03;
  ctx.stroke();
  _etiquette(ctx, x, y, sym, 0.36, rgb, alpha);
}

// Ion : plus petit que l'atome, liseré blanc, charge en exposant
function _dessinerIon(ctx, x, y, sym, alpha, r) {
  if (alpha <= 0) return;
  var rgb = couleurRGB(oxydant(sym).ion);
  _sphere(ctx, x, y, r, rgb, alpha);
  ctx.strokeStyle = 'rgba(255,255,255,' + 0.9 * alpha + ')';
  ctx.lineWidth = 0.05;
  ctx.stroke();
  _etiquette(ctx, x, y, ionTexte(sym), 0.27, rgb, alpha);
}

function _dessinerAnion(ctx, x, y, cle, alpha) {
  var rgb = couleurRGB(ANIONS[cle].couleur);
  _sphere(ctx, x, y, R_ANION, rgb, alpha * 0.9);
  ctx.strokeStyle = rgbCss(nuance(rgb, -0.35), alpha * 0.8);
  ctx.lineWidth = 0.03;
  ctx.setLineDash([0.08, 0.06]);
  ctx.stroke();
  ctx.setLineDash([]);
  _etiquette(ctx, x, y, anionTexte(cle), 0.265, rgb, alpha);
}

// Électron : disque bleu marqué « − » (charte du site)
function _dessinerElectron(ctx, x, y) {
  ctx.fillStyle = '#2a6aaa';
  ctx.beginPath();
  ctx.arc(x, y, R_ELECTRON, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 0.035;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - R_ELECTRON * 0.5, y); ctx.lineTo(x + R_ELECTRON * 0.5, y);
  ctx.stroke();
}

// Transition atome ↔ ion. t = 0 → état de départ, t = 1 → état d'arrivée.
// versIon : true pour une oxydation (atome → ion), false pour une réduction.
function _dessinerTransition(ctx, x, y, sym, t, versIon) {
  var k = _lisse(t);
  var fIon = versIon ? k : 1 - k;            // part « ion » de l'apparence
  var r = R_ATOME + (R_ION - R_ATOME) * fIon;
  var rgb = melange(couleurRGB(METAUX[sym].atome), couleurRGB(METAUX[sym].ion), fIon);
  _sphere(ctx, x, y, r, rgb, 1);
  ctx.strokeStyle = 'rgba(255,255,255,' + 0.9 * fIon + ')';
  ctx.lineWidth = 0.05;
  ctx.stroke();
  _etiquette(ctx, x, y, fIon > 0.5 ? ionTexte(sym) : sym, fIon > 0.5 ? 0.27 : 0.36, rgb, 1);
}

// ── Titre et consigne ─────────────────────────────────────────────────
function _dessinerTextesLoupe(ctx) {
  var fs = Math.max(11, disp.lr * 0.075);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = '#5a6a78';
  ctx.font = '600 ' + fs + 'px "Segoe UI", Arial, sans-serif';
  ctx.fillText(trad('Surface de la lame vue à l’échelle des atomes'), disp.lx, disp.ly - disp.lr - fs * 0.4);

  if (loupe.presente) return;
  var msg = trad('Plongez la lame dans la solution');
  ctx.font = '700 ' + fs + 'px "Segoe UI", Arial, sans-serif';
  var w = ctx.measureText(msg).width + fs * 1.4, h = fs * 1.9;
  ctx.fillStyle = 'rgba(253,248,240,0.92)';
  ctx.strokeStyle = '#c8c0b4';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(disp.lx - w / 2, disp.ly - h / 2, w, h, h * 0.3);
  else ctx.rect(disp.lx - w / 2, disp.ly - h / 2, w, h);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2c3e50';
  ctx.textBaseline = 'middle';
  ctx.fillText(msg, disp.lx, disp.ly + fs * 0.05);
}

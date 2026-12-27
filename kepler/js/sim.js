// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  sim.js — État global, données astronomiques et outils mathématiques
//  Chargé en PREMIER (scope global, pas de modules ES).
//
//  Trois états indépendants, un par onglet :
//  - sim1 : 1ʳᵉ loi (vocabulaire de l'ellipse, a et e réglables) ;
//  - sim2 : 2ᵉ loi (loi des aires, a = 1 ua fixé, e réglable) ;
//  - sys3 : 3ᵉ loi (systèmes réels : planètes et lunes de Jupiter).
// ══════════════════════════════════════════════════════════════════════

'use strict';

// ── Constantes physiques ───────────────────────────────────────────────
var JOURS_PAR_AN = 365.25;
// Vitesse orbitale (km/s) d'un corps en orbite circulaire de rayon 1 ua
// autour du Soleil — sert de facteur d'échelle dans la formule vis-viva :
// v = 29,78 × √(2/r − 1/a)  avec r et a en ua.
var V_TERRE_KMS = 29.78;
// Accélération gravitationnelle (mm/s²) subie par un corps à 1 ua du Soleil :
// a = G·M☉/r², soit 1,327·10²⁰ / (1,496·10¹¹)² ≈ 5,93·10⁻³ m/s².
// À une distance r (en ua), a = A_TERRE_MMS2 / r².
var A_TERRE_MMS2 = 5.93;
// Force de gravitation (en 10²² N) subie à 1 ua par une planète de même masse
// que la Terre : F = m·a = 5,97·10²⁴ × 5,93·10⁻³ ≈ 3,54·10²² N. À une distance
// r (en ua), F = F_TERRE_22N / r².
var F_TERRE_22N = 3.54;

// ══════════════════════════════════════════════════════════════════════
//  Mathématiques du mouvement képlérien
// ══════════════════════════════════════════════════════════════════════

// Résout l'équation de Kepler  M = E − e·sin(E)  par la méthode de Newton.
// 20 itérations : à e = 0,99 (max des sliders) et M proche du périhélie,
// Newton partant de E = M fait un grand détour avant de converger (~7-8
// itérations) — la marge est donc confortable, et chaque itération est
// triviale. M peut être quelconque (pas besoin de le ramener dans [0, 2π] :
// E reste alors « déroulé » comme M, ce qui est précisément ce qu'exploite
// le balayage d'aires de la 2ᵉ loi).
function solveKepler(M, e) {
  var E = M;
  for (var i = 0; i < 20; i++) {
    E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  return E;
}

// Demi-petit axe.
function demiPetitAxe(a, e) { return a * Math.sqrt(1 - e * e); }

// Période orbitale (jours) autour du Soleil — 3ᵉ loi : T² = a³ (an, ua).
function periodeJours(a) { return JOURS_PAR_AN * Math.pow(a, 1.5); }

// Position du corps par rapport au foyer occupé par l'attracteur (le Soleil),
// périhélie vers +x, y vers le haut, unités de a.
//   x = a(cos E − e)   ;   y = b·sin E   ;   r = a(1 − e·cos E)
function posKepler(a, e, M) {
  var E = solveKepler(M, e);
  var b = demiPetitAxe(a, e);
  return {
    E: E,
    x: a * (Math.cos(E) - e),
    y: b * Math.sin(E),
    r: a * (1 - e * Math.cos(E))
  };
}

// ══════════════════════════════════════════════════════════════════════
//  Onglets 1 et 2 — état
// ══════════════════════════════════════════════════════════════════════

// Crans du slider « Vitesse d'animation » (jours simulés par seconde réelle),
// communs aux onglets 1 et 2.
var SPEED12 = [
  { v: 10,  label: trad('10 j/s')  },
  { v: 30,  label: trad('30 j/s')  },
  { v: 60,  label: trad('60 j/s')  },
  { v: 120, label: trad('120 j/s') },
  { v: 180, label: trad('180 j/s') }
];

// ── 1ʳᵉ loi : planète fictive, a et e réglables ────────────────────────
// Échelle FIXE du dessin, calibrée sur le maximum du slider a : agrandir a
// doit réellement agrandir l'ellipse à l'écran (une vue auto-échelle
// annulerait visuellement l'effet du slider), et à a constant, augmenter e
// doit aplatir l'ellipse sans changer le grand axe.
var A1_MAX = 4.0;     // valeur max du slider a (ua) — l'échelle tient 2·A1_MAX

var sim1 = {
  a: 3.0,             // demi-grand axe (ua)
  e: 0.50,            // excentricité
  M: 0,               // anomalie moyenne (rad), intégrée dans la boucle
  paused: true,
  speedIdx: 2,        // 60 j/s
  showFoyers: true,   // foyers F, F′, centre O et distance c
  showGrandAxe: true,
  showPetitAxe: true,
  showDistances: false // segments r et r′ (planète → foyers)
};

// ── 2ᵉ loi : a = 1 ua fixé (T = 1 an), e réglable ──────────────────────
var sim2 = {
  a: 1.0,
  e: 0.60,
  M: 0,
  t: 0,               // temps simulé (jours)
  paused: true,
  speedIdx: 2,        // 60 j/s
  deltaT: 30,         // durée de balayage (jours)
  showVitesse: false, // vecteur vitesse (tangent à la trajectoire)
  showRayon: true,    // vecteur position r (Soleil → planète)
  showAccel: false,   // vecteur accélération (planète → Soleil)
  showForce: false,   // force de gravitation exercée par le Soleil sur la planète
  aires: [],          // aires terminées : { E0, E1, aire, colorIdx, tStart, tEnd }
  sweep: null,        // balayage en cours : { Mstart, Mend, tStart, tEnd, colorIdx }
  sweepAutoPause: false // animation relancée automatiquement pour ce balayage : la remettre en pause à la fin
};

var MAX_AIRES = 10;

// Couleurs des aires balayées (remplissage translucide + trait/étiquette).
// Teintes claires : elles sont posées sur le fond « espace » sombre de la
// zone d'animation (et restent lisibles sur le fond blanc du panneau).
var AIRE_COULEURS = [
  { fill: 'rgba(140,190,245,0.42)', stroke: '#8cbef5' },
  { fill: 'rgba(245,160,130,0.42)', stroke: '#f5a082' },
  { fill: 'rgba(126,220,168,0.42)', stroke: '#7edca8' },
  { fill: 'rgba(245,205,120,0.42)', stroke: '#f5cd78' },
  { fill: 'rgba(214,168,248,0.40)', stroke: '#d6a8f8' },
  { fill: 'rgba(130,212,228,0.42)', stroke: '#82d4e4' },
  { fill: 'rgba(245,140,175,0.42)', stroke: '#f58caf' },
  { fill: 'rgba(180,215,110,0.42)', stroke: '#b4d76e' },
  { fill: 'rgba(255,180,90,0.42)',  stroke: '#ffb45a' },
  { fill: 'rgba(160,180,245,0.42)', stroke: '#a0b4f5' }
];

var SUB_CHARS = ['₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉', '₁₀'];

// ══════════════════════════════════════════════════════════════════════
//  Onglet 3 — systèmes réels
// ══════════════════════════════════════════════════════════════════════
//
//  a : demi-grand axe — ua pour les planètes, Gm (10⁶ km) pour les lunes ;
//  T : période de révolution — an pour les planètes, jours pour les lunes ;
//  e : excentricité réelle (les orbites sont tracées comme de vraies
//      ellipses, attracteur au foyer, périhélies alignés vers +x par
//      simplification) ;
//  speeds : crans du slider vitesse, en unité de T par seconde réelle ;
//  couleur : teinte pour les fonds CLAIRS (graphe, tableau du panneau) ;
//  couleurClair : la même teinte éclaircie pour le canvas au fond sombre.

var SYSTEMES = [
  {
    // Fusion des deux groupes précédents : les 8 planètes sur un seul
    // canvas, avec un zoom (échelle log) pour passer de la vue complète
    // (Neptune) aux planètes internes — l'élève « voit » le facteur ~20
    // entre les deux échelles.
    label: trad('Système Solaire'),
    attracteur: { nom: trad('Soleil'), type: 'soleil' },
    uniteA: trad('ua'), uniteT: trad('an'),
    // zoomMax : borne du slider (échelle log, 1 = système complet).
    // presets : vues prédéfinies (zoom animé) ; le zoom « internes » cadre
    // l'aphélie de Mars (30,07·1,010 / 1,524·1,093 ≈ 18,2), et chaque
    // preset pré-sélectionne un cran de vitesse adapté à l'échelle vue.
    zoomMax: 40,
    ceinture: true,     // ceinture d'astéroïdes décorative entre Mars et Jupiter
    presets: [
      { label: trad('Système complet'),   zoom: 1,    speedIdx: 4 },
      { label: trad('Planètes internes'), zoom: 18.2, speedIdx: 2 }
    ],
    // Toute la gamme des deux anciens groupes : les crans « jours » servent
    // zoomé sur les internes, les crans « an » servent en vue complète.
    speeds: [
      { v: 30 / JOURS_PAR_AN,  label: trad('30 j/s')   },
      { v: 60 / JOURS_PAR_AN,  label: trad('60 j/s')   },
      { v: 120 / JOURS_PAR_AN, label: trad('120 j/s')  },
      { v: 0.5,                label: trad('6 mois/s') },
      { v: 1,                  label: trad('1 an/s')   },
      { v: 5,                  label: trad('5 an/s')   }
    ],
    defaultSpeedIdx: 4,
    corps: [
      // T dérivée de a via la 3ᵉ loi idéale (T = a^1,5, orbite képlérienne à
      // 2 corps) plutôt que la période réellement observée : l'écart avec
      // les valeurs mesurées (perturbations planétaires) est < 0,1 %,
      // invisible sur l'animation, mais garantit k = 1,00 tout rond sur le
      // graphe — au lieu d'un k = 0,999 déroutant pour les élèves alors
      // que k = 1 par définition de l'ua et de l'année.
      { nom: trad('Mercure'), a: 0.387,  T: 0.2408, e: 0.206, couleur: '#7a8a96', couleurClair: '#b0bcc6', rayon: 6, type: 'mercure' },
      { nom: trad('Vénus'),   a: 0.723,  T: 0.6148, e: 0.007, couleur: '#c08020', couleurClair: '#e8a848', rayon: 8, type: 'venus' },
      { nom: trad('Terre'),   a: 1.000,  T: 1.0000, e: 0.017, couleur: '#2a6aaa', couleurClair: '#6aa2e0', rayon: 8, type: 'terre' },
      { nom: trad('Mars'),    a: 1.524,  T: 1.8814, e: 0.093, couleur: '#b04020', couleurClair: '#e87850', rayon: 7, type: 'mars' },
      { nom: trad('Jupiter'), a: 5.203,  T: 11.87,  e: 0.049, couleur: '#b07040', couleurClair: '#dc9868', rayon: 11, type: 'jupiter' },
      { nom: trad('Saturne'), a: 9.537,  T: 29.45,  e: 0.057, couleur: '#c8a050', couleurClair: '#e8c878', rayon: 10, type: 'saturne' },
      { nom: trad('Uranus'),  a: 19.19,  T: 84.06,  e: 0.046, couleur: '#4a9aa8', couleurClair: '#70c8d8', rayon: 8, type: 'uranus' },
      { nom: trad('Neptune'), a: 30.07,  T: 164.9,  e: 0.010, couleur: '#3a5aaa', couleurClair: '#7a96e0', rayon: 8, type: 'neptune' }
    ]
  },
  {
    // Satellites terrestres : échelles a et T très étalées (ISS/Hubble en
    // orbite basse, Galileo/GPS en orbite moyenne, géostationnaire, Lune) —
    // rapport Lune/ISS ≈ 57, plus large que celui du Système Solaire (~18).
    // D'où TROIS presets de zoom (au lieu de deux) pour donner un plan
    // lisible à chaque échelle plutôt qu'un compromis flou.
    label: trad('Satellites terrestres'),
    // rayonReel (Mm) : TEST demandé — Terre dessinée à l'échelle réelle du
    // canvas plutôt qu'avec le rayon symbolique habituel (drawSys3). À
    // retirer ce champ pour revenir au rendu stylisé si le test ne
    // convainc pas (rayon terrestre ≈ 94 % du rayon orbital de l'ISS : au
    // zoom « Orbites basses » la Terre frôle les orbites basses ; au zoom
    // « Avec la Lune », dézoomé ×400, elle est réduite à un point).
    attracteur: { nom: trad('Terre'), type: 'terre', rayonReel: 6.371 },
    uniteA: 'Mm', uniteT: trad('j'),           // Mm = 10³ km (Gm serait illisible ici)
    // nom (dans `corps`) du satellite dont on peut tracer la position à la
    // verticale de la Terre (checkbox « Position du satellite
    // géostationnaire », visible seulement pour les systèmes définissant ce
    // champ).
    geoNom: trad('Géostationnaire'),
    zoomMax: 60,
    presets: [
      { label: trad('Orbites basses'),  zoom: 50,  speedIdx: 1 }, // ISS / Hubble
      { label: trad('Orbites hautes'),  zoom: 8.7, speedIdx: 2 }, // GPS / Galileo / géostationnaire
      { label: trad('Orbite lunaire'),  zoom: 1,   speedIdx: 3 }
    ],
    // Non utilisé en pratique (setSysteme() part du 1ᵉʳ preset dès qu'il y
    // en a un) — gardé aligné sur presets[0] par cohérence/filet de sécurité.
    defaultSpeedIdx: 1,
    // Crans en « durée simulée par seconde réelle », de la minute (ISS,
    // T ≈ 93 min) au jour (Lune, T ≈ 27 j).
    speeds: [
      { v: 5 / 1440,   label: trad('5 min/s')  },
      { v: 15 / 1440,  label: trad('15 min/s') },
      { v: 60 / 1440,  label: '1 h/s'    },
      { v: 180 / 1440, label: '3 h/s'    },
      { v: 720 / 1440, label: '12 h/s'   },
      { v: 1,          label: trad('1 j/s')    }
    ],
    corps: [
      // T dérivée de a via la 3ᵉ loi idéale autour de la Terre (orbite
      // képlérienne à 2 corps, GM⊕ = 398 600,4 km³/s² → T[j] = 0,00364265
      // × a[Mm]^1,5), comme pour les planètes du Système Solaire : garantit
      // un alignement net sur la droite modèle plutôt qu'un nuage de points
      // dû aux imprécisions d'arrondi du catalogue.
      // Exception : la Lune garde sa période RÉELLE observée (27,322 j) —
      // contrairement aux satellites artificiels ci-dessus, sa trajectoire
      // est mesurablement perturbée par le Soleil (comme les vraies lunes
      // de Jupiter/Saturne plus bas) ; elle s'écarte donc un peu de la
      // droite, ce qui est le point pédagogique, pas une erreur de calcul.
      //
      // M0 : ISS et Hubble déphasés au départ (orbites presque confondues
      // à l'écran — sans ça, les deux points se superposeraient exactement
      // à t = 0).
      { nom: 'ISS',            a: 6.771,   T: 0.06422, e: 0.0003, M0: 0,        couleur: '#7a8896', couleurClair: '#b4bfc8', rayon: 5 },
      { nom: trad('Hubble'),         a: 6.926,   T: 0.06640, e: 0.0002, M0: Math.PI,  couleur: '#c8a030', couleurClair: '#e8cc78', rayon: 5 },
      { nom: 'GPS',            a: 26.560,  T: 0.49871, e: 0.01,   couleur: '#3a6aa8', couleurClair: '#7aa0d8', rayon: 5 },
      { nom: trad('Galileo'),        a: 29.600,  T: 0.58664, e: 0.0002, couleur: '#2a9070', couleurClair: '#68c8a0', rayon: 5 },
      // Géostationnaire : seul cas où c'est T qui DÉFINIT l'orbite (a en
      // découle), pas l'inverse — un satellite est géostationnaire quand sa
      // période égale exactement le jour SIDÉRAL terrestre (23 h 56 min 04 s
      // = 0,99727 j), pas le jour solaire de 24 h (= 1 j). D'où un T très
      // proche de 1 mais pas rigoureusement égal — valeur exacte du jour
      // sidéral utilisée ici plutôt que le résultat (0,99739) de la formule
      // ci-dessus appliquée à `a` arrondi à 3 chiffres.
      { nom: trad('Géostationnaire'),a: 42.164,  T: 0.99727, e: 0,      couleur: '#8858b0', couleurClair: '#b898d8', rayon: 5 },
      { nom: trad('Lune'),           a: 384.4,   T: 27.322,  e: 0.0549, couleur: '#9098a0', couleurClair: '#c8ccd0', rayon: 9 }
    ]
  },
  {
    label: trad('Lunes de Jupiter'),
    attracteur: { nom: trad('Jupiter'), type: 'jupiter' },
    uniteA: 'Gm', uniteT: trad('j'),
    speeds: [
      { v: 0.25, label: '6 h/s'  },
      { v: 0.5,  label: '12 h/s' },
      { v: 1,    label: trad('1 j/s')  },
      { v: 2,    label: trad('2 j/s')  }
    ],
    defaultSpeedIdx: 2,
    corps: [
      { nom: 'Io',       a: 0.4218, T: 1.769,  e: 0.004, couleur: '#c0a030', couleurClair: '#e8cc58', rayon: 7 },
      { nom: trad('Europe'),   a: 0.6711, T: 3.551,  e: 0.009, couleur: '#6a92b8', couleurClair: '#98c0e8', rayon: 6 },
      { nom: trad('Ganymède'), a: 1.0704, T: 7.155,  e: 0.001, couleur: '#8a7a68', couleurClair: '#c0ac94', rayon: 8 },
      { nom: trad('Callisto'), a: 1.8827, T: 16.69,  e: 0.007, couleur: '#6a5a48', couleurClair: '#a89078', rayon: 7 }
    ]
  },
  {
    // Principales lunes glacées + Titan. Mimas et Japet sont volontairement
    // écartées : Japet orbite 15× plus loin qu'Encelade, l'échelle linéaire
    // écraserait toutes les orbites internes.
    label: trad('Lunes de Saturne'),
    attracteur: { nom: trad('Saturne'), type: 'saturne' },
    uniteA: 'Gm', uniteT: trad('j'),
    speeds: [
      { v: 0.25, label: '6 h/s'  },
      { v: 0.5,  label: '12 h/s' },
      { v: 1,    label: trad('1 j/s')  },
      { v: 2,    label: trad('2 j/s')  }
    ],
    defaultSpeedIdx: 2,
    corps: [
      { nom: trad('Encelade'), a: 0.2380, T: 1.370,  e: 0.005, couleur: '#4a90a0', couleurClair: '#78c8d8', rayon: 4 },
      { nom: trad('Téthys'),   a: 0.2947, T: 1.888,  e: 0.001, couleur: '#8a8a9a', couleurClair: '#b8b8cc', rayon: 6 },
      { nom: trad('Dioné'),    a: 0.3774, T: 2.737,  e: 0.002, couleur: '#9a7a9a', couleurClair: '#c8a8c8', rayon: 6 },
      { nom: trad('Rhéa'),     a: 0.5271, T: 4.518,  e: 0.001, couleur: '#a08850', couleurClair: '#d0b878', rayon: 7 },
      { nom: trad('Titan'),    a: 1.2219, T: 15.95,  e: 0.029, couleur: '#c07830', couleurClair: '#e8a058', rayon: 10 }
    ]
  }
];

var sys3 = {
  sysIdx: 0,
  t: 0,               // temps simulé, en unité de T du système courant
  paused: true,
  // Vue par défaut : preset « Planètes internes » du Système Solaire.
  speedIdx: SYSTEMES[0].presets[1].speedIdx,
  showNoms: true,
  showOrbites: true,
  showGeoLigne: false, // pointillés Terre → satellite géostationnaire (systèmes avec `geoNom`)
  showGraph: false,   // graphe masqué par défaut : place à l'animation
  zoom: SYSTEMES[0].presets[1].zoom,     // zoom canvas courant (systèmes avec zoomMax uniquement)
  zoomCible: SYSTEMES[0].presets[1].zoom, // cible du zoom animé (presets, double-clic)
  graphZoomLinked: true, // graphe asservi au zoom du canvas (Système Solaire)
  modelLin: false,    // droite modèle y = k×x affichée sur le graphe
  axeX: 1,            // exposant de a porté en abscisse  (1, 2 ou 3)
  axeY: 1             // exposant de T porté en ordonnée (1, 2 ou 3)
};

// ══════════════════════════════════════════════════════════════════════
//  Formatage des nombres (convention française : virgule décimale)
// ══════════════════════════════════════════════════════════════════════

function fmtFr(x, dec) {
  return x.toFixed(dec).replace('.', I18n.virgule);
}

// Nombre de décimales adapté à l'ordre de grandeur.
function fmtSmart(x) {
  var ax = Math.abs(x);
  if (ax >= 100) return fmtFr(x, 0);
  if (ax >= 10)  return fmtFr(x, 1);
  if (ax >= 1)   return fmtFr(x, 2);
  return fmtFr(x, 3);
}

// Exposant en exposant Unicode (pour les libellés T², a³…).
function expChar(n) { return n === 2 ? '²' : (n === 3 ? '³' : ''); }

// « T² », « a³ »… puis « an² », « ua³ »… pour les unités.
function labelPow(base, n) { return base + expChar(n); }

// ── Notation scientifique (pour les coefficients k très petits/grands) ──
var SUP_DIGITS = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
                    '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };

function _supExp(n) {
  return String(n).split('').map(function (c) { return SUP_DIGITS[c] || c; }).join('');
}

// « 1,25 × 10⁻⁵ » — mantisse à 2 décimales, exposant en Unicode.
function fmtSci(x) {
  if (x === 0) return '0';
  var exp = Math.floor(Math.log10(Math.abs(x)));
  var mant = x / Math.pow(10, exp);
  mant = Math.round(mant * 100) / 100;
  if (Math.abs(mant) >= 10) { mant /= 10; exp += 1; }   // arrondi ayant fait passer la mantisse à 10
  return fmtFr(mant, 2) + ' × 10' + _supExp(exp);
}

// Formatage adapté à l'ordre de grandeur du coefficient directeur k d'une
// modélisation y = k·x : au-delà des unités « naturelles » (ua/an, où k ≈ 1),
// certains systèmes (satellites terrestres en Mm/j) donnent des k très
// petits que fmtSmart tronquerait à « 0,000 » — bascule en notation
// scientifique dans ces cas.
function fmtK(x) {
  var ax = Math.abs(x);
  if (ax !== 0 && (ax < 0.001 || ax >= 100000)) return fmtSci(x);
  return fmtSmart(x);
}

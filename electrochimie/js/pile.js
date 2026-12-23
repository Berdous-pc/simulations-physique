// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  pile.js — Onglet Pile et électrolyse : modèle et montage macroscopique
//  Dépend de sim.js (METAUX, ANIONS, utilitaires) et becher.js (_EAU,
//  _degradeMetal, ALPHA_VOILE).
//
//  Trois montages :
//    - deux béchers reliés par un pont salin (K⁺ + NO₃⁻), une demi-pile
//      dans chacun : Mⁿ⁺/M (lame de métal) ou couple gazeux H⁺/H₂, O₂/H₂O
//      (électrode de platine où barbote le gaz) : piles, et leur recharge
//      par un générateur ;
//    - une cuve unique avec deux électrodes (métal, graphite ou platine)
//      dans la même solution : électrolyses ;
//    - la pile à combustible : électrodes de platine alimentées en
//      dihydrogène et en dioxygène, séparées par un électrolyte acide ;
//    - l'accumulateur au plomb : plaque de plomb (−) et plaque de dioxyde
//      de plomb (+) dans l'acide sulfurique ; le sulfate de plomb se forme
//      sur les deux plaques à la décharge et disparaît à la charge.
//  Entre les deux électrodes, le circuit extérieur au choix : rien, un
//  voltmètre, un ampèremètre + une résistance, + une lampe ou + un
//  générateur de tension réglable (avec interrupteur).
//
//  Modèle (Terminale, semi-quantitatif) :
//    - à chaque électrode, les réactions possibles : réduction des cations
//      métalliques, de l'eau (ou des ions H⁺), du dioxygène apporté ;
//      oxydation du métal de surface, de l'eau, des ions chlorure, du
//      dihydrogène apporté. Potentiels par la loi de Nernst (pH compris),
//      en coulisse, jamais affichés. Règle simple : à la cathode, la
//      réduction la plus facile (potentiel le plus haut), à l'anode
//      l'oxydation la plus facile (potentiel le plus bas), en tenant
//      compte des surtensions des couples gazeux, qui dépendent de
//      l'électrode ; exception codée : Cl⁻ s'oxyde avant l'eau ;
//    - le courant est cherché dans les deux sens : f.é.m. du sens
//      considéré moins les surtensions, moins la tension du générateur
//      s'il s'y oppose (plus s'il y pousse), moins une surtension ETA si
//      la transformation est forcée (électrolyse), divisé par la
//      résistance totale ; multiplié par un facteur d'épuisement des
//      réactifs de ce sens. D'où un seuil d'électrolyse, et une pile qui
//      débite contre un générateur trop faible puis se recharge quand U
//      dépasse sa tension ;
//    - quantités : Q = I·Δt = n(e⁻)·F, concentrations, pH, lames et gaz
//      tenus à jour, en temps accéléré (TEMPS_ACCEL).
//  Convention de signe : I > 0 quand le courant va de l'électrode de
//  droite vers celle de gauche dans le circuit extérieur (de la gauche
//  vers la droite dans les solutions) : électrode de gauche anode, de
//  droite cathode.
// ══════════════════════════════════════════════════════════════════════

'use strict';

// ══════════════════════════════════════════════════════════════════════
//  Constantes physiques et du montage
// ══════════════════════════════════════════════════════════════════════

var FARADAY = 96500;          // C/mol
var PENTE_NERNST = 0.059;     // V, à 25 °C
var KE = 1e-14;               // produit ionique de l'eau
var V_MOLAIRE = 24;           // volume molaire des gaz (L/mol)
var P_VOLUME = 0.100;         // volume de chaque compartiment (L)
var N_LAME = 0.05;            // quantité de métal de la partie immergée d'une lame (mol)
var R_INTERNE = 20;           // résistance interne de la cellule (Ω), surtout celle de l'électrolyte
var R_LAMPE = 15;             // résistance de la lampe (Ω)
var R_GENERATEUR = 10;        // résistance de protection du générateur (Ω)
var P_NOMINALE = 0.03;        // puissance pour laquelle la lampe brille à fond (W)
var TEMPS_ACCEL = 1800;       // secondes de fonctionnement par seconde d'animation, à ×1 (30 min/s)
var I_REF = 0.03;             // intensité (A) des animations les plus rapides
var ETA = 0.15;               // surtension d'une transformation forcée (V) : seuil d'électrolyse
var E_FORCE = 0.005;          // f.é.m. en dessous de laquelle un sens est forcé (V)
var C_TRACE = 1e-7;           // concentration en dessous de laquelle un ion n'est plus réduit
var C_PLANCHER = 1e-6;        // concentration prise pour un ion absent (loi de Nernst)
var U_PAS = 0.05;             // pas du curseur du générateur (V)

// Couples gazeux (potentiels standard, V)
var E0_O2 = 1.23;             // O₂/H₂O
var E0_CL2 = 1.36;            // Cl₂/Cl⁻
// Au-dessus de cette concentration (mol/L), les ions chlorure s'oxydent
// avant l'eau : exception codée (en réalité, forte surtension de O₂)
var C_CL_PRIORITE = 0.01;

// Accumulateur au plomb : couples PbSO₄/Pb et PbO₂/PbSO₄ (V), matière
// active de chaque plaque (mol), acide sulfurique de l'accumulateur chargé
// (mol/L ; [H⁺] = 2c, [SO₄²⁻] = c)
var E0_PBSO4 = -0.356;
var E0_PBO2 = 1.685;
var N_PLAQUE = 0.05;
var C_ACIDE_PLOMB = 2.0;

// Surtensions des couples gazeux (V) selon la surface de l'électrode :
// platine, graphite, ou un métal (forte pour H₂ : c'est ce qui permet de
// déposer du zinc plutôt que de réduire l'eau)
var ETA_GAZ = {
  H2:    { Pt: 0.05, C: 0.25, metal: 0.50 },   // dégagement de dihydrogène
  O2:    { Pt: 0.30, C: 0.35, PbO2: 0.60, metal: 0.40 },   // dégagement de dioxygène (forte sur PbO₂ : la
                                               // charge de l'accumulateur passe avant)
  Cl2:   { metal: 0.10 },                      // dégagement de dichlore
  Cl2red: { metal: 0.05 },                     // dichlore consommé (pile)
  H2ox:  { metal: 0.05 },                      // dihydrogène consommé (pile)
  O2red: { metal: 0.30 }                       // dioxygène consommé (pile)
};

// Facteur d'épuisement : x / (x + coude). Négligeable tant que les
// réactifs sont abondants, il fait tomber le courant (et la tension à vide)
// quand l'un d'eux s'épuise (la loi de Nernst seule ne baisse qu'en
// logarithme).
var C_COUDE = 0.0002;         // mol/L, ions réduits à la cathode (ou Cl⁻ oxydés)
var N_COUDE = 0.0002;         // mol, métal oxydable à l'anode

// En dessous de 1 µA (réactif épuisé : reste infime du facteur
// d'épuisement), on considère qu'aucun courant ne circule
var I_MIN = 1e-6;
// Fin de fonctionnement : l'ampèremètre affiche 0,0 mA et le courant est
// tombé sous 1 % de son maximum depuis la RAZ (une pile de faible courant
// dès le départ n'est donc pas prise pour une pile usée)
var I_FIN = 5e-5, PART_FIN = 0.01;

// Crans des curseurs
var CONCENTRATIONS = [0.01, 0.05, 0.1, 0.5, 1.0];          // mol/L
var RESISTANCES = [10, 22, 47, 100, 220, 470, 1000];       // Ω

// Ions du pont salin (nitrate de potassium : pas de précipité avec Ag⁺)
var K_PONT = { texte: 'K⁺', couleur: '#c98a55' };

// Cations qui ne sont pas ceux d'un métal de METAUX (loupe, migration)
var IONS_SIMPLES = {
  H:  { texte: 'H⁺', couleur: '#e8879a' },
  Na: { texte: 'Na⁺', couleur: '#cf8fc7' },
  K:  K_PONT,
  Fe3: { texte: 'Fe³⁺', couleur: '#d98a2b' },
  Mn: { texte: 'Mn²⁺', couleur: '#e3a3c2' }
};

// ══════════════════════════════════════════════════════════════════════
//  Solutions et demi-piles
//  Solutions : celles des métaux (Mⁿ⁺ + anion usuel, cf. METAUX), et
//  chlorure de sodium, sulfate de sodium, acide sulfurique ([H⁺] = c),
//  électrolyte acide de la pile à combustible. Concentration c réglée par
//  le curseur : celle de Mⁿ⁺, du soluté (NaCl, Na₂SO₄) ou de H⁺.
// ══════════════════════════════════════════════════════════════════════

var SOLUTIONS = {
  NaCl:   { nom: trad('chlorure de sodium'), court: 'NaCl', spect: 'Na', nSpect: 1, chlorure: true, anion: 'Cl' },
  Na2SO4: { nom: trad('sulfate de sodium'), court: 'Na₂SO₄', spect: 'Na', nSpect: 2, anion: 'SO4' },
  H2SO4:  { nom: trad('acide sulfurique'), court: 'H₂SO₄', acide: true, anion: 'SO4' },
  PAC:    { nom: trad('électrolyte acide (membrane échangeuse de protons)'), acide: true, anion: null },
  PLOMB:  { nom: trad('acide sulfurique'), court: 'H₂SO₄', sulfurique: true, anion: 'SO4' },  // [H⁺] = 2c, [SO₄²⁻] = c
  // Couples en solution (COUPLES_SOL) : sp = espèces dissoutes et leur
  // concentration initiale en multiples de c ; Fe²⁺ est le cation
  // métallique du fer (metal). acidite : [H⁺] initial = acidite × c +
  // 0,5 mol/L, de quoi réduire tout le permanganate. Le diiode est en
  // réalité dissous sous forme d'ions triiodure I₃⁻ (non modélisé).
  FE3FE2: { nom: trad('sulfate de fer(III) et de fer(II)'), court: 'Fe³⁺ + Fe²⁺', metal: 'Fe', sp: { 'Fe3+': 1 }, anion: 'SO4' },
  I2I:    { nom: trad('diiode dans l’iodure de potassium'), court: 'I₂ + I⁻', spect: 'K', nSpect: 1,
            sp: { 'I2': 1, 'I-': 1 }, anion: 'I' },
  MNO4MN: { nom: trad('permanganate de potassium et sulfate de manganèse(II), acidifiés'), court: 'MnO₄⁻ + Mn²⁺',
            spect: 'K', nSpect: 1, sp: { 'MnO4-': 1, 'Mn2+': 1 }, acidite: 8, anion: 'SO4' },
  FE3:    { nom: trad('sulfate de fer(III)'), court: 'Fe³⁺', sp: { 'Fe3+': 1 }, anion: 'SO4' },
  HCl:    { nom: trad('acide chlorhydrique'), court: 'HCl', acide: true, chlorure: true, anion: 'Cl' },
  // Bécher des électrodes de référence : concentration fixée (C_KCL_SAT)
  KCLSAT: { nom: trad('chlorure de potassium saturé'), court: 'KCl', spect: 'K', nSpect: 1, chlorure: true, anion: 'Cl' },
  KI:     { nom: trad('iodure de potassium'), court: 'KI', spect: 'K', nSpect: 1, sp: { 'I-': 1 }, anion: 'I' },
  // Iodure de zinc (cuve) : Zn²⁺ se dépose à la cathode, I⁻ s'oxyde en I₂
  // à l'anode inerte ; [I⁻] = 2c
  ZNI2:   { nom: trad('iodure de zinc'), court: 'ZnI₂', metal: 'Zn', sp: { 'I-': 2 }, anion: 'I' },
  MNO4:   { nom: trad('permanganate de potassium acidifié'), court: 'KMnO₄', spect: 'K', nSpect: 1,
            sp: { 'MnO4-': 1 }, acidite: 8, anion: 'SO4' }
};
// Métaux de l'onglet : ceux de l'onglet Oxydoréduction, plus le cobalt
// (montages libres seulement), du réducteur le plus
// fort au plus faible
var ORDRE_METAUX_PILE = ['Mg', 'Al', 'Zn', 'Fe', 'Co', 'Ni', 'Sn', 'Pb', 'Cu', 'Ag'];
ORDRE_METAUX_PILE.forEach(function (sym) {
  var M = METAUX[sym];
  SOLUTIONS[sym] = { nom: M.nomSolution, metal: sym, anion: M.anion };
});
// Listes déroulantes des montages libres : chaque groupe devient un
// <optgroup> dont le titre s'affiche en gras ; ORDRE_* = liste aplatie
function _aplatirGroupes(groupes) {
  var l = [];
  groupes.forEach(function (g) { l = l.concat(g.cles); });
  return l;
}
// Solutions proposées dans la cuve d'électrolyse libre
var GROUPES_SOLUTIONS_CUVE = [
  { titre: trad('Sels métalliques'),              cles: ['Mg', 'Zn', 'ZNI2', 'Fe', 'Co', 'Ni', 'Sn', 'Pb', 'Cu', 'Ag'] },
  { titre: trad('Acides'),                        cles: ['H2SO4', 'HCl'] },
  { titre: trad('Sels à cation non réductible'),  cles: ['Na2SO4', 'NaCl', 'KI'] },
  { titre: trad('Oxydants en solution'),          cles: ['FE3', 'MNO4'] }
];
var ORDRE_SOLUTIONS_CUVE = _aplatirGroupes(GROUPES_SOLUTIONS_CUVE);
// Électrodes proposées dans la cuve : inertes d'abord, puis les métaux
var GROUPES_ELECTRODES = [
  { titre: trad('Électrodes inertes'),     cles: ['C', 'Pt'] },
  { titre: trad('Électrodes métalliques'), cles: ORDRE_METAUX_PILE }
];
var ORDRE_ELECTRODES = _aplatirGroupes(GROUPES_ELECTRODES);

// Demi-piles des deux béchers : Mⁿ⁺/M (clé = symbole du métal), ou couple
// gazeux sur électrode de platine, gaz amené par un tube (barbotage), dans
// une solution acide
var DEMI_PILES_GAZ = {
  H2: { nom: trad('Dihydrogène'), couple: 'H⁺/H₂', electrode: 'Pt', gaz: 'H2', sol: 'H2SO4' },
  O2: { nom: trad('Dioxygène'), couple: 'O₂/H₂O', electrode: 'Pt', gaz: 'O2', sol: 'H2SO4' },
  // Dichlore dans le chlorure de sodium (toxique : démonstration seulement)
  Cl2: { nom: trad('Dichlore'), couple: 'Cl₂/Cl⁻', electrode: 'Pt', gaz: 'Cl2', sol: 'NaCl' }
};

// Électrodes de référence, dans leur bécher de chlorure de potassium
// saturé (relié à l'autre par le pont salin) : potentiel fixe, quel que
// soit le courant (électrode impolarisable, réactifs en large excès).
// Couple : ox + z e⁻ = red. Pas de loupe sur ces électrodes.
var REFERENCES = {
  ECS:  { E: 0.244, z: 2, ox: [[1, 'Hg2Cl2']], red: [[2, 'Hg'], [2, 'Cl-']] },
  AgCl: { E: 0.197, z: 1, ox: [[1, 'AgCl']], red: [[1, 'M:Ag'], [1, 'Cl-']] }
};
var DEMI_PILES_REF = {
  ECS:  { nom: trad('Électrode au calomel saturé'), couple: trad('ECS, Hg₂Cl₂/Hg : 0,244 V'), electrode: 'ECS', gaz: null,
          sol: 'KCLSAT', ref: 'ECS' },
  AgCl: { nom: trad('Électrode argent – chlorure d’argent'), couple: trad('AgCl/Ag : 0,197 V'), electrode: 'AgCl', gaz: null,
          sol: 'KCLSAT', ref: 'AgCl' }
};
var C_KCL_SAT = 4.2;          // mol/L, chlorure de potassium saturé à 25 °C
// Couples dont l'oxydant et le réducteur sont tous deux dissous, sur
// électrode de platine (mélange équimolaire à la concentration c)
var DEMI_PILES_SOL = {
  Fe3:  { nom: trad('Ions fer(III) et fer(II)'), couple: 'Fe³⁺/Fe²⁺', electrode: 'Pt', gaz: null, sol: 'FE3FE2' },
  I2:   { nom: trad('Diiode et ions iodure'), couple: 'I₂/I⁻', electrode: 'Pt', gaz: null, sol: 'I2I' },
  MnO4: { nom: trad('Ions permanganate et manganèse(II)'), couple: 'MnO₄⁻/Mn²⁺', electrode: 'Pt', gaz: null, sol: 'MNO4MN' }
};
// Demi-piles proposées dans les deux béchers, groupées par nature
var GROUPES_DEMI_PILES = [
  { titre: trad('Métal / ion métallique'),                    cles: ORDRE_METAUX_PILE },
  { titre: trad('Couples gazeux (électrode de platine)'),     cles: ['H2', 'O2', 'Cl2'] },
  { titre: trad('Couples en solution (électrode de platine)'), cles: ['Fe3', 'I2', 'MnO4'] },
  { titre: trad('Électrodes de référence'),                   cles: ['ECS', 'AgCl'] }
];
var ORDRE_DEMI_PILES = _aplatirGroupes(GROUPES_DEMI_PILES);

function demiPile(cle) {
  return DEMI_PILES_GAZ[cle] || DEMI_PILES_SOL[cle] || DEMI_PILES_REF[cle] || { electrode: cle, gaz: null, sol: cle };
}

// ══════════════════════════════════════════════════════════════════════
//  Couples en solution : ox + nH H⁺ + z e⁻ = red + nEau H₂O, coefficients
//  nOx et nRed. Espèces : clés de ESPECES ('Fe3+', 'I2'…), Fe²⁺ étant le
//  cation métallique du fer ('I:Fe', compté dans comp.n) ; les autres sont
//  dans comp.sp (mol). Réduits ou oxydés sur toute électrode, dès que
//  l'espèce est présente (Fe²⁺ d'une solution de sulfate de fer(II)
//  compris), sans surtension.
// ══════════════════════════════════════════════════════════════════════

var COUPLES_SOL = {
  Fe3:  { ox: 'Fe3+', red: 'I:Fe', nOx: 1, nRed: 1, nH: 0, nEau: 0, z: 1, E0: 0.77 },
  I2:   { ox: 'I2', red: 'I-', nOx: 1, nRed: 2, nH: 0, nEau: 0, z: 2, E0: 0.54 },
  MnO4: { ox: 'MnO4-', red: 'Mn2+', nOx: 1, nRed: 1, nH: 8, nEau: 4, z: 5, E0: 1.51 }
};

// Couleurs des espèces dissoutes colorées (même principe que
// METAUX[…].solution) : Fe³⁺ jaune orangé, diiode brun, permanganate violet
var COUL_SP = {
  'Fe3+':  ['#f6e7b8', '#e6b956', '#c2801c'],
  'I2':    ['#f2deb0', '#cf8f3a', '#7e3f12'],
  'MnO4-': ['#ead0ea', '#ad55b2', '#5e1470']
};

// ══════════════════════════════════════════════════════════════════════
//  Expériences prédéfinies
//  bac : 'deux' (défaut), 'un' (cuve unique de la solution `solution`) ou
//  'pac' (pile à combustible). g, d : demi-piles (deux béchers) ou
//  électrodes (cuve) de gauche et de droite ; cg, cd : crans de
//  concentration (indices dans CONCENTRATIONS) ; dipole, iR, iU (cran du
//  générateur), polarite (+1 : borne + du générateur reliée à
//  l'électrode de droite) : circuit imposé par l'expérience. Piles :
//  ampèremètre + résistance (100 Ω) par défaut (choix de l'utilisateur).
// ══════════════════════════════════════════════════════════════════════

var EXPERIENCES = {
  'daniell':   { groupe: trad('Piles'), nom: trad('Pile Daniell (zinc – cuivre)'), g: 'Zn', d: 'Cu', cg: 2, cd: 2, dipole: 'resistance', iR: 3 },
  'cu-ag':     { groupe: trad('Piles'), nom: trad('Pile cuivre – argent'), g: 'Cu', d: 'Ag', cg: 2, cd: 2, dipole: 'resistance', iR: 3 },
  'fe-cu':     { groupe: trad('Piles'), nom: trad('Pile fer – cuivre'), g: 'Fe', d: 'Cu', cg: 2, cd: 2, dipole: 'resistance', iR: 3 },
  'conc-cu':   { groupe: trad('Piles'), nom: trad('Pile de concentration (cuivre)'), g: 'Cu', d: 'Cu', cg: 0, cd: 4, dipole: 'resistance', iR: 3 },
  'pac':       { groupe: trad('Piles'), nom: trad('Pile à combustible (dihydrogène – dioxygène)'), bac: 'pac',
                 g: 'H2', d: 'O2', cg: 4, cd: 4, dipole: 'resistance', iR: 3 },
  'plomb-decharge': { groupe: trad('Piles'), nom: trad('Accumulateur au plomb (décharge)'), bac: 'plomb', etat: 'charge',
                 g: 'Pb', d: 'PbO2', cg: 4, cd: 4, dipole: 'resistance', iR: 3 },
  'recharge':  { groupe: trad('Électrolyses'), nom: trad('Recharge de la pile Daniell'), g: 'Zn', d: 'Cu', cg: 2, cd: 2,
                 dipole: 'generateur', iU: 32, polarite: 1 },
  'affinage':  { groupe: trad('Électrolyses'), nom: trad('Affinage du cuivre (anode soluble)'), bac: 'un', solution: 'Cu',
                 g: 'Cu', d: 'Cu', cg: 3, cd: 3, dipole: 'generateur', iU: 10, polarite: -1 },
  'zingage':   { groupe: trad('Électrolyses'), nom: trad('Zingage d’une lame de fer'), bac: 'un', solution: 'Zn',
                 g: 'Zn', d: 'Fe', cg: 3, cd: 3, dipole: 'generateur', iU: 20, polarite: -1 },
  'eau':       { groupe: trad('Électrolyses'), nom: trad('Électrolyse de l’eau'), bac: 'un', solution: 'H2SO4',
                 g: 'C', d: 'C', cg: 3, cd: 3, dipole: 'generateur', iU: 52, polarite: -1 },
  'cuso4':     { groupe: trad('Électrolyses'), nom: trad('Électrolyse du sulfate de cuivre (graphite)'), bac: 'un', solution: 'Cu',
                 g: 'C', d: 'C', cg: 3, cd: 3, dipole: 'generateur', iU: 32, polarite: -1 },
  'zni2':      { groupe: trad('Électrolyses'), nom: trad('Électrolyse de l’iodure de zinc (graphite)'), bac: 'un', solution: 'ZNI2',
                 g: 'C', d: 'C', cg: 3, cd: 3, dipole: 'generateur', iU: 40, polarite: -1 },
  'plomb-charge': { groupe: trad('Électrolyses'), nom: trad('Charge de l’accumulateur au plomb'), bac: 'plomb', etat: 'decharge',
                 g: 'Pb', d: 'PbO2', cg: 4, cd: 4, dipole: 'generateur', iU: 54, polarite: 1 },
  'libre':     { groupe: trad('Montage libre'), nom: trad('Montage deux béchers') },
  'libre-cuve': { groupe: trad('Montage libre'), nom: trad('Électrolyseur'), bac: 'un', dipole: 'generateur', iU: 20, polarite: 1 }
};
var ORDRE_EXPERIENCES = ['daniell', 'cu-ag', 'fe-cu', 'conc-cu', 'pac', 'plomb-decharge',
                         'recharge', 'affinage', 'zingage', 'eau', 'cuso4', 'zni2', 'plomb-charge',
                         'libre', 'libre-cuve'];

// ══════════════════════════════════════════════════════════════════════
//  Géométrie du montage, en unités logiques (repère 140 × 110)
//  Indice 0 = électrode de gauche, 1 = électrode de droite.
// ══════════════════════════════════════════════════════════════════════

// Bande sous la table (P_TABLE_Y à P_SCENE_H) : légendes des solutions,
// sur plusieurs lignes
var P_SCENE_W = 140, P_SCENE_H = 110;
var P_TABLE_Y = 90;
var P_BECHER_H = 34;
var P_BECHER_TOP = P_TABLE_Y - P_BECHER_H;
var P_SOL_TOP = 62;                       // surface libre des solutions
var P_LAME_W = 4, P_LAME_H = 42;
var P_LAME_X_DEUX = [31, 109];            // axes des lames, deux béchers
var P_LAME_X_UN = [41, 99];               // axes des lames, cuve unique
var P_LAME_X_PAC = [40, 100];             // axes des électrodes, pile à combustible
var P_PAC = { L: 30, R: 110, haut: 60, ep: 3 };   // boîtier de la pile à combustible, épaisseur des électrodes
var P_LAME_YB = 85;                       // bas des lames
var P_LAME_TOP = P_LAME_YB - P_LAME_H;
var P_FIL_Y = 16;                         // fil horizontal du circuit extérieur
var P_PONT_Y = 46;                        // axe de la partie horizontale du pont
var P_PONT_X = [48, 92];                  // axes des deux branches du pont
var P_PONT_BAS = 77;                      // bas des branches (dans les solutions)
var P_PONT_W = 3.4;                       // diamètre extérieur du tube
var P_PONT_LEVEE = 17;                    // course du pont levé : ses extrémités sortent des solutions
var V_PONT = 1.6;                         // vitesse du pont qu'on lève ou baisse (course par seconde réelle)
var P_Y_LOUPE = 74;                       // hauteur visée par la loupe sur les électrodes
var P_TUBE_ECART = 5.5;                   // tube d'arrivée du gaz, à côté de l'électrode (côté du pont)

// Vitesses des animations du montage (unités de scène par seconde
// d'animation, à I = I_REF ; plus lentes quand I est plus faible)
var V_ELEC_FIL = 9;
var V_ION_MACRO = 2.6;
// Sans courant, les ions du montage (option migration) s'agitent autour
// de leur place (choix de l'utilisateur) ; l'agitation s'efface quand le
// courant passe, au profit de la migration (et revient s'il s'arrête)
var AGIT_IONS = 0.9;                      // amplitude dans les compartiments (unités de scène)
var AGIT_IONS_PONT = 0.45;                // dans le pont (tube étroit)
var T_AGIT_IONS = 0.4;                    // constante de temps de l'effacement (s d'animation)
var ECART_ELECTRONS = 5;                  // espacement des électrons dans les fils
var N_BULLES_S = 16;                      // bulles par seconde à I_REF, pour un gaz à 2 e⁻ par molécule

// ══════════════════════════════════════════════════════════════════════
//  État
// ══════════════════════════════════════════════════════════════════════

var pile = {
  experience: 'daniell',
  bac: 'deux',               // 'deux' : deux béchers + pont salin ; 'un' : cuve unique ; 'pac' : pile à combustible ;
                             // 'plomb' : accumulateur au plomb
  plombEtat: 'charge',       // accumulateur au départ : 'charge' ou 'decharge'
  metaux: ['Zn', 'Cu'],      // demi-piles (deux béchers) ou électrodes (cuve) de gauche et de droite
  solution: 'Cu',            // cuve unique : clé de SOLUTIONS
  iC0: [2, 2],               // crans des concentrations initiales
  dipole: 'resistance',      // 'aucun' | 'voltmetre' | 'resistance' | 'lampe' | 'generateur'
  interrupteur: false,       // fermé ?
  iR: 3,                     // cran de la résistance (100 Ω)
  iU: 30,                    // cran du générateur (× U_PAS : 1,50 V)
  polarite: 1,               // +1 : borne + du générateur reliée à l'électrode de droite
  pont: true,                // pont salin en contact avec les deux solutions (deux béchers)
  pontBaisse: true,          // position demandée : pont baissé dans les solutions, ou levé
  levee: 0,                  // position du pont : 0 dans les solutions, 1 levé
  zone: 'gauche',            // zone vue dans la loupe : 'gauche' | 'droite' | 'pont' | 'fil'

  showCourant:   false,      // sens du courant et électrons dans les fils
  showMigration: false,      // ions qui migrent dans les solutions et le pont
  showPoles:     false,      // pôles, anode et cathode
  showEquations: false,

  // ── Grandeurs ──
  comp: [],                  // compartiments : { n: {sym: mol} (cations métalliques), sp: {clé: mol} (espèces des
                             //   couples en solution), h, cl, spect, nSpect, anion, nom, sym0, sol }
  lames: [],                 // { sym (métal, C ou Pt), reste (mol de métal), depots: [{sym, n}] (dernier = surface), gaz (amené),
                             //   ref (électrode de référence : clé de REFERENCES, sinon null),
                             //   plomb (accumulateur : { n matière active Pb ou PbO₂, s PbSO₄ } en mol) }
  gaz: [],                   // par électrode : { H2, O2, Cl2 } (mol), > 0 dégagé, < 0 consommé
  t: 0,                      // durée de fonctionnement (s, temps accéléré)
  Q: 0,                      // quantité d'électricité (C)
  Imax: 0,                   // plus grande intensité (A, en valeur absolue) depuis la RAZ
  E: 0,                      // tension à vide V(droite) − V(gauche) (V)
  I: 0,                      // intensité (A), signée

  // ── Animations ──
  horloge: 0,                // temps d'animation (s)
  phaseE: 0,                 // décalage des électrons le long des fils
  particules: null,          // ions du montage (option migration)
  agitation: 1,              // poids de l'agitation des ions du montage (1 sans courant, 0 avec)
  bulles: [],                // bulles de gaz qui montent dans les solutions
  accBulles: [0, 0, 0, 0],   // bulles en attente (dégagement à chaque électrode, barbotage à chaque tube)
  bruitDepot: null,          // contour irrégulier des dépôts
  bruitErosion: null,        // creux de corrosion des lames qui s'oxydent
  survol: null               // zone, interrupteur ou tube du pont sous la souris
};

// ══════════════════════════════════════════════════════════════════════
//  Géométrie selon le montage
// ══════════════════════════════════════════════════════════════════════

function deuxBechers() { return pile.bac === 'deux'; }
function enCuve() { return pile.bac === 'un'; }
function enPac() { return pile.bac === 'pac'; }
function enPlomb() { return pile.bac === 'plomb'; }
// Cuve sans pont salin ni membrane (électrolyses, accumulateur)
function sansPont() { return enCuve() || enPlomb(); }
function lameX(i) { return deuxBechers() ? P_LAME_X_DEUX[i] : enPac() ? P_LAME_X_PAC[i] : P_LAME_X_UN[i]; }
function compElectrode(i) { return deuxBechers() ? i : 0; }
function pontPresent() { return deuxBechers() && pile.pont; }

// Récipients : bords intérieurs gauche et droit, côté du bec verseur. Pile
// à combustible : l'électrolyte, entre les deux électrodes.
function recipients() {
  if (enPac()) return [{ L: P_LAME_X_PAC[0] + P_PAC.ep / 2, R: P_LAME_X_PAC[1] - P_PAC.ep / 2, bec: 0 }];
  return deuxBechers() ? [{ L: 23, R: 53, bec: -1 }, { L: 87, R: 117, bec: 1 }]
                       : [{ L: 34, R: 106, bec: 0 }];
}

// Tube d'arrivée du gaz d'une demi-pile gazeuse (deux béchers) : à côté
// de l'électrode, du côté du pont (les étiquettes sont de l'autre côté)
function tubeGazX(i) { return lameX(i) + (i === 0 ? 1 : -1) * P_TUBE_ECART; }

// ══════════════════════════════════════════════════════════════════════
//  Grandeurs chimiques
// ══════════════════════════════════════════════════════════════════════

function concInitiale(i) { return CONCENTRATIONS[pile.iC0[i]]; }

// Concentration d'un cation métallique dans un compartiment (mol/L)
function concentrationC(c, sym) { return Math.max(0, pile.comp[c].n[sym] || 0) / P_VOLUME; }

// Somme des concentrations des cations métalliques d'un compartiment
function cationsTotal(c) {
  var s = 0, n = pile.comp[c].n;
  for (var sym in n) s += Math.max(0, n[sym]);
  return s / P_VOLUME;
}

// Ions H⁺ : comp.h = n(H⁺) − n(HO⁻) apportés (acide, électrolyses) ; la
// concentration tient compte de l'autoprotolyse de l'eau (pH 7 sans apport)
function concH(c) {
  var x = pile.comp[c].h / P_VOLUME;
  return (x + Math.sqrt(x * x + 4 * KE)) / 2;
}
function pH(c) { return -Math.log(concH(c)) / Math.LN10; }
function concOH(c) { return KE / concH(c); }
function concCl(c) { return Math.max(0, pile.comp[c].cl) / P_VOLUME; }

// Espèce d'un couple en solution : 'I:Fe' (cation métallique, comp.n) ou
// clé de comp.sp. Quantité (mol), concentration, ajout (borné à 0)
function nEspece(C, cle) {
  return Math.max(0, cle.charAt(1) === ':' ? C.n[cle.slice(2)] || 0 : C.sp[cle] || 0);
}
function concEspece(c, cle) { return nEspece(pile.comp[c], cle) / P_VOLUME; }
function _ajouterEspece(C, cle, dn) {
  if (cle.charAt(1) === ':') { var s = cle.slice(2); C.n[s] = Math.max(0, (C.n[s] || 0) + dn); }
  else C.sp[cle] = Math.max(0, (C.sp[cle] || 0) + dn);
}

// Potentiel d'un couple en solution (loi de Nernst, H⁺ compris ; espèce
// absente : C_PLANCHER)
function potentielRedox(cle, c) {
  var K = COUPLES_SOL[cle];
  var ox = Math.max(concEspece(c, K.ox), C_PLANCHER), red = Math.max(concEspece(c, K.red), C_PLANCHER);
  var lq = K.nOx * Math.log(ox) + K.nH * Math.log(concH(c)) - K.nRed * Math.log(red);
  return K.E0 + PENTE_NERNST / K.z * lq / Math.LN10;
}
// Ions sulfate de l'accumulateur (concentration de l'acide sulfurique)
function concSO4(c) { return Math.max(0, pile.comp[c].so4 || 0) / P_VOLUME; }

// ── Accumulateur au plomb ─────────────────────────────────────────────
// Plaque négative (gauche) : PbSO₄ + 2 e⁻ = Pb + SO₄²⁻ ;
// plaque positive (droite) : PbO₂ + 4 H⁺ + SO₄²⁻ + 2 e⁻ = PbSO₄ + 2 H₂O
function plaquePositive(i) { return pile.lames[i].sym === 'PbO2'; }
function potentielPlaque(i) {
  var c = compElectrode(i), s = Math.max(concSO4(c), C_PLANCHER), h = concH(c);
  var lg = function (x) { return Math.log(x) / Math.LN10; };
  return plaquePositive(i) ? E0_PBO2 + PENTE_NERNST / 2 * lg(Math.pow(h, 4) * s)
                           : E0_PBSO4 - PENTE_NERNST / 2 * lg(s);
}
// Facteurs d'épuisement : matière active (décharge), sulfate de plomb
// (charge), acide (décharge)
// (en dessous de N_TRACE_PLAQUE, le solide est épuisé : en fin de charge,
// c'est alors l'eau qui est électrolysée)
var N_TRACE_PLAQUE = 1e-5;
function _fPlaque(n) { return n > N_TRACE_PLAQUE ? n / (n + N_COUDE) : 0; }
function _fAcide(c) { var s = concSO4(c); return s / (s + C_COUDE); }
// État de charge (0 à 1) : part de matière active sur les deux plaques
function etatCharge() {
  var e = 0;
  for (var i = 0; i < 2; i++) { var P = pile.lames[i].plomb; e += P.n / (P.n + P.s) / 2; }
  return e;
}

function estInerte(sym) { return !!METAUX[sym].inerte; }

// Matériau à la surface d'une électrode : dernière couche de dépôt, sinon
// la lame (métal, graphite ou platine). Une dernière couche de traces
// (métal minoritaire déposé en même temps qu'un autre, cf. _parts) ne
// fait pas la surface : c'est celle d'en dessous
var N_TRACE_DEPOT = 1e-6;     // mol
function surfaceLame(i) {
  var d = pile.lames[i].depots, k = d.length - 1;
  if (k >= 0 && d[k].n < N_TRACE_DEPOT) k--;
  return k >= 0 ? d[k].sym : pile.lames[i].sym;
}
// Couche oxydée quand le métal sym de l'électrode s'oxyde : la sienne
// parmi les deux dernières du dépôt, sinon la lame elle-même (null)
function _coucheOx(L, sym) {
  for (var k = L.depots.length - 1; k >= 0 && k >= L.depots.length - 2; k--) {
    if (L.depots[k].sym === sym) return L.depots[k];
  }
  return null;
}

// Métal oxydable d'une électrode (dépôts + partie immergée d'une lame de métal)
function oxydable(i) {
  var L = pile.lames[i], s = estInerte(L.sym) ? 0 : L.reste;
  for (var k = 0; k < L.depots.length; k++) s += L.depots[k].n;
  return s;
}
function depotTotal(i) {
  var L = pile.lames[i], s = 0;
  for (var k = 0; k < L.depots.length; k++) s += L.depots[k].n;
  return s;
}
// Une lame de métal entièrement dissoute ne plonge plus dans la solution
function electrodePresente(i) { return estInerte(pile.lames[i].sym) || oxydable(i) > 0; }

function potentielCouple(sym, c) {
  var M = METAUX[sym];
  return M.E0 + PENTE_NERNST / M.charge * Math.log(Math.max(c, C_PLANCHER)) / Math.LN10;
}

function _eta(type, i) {
  var t = ETA_GAZ[type], s = surfaceLame(i);
  return t[s] !== undefined ? t[s] : t.metal;
}

// ── Réactions possibles à chaque électrode ────────────────────────────
// Objet réaction : { type ('metal', 'H2', 'O2red' réductions ; 'metal',
// 'O2', 'Cl2', 'H2ox' oxydations), ox (oxydation ?), sym (métal), z
// (électrons par entité), E (potentiel du couple), eta (surtension),
// f (facteur d'épuisement du réactif) }

function reductionsPossibles(i) {
  var c = compElectrode(i), C = pile.comp[c], liste = [];
  if (enPlomb()) return _reactionsPlaque(i, false);
  if (pile.lames[i].ref) return [_reactionRef(i, false)];
  if (!electrodePresente(i)) return liste;
  for (var sym in C.n) {
    var conc = concentrationC(c, sym);
    if (conc < C_TRACE) continue;
    liste.push({ type: 'metal', ox: false, sym: sym, z: METAUX[sym].charge, E: potentielCouple(sym, conc),
                 eta: 0, f: conc / (conc + C_COUDE) });
  }
  _reactionsRedox(i, false, liste);
  var ph = pH(c);
  if (pile.lames[i].gaz === 'O2') {
    liste.push({ type: 'O2red', ox: false, z: 4, E: E0_O2 - PENTE_NERNST * ph, eta: _eta('O2red', i), f: 1 });
  }
  if (pile.lames[i].gaz === 'Cl2') {
    liste.push({ type: 'Cl2red', ox: false, z: 2, E: potentielCl2(c), eta: _eta('Cl2red', i), f: 1 });
  }
  // L'eau (ou les ions H⁺ d'une solution acide) : toujours présente
  liste.push({ type: 'H2', ox: false, z: 2, E: -PENTE_NERNST * ph, eta: _eta('H2', i), f: 1 });
  return liste;
}

// Plaques de l'accumulateur : leur couple (dans le sens de la décharge ou
// de la charge, tant qu'il reste le réactif solide), et l'eau, qui
// s'électrolyse en fin de charge
function _reactionsPlaque(i, ox) {
  var c = compElectrode(i), P = pile.lames[i].plomb, pos = plaquePositive(i), liste = [], ph = pH(c);
  var E = potentielPlaque(i), type = pos ? 'PbO2' : 'PbSO4';
  // Décharge : la matière active réagit (oxydation à la plaque −, réduction à la plaque +)
  var decharge = ox !== pos;
  var n = decharge ? P.n : P.s;
  if (n > N_TRACE_PLAQUE) {
    liste.push({ type: type, ox: ox, z: 2, E: E, eta: 0, f: _fPlaque(n) * (decharge ? _fAcide(c) : 1) });
  }
  if (ox) liste.push({ type: 'O2', ox: true, z: 4, E: E0_O2 - PENTE_NERNST * ph, eta: _eta('O2', i), f: 1 });
  else liste.push({ type: 'H2', ox: false, z: 2, E: -PENTE_NERNST * ph, eta: _eta('H2', i), f: 1 });
  return liste;
}

function oxydationsPossibles(i) {
  var c = compElectrode(i), liste = [];
  if (enPlomb()) return _reactionsPlaque(i, true);
  if (pile.lames[i].ref) return [_reactionRef(i, true)];
  if (!electrodePresente(i)) return liste;
  var s = surfaceLame(i), ph = pH(c), cl = concCl(c);
  if (!estInerte(s)) {
    var n = oxydable(i);
    liste.push({ type: 'metal', ox: true, sym: s, z: METAUX[s].charge, E: potentielCouple(s, concentrationC(c, s)),
                 eta: 0, f: n / (n + N_COUDE) });
  }
  _reactionsRedox(i, true, liste);
  if (pile.lames[i].gaz === 'H2') {
    liste.push({ type: 'H2ox', ox: true, z: 2, E: -PENTE_NERNST * ph, eta: _eta('H2ox', i), f: 1 });
  }
  if (cl > C_TRACE) {
    liste.push({ type: 'Cl2', ox: true, z: 2, E: potentielCl2(c), eta: _eta('Cl2', i), f: cl / (cl + C_COUDE) });
  }
  // Exception codée : tant qu'il reste assez d'ions chlorure, ce sont eux
  // qui s'oxydent, et non l'eau
  if (cl < C_CL_PRIORITE) {
    liste.push({ type: 'O2', ox: true, z: 4, E: E0_O2 - PENTE_NERNST * ph, eta: _eta('O2', i), f: 1 });
  }
  return liste;
}

// Couple Cl₂/Cl⁻ (Nernst, dichlore à la pression de référence)
function potentielCl2(c) {
  return E0_CL2 - PENTE_NERNST * Math.log(Math.max(concCl(c), C_PLANCHER)) / Math.LN10;
}

// Électrode de référence : son couple, potentiel fixe, jamais épuisé
function _reactionRef(i, ox) {
  var R = REFERENCES[pile.lames[i].ref];
  return { type: 'ref', ox: ox, sym: pile.lames[i].ref, z: R.z, E: R.E, eta: 0, f: 1 };
}

// Couples en solution du compartiment c dont le réactif est présent :
// oxydant (réductions, ions H⁺ compris pour le permanganate) ou réducteur
// (oxydations), ajoutés à liste. Facteur d'épuisement de coude
// C_COUDE_SOL : une espèce dissoute peu concentrée n'arrive pas assez vite
// à l'électrode (diffusion) pour prendre tout le courant. Sans cela, dans
// une cuve, le produit formé à une électrode (I₂, Fe³⁺…) était aussitôt
// détruit à l'autre et ne s'accumulait jamais. Dans une cuve, de plus, le
// produit formé contre une électrode (L.forme) reste surtout de son côté :
// seule la fraction K_MELANGE en atteint l'autre électrode (ex. iodure de
// zinc : le diiode formé à l'anode n'empêche pas le zinc de se déposer).
var C_COUDE_SOL = 0.01;       // mol/L
var K_MELANGE = 0.05;
function _reactionsRedox(i, ox, liste) {
  var c = compElectrode(i), autre = 1 - i;
  for (var cle in COUPLES_SOL) {
    var K = COUPLES_SOL[cle], esp = ox ? K.red : K.ox, x = concEspece(c, esp);
    if (x < C_TRACE) continue;
    var vu = x;
    if (compElectrode(autre) === c && pile.lames[autre].forme[esp]) {
      vu = Math.max(0, x - (1 - K_MELANGE) * pile.lames[autre].forme[esp] / P_VOLUME);
    }
    var f = vu / (vu + C_COUDE_SOL);
    if (!ox && K.nH) { var h = concH(c); f *= h / (h + C_COUDE); }
    liste.push({ type: 'redox', ox: ox, sym: cle, z: K.z, E: potentielRedox(cle, c), eta: 0, f: f });
  }
}

// Réduction la plus facile (potentiel, moins la surtension, le plus haut)
function reductionChoisie(i) {
  var l = reductionsPossibles(i), b = null;
  for (var k = 0; k < l.length; k++) if (!b || l[k].E - l[k].eta > b.E - b.eta) b = l[k];
  return b;
}
// Oxydation la plus facile (potentiel, plus la surtension, le plus bas)
function oxydationChoisie(i) {
  var l = oxydationsPossibles(i), b = null;
  for (var k = 0; k < l.length; k++) if (!b || l[k].E + l[k].eta < b.E + b.eta) b = l[k];
  return b;
}

// Cation métallique réduit sur l'électrode i (null : ce n'est pas un métal)
function cationReduit(i) {
  var r = reductionChoisie(i);
  return r && r.type === 'metal' ? r.sym : null;
}

// Sens où l'électrode iA est l'anode (l'autre la cathode) : réactions,
// f.é.m. (positive si ce sens est spontané), f.é.m. diminuée des
// surtensions, facteur d'épuisement. null si une électrode manque.
// Couple de réactions retenu : le plus facile (potentiels, surtensions),
// pondéré par l'épuisement des réactifs et compte tenu du générateur, et
// non le seul plus facile : un réactif épuisé (f faible) laisse la place au
// suivant (ex. zingage inversé : traces de Fe²⁺ face aux Zn²⁺ ; CuSO₄
// inversé : cuivre redissous, puis O₂). Le seuil ETA des transformations
// forcées n'entre pas dans ce choix (sinon le fer du zingage dégageait H₂,
// réaction « spontanée », plutôt que de se couvrir de zinc). Sans réaction
// possible, le plus facile parmi ceux dont le réactif n'est pas épuisé
// (équations et seuil affichés).
function _sens(iA) {
  var lo = oxydationsPossibles(iA), lr = reductionsPossibles(1 - iA);
  var u = iA === 0 ? -_tensionOpposee() : _tensionOpposee();
  var best = null, Jb = 0, repli = null;
  for (var a = 0; a < lo.length; a++) {
    for (var b = 0; b < lr.length; b++) {
      var ox = lo[a], red = lr[b];
      var s = { ox: ox, red: red, fem: red.E - ox.E, eff: red.E - red.eta - ox.E - ox.eta, f: ox.f * red.f };
      var J = s.f * (s.eff + u);
      if (J > Jb) { Jb = J; best = s; }
      if (!repli || (s.f >= 0.5) > (repli.f >= 0.5) ||
          ((s.f >= 0.5) === (repli.f >= 0.5) && s.eff > repli.eff)) repli = s;
    }
  }
  return best || repli;
}
function femSens(iA) { var s = _sens(iA); return s ? s.fem : -Infinity; }

// ── Tension à vide ────────────────────────────────────────────────────
// Couple d'une électrode à l'abandon : celui du métal de surface, du gaz
// qui y est amené, ou (électrode inerte) le couple en solution dont les
// deux espèces sont présentes (le plus abondant). { E, fa, fc } : potentiel,
// facteurs d'épuisement si l'électrode est l'anode (réducteur : métal
// oxydable, réducteur dissous) ou la cathode (oxydant : cations
// réductibles, oxydant dissous) ; un gaz amené ne s'épuise pas. null si
// aucun couple.
function _abandon(i) {
  var c = compElectrode(i), s = surfaceLame(i), g = pile.lames[i].gaz;
  if (pile.lames[i].ref) return { E: REFERENCES[pile.lames[i].ref].E, fa: 1, fc: 1 };
  if (!estInerte(s)) {
    var n = oxydable(i), ct = cationsTotal(c);
    return { E: potentielCouple(s, concentrationC(c, s)), fa: n / (n + N_COUDE), fc: ct / (ct + C_COUDE) };
  }
  if (g === 'H2') return { E: -PENTE_NERNST * pH(c), fa: 1, fc: 1 };
  if (g === 'O2') return { E: E0_O2 - PENTE_NERNST * pH(c), fa: 1, fc: 1 };
  if (g === 'Cl2') { var cl = concCl(c); return { E: potentielCl2(c), fa: cl / (cl + C_COUDE), fc: 1 }; }
  var best = null, mMax = C_TRACE;
  for (var cle in COUPLES_SOL) {
    var K = COUPLES_SOL[cle], ox = concEspece(c, K.ox), red = concEspece(c, K.red);
    if (Math.min(ox, red) <= mMax) continue;
    mMax = Math.min(ox, red);
    best = { E: potentielRedox(cle, c), fa: red / (red + C_COUDE), fc: ox / (ox + C_COUDE) };
  }
  return best;
}

// Potentiel d'une électrode à l'abandon (null : non défini)
function potentielAVide(i) { var A = _abandon(i); return A ? A.E : null; }

// Facteur d'épuisement de la pile qui débiterait avec iA pour anode
function _facteurVide(iA) { return _abandon(iA).fa * _abandon(1 - iA).fc; }

// Tension à vide (voltmètre) : V(droite) − V(gauche), avec le facteur
// d'épuisement du sens spontané (pile usée : 0) ; nulle si une électrode
// inerte n'est le siège d'aucun couple
function femPile() {
  if (enPlomb()) {
    // Plaque + à droite : la tension est positive tant qu'il reste de la
    // matière active et de l'acide
    var P0 = pile.lames[0].plomb, P1 = pile.lames[1].plomb;
    return (potentielPlaque(1) - potentielPlaque(0)) * _fPlaque(P0.n) * _fPlaque(P1.n) * _fAcide(0);
  }
  var V0 = potentielAVide(0), V1 = potentielAVide(1);
  if (V0 === null || V1 === null) return 0;
  var V = V1 - V0;
  return V * _facteurVide(V >= 0 ? 0 : 1);
}

// ══════════════════════════════════════════════════════════════════════
//  Grandeurs électriques
// ══════════════════════════════════════════════════════════════════════

function tensionGenerateur() { return pile.iU * U_PAS; }

function courantPossible() {
  return pile.dipole === 'resistance' || pile.dipole === 'lampe' || pile.dipole === 'generateur';
}
function resistanceCharge() {
  return pile.dipole === 'lampe' ? R_LAMPE : pile.dipole === 'generateur' ? R_GENERATEUR : RESISTANCES[pile.iR];
}
function circuitFerme() { return courantPossible() && pile.interrupteur && (!deuxBechers() || pile.pont); }

// Tension que le générateur oppose au sens I > 0 (gauche anode)
function _tensionOpposee() {
  return pile.dipole === 'generateur' ? pile.polarite * tensionGenerateur() : 0;
}

// Pilote du courant dans le sens s (V), avant division par la résistance
function _pilote(iA, s) {
  var u = iA === 0 ? -_tensionOpposee() : _tensionOpposee();
  return s.eff + u - (s.fem < E_FORCE ? ETA : 0);
}

function courantPile() {
  if (!circuitFerme()) return 0;
  var Rt = R_INTERNE + resistanceCharge();
  var s0 = _sens(0), s1 = _sens(1);
  var Jp = s0 ? s0.f * _pilote(0, s0) / Rt : 0;     // gauche anode
  var Jm = s1 ? s1.f * _pilote(1, s1) / Rt : 0;     // droite anode
  var I = 0;
  if (Jp > 0 && Jp >= Jm) I = Jp;
  else if (Jm > 0) I = -Jm;
  return Math.abs(I) < Math.max(I_MIN, Math.min(I_FIN, PART_FIN * pile.Imax)) ? 0 : I;
}

// Tension lue par le voltmètre (borne V à droite, COM à gauche). Sans pont
// salin, le circuit est ouvert dans les solutions : rien à mesurer.
function tensionVoltmetre() { return (!deuxBechers() || pile.pont) ? femPile() : 0; }

// Le sens du courant actuel est-il forcé (électrolyse) ?
function sensForce() {
  if (pile.I === 0) return false;
  var s = _sens(pile.I > 0 ? 0 : 1);
  return !s || s.fem < E_FORCE;
}

// Tension minimale du générateur pour forcer la transformation dans le
// sens où il pousse ; null s'il pousse dans le sens spontané
function seuilElectrolyse() {
  var s = _sens(pile.polarite > 0 ? 1 : 0);    // électrode reliée à la borne + : anode
  if (!s || s.fem >= E_FORCE) return null;
  return ETA - s.eff;
}

// Rôle d'une électrode : 'anode' (oxydation), 'cathode' (réduction) ou ''
// quand aucun courant ne circule
function roleElectrode(i) {
  if (pile.I === 0) return '';
  return (pile.I > 0) === (i === 0) ? 'anode' : 'cathode';
}

// Réaction qui a lieu sur l'électrode i (null sans courant)
function reactionEnCours(i) {
  var r = roleElectrode(i), s = r ? _sens(pile.I > 0 ? 0 : 1) : null;
  return !s ? null : r === 'anode' ? s.ox : s.red;
}

// Nombre de fois que la demi-équation de l'électrode i figure dans
// l'équation de fonctionnement (électrons échangés : PPCM des électrons
// des deux demi-équations) ; 1 sans courant. Ex. électrolyse de l'eau :
// 1 à l'anode (O₂, 4 e⁻), 2 à la cathode (2 H₂)
function multiplicateurCycle(i) {
  var role = roleElectrode(i);
  if (!role) return 1;
  var s = _sens(pile.I > 0 ? 0 : 1);
  if (!s) return 1;
  var N = s.ox.z * s.red.z / _pgcd(s.ox.z, s.red.z);
  return N / (role === 'anode' ? s.ox.z : s.red.z);
}

// Pôle d'une électrode : celui de la borne du générateur à laquelle elle
// est reliée s'il y en a un, sinon celui de la pile (signe de E)
function poleElectrode(i) {
  if (pile.dipole === 'generateur') return (pile.polarite > 0) === (i === 1) ? '+' : '−';
  if (Math.abs(pile.E) < 1e-4) return '';
  return (pile.E > 0) === (i === 1) ? '+' : '−';
}

// Facteur d'animation : 0 sans courant, 1 à I_REF et au-delà (racine : les
// faibles courants restent visibles)
function facteurCourant() { return Math.sqrt(Math.min(1, Math.abs(pile.I) / I_REF)); }

// ══════════════════════════════════════════════════════════════════════
//  Demi-équations (texte du canvas, HTML du panneau)
//  Espèces : clés de ESPECES, ou 'M:Zn' (métal) et 'I:Zn' (ion métallique)
// ══════════════════════════════════════════════════════════════════════

var ESPECES = {
  'H+':  { txt: 'H⁺',  html: 'H<sup>+</sup>',  etat: 'aq' },
  'HO-': { txt: trad('HO⁻'), html: trad('HO<sup>−</sup>'), etat: 'aq' },
  'H2O': { txt: 'H₂O', html: 'H<sub>2</sub>O', etat: 'l' },
  'H2':  { txt: 'H₂',  html: 'H<sub>2</sub>',  etat: 'g' },
  'O2':  { txt: 'O₂',  html: 'O<sub>2</sub>',  etat: 'g' },
  'Cl2': { txt: 'Cl₂', html: 'Cl<sub>2</sub>', etat: 'g' },
  'Cl-': { txt: 'Cl⁻', html: 'Cl<sup>−</sup>', etat: 'aq' },
  'SO42-': { txt: 'SO₄²⁻', html: 'SO<sub>4</sub><sup>2−</sup>', etat: 'aq' },
  'Fe3+':  { txt: 'Fe³⁺', html: 'Fe<sup>3+</sup>', etat: 'aq' },
  'I2':    { txt: 'I₂', html: 'I<sub>2</sub>', etat: 'aq' },
  'I-':    { txt: 'I⁻', html: 'I<sup>−</sup>', etat: 'aq' },
  'MnO4-': { txt: 'MnO₄⁻', html: 'MnO<sub>4</sub><sup>−</sup>', etat: 'aq' },
  'Mn2+':  { txt: 'Mn²⁺', html: 'Mn<sup>2+</sup>', etat: 'aq' },
  'Hg2Cl2': { txt: 'Hg₂Cl₂', html: 'Hg<sub>2</sub>Cl<sub>2</sub>', etat: 's' },
  'Hg':    { txt: 'Hg', html: 'Hg', etat: 'l' },
  'AgCl':  { txt: 'AgCl', html: 'AgCl', etat: 's' }
};

// 'M:' : solide (métal, PbO₂, PbSO₄) ; 'I:' : ion métallique
function espece(cle) {
  if (cle.charAt(1) === ':') {
    var sym = cle.slice(2), M = METAUX[sym];
    return cle.charAt(0) === 'M' ? { txt: M.formule || sym, html: M.formuleHTML || sym, etat: 's' }
                                 : { txt: ionTexte(sym), html: ionHTML(sym), etat: 'aq' };
  }
  return ESPECES[cle];
}

// Demi-équation de la réaction r dans le compartiment c, dans le sens où
// elle a lieu : { gauche: [[coef, espèce]], droite: [...], n }. Électrons
// à droite pour une oxydation, à gauche pour une réduction. Eau : écrite
// avec H⁺ en solution acide, avec HO⁻ en solution basique.
function demiEquation(r, c) {
  var ph = pH(c);
  switch (r.type) {
    case 'metal':
      return r.ox ? { gauche: [[1, 'M:' + r.sym]], droite: [[1, 'I:' + r.sym]], n: r.z }
                  : { gauche: [[1, 'I:' + r.sym]], droite: [[1, 'M:' + r.sym]], n: r.z };
    case 'H2':
      return ph < 6.5 ? { gauche: [[2, 'H+']], droite: [[1, 'H2']], n: 2 }
                      : { gauche: [[2, 'H2O']], droite: [[1, 'H2'], [2, 'HO-']], n: 2 };
    case 'O2':
      return ph > 7.5 ? { gauche: [[4, 'HO-']], droite: [[1, 'O2'], [2, 'H2O']], n: 4 }
                      : { gauche: [[2, 'H2O']], droite: [[1, 'O2'], [4, 'H+']], n: 4 };
    case 'redox': {
      // ox + nH H⁺ + z e⁻ → red + nEau H₂O, ou l'inverse
      var K = COUPLES_SOL[r.sym], cOx = [[K.nOx, K.ox]], cRed = [[K.nRed, K.red]];
      if (K.nH) cOx.push([K.nH, 'H+']);
      if (K.nEau) cRed.push([K.nEau, 'H2O']);
      return r.ox ? { gauche: cRed, droite: cOx, n: K.z } : { gauche: cOx, droite: cRed, n: K.z };
    }
    case 'ref': {
      var Rf = REFERENCES[r.sym];
      return r.ox ? { gauche: Rf.red, droite: Rf.ox, n: Rf.z } : { gauche: Rf.ox, droite: Rf.red, n: Rf.z };
    }
    case 'Cl2red': return { gauche: [[1, 'Cl2']], droite: [[2, 'Cl-']], n: 2 };
    case 'Cl2':   return { gauche: [[2, 'Cl-']], droite: [[1, 'Cl2']], n: 2 };
    case 'H2ox':  return { gauche: [[1, 'H2']], droite: [[2, 'H+']], n: 2 };
    case 'O2red': return { gauche: [[1, 'O2'], [4, 'H+']], droite: [[2, 'H2O']], n: 4 };
    case 'PbSO4':
      return r.ox ? { gauche: [[1, 'M:Pb'], [1, 'SO42-']], droite: [[1, 'M:PbSO4']], n: 2 }
                  : { gauche: [[1, 'M:PbSO4']], droite: [[1, 'M:Pb'], [1, 'SO42-']], n: 2 };
    case 'PbO2':
      return r.ox ? { gauche: [[1, 'M:PbSO4'], [2, 'H2O']], droite: [[1, 'M:PbO2'], [4, 'H+'], [1, 'SO42-']], n: 2 }
                  : { gauche: [[1, 'M:PbO2'], [4, 'H+'], [1, 'SO42-']], droite: [[1, 'M:PbSO4'], [2, 'H2O']], n: 2 };
  }
  return null;
}

// Demi-équation en texte (loupe) : « 2 H₂O → O₂ + 4 H⁺ + 4 e⁻ »
function texteDemiEquation(r, c) {
  var d = demiEquation(r, c);
  var membre = function (l) {
    return l.map(function (p) { return (p[0] > 1 ? p[0] + ' ' : '') + espece(p[1]).txt; }).join(' + ');
  };
  var e = (d.n > 1 ? d.n + ' ' : '') + 'e⁻';
  return r.ox ? membre(d.gauche) + ' → ' + membre(d.droite) + ' + ' + e
              : membre(d.gauche) + ' + ' + e + ' → ' + membre(d.droite);
}

// Gaz dégagé par une réaction (null s'il n'y en a pas)
function gazDegage(r) {
  return !r ? null : r.type === 'H2' ? 'H2' : r.type === 'O2' ? 'O2' : r.type === 'Cl2' ? 'Cl2' : null;
}

// ══════════════════════════════════════════════════════════════════════
//  RAZ
// ══════════════════════════════════════════════════════════════════════

// Compartiment rempli de la solution `cle` à la concentration c
function _nouveauCompartiment(cle, c) {
  var S = SOLUTIONS[cle];
  var C = { n: {}, sp: {}, h: 0, cl: 0, spect: S.spect || null, nSpect: 0, anion: S.anion,
            nom: S.nom, sym0: S.metal || null, sol: cle };
  if (S.metal) C.n[S.metal] = c * P_VOLUME;
  for (var e in S.sp || {}) C.sp[e] = S.sp[e] * c * P_VOLUME;
  if (S.acidite) C.h = (S.acidite * c + 0.5) * P_VOLUME;
  if (S.spect) C.nSpect = S.nSpect * c * P_VOLUME;
  if (S.chlorure) C.cl = c * P_VOLUME;
  if (S.acide) C.h = c * P_VOLUME;
  if (S.sulfurique) { C.h = 2 * c * P_VOLUME; C.so4 = c * P_VOLUME; }
  return C;
}

function resetPileModele() {
  var i, elec = [], gaz = [null, null], refs = [null, null];
  pile.comp = [];
  if (deuxBechers()) {
    for (i = 0; i < 2; i++) {
      var D = demiPile(pile.metaux[i]);
      pile.comp.push(_nouveauCompartiment(D.sol, D.ref ? C_KCL_SAT : concInitiale(i)));
      elec.push(D.electrode);
      gaz[i] = D.gaz;
      refs[i] = D.ref || null;
    }
  } else if (enPac()) {
    pile.comp.push(_nouveauCompartiment('PAC', 1.0));
    elec = ['Pt', 'Pt'];
    gaz = ['H2', 'O2'];
  } else if (enPlomb()) {
    // Chargé : matière active seule, acide concentré. Déchargé à 90 % : le
    // sulfate de plomb couvre les plaques, l'acide s'est dilué (2 SO₄²⁻
    // et 4 H⁺ consommés pour 2 électrons)
    var x = pile.plombEtat === 'charge' ? 0 : 0.9 * N_PLAQUE;
    var C = _nouveauCompartiment('PLOMB', C_ACIDE_PLOMB);
    C.so4 -= 2 * x;
    C.h -= 4 * x;
    pile.comp.push(C);
    elec = ['Pb', 'PbO2'];
  } else {
    pile.comp.push(_nouveauCompartiment(pile.solution, concInitiale(0)));
    elec = pile.metaux.slice();
  }
  pile.lames = [];
  pile.gaz = [];
  for (i = 0; i < 2; i++) {
    pile.lames.push({ sym: elec[i], reste: N_LAME, depots: [], gaz: gaz[i], ref: refs[i], forme: {},
                      plomb: enPlomb() ? { n: N_PLAQUE - x, s: x } : null });
    pile.gaz.push({ H2: 0, O2: 0, Cl2: 0 });
  }
  pile.t = 0;
  pile.Imax = 0;
  pile.Q = 0;
  pile.horloge = 0;
  pile.phaseE = 0;
  pile.bulles = [];
  pile.accBulles = [0, 0, 0, 0];
  pile.E = femPile();
  pile.I = courantPile();
  _tirerParticules();
  pile.agitation = pile.I ? 0 : 1;
  _tirerBruitDepot();
}

// Ion représentatif d'un compartiment (option migration) : couleurs du
// cation et de l'anion de la solution (pas d'anion mobile dans la membrane)
function _couleursIons(C) {
  var fe3 = (SOLUTIONS[C.sol].sp || {})['Fe3+'];          // sulfate de fer(III) : Fe³⁺
  var cat = C.sym0 ? METAUX[C.sym0].ion : fe3 ? IONS_SIMPLES.Fe3.couleur
          : C.spect ? IONS_SIMPLES[C.spect].couleur : IONS_SIMPLES.H.couleur;
  return { cation: couleurRGB(cat), anion: C.anion ? couleurRGB(ANIONS[C.anion].couleur) : null };
}

// Bande d'un compartiment où les ions migrent : entre les électrodes
// seulement (rien à gauche de l'électrode de gauche ni à droite de celle
// de droite), et entre les parois du récipient ; deux béchers : entre
// l'électrode et la branche du pont salin (les ions arrivent du pont ou y
// partent, rien entre la branche et la paroi du bécher)
function _zoneIons(c) {
  var R = recipients()[c], w = enPac() ? P_PAC.ep : P_LAME_W;
  var Z = { a: Math.max(R.L + 1.6, lameX(0) + w / 2 + 1.4),
            b: Math.min(R.R - 1.6, lameX(1) - w / 2 - 1.4) };
  if (deuxBechers()) {
    if (c === 0) Z.b = Math.min(Z.b, P_PONT_X[0]);
    else Z.a = Math.max(Z.a, P_PONT_X[1]);
  }
  return Z;
}

// Ions du montage (option migration), rangés pour qu'on suive bien leur
// mouvement : dans chaque compartiment, des files horizontales
// régulièrement espacées, cations et anions en files alternées (décalées
// d'une demi-maille) ; électroneutralité visible (choix de l'utilisateur) :
// les anions sont placés en miroir des cations dans la bande (à 1/4 et 3/4
// de maille), et vont en sens inverse : chaque cation a un anion symétrique
// qui atteint le bord opposé au même instant, avec le même fondu, donc
// autant de cations que d'anions visibles à chaque instant ; dans le
// pont salin, une seule file sur l'axe du tube, K⁺ et NO₃⁻ alternés au départ
var N_FILES_IONS = 4;          // files d'ions dans chaque compartiment
var PAS_IONS = 5.5;            // espacement des ions d'une file (unités de scène)
var N_IONS_PONT = 8;           // K⁺ du pont (autant de NO₃⁻)

function _tirerParticules() {
  var R = recipients(), comps = [];
  for (var c = 0; c < R.length; c++) {
    var coul = _couleursIons(pile.comp[c]), liste = [];
    var Z = _zoneIons(c), larg = Z.b - Z.a;
    var n = Math.max(3, Math.round(larg / PAS_IONS));     // au moins 3 par file (béchers étroits entre lame et pont)
    for (var j = 0; j < N_FILES_IONS; j++) {
      var cation = j % 2 === 0 || !coul.anion;
      for (var k = 0; k < n; k++) {
        liste.push({
          x: Z.a + (k + (cation ? 0.25 : 0.75)) * larg / n,
          y: P_SOL_TOP + 4.5 + j * 5.5,
          signe: cation ? 1 : -1,
          rgb: cation ? coul.cation : coul.anion,
          ag: _phasesAgitation()
        });
      }
    }
    comps.push(liste);
  }
  var pont = [], L = _longueurPont();
  for (j = 0; j < 2; j++) {
    for (k = 0; k < N_IONS_PONT; k++) {
      pont.push({
        s: (k + (j ? 0.5 : 0)) * L / N_IONS_PONT,
        signe: j ? -1 : 1,
        rgb: couleurRGB(j ? ANIONS.NO3.couleur : K_PONT.couleur),
        ag: _phasesAgitation()
      });
    }
  }
  pile.particules = { comps: comps, pont: pont };
}

// Agitation d'un ion : somme de deux sinusoïdes par axe, de fréquences et
// de phases tirées au hasard (mouvement irrégulier, qui reste près de sa place)
function _phasesAgitation() {
  var r = function (a, b) { return a + Math.random() * (b - a); };
  return { wx: [r(1.6, 2.6), r(3.0, 4.4)], wy: [r(1.6, 2.6), r(3.0, 4.4)],
           px: [r(0, 6.28), r(0, 6.28)], py: [r(0, 6.28), r(0, 6.28)] };
}

// Décalage d'agitation d'un ion à l'instant de l'horloge, pour l'amplitude A
function _decalageAgitation(ag, A) {
  var t = pile.horloge, k = A * pile.agitation;
  if (k <= 0) return { x: 0, y: 0 };
  return { x: k * (0.65 * Math.sin(ag.wx[0] * t + ag.px[0]) + 0.35 * Math.sin(ag.wx[1] * t + ag.px[1])),
           y: k * (0.65 * Math.sin(ag.wy[0] * t + ag.py[0]) + 0.35 * Math.sin(ag.wy[1] * t + ag.py[1])) };
}

// Contour irrégulier des dépôts (fixe, tiré une fois)
function _tirerBruitDepot() {
  var alea = creerAlea(20261028);
  var b = [];
  for (var i = 0; i < 2; i++) {
    var cotes = [[], []];
    for (var c = 0; c < 2; c++) for (var k = 0; k <= 24; k++) cotes[c].push(0.55 + 0.45 * alea());
    b.push(cotes);
  }
  pile.bruitDepot = b;

  // Érosion : profondeur relative des creux le long des deux côtés et du
  // bas de la partie immergée (surtout des creux peu profonds, quelques
  // piqûres marquées), lissée avec les voisins
  var e = [];
  for (i = 0; i < 2; i++) {
    var bords = [];
    for (c = 0; c < 3; c++) {
      var nb = c < 2 ? 24 : 6, r = [], v = [];
      for (k = 0; k <= nb; k++) r.push(Math.pow(alea(), 1.6));
      for (k = 0; k <= nb; k++)
        v.push(0.5 * r[k] + 0.25 * (r[Math.max(0, k - 1)] + r[Math.min(nb, k + 1)]));
      bords.push(v);
    }
    e.push(bords);
  }
  pile.bruitErosion = e;
}

// ══════════════════════════════════════════════════════════════════════
//  Mise à jour
// ══════════════════════════════════════════════════════════════════════

// Fonctionnement pendant dt secondes (temps accéléré). Pas adaptatifs : la
// quantité d'électrons échangée à chaque pas reste petite devant les
// réactifs restants, et ne dépasse jamais la couche de surface de l'anode
// ni le cation réduit à la cathode (on passe ensuite au suivant) ; les
// réactions qui changent le pH avancent par petits pas.
// La durée n'avance qu'avec le courant : le chronomètre s'arrête dès que la
// pile est usée ou l'électrolyse terminée (choix de l'utilisateur)
function _integrerPile(dt) {
  var pas = 0;
  while (dt > 1e-9 && pas < 500) {
    pas++;
    var I = courantPile();
    pile.Imax = Math.max(pile.Imax, Math.abs(I));
    if (Math.abs(I) < 1e-9) break;
    var iA = I > 0 ? 0 : 1, iC = 1 - iA;
    var s = _sens(iA);
    if (!s) break;
    var ne = Math.abs(I) * dt / FARADAY;       // électrons échangés (mol)
    var parts = _parts(iA, s.ox).concat(_parts(iC, s.red)), k;
    for (k = 0; k < parts.length; k++) ne = Math.min(ne, _pasMax(parts[k].i, parts[k].r) / parts[k].p);
    if (!(ne > 0)) break;
    var h = ne * FARADAY / Math.abs(I);
    for (k = 0; k < parts.length; k++) _appliquer(parts[k].i, parts[k].r, ne * parts[k].p);
    _nettoyer(pile.lames[iA]);
    pile.t += h;
    pile.Q += ne * FARADAY;
    dt -= h;
  }
}

// Parts des électrons échangés sur l'électrode i, où le couple retenu fait
// réagir r : les réactions plus faciles que r, dont le réactif s'épuise
// (sinon elles auraient été retenues), en prennent chacune la fraction f
// de ce qui reste (la plus facile d'abord), r le reste. Elles continuent
// ainsi jusqu'à épuisement au lieu de s'arrêter net quand r prend le
// relais (Cu²⁺ en traces d'une pile Daniell aidée par le générateur :
// H₂ se dégage et le cuivre finit de se déposer). Liste de { i, r, p }.
function _parts(i, r) {
  var cle = function (x) { return r.ox ? -(x.E + x.eta) : x.E - x.eta; };
  var l = (r.ox ? oxydationsPossibles(i) : reductionsPossibles(i)).filter(function (x) {
    return !(x.type === r.type && x.sym === r.sym) && cle(x) > cle(r) && x.f > 0;
  });
  l.sort(function (a, b) { return cle(b) - cle(a); });
  var reste = 1, parts = [];
  for (var k = 0; k < l.length && reste > 1e-9; k++) {
    var p = reste * Math.min(1, l[k].f);
    parts.push({ i: i, r: l[k], p: p });
    reste -= p;
  }
  if (reste > 1e-9) parts.push({ i: i, r: r, p: reste });
  return parts;
}

// Électrons (mol) au plus échangés en un pas par la réaction r sur
// l'électrode i
function _pasMax(i, r) {
  var c = compElectrode(i), C = pile.comp[c], L = pile.lames[i];
  if (r.type === 'metal' && r.ox) {
    var cch = _coucheOx(L, r.sym), couche = cch ? cch.n : L.reste;
    return Math.min(0.05 * oxydable(i), couche) * r.z;
  }
  if (r.type === 'metal') return Math.min(0.05 * cationsTotal(c) * P_VOLUME, C.n[r.sym]) * r.z;
  if (r.type === 'Cl2') return 0.05 * C.cl;
  if (r.type === 'ref' || r.type === 'Cl2red') return 1e-3;    // réactifs en excès (solide, gaz amené)
  if (r.type === 'redox') {
    // 5 % du réactif dissous ; permanganate : H⁺ consommés ou produits par petits pas
    var K = COUPLES_SOL[r.sym], m = 0.05 * nEspece(C, r.ox ? K.red : K.ox) / (r.ox ? K.nRed : K.nOx) * K.z;
    return K.nH ? Math.min(m, Math.max(0.1 * Math.abs(C.h), 2e-6) * K.z / K.nH) : m;
  }
  if (r.type === 'PbSO4' || r.type === 'PbO2') {
    // Décharge : matière active et acide ; charge : sulfate de plomb
    var P = L.plomb, dech = r.ox !== (r.type === 'PbO2');
    return 0.05 * 2 * (dech ? Math.min(P.n, C.so4) : P.s) + 1e-9;
  }
  return Math.max(0.1 * Math.abs(C.h), 2e-6);     // H⁺ ou HO⁻ produits ou consommés
}

// Effet de ne mol d'électrons échangés par la réaction r sur l'électrode i
function _appliquer(i, r, ne) {
  var C = pile.comp[compElectrode(i)], L = pile.lames[i], G = pile.gaz[i];
  switch (r.type) {
    case 'metal':
      if (r.ox) {
        // Couche de surface → ions dans le compartiment
        var cOx = _coucheOx(L, r.sym);
        if (cOx) cOx.n -= ne / r.z;
        else L.reste -= ne / r.z;
        C.n[r.sym] = (C.n[r.sym] || 0) + ne / r.z;
      } else {
        // Cation → nouvelle couche (ou couche de surface du même métal).
        // Le métal de la lame qui se redépose sur la lame rongée (pile
        // rechargée) en comble d'abord les creux
        var nM = ne / r.z;
        C.n[r.sym] -= nM;
        if (C.n[r.sym] < 1e-14) C.n[r.sym] = 0;
        if (!L.depots.length && r.sym === L.sym && L.reste < N_LAME) {
          var comble = Math.min(nM, N_LAME - L.reste);
          L.reste += comble;
          nM -= comble;
        }
        // Deux métaux déposés en même temps (_parts) : chacun rejoint sa
        // couche parmi les deux dernières, sans empiler des couches alternées
        if (nM <= 0) break;
        var nd = L.depots.length, top = L.depots[nd - 1], sous = L.depots[nd - 2];
        if (top && top.sym === r.sym) top.n += nM;
        else if (sous && sous.sym === r.sym) sous.n += nM;
        else L.depots.push({ sym: r.sym, n: nM });
      }
      break;
    case 'H2':    C.h -= ne; G.H2 += ne / 2; break;     // 2 H⁺ (ou 2 H₂O) + 2 e⁻ → H₂ (+ 2 HO⁻)
    case 'O2red': C.h -= ne; G.O2 -= ne / 4; break;     // O₂ + 4 H⁺ + 4 e⁻ → 2 H₂O
    case 'O2':    C.h += ne; G.O2 += ne / 4; break;     // 2 H₂O → O₂ + 4 H⁺ + 4 e⁻
    case 'redox': {                                     // ox + nH H⁺ + z e⁻ ⇄ red + nEau H₂O
      var K = COUPLES_SOL[r.sym], x = ne / K.z * (r.ox ? -1 : 1);
      _ajouterEspece(C, K.ox, -x * K.nOx);
      _ajouterEspece(C, K.red, x * K.nRed);
      C.h -= x * K.nH;
      // Produit formé contre cette électrode (cf. _reactionsRedox) ; ce qui
      // en a été consommé ne compte plus
      var prod = r.ox ? K.ox : K.red, reac = r.ox ? K.red : K.ox;
      L.forme[prod] = (L.forme[prod] || 0) + Math.abs(x) * (r.ox ? K.nOx : K.nRed);
      pile.lames.forEach(function (Lk) {
        if (Lk.forme[reac]) Lk.forme[reac] = Math.min(Lk.forme[reac], nEspece(C, reac));
      });
      break;
    }
    case 'Cl2':   C.cl -= ne; G.Cl2 += ne / 2; break;   // 2 Cl⁻ → Cl₂ + 2 e⁻
    case 'Cl2red': C.cl += ne; G.Cl2 -= ne / 2; break;  // Cl₂ + 2 e⁻ → 2 Cl⁻
    case 'ref':   C.cl += r.ox ? -ne : ne; break;       // un Cl⁻ par électron (KCl saturé : sans effet visible)
    case 'H2ox':  C.h += ne; G.H2 -= ne / 2; break;     // H₂ → 2 H⁺ + 2 e⁻
    case 'PbSO4':                                       // Pb + SO₄²⁻ ⇄ PbSO₄ + 2 e⁻
    case 'PbO2': {                                      // PbO₂ + 4 H⁺ + SO₄²⁻ + 2 e⁻ ⇄ PbSO₄ + 2 H₂O
      var P = L.plomb, k = ne / 2, dech = r.ox !== (r.type === 'PbO2') ? 1 : -1;
      k = dech > 0 ? Math.min(k, P.n) : Math.min(k, P.s);
      P.n -= dech * k; P.s += dech * k;
      C.so4 -= dech * k;
      if (r.type === 'PbO2') C.h -= dech * 4 * k;
      break;
    }
  }
}

// Couches de dépôt épuisées retirées
function _nettoyer(L) {
  L.depots = L.depots.filter(function (d) { return d.n >= 1e-12; });
  if (L.reste < 1e-12) L.reste = 0;
}

// dtSim : temps d'animation (s), nul en pause
function majPile(dtSim) {
  if (dtSim > 0 && circuitFerme()) _integrerPile(dtSim * TEMPS_ACCEL);
  pile.E = femPile();
  pile.I = courantPile();
  if (dtSim <= 0) return;

  pile.horloge += dtSim;
  var sgn = pile.I > 0 ? 1 : pile.I < 0 ? -1 : 0;
  var f = facteurCourant();
  // Agitation des ions : s'efface avec le courant, revient sans lui
  pile.agitation += ((sgn ? 0 : 1) - pile.agitation) * Math.min(1, dtSim / T_AGIT_IONS);

  // Électrons des fils : de l'anode vers la cathode dans le circuit
  // extérieur, soit vers les s croissants (gauche → droite) si I > 0
  pile.phaseE += sgn * f * V_ELEC_FIL * dtSim;

  // Ions : les cations suivent le courant dans les solutions et le pont
  // (gauche → droite si I > 0), les anions vont en sens inverse
  var v = sgn * f * V_ION_MACRO * dtSim;
  var P = pile.particules, R = recipients();
  for (var c = 0; c < R.length; c++) {
    var Z = _zoneIons(c), a = Z.a, b = Z.b;
    for (var k = 0; k < P.comps[c].length; k++) {
      var p = P.comps[c][k];
      p.x += p.signe * v;
      if (p.x > b) p.x -= b - a;
      if (p.x < a) p.x += b - a;
    }
  }
  var L = _longueurPont();
  for (k = 0; k < P.pont.length; k++) {
    var q = P.pont[k];
    q.s += q.signe * v;
    if (q.s > L) q.s -= L;
    if (q.s < 0) q.s += L;
  }
  _majBulles(dtSim, f);
}

// Bulles : dégagement gazeux le long des électrodes (deux fois plus de
// bulles de H₂ que de O₂ pour un même courant), et barbotage continu du
// gaz amené par un tube (demi-piles gazeuses)
function _majBulles(dt, f) {
  var i, k, B = pile.bulles;
  for (i = 0; i < 2; i++) {
    var g = gazDegage(reactionEnCours(i));
    if (g && !enPac()) {
      var parE = g === 'O2' ? 0.5 : 1;             // O₂ : 4 e⁻ par molécule
      pile.accBulles[i] += N_BULLES_S * f * parE * dt;
      while (pile.accBulles[i] >= 1) {
        pile.accBulles[i] -= 1;
        var cote = Math.random() < 0.5 ? -1 : 1;
        B.push({ x: lameX(i) + cote * (P_LAME_W / 2 + 0.3 + Math.random() * 0.6),
                 y: P_SOL_TOP + 5 + Math.random() * (P_LAME_YB - P_SOL_TOP - 6),
                 r: 0.35 + Math.random() * 0.35, vy: 6 + Math.random() * 4, gaz: g, phi: Math.random() * 6.28 });
      }
    }
    if (pile.lames[i].gaz && deuxBechers()) {
      pile.accBulles[2 + i] += 5 * dt;
      while (pile.accBulles[2 + i] >= 1) {
        pile.accBulles[2 + i] -= 1;
        B.push({ x: tubeGazX(i) + (Math.random() - 0.5) * 0.8, y: P_LAME_YB - 1,
                 r: 0.5 + Math.random() * 0.4, vy: 7 + Math.random() * 3, gaz: pile.lames[i].gaz, phi: Math.random() * 6.28 });
      }
    }
  }
  for (k = B.length - 1; k >= 0; k--) {
    B[k].y -= B[k].vy * dt;
    if (B[k].y < P_SOL_TOP + B[k].r) B.splice(k, 1);
  }
}

// ══════════════════════════════════════════════════════════════════════
//  Disposition du canvas (montage à gauche, loupe à droite ; en portrait,
//  montage en haut, loupe en bas)
// ══════════════════════════════════════════════════════════════════════

var dispP = { W: 0, H: 0, mx: 0, my: 0, k: 1, lx: 0, ly: 0, lr: 0 };

function calculerDispositionPile(W, H) {
  dispP.W = W; dispP.H = H;
  var rw, rh;
  if (W >= 1.15 * H) {
    // Loupe un peu au-dessus du milieu : deux lignes de légende dessous ;
    // sa bande, à droite, est juste assez large pour elle (diamètre et une
    // petite marge de chaque côté) : le montage prend tout le reste (choix
    // de l'utilisateur ; taille de la loupe inchangée)
    dispP.lr = Math.min(W * 0.2, H * 0.5) * 0.78;
    var marge = Math.max(12, 0.06 * dispP.lr);
    dispP.lx = W - marge - dispP.lr;
    dispP.ly = H * 0.47;
    rw = W - 2 * (dispP.lr + marge); rh = H;
  } else {
    rw = W; rh = H * 0.52;
    dispP.lx = W * 0.5;
    dispP.ly = H * 0.74;
    dispP.lr = Math.min(W * 0.5, H * 0.22) * 0.8;
  }
  dispP.k  = Math.min(rw / P_SCENE_W, rh / P_SCENE_H) * 0.97;
  dispP.mx = (rw - P_SCENE_W * dispP.k) / 2;
  dispP.my = (rh - P_SCENE_H * dispP.k) / 2;
}

function pileVersPx(x, y) { return { x: dispP.mx + dispP.k * x, y: dispP.my + dispP.k * y }; }
function pxVersPile(px, py) { return { x: (px - dispP.mx) / dispP.k, y: (py - dispP.my) / dispP.k }; }

// ══════════════════════════════════════════════════════════════════════
//  Circuit extérieur : composants posés sur le fil du haut
//  (x0, x1 : bornes de gauche et de droite), tous entre x = 48 et 92 pour
//  laisser passer les fils verticaux des deux montages
// ══════════════════════════════════════════════════════════════════════

function composantsCircuit() {
  var A = { type: 'multimetre', mode: 'A', x0: 49, x1: 65 };
  var K = { type: 'interrupteur', x0: 69, x1: 76 };
  switch (pile.dipole) {
    case 'voltmetre':  return [{ type: 'multimetre', mode: 'V', x0: 61, x1: 79 }];
    case 'resistance': return [A, K, { type: 'resistance', x0: 81, x1: 91 }];
    case 'lampe':      return [A, K, { type: 'lampe', x0: 82, x1: 90 }];
    case 'generateur': return [A, K, { type: 'generateur', x0: 80, x1: 93 }];
    default:           return [{ type: 'ouvert', x0: 62, x1: 78 }];
  }
}

// Fil de l'électrode de gauche à celle de droite (ligne brisée), parcouru
// par les électrons
function _cheminFil() {
  return [[lameX(0), P_LAME_TOP - 1], [lameX(0), P_FIL_Y],
          [lameX(1), P_FIL_Y], [lameX(1), P_LAME_TOP - 1]];
}

// Axe du pont salin (ligne brisée), parcouru par les ions du pont
var _CHEMIN_PONT = [[P_PONT_X[0], P_PONT_BAS - 1], [P_PONT_X[0], P_PONT_Y],
                    [P_PONT_X[1], P_PONT_Y], [P_PONT_X[1], P_PONT_BAS - 1]];

function _longueurLigne(pts) {
  var L = 0;
  for (var i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}
function _longueurPont() { return _longueurLigne(_CHEMIN_PONT); }

// Point à l'abscisse curviligne s d'une ligne brisée, avec la direction
// du segment (tx, ty)
function _pointLigne(pts, s) {
  for (var i = 1; i < pts.length; i++) {
    var dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
    var d = Math.hypot(dx, dy);
    if (s <= d || i === pts.length - 1) {
      var k = Math.max(0, Math.min(1, s / d));
      return { x: pts[i - 1][0] + dx * k, y: pts[i - 1][1] + dy * k, tx: dx / d, ty: dy / d };
    }
    s -= d;
  }
  return null;
}

// Zones que la loupe peut grossir (cercles cliquables sur le montage)
// (pile à combustible : la zone « pont » est la membrane)
function zonesLoupe() {
  var w = enPac() ? P_PAC.ep : P_LAME_W;
  var Z = {
    gauche: { x: lameX(0) + w / 2, y: P_Y_LOUPE },
    droite: { x: lameX(1) - w / 2, y: P_Y_LOUPE },
    fil:    { x: lameX(0) + 3.6, y: P_FIL_Y }
  };
  if (deuxBechers()) Z.pont = { x: (P_PONT_X[0] + P_PONT_X[1]) / 2, y: P_PONT_Y };
  if (enPac()) Z.pont = { x: (lameX(0) + lameX(1)) / 2, y: P_Y_LOUPE };
  return Z;
}

// La zone est-elle visible (pont salin sorti des solutions : plus de zone du pont)
// Pas de loupe sur une électrode de référence
function zoneDisponible(nom) {
  if (nom === 'gauche' || nom === 'droite') {
    var L = pile.lames[nom === 'gauche' ? 0 : 1];
    return !(L && L.ref);
  }
  return nom !== 'pont' || enPac() || pontPresent();
}
var R_ZONE = 2.4;

// ══════════════════════════════════════════════════════════════════════
//  Rendu du montage
// ══════════════════════════════════════════════════════════════════════

function dessinerMontage(ctx) {
  ctx.save();
  ctx.translate(dispP.mx, dispP.my);
  ctx.scale(dispP.k, dispP.k);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Table
  ctx.fillStyle = '#e6dccb';
  ctx.fillRect(0, P_TABLE_Y, P_SCENE_W, 3.2);
  ctx.strokeStyle = '#b0a898';
  ctx.lineWidth = 0.3;
  ctx.beginPath(); ctx.moveTo(0, P_TABLE_Y); ctx.lineTo(P_SCENE_W, P_TABLE_Y); ctx.stroke();

  if (enPac()) {
    _dessinerPac(ctx);
  } else {
    _dessinerRecipients(ctx);
  }

  _dessinerCircuit(ctx);
  if (pile.showCourant) _dessinerCourant(ctx);
  _dessinerEtiquettesP(ctx);
  _dessinerZones(ctx);

  ctx.restore();
}

// Béchers ou cuve : solutions (couleur pleine + modelé), ions qui migrent,
// tubes d'arrivée des gaz, lames, bulles, pont, puis voile de la solution
// devant ce qui est immergé, puis le verre
function _dessinerRecipients(ctx) {
  var R = recipients(), c, i, cols = [];
  for (c = 0; c < R.length; c++) cols.push(_couleurCompartiment(c));
  for (c = 0; c < R.length; c++) {
    _cheminInterieurP(ctx, R[c], P_SOL_TOP);
    ctx.fillStyle = rgbCss(cols[c]);
    ctx.fill();
    _dessinerVolumeP(ctx, R[c]);
  }
  if (pile.showMigration) _dessinerIonsComps(ctx);
  for (i = 0; i < 2; i++) if (pile.lames[i].gaz) _dessinerTubeGaz(ctx, i);
  for (i = 0; i < 2; i++) _dessinerLameP(ctx, i);
  _dessinerBulles(ctx);
  if (deuxBechers()) _dessinerPont(ctx);
  for (c = 0; c < R.length; c++) {
    _cheminInterieurP(ctx, R[c], P_SOL_TOP);
    ctx.fillStyle = rgbCss(cols[c], ALPHA_VOILE);
    ctx.fill();
    ctx.strokeStyle = rgbCss(nuance(cols[c], -0.3), 0.8);
    ctx.lineWidth = 0.35;
    ctx.beginPath();
    ctx.moveTo(R[c].L, P_SOL_TOP); ctx.lineTo(R[c].R, P_SOL_TOP);
    ctx.stroke();
    _dessinerVerreP(ctx, R[c]);
  }
  if (deuxBechers() && pile.showMigration) _dessinerIonsPont(ctx);
}

// ── Pile à combustible ────────────────────────────────────────────────
// Boîtier gris : à gauche la chambre du dihydrogène, à droite celle du
// dioxygène, chacune fermée par une électrode de platine poreuse ; entre
// les deux, l'électrolyte acide (membrane échangeuse de protons). Le
// dihydrogène et le dioxygène arrivent en continu, l'eau formée s'écoule.
var COUL_MEMBRANE = [238, 226, 170];

function _dessinerPac(ctx) {
  var B = P_PAC, yH = B.haut, yB = P_TABLE_Y, i;
  var R = recipients()[0];
  // Boîtier
  ctx.fillStyle = '#8d969f';
  ctx.strokeStyle = '#4a525c';
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(B.L, yH - 1.2, B.R - B.L, yB - yH + 1.2, 1.2);
  else ctx.rect(B.L, yH - 1.2, B.R - B.L, yB - yH + 1.2);
  ctx.fill(); ctx.stroke();
  // Chambres des gaz
  ctx.fillStyle = '#eef3f7';
  ctx.fillRect(B.L + 1, yH, lameX(0) - B.ep / 2 - B.L - 1, yB - yH - 1);
  ctx.fillRect(lameX(1) + B.ep / 2, yH, B.R - 1 - lameX(1) - B.ep / 2, yB - yH - 1);
  // Électrolyte (membrane)
  ctx.fillStyle = rgbCss(COUL_MEMBRANE);
  ctx.fillRect(R.L, yH, R.R - R.L, yB - yH - 1);
  ctx.strokeStyle = rgbCss(nuance(COUL_MEMBRANE, -0.12));
  ctx.lineWidth = 0.15;
  for (var x = R.L + 3; x < R.R - 1; x += 3) {
    ctx.beginPath(); ctx.moveTo(x, yH + 0.6); ctx.lineTo(x, yB - 1.6); ctx.stroke();
  }
  if (pile.showMigration) _dessinerIonsComps(ctx);
  // Électrodes poreuses de platine, et tiges vers les pinces
  var col = couleurRGB(METAUX.Pt.atome);
  for (i = 0; i < 2; i++) {
    var x0 = lameX(i) - B.ep / 2;
    ctx.fillStyle = rgbCss(nuance(col, -0.25));
    ctx.fillRect(x0, yH, B.ep, yB - yH - 1);
    ctx.fillStyle = rgbCss(nuance(col, 0.35));
    for (var yp = yH + 1; yp < yB - 1.5; yp += 1.6) {
      ctx.beginPath();
      ctx.arc(x0 + 0.8 + ((yp * 7) % 1.4), yp, 0.3, 0, Math.PI * 2);
      ctx.arc(x0 + 2.1 - ((yp * 5) % 1.2), yp + 0.8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6f7880';
    ctx.fillRect(lameX(i) - 0.6, P_LAME_TOP, 1.2, yH - 1.2 - P_LAME_TOP);
    _dessinerPince(ctx, lameX(i), P_LAME_TOP, 2);
  }
  // Arrivées des gaz et sortie de l'eau (flèches)
  ctx.textBaseline = 'middle';
  _flecheGaz(ctx, B.L - 9, 70, B.L + 1, 'H₂', '#2c3e50');
  _flecheGaz(ctx, B.R + 9, 70, B.R - 1, 'O₂', '#2c3e50');
  _flecheGaz(ctx, B.R - 1, 84, B.R + 9, 'H₂O', '#2a6aaa');
  ctx.fillStyle = '#5a6a78';
  ctx.textAlign = 'center';
  texteEchelle(ctx, 'H₂', (B.L + lameX(0)) / 2, yH + 4, 2.6, '700', dispP.k);
  texteEchelle(ctx, 'O₂', (B.R + lameX(1)) / 2, yH + 4, 2.6, '700', dispP.k);
  texteEchelle(ctx, trad('Membrane'), (R.L + R.R) / 2, yH + 3.2, 2.4, '600', dispP.k);
}

// Flèche horizontale d'arrivée ou de sortie d'un fluide, avec son nom
function _flecheGaz(ctx, xa, y, xb, txt, couleur) {
  var s = xb > xa ? 1 : -1;
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = 0.5;
  ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb - s * 1.2, y); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(xb, y); ctx.lineTo(xb - s * 1.4, y - 0.9); ctx.lineTo(xb - s * 1.4, y + 0.9);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = 'center';
  texteEchelle(ctx, txt, (xa + xb) / 2, y - 2.2, 2.4, '700', dispP.k);
}

// ── Tube d'arrivée d'un gaz (demi-pile gazeuse) ───────────────────────
function _dessinerTubeGaz(ctx, i) {
  var x = tubeGazX(i), yh = P_LAME_TOP + 2, yb = P_LAME_YB - 0.5;
  ctx.lineCap = 'butt';
  ctx.strokeStyle = '#6f7f8c';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x, yh); ctx.lineTo(x, yb); ctx.stroke();
  ctx.strokeStyle = '#f2f6f9';
  ctx.lineWidth = 1.0;
  ctx.beginPath(); ctx.moveTo(x, yh - 0.3); ctx.lineTo(x, yb + 0.3); ctx.stroke();
  ctx.lineCap = 'round';
  ctx.fillStyle = '#2c3e50';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  texteEchelle(ctx, ESPECES[pile.lames[i].gaz].txt, x, yh - 1.2, 2.6, '700', dispP.k);
}

// ── Bulles de gaz (incolores ; dichlore jaune-vert) ───────────────────
function _dessinerBulles(ctx) {
  var B = pile.bulles;
  ctx.lineWidth = 0.14;
  for (var k = 0; k < B.length; k++) {
    var b = B[k], x = b.x + 0.25 * Math.sin(pile.horloge * 6 + b.phi);
    ctx.fillStyle = b.gaz === 'Cl2' ? 'rgba(200,225,90,0.7)' : 'rgba(255,255,255,0.55)';
    ctx.strokeStyle = b.gaz === 'Cl2' ? 'rgba(120,150,40,0.8)' : 'rgba(80,105,125,0.65)';
    ctx.beginPath();
    ctx.arc(x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
}

// ── Couleur d'un compartiment ─────────────────────────────────────────
// Mêmes teintes que l'onglet Oxydoréduction (METAUX[…].solution), sur une
// échelle logarithmique de la concentration : 1 mol/L → teinte la plus
// soutenue, 0,005 mol/L et moins → l'eau. Plusieurs espèces colorées :
// moyenne pondérée par leurs concentrations. Ions incolores : l'eau.
function _couleurCompartiment(c) {
  if (enPac()) return COUL_MEMBRANE.slice();
  var C = pile.comp[c], somme = [0, 0, 0], poids = 0, presence = 0, teintes = [], cle;
  // Teintes et concentrations : cations métalliques, espèces dissoutes colorées
  for (cle in C.n) teintes.push([METAUX[cle].solution, concentrationC(c, cle)]);
  for (cle in C.sp) teintes.push([COUL_SP[cle], concEspece(c, cle)]);
  for (var k0 = 0; k0 < teintes.length; k0++) {
    var stops = teintes[k0][0], conc = teintes[k0][1];
    if (!stops || conc <= 0) continue;
    var t = Math.max(0, Math.min(1, (Math.log(conc) / Math.LN10 + 2.3) / 2.3));
    var pres = Math.min(1, t / 0.35);
    var rgb = couleurSuite(stops, t);
    var w = conc * pres;
    for (var k = 0; k < 3; k++) somme[k] += w * rgb[k];
    poids += w;
    presence = Math.max(presence, pres);
  }
  if (poids <= 0) return _EAU.slice();
  return melange(_EAU, [somme[0] / poids, somme[1] / poids, somme[2] / poids], presence);
}

// Couleur de la solution autour de l'électrode i (loupe)
function couleurSolutionElectrode(i) { return _couleurCompartiment(compElectrode(i)); }

// ── Récipients (mêmes formes que becher.js) ───────────────────────────
function _cheminInterieurP(ctx, B, yHaut) {
  ctx.beginPath();
  ctx.moveTo(B.L, yHaut);
  ctx.lineTo(B.L, P_TABLE_Y - 1);
  ctx.quadraticCurveTo(B.L, P_TABLE_Y, B.L + 1, P_TABLE_Y);
  ctx.lineTo(B.R - 1, P_TABLE_Y);
  ctx.quadraticCurveTo(B.R, P_TABLE_Y, B.R, P_TABLE_Y - 1);
  ctx.lineTo(B.R, yHaut);
  ctx.closePath();
}

function _dessinerVolumeP(ctx, B) {
  _cheminInterieurP(ctx, B, P_SOL_TOP);
  var g = ctx.createLinearGradient(B.L, 0, B.R, 0);
  g.addColorStop(0,    'rgba(255,255,255,0.38)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.10)');
  g.addColorStop(0.5,  'rgba(255,255,255,0)');
  g.addColorStop(0.82, 'rgba(255,255,255,0.10)');
  g.addColorStop(1,    'rgba(255,255,255,0.38)');
  ctx.fillStyle = g;
  ctx.fill();
  var h = ctx.createLinearGradient(0, P_SOL_TOP, 0, P_TABLE_Y);
  h.addColorStop(0,    'rgba(255,255,255,0.22)');
  h.addColorStop(0.15, 'rgba(255,255,255,0)');
  h.addColorStop(0.7,  'rgba(0,30,60,0)');
  h.addColorStop(1,    'rgba(0,30,60,0.12)');
  ctx.fillStyle = h;
  ctx.fill();
}

// Verre : bec verseur côté extérieur (bécher), aucun pour la cuve
function _dessinerVerreP(ctx, B) {
  var L = B.L, R = B.R, T = P_BECHER_TOP;
  ctx.strokeStyle = '#6f7f8c';
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  if (B.bec < 0) {
    ctx.moveTo(L - 1.6, T - 0.8);
    ctx.quadraticCurveTo(L, T, L, T + 2);
  } else {
    ctx.moveTo(L, T);
  }
  ctx.lineTo(L, P_TABLE_Y - 1);
  ctx.quadraticCurveTo(L, P_TABLE_Y, L + 1, P_TABLE_Y);
  ctx.lineTo(R - 1, P_TABLE_Y);
  ctx.quadraticCurveTo(R, P_TABLE_Y, R, P_TABLE_Y - 1);
  if (B.bec > 0) {
    ctx.lineTo(R, T + 2);
    ctx.quadraticCurveTo(R, T, R + 1.6, T - 0.8);
  } else {
    ctx.lineTo(R, T);
  }
  ctx.stroke();
  if (!B.bec) return;
  // Graduations, côté du bec
  ctx.strokeStyle = 'rgba(111,127,140,0.7)';
  ctx.lineWidth = 0.25;
  for (var k = 1; k <= 4; k++) {
    var y = P_TABLE_Y - k * 7.5, l = k % 2 ? 2 : 3.5;
    ctx.beginPath();
    if (B.bec < 0) { ctx.moveTo(L + 1, y); ctx.lineTo(L + 1 + l, y); }
    else           { ctx.moveTo(R - 1, y); ctx.lineTo(R - 1 - l, y); }
    ctx.stroke();
  }
}

// ── Lames : partie immergée rongée (métal de la lame oxydé) et couverte
//    de dépôt (couleur du métal de surface) ──
// Électrode de référence : tube de verre fermé par une pastille poreuse
// en bas, rempli de chlorure de potassium saturé ; dedans, l'élément
// actif (mercure et calomel : gris argenté et blanc ; fil d'argent couvert
// de chlorure d'argent : gris brun)
function _dessinerReference(ctx, i) {
  var xc = lameX(i), w = P_LAME_W, x0 = xc - w / 2, top = P_LAME_TOP, yb = P_LAME_YB, ecs = pile.lames[i].ref === 'ECS';
  ctx.fillStyle = 'rgba(236,244,248,0.9)';                 // KCl saturé, vu à travers le verre
  ctx.fillRect(x0, top + 3, w, yb - top - 3);
  ctx.strokeStyle = '#6f7f8c';                             // verre
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.moveTo(x0, top); ctx.lineTo(x0, yb - 0.6);
  ctx.quadraticCurveTo(x0, yb, x0 + 0.6, yb); ctx.lineTo(x0 + w - 0.6, yb);
  ctx.quadraticCurveTo(x0 + w, yb, x0 + w, yb - 0.6); ctx.lineTo(x0 + w, top);
  ctx.stroke();
  ctx.fillStyle = '#c9b48a';                               // pastille poreuse
  ctx.fillRect(x0 + 0.3, yb - 1.4, w - 0.6, 1.2);
  // Fil de contact puis élément actif
  ctx.strokeStyle = '#8a929c';
  ctx.lineWidth = 0.35;
  ctx.beginPath(); ctx.moveTo(xc, top); ctx.lineTo(xc, P_SOL_TOP + 6); ctx.stroke();
  if (ecs) {
    ctx.fillStyle = '#b8bec6';                             // mercure
    ctx.fillRect(xc - 0.8, P_SOL_TOP + 6, 1.6, 3);
    ctx.fillStyle = '#f7f6f1';                             // calomel
    ctx.fillRect(xc - 0.8, P_SOL_TOP + 9, 1.6, 4);
    ctx.strokeStyle = '#9aa2aa';
    ctx.lineWidth = 0.15;
    ctx.strokeRect(xc - 0.8, P_SOL_TOP + 6, 1.6, 7);
  } else {
    ctx.strokeStyle = '#8c7a6a';                           // argent couvert de AgCl
    ctx.lineWidth = 0.6;
    ctx.beginPath(); ctx.moveTo(xc, P_SOL_TOP + 6); ctx.lineTo(xc, yb - 4); ctx.stroke();
  }
  // Cristaux de KCl au fond (solution saturée)
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  for (var k = 0; k < 4; k++) ctx.fillRect(x0 + 0.5 + k * 0.8, yb - 2.3 - (k % 2) * 0.3, 0.6, 0.6);
  _dessinerPince(ctx, xc, top, w);
}

function _dessinerLameP(ctx, i) {
  var L = pile.lames[i];
  if (L.ref) { _dessinerReference(ctx, i); return; }
  var base = couleurRGB(METAUX[L.sym].atome);
  var xc = lameX(i), x0 = xc - P_LAME_W / 2;
  var top = P_LAME_TOP, yb = P_LAME_YB;
  var hSeche = P_SOL_TOP - top;

  ctx.fillStyle = _degradeMetal(ctx, x0, P_LAME_W, base, 0);
  ctx.fillRect(x0, top, P_LAME_W, hSeche);
  ctx.strokeStyle = rgbCss(nuance(base, -0.45));
  ctx.lineWidth = 0.25;
  ctx.strokeRect(x0, top, P_LAME_W, hSeche);

  // Partie immergée, amincie à mesure que le métal s'oxyde (elle
  // disparaît quand il est entièrement consommé) et rongée de creux
  // irréguliers dont la profondeur suit la quantité de métal perdue :
  // visibles dès le début, comme le dépôt sur l'autre électrode
  var perdu = Math.min(1, Math.max(0, 1 - L.reste / N_LAME));
  var hw = P_LAME_W / 2 * Math.pow(1 - perdu, 0.6);
  if (hw > 0.025) {
    var ero = Math.min(0.7 * hw, 1.3 * Math.sqrt(Math.min(1, (N_LAME - L.reste) / 0.02)));
    var Er = pile.bruitErosion[i], ne = Er[0].length - 1, nf = Er[2].length - 1;
    var He = yb - P_SOL_TOP, j;
    ctx.fillStyle = _degradeMetal(ctx, xc - hw, 2 * hw, base, -0.2 * perdu);
    ctx.beginPath();
    ctx.moveTo(xc - hw, P_SOL_TOP);
    for (j = 1; j <= ne; j++) ctx.lineTo(xc - hw + ero * Er[0][j], P_SOL_TOP + He * j / ne);
    for (j = 1; j < nf; j++) ctx.lineTo(xc - hw + 2 * hw * j / nf, yb - ero * Er[2][j]);
    for (j = ne; j >= 1; j--) ctx.lineTo(xc + hw - ero * Er[1][j], P_SOL_TOP + He * j / ne);
    ctx.lineTo(xc + hw, P_SOL_TOP);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Dépôt, en couche irrégulière autour de la partie immergée
  var gagne = depotTotal(i);
  if (gagne > 1e-6) {
    var e = 2.2 * Math.sqrt(Math.min(1.5, gagne / 0.02));
    var B = pile.bruitDepot[i], n = B[0].length - 1;
    var yH = P_SOL_TOP + 0.6, H = yb - yH;
    var col = _couleurDepotP(surfaceLame(i));
    ctx.fillStyle = rgbCss(col, 0.95);
    ctx.beginPath();
    for (var k = 0; k <= n; k++) ctx.lineTo(x0 - e * B[0][k], yH + H * k / n);
    ctx.lineTo(x0 - e * 0.6, yb + e * 0.5);
    ctx.lineTo(x0 + P_LAME_W + e * 0.6, yb + e * 0.5);
    for (k = n; k >= 0; k--) ctx.lineTo(x0 + P_LAME_W + e * B[1][k], yH + H * k / n);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgbCss(nuance(col, -0.3), 0.8);
    ctx.lineWidth = 0.2;
    ctx.stroke();
  }

  // Accumulateur : sulfate de plomb blanc qui couvre la partie immergée,
  // en taches de plus en plus serrées à mesure que la plaque se décharge
  if (L.plomb) {
    var fs = L.plomb.s / (L.plomb.n + L.plomb.s);
    if (fs > 0.005) {
      var Bp = pile.bruitDepot[i], H2 = yb - P_SOL_TOP, nb = Bp[0].length - 1;
      ctx.fillStyle = 'rgba(240,239,230,' + (0.25 + 0.55 * fs) + ')';
      for (var kk = 0; kk < nb; kk++) {
        for (var cc = 0; cc < 2; cc++) {
          if (Bp[cc][kk] > 0.55 + 0.45 * fs) continue;     // tache absente tant que la plaque est peu sulfatée
          ctx.beginPath();
          ctx.arc(x0 + 0.9 + cc * 2.2 + (Bp[1 - cc][kk] - 0.75) * 1.2, P_SOL_TOP + 1 + H2 * kk / nb,
                  0.55 + 0.6 * fs, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  _dessinerPince(ctx, xc, top, P_LAME_W);
}

// Pince crocodile en haut d'une électrode de largeur w
function _dessinerPince(ctx, xc, top, w) {
  ctx.fillStyle = '#4a525c';
  ctx.strokeStyle = '#2c3238';
  ctx.lineWidth = 0.25;
  ctx.beginPath();
  ctx.rect(xc - w / 2 - 0.6, top - 1.6, w + 1.2, 3.6);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a929c';
  ctx.fillRect(xc - w / 2 - 0.2, top - 1.1, w + 0.4, 0.6);
}

// Couleur du métal déposé (plus sombre que la lame, cf. _couleurDepot)
function _couleurDepotP(sym) {
  var D = METAUX[sym], col = couleurRGB(D.atome);
  return D.depot === 'eponge' ? [150, 72, 36]
       : D.depot === 'noir'   ? nuance(col, -0.5)
       : nuance(col, -0.28);
}

// ── Pont salin : tube en U renversé rempli de gel (K⁺ + NO₃⁻), bouché
//    de coton aux deux extrémités ──
function _cheminPont(ctx) {
  ctx.beginPath();
  ctx.moveTo(P_PONT_X[0], P_PONT_BAS);
  ctx.arcTo(P_PONT_X[0], P_PONT_Y, P_PONT_X[1], P_PONT_Y, 4);
  ctx.arcTo(P_PONT_X[1], P_PONT_Y, P_PONT_X[1], P_PONT_BAS, 4);
  ctx.lineTo(P_PONT_X[1], P_PONT_BAS);
}

function _dessinerPont(ctx) {
  var surv = pile.survol === 'tube-pont';
  ctx.save();
  ctx.translate(0, decalagePont());
  ctx.lineCap = 'butt';
  if (surv) {
    // Halo : le pont se lève ou se baisse d'un clic
    _cheminPont(ctx);
    ctx.strokeStyle = 'rgba(42,106,170,0.25)';
    ctx.lineWidth = P_PONT_W + 1.6;
    ctx.stroke();
  }
  _cheminPont(ctx);
  ctx.strokeStyle = surv ? '#2a6aaa' : '#6f7f8c';
  ctx.lineWidth = P_PONT_W;
  ctx.stroke();
  _cheminPont(ctx);
  ctx.strokeStyle = '#f3f0e4';
  ctx.lineWidth = P_PONT_W - 0.7;
  ctx.stroke();
  ctx.lineCap = 'round';
  // Bouchons de coton
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c8c0b4';
  ctx.lineWidth = 0.15;
  for (var i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.rect(P_PONT_X[i] - (P_PONT_W - 0.7) / 2, P_PONT_BAS - 2.2, P_PONT_W - 0.7, 2.4);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// Décalage vertical du pont (négatif : vers le haut), course adoucie
function decalagePont() {
  var u = pile.levee;
  return -P_PONT_LEVEE * u * u * (3 - 2 * u);
}

// Lève ou baisse le pont vers la position demandée (temps réel : marche
// aussi en pause). Renvoie true quand le pont retouche les solutions.
function majPontLevee(dtReel) {
  var cible = pile.pontBaisse ? 0 : 1;
  if (pile.levee === cible) return false;
  var pas = V_PONT * dtReel;
  pile.levee = cible > pile.levee ? Math.min(cible, pile.levee + pas) : Math.max(cible, pile.levee - pas);
  sim.needsRedraw = true;
  if (pile.levee === 0 && !pile.pont) { pile.pont = true; return true; }
  return false;
}

// ── Petits ions du montage (option migration) ─────────────────────────
// Contour foncé pour qu'ils se détachent de la solution et du pont ; signe
// blanc sur un ion foncé, foncé sur un ion clair
function _petitIon(ctx, x, y, rgb, signe, alpha, r) {
  if (alpha <= 0) return;
  r = r || 1.2;
  ctx.fillStyle = rgbCss(rgb, alpha);
  ctx.strokeStyle = 'rgba(30,40,55,' + (0.85 * alpha) + ')';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  var clair = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2] > 170;
  ctx.strokeStyle = clair ? 'rgba(30,40,55,' + alpha + ')' : 'rgba(255,255,255,' + alpha + ')';
  ctx.lineWidth = 0.3;
  var s = 0.5 * r;
  ctx.beginPath();
  ctx.moveTo(x - s, y); ctx.lineTo(x + s, y);
  if (signe > 0) { ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); }
  ctx.stroke();
}

function _dessinerIonsComps(ctx) {
  var R = recipients();
  for (var c = 0; c < R.length; c++) {
    var Z = _zoneIons(c), a = Z.a, b = Z.b;
    var liste = pile.particules.comps[c];
    for (var k = 0; k < liste.length; k++) {
      var p = liste[k];
      var alpha = Math.max(0, Math.min(1, Math.min(p.x - a, b - p.x) / 2.5));
      var dA = _decalageAgitation(p.ag, AGIT_IONS);
      _petitIon(ctx, p.x + dA.x, p.y + dA.y, p.rgb, p.signe, alpha);
    }
  }
}

function _dessinerIonsPont(ctx) {
  var L = _longueurPont(), liste = pile.particules.pont;
  for (var k = 0; k < liste.length; k++) {
    var q = liste[k];
    var P = _pointLigne(_CHEMIN_PONT, q.s);
    var alpha = Math.max(0, Math.min(1, Math.min(q.s, L - q.s) / 3));
    // Une seule file sur l'axe : K⁺ et NO₃⁻ se croisent en se superposant
    var dA = _decalageAgitation(q.ag, AGIT_IONS_PONT);
    _petitIon(ctx, P.x + dA.x, P.y + decalagePont() + dA.y, q.rgb, q.signe, alpha, 1.1);
  }
}

// ── Circuit extérieur ─────────────────────────────────────────────────
function _dessinerCircuit(ctx) {
  var comps = composantsCircuit();
  var xs = [lameX(0)];
  var i;
  for (i = 0; i < comps.length; i++) xs.push(comps[i].x0, comps[i].x1);
  xs.push(lameX(1));

  // Fils : des pinces au fil du haut, puis entre les composants
  ctx.strokeStyle = '#3a3f45';
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(lameX(0), P_LAME_TOP - 1.6);
  ctx.lineTo(lameX(0), P_FIL_Y);
  ctx.lineTo(xs[1], P_FIL_Y);
  for (i = 2; i < xs.length - 1; i += 2) {
    ctx.moveTo(xs[i], P_FIL_Y);
    ctx.lineTo(xs[i + 1], P_FIL_Y);
  }
  ctx.lineTo(lameX(1), P_LAME_TOP - 1.6);
  ctx.stroke();

  for (i = 0; i < comps.length; i++) {
    var c = comps[i];
    if (c.type === 'multimetre') _dessinerMultimetre(ctx, c);
    else if (c.type === 'interrupteur') _dessinerInterrupteur(ctx, c);
    else if (c.type === 'resistance') _dessinerResistance(ctx, c);
    else if (c.type === 'lampe') _dessinerLampe(ctx, c);
    else if (c.type === 'generateur') _dessinerGenerateur(ctx, c);
    else _dessinerFichesOuvertes(ctx, c);
  }
}

// Valeur affichée : virgule décimale et vrai signe moins
function formatNombre(x, dec) {
  var s = Math.abs(x).toFixed(dec).replace('.', I18n.virgule);
  return (x < 0 && parseFloat(Math.abs(x).toFixed(dec)) > 0 ? '−' : '') + s;
}

// Afficheur à cristaux liquides d'un appareil : texte réduit pour tenir
function _afficheur(ctx, x0, x1, y0, txt) {
  ctx.fillStyle = '#c9d8b6';
  ctx.fillRect(x0, y0, x1 - x0, 6.4);
  var taille = Math.min(3.6, (x1 - x0 - 1.2) / (txt.length * 0.56));
  ctx.fillStyle = '#1d2a1a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  texteEchelle(ctx, txt, (x0 + x1) / 2, y0 + 3.3, taille, '700', dispP.k);
}

// Multimètre : boîtier, afficheur, bornes COM (à gauche) et V ou A (à
// droite). Le voltmètre affiche V(droite) − V(gauche), l'ampèremètre
// l'intensité du courant qui entre par la borne A (signes conservés)
function _dessinerMultimetre(ctx, c) {
  var xm = (c.x0 + c.x1) / 2, w = c.x1 - c.x0;
  var y0 = P_FIL_Y - 11, h = 16;
  ctx.fillStyle = '#e0a526';
  ctx.strokeStyle = '#7a5a10';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(c.x0, y0, w, h, 1.6); else ctx.rect(c.x0, y0, w, h);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3d4550';
  ctx.fillRect(c.x0 + 1, y0 + 1, w - 2, h - 2);
  _afficheur(ctx, c.x0 + 1.8, c.x1 - 1.8, y0 + 2,
             c.mode === 'V' ? formatNombre(tensionVoltmetre(), 2) + ' V'
                            : formatNombre(pile.I * 1000, 1) + ' mA');
  // Bornes
  ctx.fillStyle = '#ffffff';
  texteEchelle(ctx, 'COM', c.x0 + 3.4, P_FIL_Y + 1.9, 1.6, '700', dispP.k);
  texteEchelle(ctx, c.mode === 'V' ? 'V' : 'A', c.x1 - 2.6, P_FIL_Y + 1.9, 1.8, '700', dispP.k);
  _borne(ctx, c.x0, P_FIL_Y, '#20242a');
  _borne(ctx, c.x1, P_FIL_Y, '#c0392b');
  // Nom de l'appareil au-dessus
  ctx.fillStyle = '#2c3e50';
  ctx.textBaseline = 'alphabetic';
  texteEchelle(ctx, c.mode === 'V' ? trad('Voltmètre') : trad('Ampèremètre'), xm, y0 - 1.1, 2.6, '600', dispP.k);
}

// Générateur de tension réglable : boîtier bleu-gris, afficheur de la
// tension réglée, bornes + (rouge) et − (noire) du côté choisi
function _dessinerGenerateur(ctx, c) {
  var xm = (c.x0 + c.x1) / 2, w = c.x1 - c.x0;
  var y0 = P_FIL_Y - 11, h = 16;
  ctx.fillStyle = '#4f6a86';
  ctx.strokeStyle = '#2c3e50';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(c.x0, y0, w, h, 1.2); else ctx.rect(c.x0, y0, w, h);
  ctx.fill(); ctx.stroke();
  _afficheur(ctx, c.x0 + 1.4, c.x1 - 1.4, y0 + 2, formatNombre(tensionGenerateur(), 2) + ' V');
  var plusDroite = pile.polarite > 0;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  texteEchelle(ctx, plusDroite ? '−' : '+', c.x0 + 2.8, P_FIL_Y + 1.6, 2.6, '700', dispP.k);
  texteEchelle(ctx, plusDroite ? '+' : '−', c.x1 - 2.8, P_FIL_Y + 1.6, 2.6, '700', dispP.k);
  _borne(ctx, c.x0, P_FIL_Y, plusDroite ? '#20242a' : '#c0392b');
  _borne(ctx, c.x1, P_FIL_Y, plusDroite ? '#c0392b' : '#20242a');
  ctx.fillStyle = '#2c3e50';
  ctx.textBaseline = 'alphabetic';
  texteEchelle(ctx, trad('Générateur'), xm, y0 - 1.1, 2.6, '600', dispP.k);
}

function _borne(ctx, x, y, couleur) {
  ctx.fillStyle = couleur;
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 0.15;
  ctx.beginPath();
  ctx.arc(x, y, 1.1, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
}

// Interrupteur : levier entre deux plots, levé quand il est ouvert
function _dessinerInterrupteur(ctx, c) {
  var surv = pile.survol === 'interrupteur';
  if (surv) {
    ctx.fillStyle = 'rgba(42,106,170,0.15)';
    ctx.beginPath();
    ctx.rect(c.x0 - 1.8, P_FIL_Y - 6, c.x1 - c.x0 + 3.6, 8.2);
    ctx.fill();
  }
  var ang = pile.interrupteur ? 0 : -0.6;
  var L = c.x1 - c.x0;
  ctx.strokeStyle = surv ? '#2a6aaa' : '#3a3f45';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(c.x0, P_FIL_Y);
  ctx.lineTo(c.x0 + L * Math.cos(ang), P_FIL_Y + L * Math.sin(ang));
  ctx.stroke();
  _plot(ctx, c.x0, P_FIL_Y);
  _plot(ctx, c.x1, P_FIL_Y);
  ctx.fillStyle = '#5a6a78';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  texteEchelle(ctx, 'K', (c.x0 + c.x1) / 2, P_FIL_Y + 5, 2.4, '700', dispP.k);
}

function _plot(ctx, x, y) {
  ctx.fillStyle = '#3a3f45';
  ctx.beginPath();
  ctx.arc(x, y, 0.75, 0, Math.PI * 2);
  ctx.fill();
}

function _dessinerResistance(ctx, c) {
  ctx.fillStyle = '#f2ead8';
  ctx.strokeStyle = '#3a3f45';
  ctx.lineWidth = 0.4;
  ctx.beginPath();
  ctx.rect(c.x0, P_FIL_Y - 1.7, c.x1 - c.x0, 3.4);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2c3e50';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  texteEchelle(ctx, 'R = ' + RESISTANCES[pile.iR] + ' Ω', (c.x0 + c.x1) / 2, P_FIL_Y + 5.4, 2.6, '600', dispP.k);
}

// Lampe : ampoule sur son culot ; elle brille selon la puissance reçue
function _dessinerLampe(ctx, c) {
  var xm = (c.x0 + c.x1) / 2, yb = P_FIL_Y - 5.2, rb = 3.3;
  var P = pile.I * pile.I * R_LAMPE;
  var eclat = Math.min(1, Math.sqrt(P / P_NOMINALE));
  if (eclat > 0.02) {
    var g = ctx.createRadialGradient(xm, yb, 0, xm, yb, rb * 3.2);
    g.addColorStop(0, 'rgba(255,230,120,' + 0.85 * eclat + ')');
    g.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(xm, yb, rb * 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ampoule
  ctx.fillStyle = eclat > 0.02 ? rgbCss(melange([236, 240, 244], [255, 236, 150], eclat)) : 'rgba(236,240,244,0.9)';
  ctx.strokeStyle = '#6f7f8c';
  ctx.lineWidth = 0.3;
  ctx.beginPath();
  ctx.arc(xm, yb, rb, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  // Filament
  ctx.strokeStyle = eclat > 0.02 ? rgbCss(melange([90, 90, 90], [255, 150, 30], eclat)) : '#5a5a5a';
  ctx.lineWidth = 0.25;
  ctx.beginPath();
  ctx.moveTo(xm - 1.2, yb + 2.6); ctx.lineTo(xm - 1.2, yb);
  ctx.lineTo(xm - 0.6, yb - 0.7); ctx.lineTo(xm, yb); ctx.lineTo(xm + 0.6, yb - 0.7);
  ctx.lineTo(xm + 1.2, yb); ctx.lineTo(xm + 1.2, yb + 2.6);
  ctx.stroke();
  // Culot, posé sur le fil
  ctx.fillStyle = '#9aa2aa';
  ctx.strokeStyle = '#4a525c';
  ctx.beginPath();
  ctx.rect(xm - 2, yb + 2.4, 4, P_FIL_Y + 1 - (yb + 2.4));
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#3a3f45';
  ctx.lineWidth = 0.55;
  ctx.beginPath();
  ctx.moveTo(c.x0, P_FIL_Y); ctx.lineTo(xm - 2, P_FIL_Y);
  ctx.moveTo(xm + 2, P_FIL_Y); ctx.lineTo(c.x1, P_FIL_Y);
  ctx.stroke();
  ctx.fillStyle = '#2c3e50';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  texteEchelle(ctx, trad('Lampe'), xm, P_FIL_Y + 5.4, 2.6, '600', dispP.k);
}

// Rien entre les électrodes : deux fiches qui ne se touchent pas
function _dessinerFichesOuvertes(ctx, c) {
  ctx.fillStyle = '#20242a';
  ctx.fillRect(c.x0 - 0.4, P_FIL_Y - 0.9, 2.2, 1.8);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(c.x1 - 1.8, P_FIL_Y - 0.9, 2.2, 1.8);
  ctx.strokeStyle = '#8a929c';
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(c.x0 + 1.8, P_FIL_Y); ctx.lineTo(c.x0 + 3.2, P_FIL_Y);
  ctx.moveTo(c.x1 - 1.8, P_FIL_Y); ctx.lineTo(c.x1 - 3.2, P_FIL_Y);
  ctx.stroke();
  ctx.fillStyle = '#7a8a96';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  texteEchelle(ctx, trad('Circuit ouvert'), (c.x0 + c.x1) / 2, P_FIL_Y - 2.4, 2.4, '600', dispP.k);
}

// ── Sens du courant et électrons dans les fils ────────────────────────
function _dessinerCourant(ctx) {
  var comps = composantsCircuit(), chemin = _cheminFil(), L = _longueurLigne(chemin);
  // Électrons, sauf dans les appareils et entre les fiches ouvertes
  var s0 = ((pile.phaseE % ECART_ELECTRONS) + ECART_ELECTRONS) % ECART_ELECTRONS;
  for (var s = s0; s < L; s += ECART_ELECTRONS) {
    var P = _pointLigne(chemin, s);
    var cache = false;
    if (Math.abs(P.y - P_FIL_Y) < 0.01) {
      for (var i = 0; i < comps.length; i++) {
        if (comps[i].type !== 'interrupteur' && P.x > comps[i].x0 - 1.2 && P.x < comps[i].x1 + 1.2) cache = true;
      }
    }
    if (cache) continue;
    ctx.fillStyle = '#2a6aaa';
    ctx.beginPath();
    ctx.arc(P.x, P.y, 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 0.18;
    ctx.beginPath();
    ctx.moveTo(P.x - 0.38, P.y); ctx.lineTo(P.x + 0.38, P.y);
    ctx.stroke();
  }
  // Flèches du sens conventionnel dans le circuit extérieur : de la
  // cathode vers l'anode en passant par les fils (descend vers la lame de
  // gauche si I > 0)
  if (pile.I === 0) return;
  var bas = pile.I > 0;
  _flecheCourant(ctx, lameX(0) - 2.2, 30, bas ? 1 : -1);
  _flecheCourant(ctx, lameX(1) + 2.2, 30, bas ? -1 : 1);
}

// Flèche verticale rouge (sens : +1 vers le bas), marquée I
function _flecheCourant(ctx, x, y, sens) {
  ctx.fillStyle = '#cc2200';
  ctx.beginPath();
  ctx.moveTo(x, y + 1.8 * sens);
  ctx.lineTo(x - 1.3, y - 0.8 * sens);
  ctx.lineTo(x + 1.3, y - 0.8 * sens);
  ctx.closePath();
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  texteEchelle(ctx, 'I', x + (x < P_SCENE_W / 2 ? -2.2 : 2.2), y + 0.3, 2.8, '700', dispP.k);
}

// ── Étiquettes ────────────────────────────────────────────────────────
// Nom d'une électrode : lame de métal, ou électrode de graphite / platine
function nomElectrode(i) {
  var M = METAUX[pile.lames[i].sym];
  if (enPlomb()) return trad('Plaque {de}', { de: M.de });
  return M.inerte ? trad('Électrode {de}', { de: M.de }) : trad('Lame {de}', { de: M.de });
}

// Volume de gaz (mL, puis L), virgule décimale
function formatVolume(mL) {
  if (mL >= 1000) return formatNombre(mL / 1000, 2) + ' L';
  return formatNombre(mL, mL >= 10 ? 0 : 1) + ' mL';
}

// Gaz dégagés ou consommés à une électrode depuis la RAZ
// (accumulateur : d'abord la part de sulfate de plomb sur la plaque)
function texteGaz(i) {
  var G = pile.gaz[i], morceaux = [], P = pile.lames[i].plomb;
  if (P) morceaux.push('PbSO₄ : ' + Math.round(100 * P.s / (P.n + P.s)) + ' %');
  for (var g in G) {
    var mL = G[g] * V_MOLAIRE * 1000;
    if (Math.abs(mL) < 0.05) continue;
    morceaux.push((mL > 0 ? trad('{gaz} dégagé :', { gaz: ESPECES[g].txt }) : trad('{gaz} consommé :', { gaz: ESPECES[g].txt })) + ' ' + formatVolume(Math.abs(mL)));
  }
  return morceaux.join(' · ');
}

// Texte à taille réduite si besoin pour tenir dans une largeur (unités de scène)
function _texteBorne(ctx, txt, x, y, taille, poids, largeur) {
  texteEchelle(ctx, txt, x, y, Math.min(taille, largeur / (txt.length * 0.53)), poids, dispP.k);
}

function _dessinerEtiquettesP(ctx) {
  var i, R = recipients();
  var w = enPac() ? P_PAC.ep : P_LAME_W;
  ctx.textBaseline = 'alphabetic';
  for (i = 0; i < 2; i++) {
    var gauche = i === 0;
    var xl = gauche ? lameX(0) - w / 2 - 1.6 : lameX(1) + w / 2 + 1.6;
    var larg = gauche ? xl - 0.5 : P_SCENE_W - 0.5 - xl;
    var y = 50.5;
    ctx.textAlign = gauche ? 'right' : 'left';
    ctx.fillStyle = '#2c3e50';
    _texteBorne(ctx, nomElectrode(i), xl, y, 2.9, '600', larg);

    if (pile.showPoles) {
      var pole = poleElectrode(i), role = roleElectrode(i);
      if (pole || role) {
        var txt = (pole ? trad('Pôle {signe}', { signe: pole }) : '') + (pole && role ? ' · ' : '') + role;
        ctx.fillStyle = pole === '+' ? 'rgba(210,100,20,1)' : pole === '−' ? 'rgba(40,80,180,1)' : '#5a6a78';
        y += 3.7;
        _texteBorne(ctx, txt, xl, y, 2.9, '700', larg);
      }
    }
    var tg = texteGaz(i);
    if (tg) {
      ctx.fillStyle = '#5a6a78';
      _texteBorne(ctx, tg, xl, y + 3.5, 2.5, '600', larg);
    }
  }

  // Solutions : nom et concentrations actuelles (pH si l'eau intervient),
  // sous chaque récipient
  ctx.textAlign = 'center';
  for (var c = 0; c < R.length; c++) {
    var C = pile.comp[c], xm = (R[c].L + R[c].R) / 2;
    var nom = enPac() ? trad('Électrolyte acide (membrane échangeuse de protons)') : _majusculeP(C.nom);
    var morceaux = [];
    for (var sym in C.n) {
      var conc = concentrationC(c, sym);
      if (sym === C.sym0 || conc >= 5e-4) {
        morceaux.push('[' + ionTexte(sym) + '] = ' + formatConcentration(conc) + ' mol/L');
      }
    }
    // Espèces dissoutes des couples en solution : celles de départ, et
    // celles qui se sont formées
    var sp0 = SOLUTIONS[C.sol].sp || {};
    for (var e in C.sp) {
      var ce = concEspece(c, e);
      if (sp0[e] || ce >= 5e-4) morceaux.push('[' + ESPECES[e].txt + '] = ' + formatConcentration(ce) + ' mol/L');
    }
    if (SOLUTIONS[C.sol].chlorure) morceaux.push('[Cl⁻] = ' + formatConcentration(concCl(c)) + ' mol/L');
    if (enPac()) morceaux.push(trad('Alimentée en continu en dihydrogène et en dioxygène'));
    else if (enPlomb()) {
      morceaux.push('c = ' + formatConcentration(concSO4(c)) + ' mol/L');
      morceaux.push(trad('État de charge : {n} %', { n: Math.round(100 * etatCharge()) }));
    }
    else if (!C.sym0 || Math.abs(C.h) > 1e-6) morceaux.push('pH = ' + formatNombre(pH(c), 1));
    _dessinerLegendeSolution(ctx, nom, morceaux, xm, deuxBechers() ? P_LEG_LARG_DEUX : P_LEG_LARG_UN);
  }

  if (deuxBechers()) {
    ctx.fillStyle = pile.pont ? '#2c3e50' : '#9aa6b0';
    texteEchelle(ctx, pile.pontBaisse ? trad('Pont salin (K⁺ + NO₃⁻)') : trad('Pont salin sorti des solutions'),
                 (P_PONT_X[0] + P_PONT_X[1]) / 2, P_PONT_Y - 3.4 + decalagePont(), 2.6, '600', dispP.k);
  }
}

// ── Légende d'une solution, sous son récipient ────────────────────────
// Lisible au tableau (choix de l'utilisateur) : au lieu de réduire la
// police pour tout faire tenir sur une ligne, le nom est coupé entre ses
// mots et les concentrations (et le pH) passent à la ligne, à taille
// fixe ; la police ne diminue que si les lignes débordent du bas de la
// scène (bande de P_TABLE_Y à P_SCENE_H).
var P_LEG_LARG_DEUX = 60;     // largeur d'une légende, deux béchers (elles ne se touchent pas)
var P_LEG_LARG_UN = 110;      // cuve unique
var P_LEG_NOM = 2.9, P_LEG_CONC = 2.6;     // tailles des polices
var P_LEG_INTERL = 1.15;      // interligne, en multiple de la taille

// Lignes formées de morceaux (séparés par sep) qui tiennent dans la
// largeur à la taille donnée ; un morceau trop long reste seul sur sa ligne
function _couperLignes(morceaux, sep, taille, largeur) {
  var lignes = [], cour = '', max = largeur / (0.53 * taille);
  for (var i = 0; i < morceaux.length; i++) {
    var essai = cour ? cour + sep + morceaux[i] : morceaux[i];
    if (cour && essai.length > max) { lignes.push(cour); cour = morceaux[i]; }
    else cour = essai;
  }
  if (cour) lignes.push(cour);
  return lignes;
}

function _dessinerLegendeSolution(ctx, nom, morceaux, xm, largeur) {
  var k = 1, lN, lC, h;
  // Réduction progressive seulement si la bande du bas ne suffit pas
  for (var essai = 0; essai < 8; essai++) {
    lN = _couperLignes(nom.split(' '), ' ', P_LEG_NOM * k, largeur);
    lC = _couperLignes(morceaux, '    ', P_LEG_CONC * k, largeur);
    h = (lN.length * P_LEG_NOM + lC.length * P_LEG_CONC) * P_LEG_INTERL * k + 0.6;
    if (P_TABLE_Y + 2.6 + h <= P_SCENE_H - 0.6) break;
    k *= 0.92;
  }
  var y = P_TABLE_Y + 2.6, i;
  ctx.fillStyle = '#2c3e50';
  for (i = 0; i < lN.length; i++) {
    y += P_LEG_NOM * P_LEG_INTERL * k;
    _texteBorne(ctx, lN[i], xm, y, P_LEG_NOM * k, '600', largeur);
  }
  y += 0.6;
  ctx.fillStyle = '#5a6a78';
  for (i = 0; i < lC.length; i++) {
    y += P_LEG_CONC * P_LEG_INTERL * k;
    _texteBorne(ctx, lC[i], xm, y, P_LEG_CONC * k, '400', largeur);
  }
}

function _majusculeP(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// Concentration : trois chiffres significatifs, virgule décimale
function formatConcentration(c) {
  if (c >= 0.995) return c.toFixed(2).replace('.', I18n.virgule);
  if (c >= 0.0995) return c.toFixed(3).replace('.', I18n.virgule);
  return c.toFixed(4).replace('.', I18n.virgule);
}

// ── Zones de la loupe : cercles cliquables ────────────────────────────
function _dessinerZones(ctx) {
  var Z = zonesLoupe();
  for (var nom in Z) {
    if (nom === pile.zone) continue;          // la zone active est dessinée avec la loupe
    if (!zoneDisponible(nom)) continue;
    var z = Z[nom], surv = pile.survol === nom;
    ctx.fillStyle = surv ? 'rgba(42,106,170,0.18)' : 'rgba(253,248,240,0.25)';
    ctx.strokeStyle = surv ? '#2a6aaa' : 'rgba(42,106,170,0.6)';
    ctx.lineWidth = surv ? 0.35 : 0.25;
    ctx.setLineDash(surv ? [] : [0.7, 0.5]);
    ctx.beginPath();
    ctx.arc(z.x, z.y, R_ZONE, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);
    // Petite loupe dessinée au centre
    ctx.lineWidth = 0.22;
    ctx.beginPath();
    ctx.arc(z.x - 0.25, z.y - 0.25, 0.75, 0, Math.PI * 2);
    ctx.moveTo(z.x + 0.3, z.y + 0.3); ctx.lineTo(z.x + 1, z.y + 1);
    ctx.stroke();
  }
}

// ══════════════════════════════════════════════════════════════════════
//  Souris : choix de la zone de la loupe, interrupteur, pont salin
// ══════════════════════════════════════════════════════════════════════

// Le point (unités de scène) est-il sur le tube du pont, levé ou non ?
function _surTubePont(p) {
  var dy = decalagePont(), pts = _CHEMIN_PONT;
  for (var i = 1; i < pts.length; i++) {
    var ax = pts[i - 1][0], ay = pts[i - 1][1] + dy, bx = pts[i][0], by = pts[i][1] + dy;
    var vx = bx - ax, vy = by - ay;
    var t = Math.max(0, Math.min(1, ((p.x - ax) * vx + (p.y - ay) * vy) / (vx * vx + vy * vy)));
    if (Math.hypot(p.x - ax - t * vx, p.y - ay - t * vy) < P_PONT_W / 2 + 0.8) return true;
  }
  return false;
}

// Élément sous le point (px CSS) : nom de zone, 'interrupteur', 'tube-pont' ou null
function _cibleSous(px, py) {
  var p = pxVersPile(px, py);
  var Z = zonesLoupe();
  for (var nom in Z) {
    if (!zoneDisponible(nom)) continue;
    if (Math.hypot(p.x - Z[nom].x, p.y - Z[nom].y) < R_ZONE + 1) return nom;
  }
  var comps = composantsCircuit();
  for (var i = 0; i < comps.length; i++) {
    var c = comps[i];
    if (c.type === 'interrupteur' && p.x > c.x0 - 2 && p.x < c.x1 + 2 &&
        p.y > P_FIL_Y - 7 && p.y < P_FIL_Y + 3) return 'interrupteur';
  }
  if (deuxBechers() && _surTubePont(p)) return 'tube-pont';
  return null;
}

// Renvoie true si le clic a servi
function pilePointerDown(px, py) {
  var cible = _cibleSous(px, py);
  if (!cible) return false;
  if (cible === 'interrupteur') toggleInterrupteur();
  else if (cible === 'tube-pont') togglePont();
  else setZonePile(cible);
  return true;
}

// Renvoie true si le pointeur est sur un élément cliquable
function pilePointerMove(px, py) {
  var cible = _cibleSous(px, py);
  if (cible !== pile.survol) {
    pile.survol = cible;
    sim.needsRedraw = true;
  }
  return cible !== null;
}

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  prereglages.js — Circuits prédéfinis (PLAN §5.4)
//
//  Chaque préréglage est une SIGNATURE, au même format que les circuits
//  sauvegardés par l'élève : l'import est ainsi testé en permanence.
//  Grille : x vers la droite, y vers le bas. Dipôles sur 2 pas.
//  Rappels : générateur et pile, b = borne + ; diode et DEL, a = anode ;
//  ampèremètre et voltmètre, a = borne A ou V, b = COM.
// ═══════════════════════════════════════════════════════════════════════

const PREREGLAGES = {

  'vide': {
    titre: 'Circuit vide',
    signature: `CIRCUIT v1`
  },

  'lampe-interrupteur': {
    titre: 'Lampe et interrupteur',
    signature: `CIRCUIT v1
G      0,4 0,2  6V
W      0,2 0,0
K      0,0 2,0  ouvert
W      2,0 4,0
LAMPE  4,0 4,2  6V 0,1A
W      4,2 4,4
W      4,4 0,4`
  },

  'lampes-serie': {
    titre: 'Deux lampes en série',
    signature: `CIRCUIT v1
G      0,4 0,2  6V
W      0,2 0,0
LAMPE  0,0 2,0  6V 0,1A
W      2,0 4,0
LAMPE  4,0 6,0  6V 0,1A
W      6,0 6,4
W      6,4 0,4`
  },

  'lampes-derivation': {
    titre: 'Deux lampes en dérivation',
    signature: `CIRCUIT v1
G      0,4 0,2  6V
W      0,2 0,0
W      0,0 4,0
LAMPE  2,0 2,2  6V 0,1A
W      2,2 2,4
LAMPE  4,0 4,2  6V 0,1A
W      4,2 4,4
W      4,4 0,4`
  },

  'lampe-court-circuit': {
    titre: 'Lampe court-circuitée (fermer K)',
    signature: `CIRCUIT v1
# Fermer K court-circuite L2 : elle s'éteint, L1 brille davantage.
G      0,4 0,2  6V
W      0,2 0,0
LAMPE  0,0 2,0  6V 0,1A
W      2,0 4,0
LAMPE  4,0 6,0  6V 0,1A
W      6,0 6,4
W      6,4 0,4
W      4,0 4,2
K      4,2 6,2  ouvert`
  },

  'fusible-court-circuit': {
    titre: 'Fusible et court-circuit (fermer K)',
    signature: `CIRCUIT v1
# Fermer K court-circuite la lampe : l'intensité devient très forte et le
# fusible fond, ce qui ouvre le circuit. Le remplacer dans sa bulle.
G        0,4 0,2  6V
W        0,2 0,0
FUSIBLE  0,0 2,0  0,5A
W        2,0 4,0
LAMPE    4,0 4,2  6V 0,1A
W        4,2 4,4
W        4,4 0,4
W        4,0 6,0
K        6,0 6,2  ouvert
W        6,2 6,4
W        6,4 4,4`
  },

  'moteur': {
    titre: 'Moteur et ampèremètre (bloquer le moteur)',
    signature: `CIRCUIT v1
# Fermer K : l'intensité est forte au démarrage, puis diminue quand le
# moteur prend de la vitesse. Bloquer le moteur (dans sa bulle) : elle
# augmente. Inverser le moteur : il tourne dans l'autre sens.
G        0,4 0,2  6V
W        0,2 0,0
K        0,0 2,0  ouvert
A        2,0 4,0
MOTEUR   4,0 4,2  6V 0,2A
W        4,2 4,4
W        4,4 0,4`
  },

  'mesure-intensite': {
    titre: 'Mesure d\'intensités (dérivation)',
    signature: `CIRCUIT v1
G      0,6 0,4  6V
W      0,4 0,2
A      0,2 0,0
W      0,0 6,0
LAMPE  2,0 2,2  6V 0,1A
A      2,2 2,4
W      2,4 2,6
LAMPE  6,0 6,2  6V 0,3A
A      6,2 6,4
W      6,4 6,6
W      6,6 0,6`
  },

  'intensite-serie': {
    titre: 'Mesure d\'intensités (série)',
    signature: `CIRCUIT v1
G      0,6 0,4  6V
W      0,4 0,2
A      0,2 0,0
W      0,0 2,0
LAMPE  2,0 4,0  6V 0,1A
A      4,0 6,0
W      6,0 8,0
LAMPE  8,0 8,2  6V 0,3A
W      8,2 8,4
A      8,4 8,6
W      8,6 0,6`
  },

  'tensions-derivation': {
    titre: 'Mesure de tensions (dérivation)',
    signature: `CIRCUIT v1
G      0,4 0,2  6V
W      0,2 0,0
W      0,0 8,0
LAMPE  2,0 2,2  6V 0,1A
W      2,2 2,4
V      4,0 4,2
W      2,2 4,2
LAMPE  6,0 6,2  6V 0,3A
W      6,2 6,4
V      8,0 8,2
W      6,2 8,2
W      6,4 0,4`
  },

  'loi-ohm': {
    titre: 'Résistance, ampèremètre et voltmètre (loi d\'Ohm)',
    signature: `CIRCUIT v1
G      0,4 0,2  6V
W      0,2 0,0
A      0,0 2,0
W      2,0 6,0
R      4,0 4,2  100
W      4,2 4,4
W      4,4 0,4
V      6,0 6,2
W      4,2 6,2`
  },

  'mesure-tension': {
    titre: 'Mesure de tensions (série)',
    signature: `CIRCUIT v1
G      0,6 0,4  6V
W      0,4 0,2
LAMPE  0,2 2,2  6V 0,1A
W      2,2 4,2
LAMPE  4,2 6,2  6V 0,3A
W      6,2 6,6
W      6,6 0,6
W      0,2 0,0
V      0,0 2,0
W      2,0 2,2
W      4,2 4,0
V      4,0 6,0
W      6,0 6,2
POINT  A 0,2
POINT  B 2,2
POINT  C 6,2`
  },

  'del-protection': {
    titre: 'DEL et sa résistance de protection',
    signature: `CIRCUIT v1
G      0,4 0,2  6V
W      0,2 0,0
R      0,0 2,0  220
W      2,0 4,0
DEL    4,0 4,2  rouge
W      4,2 4,4
W      4,4 0,4`
  },

  'del-sans-resistance': {
    titre: 'DEL sans résistance de protection',
    signature: `CIRCUIT v1
G      0,4 0,2  6V
W      0,2 0,0
K      0,0 2,0  ouvert
W      2,0 4,0
DEL    4,0 4,2  rouge
W      4,2 4,4
W      4,4 0,4`
  },

  'diode-deux-sens': {
    titre: 'Diode dans les deux sens',
    signature: `CIRCUIT v1
G      0,6 0,4  6V
W      0,4 0,0
W      0,0 6,0
D      2,0 2,2
LAMPE  2,2 2,4  6V 0,1A
W      2,4 2,6
D      6,2 6,0
LAMPE  6,2 6,4  6V 0,1A
W      6,4 6,6
W      6,6 0,6`
  },

  'condensateur-lampe': {
    titre: 'Charge d\'un condensateur à travers une lampe',
    signature: `CIRCUIT v1
# Fermer K : la lampe s'allume puis s'éteint peu à peu (τ ≈ 2,8 s).
G      0,4 0,2  6V
W      0,2 0,0
K      0,0 2,0  ouvert
LAMPE  2,0 4,0  6V 0,1A
W      4,0 6,0
C      6,0 6,2  47m
W      6,2 6,4
W      6,4 0,4
W      6,0 8,0
V      8,0 8,2
W      8,2 6,2`
  },

  'charge-decharge': {
    titre: 'Charge puis décharge dans une lampe (inverseur)',
    signature: `CIRCUIT v1
# Position 1 : le générateur charge C à travers R1 (τ ≈ 4,7 s).
# Position 2 : C se décharge dans la lampe (τ ≈ 2,8 s).
G      0,4 0,2  6V
W      0,2 0,0
R      0,0 2,0  100
W      2,0 3,0
K      4,0 3,0 5,0  1
W      4,0 4,2
C      4,2 4,4  47m
W      0,4 8,4
W      5,0 6,0
LAMPE  6,0 8,0  6V 0,1A
W      8,0 8,4`
  }
};

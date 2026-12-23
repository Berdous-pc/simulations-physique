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
    titre: trad('Circuit vide'),
    signature: `CIRCUIT v1`
  },

  'lampe-interrupteur': {
    titre: trad('Lampe et interrupteur'),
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
    titre: trad('Deux lampes en série'),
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
    titre: trad('Deux lampes en dérivation'),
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
    titre: trad('Lampe court-circuitée (fermer K)'),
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
    titre: trad('Fusible et court-circuit (fermer K)'),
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
    titre: trad('Moteur et ampèremètre (bloquer le moteur)'),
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
    titre: trad('Mesure d\'intensités (dérivation)'),
    signature: `CIRCUIT v1
G      1,0 3,0  6V
A      3,0 5,0
W      6,3 6,5
LAMPE  3,3 1,3  6V 0,1A
A      5,3 3,3
W      1,3 0,3
LAMPE  3,5 1,5  6V 0,3A
A      5,5 3,5
W      0,5 0,3
W      0,2 0,0
W      0,0 1,0
W      6,0 5,0
K      6,0 6,2  ouvert
W      5,3 6,3
W      0,5 1,5
W      5,5 6,5
W      6,2 6,3
W      0,2 0,3`
  },

  'intensite-serie': {
    titre: trad('Mesure d\'intensités (série)'),
    signature: `CIRCUIT v1
G      1,0 3,0  6V
A      3,0 5,0
LAMPE  3,4 5,4  6V 0,1A
A      3,4 1,4
LAMPE  0,4 0,2  6V 0,3A
A      0,2 0,0
W      5,0 6,0
W      6,0 6,1
K      6,1 6,3  ouvert
W      6,3 6,4
W      6,4 5,4
W      1,0 0,0
W      1,4 0,4`
  },

  'tensions-derivation': {
    titre: trad('Mesure de tensions (dérivation)'),
    signature: `CIRCUIT v1
G      1,0 3,0  6V
W      3,0 4,0
W      4,2 4,4
W      4,4 4,5
LAMPE  3,2 1,2  6V 0,1A
W      1,2 0,2
V      3,3 1,3
LAMPE  3,5 1,5  6V 0,3A
V      3,6 1,6
W      0,5 0,2
W      0,2 0,0
W      3,2 4,2
W      1,5 0,5
W      3,5 4,5
W      0,0 1,0
K      4,0 4,2  ouvert
W      1,3 1,2
W      3,3 3,2
W      1,6 1,5
W      3,6 3,5
POINT  A 4,0
POINT  B 4,2
POINT  C 4,5
POINT  D 0,5
POINT  E 0,2
POINT  F 0,0`
  },

  'loi-ohm': {
    titre: trad('Résistance, ampèremètre et voltmètre (loi d\'Ohm)'),
    signature: `CIRCUIT v1
G      2,0 4,0  6V
W      5,0 6,0
W      6,2 6,3
R      3,3 1,3  100
W      1,0 2,0
K      6,0 6,2  ouvert
A      6,3 4,3
W      0,3 0,0
W      0,0 1,0
W      0,3 1,3
V      3,4 1,4
W      1,4 1,3
W      3,3 4,3
W      3,4 3,3
W      4,0 5,0`
  },

  'mesure-tension': {
    titre: trad('Mesure de tensions (série)'),
    signature: `CIRCUIT v1
G      4,0 6,0  6V
LAMPE  6,4 4,4  6V 0,1A
LAMPE  2,3 2,1  6V 0,3A
V      6,6 4,6
V      0,3 0,1
W      6,0 7,0
K      8,1 8,3  ouvert
W      7,0 8,0
W      4,0 2,0
W      4,4 2,4
W      2,0 2,1
W      8,3 8,4
W      2,3 2,4
W      8,0 8,1
W      0,1 2,1
W      0,3 2,3
W      4,4 4,6
W      6,4 6,6
W      6,4 8,4
POINT  A 8,0
POINT  B 8,4
POINT  C 2,4
POINT  D 2,0`
  },

  'del-protection': {
    titre: trad('DEL et sa résistance de protection'),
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
    titre: trad('DEL sans résistance de protection'),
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
    titre: trad('Diode dans les deux sens'),
    signature: `CIRCUIT v1
G      2,0 4,0  6V
W      4,0 6,0
W      6,2 6,3
W      6,3 6,5
D      5,3 3,3
LAMPE  3,3 1,3  6V 0,1A
W      1,3 0,3
D      3,5 5,5
LAMPE  3,5 1,5  6V 0,1A
W      0,5 0,3
W      0,3 0,2
W      0,2 0,0
W      0,0 2,0
K      6,0 6,2  ouvert
W      1,5 0,5
W      6,5 5,5
W      5,3 6,3`
  },

  'condensateur-lampe': {
    titre: trad('Charge d\'un condensateur à travers une lampe'),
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
    titre: trad('Charge puis décharge dans une lampe (inverseur)'),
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

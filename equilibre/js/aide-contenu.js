'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion affiche deux simulations, applique ses réglages et laisse
//    l'animation à l'arrêt.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
//
//  Choix des valeurs (essais sur la vraie simulation) : l'évolution utile
//  tient en 10 à 20 s à vitesse ×1, et les quantités finales théoriques sont
//  bien séparées sur le graphe. Pas plus de 160 molécules par récipient : à
//  deux simulations, l'écran devient vite trop chargé, même si une réaction
//  plus peuplée fluctuerait moins (choix de l'auteur). Des probabilités plus
//  faibles étirent l'évolution, mais Qr moyenné (10 s au moins, cf. sim.js)
//  garde alors plus longtemps la trace du départ : les notions qui affichent
//  la frise ont donc des probabilités assez élevées.
// ═══════════════════════════════════════════════════════════════════════

// Affiche deux simulations et applique r, à t = 0 et à l'arrêt.
// r.vue : 'graphe' | 'frise' ; r.sims : pour chaque simulation,
// n = quantités initiales [A, B, C, D], p = probabilités [A+B, C+D] en %
function reglerAide(r) {
  document.getElementById('sl-speed').value = 2;
  onSliderSpeed(2);                      // ×1,00
  sims.forEach(function (s, k) {
    var n = r.sims[k].n, p = r.sims[k].p;
    s.N0_A = n[0]; s.N0_B = n[1]; s.N0_C = n[2]; s.N0_D = n[3];
    s.probAB = p[0]; s.probCD = p[1];
    s.showTheoretical = false;
    s.showQrInstant = true;
    s.chartHover = null;
    ['A', 'B', 'C', 'D'].forEach(function (e) { s.chartVisible[e] = true; });
    buildChartLegend(s);
    setView(s.index, r.vue);
  });
  setSimCount(2);
  resetSim();                            // recale aussi les commandes
  drawAllCharts();
}

const NOTIONS_AIDE = [
  {
    id: 'transformation-totale', idEn: 'complete-reaction', titre: 'Transformation totale et transformation non totale',
    niveaux: ['terminale'],
    motsCles: 'transformation totale non totale limitee avancement final maximal taux reactif limitant etat final',
    resume: 'Deux simulations partent des mêmes quantités de réactifs. Seule la probabilité de la réaction inverse change.',
    parametres: ['Probabilité A + B et probabilité C + D'],
    reglages: [
      'Deux simulations avec 60 molécules A et 100 molécules B, sans C ni D',
      'Simulation 1 : probabilité C + D nulle',
      'Simulation 2 : probabilités égales dans les deux sens',
      'Graphes des quantités affichés',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,   // bouton Lancer visible
    // finales : 0/40/60/60 et 23/63/37/37
    illustrer() {
      reglerAide({ vue: 'graphe', sims: [
        { n: [60, 100, 0, 0], p: [50, 0] },
        { n: [60, 100, 0, 0], p: [50, 50] }
      ] });
    }
  },
  {
    id: 'equilibre-dynamique', idEn: 'dynamic-equilibrium', titre: 'Équilibre dynamique et quotient de réaction',
    niveaux: ['terminale'],
    motsCles: 'equilibre dynamique quotient de reaction Qr constante d\'equilibre K chocs efficaces vitesses opposees',
    resume: 'Deux simulations partent des mêmes quantités, avec deux constantes d\'équilibre différentes. La frise suit le quotient de réaction.',
    parametres: ['Probabilité A + B et probabilité C + D', 'Quantités initiales'],
    reglages: [
      'Deux simulations avec 75 molécules A et 75 molécules B, sans C ni D',
      'Simulation 1 : K = 4',
      'Simulation 2 : K = 0,25',
      'Frises du quotient de réaction affichées, graphes accessibles par l\'onglet Graphe',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres', 'Quantités'], panneauEnHaut: true,
    // finales : 25/25/50/50 et 50/50/25/25
    illustrer() {
      reglerAide({ vue: 'frise', sims: [
        { n: [75, 75, 0, 0], p: [80, 20] },
        { n: [75, 75, 0, 0], p: [20, 80] }
      ] });
    }
  },
  {
    id: 'critere-evolution', idEn: 'reaction-direction', titre: 'Critère d\'évolution spontanée',
    niveaux: ['terminale'],
    motsCles: 'critere sens evolution spontanee quotient de reaction Qr initial K direct inverse composition initiale',
    resume: 'Deux simulations de même constante d\'équilibre partent de part et d\'autre de K.',
    parametres: ['Quantités initiales', 'Probabilité A + B et probabilité C + D'],
    reglages: [
      'Deux simulations avec K = 1',
      'Simulation 1 : surtout des molécules A et B au départ',
      'Simulation 2 : surtout des molécules C et D au départ',
      'Frises du quotient de réaction affichées, graphes accessibles par l\'onglet Graphe',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,   // bouton Lancer visible
    // Qr initial : 0,0625 et 16, symétriques sur la frise ; finales : 37,5 partout
    illustrer() {
      reglerAide({ vue: 'frise', sims: [
        { n: [60, 60, 15, 15], p: [40, 40] },
        { n: [15, 15, 60, 60], p: [40, 40] }
      ] });
    }
  },
  {
    id: 'rendement-exces-reactif', idEn: 'yield-excess-reactant', titre: 'Rendement et excès d\'un réactif',
    niveaux: ['terminale'],
    motsCles: 'rendement synthese exces reactif optimisation deplacement equilibre produit',
    resume: 'Deux simulations partent de la même quantité de A. La quantité de B change de l\'une à l\'autre.',
    parametres: ['Molécules B initiales'],
    reglages: [
      'Deux simulations avec K = 1 et 40 molécules A, sans C ni D',
      'Simulation 1 : 40 molécules B',
      'Simulation 2 : 120 molécules B',
      'Graphes des quantités affichés, à la même échelle',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres', 'Quantités'], panneauEnHaut: true,
    // finales : 20/20/20/20 et 10/90/30/30
    illustrer() {
      reglerAide({ vue: 'graphe', sims: [
        { n: [40, 40, 0, 0], p: [20, 20] },
        { n: [40, 120, 0, 0], p: [20, 20] }
      ] });
    }
  }
];

const RUBRIQUES_AIDE = [

  // ── Panneau, dans l'ordre des sections ──────────────────────────────

  {
    id: 'controle', titre: 'Contrôle',
    motsCles: 'lancer pause raz vitesse animation ralentir accelerer',
    image: 'images/aide/controle.webp',
    html: `
      <p data-fleche="1"><strong>Lancer la réaction</strong></p>
      <p data-fleche="2"><strong>Retour au départ</strong> : les réglages sont conservés.</p>
      <p data-fleche="3"><strong>Vitesse d'animation</strong></p>`
  },
  {
    id: 'parametres', titre: 'Paramètres',
    motsCles: 'nombre simulations comparer molecules quantites initiales probabilite chocs efficaces constante K',
    image: 'images/aide/parametres.webp',
    html: `
      <p data-fleche="1"><strong>Une ou deux simulations</strong> : chacune garde ses propres réglages. Elles démarrent ensemble.</p>
      <p data-fleche="2"><strong>Quantités initiales</strong> : chaque changement ramène la réaction au départ.</p>
      <p data-fleche="3"><strong>Probabilité des chocs efficaces</strong> : le changement s'applique tout de suite, même pendant la réaction.</p>
      <p>La constante d'équilibre K est égale au rapport des deux probabilités.</p>
      <p><strong>Empêcher la réaction inverse</strong> : mettre la probabilité C + D à 0 %.</p>`
  },
  {
    id: 'quantites', titre: 'Quantités',
    motsCles: 'quantites finales theoriques actuelles pointilles nombre molecules',
    image: 'images/aide/quantites.webp',
    html: `
      <p data-fleche="1"><strong>Quantités finales théoriques</strong> : des pointillés apparaissent sur le graphe.</p>
      <p data-fleche="2"><strong>Nombre de molécules de chaque espèce</strong></p>`
  },

  // ── Scène ───────────────────────────────────────────────────────────

  {
    id: 'graphe', titre: 'Graphe',
    motsCles: 'graphe courbes legende masquer survol lire valeur temps onglet',
    image: 'images/aide/graphe.webp',
    html: `
      <p data-fleche="1"><strong>Masquer une courbe</strong> : cliquer sur sa lettre dans la légende.</p>
      <p data-fleche="2"><strong>Point le plus proche de la souris</strong></p>
      <p>Avec deux simulations, le graphe s'affiche par l'onglet Graphe, à côté de chaque récipient.</p>`
  },
  {
    id: 'frise', titre: 'Frise du quotient de réaction',
    motsCles: 'frise Qr quotient reaction K constante equilibre instantane moyenne echelle logarithmique onglet',
    image: 'images/aide/frise.webp',
    html: `
      <p data-fleche="1"><strong>Position de Qr par rapport à K</strong> : la pastille orange indique Qr, le trait pointillé indique K.</p>
      <p data-fleche="2"><strong>Qr instantané</strong> : un trait orange pâle apparaît.</p>
      <p><strong>Retard de la pastille</strong> : Qr y est moyenné sur les 10 dernières secondes. Une fois l'équilibre atteint, la moyenne est progressivement étalée sur 40 secondes pour lisser les variations.</p>
      <p>Avec deux simulations, la frise s'affiche par l'onglet Frise Qr, à côté de chaque récipient.</p>`
  }
];

Aide.init({
  titre: 'Équilibre chimique',
  pause: { enPause: () => paused, basculer: () => togglePause() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

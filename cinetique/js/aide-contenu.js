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
//    notion applique ses réglages et laisse l'animation à l'arrêt.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
//
//  Choix des valeurs (essais sur la vraie simulation) : quand deux
//  situations sont comparées, l'écart de durée doit être flagrant (choix de
//  l'auteur). À vitesse ×1, la réaction rapide est finie en 10 s environ, la
//  lente ne l'est toujours pas après 20 s. Un excès de B évite que les
//  dernières molécules A mettent trop longtemps à réagir. Pas plus de 160
//  molécules par récipient, pour ne pas charger l'écran.
// ═══════════════════════════════════════════════════════════════════════

// Affiche r.length simulations et leur applique r, à t = 0 et à l'arrêt.
// Pour chaque simulation : T (°C), A, B (molécules), cata (catalyseurs),
// rayon (rayon d'action affiché), courbes (« ABCD » par défaut)
function reglerAide(r) {
  document.getElementById('sl-speed').value = 2;
  onSliderSpeed(2);                      // ×1,00
  sims.forEach(function (s, k) {
    var q = r[k] || r[0];
    setTemperature(s, q.T);
    s.N0_A = q.A;
    s.N0_B = q.B;
    s.N_CATA = q.cata || 0;
    s.showActionRadius = !!q.rayon;
    s.chartHover = null;
    ['A', 'B', 'C', 'D'].forEach(function (e) {
      s.chartVisible[e] = (q.courbes || 'ABCD').indexOf(e) >= 0;
    });
    buildChartLegend(s);
  });
  setSimCount(r.length);
  resetSim();                            // recale aussi les commandes
  drawAllCharts();
}

const NOTIONS_AIDE = [
  {
    id: 'temperature', titre: 'Facteur cinétique : température',
    niveaux: ['terminale'],
    motsCles: 'facteur cinetique temperature chocs efficaces frequence energie activation vitesse agitation',
    resume: 'Deux simulations partent des mêmes quantités, à deux températures différentes.',
    parametres: ['Température'],
    reglages: [
      'Deux simulations avec 40 molécules A et 80 molécules B, sans catalyseur',
      'Simulation 1 : 20 °C',
      'Simulation 2 : 60 °C',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,   // bouton Lancer visible
    // 90 % de A consommé vers 40 s et 4 s ; fin : plus de 70 s et 10 s
    illustrer() {
      reglerAide([{ T: 20, A: 40, B: 80 }, { T: 60, A: 40, B: 80 }]);
    }
  },
  {
    id: 'concentration', titre: 'Facteur cinétique : concentration des réactifs',
    niveaux: ['terminale'],
    motsCles: 'facteur cinetique concentration reactifs quantite exces chocs frequence vitesse',
    resume: 'Deux simulations ont la même température et la même quantité de A. La quantité de B change de l\'une à l\'autre.',
    parametres: ['Molécules B', 'Molécules A'],
    reglages: [
      'Deux simulations à 35 °C avec 30 molécules A, sans catalyseur',
      'Simulation 1 : 45 molécules B',
      'Simulation 2 : 120 molécules B',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,
    // 90 % de A consommé vers 26 s et 5 s ; fin : plus de 40 s et 9 s.
    // B différent de A dans la simulation 1, sinon leurs courbes se confondent
    illustrer() {
      reglerAide([{ T: 35, A: 30, B: 45 }, { T: 35, A: 30, B: 120 }]);
    }
  },
  {
    id: 'catalyseur', titre: 'Catalyseur',
    niveaux: ['terminale'],
    motsCles: 'catalyseur catalyse rayon action energie activation regenere vitesse',
    resume: 'Deux simulations identiques, l\'une sans catalyseur, l\'autre avec.',
    parametres: ['Catalyseurs', 'Température'],
    reglages: [
      'Deux simulations à 20 °C avec 30 molécules A et 80 molécules B',
      'Simulation 1 : aucun catalyseur',
      'Simulation 2 : 10 catalyseurs, rayon d\'action affiché',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,
    // 90 % de A consommé après plus de 30 s et vers 5 s ; fin : plus de 40 s et 10 s
    illustrer() {
      reglerAide([{ T: 20, A: 30, B: 80, rayon: true }, { T: 20, A: 30, B: 80, cata: 10, rayon: true }]);
    }
  },
  {
    id: 'demi-reaction', titre: 'Temps de demi-réaction',
    niveaux: ['terminale'],
    motsCles: 'temps de demi reaction t1/2 moitie reactif limitant graphe suivi temporel',
    resume: 'Le graphe suit la quantité de A au cours du temps. Ses valeurs se lisent au survol de la courbe.',
    parametres: ['Température', 'Molécules A et B'],
    reglages: [
      'Une simulation à 40 °C avec 80 molécules A et 80 molécules B, sans catalyseur',
      'Seule la courbe de A est affichée',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,
    // demi-réaction vers 6 s (4 à 9 s selon les essais)
    illustrer() {
      reglerAide([{ T: 40, A: 80, B: 80, courbes: 'A' }]);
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
      <p data-fleche="1"><strong>Lancer la réaction</strong> : cliquer sur Lancer. Le bouton devient Pause.</p>
      <p data-fleche="2"><strong>Revenir au départ</strong> : cliquer sur RAZ. Les réglages sont conservés.</p>
      <p data-fleche="3"><strong>Ralentir ou accélérer</strong> : déplacer le curseur Vitesse d'animation.</p>`
  },
  {
    id: 'parametres', titre: 'Paramètres',
    motsCles: 'nombre simulations comparer temperature molecules catalyseurs rayon action chocs efficaces',
    image: 'images/aide/parametres.webp',
    html: `
      <p data-fleche="1"><strong>Comparer deux réactions</strong> : choisir 2 simulations. Chacune garde ses propres réglages. Elles démarrent ensemble.</p>
      <p data-fleche="2"><strong>Changer la température</strong> : déplacer le curseur Température. Le changement s'applique tout de suite, même pendant la réaction.</p>
      <p data-fleche="3"><strong>Choisir les quantités initiales</strong> : déplacer les curseurs Molécules A et Molécules B. Chaque changement ramène la réaction au départ.</p>
      <p data-fleche="4"><strong>Ajouter des catalyseurs</strong> : déplacer le curseur Catalyseurs. Ils apparaissent en noir dans le récipient. La réaction revient au départ.</p>
      <p data-fleche="5"><strong>Voir la zone d'attraction d'un catalyseur</strong> : cocher Afficher le rayon d'action. La case est active dès qu'il y a un catalyseur.</p>`
  },
  {
    id: 'quantites', titre: 'Quantités',
    motsCles: 'quantites actuelles nombre molecules',
    image: 'images/aide/quantites.webp',
    html: `
      <p data-fleche="1"><strong>Lire les quantités</strong> : ouvrir la section Quantités. Le nombre de molécules de chaque espèce y est mis à jour en continu.</p>`
  },

  // ── Scène ───────────────────────────────────────────────────────────

  {
    id: 'recipient', titre: 'Récipient',
    motsCles: 'chocs efficaces rebond energie activation catalyseur molecules modele',
    image: 'images/aide/recipient.webp',
    html: `
      <p data-fleche="1"><strong>Comprendre les chocs</strong> : une molécule A et une molécule B réagissent si elles se heurtent assez vite. Sinon, elles rebondissent.</p>
      <p data-fleche="2"><strong>Suivre un catalyseur</strong> : il attire une molécule A et une molécule B, puis les fait réagir quelle que soit leur vitesse. Il reste ensuite disponible.</p>`
  },
  {
    id: 'graphe', titre: 'Graphe',
    motsCles: 'graphe courbes legende masquer survol lire valeur temps',
    image: 'images/aide/graphe.webp',
    html: `
      <p data-fleche="1"><strong>Masquer une courbe</strong> : décocher son nom dans la légende.</p>
      <p data-fleche="2"><strong>Lire une valeur</strong> : passer la souris près d'une courbe. Le temps et le nombre de molécules s'affichent.</p>
      <p><strong>Comparer deux graphes</strong> : afficher 2 simulations. Les deux graphes ont toujours la même échelle.</p>`
  }
];

Aide.init({
  titre: 'Cinétique chimique',
  pause: { enPause: () => paused, basculer: () => togglePause() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

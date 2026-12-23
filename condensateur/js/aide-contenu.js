'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Une
//    seule : la charge et la décharge se montrent en un clic avec les
//    réglages d'ouverture, aucune carte n'y ajouterait quoi que ce soit.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

function curseurAide(id, valeur) {
  const c = document.getElementById(id);
  c.value = valeur;
  c.dispatchEvent(new Event('input'));
}

// État connu : condensateur déchargé, animation prête (un clic sur CHARGE
// suffit). r : { E (V), C (µF), R1, R2 (Ω), graphe, g1, g2 (grandeurs),
// fenetre (s, largeur de l'axe des temps) }
function reglerAide(r) {
  setGenPolarity(true);
  curseurAide('sl-speed', 2);              // ×1
  curseurAide('sl-E', r.E);
  curseurAide('sl-C', r.C);
  curseurAide('sl-R1', r.R1);
  curseurAide('sl-R2', r.R2);
  resetSim();
  if (sim.paused) togglePause();
  if (sim.graphMode !== 'sync') toggleGraphMode();
  if (graphCursorActive) toggleGraphCursor();
  if (graphZoomMode) toggleGraphZoom();
  document.getElementById('sel-graph1').value = r.g1;
  document.getElementById('sel-graph2').value = r.g2;
  onGraphTabChange(1, r.g1);
  onGraphTabChange(2, r.g2);
  autoTimeWindow();
  if (r.fenetre) setTimeWindow(r.fenetre * 1000);
  graphViewHistory.length = 0;             // pas de retour à une vue d'avant
  document.getElementById('btn-graph-prev').disabled = true;
  if (graphVisible !== !!r.graphe) toggleGraphVisible();
}

const NOTIONS_AIDE = [
  {
    // τ = 1 s en charge et 4 s en décharge : l'écart se voit sur la même
    // courbe. Tracé figé au bout de 7 s, puis de 28 s ; la
    // fenêtre de 40 s montre les deux phases sans défiler. Valeurs
    // instantanées repliées : elles affichent τ, à lire sur la courbe.
    id: 'temps-caracteristique', idEn: 'time-constant', titre: 'Temps caractéristique d\'un circuit RC',
    niveaux: ['terminale'],
    motsCles: 'tau constante de temps charge decharge regime transitoire stationnaire permanent resistance capacite exponentielle equation differentielle',
    resume: 'La décharge est quatre fois plus lente que la charge.',
    parametres: ['Résistances R₁ et R₂', 'Capacité C'],
    reglages: [
      'E = 5 V et C = 200 µF',
      'R₁ = 5 kΩ en charge, R₂ = 20 kΩ en décharge',
      'Graphes Uc(t) et i(t) affichés',
      'Condensateur déchargé, prêt à être chargé'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,   // CHARGE et DÉCHARGE visibles
    illustrer() {
      reglerAide({ E: 5, C: 200, R1: 5000, R2: 20000, graphe: true, g1: 'Uc', g2: 'i', fenetre: 40 });
    }
  }
];

const RUBRIQUES_AIDE = [
  {
    id: 'controles', titre: 'Contrôles',
    motsCles: 'pause reprendre lancer raz vitesse ralentir accelerer',
    image: 'images/aide/controles.webp',
    html: `
      <p data-fleche="1"><strong>Pause</strong></p>
      <p data-fleche="2"><strong>Remise à zéro</strong> : le condensateur est déchargé et les courbes sont effacées. Les réglages sont conservés.</p>
      <p data-fleche="3"><strong>Vitesse d'animation</strong> : le temps lu sur les graphes reste celui du circuit.</p>`
  },
  {
    id: 'phase', titre: 'Phase',
    motsCles: 'charge decharge interrupteur etat charger decharger',
    image: 'images/aide/phase.webp',
    html: `
      <p data-fleche="1"><strong>Charge</strong> : l'interrupteur K relie le condensateur au générateur, à travers R₁.</p>
      <p data-fleche="2"><strong>Décharge</strong> : l'interrupteur K relie le condensateur à R₂.</p>
      <p>Il est possible de changer de phase sans attendre la fin. La nouvelle phase part de la charge atteinte.</p>
      <p data-fleche="3"><strong>État du condensateur</strong></p>`
  },
  {
    id: 'parametres', titre: 'Paramètres',
    motsCles: 'generateur borne tension capacite resistance r1 r2 curseur',
    image: 'images/aide/parametres.webp',
    html: `
      <p data-fleche="1"><strong>Côté de la borne +</strong> : le courant et les charges des armatures changent de sens sur le schéma.</p>
      <p data-fleche="2"><strong>Tension du générateur</strong></p>
      <p data-fleche="3"><strong>Capacité</strong> : la taille des armatures change sur le schéma.</p>
      <p data-fleche="4"><strong>Résistances</strong> : R₁ sert pendant la charge, R₂ pendant la décharge.</p>
      <p>C, R₁ et R₂ s'affichent aussi à côté de leur composant, sur le schéma.</p>
      <p><strong>Remise à zéro automatique</strong> : retourner le générateur ou changer la capacité décharge le condensateur et efface les courbes.</p>`
  },
  {
    id: 'options', titre: 'Options',
    motsCles: 'afficher graphe courbe',
    image: 'images/aide/options.webp',
    html: `
      <p data-fleche="1"><strong>Graphes</strong> : ils s'ouvrent sous le schéma.</p>`
  },
  {
    id: 'valeurs', titre: 'Valeurs instantanées',
    motsCles: 'tension intensite constante de temps tau lire mesure',
    image: 'images/aide/valeurs.webp',
    html: `
      <p data-fleche="1"><strong>Tension et intensité</strong> : elles évoluent avec l'animation.</p>
      <p data-fleche="2"><strong>Constantes de temps</strong> : la charge et la décharge ont chacune la leur. Replier la section pour les faire chercher sur la courbe.</p>`
  },
  {
    id: 'schema', titre: 'Schéma animé',
    motsCles: 'circuit electrons armatures charges signes interrupteur courant fleche couleur branche',
    image: 'images/aide/schema.webp',
    html: `
      <p data-fleche="1"><strong>Phase en cours</strong> : la branche parcourue par le courant est bleue pendant la charge, rouge pendant la décharge. L'autre branche est grise.</p>
      <p data-fleche="2"><strong>Courant</strong> : les flèches rouges donnent le sens conventionnel. Elles disparaissent quand le courant s'annule.</p>
      <p data-fleche="3"><strong>Électrons</strong> : les billes bleues ralentissent quand l'intensité diminue.</p>
      <p data-fleche="4"><strong>Armatures</strong> : les électrons s'accumulent sur l'une et quittent l'autre. Aucun électron ne traverse l'espace entre les deux.</p>`
  },
  {
    id: 'graphes', titre: 'Graphes',
    motsCles: 'courbe tension intensite charge q uc i synchronise continu reticule zoom adapter molette survoler splitter barre',
    image: 'images/aide/graphes.webp',
    html: `
      <p data-fleche="1"><strong>Mode du tracé</strong> : en Synchronisé, le tracé s'arrête à la fin de chaque phase. En Continu, il se poursuit.</p>
      <p data-fleche="2"><strong>Grandeur tracée</strong></p>
      <p data-fleche="3"><strong>Point le plus proche de la souris</strong></p>
      <p data-fleche="4"><strong>Lire un point quelconque</strong> : un réticule suit la souris.</p>
      <p data-fleche="5"><strong>Vue précédente</strong></p>
      <p data-fleche="6"><strong>Zoomer sur une durée</strong> : cliquer sur la loupe, puis encadrer la partie voulue. La molette zoome aussi. Les deux graphes gardent le même axe des temps.</p>
      <p><strong>Déplacer la vue</strong> : faire glisser le graphe, quand la loupe est désactivée.</p>
      <p data-fleche="7"><strong>Courbe entière</strong></p>
      <p data-fleche="8"><strong>Agrandir les graphes</strong> : faire glisser la barre de séparation.</p>`
  }
];

Aide.init({
  titre: 'Circuit RC',
  pause: { enPause: () => sim.paused, basculer: () => togglePause() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

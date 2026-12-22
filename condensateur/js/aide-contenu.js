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
    id: 'temps-caracteristique', titre: 'Temps caractéristique d\'un circuit RC',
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
      <p data-fleche="1"><strong>Mettre en pause</strong> : cliquer sur Pause. Le bouton Lancer relance l'animation.</p>
      <p data-fleche="2"><strong>Repartir de zéro</strong> : cliquer sur RAZ. Le condensateur est déchargé et les courbes sont effacées. Les réglages sont conservés.</p>
      <p data-fleche="3"><strong>Changer la vitesse</strong> : déplacer le curseur, de ×0,1 à ×5. Le temps lu sur les graphes reste celui du circuit.</p>`
  },
  {
    id: 'phase', titre: 'Phase',
    motsCles: 'charge decharge interrupteur etat charger decharger',
    image: 'images/aide/phase.webp',
    html: `
      <p data-fleche="1"><strong>Charger le condensateur</strong> : cliquer sur CHARGE. L'interrupteur K relie le condensateur au générateur, à travers R₁.</p>
      <p data-fleche="2"><strong>Décharger le condensateur</strong> : cliquer sur DÉCHARGE. L'interrupteur K relie le condensateur à R₂.</p>
      <p><strong>Changer de phase en cours de route</strong> : cliquer sur l'autre bouton sans attendre la fin. La nouvelle phase part de la charge atteinte.</p>
      <p data-fleche="3"><strong>Suivre l'avancement</strong> : lire l'encadré. Il indique quand le condensateur est chargé ou déchargé.</p>`
  },
  {
    id: 'parametres', titre: 'Paramètres',
    motsCles: 'generateur borne tension capacite resistance r1 r2 curseur',
    image: 'images/aide/parametres.webp',
    html: `
      <p data-fleche="1"><strong>Retourner le générateur</strong> : choisir le côté de sa borne +. Le courant et les charges des armatures changent de sens sur le schéma.</p>
      <p data-fleche="2"><strong>Changer la tension du générateur</strong> : déplacer le curseur E.</p>
      <p data-fleche="3"><strong>Changer la capacité</strong> : déplacer le curseur C. La taille des armatures change sur le schéma.</p>
      <p data-fleche="4"><strong>Changer les résistances</strong> : R₁ sert pendant la charge, R₂ pendant la décharge.</p>
      <p><strong>Lire les valeurs sur le schéma</strong> : C, R₁ et R₂ s'affichent à côté de leur composant.</p>
      <p><strong>Remise à zéro automatique</strong> : retourner le générateur ou changer la capacité décharge le condensateur et efface les courbes.</p>`
  },
  {
    id: 'options', titre: 'Options',
    motsCles: 'afficher graphe courbe',
    image: 'images/aide/options.webp',
    html: `
      <p data-fleche="1"><strong>Afficher les graphes</strong> : cliquer sur Afficher graphe. Deux graphes s'ouvrent sous le schéma.</p>`
  },
  {
    id: 'valeurs', titre: 'Valeurs instantanées',
    motsCles: 'tension intensite constante de temps tau lire mesure',
    image: 'images/aide/valeurs.webp',
    html: `
      <p data-fleche="1"><strong>Lire la tension et l'intensité</strong> : déplier la section Valeurs instantanées. Uc et i évoluent avec l'animation.</p>
      <p data-fleche="2"><strong>Lire la constante de temps</strong> : la charge et la décharge ont chacune la leur. Replier la section pour la faire chercher sur la courbe.</p>`
  },
  {
    id: 'schema', titre: 'Schéma animé',
    motsCles: 'circuit electrons armatures charges signes interrupteur courant fleche couleur branche',
    image: 'images/aide/schema.webp',
    html: `
      <p data-fleche="1"><strong>Repérer la phase en cours</strong> : regarder l'interrupteur K. La branche parcourue par le courant est bleue pendant la charge, rouge pendant la décharge. L'autre branche est grise.</p>
      <p data-fleche="2"><strong>Suivre le courant</strong> : les flèches rouges donnent le sens conventionnel. Elles disparaissent quand le courant s'annule.</p>
      <p data-fleche="3"><strong>Suivre les électrons</strong> : les billes bleues se déplacent dans le sens inverse du courant. Elles ralentissent quand l'intensité diminue.</p>
      <p data-fleche="4"><strong>Observer les armatures</strong> : les électrons s'accumulent sur l'une et quittent l'autre. Aucun électron ne traverse l'espace entre les deux.</p>`
  },
  {
    id: 'graphes', titre: 'Graphes',
    motsCles: 'courbe tension intensite charge q uc i synchronise continu reticule zoom adapter molette survoler splitter barre',
    image: 'images/aide/graphes.webp',
    html: `
      <p data-fleche="1"><strong>Arrêter ou poursuivre le tracé</strong> : cliquer sur le bouton Mode. En Synchronisé, le tracé s'arrête à la fin de chaque phase. En Continu, il se poursuit.</p>
      <p data-fleche="2"><strong>Choisir la grandeur</strong> : ouvrir la liste au-dessus de chaque graphe. Uc(t), i(t) et q(t) sont proposées.</p>
      <p data-fleche="3"><strong>Lire un point</strong> : survoler la courbe. Le point le plus proche s'affiche.</p>
      <p data-fleche="4"><strong>Lire un point quelconque</strong> : cliquer sur +. Un réticule suit la souris.</p>
      <p data-fleche="5"><strong>Revenir à la vue d'avant</strong> : cliquer sur la flèche, après un zoom.</p>
      <p data-fleche="6"><strong>Zoomer sur une durée</strong> : cliquer sur la loupe, puis encadrer la partie voulue. La molette zoome aussi. Les deux graphes gardent le même axe des temps.</p>
      <p><strong>Déplacer la vue</strong> : faire glisser le graphe, quand la loupe est désactivée.</p>
      <p data-fleche="7"><strong>Retrouver la courbe en entier</strong> : cliquer sur Adapter.</p>
      <p data-fleche="8"><strong>Agrandir les graphes</strong> : faire glisser la barre entre le schéma et les graphes.</p>`
  }
];

Aide.init({
  titre: 'Circuit RC',
  pause: { enPause: () => sim.paused, basculer: () => togglePause() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

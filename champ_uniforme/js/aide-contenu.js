'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  Une aide PAR ONGLET (champ de pesanteur, champ électrique).
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion remet l'onglet à zéro puis applique ses réglages, animation à
//    l'arrêt. Les simulations sauvegardées sont masquées, jamais effacées.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

// Réglages communs aux deux onglets : barre d'outils et zone des graphes.
// s : sim ou simE ; r.vecteurs : 'vecteur' | 'composantes' | 'vecteur-composantes'
// r.graphes : tableau d'une ou deux clés de GRAPH_TABS (absent : graphes masqués)
function reglerCommunAide(s, r) {
  setVecDisplayMode(r.vecteurs || 'vecteur');
  if (_pinModeActive) togglePinMode();
  const graphes = r.graphes || [];
  s.graphMode = graphes.length === 2 ? 'dual' : 'single';
  s.graphTab1 = graphes[0] || 'x(t)';
  s.graphTab2 = graphes[1] || 'y(t)';
  _buildGraphCtrl();
  if (graphVisible !== graphes.length > 0) toggleGraphVisible();
}

// Remet l'onglet Champ de pesanteur à zéro, puis applique r
function reglerPesanteurAide(r) {
  Object.assign(sim, {
    h: 0, v0: 15, alpha: r.alpha || 45, g: 9.81, mass: 0.43, windForce: 0,
    speedFactor: 1, displayMode: 'both', deltaT: 0.3,
    showFieldG: false, hoverShowCoords: !!r.coordonnees,
    showVecPos: !!r.pos, showVecVit: !!r.vit, showVecAcc: !!r.acc,
    showVecForces: false, showVecSumF: !!r.somme,
    energyCfg1: { runId: null, ec: true, epp: true, em: true },
    energyCfg2: { runId: null, ec: true, epp: true, em: true },
    // vue de face tout de suite, sans mouvement de caméra
    viewMode: 'oxy', viewTrans: null
  });
  setViewMode('oxy');
  if (sim.useFriction) toggleFriction();
  if (sim.splitPhase) toggleSplitPhase();
  if (sim.axisMode !== 'ortho') toggleAxisMode();
  savedRuns.forEach(run => { run.hidden = true; });
  _syncAllUI();            // recale les commandes et ramène à t = 0, à l'arrêt
  renderSavedRuns();
  reglerCommunAide(sim, r);
  adapterVue();            // cadrage de la vue et des graphes sur ce tir
}

// Remet l'onglet Champ électrique à zéro, puis applique r
function reglerElectriqueAide(r) {
  const perp = r.armatures === 'perp-x';
  const mode = perp ? 'perp-x' : 'parallel-x';
  simE._modeParams[mode] = {
    particleIdx: 0, v0: r.v0 || 22.7e6, alpha: 0,
    E: r.E || (perp ? E_DEFAULT_PERP : E_DEFAULT_PARALLEL),
    e: r.ecartement || (perp ? GAP_DEFAULT_PERP : GAP_DEFAULT_PARALLEL),
    deltaT: r.deltaT || (perp ? DELTAT_DEFAULT_PERP : DELTAT_DEFAULT_PARALLEL)
  };
  Object.assign(simE, {
    armatureMode: mode, L: r.L || 0.085, speedFactor: r.vitesse || 6e-9, displayMode: r.affichage || 'both',
    showFieldE: !!r.champ, hoverShowCoords: false,
    showVecPos: false, showVecVit: !!r.vit, showVecAcc: !!r.acc,
    showVecForces: !!r.force, showVecSumF: false
  });
  savedRunsE.forEach(run => { run.hidden = true; });
  _syncAllUIE();           // recale les commandes et ramène à t = 0, à l'arrêt
  reglerCommunAide(simE, r);
  for (let i = 0; i < (r.zoom || 0); i++) zoomInE();
  commitGraphBoundsE();
}

const NOTIONS_AIDE = [

  // ── Champ de pesanteur ──────────────────────────────────────────────

  {
    id: 'cinematique', titre: 'Vecteurs cinématiques',
    onglets: ['champ-pesanteur'], niveaux: ['terminale'],
    motsCles: 'vecteur position vitesse acceleration OM v a coordonnees tangent chronophotographie projectile',
    resume: 'Les vecteurs position, vitesse et accélération accompagnent le ballon et restent visibles en chaque point.',
    parametres: ['Vecteurs affichés', 'Vitesse initiale et angle'],
    reglages: [
      'Vecteurs position, vitesse et accélération affichés',
      'Trajectoire et chronophotographie affichées ensemble',
      'Coordonnées des vecteurs affichées au survol d\'un point',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Conditions initiales', 'Vecteurs'],
    // 60° : tir haut, le vecteur position se détache mieux du vecteur vitesse
    illustrer() { reglerPesanteurAide({ alpha: 60, pos: true, vit: true, acc: true, coordonnees: true }); }
  },
  {
    id: 'newton', titre: 'Deuxième loi de Newton',
    onglets: ['champ-pesanteur'], niveaux: ['terminale'],
    motsCles: 'deuxieme loi newton somme des forces acceleration masse frottements vent poids PFD',
    resume: 'Le vecteur accélération et la somme des forces sont affichés en chaque point de la trajectoire.',
    parametres: ['Frottements', 'Vent horizontal', 'Masse', 'Intensité de la pesanteur g'],
    reglages: [
      'Vecteurs accélération et somme des forces affichés',
      'Trajectoire et chronophotographie affichées ensemble',
      'Ni frottements ni vent au départ',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Conditions initiales', 'Forces extérieures'],
    illustrer() { reglerPesanteurAide({ acc: true, somme: true }); }
  },
  {
    id: 'horaires', titre: 'Équations horaires du mouvement',
    onglets: ['champ-pesanteur'], niveaux: ['terminale'],
    motsCles: 'equations horaires vx vy x y projection composantes coordonnees graphe temps uniforme',
    resume: 'Deux graphes suivent les coordonnées de la vitesse au cours du temps.',
    parametres: ['Vitesse initiale et angle', 'Grandeurs des graphes', 'Vue, pour projeter le mouvement sur un axe'],
    reglages: [
      'Graphes de vx et de vy en fonction du temps',
      'Vecteur vitesse affiché avec ses composantes',
      'Trajectoire et chronophotographie affichées ensemble',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Conditions initiales'],
    illustrer() { reglerPesanteurAide({ vit: true, vecteurs: 'vecteur-composantes', graphes: ['vx(t)', 'vy(t)'] }); }
  },
  {
    id: 'energie', titre: 'Conservation de l\'énergie mécanique',
    onglets: ['champ-pesanteur'], niveaux: ['terminale'],
    motsCles: 'energie cinetique potentielle pesanteur mecanique conservation dissipation frottements Ec Epp Em',
    resume: 'Un graphe suit les énergies cinétique, potentielle de pesanteur et mécanique du ballon.',
    parametres: ['Frottements', 'Masse', 'Hauteur, vitesse initiale et angle'],
    reglages: [
      'Graphe des énergies affiché',
      'Vecteur vitesse affiché',
      'Frottements désactivés au départ',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Conditions initiales', 'Forces extérieures'],
    illustrer() { reglerPesanteurAide({ vit: true, graphes: ['energies'] }); }
  },

  // ── Champ électrique ────────────────────────────────────────────────

  {
    id: 'particule', titre: 'Mouvement d\'une particule chargée dans un champ électrique uniforme',
    onglets: ['champ-electrique'], niveaux: ['terminale'],
    motsCles: 'particule chargee electron proton force electrique champ condensateur plan deviation acceleration signe charge',
    resume: 'Une particule traverse un condensateur plan, avec le champ, la force et l\'accélération affichés.',
    parametres: ['Particule', 'Valeur et sens du champ', 'Vitesse initiale'],
    reglages: [
      'Électron entre deux armatures parallèles à sa vitesse',
      'Champ électrique représenté',
      'Vecteurs force électrique et accélération affichés',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Conditions initiales'],
    panneauEnHaut: true,   // garder le bouton Lancer visible
    // L = 15 cm : sept points dans le champ, sans que l'électron touche l'armature
    illustrer() { reglerElectriqueAide({ L: 0.15, champ: true, force: true, acc: true }); }
  },
  {
    id: 'horaires-e', titre: 'Équations horaires du mouvement',
    onglets: ['champ-electrique'], niveaux: ['terminale'],
    motsCles: 'equations horaires vx vy x y composantes coordonnees graphe temps uniforme condensateur',
    resume: 'Deux graphes suivent les coordonnées de la vitesse de la particule au cours du temps.',
    parametres: ['Champ, vitesse initiale et angle', 'Grandeurs des graphes'],
    reglages: [
      'Graphes de vx et de vy en fonction du temps',
      'Vecteur vitesse affiché avec ses composantes',
      'Trajectoire et chronophotographie affichées ensemble',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Conditions initiales'],
    panneauEnHaut: true,   // garder le bouton Lancer visible
    illustrer() { reglerElectriqueAide({ L: 0.15, vit: true, vecteurs: 'vecteur-composantes', graphes: ['vx(t)', 'vy(t)'] }); }
  },
  {
    id: 'accelerateur', titre: 'Principe de l\'accélérateur linéaire de particules chargées',
    onglets: ['champ-electrique'], niveaux: ['terminale'],
    motsCles: 'accelerateur lineaire particules armatures perpendiculaires energie cinetique theoreme tension electron',
    resume: 'Un électron traverse deux armatures percées, et deux graphes suivent sa vitesse et son énergie cinétique.',
    parametres: ['Valeur du champ', 'Distance entre les armatures', 'Particule'],
    reglages: [
      'Armatures perpendiculaires à la vitesse',
      'Vitesse initiale au minimum',
      'Champ électrique représenté',
      'Vecteurs vitesse et force électrique affichés',
      'Trajectoire seule, sans chronophotographie',
      'Armatures écartées de 15 cm',
      'Vitesse d\'animation de 3 ns par seconde',
      'Graphes de vx et de l\'énergie cinétique en fonction du temps',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Conditions initiales'],
    panneauEnHaut: true,   // garder le bouton Lancer visible
    // Trajectoire seule : les vecteurs vitesse, longs, se chevaucheraient d'un
    // point de chronophotographie à l'autre
    illustrer() {
      reglerElectriqueAide({
        armatures: 'perp-x', ecartement: 0.15, v0: 1e7, vitesse: 3e-9, affichage: 'trajectory',
        champ: true, vit: true, force: true, graphes: ['vx(t)', 'ec(t)']
      });
    }
  }
];

const RUBRIQUES_AIDE = [

  // ── Panneau, dans l'ordre des sections ──────────────────────────────

  {
    id: 'controles', titre: 'Contrôles',
    motsCles: 'lancer pause raz vitesse animation rembobiner sauvegarder raccourcis clavier espace',
    image: 'images/aide/controles-{onglet}.webp',
    html: `
      <p data-fleche="1"><strong>Lancer le mouvement</strong> : cliquer sur Lancer, ou appuyer sur Espace. Le bouton devient Pause.</p>
      <p data-fleche="2"><strong>Revenir au départ</strong> : cliquer sur RAZ, ou appuyer sur R. Les réglages sont conservés.</p>
      <p data-fleche="3"><strong>Garder un mouvement à l'écran</strong> : attendre la fin du mouvement, puis cliquer sur Sauvegarder.</p>
      <p data-fleche="4"><strong>Revenir en arrière</strong> : garder le bouton de rembobinage enfoncé. Il se trouve à gauche du curseur Vitesse d'animation.</p>
      <p data-fleche="5"><strong>Ralentir</strong> : déplacer le curseur Vitesse d'animation vers la gauche.</p>`
  },
  {
    id: 'trajectoire', titre: 'Trajectoire',
    motsCles: 'chronophotographie courbe les deux delta t points',
    image: 'images/aide/trajectoire-{onglet}.webp',
    html: `
      <p data-fleche="1"><strong>Choisir le tracé</strong> : cliquer sur Chronophoto., Trajectoire ou Les deux. Les points des graphes suivent ce choix.</p>
      <p data-fleche="2"><strong>Rapprocher les points</strong> : diminuer la durée Δt.</p>`
  },
  {
    id: 'conditions', titre: 'Conditions initiales', onglets: ['champ-pesanteur'],
    motsCles: 'masse hauteur vitesse initiale angle',
    image: 'images/aide/conditions.webp',
    html: `
      <p data-fleche="1"><strong>Préparer le tir</strong> : régler la masse, la hauteur, la vitesse initiale et l'angle. Chaque changement ramène le ballon au départ.</p>`
  },
  {
    id: 'forces', titre: 'Forces extérieures', onglets: ['champ-pesanteur'],
    motsCles: 'pesanteur g frottements vent champ lune planete',
    image: 'images/aide/forces.webp',
    html: `
      <p data-fleche="1"><strong>Changer l'intensité de la pesanteur</strong> : déplacer le curseur g.</p>
      <p data-fleche="2"><strong>Dessiner le champ</strong> : cocher Représenter le champ.</p>
      <p data-fleche="3"><strong>Ajouter les frottements de l'air</strong> : cliquer sur Activer les frottements.</p>
      <p data-fleche="4"><strong>Ajouter du vent</strong> : déplacer le curseur Vent horizontal. Vers la gauche, le vent souffle vers la gauche.</p>`
  },
  {
    id: 'conditions-e', titre: 'Conditions initiales', onglets: ['champ-electrique'],
    motsCles: 'armatures parallele perpendiculaire particule electron proton champ E longueur ecartement vitesse angle signe',
    image: 'images/aide/conditions-e.webp',
    html: `
      <p data-fleche="1"><strong>Orienter le condensateur</strong> : choisir des armatures parallèles ou perpendiculaires à l'axe x. Chaque position garde ses propres réglages.</p>
      <p data-fleche="2"><strong>Changer de particule</strong> : ouvrir la liste Particule. La charge et la masse y sont indiquées.</p>
      <p data-fleche="3"><strong>Régler le champ</strong> : taper une valeur et choisir la puissance de dix. Un signe moins inverse le sens du champ.</p>
      <p data-fleche="4"><strong>Modifier le condensateur</strong> : régler la longueur L des armatures parallèles, ou l'écartement e des armatures perpendiculaires.</p>
      <p data-fleche="5"><strong>Dessiner le champ</strong> : cocher Représenter le champ.</p>`
  },
  {
    id: 'vecteurs', titre: 'Vecteurs',
    motsCles: 'position vitesse acceleration force somme coordonnees survol',
    image: 'images/aide/vecteurs-{onglet}.webp',
    html: `
      <p data-fleche="1"><strong>Afficher un vecteur</strong> : cliquer sur son bouton. Il apparaît sur le mobile et sur chaque point de la chronophotographie.</p>
      <p data-fleche="2"><strong>Lire les coordonnées</strong> : cocher Afficher les coordonnées, puis passer la souris sur un point.</p>`
  },
  {
    id: 'graphes', titre: 'Graphes', onglets: ['champ-pesanteur'],
    motsCles: 'afficher graphe deux graphes position vitesse acceleration trajectoire energies Ec Epp Em',
    image: 'images/aide/graphes.webp',
    html: `
      <p><strong>Afficher un graphe</strong> : cliquer sur Afficher graphe, dans la section Options.</p>
      <p data-fleche="1"><strong>Afficher deux graphes</strong> : cliquer sur 1 graphe. Un second graphe apparaît à côté.</p>
      <p data-fleche="2"><strong>Choisir la grandeur</strong> : ouvrir la liste au-dessus du graphe.</p>
      <p><strong>Étudier les énergies</strong> : choisir Énergies dans la liste. Cocher ensuite les courbes voulues.</p>`
  },
  {
    id: 'graphes-e', titre: 'Graphes', onglets: ['champ-electrique'],
    motsCles: 'afficher graphe deux graphes position vitesse acceleration trajectoire energie cinetique Ec',
    image: 'images/aide/graphes-e.webp',
    html: `
      <p><strong>Afficher un graphe</strong> : cliquer sur Afficher graphe, dans la section Options.</p>
      <p data-fleche="1"><strong>Afficher deux graphes</strong> : cliquer sur 1 graphe. Un second graphe apparaît à côté.</p>
      <p data-fleche="2"><strong>Choisir la grandeur</strong> : ouvrir la liste au-dessus du graphe. L'énergie cinétique s'y trouve sous le nom Ec(t).</p>`
  },

  // ── Barre au-dessus de l'animation ──────────────────────────────────

  {
    id: 'barre', titre: 'Barre d\'outils', onglets: ['champ-pesanteur'],
    motsCles: 'repere orthonorme adapte vue projection axe vecteurs composantes epingler descente',
    image: 'images/aide/barre.webp',
    html: `
      <p data-fleche="1"><strong>Agrandir la trajectoire</strong> : cliquer sur Repère. Le repère passe d'orthonormé à adapté.</p>
      <p data-fleche="2"><strong>Projeter le mouvement sur un axe</strong> : ouvrir le menu Vue. Un clic sur Plan Oxy ramène la vue normale.</p>
      <p data-fleche="3"><strong>Afficher les composantes</strong> : ouvrir le menu Vecteurs, puis choisir Composantes ou Vecteur et composantes.</p>
      <p data-fleche="4"><strong>Garder les vecteurs d'un point</strong> : cliquer sur Épingler, puis sur un point de la trajectoire. Un second clic sur ce point retire l'épingle. La flèche du bouton permet de choisir les vecteurs.</p>`
  },
  {
    id: 'barre-e', titre: 'Barre d\'outils', onglets: ['champ-electrique'],
    motsCles: 'vecteurs composantes epingler zoom defaut',
    image: 'images/aide/barre-e.webp',
    html: `
      <p data-fleche="1"><strong>Afficher les composantes</strong> : ouvrir le menu Vecteurs, puis choisir Composantes ou Vecteur et composantes.</p>
      <p data-fleche="2"><strong>Garder les vecteurs d'un point</strong> : cliquer sur Épingler, puis sur un point de la trajectoire. Un second clic sur ce point retire l'épingle. La flèche du bouton permet de choisir les vecteurs.</p>
      <p data-fleche="3"><strong>Zoomer sur le condensateur</strong> : cliquer sur le bouton +. Le bouton Défaut ramène à la vue de départ.</p>`
  },
  {
    id: 'sauvegardes', titre: 'Simulations sauvegardées',
    motsCles: 'sauvegarder comparer masquer supprimer details rejouer adapter',
    image: 'images/aide/sauvegardes-{onglet}.webp',
    html: `
      <p><strong>Comparer des mouvements</strong> : sauvegarder un premier mouvement, changer un réglage, puis relancer. Cinq mouvements peuvent être gardés.</p>
      <p data-fleche="1"><strong>Masquer un mouvement</strong> : cliquer sur l'œil de son étiquette, au-dessus de l'animation. La croix le supprime.</p>
      <p data-fleche="2"><strong>Retrouver ses réglages</strong> : cliquer sur la flèche de son étiquette.</p>
      <p data-fleche="3"><strong>Revoir tous les mouvements ensemble</strong> : cliquer sur Tout rejouer.</p>`
  }
];

// Un rejeu des simulations sauvegardées passe par le même bouton Lancer / Pause
const ANIM_AIDE = {
  'champ-pesanteur': {
    arret: () => _replaySessionActive ? !_replayPlaying : (sim.paused || sim.ended),
    basculer: () => togglePause()
  },
  'champ-electrique': {
    arret: () => _replaySessionActiveE ? !_replayPlayingE : (simE.paused || simE.ended),
    basculer: () => togglePauseE()
  }
};

Aide.init({
  titre: onglet => ({ 'champ-pesanteur': 'Champ de pesanteur', 'champ-electrique': 'Champ électrique' })[onglet],
  onglet: () => activeTab,
  pause: { enPause: () => ANIM_AIDE[activeTab].arret(), basculer: () => ANIM_AIDE[activeTab].basculer() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

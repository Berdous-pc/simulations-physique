'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  Une aide PAR ONGLET (discret, continu).
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion efface les courbes de l'onglet puis applique ses réglages.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

// Donne à une commande du panneau la valeur v, puis prévient la page
function reglerCommandeAide(id, v, action) {
  document.getElementById(id).value = v;
  action(v);
}

// Onglet Discret, mode Automatique : efface tout, puis trace les séries.
// r.n0, r.nSim ; r.series : indices dans PIP_PROBS ; r.pip : indice laissé
// sur le curseur ; r.indiv : courbes individuelles ; r.vue : bornes du graphe
function reglerDiscretAide(r) {
  setMode('auto');
  razAuto();
  if (state.tangenteAuto) toggleTangenteAuto();
  reglerCommandeAide('inp-ndice-auto', r.n0, onNdiceChangeAuto);
  reglerCommandeAide('inp-nsim', r.nSim, onNsimChange);
  r.series.forEach(p => {
    reglerCommandeAide('sl-pip-auto', p, onPipAutoChange);
    simulerEtAjouter();
    state.series[state.series.length - 1].showIndiv = !!r.indiv;
  });
  if (r.pip !== undefined) reglerCommandeAide('sl-pip-auto', r.pip, onPipAutoChange);
  document.getElementById('auto-progress').textContent = '';
  state.view = r.vue || null;
  renderLegend();
  drawGraphAuto();
}

// Remet l'onglet Continu à zéro : aucune courbe, N(t), 1 mol, animation de 10 s
function razContinuAide() {
  if (recipientExpanded) collapseRecipient();
  if (state.zoomModeContinu) toggleZoomContinu();
  if (state.reticuleMode) toggleReticuleContinu();
  if (state.tangenteContinu) toggleTangenteContinu();
  razContinu();
  state.viewHistoryContinu = [];
  document.getElementById('btn-prev-continu').disabled = true;
  setContinuGraphMode('N');
  reglerCommandeAide('sl-moles', 2, onMolesChange);
  reglerCommandeAide('sl-speed-continu', 3, onSpeedContinuChange);
}

// noyau : clé de NOYAUX, ou λ écrite comme dans la case ; n : durée en t½
function reglerNoyauAide(noyau, n) {
  if (NOYAUX[noyau]) reglerCommandeAide('sel-noyau', noyau, onNoyauSelect);
  else reglerCommandeAide('inp-lambda', noyau, onLambdaInput);
  reglerCommandeAide('sl-nthalf', n, onNthalfChange);
  updateContinuTimeDisplay(0);
}

// Trace en entier la courbe des réglages actuels, comme après l'animation
function tracerContinuAide() {
  const s = buildSerieContinu(pickColorContinu());
  state.seriesContinu.push(s);
  state.viewContinu = null;
  state.animSimTime = s.duree;
  renderLegendContinu();
  updateContinuTimeDisplay(s.duree);
  drawGraphContinu();
  drawRecipient();
}

const NOTIONS_AIDE = [

  // ── Discret ─────────────────────────────────────────────────────────

  {
    id: 'aleatoire', titre: 'Caractère aléatoire de la désintégration',
    onglets: ['discret'], niveaux: ['terminale'],
    motsCles: 'aleatoire hasard desintegration des fluctuations moyenne population imprevisible',
    resume: 'Dix simulations identiques sont tracées avec leur moyenne.',
    parametres: ['Nombre de dés N₀', 'Nombre de simulations'],
    reglages: [
      'Mode Automatique, avec 30 dés et une probabilité de 1/6',
      '10 simulations déjà tracées, courbes individuelles affichées',
      'Courbe moyenne en trait épais',
      'Simuler et remplacer relance les 10 simulations'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,
    // peu de dés : les courbes s'écartent nettement les unes des autres
    illustrer() { reglerDiscretAide({ n0: 30, nSim: 10, series: [2], indiv: true }); }
  },
  {
    id: 'probabilite', titre: 'Probabilité de désintégration',
    onglets: ['discret'], niveaux: ['terminale'],
    motsCles: 'probabilite desintegration constante radioactive des comparer series unite de temps',
    resume: 'Trois séries partent du même nombre de dés, avec des probabilités différentes.',
    parametres: ['Probabilité de faire 6'],
    reglages: [
      'Mode Automatique, avec 1 000 dés',
      'Trois séries déjà tracées, pour des probabilités de 1/12, 1/6 et 1/3',
      'Probabilité de 1/4 réglée, prête à être ajoutée par Simuler et ajouter'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,
    // vue limitée à 40 lancers : les derniers dés étirent l'axe pour rien
    illustrer() {
      reglerDiscretAide({ n0: 1000, nSim: 10, series: [1, 2, 4], pip: 3,
        vue: { xMin: 0, xMax: 40, yMin: 0, yMax: 1000 } });
    }
  },

  // ── Continu ─────────────────────────────────────────────────────────

  {
    id: 'loi', titre: 'Loi de décroissance et temps de demi-vie',
    onglets: ['continu'], niveaux: ['terminale'],
    motsCles: 'loi decroissance radioactive exponentielle temps de demi-vie periode iode 131 medical courbe',
    resume: 'La courbe N(t) d\'un échantillon d\'iode 131 se trace pendant que l\'échantillon se désintègre.',
    parametres: ['Noyau', 'Quantité initiale N₀'],
    reglages: [
      'Une mole d\'iode 131, axe des temps en jours sur 40 jours',
      'Valeurs lisibles au survol de la courbe',
      'Animation de 10 s, à lancer avec Simuler et remplacer'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,
    // t½ = 8,0 jours, durée 5 t½
    illustrer() { razContinuAide(); reglerNoyauAide('I131', 5); }
  },
  {
    id: 'constante', titre: 'Constante radioactive',
    onglets: ['continu'], niveaux: ['terminale'],
    motsCles: 'constante radioactive lambda comparer courbes vitesse decroissance temps de demi-vie',
    resume: 'Deux courbes de même N₀ et de constantes radioactives différentes se comparent sur le même graphe.',
    parametres: ['Constante λ'],
    reglages: [
      'Courbe déjà tracée pour λ = 0,1 s⁻¹ et N₀ = 1 mol',
      'λ = 0,2 s⁻¹ réglée, prête à être ajoutée par Simuler et ajouter',
      'Même intervalle de temps pour les deux courbes'
    ],
    sections: ['Paramètres'], panneauEnHaut: true,
    // λ double : deux fois plus de demi-vies couvrent la même durée (27,7 s)
    illustrer() {
      razContinuAide();
      reglerNoyauAide('0,1', 4);
      tracerContinuAide();
      reglerNoyauAide('0,2', 8);
      updateContinuTimeDisplay(state.animSimTime);
    }
  },
  {
    id: 'activite', titre: 'Activité d\'un échantillon',
    onglets: ['continu'], niveaux: ['terminale'],
    motsCles: 'activite becquerel tangente derivee pente desintegrations par seconde A(t) lambda N',
    resume: 'La tangente à la courbe N(t) suit la souris et affiche sa pente.',
    parametres: ['Point de la courbe où passe la tangente', 'Grandeur tracée, N(t) ou A(t)'],
    reglages: [
      'Courbe N(t) déjà tracée pour λ = 0,1 s⁻¹ et N₀ = 1 mol',
      'Outil Tangente activé : un clic sur la courbe fixe la tangente',
      'Axe des temps en secondes, donc pente en désintégrations par seconde'
    ],
    sections: [], panneauEnHaut: true,
    illustrer() {
      razContinuAide();
      reglerNoyauAide('0,1', 5);
      tracerContinuAide();
      toggleTangenteContinu();
    }
  },
  {
    id: 'datation', titre: 'Datation au carbone 14',
    onglets: ['continu'], niveaux: ['terminale'],
    motsCles: 'datation carbone 14 age archeologie dater evenement courbe reticule',
    resume: 'La courbe de décroissance du carbone 14 sert à lire un âge.',
    parametres: ['Point lu sur la courbe', 'Grandeur tracée, N(t) ou A(t)'],
    reglages: [
      'Courbe N(t) du carbone 14 déjà tracée pour une mole',
      'Axe des temps en milliers d\'années, notés ka',
      'Réticule activé : ses coordonnées suivent la souris'
    ],
    sections: [], panneauEnHaut: true,
    // 6 t½, soit environ 34 000 ans
    illustrer() {
      razContinuAide();
      reglerNoyauAide('C14', 6);
      tracerContinuAide();
      toggleReticuleContinu();
    }
  }
];

const RUBRIQUES_AIDE = [

  // ── Discret : panneau ───────────────────────────────────────────────

  {
    id: 'libre', titre: 'Mode Libre', onglets: ['discret'],
    motsCles: 'lancer des faces grises rouge six raz tableau noyau',
    html: `
      <p><strong>Comprendre le modèle</strong> : chaque dé représente un noyau. Un dé qui tombe sur 6 devient rouge : le noyau est désintégré.</p>
      <p><strong>Lancer les dés restants</strong> : cliquer sur Lancer les dés aux faces grises. Les dés rouges ne sont plus lancés.</p>
      <p><strong>Relancer tous les dés</strong> : cliquer sur Lancer tous les dés. Les dés rouges participent de nouveau.</p>
      <p><strong>Recommencer</strong> : cliquer sur RAZ.</p>`
  },
  {
    id: 'auto', titre: 'Mode Automatique', onglets: ['discret'],
    motsCles: 'simuler remplacer ajouter effacer serie moyenne',
    html: `
      <p><strong>Tracer une série</strong> : cliquer sur Simuler et remplacer. Les lancers se font d'un coup, jusqu'au dernier dé. La courbe donne la moyenne de toutes les simulations de la série.</p>
      <p><strong>Comparer des séries</strong> : changer un paramètre, puis cliquer sur Simuler et ajouter. Le graphe accepte 10 séries.</p>
      <p><strong>Vider le graphe</strong> : cliquer sur Tout effacer.</p>`
  },
  {
    id: 'parametres-d', titre: 'Paramètres', onglets: ['discret'],
    motsCles: 'nombre de des N0 probabilite six simulations',
    html: `
      <p><strong>Choisir le nombre de dés</strong> : taper une valeur dans la case Nombre de dés N₀. En mode Libre, tous les dés reviennent au départ.</p>
      <p><strong>Changer la probabilité</strong> : déplacer le curseur Probabilité de faire 6. Il s'applique aux prochains lancers.</p>
      <p><strong>Obtenir une courbe plus lisse</strong> : augmenter le nombre de simulations, en mode Automatique.</p>`
  },
  {
    id: 'valeurs', titre: 'Valeurs', onglets: ['discret'],
    motsCles: 'des face grise numero lancer tableau',
    html: `
      <p><strong>Suivre les lancers</strong> : ouvrir la section Valeurs, en mode Libre. Elle donne le nombre de dés gris et le numéro du lancer. Le tableau, sous les dés, détaille chaque lancer.</p>`
  },

  // ── Continu : panneau ───────────────────────────────────────────────

  {
    id: 'controles-c', titre: 'Contrôles', onglets: ['continu'],
    motsCles: 'simuler remplacer ajouter effacer courbe comparer',
    html: `
      <p><strong>Tracer une courbe</strong> : cliquer sur Simuler et remplacer. La courbe se trace pendant que l'échantillon se désintègre.</p>
      <p><strong>Comparer des courbes</strong> : changer un paramètre, puis cliquer sur Simuler et ajouter.</p>
      <p><strong>Vider le graphe</strong> : cliquer sur Tout effacer.</p>`
  },
  {
    id: 'simulation-c', titre: 'Simulation', onglets: ['continu'],
    motsCles: 'pause reprendre temps simule duree animation demi-vie',
    html: `
      <p><strong>Arrêter l'animation</strong> : cliquer sur Pause. Le bouton devient Reprendre.</p>
      <p><strong>Prolonger la courbe</strong> : augmenter le Temps simulé. Il se compte en temps de demi-vie. Le réglage s'applique à la prochaine courbe.</p>
      <p><strong>Ralentir ou accélérer</strong> : déplacer le curseur Durée de l'animation.</p>`
  },
  {
    id: 'parametres-c', titre: 'Paramètres', onglets: ['continu'],
    motsCles: 'noyau uranium carbone iode constante lambda quantite initiale mole N0',
    html: `
      <p><strong>Choisir un noyau réel</strong> : ouvrir la liste Exemples de noyaux. Sa constante λ se place dans la case.</p>
      <p><strong>Entrer une constante λ</strong> : taper une valeur, par exemple 2,0e-6 pour 2,0×10⁻⁶ s⁻¹.</p>
      <p><strong>Changer la quantité initiale</strong> : déplacer le curseur Quantité initiale N₀.</p>`
  },
  {
    id: 'graphe-c', titre: 'Graphe', onglets: ['continu'],
    motsCles: 'N(t) A(t) activite nombre de noyaux grandeur',
    html: `
      <p><strong>Choisir la grandeur tracée</strong> : cliquer sur N(t) pour le nombre de noyaux, ou sur A(t) pour l'activité. Les courbes déjà tracées sont converties.</p>`
  },

  // ── Scène ───────────────────────────────────────────────────────────

  {
    id: 'outils', titre: 'Outils du graphe',
    motsCles: 'tangente reticule zoom loupe adapter molette deplacer lire survol pente',
    html: `
      <p><strong>Trouver les outils</strong> : ils sont en haut à droite du graphe. Dans l'onglet Discret, ils demandent le mode Automatique.</p>
      <p><strong>Lire un point</strong> : passer la souris près d'une courbe.</p>
      <p><strong>Lire un point quelconque</strong> : cliquer sur le bouton +. Un réticule suit la souris.</p>
      <p><strong>Tracer une tangente</strong> : cliquer sur Tangente, puis sur la courbe. La pente s'affiche. La croix de l'étiquette retire la tangente.</p>
      <p><strong>Zoomer</strong> : tourner la molette, ou cliquer sur la loupe puis encadrer une zone. La flèche ramène à la vue d'avant l'encadrement.</p>
      <p><strong>Déplacer la vue</strong> : faire glisser le graphe.</p>
      <p><strong>Retrouver les courbes en entier</strong> : cliquer sur Adapter.</p>`
  },
  {
    id: 'echantillon', titre: 'Échantillon radioactif', onglets: ['continu'],
    motsCles: 'recipient noyaux intacts desintegres agrandir',
    html: `
      <p><strong>Suivre l'échantillon</strong> : regarder le cadre sous le graphe. Les noyaux intacts sont gris, les noyaux désintégrés sont rouges.</p>
      <p><strong>L'agrandir</strong> : cliquer sur le bouton en haut à droite du cadre. Le bouton Réduire ramène au graphe.</p>`
  },
  {
    id: 'legende-d', titre: 'Légende', onglets: ['discret'],
    motsCles: 'serie masquer supprimer courbes individuelles adapter',
    html: `
      <p><strong>Voir chaque simulation</strong> : cliquer sur Courbes indiv., en mode Automatique. Les courbes de la série apparaissent en clair autour de leur moyenne.</p>
      <p><strong>Masquer une série</strong> : cliquer sur Masquer. La croix la supprime.</p>
      <p><strong>Cadrer le graphe sur une série</strong> : cliquer sur Adapter, sur sa ligne.</p>`
  },
  {
    id: 'legende-c', titre: 'Légende', onglets: ['continu'],
    motsCles: 'courbe masquer supprimer adapter',
    html: `
      <p><strong>Masquer une courbe</strong> : cliquer sur Masquer. La croix la supprime.</p>
      <p><strong>Cadrer le graphe sur une courbe</strong> : cliquer sur Adapter, sur sa ligne.</p>`
  }
];

// Seul l'onglet Continu est animé
Aide.init({
  titre: onglet => ({ discret: 'Lancers de dés', continu: 'Décroissance radioactive' })[onglet],
  onglet: () => state.modePrincipal,
  pause: { enPause: () => !state.animPlaying, basculer: () => pauseContinu() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

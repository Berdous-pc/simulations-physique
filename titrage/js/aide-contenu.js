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
//    notion applique ses réglages et laisse la burette pleine.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
//
//  Choix des valeurs : volume équivalent de 10 ou 12 mL, pour garder une
//  dizaine de mL dans la burette de 25 mL après l'équivalence. Avec les
//  concentrations d'ouverture, il est de 20 mL (2 mL pour le fer(II)).
// ═══════════════════════════════════════════════════════════════════════

// Pousse un bouton à bascule jusqu'à l'état voulu
function basculeAide(etat, voulu, basculer) { if (!!etat !== !!voulu) basculer(); }

function choisirAide(id, valeur, suite) {
  document.getElementById(id).value = valeur;
  suite(valeur);
}

function curseurAide(id, valeur) {
  const c = document.getElementById(id);
  c.value = valeur;
  c.dispatchEvent(new Event('input'));
}

// Onglet Principe, avancement nul. r : { rxn (indice de TITRAGE_REACTIONS),
// n (quantité titrée), comparaison (0, 1 ou 2) }
function reglerPrincipeAide(r) {
  if (testState.actif) quitterModeTest();
  if (titrageTestState.actif) quitterModeTestTitrage();
  setOnglet('principe');
  basculeAide(state.predictionMode, false, togglePrediction);
  basculeAide(state.showCoeffOne, false, toggleShowCoeffOne);
  curseurAide('speed-slider', 0);
  choisirAide('sel-reaction', r.rxn, onReactionChange);
  document.getElementById('qty-titre-val').value = r.n;
  _applyQteTitre(r.n);
  while (state.comparaisonMode !== r.comparaison) cycleComparaison();
  requestAnimationFrame(fixAndRedraw);
}

// Onglet Titrage, burette pleine, V1 = 20 mL. r : { type, rxn (indice dans la
// liste du type), titrante et titree ([mantisse, exposant], mol/L), eau
// (distillée, mL), pas (mL),
// graphe (pH ou σ), n (graphe des quantités), especes, spectateurs (affichés),
// sansProduits (masqués), zoom }
function reglerTitrageAide(r) {
  if (testState.actif) quitterModeTest();
  if (titrageTestState.actif) quitterModeTestTitrage();
  setOnglet('titrage');
  reinitialiserTitrage();                    // arrête aussi l'écoulement
  _zoomReset();
  choisirAide('sel-type-titrage', r.type, onTypeTitrageChange);
  choisirAide('sel-rxn-titrage', r.rxn, onTitrageRxnChange);
  document.getElementById('sel-v1').value = 20;
  document.getElementById('sel-veau').value = r.eau || 0;
  _setConcInputs(r.titrante[0], r.titrante[1], r.titree[0], r.titree[1]);
  _syncPanelToState();
  choisirAide('sel-pas-acquisition', (r.pas || 1).toFixed(1), onPasAcquisitionChange);
  curseurAide('slider-debit', 1);
  if (state.titrageIndicateur !== null) retirerIndicateur();
  basculeAide(document.getElementById('btn-cacher-titre').classList.contains('active'), false, toggleCacherTitreTitrage);
  basculeAide(state.titrageShowGraphN, r.n, toggleGraphN);
  if (r.type !== 'colorimetrique') {
    basculeAide(r.type === 'phmetrique' ? state.titrageShowGraphPH : state.titrageShowGraphSigma, r.graphe !== false, toggleGraphPH);
  }
  state.titrageEspecesVisible = {};          // spectateurs masqués, sauf demande
  basculeAide(state.titrageShowEspeces, r.especes, toggleEspeces);
  basculeAide(state.titrageZoomBecher, r.zoom, toggleZoomBecher);
  reinitialiserTitrage();
  // Cochés même si les espèces sont cachées : ils apparaîtront avec elles
  if (r.spectateurs) _especesGetRxnEntry().especes.forEach(e => { state.titrageEspecesVisible[e.id] = true; });
  if (r.especes) {
    if (r.sansProduits) _especesGetRxnEntry().especes.forEach(e => { if (e.role === 'produit') state.titrageEspecesVisible[e.id] = false; });
    _construireLegendeEspeces();
  }
}

const NOTIONS_AIDE = [
  // ── Onglet Principe ──
  {
    id: 'proportions', onglets: ['principe'],
    titre: 'Équivalence et proportions stœchiométriques', niveaux: ['premiere'],
    motsCles: 'equivalence stoechiometrie coefficients reactif limitant quantite de matiere avancement',
    resume: 'Il faut deux A pour consommer un B.',
    parametres: ['Quantité de réactif titré', 'Réaction'],
    reglages: [
      'Réaction 2 A + B → C + D, avec 5 mol de B',
      'Comparaison des quantités, avec les coefficients',
      'Avancement nul, équivalence en 5 clics'
    ],
    sections: ['Options'],
    illustrer() { reglerPrincipeAide({ rxn: 1, n: 5, comparaison: 2 }); }
  },
  // ── Onglet Titrage ──
  {
    // Diiode / thiosulfate : la réaction où les molécules se voient le mieux
    // dans la burette (violet sur violet avec le permanganate).
    // Produits masqués : ils surchargent le bécher et cachent les réactifs
    id: 'reactif-limitant', onglets: ['titrage'],
    titre: 'Changement de réactif limitant au cours d\'un titrage', niveaux: ['premiere'],
    motsCles: 'molecules ions especes chimiques burette becher microscopique equivalence diiode thiosulfate exces',
    resume: 'Les espèces chimiques sont représentées dans la burette et dans le bécher.',
    parametres: ['Volume versé'],
    reglages: [
      'Diiode : 20 mL à 5,0×10⁻³ mol/L',
      'Thiosulfate de sodium à 2,0×10⁻² mol/L',
      'Volume équivalent : 10 mL',
      'Zoom sur le bécher, seuls les réactifs sont représentés'
    ],
    note: 'Le vidage automatique s\'arrête à l\'équivalence. Pour voir le thiosulfate s\'accumuler, utiliser le robinet ou + 1 mL.',
    sections: ['Options'], panneauEnHaut: true,
    illustrer() { reglerTitrageAide({ type: 'colorimetrique', rxn: 0, titrante: [2, -2], titree: [5, -3], especes: true, sansProduits: true, zoom: true }); }
  },
  {
    // Fer(II) : le bécher devient rose à l'équivalence, sans indicateur
    id: 'colorimetrique', onglets: ['titrage'],
    titre: 'Titrage avec suivi colorimétrique', niveaux: ['premiere'],
    motsCles: 'equivalence changement de couleur quantites de matiere permanganate fer reactif limitant oxydoreduction',
    resume: 'Les ions fer(II) sont titrés par le permanganate de potassium.',
    parametres: ['Volume versé', 'Concentrations'],
    reglages: [
      'Sulfate de fer(II) : 20 mL à 5,0×10⁻² mol/L',
      'Permanganate de potassium à 2,0×10⁻² mol/L',
      'Volume équivalent : 10 mL',
      'Graphe des quantités de matière affiché'
    ],
    note: 'Le vidage automatique s\'arrête à l\'équivalence. Pour aller au-delà, utiliser le robinet ou + 1 mL.',
    sections: ['Paramètres'], panneauEnHaut: true,
    illustrer() { reglerTitrageAide({ type: 'colorimetrique', rxn: 1, titrante: [2, -2], titree: [5, -2], n: true }); }
  },
  {
    id: 'phmetrique', onglets: ['titrage'],
    titre: 'Titrage avec suivi pH-métrique', niveaux: ['terminale'],
    motsCles: 'ph acide base equivalence tangentes derivee saut de ph demi-equivalence pka courbe',
    resume: 'L\'acide éthanoïque est titré par la soude.',
    parametres: ['Solution titrée', 'Concentrations'],
    reglages: [
      'Acide éthanoïque : 20 mL à 6,0×10⁻³ mol/L',
      'Soude à 1,0×10⁻² mol/L',
      'Volume équivalent : 12 mL',
      'Un point tous les 0,5 mL'
    ],
    note: 'Les boutons Courbe dérivée et Méthode des tangentes s\'activent 5 mL après l\'équivalence.',
    sections: ['Paramètres'], panneauEnHaut: true,
    illustrer() { reglerTitrageAide({ type: 'phmetrique', rxn: 1, titrante: [1, -2], titree: [6, -3], pas: 0.5 }); }
  },
  {
    id: 'indicateur', onglets: ['titrage'],
    titre: 'Choix d\'un indicateur coloré', niveaux: ['terminale'],
    motsCles: 'indicateur colore zone de virage phenolphtaleine bbt helianthine ph equivalence teinte',
    resume: 'La couleur du bécher et la courbe de pH sont visibles en même temps.',
    parametres: ['Indicateur coloré', 'Solution titrée'],
    reglages: [
      'Acide éthanoïque titré par la soude',
      'Volume équivalent : 12 mL',
      'Zoom sur le bécher, avec la courbe de pH',
      'Aucun indicateur choisi'
    ],
    note: 'Cliquer sur Ajouter un indicateur coloré, à côté du bécher. Le menu Outils du graphe permet ensuite de colorier la zone de virage.',
    sections: [], panneauEnHaut: true,
    illustrer() { reglerTitrageAide({ type: 'phmetrique', rxn: 1, titrante: [1, -2], titree: [6, -3], pas: 0.5, zoom: true }); }
  },
  {
    // 250 mL d'eau : dilution négligeable, les deux portions sont presque droites.
    // Espèces cachées au départ ; spectateurs déjà cochés, car ils expliquent la pente
    id: 'conductimetrique', onglets: ['titrage'],
    titre: 'Titrage avec suivi conductimétrique', niveaux: ['terminale'],
    motsCles: 'conductivite ions spectateurs pente droites equivalence conductivite ionique molaire precipitation dilution eau distillee',
    resume: 'L\'acide chlorhydrique est titré par la soude.',
    parametres: ['Solution titrée', 'Volume versé'],
    reglages: [
      'Acide chlorhydrique : 20 mL à 6,0×10⁻³ mol/L',
      'Soude à 1,0×10⁻² mol/L',
      'Eau distillée : 250 mL, pour négliger la dilution',
      'Volume équivalent : 12 mL'
    ],
    note: 'Pour voir les ions dans le bécher, cliquer sur Représenter les espèces chimiques dans les Options.',
    sections: ['Paramètres', 'Options'], panneauEnHaut: true,
    illustrer() { reglerTitrageAide({ type: 'conductimetrique', rxn: 0, titrante: [1, -2], titree: [6, -3], eau: 250, spectateurs: true }); }
  }
];

const RUBRIQUES_AIDE = [
  // ═══ Onglet Principe ═══
  {
    id: 'tableau', onglets: ['principe'], titre: 'Tableau de la réaction',
    motsCles: 'equation titrant titre produits exces avancement molecules',
    image: 'images/aide/tableau.webp',
    html: `
      <p data-fleche="1"><strong>Lire la réaction</strong> : l'équation s'affiche en haut, avec une couleur par espèce.</p>
      <p data-fleche="2"><strong>Suivre le réactif titrant</strong> : chaque clic en prélève dans cette colonne. La quantité introduite est écrite en dessous.</p>
      <p data-fleche="3"><strong>Suivre le réactif titré</strong> : les molécules consommées deviennent pâles. Les quantités initiale et restante sont écrites en dessous.</p>
      <p data-fleche="4"><strong>Suivre les produits</strong> : ils apparaissent en haut de la colonne.</p>
      <p data-fleche="5"><strong>Repérer le titrant en excès</strong> : après l'équivalence, il s'accumule sous les pointillés.</p>`
  },
  {
    id: 'reaction', onglets: ['principe'], titre: 'Réaction et quantité',
    motsCles: 'choisir reaction quantite solution titree aleatoire',
    image: 'images/aide/reaction.webp',
    html: `
      <p data-fleche="1"><strong>Choisir la réaction</strong> : ouvrir la liste. Les premières sont des modèles, avec A, B, C et D. Les autres sont de vrais titrages.</p>
      <p data-fleche="2"><strong>Régler la quantité titrée</strong> : cliquer sur − ou +, ou taper une valeur de 1 à 30 mol.</p>
      <p data-fleche="3"><strong>Tirer une quantité au hasard</strong> : cliquer sur Valeur aléatoire.</p>`
  },
  {
    id: 'avancement', onglets: ['principe'], titre: 'Avancement et vitesse',
    motsCles: 'avancer raz verser vitesse animation instantane',
    image: 'images/aide/avancement.webp',
    html: `
      <p data-fleche="1"><strong>Changer la vitesse</strong> : déplacer le curseur. Sur Instantané, le résultat s'affiche sans animation.</p>
      <p data-fleche="2"><strong>Ajouter du titrant</strong> : cliquer sur Augmenter l'avancement de 1 mol.</p>
      <p data-fleche="3"><strong>Recommencer</strong> : cliquer sur RAZ. La réaction et la quantité titrée sont conservées.</p>`
  },
  {
    id: 'options-p', onglets: ['principe'], titre: 'Options',
    motsCles: 'cacher comparaison coefficients prediction',
    image: 'images/aide/options-p.webp',
    html: `
      <p data-fleche="1"><strong>Faire deviner la quantité titrée</strong> : cliquer sur Cacher la quantité d'espèce titrée. Le même bouton la montre à nouveau.</p>
      <p data-fleche="2"><strong>Comparer les quantités</strong> : cliquer sur Comparaison. Le premier clic compare les quantités seules. Le deuxième les divise par leur coefficient. Le troisième masque la comparaison.</p>
      <p data-fleche="3"><strong>Écrire les coefficients égaux à 1</strong> : cliquer sur Afficher les coefficients 1.</p>`
  },
  {
    id: 'test-p', onglets: ['principe'], titre: 'Mode Test',
    motsCles: 'exercice quiz evaluation score niveau',
    image: 'images/aide/test-p.webp',
    html: `
      <p data-fleche="1"><strong>S'entraîner</strong> : cliquer sur Mode Test, puis choisir un niveau. La quantité titrée est cachée. Il faut la trouver en ajoutant du titrant jusqu'à l'équivalence, puis valider la réponse. Un score s'affiche à la fin de la série.</p>`
  },
  // ═══ Onglet Titrage ═══
  {
    id: 'choix', onglets: ['titrage'], titre: 'Choix du titrage',
    motsCles: 'type colorimetrique ph-metrique conductimetrique solution titree titrante',
    image: 'images/aide/choix.webp',
    html: `
      <p data-fleche="1"><strong>Choisir le type de suivi</strong> : colorimétrique, pH-métrique ou conductimétrique. Le montage et les graphes s'adaptent.</p>
      <p data-fleche="2"><strong>Choisir la solution titrée</strong> : la liste change avec le type de suivi.</p>
      <p data-fleche="3"><strong>Connaître la solution titrante</strong> : elle est choisie automatiquement.</p>`
  },
  {
    id: 'parametres', onglets: ['titrage'], titre: 'Paramètres',
    motsCles: 'concentration volume eau distillee becher aleatoire',
    image: 'images/aide/parametres.webp',
    html: `
      <p data-fleche="1"><strong>Régler la concentration titrante</strong> : taper le nombre, puis choisir la puissance de dix.</p>
      <p data-fleche="2"><strong>Régler la concentration titrée</strong> : procéder de la même façon.</p>
      <p data-fleche="3"><strong>Tirer un titrage au hasard</strong> : cliquer sur Valeur aléatoire. La concentration titrante est ajustée pour que l'équivalence tienne dans la burette.</p>
      <p data-fleche="4"><strong>Changer le volume titré</strong> : choisir V1 dans la liste.</p>
      <p data-fleche="5"><strong>Ajouter de l'eau distillée</strong> : choisir le volume dans la liste. La taille du bécher s'adapte.</p>
      <p><strong>Remise à zéro automatique</strong> : changer un paramètre remplit la burette et efface les courbes.</p>`
  },
  {
    id: 'options-t', onglets: ['titrage'], titre: 'Options',
    motsCles: 'pas acquisition quantites de matiere ph conductivite zoom becher especes cacher concentration',
    image: 'images/aide/options-t.webp',
    html: `
      <p data-fleche="1"><strong>Régler l'écart entre deux mesures</strong> : choisir le pas d'acquisition. Il n'existe qu'en suivi pH-métrique ou conductimétrique.</p>
      <p data-fleche="2"><strong>Suivre les quantités de matière</strong> : afficher leur graphe, qui se place sous celui du pH ou de la conductivité.</p>
      <p data-fleche="3"><strong>Masquer la courbe de mesure</strong> : cliquer sur ce bouton. Un autre clic la fait revenir.</p>
      <p data-fleche="4"><strong>Agrandir le bécher</strong> : cliquer sur Zoom bécher. Les graphes passent en petit, dans un coin.</p>
      <p data-fleche="5"><strong>Voir les molécules et les ions</strong> : cliquer sur Représenter les espèces chimiques.</p>
      <p data-fleche="6"><strong>Faire chercher la concentration titrée</strong> : cliquer sur Cacher la concentration de la solution titrée.</p>`
  },
  {
    id: 'burette', onglets: ['titrage'], titre: 'Burette',
    motsCles: 'verser robinet volume ecoulement vidage automatique remise a zero debit',
    image: 'images/aide/burette.webp',
    html: `
      <p data-fleche="1"><strong>Verser à la main</strong> : maintenir le clic sur le robinet. L'écoulement s'arrête quand on relâche.</p>
      <p data-fleche="2"><strong>Lire le volume versé</strong> : l'étiquette suit le niveau du liquide.</p>
      <p data-fleche="3"><strong>Recommencer</strong> : cliquer sur Remise à zéro. La burette est de nouveau pleine et les réglages sont conservés.</p>
      <p data-fleche="4"><strong>Changer le débit</strong> : déplacer le curseur, de ×1 à ×5.</p>
      <p data-fleche="5"><strong>Verser un volume précis</strong> : cliquer sur + 0,5 mL ou + 1 mL.</p>
      <p data-fleche="6"><strong>Verser sans rester sur le robinet</strong> : cliquer sur Vidage automatique. Il s'arrête à l'équivalence en suivi colorimétrique, et 10 mL plus loin pour les deux autres suivis.</p>`
  },
  {
    id: 'suivi-couleur', onglets: ['titrage'], titre: 'Suivi colorimétrique',
    motsCles: 'couleur amidon empois quantites graphe legende diiode',
    image: 'images/aide/suivi-couleur.webp',
    html: `
      <p data-fleche="1"><strong>Repérer l'équivalence</strong> : observer la couleur du bécher.</p>
      <p data-fleche="2"><strong>Ajouter de l'empois d'amidon</strong> : cliquer sur le bouton à côté du bécher. Il n'apparaît que pour les titrages avec du diiode.</p>
      <p data-fleche="3"><strong>Suivre les quantités de matière</strong> : ouvrir le graphe dans la section Options.</p>
      <p data-fleche="4"><strong>Choisir les courbes affichées</strong> : cocher ou décocher les espèces sous le graphe.</p>`
  },
  {
    id: 'suivi-ph', onglets: ['titrage'], titre: 'Suivi pH-métrique',
    motsCles: 'ph tangentes derivee modeliser reticule indicateur colore zone de virage equivalence electrode',
    image: 'images/aide/suivi-ph.webp',
    html: `
      <p data-fleche="1"><strong>Lire le pH</strong> : regarder l'écran du pH-mètre. L'électrode doit tremper dans la solution. Ajouter de l'eau distillée si elle est trop haute.</p>
      <p data-fleche="2"><strong>Ajouter un indicateur coloré</strong> : cliquer sur ce bouton, puis choisir une ligne du tableau. Le bécher prend la teinte de l'indicateur.</p>
      <p data-fleche="3"><strong>Lire un point quelconque</strong> : cliquer sur +. Un réticule suit la souris.</p>
      <p data-fleche="4"><strong>Voir la zone de virage</strong> : cliquer sur Indicateur coloré, après en avoir choisi un. Le graphe prend ses teintes.</p>
      <p data-fleche="5"><strong>Relier les points</strong> : cliquer sur Modéliser la courbe.</p>
      <p data-fleche="6"><strong>Trouver l'équivalence avec la dérivée</strong> : cliquer sur Courbe dérivée.</p>
      <p data-fleche="7"><strong>Trouver l'équivalence avec les tangentes</strong> : cliquer sur Méthode des tangentes. Placer la première tangente d'un clic, puis la seconde.</p>
      <p><strong>Débloquer ces deux méthodes</strong> : verser au moins 5 mL après l'équivalence.</p>`
  },
  {
    id: 'suivi-conducti', onglets: ['titrage'], titre: 'Suivi conductimétrique',
    motsCles: 'conductivite droites modeliser reticule equivalence cellule conductimetre',
    image: 'images/aide/suivi-conducti.webp',
    html: `
      <p data-fleche="1"><strong>Lire la conductivité</strong> : regarder l'écran du conductimètre. La sonde doit tremper dans la solution. Ajouter de l'eau distillée si elle est trop haute.</p>
      <p data-fleche="2"><strong>Lire un point quelconque</strong> : cliquer sur +. Un réticule suit la souris.</p>
      <p data-fleche="3"><strong>Relier les points</strong> : cliquer sur Modéliser la courbe.</p>
      <p data-fleche="4"><strong>Trouver l'équivalence</strong> : cliquer sur Tracer des droites. Chaque droite se place en deux clics.</p>
      <p data-fleche="5"><strong>Corriger une droite</strong> : faire glisser un de ses points.</p>`
  },
  {
    id: 'especes', onglets: ['titrage'], titre: 'Espèces chimiques et zoom',
    motsCles: 'molecules ions spectateurs legende microscopique zoom becher robinet outils',
    image: 'images/aide/especes.webp',
    html: `
      <p data-fleche="1"><strong>Voir les espèces</strong> : activer Représenter les espèces chimiques, dans la section Options. Elles apparaissent dans la burette et dans le bécher.</p>
      <p data-fleche="2"><strong>Choisir les espèces affichées</strong> : cocher ou décocher dans la légende. Les ions spectateurs sont masqués au départ.</p>
      <p data-fleche="3"><strong>Observer les réactions de près</strong> : activer Zoom bécher. Le robinet agrandi permet aussi de verser.</p>
      <p data-fleche="4"><strong>Garder un graphe sous les yeux</strong> : les graphes affichés passent en petit. Leurs boutons sont réunis dans le menu Outils, ou Légende pour les quantités de matière.</p>`
  },
  {
    id: 'navigation', onglets: ['titrage'], titre: 'Se déplacer dans un graphe',
    motsCles: 'zoom molette pincement glisser reinitialiser',
    image: 'images/aide/navigation.webp',
    html: `
      <p data-fleche="1"><strong>Zoomer</strong> : tourner la molette au-dessus du graphe. Avec Maj, seul l'axe vertical est zoomé. Sur un écran tactile, pincer.</p>
      <p><strong>Se déplacer</strong> : faire glisser le graphe, une fois zoomé.</p>
      <p data-fleche="2"><strong>Retrouver le graphe entier</strong> : cliquer sur Réinitialiser le zoom.</p>`
  },
  {
    id: 'test-t', onglets: ['titrage'], titre: 'Mode Test',
    motsCles: 'exercice evaluation volume equivalent concentration inconnue',
    image: 'images/aide/test-t.webp',
    html: `
      <p data-fleche="1"><strong>S'entraîner</strong> : cliquer sur Mode Test, puis choisir un type de titrage. Un titrage est tiré au hasard et la concentration titrée est cachée.</p>
      <p><strong>Répondre</strong> : réaliser le titrage, puis écrire le volume équivalent et la concentration dans la fenêtre Résultats. Cette fenêtre se déplace et se réduit.</p>
      <p><strong>Quitter le test</strong> : cliquer sur Sortir du mode test, à la place du bouton Mode Test.</p>`
  }
];

Aide.init({
  titre: o => ({ principe: 'Principe du titrage', titrage: 'Titrage' })[o],
  onglet: () => state.onglet,
  // Seul le vidage automatique avance sans l'utilisateur
  pause: { enPause: () => !_vidageAutoInterval, basculer: () => toggleVidageAuto() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

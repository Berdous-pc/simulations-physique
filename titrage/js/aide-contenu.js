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
  choisirComparaison(r.comparaison);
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
  onTypeTitrageChange(r.type);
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
    id: 'equivalence', idEn: 'equivalence', onglets: ['principe'],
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
    id: 'reactif-limitant', idEn: 'limiting-reactant', onglets: ['titrage'],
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
    id: 'suivi-colorimetrique', idEn: 'colorimetric-titration', onglets: ['titrage'],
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
    id: 'suivi-ph-metrique', idEn: 'ph-titration', onglets: ['titrage'],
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
    id: 'indicateur-colore', idEn: 'choosing-indicator', onglets: ['titrage'],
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
    id: 'suivi-conductimetrique', idEn: 'conductivity-titration', onglets: ['titrage'],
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
      <p data-fleche="1"><strong>Équation de la réaction</strong> : une couleur par espèce.</p>
      <p data-fleche="2"><strong>Réactif titrant</strong> : chaque clic en prélève dans cette colonne. La quantité introduite est écrite en dessous.</p>
      <p data-fleche="3"><strong>Réactif titré</strong> : les molécules consommées deviennent pâles. Les quantités initiale et restante sont écrites en dessous.</p>
      <p data-fleche="4"><strong>Produits</strong></p>
      <p data-fleche="5"><strong>Titrant en excès</strong> : après l'équivalence, il s'accumule sous les pointillés.</p>`
  },
  {
    id: 'reaction', onglets: ['principe'], titre: 'Réaction et quantité',
    motsCles: 'choisir reaction quantite solution titree aleatoire hasard cacher montrer',
    image: 'images/aide/reaction.webp',
    html: `
      <p data-fleche="1"><strong>Choix de la réaction</strong> : les premières sont des modèles, avec A, B, C et D. Les autres sont de vrais titrages.</p>
      <p data-fleche="2"><strong>Quantité titrée</strong> : de 1 à 30 mol.</p>
      <p data-fleche="3"><strong>Quantité au hasard</strong></p>
      <p data-fleche="4"><strong>Cacher la quantité titrée</strong> : la comparaison des quantités est alors bloquée.</p>`
  },
  {
    id: 'avancement', onglets: ['principe'], titre: 'Actions',
    motsCles: 'avancer avancement raz verser vitesse animation instantane',
    image: 'images/aide/avancement.webp',
    html: `
      <p data-fleche="1"><strong>Ajouter du titrant</strong></p>
      <p data-fleche="2"><strong>Remise à zéro</strong> : la réaction et la quantité titrée sont conservées.</p>
      <p data-fleche="3"><strong>Vitesse</strong> : sur Instantané, le résultat s'affiche sans animation.</p>`
  },
  {
    id: 'options-p', onglets: ['principe'], titre: 'Options',
    motsCles: 'comparaison brute coefficients stoechiometriques',
    image: 'images/aide/options-p.webp',
    html: `
      <p data-fleche="1"><strong>Comparaison des quantités</strong> : Brute les compare telles quelles. Avec coefficients divise chacune par son coefficient.</p>
      <p data-fleche="2"><strong>Coefficients égaux à 1</strong></p>`
  },
  {
    id: 'test-p', onglets: ['principe'], titre: 'Mode Test',
    motsCles: 'exercice quiz evaluation score niveau',
    image: 'images/aide/test-p.webp',
    html: `
      <p data-fleche="1"><strong>Mode Test</strong> : la quantité titrée est cachée. Il faut la trouver en ajoutant du titrant jusqu'à l'équivalence, puis valider la réponse. Un score s'affiche à la fin de la série.</p>`
  },
  // ═══ Onglet Titrage ═══
  {
    id: 'choix', onglets: ['titrage'], titre: 'Choix du titrage',
    motsCles: 'type colorimetrique ph-metrique conductimetrique solution titree titrante',
    image: 'images/aide/choix.webp',
    html: `
      <p data-fleche="1"><strong>Type de suivi</strong> : le montage et les graphes s'adaptent.</p>
      <p data-fleche="2"><strong>Solution titrée</strong> : la liste change avec le type de suivi.</p>
      <p data-fleche="3"><strong>Solution titrante</strong> : elle est choisie automatiquement.</p>`
  },
  {
    id: 'parametres', onglets: ['titrage'], titre: 'Concentrations et volumes',
    motsCles: 'parametres reglages concentration volume eau distillee ajoutee becher burette aleatoire hasard cacher annuler',
    image: 'images/aide/parametres.webp',
    html: `
      <p data-fleche="1"><strong>Concentration titrée</strong></p>
      <p data-fleche="2"><strong>Concentration au hasard</strong> : la concentration titrante est ajustée pour que l'équivalence tienne dans la burette.</p>
      <p data-fleche="3"><strong>Cacher la concentration titrée</strong></p>
      <p data-fleche="4"><strong>Volume titré</strong></p>
      <p data-fleche="5"><strong>Eau distillée</strong> : la taille du bécher s'adapte.</p>
      <p data-fleche="6"><strong>Concentration titrante</strong></p>
      <p><strong>Remise à zéro automatique</strong> : changer un réglage remplit la burette et efface les courbes. Le bouton Annuler apparaît quelques secondes pour les retrouver.</p>`
  },
  {
    id: 'affichage', onglets: ['titrage'], titre: 'Affichage',
    motsCles: 'barre graphe courbe quantites de matiere ph conductivite zoom becher agrandi molecules ions cacher panneau',
    image: 'images/aide/affichage.webp',
    html: `
      <p data-fleche="1"><strong>Courbe de pH ou de conductivité</strong> : elle n'existe pas en suivi colorimétrique.</p>
      <p data-fleche="2"><strong>Graphe des quantités de matière</strong></p>
      <p data-fleche="3"><strong>Bécher agrandi</strong> : les graphes passent en petit, à côté.</p>
      <p data-fleche="4"><strong>Molécules et ions</strong></p>
      <p data-fleche="5"><strong>Cacher le panneau de droite</strong> : un second clic le fait revenir.</p>`
  },
  {
    id: 'burette', onglets: ['titrage'], titre: 'Burette',
    motsCles: 'verser robinet volume ecoulement vidage automatique remise a zero raz vitesse debit pas acquisition point mesure',
    image: 'images/aide/burette.webp',
    html: `
      <p data-fleche="1"><strong>Verser à la main</strong> : maintenir l'appui sur le robinet. L'écoulement s'arrête quand on relâche.</p>
      <p data-fleche="2"><strong>Volume versé</strong></p>
      <p data-fleche="3"><strong>Verser un volume précis</strong></p>
      <p data-fleche="4"><strong>Vidage automatique</strong> : il s'arrête à l'équivalence en suivi colorimétrique, sauf si la concentration titrée est cachée. Il va plus loin pour les deux autres suivis.</p>
      <p data-fleche="5"><strong>Remise à zéro</strong> : la burette est de nouveau pleine et les réglages sont conservés.</p>
      <p data-fleche="6"><strong>Vitesse d'écoulement</strong></p>
      <p data-fleche="7"><strong>Écart entre deux mesures</strong> : ce réglage n'existe qu'en suivi pH-métrique ou conductimétrique.</p>`
  },
  {
    id: 'suivi-couleur', onglets: ['titrage'], titre: 'Suivi colorimétrique',
    motsCles: 'couleur amidon empois quantites graphe legende diiode',
    image: 'images/aide/suivi-couleur.webp',
    html: `
      <p data-fleche="1"><strong>Couleur du bécher</strong></p>
      <p data-fleche="2"><strong>Ajouter de l'empois d'amidon</strong> : ce bouton n'apparaît que pour les titrages avec du diiode.</p>
      <p data-fleche="3"><strong>Graphe des quantités de matière</strong> : il s'ouvre depuis la barre Affichage.</p>
      <p data-fleche="4"><strong>Courbes affichées</strong> : un clic sur une espèce montre ou cache sa courbe.</p>`
  },
  {
    id: 'suivi-ph', onglets: ['titrage'], titre: 'Suivi pH-métrique',
    motsCles: 'ph tangentes derivee modeliser reticule indicateur colore zone de virage equivalence electrode',
    image: 'images/aide/suivi-ph.webp',
    html: `
      <p data-fleche="1"><strong>pH-mètre</strong> : il affiche deux tirets quand l'électrode ne trempe pas dans la solution.</p>
      <p data-fleche="2"><strong>Indicateur coloré</strong> : il se choisit dans un tableau. Le bécher prend sa teinte.</p>
      <p data-fleche="3"><strong>Lire un point quelconque</strong> : un réticule suit la souris, ou le doigt.</p>
      <p data-fleche="4"><strong>Zone de virage</strong> : le graphe prend les teintes de l'indicateur choisi.</p>
      <p data-fleche="5"><strong>Modéliser la courbe</strong> : la courbe théorique s'ajoute aux points.</p>
      <p data-fleche="6"><strong>Courbe dérivée</strong> : elle est tracée avec son signe.</p>
      <p data-fleche="7"><strong>Méthode des tangentes</strong> : placer la première tangente d'un clic, puis la seconde.</p>`
  },
  {
    id: 'suivi-conducti', onglets: ['titrage'], titre: 'Suivi conductimétrique',
    motsCles: 'conductivite droites modeliser reticule equivalence cellule conductimetre',
    image: 'images/aide/suivi-conducti.webp',
    html: `
      <p data-fleche="1"><strong>Conductimètre</strong> : il affiche deux tirets quand la sonde ne trempe pas dans la solution.</p>
      <p data-fleche="2"><strong>Lire un point quelconque</strong> : un réticule suit la souris, ou le doigt.</p>
      <p data-fleche="3"><strong>Modéliser la courbe</strong> : la courbe théorique s'ajoute aux points.</p>
      <p data-fleche="4"><strong>Tracer des droites</strong> : chaque droite se place en deux clics.</p>
      <p data-fleche="5"><strong>Corriger une droite</strong> : faire glisser un de ses points.</p>`
  },
  {
    id: 'especes', onglets: ['titrage'], titre: 'Molécules et bécher agrandi',
    motsCles: 'especes chimiques molecules ions spectateurs legende microscopique zoom becher robinet outils',
    image: 'images/aide/especes.webp',
    html: `
      <p data-fleche="1"><strong>Molécules et ions</strong> : ils apparaissent dans la burette et dans le bécher.</p>
      <p data-fleche="2"><strong>Espèces affichées</strong> : les ions spectateurs sont masqués au départ.</p>
      <p data-fleche="3"><strong>Bécher agrandi</strong> : son robinet permet aussi de verser.</p>
      <p data-fleche="4"><strong>Graphes en petit</strong> : quand la place manque, leurs boutons sont réunis dans le menu Outils ou Légende.</p>`
  },
  {
    id: 'navigation', onglets: ['titrage'], titre: 'Se déplacer dans un graphe',
    motsCles: 'zoom molette pincement glisser reinitialiser',
    image: 'images/aide/navigation.webp',
    html: `
      <p data-fleche="1"><strong>Zoomer</strong> : tourner la molette au-dessus du graphe. Avec Maj, seul l'axe vertical est zoomé. Sur un écran tactile, pincer.</p>
      <p><strong>Se déplacer</strong> : faire glisser le graphe, une fois zoomé.</p>
      <p data-fleche="2"><strong>Graphe entier</strong></p>`
  },
  {
    id: 'test-t', onglets: ['titrage'], titre: 'Mode Test',
    motsCles: 'exercice evaluation volume equivalent concentration inconnue preparer montage',
    image: ['images/aide/test-t.webp', 'images/aide/test-preparation.webp'],
    html: `
      <p data-fleche="1"><strong>Mode Test</strong> : un titrage est tiré au hasard et la concentration titrée est cachée. Il faut trouver le volume équivalent et cette concentration.</p>
      <p>Les réglages précédents reviennent à la sortie du test.</p>
      <hr>
      <p data-fleche="2"><strong>Préparer le montage</strong> : choisir la solution du bécher. L'autre va dans la burette.</p>`
  },
  {
    id: 'mesures', onglets: ['titrage'], titre: 'Mesures et réponses du test',
    motsCles: 'mode test tableau de valeurs mesures trier vider retablir supprimer volume equivalent concentration valider corriger',
    image: 'images/aide/mesures.webp',
    html: `
      <p data-fleche="1"><strong>Tableau de mesures</strong> : verser, puis écrire le volume et la valeur lue sur l'appareil. Le point se place aussitôt sur le graphe. La touche Entrée passe à la case suivante.</p>
      <p>Ce tableau n'existe qu'en suivi pH-métrique ou conductimétrique. La remise à zéro de la burette ne l'efface pas.</p>
      <p data-fleche="2"><strong>Ranger les mesures par volume croissant</strong></p>
      <p data-fleche="3"><strong>Vider le tableau</strong> : un second clic rétablit les mesures.</p>
      <p data-fleche="4"><strong>Supprimer une mesure</strong></p>
      <p data-fleche="5"><strong>Réponses</strong> : après une erreur, choisir entre corriger et voir la réponse.</p>
      <p><strong>Outils du graphe</strong> : ils n'utilisent que les points du tableau. Il en faut au moins trois pour la dérivée et les tangentes.</p>`
  }
];

Aide.init({
  titre: o => ({ principe: trad('Principe du titrage'), titrage: trad('Titrage') })[o],
  onglet: () => state.onglet,
  // Seul le vidage automatique avance sans l'utilisateur
  pause: { enPause: () => !_vidageAutoInterval, basculer: () => toggleVidageAuto() },
  ouvrirOnglet: o => setOnglet(o),
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

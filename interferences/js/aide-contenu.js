// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  Une aide PAR ONGLET (Interférences en 1D, Ondes de surface, Ondes
//  lumineuses) : chaque notion et chaque rubrique porte la liste des
//  onglets où elle apparaît.
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion repart d'un état connu de l'onglet, puis choisit les valeurs
//    qui rendent la notion la plus visible en classe. Lumière : D le plus
//    grand possible (d au minimum) sauf quand D est un paramètre de la
//    notion. Sont dépliées les sections des paramètres à faire varier,
//    celle d'un graphe qui renforce la notion (graphe éteint), et Valeurs
//    quand la valeur lue fait partie de la démonstration.
//  - RUBRIQUES : le mode d'emploi, pour tous, une rubrique par section du
//    panneau ou par zone de l'animation, écrite « But : phrases courtes ».
//
//  Chargé après ui.js et avant sections-repliables.js.
// ═══════════════════════════════════════════════════════════════════════

// Onglet affiché (pas de variable d'état dans ui.js : on lit les boutons)
function ongletAide() {
  return MAIN_TABS.find(t => document.getElementById('tab-' + t).classList.contains('active')) || 'lumineuses';
}

// Curseur : nouvelle valeur, puis son gestionnaire oninput
function curseurAide(id, v) {
  const el = document.getElementById(id);
  el.value = v;
  el.dispatchEvent(new Event('input'));
}

// ── Interférences en 1D ──
// r : { vue: 'spatiale' | 'temporelle', lambda (m), xM (m), options:
//       {showEnv, showReperes, showCotes, showDelta},
//       repr: 'signal' | 'particules' | 'lesdeux', amplitude (des deux sources),
//       T (ms), dt (ms), tempo: {showT, showDt, showCmp} }
function reglerPrincipeAide(r) {
  // Représentation spatiale : état connu, sources aux bords, animation à zéro
  setPrinVue('spatiale');
  setPrinRepresentation('signal');
  resetPrincipe();
  curseurAide('sl-speed-prin', 3);
  curseurAide('sl-lambda-prin', r.lambda || 0.60);
  curseurAide('sl-a1-prin', r.amplitude || 0.80);
  curseurAide('sl-a2-prin', r.amplitude || 0.80);
  simPrin.x1 = PRIN_X1_DEF;
  simPrin.x2 = PRIN_X2_DEF;
  _prinSetDragPos('M', r.xM === undefined ? PRIN_XM_DEF : r.xM, true);
  const o = r.options || {};
  if (!!simPrin.showEnv !== !!o.showEnv) togglePrinEnveloppe();
  if (!!simPrin.showReperes !== !!o.showReperes) togglePrinReperes();
  if (!!simPrin.showCotes !== !!o.showCotes) togglePrinCotes();
  if (!!simPrin.showDelta !== !!o.showDelta) togglePrinDelta();
  if (simPrin.hideBeyondMic) togglePrinHideBeyondMic();
  for (const cle of ['y1', 'y2', 'som']) if (simPrin.graphs[cle].open) togglePrinGraph(cle);
  setPrinRepresentation(r.repr || 'signal');   // RAZ : animation à l'arrêt, le prof la lance

  // Représentation temporelle : réglée elle aussi, affichée si demandée
  curseurAide('sl-T-temp', r.T || 2);
  curseurAide('sl-dt-temp', r.dt || 0);
  curseurAide('sl-a1-temp', 0.80);
  curseurAide('sl-a2-temp', 0.80);
  const tp = r.tempo || {};
  if (!!simTemp.showT !== !!tp.showT) toggleTempOption('showT', 'btn-T-temp');
  if (!!simTemp.showDt !== !!tp.showDt) toggleTempOption('showDt', 'btn-dt-temp');
  setTempComparaison(!!tp.showCmp);
  _tempSyncCmpUI();
  if (r.vue === 'temporelle') setPrinVue('temporelle');
}

// ── Ondes de surface ──
// r : { lambda (cm), b (cm), interf: 'none' | 'constructive' |
//       'destructive' | 'both', dist: 'none' | 'cm' | 'lambda', graphe }
// (les sources reviennent « En phase » avec resetSurfaces)
function reglerSurfacesAide(r) {
  resetSurfaces();   // λ, b, cadrage, vue, options, sources
  if (!simSurf.paused) togglePauseSurfaces();   // à l'arrêt à t = 0 : le prof lance l'animation
  curseurAide('sl-speed-surf', 3);
  curseurAide('sl-lambda-surf', r.lambda);
  curseurAide('sl-b-surf', r.b);
  while (simSurf.interfMode !== (r.interf || 'none')) toggleSurfInterfMode();
  while (simSurf.distMode !== (r.dist || 'none')) toggleSurfDistMode();
  if (!!simSurf.showGraph !== !!r.graphe) toggleGraphSurf();
}

// ── Ondes lumineuses ──
// r : { source: 'mono' | 'blanche', lambda (nm), a (µm), b (mm), d, D (m),
//       faisceau, vue, graphe, longueurs, marche (vue Écran, mono) }
function reglerLumineusesAide(r) {
  resetSim();   // valeurs par défaut, vue 3D, options éteintes
  curseurAide('sl-d', r.d);   // d d'abord : il fixe la borne de D
  curseurAide('sl-D', r.D);
  curseurAide('sl-a', r.a);
  curseurAide('sl-b', r.b);
  if (r.lambda) curseurAide('sl-lambda', r.lambda);
  setLightSource(r.source || 'mono');
  while (sim.beamMode !== (r.faisceau || 'off')) cycleBeamMode();
  if (!!sim.showLengths !== !!r.longueurs) toggleLengths();
  if (!!sim.showGraphIntensite !== !!r.graphe) toggleGraphIntensite();
  setView(r.vue || '3d');
  if (r.marche) toggleMarche();   // M au centre : resetSim a coupé l'option
}

const REGLAGES_AIDE = { principe: reglerPrincipeAide, surfaces: reglerSurfacesAide, lumineuses: reglerLumineusesAide };
const NOTES_AIDE = {
  principe: trad('L\'animation repart de zéro, sources aux deux bouts de l\'axe.'),
  surfaces: trad('L\'onde repart de zéro avec ces réglages.'),
  lumineuses: trad('Les réglages en cours sont remplacés.')
};

// Notion : réglages de l'onglet et ce que la fiche annonce (niveaux,
// résumé, paramètres pour lesquels elle a été pensée, mise en place)
function notionAide(d) {
  return {
    id: d.id, idEn: d.idEn, titre: d.titre, niveaux: d.niveaux, resume: d.resume, parametres: d.parametres,
    motsCles: d.motsCles, onglets: [d.onglet], sections: d.sections || [], reglages: d.reglages,
    note: NOTES_AIDE[d.onglet],
    illustrer() { REGLAGES_AIDE[d.onglet](d.r); }
  };
}


// ═══════════════════════════════════════════════════════════════════════
//  Explorer une notion
// ═══════════════════════════════════════════════════════════════════════
const NOTIONS_AIDE = [

  // ── Interférences en 1D ──
  // Le phénomène avant son explication : représentation Particules, le gaz
  // s'agite fortement à certains endroits et reste presque calme à
  // d'autres. λ = 1,00 m : zones bien séparées sur l'axe de 4 m (essais :
  // 0,60 m les resserre, 1,50 m n'en laisse que trois). Amplitudes à 1 :
  // compressions nettement plus serrées qu'à 0,80. Ni cote ni
  // repère. Paramètres dépliée : le sélecteur passe à « Les deux » en un
  // clic pour relier les zones à la courbe de surpression.
  notionAide({
    id: 'ondes-sonores', idEn: 'sound-waves', onglet: 'principe', niveaux: ['terminale'],
    titre: 'Visualiser les interférences de deux ondes sonores',
    r: { repr: 'particules', lambda: 1.00, amplitude: 1, xM: 2.00 },
    sections: ['Paramètres'],
    resume: 'Deux sources face à face, le gaz en représentation Particules.',
    parametres: ['Représentation : « Les deux » ajoute la courbe de surpression au gaz.', 'Longueur d\'onde λ.'],
    reglages: ['Représentation Particules.', 'Longueur d\'onde de 1,00 m, amplitudes de 1 pour les deux sources.', 'Sources aux deux bouts de l\'axe, micro au milieu.', 'Animation à l\'arrêt, prête à être lancée.', 'Section Paramètres dépliée.'],
    motsCles: 'visualiser particules gaz compression detente zones agitees calmes son haut-parleur'
  }),
  // Représentation temporelle, T = 2 ms. Δt = 0 au départ : signaux en
  // phase. Le curseur Δt s'aimante sur les multiples de T/2. Flèches T et
  // Δt, comparaison Δt / T découpée en périodes.
  notionAide({
    id: 'decalage-temporel', idEn: 'time-delay', onglet: 'principe', niveaux: ['terminale'],
    titre: 'Interférences et décalage temporel Δt',
    r: { vue: 'temporelle', T: 2, dt: 0, tempo: { showT: true, showDt: true, showCmp: true } },
    sections: ['Valeurs'],
    resume: 'Représentation temporelle, deux signaux de période 2 ms en phase.',
    parametres: ['Décalage temporel Δt : il s\'aimante sur les multiples de T/2.'],
    reglages: ['Représentation temporelle, période T = 2 ms.', 'Décalage Δt = 0 au départ.', 'Flèches T et Δt affichées, comparaison entre Δt et T.', 'Section Valeurs dépliée.'],
    motsCles: 'decalage temporel retard periode phase opposition de phase k T'
  }),
  // λ = 1,00 m sur l'axe de 4 m : ventres tous les 50 cm, nœuds entre
  // deux. M au milieu (δ = 0) : constructive au départ. Cotes S₁M et
  // S₂M, étiquette δ ; pas de repères des positions remarquables (trop
  // chargé, et ils donnent la réponse aux élèves). L'aimantation
  // cale M sur un ventre ou un nœud quand on le fait glisser. Animation en
  // marche. Valeurs dépliée (δ/λ et conclusion) ; Graphes temporels
  // dépliée, graphes fermés (renfort).
  notionAide({
    id: 'difference-marche-son', idEn: 'path-difference-sound', onglet: 'principe', niveaux: ['terminale'],
    titre: 'Interférences constructives et destructives : différence de marche',
    r: { lambda: 1.00, xM: 2.00, options: { showCotes: true, showDelta: true } },
    sections: ['Paramètres', 'Graphes temporels', 'Valeurs'],
    resume: 'Deux sources face à face, micro M au milieu, S₁M, S₂M et δ affichés.',
    parametres: ['Position du micro M, en le faisant glisser : il s\'aimante sur les positions remarquables.', 'Longueur d\'onde λ.'],
    reglages: ['Longueur d\'onde de 1,00 m : un ventre tous les 50 cm, un nœud entre deux.', 'Sources aux deux bouts de l\'axe, micro au milieu.', 'S₁M, S₂M et δ affichés, interférences non repérées.', 'Animation à l\'arrêt, prête à être lancée.', 'Sections Paramètres, Graphes temporels et Valeurs dépliées, graphes fermés.'],
    motsCles: 'difference de marche delta k lambda constructive destructive ventre noeud micro haut-parleur son'
  }),

  // ── Ondes de surface ──
  // λ = 3 cm, b = 9 cm = 3λ : 7 lignes d'amplitude maximale, assez
  // espacées pour le cadrage de 80 cm. Zones non tracées : Options dépliée
  // pour les afficher ensuite.
  notionAide({
    id: 'ondes-surface', idEn: 'ripple-tank', onglet: 'surfaces', niveaux: ['terminale'],
    titre: 'Interférences de deux ondes à la surface de l\'eau',
    r: { lambda: 3, b: 9 },
    sections: ['Paramètres', 'Options'],
    resume: 'Deux sources synchrones écartées de 3λ.',
    parametres: ['Sources 1 et 2, à allumer ou à éteindre.', 'Écartement des sources b.', 'Longueur d\'onde λ.'],
    reglages: ['Longueur d\'onde de 3 cm, sources écartées de 9 cm.', 'Animation à l\'arrêt, prête à être lancée.', 'Sections Paramètres et Options dépliées, zones d\'interférences non tracées.'],
    motsCles: 'cuve a ondes deux sources synchrones figure d interferences franges hyperboles'
  }),
  // Mêmes λ et b. Sources en phase au départ : figure stable. Paramètres
  // dépliée pour la liste « Sources » ; ses curseurs apparaissent avec leur
  // mode, déjà réglés sur π et sur 1 Hz (la figure défile d'une frange
  // par seconde). Options dépliée pour les zones d'interférences.
  notionAide({
    id: 'conditions-observation', idEn: 'stable-pattern', onglet: 'surfaces', niveaux: ['terminale'],
    titre: 'Conditions d\'observation des interférences',
    r: { lambda: 3, b: 9 },
    sections: ['Paramètres', 'Options'],
    resume: 'Deux sources en phase au départ, à déphaser ou à désaccorder.',
    parametres: ['Liste Sources : en phase, déphasées ou de fréquences différentes.', 'Déphasage Δφ ou écart de fréquence Δf : le curseur apparaît sous la liste.'],
    reglages: ['Longueur d\'onde de 3 cm, sources écartées de 9 cm.', 'Sources en phase au départ.', 'Animation à l\'arrêt, prête à être lancée.', 'Sections Paramètres et Options dépliées, zones d\'interférences non tracées.'],
    motsCles: 'synchrones phase dephasage opposition frequence differentes coherentes conditions observation stable battement'
  }),
  // Mêmes λ et b. Distances au point M en longueurs d'onde : δ se lit
  // directement en multiples de λ. Zones d'interférences non tracées :
  // elles donneraient la réponse aux élèves ; Options reste dépliée pour
  // les afficher ensuite. Valeurs dépliée ; Options dépliée pour le graphe Hauteur(t)
  // en M (renfort, éteint).
  notionAide({
    id: 'difference-marche-surface', idEn: 'path-difference-water', onglet: 'surfaces', niveaux: ['terminale'],
    titre: 'Interférences constructives et destructives : différence de marche',
    r: { lambda: 3, b: 9, dist: 'lambda' },
    sections: ['Options', 'Valeurs'],
    resume: 'Distances au point M en longueurs d\'onde.',
    parametres: ['Position du point M, en le faisant glisser.'],
    reglages: ['Longueur d\'onde de 3 cm, sources écartées de 9 cm.', 'Animation à l\'arrêt, prête à être lancée.', 'Distances S₁M et S₂M en longueurs d\'onde.', 'Zones d\'interférences non tracées, graphe éteint.', 'Sections Options et Valeurs dépliées.'],
    motsCles: 'conditions interferences difference de marche delta k lambda constructive destructive point M distance'
  }),

  // ── Ondes lumineuses ──
  // Vue 3D, faisceau visible : tout le montage, comme la notion 1 de
  // diffraction (la figure de face est l'objet de la notion suivante).
  // a = 50 µm, b = 0,20 mm, D = 3 m : interfrange de 9,5 mm, une dizaine
  // de franges dans la tache centrale de diffraction (7,6 cm). Options
  // dépliée pour changer l'allure du faisceau ou afficher les longueurs.
  notionAide({
    id: 'fentes-young', idEn: 'youngs-double-slit', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Interférences lumineuses : fentes et trous d\'Young',
    r: { d: 0.15, D: 3, a: 50, b: 0.20, lambda: 633, faisceau: 'visible', vue: '3d' },
    sections: ['Paramètres expérimentaux', 'Options'],
    resume: 'Laser rouge, fentes de 50 µm écartées de 0,20 mm, montage en vue 3D.',
    parametres: ['Forme des ouvertures : fentes ou trous d\'Young.', 'Écartement des ouvertures b.', 'Options d\'affichage du faisceau.'],
    reglages: ['Laser de 633 nm, fentes de 50 µm écartées de 0,20 mm.', 'Écran à D = 3,0 m, la plus grande distance du banc.', 'Vue 3D, faisceau visible.', 'Sections Paramètres expérimentaux et Options dépliées.'],
    motsCles: 'fentes trous d young franges brillantes sombres interferences lumiere laser'
  }),
  // Graphe affiché : l'enveloppe (diffraction) et les franges
  // (interférences) s'y distinguent. a = 40 µm, b = 0,30 mm : tache centrale
  // de 9,5 cm et 15 franges de 6,3 mm, deux échelles bien séparées. Il reste
  // de la marge dans les deux sens sur a et sur b.
  notionAide({
    id: 'diffraction-ou-interferences', idEn: 'diffraction-or-interference', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Distinguer diffraction et interférences',
    r: { d: 0.15, D: 3, a: 40, b: 0.30, lambda: 633, vue: 'screen', graphe: true },
    sections: ['Paramètres expérimentaux'],
    resume: 'Figure vue de face et graphe d\'intensité, a et b réglables.',
    parametres: ['Largeur de chaque fente a.', 'Écartement des centres b.'],
    reglages: ['Laser de 633 nm, fentes de 40 µm écartées de 0,30 mm, écran à D = 3,0 m.', 'Vue Écran : la figure de face.', 'Graphe Intensité affiché.', 'Section Paramètres expérimentaux dépliée.'],
    motsCles: 'diffraction interferences distinguer enveloppe franges tache centrale largeur ecartement graphe intensite'
  }),
  // a = 20 µm, le minimum : tache centrale de 19 cm, 19 franges à parcourir
  // avec M (7 avec les 50 µm des autres notions), i = 9,5 mm inchangé.
  // Vue Écran, M au centre de la figure (δ = 0). Le schéma
  // des trajets suit M, qui s'aimante sur les franges. Valeurs dépliée,
  // comme en 1D : δ, δ/λ et la conclusion.
  notionAide({
    id: 'difference-marche-lumiere', idEn: 'path-difference-light', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Interférences constructives et destructives : différence de marche',
    r: { d: 0.15, D: 3, a: 20, b: 0.20, lambda: 633, vue: 'screen', marche: true },
    sections: ['Paramètres expérimentaux', 'Valeurs'],
    resume: 'Point M sur la figure, trajets S₁M et S₂M sur un schéma.',
    parametres: ['Position du point M, en le faisant glisser : il s\'aimante sur les franges.', 'Longueur d\'onde λ.'],
    reglages: ['Laser de 633 nm, fentes de 20 µm écartées de 0,20 mm, écran à D = 3,0 m.', 'Tache centrale de diffraction large de 19 cm : 19 franges brillantes.', 'Vue Écran, point M au centre de la figure.', 'Schéma des trajets affiché, échelle non respectée.', 'Sections Paramètres expérimentaux et Valeurs dépliées.'],
    motsCles: 'difference de marche chemin optique delta trajet S1M S2M constructive destructive frange brillante sombre'
  }),
  // D = 3 m, le maximum du banc : i = 9,5 mm, franges les plus larges ;
  // le prof réduit D pour montrer l'effet. Valeurs
  // dépliée (i = λD/b) ; Options dépliée pour le graphe I(x) (renfort,
  // éteint).
  notionAide({
    id: 'interfrange', idEn: 'fringe-spacing', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Interfrange i = λD / b',
    r: { d: 0.15, D: 3, a: 50, b: 0.20, lambda: 633, vue: 'screen' },
    sections: ['Paramètres expérimentaux', 'Options', 'Valeurs'],
    resume: 'Figure vue de face, interfrange affiché, λ, D et b réglables.',
    parametres: ['Longueur d\'onde λ.', 'Distance fentes-écran D.', 'Écartement des fentes b.'],
    reglages: ['Laser de 633 nm, fentes de 50 µm écartées de 0,20 mm, écran à D = 3,0 m.', 'Vue Écran : la figure de face.', 'Sections Paramètres expérimentaux, Options et Valeurs dépliées, graphe éteint.'],
    motsCles: 'interfrange i lambda D b relation franges mesure'
  }),
  // Lumière blanche, mêmes fentes, D = 3 m : interfrange de 6,3 mm pour le
  // violet à 9,9 mm pour le rouge, franges irisées dès la deuxième. Bouton
  // Décomposer prêt au-dessus de l'écran ; graphe éteint, Options dépliée.
  notionAide({
    id: 'lumiere-blanche', idEn: 'white-light', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Interférences en lumière blanche',
    r: { d: 0.15, D: 3, a: 50, b: 0.20, source: 'blanche', vue: 'screen' },
    sections: ['Options'],
    resume: 'Figure en lumière blanche vue de face, bouton Décomposer prêt.',
    parametres: ['Bouton « Décomposer la figure d\'interférence », au-dessus de l\'écran.', 'Bouton Graphe Intensité, dans la section Options.'],
    reglages: ['Lumière blanche, fentes de 50 µm écartées de 0,20 mm, écran à D = 3,0 m.', 'Vue Écran : la figure de face.', 'Section Options dépliée, graphe éteint.'],
    motsCles: 'lumiere blanche polychromatique irisation couleurs decomposer frange centrale blanche'
  })
];


// ═══════════════════════════════════════════════════════════════════════
//  Mode d'emploi
// ═══════════════════════════════════════════════════════════════════════
const RUBRIQUES_AIDE = [

  // ── Interférences en 1D ──
  {
    id: 'representation-prin', titre: 'Représentation', onglets: ['principe'],
    motsCles: 'spatiale temporelle representation',
    image: 'images/aide/representation-prin.webp',
    html: `
      <p data-fleche="1"><strong>Spatiale</strong> : les deux ondes sonores le long de l'axe, et leur somme. L'animation montre leur propagation.</p>
      <p data-fleche="2"><strong>Temporelle</strong> : les deux signaux reçus en un point, au cours du temps. Les courbes sont figées.</p>
      <p>Chaque représentation garde ses propres réglages.</p>`
  },
  {
    id: 'controles-prin', titre: 'Contrôles', onglets: ['principe'],
    motsCles: 'lancer pause reprendre raz vitesse ralenti',
    image: 'images/aide/controles-prin.webp',
    html: `
      <p data-fleche="1"><strong>Lancer</strong> : les deux ondes partent des sources et se croisent.</p>
      <p data-fleche="2"><strong>Retour au départ</strong> : les positions des sources et du micro sont conservées.</p>
      <p data-fleche="3"><strong>Vitesse d'animation</strong></p>`
  },
  {
    id: 'axe-prin', titre: 'Sources et micro', onglets: ['principe'],
    motsCles: 'deplacer source micro M glisser aimantation clavier fleches',
    image: 'images/aide/axe-prin.webp',
    html: `
      <p data-fleche="1"><strong>Déplacer S₁, S₂ ou le micro M</strong> : les faire glisser le long de l'axe.</p>
      <p><strong>Trouver un ventre ou un nœud</strong> : près d'une position remarquable, l'élément déplacé s'y cale. Garder la touche Alt enfoncée pour l'éviter.</p>
      <p><strong>Au clavier</strong> : cliquer dans l'animation, choisir S₁, M ou S₂ avec les touches 1, 2 et 3, puis le déplacer avec les flèches. Maj donne un pas de 10 cm.</p>`
  },
  {
    id: 'parametres-prin', titre: 'Paramètres', onglets: ['principe'],
    motsCles: 'signal particules representation longueur d onde amplitude source',
    image: 'images/aide/parametres-prin.webp',
    html: `
      <p data-fleche="1"><strong>Signal ou gaz</strong> : le gaz montre les compressions et les détentes.</p>
      <p data-fleche="2"><strong>Longueur d'onde</strong></p>
      <p data-fleche="3"><strong>Amplitudes des deux sources</strong></p>`
  },
  {
    id: 'particules-prin', titre: 'Particules', onglets: ['principe'],
    motsCles: 'particules selectionner suivre paquet gaz ctrl maj',
    image: 'images/aide/particules-prin.webp',
    html: `
      <p data-fleche="1"><strong>Suivre un paquet de particules</strong> : en mode Particules, cliquer sur « Sélectionner des particules », puis dans le gaz.</p>
      <p><strong>En ajouter un autre</strong> : Ctrl+clic.</p>
      <p><strong>En retirer un</strong> : Maj+clic.</p>`
  },
  {
    id: 'graphes-prin', titre: 'Graphes temporels', onglets: ['principe'],
    motsCles: 'graphe y1 y2 somme micro temps fenetre',
    image: 'images/aide/graphes-prin.webp',
    html: `
      <p data-fleche="1"><strong>Signaux reçus par le micro</strong> : ils sont tracés au cours du temps.</p>
      <p><strong>Comparer</strong> : les trois graphes ont la même échelle verticale.</p>
      <p data-fleche="2"><strong>Superposer y₁ et y₂ à la somme</strong></p>
      <p data-fleche="3"><strong>Fermer un graphe</strong></p>`
  },
  {
    id: 'options-prin', titre: 'Options', onglets: ['principe'],
    motsCles: 'enveloppe reperer interferences S1M S2M difference de marche masquer onde micro',
    image: 'images/aide/options-prin.webp',
    html: `
      <p data-fleche="1"><strong>Enveloppe</strong> : elle montre l'amplitude de la somme en chaque point.</p>
      <p data-fleche="2"><strong>Positions constructives et destructives</strong></p>
      <p data-fleche="3"><strong>Distances S₁M et S₂M</strong></p>
      <p data-fleche="4"><strong>Différence de marche</strong> : δ s'affiche sous le micro.</p>
      <p data-fleche="5"><strong>Masquer l'onde au-delà du micro</strong></p>`
  },
  {
    id: 'valeurs-prin', titre: 'Valeurs', onglets: ['principe'],
    motsCles: 'S1M S2M difference de marche delta lambda constructive destructive',
    image: 'images/aide/valeurs-prin.webp',
    html: `
      <p data-fleche="1"><strong>S₁M, S₂M, δ et rapport δ/λ</strong></p>
      <p><strong>Sur l'animation</strong> : tant que la section est dépliée, les valeurs s'affichent aussi au micro.</p>`
  },
  {
    id: 'temporelle-prin', titre: 'Représentation temporelle', onglets: ['principe'],
    motsCles: 'decalage temporel delta t periode T amplitude comparaison fleches',
    image: 'images/aide/temporelle-prin.webp',
    html: `
      <p data-fleche="1"><strong>Décalage Δt du second signal</strong> : à la souris, il se cale sur les multiples de T/2.</p>
      <p data-fleche="2"><strong>Période et amplitudes</strong></p>
      <p data-fleche="3"><strong>Repères T et Δt</strong> : la case « Montrer la comparaison entre Δt et T » découpe Δt en périodes.</p>
      <p data-fleche="4"><strong>Δt, T et rapport Δt/T</strong></p>`
  },

  // ── Ondes de surface ──
  {
    id: 'animation-surf', titre: 'Animation', onglets: ['surfaces'],
    motsCles: 'pause reprendre raz vitesse ralenti zoom molette echelle',
    image: 'images/aide/animation-surf.webp',
    html: `
      <p data-fleche="1"><strong>Pause</strong></p>
      <p data-fleche="2"><strong>Remise à zéro de l'animation</strong> : les réglages sont conservés.</p>
      <p data-fleche="3"><strong>Vitesse d'animation</strong> : aux petites longueurs d'onde, la réduire rend l'animation plus fluide.</p>
      <p data-fleche="4"><strong>Zoom</strong> : la molette zoome aussi sur le bassin. La barre graduée en bas à gauche sert de repère.</p>`
  },
  {
    id: 'parametres-surf', titre: 'Paramètres', onglets: ['surfaces'],
    motsCles: 'source 1 source 2 allumer eteindre longueur d onde ecartement defaut',
    image: 'images/aide/parametres-surf.webp',
    html: `
      <p data-fleche="1"><strong>Allumer ou éteindre une source</strong></p>
      <p data-fleche="2"><strong>Relation entre les sources</strong> : en Déphasées, un curseur Δφ apparaît.</p>
      <p>Avec « De fréquences différentes », un curseur Δf apparaît. La longueur d'onde λ reste celle de la source 1.</p>
      <p data-fleche="3"><strong>Longueur d'onde</strong></p>
      <p data-fleche="4"><strong>Écartement des sources</strong></p>
      <p data-fleche="5"><strong>Réglages de départ</strong></p>`
  },
  {
    id: 'options-surf', titre: 'Options', onglets: ['surfaces'],
    motsCles: 'distance sources zones interferences constructives destructives graphe',
    image: 'images/aide/options-surf.webp',
    html: `
      <p data-fleche="1"><strong>Distances au point M</strong> : chaque clic passe à l'état suivant : non, en centimètres, en longueurs d'onde.</p>
      <p data-fleche="2"><strong>Zones d'interférences</strong> : chaque clic passe à l'état suivant : non, constructives, destructives, les deux.</p>
      <p><strong>Si le bouton des zones est grisé</strong> : les sources ont des fréquences différentes. Les zones n'ont plus de position fixe.</p>
      <p data-fleche="3"><strong>Graphe</strong> : il s'ouvre sous le bassin.</p>`
  },
  {
    id: 'valeurs-surf', titre: 'Valeurs', onglets: ['surfaces'],
    motsCles: 'S1M S2M difference de marche delta valeurs',
    image: 'images/aide/valeurs-surf.webp',
    html: `
      <p data-fleche="1"><strong>S₁M, S₂M et différence de marche δ</strong></p>`
  },
  {
    id: 'bassin-surf', titre: 'Bassin', onglets: ['surfaces'],
    motsCles: 'vue dessus plongeante inclinaison point M axe de coupe glisser',
    image: 'images/aide/bassin-surf.webp',
    html: `
      <p data-fleche="1"><strong>Vue du dessus ou plongeante</strong> : en vue plongeante, un curseur règle l'inclinaison.</p>
      <p data-fleche="2"><strong>Déplacer le point M ou un axe de coupe</strong> : les faire glisser dans le bassin.</p>`
  },
  {
    id: 'graphes-surf', titre: 'Graphes', onglets: ['surfaces'],
    motsCles: 'graphe hauteur temps amplitude x y axe coupe deux graphes',
    image: 'images/aide/graphes-surf.webp',
    html: `
      <p data-fleche="1"><strong>Un ou deux graphes</strong></p>
      <p data-fleche="2"><strong>Choix du graphe</strong></p>
      <p><strong>Hauteur(t)</strong> : la hauteur de l'eau au point M, au cours du temps.</p>
      <p><strong>Amplitude(y) et Amplitude(x)</strong> : l'amplitude le long de l'axe de coupe vertical ou horizontal.</p>
      <p data-fleche="3"><strong>Agrandir le graphe</strong> : faire glisser la barre de séparation.</p>`
  },

  // ── Ondes lumineuses ──
  {
    id: 'parametres-lum', titre: 'Paramètres expérimentaux', onglets: ['lumineuses'],
    motsCles: 'source monochromatique lumiere blanche longueur d onde fentes trous largeur ecartement distance ecran laser defaut',
    image: 'images/aide/parametres-lum.webp',
    html: `
      <p data-fleche="1"><strong>Source</strong> : la longueur d'onde ne se règle qu'en monochromatique.</p>
      <p data-fleche="2"><strong>Fentes ou trous d'Young</strong></p>
      <p data-fleche="3"><strong>Largeur a et écartement b</strong> : b sépare les centres des ouvertures.</p>
      <p data-fleche="4"><strong>Distance fentes-écran D</strong></p>
      <p data-fleche="5"><strong>Distance laser-fentes d</strong> : le banc a une longueur fixe : plus d est grand, plus D est limité.</p>
      <p data-fleche="6"><strong>Réglages de départ</strong></p>`
  },
  {
    id: 'options-lum', titre: 'Options', onglets: ['lumineuses'],
    motsCles: 'faisceau laser visible angle diffraction longueurs fleches graphe intensite',
    image: 'images/aide/options-lum.webp',
    html: `
      <p data-fleche="1"><strong>Faisceau lumineux</strong> : chaque clic passe à l'état suivant : non visible, laser seul, visible.</p>
      <p data-fleche="2"><strong>Angle de diffraction</strong> : des rayons vont des fentes aux bords de la tache centrale de diffraction.</p>
      <p data-fleche="3"><strong>Longueurs du montage</strong></p>
      <p data-fleche="4"><strong>Graphe de l'intensité</strong></p>`
  },
  {
    id: 'valeurs-lum', titre: 'Valeurs', onglets: ['lumineuses'],
    motsCles: 'interfrange angle theta largeur enveloppe valeurs lecture',
    image: 'images/aide/valeurs-lum.webp',
    html: `
      <p data-fleche="1"><strong>Interfrange, angle de diffraction et largeur de la tache centrale</strong></p>
      <p><strong>Au point M</strong> : x, δ et δ/λ s'ajoutent quand la différence de marche est affichée.</p>
      <p><strong>En lumière blanche</strong> : chaque couleur a sa ligne.</p>`
  },
  {
    id: 'vue-3d', titre: 'Vue 3D', onglets: ['lumineuses'],
    motsCles: 'vue scene 3d souris tourner zoom molette deplacer camera',
    image: 'images/aide/vue-3d.webp',
    html: `
      <p data-fleche="1"><strong>Vue 3D</strong></p>
      <p data-fleche="2"><strong>Tourner autour du montage</strong> : cliquer-glisser dans la scène.</p>
      <p><strong>Zoomer</strong> : tourner la molette. La vue se rapproche de la partie du montage placée sous la souris.</p>
      <p><strong>Déplacer la vue</strong> : cliquer-glisser avec le bouton droit.</p>
      <p><strong>Retrouver la vue de départ</strong> : cliquer sur Par défaut, dans la section Paramètres expérimentaux. Les réglages reviennent aussi à leur valeur de départ.</p>`
  },
  {
    id: 'vue-dessus', titre: 'Vue Dessus', onglets: ['lumineuses'],
    motsCles: 'vue scene dessus echelle angle adapter agrandir largeur table',
    image: ['images/aide/vue-dessus.webp', 'images/aide/vue-dessus-echelle.webp'],
    html: `
      <p data-fleche="1"><strong>Vue de dessus</strong> : la table entière est visible, du laser à gauche jusqu'à l'écran à droite.</p>
      <p><strong>Souris et molette</strong> : elles n'agissent pas dans cette vue. Le cadrage est fixe.</p>
      <p data-fleche="2"><strong>Agrandir l'angle de diffraction</strong> : ce bouton n'existe que dans cette vue. Un second clic revient à l'échelle réelle.</p>
      <hr>
      <p data-fleche="3"><strong>Vue agrandie</strong> : la scène est étirée en largeur seulement. Les distances d et D ne changent pas.</p>
      <p>Changer de vue rétablit aussi l'échelle réelle.</p>
      <p data-fleche="4"><strong>Repères</strong> : ils s'affichent depuis la section Options, avec Tracer l'angle de diffraction et Afficher les longueurs.</p>`
  },
  {
    id: 'vue-profil', titre: 'Vue Profil', onglets: ['lumineuses'],
    motsCles: 'vue scene profil cote distances',
    image: 'images/aide/vue-profil.webp',
    html: `
      <p data-fleche="1"><strong>Vue de profil</strong> : le montage est vu de côté, à hauteur de table.</p>
      <p><strong>Souris et molette</strong> : elles n'agissent pas dans cette vue. Le cadrage est fixe.</p>
      <p data-fleche="2"><strong>Distances d et D</strong> : elles s'affichent avec Afficher les longueurs, dans la section Options.</p>`
  },
  {
    id: 'vue-ecran', titre: 'Vue Écran', onglets: ['lumineuses'],
    motsCles: 'vue scene ecran face zoom molette figure graphe difference de marche delta trajets point m schema franges',
    image: ['images/aide/vue-ecran.webp', 'images/aide/vue-ecran-marche.webp'],
    html: `
      <p data-fleche="1"><strong>Vue de l'écran</strong> : seul l'écran reste visible, vu de face.</p>
      <p data-fleche="2"><strong>Zoomer</strong> : tourner la molette sur la figure. Le zoom va jusqu'à ×15 et reste centré sur l'écran.</p>
      <p data-fleche="3"><strong>Graphe de l'intensité</strong> : il s'affiche depuis la section Options. Il garde le même axe horizontal que la figure, même après un zoom.</p>
      <p data-fleche="4"><strong>Différence de marche</strong> : ce bouton n'apparaît qu'en monochromatique.</p>
      <hr>
      <p data-fleche="5"><strong>Déplacer le point M</strong> : le faire glisser sur la figure. Près d'une frange, il s'y cale. Garder la touche Alt enfoncée pour l'éviter.</p>
      <p data-fleche="6"><strong>Trajets S₁M et S₂M</strong> : le schéma se met à jour avec M.</p>
      <p>La section Valeurs donne alors la position x, δ et δ/λ.</p>
      <p data-fleche="7"><strong>Masquer la différence de marche</strong></p>`
  },
  {
    id: 'decomposer', titre: 'Décomposer la figure', onglets: ['lumineuses'],
    motsCles: 'lumiere blanche couleurs decomposer separer recomposer spectre violet rouge irisation',
    image: ['images/aide/decomposer-avant.webp', 'images/aide/decomposer-apres.webp'],
    html: `
      <p data-fleche="1"><strong>Se placer en vue Écran</strong> : choisir Lumière blanche dans la section Paramètres expérimentaux, puis cliquer sur Écran.</p>
      <p data-fleche="2"><strong>Séparer les couleurs</strong> : ce bouton n'apparaît qu'en lumière blanche.</p>
      <hr>
      <p data-fleche="3"><strong>Figure de chaque couleur</strong> : chacune est celle que donnerait cette couleur seule, du violet en haut au rouge en bas.</p>
      <p><strong>Comparer les figures</strong> : les couleurs ne se déplacent que verticalement. Leurs franges se comparent donc directement, d'une ligne à l'autre.</p>
      <p><strong>Agrandir la figure</strong> : tourner la molette sur l'écran.</p>
      <p><strong>Recomposer la lumière blanche</strong> : un second clic, un changement de vue ou de source la recompose.</p>`
  },
  {
    id: 'graphe-lum', titre: 'Graphe Intensité', onglets: ['lumineuses'],
    motsCles: 'graphe intensite I(x) epingler point lien figure maxima minima couleurs legende',
    image: 'images/aide/graphe-lum.webp',
    html: `
      <p data-fleche="1"><strong>Point le plus proche de la souris</strong></p>
      <p data-fleche="2"><strong>Épingler un point</strong> : cliquer sur Épingler, puis sur la courbe. Recliquer sur l'épingle la retire.</p>
      <p data-fleche="3"><strong>Lien avec la figure</strong> : des pointillés relient maxima et minima à l'écran. Ce bouton existe en vue Écran et en monochromatique.</p>
      <p><strong>En lumière blanche</strong> : la légende du graphe permet de choisir les couleurs affichées.</p>
      <p data-fleche="4"><strong>Agrandir le graphe</strong> : faire glisser la barre de séparation.</p>`
  }
];


Aide.init({
  titre: onglet => ({ principe: trad('Interférences en 1D'), surfaces: trad('Interférences des ondes de surface'), lumineuses: trad('Interférences lumineuses') })[onglet],
  onglet: ongletAide,
  // Animés : le 1D en représentation spatiale et le bassin ; la scène
  // lumineuse et la représentation temporelle sont fixes
  pause: {
    enPause: () => {
      const o = ongletAide();
      if (o === 'principe') return simPrin.vue === 'temporelle' || simPrin.paused;
      if (o === 'surfaces') return simSurf.paused;
      return true;
    },
    basculer: () => {
      if (ongletAide() === 'principe') togglePausePrincipe(); else togglePauseSurfaces();
    }
  },
  ouvrirOnglet: o => setMainTab(o),
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

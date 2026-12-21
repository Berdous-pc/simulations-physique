// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  Une aide PAR ONGLET (Ondes lumineuses, Ondes de surface) : chaque
//  notion et chaque rubrique porte la liste des onglets où elle apparaît.
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion repart des réglages par défaut de l'onglet, puis choisit les
//    valeurs qui rendent la notion la plus visible en classe. Lumière :
//    D le plus grand possible (d au minimum) dès que la notion ne porte pas
//    sur D lui-même. Sont dépliées les sections des paramètres à faire
//    varier, celle d'un graphe qui renforce la notion (graphe éteint), et
//    Valeurs quand la valeur lue fait partie de la démonstration.
//  - RUBRIQUES : le mode d'emploi, pour tous, une rubrique par section du
//    panneau ou par zone de la scène, écrite « But : phrases courtes ».
//
//  Chargé après ui.js et avant sections-repliables.js.
// ═══════════════════════════════════════════════════════════════════════

// Onglet affiché (pas de variable d'état dans ui.js : on lit le bouton)
function ongletAide() {
  return document.getElementById('tab-surfaces').classList.contains('active') ? 'surfaces' : 'lumineuses';
}

// Curseur : nouvelle valeur, puis son gestionnaire oninput
function curseurAide(id, v) {
  const el = document.getElementById(id);
  el.value = v;
  el.dispatchEvent(new Event('input'));
}

// ── Ondes lumineuses ──
// r : { source: 'mono' | 'blanche', lambda (nm), a (µm), d, D (m),
//       faisceau: 'off' | 'laserOnly' | 'visible', vue: '3d' | 'top' |
//       'side' | 'screen', echelle (vue Dessus), angle, longueurs, graphe }
function reglerLumineusesAide(r) {
  resetSim();   // valeurs par défaut, vue 3D, options éteintes
  curseurAide('sl-d', r.d);   // d d'abord : il fixe la borne de D
  curseurAide('sl-D', r.D);
  curseurAide('sl-a', r.a);
  if (r.lambda) curseurAide('sl-lambda', r.lambda);
  setLightSource(r.source || 'mono');
  while (sim.beamMode !== (r.faisceau || 'off')) cycleBeamMode();
  if (!!sim.showRays !== !!r.angle) toggleRays();
  if (!!sim.showLengths !== !!r.longueurs) toggleLengths();
  if (!!sim.showGraphIntensite !== !!r.graphe) toggleGraphIntensite();
  setView(r.vue || '3d');
  if (!!sim.echelleAngleTop !== !!r.echelle) toggleEchelleAngle();
}

// ── Ondes de surface ──
// r : { lambda (cm), a (cm), angle, graphe }
function reglerSurfacesAide(r) {
  resetSurfaces();   // λ, a, cadrage, graphe et angle par défaut, animation relancée
  curseurAide('sl-speed-surf', 3);
  curseurAide('sl-lambda-surf', r.lambda);
  curseurAide('sl-a-surf', r.a);
  if (!!simSurf.showAngle !== !!r.angle) toggleSurfAngle();
  if (!!simSurf.showGraph !== !!r.graphe) toggleGraphSurf();
}

// Notion : réglages de l'onglet et ce que la fiche annonce (niveaux,
// résumé, paramètres pour lesquels elle a été pensée, mise en place)
function notionAide(d) {
  const lum = d.onglet === 'lumineuses';
  return {
    id: d.id, titre: d.titre, niveaux: d.niveaux, resume: d.resume, parametres: d.parametres,
    motsCles: d.motsCles, onglets: [d.onglet], sections: d.sections || [], reglages: d.reglages,
    note: lum ? 'Les réglages en cours sont remplacés.' : 'L\'onde repart de zéro avec ces réglages.',
    illustrer() { if (lum) reglerLumineusesAide(d.r); else reglerSurfacesAide(d.r); }
  };
}


// ═══════════════════════════════════════════════════════════════════════
//  Explorer une notion
// ═══════════════════════════════════════════════════════════════════════
const NOTIONS_AIDE = [

  // ── Ondes lumineuses ──
  // Vue Écran : la figure de face, étalée perpendiculairement à la fente.
  // (En vue 3D, à D = 3 m, l'écran est trop loin pour voir la figure.)
  // D = 3 m (banc entier) et a = 80 µm : tache centrale de 4,7 cm, que
  // la réduction de a élargit nettement.
  notionAide({
    id: 'diffraction-lumiere', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Diffraction de la lumière par une fente',
    r: { d: 0.15, D: 3, a: 80, lambda: 633, vue: 'screen' },
    sections: ['Paramètres expérimentaux'],
    resume: 'Laser rouge, fente de 80 µm, figure vue de face.',
    parametres: ['Largeur de la fente a.'],
    reglages: ['Laser de 633 nm, fente verticale de 80 µm.', 'Écran à D = 3,0 m, la plus grande distance du banc.', 'Vue Écran : la figure de face.', 'Section Paramètres expérimentaux dépliée.'],
    motsCles: 'diffraction lumiere fente laser tache centrale ouverture'
  }),
  // Vue Dessus avec l'échelle adaptée à l'angle : θ devient visible ;
  // rayons vers les premiers minima ; valeur de θ = λ/a dans Valeurs.
  notionAide({
    id: 'ecart-angulaire', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Écart angulaire de diffraction θ = λ / a',
    r: { d: 0.15, D: 3, a: 80, lambda: 633, faisceau: 'visible', vue: 'top', echelle: true, angle: true },
    sections: ['Paramètres expérimentaux', 'Valeurs'],
    resume: 'Vue de dessus, angle de diffraction tracé, valeur de θ affichée.',
    parametres: ['Largeur de la fente a.', 'Longueur d\'onde λ.'],
    reglages: ['Laser de 633 nm, fente de 80 µm, écran à D = 3,0 m.', 'Vue de dessus, échelle adaptée à l\'angle.', 'Angle de diffraction tracé, faisceau visible.', 'Sections Paramètres expérimentaux et Valeurs dépliées.'],
    motsCles: 'ecart angulaire angle theta lambda a relation demi angle'
  }),
  // Vue de dessus, échelle adaptée : D, L et l'angle θ forment le
  // triangle de la tangente. D = 2 m au départ pour pouvoir l'augmenter
  // ou le diminuer ; d = 0,15 m pour aller jusqu'à 3 m.
  notionAide({
    id: 'relation-L-D', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Démonstration de la relation θ = L / 2D',
    r: { d: 0.15, D: 2, a: 80, lambda: 633, faisceau: 'visible', vue: 'top', echelle: true, angle: true, longueurs: true },
    sections: ['Paramètres expérimentaux', 'Valeurs'],
    resume: 'Vue de dessus, angle θ tracé, longueurs D et L affichées.',
    parametres: ['Distance fente-écran D.', 'Largeur de la fente a.'],
    reglages: ['Laser de 633 nm, fente de 80 µm, écran à D = 2,0 m.', 'Vue de dessus, échelle adaptée à l\'angle.', 'Angle de diffraction tracé, longueurs d, D et L affichées.', 'Sections Paramètres expérimentaux et Valeurs dépliées.'],
    motsCles: 'tangente tan theta L 2D largeur tache centrale approximation petits angles demonstration'
  }),
  // Vue Écran, a = 50 µm et D = 3 m : tache de 7,6 cm à 633 nm, plusieurs
  // taches secondaires de chaque côté ; elle passe à 4,8 cm à 400 nm.
  notionAide({
    id: 'influence-lambda', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Influence de la longueur d\'onde sur la diffraction',
    r: { d: 0.15, D: 3, a: 50, lambda: 633, vue: 'screen' },
    sections: ['Paramètres expérimentaux'],
    resume: 'Figure de diffraction vue de face, longueur d\'onde réglable.',
    parametres: ['Longueur d\'onde λ.'],
    reglages: ['Laser de 633 nm, fente de 50 µm, écran à D = 3,0 m.', 'Vue Écran : la figure de face.', 'Section Paramètres expérimentaux dépliée.'],
    motsCles: 'longueur d onde couleur laser tache centrale largeur lambda'
  }),
  // Lumière blanche, vue Écran, a = 50 µm, D = 3 m : tache de 5,0 cm pour
  // le violet à 7,9 cm pour le rouge, bords irisés bien visibles. Le bouton
  // Décomposer est prêt au-dessus de l'écran. Graphe éteint, Options
  // dépliée pour l'afficher ensuite.
  notionAide({
    id: 'lumiere-blanche', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Diffraction en lumière blanche',
    r: { d: 0.15, D: 3, a: 50, source: 'blanche', vue: 'screen' },
    sections: ['Options'],
    resume: 'Figure en lumière blanche vue de face, bouton Décomposer prêt.',
    parametres: ['Bouton « Décomposer la figure de diffraction », au-dessus de l\'écran.', 'Bouton Graphe Intensité, dans la section Options.'],
    reglages: ['Lumière blanche, fente de 50 µm, écran à D = 3,0 m.', 'Vue Écran : la figure de face.', 'Section Options dépliée, graphe éteint.'],
    motsCles: 'lumiere blanche polychromatique irisation couleurs decomposer spectre'
  }),

  // ── Ondes de surface ──
  // λ = a = 4 cm : l'onde ressort presque circulaire de l'ouverture.
  notionAide({
    id: 'diffraction-surface', onglet: 'surfaces', niveaux: ['terminale'],
    titre: 'Diffraction d\'une onde à la surface de l\'eau',
    r: { lambda: 4, a: 4 },
    sections: ['Paramètres', 'Options'],
    resume: 'Ouverture de la taille de la longueur d\'onde : λ = a = 4 cm.',
    parametres: ['Largeur de l\'ouverture a.'],
    reglages: ['Longueur d\'onde de 4 cm, ouverture de 4 cm.', 'Sections Paramètres et Options dépliées, graphe éteint.'],
    motsCles: 'diffraction onde mecanique cuve a ondes ouverture vagues'
  }),
  // λ = 3 cm, a = 6 cm : sin θ = 0,5, θ = 30°, bien lisible sur le bassin.
  notionAide({
    id: 'ecart-angulaire-surface', onglet: 'surfaces', niveaux: ['terminale'],
    titre: 'Écart angulaire et rapport λ / a',
    r: { lambda: 3, a: 6, angle: true },
    sections: ['Paramètres', 'Options', 'Valeurs'],
    resume: 'Angle de diffraction tracé, θ = 30° au départ.',
    parametres: ['Largeur de l\'ouverture a.', 'Longueur d\'onde λ.'],
    reglages: ['Longueur d\'onde de 3 cm, ouverture de 6 cm : sin θ = 0,5.', 'Angle de diffraction tracé.', 'Sections Paramètres, Options et Valeurs dépliées, graphe éteint.'],
    motsCles: 'ecart angulaire angle theta rapport lambda a'
  })
];


// ═══════════════════════════════════════════════════════════════════════
//  Mode d'emploi
// ═══════════════════════════════════════════════════════════════════════
const RUBRIQUES_AIDE = [

  // ── Ondes lumineuses ──
  {
    id: 'parametres-lum', titre: 'Paramètres expérimentaux', onglets: ['lumineuses'],
    motsCles: 'source monochromatique lumiere blanche longueur d onde fente forme ouverture distance ecran laser defaut',
    html: `
      <p><strong>Choisir la source</strong> : cliquer sur Monochromatique ou sur Lumière blanche. La longueur d'onde ne se règle qu'en monochromatique.</p>
      <p><strong>Changer l'ouverture</strong> : choisir sa forme dans la liste, puis régler sa taille a avec le curseur.</p>
      <p><strong>Déplacer l'écran</strong> : régler D, la distance fente-écran.</p>
      <p><strong>Déplacer la fente</strong> : régler d, la distance laser-fente. Le banc a une longueur fixe : plus d est grand, plus D est limité.</p>
      <p><strong>Tout remettre à zéro</strong> : cliquer sur Par défaut.</p>`
  },
  {
    id: 'options-lum', titre: 'Options', onglets: ['lumineuses'],
    motsCles: 'faisceau laser visible angle diffraction longueurs fleches graphe intensite',
    html: `
      <p><strong>Montrer le faisceau</strong> : cliquer sur Faisceau lumineux. Chaque clic passe à l'état suivant : non visible, laser seul, visible.</p>
      <p><strong>Tracer l'angle de diffraction</strong> : cliquer sur le bouton du même nom. Des rayons vont de la fente aux premiers minima de l'écran.</p>
      <p><strong>Afficher les longueurs</strong> : cliquer sur le bouton du même nom. Des flèches donnent d, D et la largeur L de la tache centrale.</p>
      <p><strong>Afficher le graphe</strong> : cliquer sur Graphe Intensité. Le graphe I(x) apparaît sous la scène.</p>`
  },
  {
    id: 'valeurs-lum', titre: 'Valeurs', onglets: ['lumineuses'],
    motsCles: 'angle theta largeur tache centrale valeurs lecture',
    html: `
      <p><strong>Lire l'angle et la tache</strong> : déplier la section Valeurs. Elle donne l'angle de diffraction θ et la largeur de la tache centrale.</p>
      <p><strong>En lumière blanche</strong> : chaque couleur a sa ligne.</p>`
  },
  {
    id: 'scene-lum', titre: 'Vues de la scène', onglets: ['lumineuses'],
    motsCles: 'vue 3d dessus profil ecran souris tourner zoom molette decomposer echelle angle',
    html: `
      <p><strong>Tourner autour du montage</strong> : cliquer-glisser dans la scène, en vue 3D.</p>
      <p><strong>Zoomer</strong> : utiliser la molette.</p>
      <p><strong>Changer de point de vue</strong> : cliquer sur Vue 3D, Dessus, Profil ou Écran, en haut de la scène.</p>
      <p><strong>Voir l'angle de diffraction</strong> : en vue Dessus, cliquer sur « Adapter l'échelle à l'angle de diffraction ». L'angle est agrandi pour devenir visible.</p>
      <p><strong>Séparer les couleurs</strong> : en lumière blanche et en vue Écran, cliquer sur « Décomposer la figure de diffraction ». Chaque couleur se décale avec sa propre figure.</p>`
  },
  {
    id: 'graphe-lum', titre: 'Graphe Intensité', onglets: ['lumineuses'],
    motsCles: 'graphe intensite I(x) epingler point lien figure maxima minima couleurs legende',
    html: `
      <p><strong>Lire un point</strong> : survoler la courbe. Le point le plus proche s'affiche.</p>
      <p><strong>Garder un point</strong> : cliquer sur Épingler, puis sur la courbe. Recliquer sur l'épingle la retire.</p>
      <p><strong>Relier le graphe à l'écran</strong> : en vue Écran et en monochromatique, cliquer sur Lien figure. Des pointillés relient maxima et minima à la figure.</p>
      <p><strong>En lumière blanche</strong> : cocher ou décocher les couleurs dans la légende du graphe.</p>
      <p><strong>Agrandir le graphe</strong> : faire glisser la barre entre la scène et le graphe.</p>`
  },

  // ── Ondes de surface ──
  {
    id: 'animation-surf', titre: 'Animation', onglets: ['surfaces'],
    motsCles: 'pause reprendre raz vitesse ralenti zoom',
    html: `
      <p><strong>Mettre en pause</strong> : cliquer sur Pause. Le bouton Reprendre relance l'animation.</p>
      <p><strong>Repartir de zéro</strong> : cliquer sur RAZ. Les réglages sont conservés.</p>
      <p><strong>Ralentir l'animation</strong> : déplacer le curseur Vitesse, de ×1 à ×0,1.</p>
      <p><strong>Zoomer</strong> : déplacer le curseur Zoom, ou utiliser la molette sur le bassin. La barre graduée en bas à gauche sert de repère.</p>`
  },
  {
    id: 'parametres-surf', titre: 'Paramètres', onglets: ['surfaces'],
    motsCles: 'longueur d onde ouverture largeur defaut',
    html: `
      <p><strong>Changer la longueur d'onde</strong> : déplacer le curseur λ.</p>
      <p><strong>Changer l'ouverture</strong> : déplacer le curseur a.</p>
      <p><strong>Tout remettre à zéro</strong> : cliquer sur Par défaut.</p>`
  },
  {
    id: 'options-surf', titre: 'Options', onglets: ['surfaces'],
    motsCles: 'angle diffraction graphe afficher avertissement',
    html: `
      <p><strong>Tracer l'angle de diffraction</strong> : cliquer sur le bouton du même nom. Les deux directions du premier minimum apparaissent.</p>
      <p><strong>Si un message s'affiche</strong> : l'angle est trop petit pour se voir dans le bassin. Dézoomer peut suffire.</p>
      <p><strong>Afficher le graphe</strong> : cliquer sur Afficher graphe. Il apparaît sous le bassin.</p>`
  },
  {
    id: 'valeurs-surf', titre: 'Valeurs', onglets: ['surfaces'],
    motsCles: 'rapport lambda a angle theta valeurs lecture',
    html: `
      <p><strong>Lire les valeurs</strong> : déplier la section Valeurs. Elle donne le rapport λ/a et l'angle de diffraction θ.</p>`
  },
  {
    id: 'graphes-surf', titre: 'Graphes et point M', onglets: ['surfaces'],
    motsCles: 'graphe hauteur temps amplitude y point M axe coupe deux graphes',
    html: `
      <p><strong>Choisir le graphe</strong> : cliquer sur Hauteur(t) ou Amplitude(y), au-dessus du graphe.</p>
      <p><strong>Voir les deux graphes</strong> : cliquer sur « 1 graphe ». Le bouton passe à « 2 graphes ».</p>
      <p><strong>Hauteur(t)</strong> : la hauteur de l'eau au point M, au cours du temps.</p>
      <p><strong>Amplitude(y)</strong> : l'amplitude des vagues le long de l'axe de coupe vertical.</p>
      <p><strong>Déplacer le point M ou l'axe</strong> : les faire glisser dans le bassin.</p>
      <p><strong>Agrandir le graphe</strong> : faire glisser la barre entre le bassin et le graphe.</p>`
  }
];


Aide.init({
  titre: onglet => ({ lumineuses: 'Diffraction de la lumière', surfaces: 'Diffraction des ondes de surface' })[onglet],
  onglet: ongletAide,
  // Seul le bassin est animé ; la scène lumineuse est fixe
  pause: {
    enPause: () => ongletAide() === 'lumineuses' || simSurf.paused,
    basculer: () => togglePauseSurfaces()
  },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

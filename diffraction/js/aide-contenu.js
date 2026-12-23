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
//       'side' | 'screen', echelle (vue Dessus), angle, longueurs, graphe,
//       forme (clé de MASK_SHAPES, fente verticale par défaut) }
function reglerLumineusesAide(r) {
  resetSim();   // valeurs par défaut, vue 3D, options éteintes
  curseurAide('sl-d', r.d);   // d d'abord : il fixe la borne de D
  curseurAide('sl-D', r.D);
  if (r.forme) updateMaskShape(r.forme);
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
  resetSurfaces();   // λ, a, cadrage, graphe et angle par défaut
  if (!simSurf.paused) togglePauseSurfaces();   // à l'arrêt à t = 0 : le prof lance l'animation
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
    id: d.id, idEn: d.idEn, titre: d.titre, niveaux: d.niveaux, resume: d.resume, parametres: d.parametres,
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
  // Vue 3D, faisceau visible : tout le montage, et le faisceau qui s'ouvre
  // après la fente. D = 3 m (banc entier) et a = 80 µm : tache centrale
  // de 4,7 cm. Options dépliée pour changer l'allure du faisceau ou
  // afficher les longueurs.
  notionAide({
    id: 'diffraction-lumiere', idEn: 'single-slit', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Diffraction de la lumière par une fente',
    r: { d: 0.15, D: 3, a: 80, lambda: 633, faisceau: 'visible', vue: '3d' },
    sections: ['Paramètres expérimentaux', 'Options'],
    resume: 'Laser rouge, fente de 80 µm, montage en vue 3D, faisceau visible.',
    parametres: ['Largeur de la fente a.', 'Options d\'affichage du faisceau.'],
    reglages: ['Laser de 633 nm, fente verticale de 80 µm.', 'Écran à D = 3,0 m, la plus grande distance du banc.', 'Vue 3D, faisceau visible.', 'Sections Paramètres expérimentaux et Options dépliées.'],
    motsCles: 'diffraction lumiere fente laser tache centrale ouverture'
  }),
  // Trou circulaire au départ : figure à deux dimensions, nettement
  // différente de celle de la fente (notion précédente). a = 50 µm et D = 3 m
  // conviennent aux cinq formes : tache et premiers anneaux ou lobes tiennent
  // sur l'écran. Le fil donne la figure de la fente de même largeur.
  notionAide({
    id: 'formes-ouverture', idEn: 'aperture-shapes', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Diffraction par différentes ouvertures',
    r: { d: 0.15, D: 3, a: 50, lambda: 633, forme: 'cercle', vue: 'screen' },
    sections: ['Paramètres expérimentaux'],
    resume: 'Trou circulaire au départ, figure vue de face, forme de l\'ouverture au choix.',
    parametres: ['Forme de l\'ouverture : fente verticale ou horizontale, trou carré ou circulaire, fil.'],
    reglages: ['Laser de 633 nm, trou circulaire de 50 µm de rayon.', 'Écran à D = 3,0 m, la plus grande distance du banc.', 'Vue Écran : la figure de face.', 'Section Paramètres expérimentaux dépliée.'],
    motsCles: 'forme ouverture trou circulaire carre fente horizontale verticale fil cheveu diametre tache anneaux airy'
  }),
  // Vue Écran, a = 50 µm et D = 3 m : tache de 7,6 cm à 633 nm, plusieurs
  // taches secondaires de chaque côté ; elle passe à 4,8 cm à 400 nm.
  notionAide({
    id: 'longueur-onde-et-ouverture', idEn: 'wavelength-and-aperture', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Influence de la longueur d\'onde et de la taille de l\'ouverture',
    r: { d: 0.15, D: 3, a: 50, lambda: 633, vue: 'screen' },
    sections: ['Paramètres expérimentaux'],
    resume: 'Figure de diffraction vue de face, longueur d\'onde et largeur de la fente réglables.',
    parametres: ['Longueur d\'onde λ.', 'Largeur de la fente a.'],
    reglages: ['Laser de 633 nm, fente de 50 µm, écran à D = 3,0 m.', 'Vue Écran : la figure de face.', 'Section Paramètres expérimentaux dépliée.'],
    motsCles: 'longueur d onde couleur laser tache centrale largeur lambda taille ouverture fente a'
  }),
  // Vue Dessus, échelle adaptée à l'angle : la fente, l'axe et l'écran
  // forment le triangle rectangle de la tangente (côtés D et L/2, angle θ
  // sur la fente). Rayons vers les premiers minima, flèches D et L, θ = λ/a
  // dans Valeurs : L/2D = 3,17 / 400 = 0,0079 rad = θ. D = 2 m au départ
  // (et non 3 m) : D est ici un paramètre, à augmenter ou diminuer ;
  // d = 0,15 m permet d'aller jusqu'à 3 m.
  notionAide({
    id: 'ecart-angulaire', idEn: 'diffraction-angle', onglet: 'lumineuses', niveaux: ['terminale'],
    titre: 'Écart angulaire : θ = λ / a et θ = L / 2D',
    r: { d: 0.15, D: 2, a: 80, lambda: 633, faisceau: 'visible', vue: 'top', echelle: true, angle: true, longueurs: true },
    sections: ['Paramètres expérimentaux', 'Valeurs'],
    resume: 'Vue de dessus, angle θ tracé, longueurs D et L affichées.',
    parametres: ['Largeur de la fente a et longueur d\'onde λ, pour θ = λ / a.', 'Distance fente-écran D, pour θ = L / 2D.'],
    reglages: ['Laser de 633 nm, fente de 80 µm, écran à D = 2,0 m.', 'Vue de dessus, échelle adaptée à l\'angle.', 'Angle de diffraction tracé, longueurs d, D et L affichées.', 'Sections Paramètres expérimentaux et Valeurs dépliées.'],
    motsCles: 'ecart angulaire angle theta lambda a tangente tan L 2D largeur tache centrale petits angles demonstration relation'
  }),
  // Lumière blanche, vue Écran, a = 50 µm, D = 3 m : tache de 5,0 cm pour
  // le violet à 7,9 cm pour le rouge, bords irisés bien visibles. Le bouton
  // Décomposer est prêt au-dessus de l'écran. Graphe éteint, Options
  // dépliée pour l'afficher ensuite.
  notionAide({
    id: 'lumiere-blanche', idEn: 'white-light', onglet: 'lumineuses', niveaux: ['terminale'],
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
    id: 'conditions-diffraction-surface', idEn: 'water-wave-diffraction', onglet: 'surfaces', niveaux: ['terminale'],
    titre: 'Conditions d\'observation de la diffraction à la surface de l\'eau',
    r: { lambda: 4, a: 4 },
    sections: ['Paramètres', 'Options'],
    resume: 'Ouverture de la taille de la longueur d\'onde : λ = a = 4 cm.',
    parametres: ['Largeur de l\'ouverture a.'],
    reglages: ['Longueur d\'onde de 4 cm, ouverture de 4 cm.', 'Animation à l\'arrêt, prête à être lancée.', 'Sections Paramètres et Options dépliées, graphe éteint.'],
    motsCles: 'diffraction conditions observation onde mecanique cuve a ondes ouverture vagues'
  }),
  // λ = 3 cm, a = 6 cm : sin θ = 0,5, θ = 30°, bien lisible sur le bassin.
  notionAide({
    id: 'ecart-angulaire-surface', idEn: 'diffraction-angle-water', onglet: 'surfaces', niveaux: ['terminale'],
    titre: 'Écart angulaire et rapport λ / a',
    r: { lambda: 3, a: 6, angle: true },
    sections: ['Paramètres', 'Options', 'Valeurs'],
    resume: 'Angle de diffraction tracé, θ = 30° au départ.',
    parametres: ['Largeur de l\'ouverture a.', 'Longueur d\'onde λ.'],
    reglages: ['Longueur d\'onde de 3 cm, ouverture de 6 cm : sin θ = 0,5.', 'Animation à l\'arrêt, prête à être lancée.', 'Angle de diffraction tracé.', 'Sections Paramètres, Options et Valeurs dépliées, graphe éteint.'],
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
    image: 'images/aide/parametres-lum.webp',
    html: `
      <p data-fleche="1"><strong>Source</strong> : la longueur d'onde ne se règle qu'en monochromatique.</p>
      <p data-fleche="2"><strong>Forme et taille de l'ouverture</strong></p>
      <p data-fleche="3"><strong>Distance fente-écran D</strong></p>
      <p data-fleche="4"><strong>Distance laser-fente d</strong> : le banc a une longueur fixe : plus d est grand, plus D est limité.</p>
      <p data-fleche="5"><strong>Réglages de départ</strong></p>`
  },
  {
    id: 'options-lum', titre: 'Options', onglets: ['lumineuses'],
    motsCles: 'faisceau laser visible angle diffraction longueurs fleches graphe intensite',
    image: 'images/aide/options-lum.webp',
    html: `
      <p data-fleche="1"><strong>Faisceau lumineux</strong> : chaque clic passe à l'état suivant : non visible, laser seul, visible.</p>
      <p data-fleche="2"><strong>Angle de diffraction</strong> : des rayons vont de la fente aux premiers minima de l'écran.</p>
      <p data-fleche="3"><strong>Longueurs</strong> : des flèches donnent d, D et la largeur L de la tache centrale.</p>
      <p data-fleche="4"><strong>Graphe de l'intensité</strong></p>`
  },
  {
    id: 'valeurs-lum', titre: 'Valeurs', onglets: ['lumineuses'],
    motsCles: 'angle theta largeur tache centrale valeurs lecture',
    image: 'images/aide/valeurs-lum.webp',
    html: `
      <p data-fleche="1"><strong>Angle de diffraction θ et largeur de la tache centrale</strong></p>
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
      <p><strong>Avec une fente horizontale</strong> : la lumière s'étale verticalement. C'est cette vue qui montre l'élargissement du faisceau, et non la vue Dessus.</p>
      <p><strong>Souris et molette</strong> : elles n'agissent pas dans cette vue. Le cadrage est fixe.</p>
      <p data-fleche="2"><strong>Distances d et D</strong> : elles s'affichent avec Afficher les longueurs, dans la section Options.</p>`
  },
  {
    id: 'vue-ecran', titre: 'Vue Écran', onglets: ['lumineuses'],
    motsCles: 'vue scene ecran face zoom molette figure graphe',
    image: 'images/aide/vue-ecran.webp',
    html: `
      <p data-fleche="1"><strong>Vue de l'écran</strong> : seul l'écran reste visible, vu de face.</p>
      <p data-fleche="2"><strong>Zoomer</strong> : tourner la molette sur la figure. Le zoom va jusqu'à ×15 et reste centré sur l'écran.</p>
      <p data-fleche="3"><strong>Graphe de l'intensité</strong> : il s'affiche depuis la section Options. Il garde le même axe horizontal que la figure, même après un zoom.</p>
      <p data-fleche="4"><strong>Décomposer la figure</strong> : ce bouton apparaît en lumière blanche. Voir la rubrique du même nom.</p>`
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
      <p><strong>Comparer les figures</strong> : les couleurs ne se déplacent que verticalement. Leurs largeurs se comparent donc directement, d'une ligne à l'autre.</p>
      <p><strong>Agrandir la figure</strong> : tourner la molette sur l'écran.</p>
      <p><strong>Avec une fente horizontale</strong> : les six figures se placent côte à côte.</p>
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
  },

  // ── Ondes de surface ──
  {
    id: 'animation-surf', titre: 'Animation', onglets: ['surfaces'],
    motsCles: 'pause reprendre raz vitesse ralenti zoom',
    image: 'images/aide/animation-surf.webp',
    html: `
      <p data-fleche="1"><strong>Pause</strong></p>
      <p data-fleche="2"><strong>Remise à zéro de l'animation</strong> : les réglages sont conservés.</p>
      <p data-fleche="3"><strong>Vitesse d'animation</strong></p>
      <p data-fleche="4"><strong>Zoom</strong> : la molette zoome aussi sur le bassin. La barre graduée en bas à gauche sert de repère.</p>`
  },
  {
    id: 'parametres-surf', titre: 'Paramètres', onglets: ['surfaces'],
    motsCles: 'longueur d onde ouverture largeur defaut',
    image: 'images/aide/parametres-surf.webp',
    html: `
      <p data-fleche="1"><strong>Longueur d'onde</strong></p>
      <p data-fleche="2"><strong>Taille de l'ouverture</strong></p>
      <p data-fleche="3"><strong>Réglages de départ</strong></p>`
  },
  {
    id: 'options-surf', titre: 'Options', onglets: ['surfaces'],
    motsCles: 'angle diffraction graphe afficher avertissement',
    image: 'images/aide/options-surf.webp',
    html: `
      <p data-fleche="1"><strong>Angle de diffraction</strong> : les deux directions du premier minimum apparaissent.</p>
      <p><strong>Si un message s'affiche</strong> : l'angle est trop petit pour se voir dans le bassin. Dézoomer peut suffire.</p>
      <p data-fleche="2"><strong>Graphe</strong> : il s'ouvre sous le bassin.</p>`
  },
  {
    id: 'valeurs-surf', titre: 'Valeurs', onglets: ['surfaces'],
    motsCles: 'rapport lambda a angle theta valeurs lecture',
    image: 'images/aide/valeurs-surf.webp',
    html: `
      <p data-fleche="1"><strong>Rapport λ/a et angle de diffraction θ</strong></p>`
  },
  {
    id: 'graphes-surf', titre: 'Graphes et point M', onglets: ['surfaces'],
    motsCles: 'graphe hauteur temps amplitude y point M axe coupe deux graphes',
    image: 'images/aide/graphes-surf.webp',
    html: `
      <p data-fleche="1"><strong>Un ou deux graphes</strong></p>
      <p data-fleche="2"><strong>Choix du graphe</strong></p>
      <p><strong>Hauteur(t)</strong> : la hauteur de l'eau au point M, au cours du temps.</p>
      <p><strong>Amplitude(y)</strong> : l'amplitude des vagues le long de l'axe de coupe vertical.</p>
      <p data-fleche="3"><strong>Déplacer le point M ou l'axe</strong> : les faire glisser dans le bassin.</p>
      <p data-fleche="4"><strong>Agrandir le graphe</strong> : faire glisser la barre de séparation.</p>`
  }
];


Aide.init({
  titre: onglet => ({ lumineuses: trad('Diffraction de la lumière'), surfaces: trad('Diffraction des ondes de surface') })[onglet],
  onglet: ongletAide,
  // Seul le bassin est animé ; la scène lumineuse est fixe
  pause: {
    enPause: () => ongletAide() === 'lumineuses' || simSurf.paused,
    basculer: () => togglePauseSurfaces()
  },
  ouvrirOnglet: o => setMainTab(o),
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

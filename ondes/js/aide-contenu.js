// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  Une aide PAR ONGLET (Corde, Son, Vagues) : chaque notion et chaque
//  rubrique porte la liste des onglets où elle apparaît.
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion remet l'onglet dans un état connu (RAZ, milieu par défaut),
//    puis choisit les réglages qui rendent la notion la plus visible en
//    classe. Seules les sections qui contiennent les paramètres à faire
//    varier sont dépliées. Ni conclusion physique ni déroulé.
//  - RUBRIQUES : le mode d'emploi, une rubrique par section du panneau ou
//    par zone de l'animation, écrite « But : phrases courtes ».
//
//  Chargé après ui.js et avant sections-repliables.js.
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  Outils de réglage (passent par les fonctions des boutons et curseurs,
//  pour que l'affichage du panneau suive)
// ═══════════════════════════════════════════════════════════════════════
const ETATS_AIDE = { son: () => sim, corde: () => simCorde, vagues: () => simVagues };
const SUFFIXE_AIDE = { son: '-son', corde: '-corde', vagues: '-vagues' };

// Curseur : nouvelle valeur, puis son gestionnaire oninput
function curseurAide(id, valeur) {
  const c = document.getElementById(id);
  if (!c) return;
  c.value = valeur;
  c.dispatchEvent(new Event('input'));
}

// Type de source choisi dans la liste, comme par l'utilisateur
function modeSourceAide(onglet, mode) {
  const s = document.getElementById('sel-mode-' + onglet);
  if (s.value === mode) return;
  s.value = mode;
  if (onglet === 'son') onSourceModeChangeSon();
  else if (onglet === 'corde') onSourceModeChangeCorde();
  else onSourceModeChangeVagues();
}

// Met l'onglet dans l'état voulu. r : {
//   mode, frequence, vitesse (0 à 3 : ×0,10 … ×1,00), graphe (false ou
//   'dpx' / 'dpt' / 'both'), lambda, balises: [1, 2], positions: {1: 0.2}
//   (Corde : place des balises, en fraction de la longueur), lier (chronomètre),
//   activer, pression (Son), selection (Son : abscisse relative à suivre) }
function reglerOngletAide(onglet, r) {
  const s = ETATS_AIDE[onglet]();
  // Départ propre : onde effacée, milieu par défaut, vue du dessus. Le RAZ
  // conserve la pause : on relance, la notion s'illustre animation en marche.
  if (onglet === 'son') {
    resetSimAnim();
    if (sim.paused) togglePause();
    curseurAide('sl-rho', 1.0); curseurAide('sl-kappa', KAPPA_DEFAULT); curseurAide('sl-atten', 0);
  } else if (onglet === 'corde') {
    resetSimAnimCorde();
    if (simCorde.paused) togglePauseCorde();
    setCordeAspect('continu');
    curseurAide('sl-mu', MU_DEFAULT); curseurAide('sl-T-tension', T_DEFAULT); curseurAide('sl-atten-corde', 0);
  } else {
    resetSimAnimVagues();   // remet aussi le chronomètre à zéro
    if (simVagues.paused) togglePauseVagues();
    if (simVagues.viewMode !== 'top' && !simVagues.transAnim) toggleViewVagues();
    curseurAide('sl-h-vagues', 0.003); curseurAide('sl-g-vagues', 9.81); curseurAide('sl-atten-vagues', 0);
    if (simVagues.geoAttenuation) toggleGeoAttenVagues();
  }
  const suf = SUFFIXE_AIDE[onglet];
  curseurAide('sl-speed' + (onglet === 'son' ? '' : suf), r.vitesse === undefined ? 3 : r.vitesse);
  modeSourceAide(onglet, r.mode || 'impulse');
  if (r.frequence) curseurAide(onglet === 'son' ? 'sl-freq' : 'sl-freq' + suf, r.frequence);

  // Graphe : visible ou non, et lequel
  if (!!s.graphVisible !== !!r.graphe) {
    if (onglet === 'son') toggleShowGraphSon(); else if (onglet === 'corde') toggleShowGraphCorde(); else toggleShowGraphVagues();
  }
  if (r.graphe) setGraphMode(r.graphe);

  // Flèche de longueur d'onde (seulement pour une source périodique)
  if (!!s.lambdaVisible !== !!r.lambda) {
    if (onglet === 'son') toggleLambdaSon(); else if (onglet === 'corde') toggleLambdaCorde(); else toggleLambdaVagues();
  }

  // Balises
  for (const n of [1, 2]) {
    const b = n === 1 ? s.beacon1 : s.beacon2;
    if (b.active !== (r.balises || []).includes(n)) toggleBeaconActive(n);
    // Position choisie (fraction de la longueur), sinon celle du RAZ
    if (r.positions && r.positions[n] !== undefined && onglet === 'corde') {
      b.frac = r.positions[n];
      b.x = simCorde.cordeLeft + simCorde.cordeLength * b.frac;
    }
  }

  // Son : coloriage selon la pression, particules suivies
  if (onglet === 'son') {
    if (!!sim.pressureColorMode !== !!r.pression) togglePressureColor();
    if (r.selection !== undefined) {
      if (!sim.selectionMode) toggleSelect();
      selectNearbyParticles(sim.tubeLeft + sim.tubeLength * r.selection, {});
    }
  }

  // Chronomètre lancé par le bouton Activer
  const lier = document.getElementById('chk-chrono-link' + suf);
  if (lier && r.lier !== undefined) lier.checked = r.lier;

  if (r.activer) {
    if (onglet === 'son') toggleSourceActiveSon(); else if (onglet === 'corde') toggleSourceActiveCorde(); else toggleSourceActiveVagues();
  }
}

// Notion : réglages de l'onglet et ce que la fiche annonce (niveaux,
// résumé, paramètres pour lesquels elle a été pensée, mise en place)
function notionAide(d) {
  return {
    id: d.id, titre: d.titre, niveaux: d.niveaux, resume: d.resume, parametres: d.parametres,
    motsCles: d.motsCles, onglets: [d.onglet], sections: d.sections || [], reglages: d.reglages,
    note: 'L\'onde en cours est effacée et le milieu revient à ses réglages de départ.',
    illustrer() { reglerOngletAide(d.onglet, d.r); }
  };
}


// ═══════════════════════════════════════════════════════════════════════
//  Explorer une notion
//  Pour un prof en classe : la fiche dit la notion, le niveau, les
//  paramètres pour lesquels elle a été pensée et la mise en place. Seules
//  les sections qui contiennent ces paramètres sont dépliées.
// ═══════════════════════════════════════════════════════════════════════
const NOTIONS_AIDE = [

  // ── Son ──
  // Impulsion (une seule perturbation, facile à suivre), ralentie ×0,50,
  // un paquet de particules sélectionné au milieu du tube : il avance puis
  // revient à sa place. La source attend le clic du prof.
  notionAide({
    id: 'transport-matiere', onglet: 'son', niveaux: ['seconde', 'premiere'],
    titre: 'Propagation d\'une perturbation sans transport de matière',
    r: { mode: 'impulse', vitesse: 2, selection: 0.5 },
    resume: 'Une impulsion, un groupe de particules suivi au milieu du tube.',
    parametres: ['Particules suivies : Sélectionner des particules, puis clic dans le tube.'],
    reglages: ['Source en impulsion, prête : elle part au clic sur Activer.', 'Animation ralentie ×0,50.', 'Un groupe de particules sélectionné au milieu du tube.'],
    motsCles: 'perturbation matiere particules deplacement mecanique onde progressive'
  }),
  // Sinusoïdale à 0,95 Hz : c ≈ 12,4 cm/s, λ ≈ 13 cm, soit 3 longueurs
  // d'onde dans le tube de 40 cm. Coloriage selon la pression et graphe
  // ΔP(x) sous le tube, qui montrent les mêmes zones de deux façons.
  notionAide({
    id: 'compressions', onglet: 'son', niveaux: ['seconde', 'premiere'],
    titre: 'Onde sonore : compressions et dilatations',
    r: { mode: 'sinus', frequence: 0.95, pression: true, graphe: 'dpx' },
    resume: 'Source sinusoïdale prête, tube colorié selon la pression, graphe ΔP(x).',
    parametres: ['Fréquence de la source.'],
    reglages: ['Source sinusoïdale à 0,95 Hz, prête : elle part au clic sur Activer. Environ trois longueurs d\'onde dans le tube.', 'Tube colorié selon la pression.', 'Graphe ΔP(x) affiché sous le tube.'],
    motsCles: 'onde sonore pression surpression depression longitudinale'
  }),
  // Impulsion, chronomètre lancé avec la source ; la section du milieu est
  // dépliée pour changer κ (gaz → solide) ou ρ entre deux mesures.
  notionAide({
    id: 'celerite-son', onglet: 'son', niveaux: ['seconde'],
    titre: 'Vitesse du son selon le milieu',
    r: { mode: 'impulse', lier: true },
    sections: ['Propriétés du milieu'],
    resume: 'Une impulsion chronométrée, milieu réglable du gaz au solide.',
    parametres: ['Rigidité κ du milieu, du gaz au solide.', 'Masse volumique ρ.'],
    reglages: ['Source en impulsion, prête : elle part au clic sur Activer.', 'Chronomètre lancé avec la source.', 'Section Propriétés du milieu dépliée.'],
    motsCles: 'celerite vitesse son milieu gaz solide rigidite masse volumique chronometre'
  }),

  // ── Corde ──
  // Impulsion, chronomètre lié à la source. 5 m à 2 m/s : 2,5 s, lisible
  // à ×1. La section de la corde est dépliée pour changer T ou μ.
  notionAide({
    id: 'celerite-corde', onglet: 'corde', niveaux: ['premiere'],
    titre: 'Célérité d\'une onde mécanique',
    r: { mode: 'impulse', lier: true },
    sections: ['Propriétés de la corde'],
    resume: 'Une impulsion chronométrée sur une corde de 5 m.',
    parametres: ['Tension T de la corde.', 'Masse linéique μ.'],
    reglages: ['Source en impulsion, prête : elle part au clic sur Activer.', 'Chronomètre lancé avec la source.', 'Section Propriétés de la corde dépliée.'],
    motsCles: 'celerite vitesse tension masse lineique milieu chronometre onde progressive'
  }),
  // Impulsion ralentie ×0,50, balises à 1,5 m et 3,25 m (0,875 s d'écart à
  // 2 m/s) et graphe y(t) : les deux passages sur le même axe des temps.
  notionAide({
    id: 'retard', onglet: 'corde', niveaux: ['premiere'],
    titre: 'Retard d\'une onde progressive',
    r: { mode: 'impulse', vitesse: 2, balises: [1, 2], graphe: 'dpt' },
    resume: 'Une impulsion, deux balises, graphe y(t) des deux points.',
    parametres: ['Position des balises, en les faisant glisser.'],
    reglages: ['Source en impulsion, prête : elle part au clic sur Activer.', 'Animation ralentie ×0,50.', 'Balises 1 et 2 posées sur la corde.', 'Graphe y(t) des deux balises.'],
    motsCles: 'retard tau balise graphe temps distance onde progressive'
  }),
  // Sinusoïdale à 1,5 Hz (λ ≈ 1,33 m : près de 4 longueurs
  // d'onde sur 5 m), flèche λ, une balise et les deux graphes côte à côte.
  notionAide({
    id: 'double-periodicite', onglet: 'corde', niveaux: ['premiere', 'terminale'],
    titre: 'Onde périodique : période et longueur d\'onde',
    r: { mode: 'sinus', balises: [1], graphe: 'both', lambda: true },
    resume: 'Source sinusoïdale prête, graphes y(x) et y(t) côte à côte.',
    parametres: ['Fréquence de la source.'],
    reglages: ['Source sinusoïdale à 1,5 Hz, prête : elle part au clic sur Activer. Près de quatre longueurs d\'onde sur la corde.', 'Flèche de longueur d\'onde et balise 1 affichées.', 'Graphes y(x) et y(t) côte à côte.'],
    motsCles: 'double periodicite spatiale temporelle lambda periode frequence sinusoidale v = lambda / T'
  }),
  // Sinusoïdale à 1 Hz : λ = 2 m tout rond (c = 2 m/s). Balises
  // à 1 m et 3 m, soit un écart de λ : en phase au départ. La balise 2
  // glissée à 2 m (écart λ/2) les met en opposition de phase. Graphe y(t)
  // des deux balises, flèche λ pour juger l'écart sur la corde.
  notionAide({
    id: 'phase', onglet: 'corde', niveaux: ['premiere', 'terminale'],
    titre: 'Points en phase et en opposition de phase',
    r: { mode: 'sinus', frequence: 1, balises: [1, 2], positions: { 1: 0.2, 2: 0.6 }, graphe: 'dpt', lambda: true },
    resume: 'Onde sinusoïdale de λ = 2 m, deux balises distantes de λ, graphe y(t).',
    parametres: ['Position de la balise 2, en la faisant glisser : à 2 m, l\'écart vaut λ/2.'],
    reglages: ['Source sinusoïdale à 1 Hz, prête : elle part au clic sur Activer. Longueur d\'onde de 2 m.', 'Balise 1 à 1 m, balise 2 à 3 m : écart d\'une longueur d\'onde.', 'Flèche de longueur d\'onde affichée.', 'Graphe y(t) des deux balises.'],
    motsCles: 'phase opposition de phase dephasage balise lambda demi longueur d onde'
  }),

  // ── Vagues ──
  // Sinusoïdale, flèche λ et graphe y(x) le long de l'axe : λ se
  // lit sur les cercles et sur la courbe.
  notionAide({
    id: 'lambda-frequence', onglet: 'vagues', niveaux: ['premiere'],
    titre: 'Longueur d\'onde et fréquence',
    r: { mode: 'sinus', lambda: true, graphe: 'dpx' },
    resume: 'Source sinusoïdale prête, flèche λ, graphe y(x) le long de l\'axe.',
    parametres: ['Fréquence de la source.'],
    reglages: ['Source sinusoïdale, prête : elle part au clic sur Activer.', 'Flèche de longueur d\'onde affichée.', 'Graphe y(x) le long de l\'axe qui passe par la source.'],
    motsCles: 'lambda frequence periode relation celerite cercles v = lambda / T'
  }),
  // Impulsion, chronomètre lié ; la section du milieu est dépliée pour
  // changer h entre deux mesures.
  notionAide({
    id: 'profondeur', onglet: 'vagues', niveaux: ['premiere'],
    titre: 'Célérité des ondes à la surface de l\'eau',
    r: { mode: 'impulse', lier: true },
    sections: ['Propriétés du milieu'],
    resume: 'Une impulsion chronométrée, profondeur de l\'eau réglable.',
    parametres: ['Profondeur h de l\'eau.'],
    reglages: ['Source en impulsion, prête : elle part au clic sur Activer.', 'Chronomètre lancé avec la source.', 'Section Propriétés du milieu dépliée.'],
    motsCles: 'celerite profondeur pesanteur milieu chronometre vitesse'
  })
];


// ═══════════════════════════════════════════════════════════════════════
//  Mode d'emploi
// ═══════════════════════════════════════════════════════════════════════
const TOUS_AIDE = ['son', 'corde', 'vagues'];

const RUBRIQUES_AIDE = [
  {
    id: 'animation', titre: 'Animation', onglets: TOUS_AIDE,
    motsCles: 'pause reprendre raz remise a zero vitesse ralenti',
    html: `
      <p><strong>Mettre en pause</strong> : cliquer sur Pause. Le bouton Reprendre relance l'animation.</p>
      <p><strong>Tout effacer</strong> : cliquer sur RAZ. L'onde disparaît et le chronomètre revient à zéro.</p>
      <p><strong>Ralentir l'animation</strong> : déplacer le curseur Vitesse, de ×1 à ×0,1. Le chronomètre et les graphes suivent le temps ralenti.</p>`
  },

  // ── Source : une rubrique par onglet (types d'onde différents) ──
  {
    id: 'source-son', titre: 'Source', onglets: ['son'],
    motsCles: 'haut-parleur membrane activer impulsion sinusoidale frequence emettre',
    html: `
      <p><strong>Choisir le type d'onde</strong> : choisir Impulsion ou Sinusoïdale dans la liste de la source, en haut à gauche de l'animation.</p>
      <p><strong>Émettre l'onde</strong> : cliquer sur Activer. En Impulsion, chaque clic envoie une nouvelle perturbation. En Sinusoïdale, le bouton lance puis arrête l'émission.</p>
      <p><strong>Régler la fréquence</strong> : déplacer le curseur Fréquence. Il n'est utilisable qu'en Sinusoïdale.</p>
      <p><strong>Changer de type d'onde</strong> : choisir un autre type dans la liste. L'émission en cours s'arrête.</p>`
  },
  {
    id: 'source-corde', titre: 'Source', onglets: ['corde'],
    motsCles: 'vibreur pot vibrant activer impulsion sinusoidale periodique libre frequence amplitude',
    html: `
      <p><strong>Choisir le type d'onde</strong> : choisir Impulsion, Sinusoïdale, Périodique ou Libre dans la liste de la source, en haut à gauche de l'animation.</p>
      <p><strong>Émettre l'onde</strong> : cliquer sur Activer. En Impulsion, chaque clic envoie une nouvelle perturbation. En Sinusoïdale et en Périodique, le bouton lance puis arrête l'émission.</p>
      <p><strong>Émettre un signal périodique non sinusoïdal</strong> : choisir Périodique. Le vibreur répète le même motif à chaque période.</p>
      <p><strong>Secouer la corde à la main</strong> : choisir Libre, puis faire glisser verticalement l'extrémité de la corde avec la souris.</p>
      <p><strong>Régler la fréquence et l'amplitude</strong> : déplacer les curseurs de la source. La fréquence n'est utilisable qu'en Sinusoïdale et en Périodique.</p>`
  },
  {
    id: 'source-vagues', titre: 'Source', onglets: ['vagues'],
    motsCles: 'source S activer impulsion sinusoidale frequence amplitude cercles',
    html: `
      <p><strong>Choisir le type d'onde</strong> : choisir Impulsion ou Sinusoïdale dans la liste de la source, en haut à gauche de l'animation.</p>
      <p><strong>Émettre l'onde</strong> : cliquer sur Activer. La source S, au centre du bassin, émet des ondes circulaires. En Sinusoïdale, le bouton lance puis arrête l'émission.</p>
      <p><strong>Arrêter la source</strong> : cliquer à nouveau sur Activer. Les vagues déjà émises poursuivent leur route.</p>
      <p><strong>Régler la fréquence et l'amplitude</strong> : déplacer les curseurs de la source. La fréquence n'est utilisable qu'en Sinusoïdale.</p>`
  },

  {
    id: 'chronometre', titre: 'Chronomètre', onglets: TOUS_AIDE,
    motsCles: 'chronometre duree mesurer temps lier periode',
    html: `
      <p><strong>Mesurer une durée</strong> : cliquer sur ▶ pour lancer le chronomètre, puis à nouveau pour l'arrêter. Le bouton ⟲ le remet à zéro.</p>
      <p><strong>Lancer le chronomètre avec la source</strong> : cocher Lier. Le chronomètre démarre au clic sur Activer.</p>
      <p><strong>Compter en périodes</strong> : cliquer sur T. La durée s'affiche en nombre de périodes. Il faut pour cela une source périodique.</p>
      <p><strong>Temps mesuré</strong> : c'est le temps de la simulation. Le chronomètre s'arrête avec la pause et suit la vitesse d'animation.</p>`
  },

  // ── Propriétés du milieu : propres à chaque onglet ──
  {
    id: 'milieu-son', titre: 'Propriétés du milieu', onglets: ['son'],
    motsCles: 'masse volumique rho rigidite kappa module compressibilite K gaz solide attenuation celerite',
    html: `
      <p><strong>Changer la masse des molécules</strong> : déplacer le curseur Masse volumique ρ. La taille des points grandit avec la masse.</p>
      <p><strong>Changer la rigidité du milieu</strong> : déplacer le curseur Rigidité κ, de 0 pour un gaz à 1 pour un solide. Le module de compressibilité K correspondant s'affiche dessous.</p>
      <p><strong>Atténuer l'onde</strong> : déplacer le curseur Atténuation. À 0, l'onde garde son amplitude tout le long du tube.</p>`
  },
  {
    id: 'milieu-corde', titre: 'Propriétés de la corde', onglets: ['corde'],
    motsCles: 'aspect continu discret masse lineique mu tension attenuation celerite points materiels',
    html: `
      <p><strong>Voir les points de la corde</strong> : choisir l'aspect Discret. La corde est dessinée comme une chaîne de points matériels.</p>
      <p><strong>Changer la masse de la corde</strong> : déplacer le curseur Masse linéique μ, la masse d'un mètre de corde.</p>
      <p><strong>Tendre la corde</strong> : déplacer le curseur Tension T, la force qui tire sur la corde.</p>
      <p><strong>Atténuer l'onde</strong> : déplacer le curseur Atténuation. À 0, l'onde garde son amplitude tout le long de la corde.</p>`
  },
  {
    id: 'milieu-vagues', titre: 'Propriétés du milieu', onglets: ['vagues'],
    motsCles: 'profondeur h pesanteur g attenuation geometrique celerite',
    html: `
      <p><strong>Changer la profondeur de l'eau</strong> : déplacer le curseur Profondeur h.</p>
      <p><strong>Changer la pesanteur</strong> : déplacer le curseur Pesanteur g. Le curseur s'arrête de lui-même sur 9,81 m/s².</p>
      <p><strong>Atténuer l'onde</strong> : déplacer le curseur Atténuation. À 0, l'onde ne perd pas d'énergie en route.</p>
      <p><strong>Répartir l'énergie sur le cercle</strong> : cliquer sur Atténuation géométrique. L'amplitude diminue en s'éloignant de la source, comme sur une vraie cuve.</p>`
  },

  {
    id: 'options', titre: 'Options', onglets: ['son', 'corde'],
    motsCles: 'afficher graphe longueur d onde lambda fleche',
    html: `
      <p><strong>Afficher le graphe</strong> : cliquer sur Afficher graphe. Le graphe s'ouvre sous l'animation.</p>
      <p><strong>Afficher la longueur d'onde</strong> : cliquer sur Afficher la longueur d'onde. Une flèche de longueur λ apparaît sur l'onde. Elle se fait glisser pour la caler sur deux crêtes.</p>
      <p><strong>Quand le bouton est grisé</strong> : la longueur d'onde n'existe que pour une source périodique. Choisir Sinusoïdale pour l'utiliser.</p>`
  },
  {
    id: 'options-vagues', titre: 'Options', onglets: ['vagues'],
    motsCles: 'afficher graphe longueur d onde lambda fleche',
    html: `
      <p><strong>Afficher le graphe</strong> : cliquer sur Afficher graphe. Le graphe s'ouvre sous l'animation.</p>
      <p><strong>Afficher la longueur d'onde</strong> : cliquer sur Afficher la longueur d'onde. Une flèche de longueur λ apparaît sur l'onde.</p>
      <p><strong>Quand le bouton est grisé</strong> : la longueur d'onde n'existe que pour une source périodique. Choisir Sinusoïdale pour l'utiliser.</p>`
  },

  // ── Graphe et balises : légendes différentes selon l'onglet ──
  {
    id: 'graphe-son', titre: 'Graphe et balises', onglets: ['son'],
    motsCles: 'graphe balise surpression delta P spatial temporel simultane reticule splitter',
    html: `
      <p><strong>Voir l'onde le long du tube</strong> : choisir ΔP(x) — spatial. Le graphe montre la surpression en chaque point du tube, à l'instant présent.</p>
      <p><strong>Voir l'onde en un point</strong> : cliquer sur Balise 1 ou Balise 2, au-dessus de l'animation, puis choisir ΔP(t) — temporel. Le graphe montre la surpression à l'endroit de chaque balise, au cours du temps.</p>
      <p><strong>Déplacer une balise</strong> : la faire glisser le long du tube.</p>
      <p><strong>Afficher les deux graphes</strong> : choisir Simultané.</p>
      <p><strong>Lire une valeur</strong> : cliquer sur + à droite du graphe, puis survoler la courbe.</p>
      <p><strong>Agrandir le graphe</strong> : faire glisser la barre qui sépare l'animation du graphe.</p>`
  },
  {
    id: 'graphe-corde', titre: 'Graphe et balises', onglets: ['corde'],
    motsCles: 'graphe balise elongation y spatial temporel simultane reticule splitter',
    html: `
      <p><strong>Voir la corde à un instant</strong> : choisir y(x) — spatial. Le graphe montre l'élongation de chaque point de la corde, à l'instant présent.</p>
      <p><strong>Voir le mouvement d'un point</strong> : cliquer sur Balise 1 ou Balise 2, au-dessus de l'animation, puis choisir y(t) — temporel. Le graphe montre l'élongation du point marqué par chaque balise, au cours du temps.</p>
      <p><strong>Déplacer une balise</strong> : la faire glisser le long de la corde.</p>
      <p><strong>Afficher les deux graphes</strong> : choisir Simultané.</p>
      <p><strong>Lire une valeur</strong> : cliquer sur + à droite du graphe, puis survoler la courbe.</p>
      <p><strong>Agrandir le graphe</strong> : faire glisser la barre qui sépare l'animation du graphe.</p>`
  },
  {
    id: 'graphe-vagues', titre: 'Graphe et balises', onglets: ['vagues'],
    motsCles: 'graphe balise hauteur y spatial temporel axe simultane reticule',
    html: `
      <p><strong>Voir l'onde le long d'un axe</strong> : choisir y(x) — spatial. Le graphe montre la hauteur de l'eau le long de la ligne pointillée qui passe par la source.</p>
      <p><strong>Voir le mouvement d'un point</strong> : cliquer sur Balise 1 ou Balise 2, au-dessus de l'animation, puis choisir y(t) — temporel. Le graphe montre la hauteur de l'eau à l'endroit de chaque balise, au cours du temps.</p>
      <p><strong>Déplacer une balise</strong> : la faire glisser n'importe où dans le bassin. Près de la ligne pointillée, elle s'y accroche.</p>
      <p><strong>Afficher les deux graphes</strong> : choisir Simultané.</p>
      <p><strong>Lire une valeur</strong> : cliquer sur + à droite du graphe, puis survoler la courbe.</p>`
  },

  {
    id: 'onde', titre: 'Propriétés de l\'onde', onglets: TOUS_AIDE,
    motsCles: 'celerite frequence periode longueur d onde lambda c T f valeurs',
    html: `
      <p><strong>Lire la célérité</strong> : déplier la section Propriétés de l'onde. Elle affiche la célérité c et la formule qui la donne.</p>
      <p><strong>Lire f, T et λ</strong> : choisir une source périodique. La section affiche aussi la fréquence, la période et la longueur d'onde, rangées selon ce qui les impose.</p>`
  },

  // ── Zones propres à un onglet ──
  {
    id: 'particules', titre: 'Particules du tube', onglets: ['son'],
    motsCles: 'colorier pression couleur selectionner particules suivre ctrl maj',
    html: `
      <p><strong>Colorier selon la pression</strong> : cliquer sur Colorier selon la pression, au-dessus de l'animation. Les zones en surpression virent au rose, celles en dépression au jaune.</p>
      <p><strong>Suivre des particules</strong> : cliquer sur Sélectionner des particules, puis cliquer dans le tube. Les particules proches du clic sont mises en évidence.</p>
      <p><strong>Ajouter ou retirer des particules</strong> : <kbd>Ctrl</kbd> + clic en ajoute, <kbd>Maj</kbd> + clic en retire.</p>
      <p><strong>Quand la sélection est grisée</strong> : le coloriage selon la pression est actif. Le désactiver pour sélectionner des particules.</p>`
  },
  {
    id: 'vue-coupe', titre: 'Vue en coupe', onglets: ['vagues'],
    motsCles: 'vue coupe dessus profil bassin',
    html: `
      <p><strong>Voir le bassin de profil</strong> : cliquer sur Vue en coupe, au-dessus de l'animation. Le bassin pivote pour montrer la surface de l'eau le long de l'axe.</p>
      <p><strong>Revenir à la vue du dessus</strong> : cliquer sur Vue du dessus.</p>
      <p><strong>Balises en vue en coupe</strong> : seules les balises posées sur l'axe, à droite de la source, restent affichées.</p>`
  }
];

Aide.init({
  titre: onglet => ({ son: 'Onde sonore', corde: 'Onde le long d\'une corde', vagues: 'Ondes de surface' })[onglet],
  onglet: () => activeTab,
  pause: {
    enPause: () => ETATS_AIDE[activeTab]().paused,
    basculer: () => {
      if (activeTab === 'son') togglePause();
      else if (activeTab === 'corde') togglePauseCorde();
      else togglePauseVagues();
    }
  },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

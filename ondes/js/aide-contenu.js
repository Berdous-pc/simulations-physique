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
//   mode, frequence, amplitude (Corde, Vagues), vitesse (0 à 3 : ×0,10 …
//   ×1,00), graphe (false ou 'dpx' / 'dpt' / 'both'), lambda, balises: { 1: 10, 2: 30 } (distance à la
//   source : m en Corde et en Vagues, cm en Son), balisesLambda: { 1: 1, 2: 2 }
//   (la même chose en longueurs d'onde), lier (chronomètre), attenuation,
//   pression et selection (Son : abscisse relative à suivre), aspect (Corde),
//   geometrique et coupe (Vagues) }
// La source reste prête mais non activée : c'est le prof qui la lance.
function reglerOngletAide(onglet, r) {
  const s = ETATS_AIDE[onglet]();
  // Départ propre : onde effacée, milieu par défaut, vue du dessus. Le RAZ
  // conserve la pause : on relance, un clic sur Activer suffit alors.
  if (onglet === 'son') {
    resetSimAnim();
    if (sim.paused) togglePause();
    curseurAide('sl-rho', 1.0); curseurAide('sl-kappa', KAPPA_DEFAULT); curseurAide('sl-atten', r.attenuation || 0);
  } else if (onglet === 'corde') {
    resetSimAnimCorde();
    if (simCorde.paused) togglePauseCorde();
    setCordeAspect(r.aspect || 'continu');
    curseurAide('sl-mu', MU_DEFAULT); curseurAide('sl-T-tension', T_DEFAULT); curseurAide('sl-atten-corde', r.attenuation || 0);
  } else {
    resetSimAnimVagues();   // remet aussi le chronomètre à zéro
    if (simVagues.paused) togglePauseVagues();
    curseurAide('sl-h-vagues', 0.003); curseurAide('sl-g-vagues', 9.81); curseurAide('sl-atten-vagues', r.attenuation || 0);
    if (!!simVagues.geoAttenuation !== !!r.geometrique) toggleGeoAttenVagues();
  }
  const suf = SUFFIXE_AIDE[onglet];
  curseurAide('sl-speed' + (onglet === 'son' ? '' : suf), r.vitesse === undefined ? 3 : r.vitesse);
  modeSourceAide(onglet, r.mode || 'impulse');
  if (r.frequence) curseurAide(onglet === 'son' ? 'sl-freq' : 'sl-freq' + suf, r.frequence);
  if (onglet !== 'son') curseurAide('sl-ampl' + suf, r.amplitude || 2);

  // Graphe : visible ou non, et lequel
  if (!!s.graphVisible !== !!r.graphe) {
    if (onglet === 'son') toggleShowGraphSon(); else if (onglet === 'corde') toggleShowGraphCorde(); else toggleShowGraphVagues();
  }
  if (r.graphe) setGraphMode(r.graphe);

  // Flèche de longueur d'onde (seulement pour une source périodique)
  if (!!s.lambdaVisible !== !!r.lambda) {
    if (onglet === 'son') toggleLambdaSon(); else if (onglet === 'corde') toggleLambdaCorde(); else toggleLambdaVagues();
  }

  // Balises : éteintes, placées, puis allumées si la notion s'en sert
  const places = r.balisesLambda ? {} : (r.balises || {});
  if (r.balisesLambda) {
    const lambda = (onglet === 'vagues' ? s.c_ms : s.c_cms) / s.freq;
    for (const n in r.balisesLambda) places[n] = r.balisesLambda[n] * lambda;
  }
  for (const n of [1, 2]) {
    const b = n === 1 ? s.beacon1 : s.beacon2;
    if (b.active) toggleBeaconActive(n);
    if (places[n] === undefined) continue;
    if (onglet === 'son') b.frac = places[n] / TUBE_LENGTH_CM;
    if (onglet === 'corde') b.frac = places[n] / CORDE_LENGTH_M;
    toggleBeaconActive(n);
    if (onglet === 'vagues') {   // l'allumage la pose sur l'axe, à sa place par défaut
      b.x = Math.round(s.sourceX + places[n] * C_BASE_VAGUES);
      b.rx = b.x / s.canvasW;
    }
  }

  // Vagues : vue du dessus ou en coupe. Après les balises, que le passage en
  // coupe garde si elles sont sur l'axe, à droite de la source.
  if (onglet === 'vagues') {
    if ((s.viewMode === 'coupe') !== !!r.coupe) toggleViewVagues();
    else {   // transition interrompue par la RAZ : bouton remis d'accord avec la vue
      const btn = document.getElementById('btn-view-coupe-vagues');
      btn.classList.toggle('active', !!r.coupe);
      btn.textContent = r.coupe ? 'Vue du dessus' : 'Vue en coupe';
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

  // Chronomètre lancé par le bouton Activer : si la notion le demande, et
  // toujours pour une onde entretenue
  const lier = document.getElementById('chk-chrono-link' + suf);
  if (lier) lier.checked = !!r.lier || (r.mode || 'impulse') !== 'impulse';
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
// Notions communes à plusieurs onglets : même titre partout
const TITRES_NOTIONS = {
  propagation: 'Propagation d\'une perturbation sans transport de matière',
  celerite:    'Célérité d\'une onde et influence du milieu',
  retard:      'Retard d\'une onde progressive',
  periodes:    'Période, longueur d\'onde et célérité',
  phase:       'Points en phase et en opposition de phase'
};
const IMPULSION_PRETE = 'Source en impulsion, prête : elle part au clic sur Activer.';

// Rangées dans l'ordre des programmes : Seconde (propagation, vitesse,
// période et fréquence), Première (célérité, retard, onde périodique, longueur
// d'onde), Terminale (atténuation). Chaque onglet garde cet ordre.
const NOTIONS_AIDE = [

  // ── Propagation d'une perturbation ──────────────────────────────────
  // Une impulsion, facile à suivre, ralentie ×0,50 ; un élément du milieu est
  // repéré : il bouge puis revient à sa place.
  // Son : un paquet de particules sélectionné au milieu du tube.
  notionAide({
    id: 'transport-matiere', onglet: 'son', niveaux: ['seconde', 'premiere'],
    titre: TITRES_NOTIONS.propagation,
    r: { mode: 'impulse', vitesse: 2, selection: 0.5 },
    resume: 'Une impulsion, un groupe de particules suivi au milieu du tube.',
    parametres: ['Particules suivies : Sélectionner des particules, puis clic dans le tube.'],
    reglages: [IMPULSION_PRETE, 'Animation ralentie ×0,50.', 'Un groupe de particules sélectionné au milieu du tube.'],
    motsCles: 'perturbation matiere particules deplacement mecanique onde progressive'
  }),
  // Corde en points matériels, balise au milieu pour en suivre un.
  notionAide({
    id: 'propagation-corde', onglet: 'corde', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.propagation,
    r: { mode: 'impulse', vitesse: 2, aspect: 'discret', amplitude: 4, balises: { 1: 2.5 } },
    resume: 'Une impulsion, corde dessinée en points, un point suivi par une balise.',
    parametres: ['Point suivi, en faisant glisser la balise.'],
    reglages: [IMPULSION_PRETE, 'Animation ralentie ×0,50.', 'Corde en aspect Discret, amplitude de 4 cm.', 'Balise 1 sur un point du milieu de la corde.'],
    motsCles: 'perturbation matiere point deplacement vertical transversale mecanique onde progressive discret'
  }),
  // Vue en coupe : la balise flotte et monte ou descend sur place.
  notionAide({
    id: 'propagation-vagues', onglet: 'vagues', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.propagation,
    r: { mode: 'impulse', vitesse: 2, amplitude: 3, coupe: true, balises: { 1: 0.3 } },
    resume: 'Une impulsion, vue en coupe, une balise qui flotte à la surface.',
    parametres: ['Position de la balise, en la faisant glisser.'],
    reglages: [IMPULSION_PRETE, 'Animation ralentie ×0,50.', 'Vue en coupe du bassin, amplitude de 3.', 'Balise 1 posée sur l\'eau, à 30 cm de la source.'],
    motsCles: 'perturbation matiere bouchon flotteur deplacement vertical coupe mecanique onde progressive houle'
  }),

  // ── Compressions et dilatations ─────────────────────────────────────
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

  // ── Célérité et influence du milieu ─────────────────────────────────
  // Une impulsion, chronomètre lancé avec la source ; la section du milieu
  // est dépliée pour le changer entre deux mesures.
  notionAide({
    id: 'celerite-son', onglet: 'son', niveaux: ['seconde', 'premiere'],
    titre: TITRES_NOTIONS.celerite,
    r: { mode: 'impulse', lier: true },
    sections: ['Propriétés du milieu'],
    resume: 'Une impulsion chronométrée, milieu réglable du gaz au solide.',
    parametres: ['Rigidité κ du milieu, du gaz au solide.', 'Masse volumique ρ.'],
    reglages: [IMPULSION_PRETE, 'Chronomètre lancé avec la source.', 'Section Propriétés du milieu dépliée.'],
    motsCles: 'celerite vitesse propagation son milieu gaz solide rigidite masse volumique chronometre'
  }),
  // 5 m à 2 m/s : 2,5 s, lisible à ×1.
  notionAide({
    id: 'celerite-corde', onglet: 'corde', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.celerite,
    r: { mode: 'impulse', lier: true },
    sections: ['Propriétés de la corde'],
    resume: 'Une impulsion chronométrée sur une corde de 5 m.',
    parametres: ['Tension T de la corde.', 'Masse linéique μ.'],
    reglages: [IMPULSION_PRETE, 'Chronomètre lancé avec la source.', 'Section Propriétés de la corde dépliée.'],
    motsCles: 'celerite vitesse propagation tension masse lineique milieu chronometre onde progressive'
  }),
  notionAide({
    id: 'profondeur', onglet: 'vagues', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.celerite,
    r: { mode: 'impulse', lier: true },
    sections: ['Propriétés du milieu'],
    resume: 'Une impulsion chronométrée, profondeur de l\'eau réglable.',
    parametres: ['Profondeur h de l\'eau.'],
    reglages: [IMPULSION_PRETE, 'Chronomètre lancé avec la source.', 'Section Propriétés du milieu dépliée.'],
    motsCles: 'celerite vitesse propagation profondeur pesanteur milieu chronometre'
  }),

  // ── Période et fréquence d'un signal sonore ─────────────────────────
  // 0,50 Hz : T = 2,0 s tombe sur les graduations du graphe ΔP(t). Une seule
  // balise, près de la source ; ni λ ni graphe spatial, hors programme de 2de.
  notionAide({
    id: 'periode-frequence-son', onglet: 'son', niveaux: ['seconde'],
    titre: 'Période et fréquence d\'un signal sonore',
    r: { mode: 'sinus', frequence: 0.5, balises: { 1: 10 }, graphe: 'dpt' },
    resume: 'Un signal sonore périodique capté par une balise, graphe ΔP(t).',
    parametres: ['Fréquence de la source.'],
    reglages: ['Source sinusoïdale à 0,50 Hz, prête : elle part au clic sur Activer.', 'Balise 1 à 10 cm de la source.', 'Graphe ΔP(t) de la balise.'],
    motsCles: 'periode frequence signal sonore periodique representation temporelle T = 1 / f hertz'
  }),

  // ── Retard ──────────────────────────────────────────────────────────
  // Impulsion ralentie ×0,50, deux balises et le graphe temporel : les deux
  // passages sur le même axe des temps.
  // Son : 20 cm d'écart à 12,4 cm/s, soit 1,6 s.
  notionAide({
    id: 'retard-son', onglet: 'son', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.retard,
    r: { mode: 'impulse', vitesse: 2, balises: { 1: 10, 2: 30 }, graphe: 'dpt' },
    resume: 'Une impulsion, deux balises, graphe ΔP(t) des deux points.',
    parametres: ['Position des balises, en les faisant glisser.'],
    reglages: [IMPULSION_PRETE, 'Animation ralentie ×0,50.', 'Balises 1 et 2 à 10 cm et 30 cm de la source.', 'Graphe ΔP(t) des deux balises.'],
    motsCles: 'retard tau balise graphe temps distance duree de propagation onde progressive'
  }),
  // Corde : 2 m d'écart à 2 m/s, soit 1 s.
  notionAide({
    id: 'retard', onglet: 'corde', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.retard,
    r: { mode: 'impulse', vitesse: 2, balises: { 1: 1, 2: 3 }, graphe: 'dpt' },
    resume: 'Une impulsion, deux balises, graphe y(t) des deux points.',
    parametres: ['Position des balises, en les faisant glisser.'],
    reglages: [IMPULSION_PRETE, 'Animation ralentie ×0,50.', 'Balises 1 et 2 à 1 m et 3 m de la source.', 'Graphe y(t) des deux balises.'],
    motsCles: 'retard tau balise graphe temps distance duree de propagation onde progressive'
  }),
  // Vagues : 20 cm d'écart à 17 cm/s, soit 1,2 s.
  notionAide({
    id: 'retard-vagues', onglet: 'vagues', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.retard,
    r: { mode: 'impulse', vitesse: 2, balises: { 1: 0.1, 2: 0.3 }, graphe: 'dpt' },
    resume: 'Une impulsion, deux balises, graphe y(t) des deux points.',
    parametres: ['Position des balises, en les faisant glisser.'],
    reglages: [IMPULSION_PRETE, 'Animation ralentie ×0,50.', 'Balises 1 et 2 à 10 cm et 30 cm de la source.', 'Graphe y(t) des deux balises.'],
    motsCles: 'retard tau balise graphe temps distance duree de propagation onde progressive'
  }),

  // ── Onde périodique et onde sinusoïdale ─────────────────────────────
  // Le motif périodique n'existe que sur la corde. 1 Hz : λ = 2 m, deux
  // motifs et demi sur la corde et un motif par seconde sur y(t).
  notionAide({
    id: 'periodique-sinusoidale', onglet: 'corde', niveaux: ['premiere'],
    titre: 'Onde périodique et onde sinusoïdale',
    r: { mode: 'periodic', frequence: 1, amplitude: 3, balises: { 1: 1 }, graphe: 'dpt' },
    resume: 'Onde périodique non sinusoïdale, une balise, graphe y(t).',
    parametres: ['Type de source : Périodique ou Sinusoïdale.'],
    reglages: ['Source périodique à 1 Hz, amplitude de 3 cm, prête : elle part au clic sur Activer.', 'Balise 1 à 1 m de la source.', 'Graphe y(t) de la balise.'],
    motsCles: 'periodique sinusoidale motif elementaire forme signal periode'
  }),

  // ── Période, longueur d'onde et célérité ────────────────────────────
  // Flèche λ, une balise et les deux graphes côte à côte ; sections du milieu
  // et des valeurs dépliées : λ dépend de la source et du milieu.
  // Son à 0,80 Hz : T = 1,25 s, λ ≈ 15,5 cm.
  notionAide({
    id: 'periodes-son', onglet: 'son', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.periodes,
    r: { mode: 'sinus', frequence: 0.8, balises: { 1: 10 }, graphe: 'both', lambda: true },
    sections: ['Propriétés du milieu', 'Propriétés de l\'onde'],
    resume: 'Source sinusoïdale prête, flèche λ, graphes ΔP(x) et ΔP(t) côte à côte.',
    parametres: ['Fréquence de la source.', 'Rigidité κ et masse volumique ρ du milieu.'],
    reglages: ['Source sinusoïdale à 0,80 Hz, prête : elle part au clic sur Activer.', 'Flèche de longueur d\'onde et balise 1 affichées.', 'Graphes ΔP(x) et ΔP(t) côte à côte.', 'Sections Propriétés du milieu et Propriétés de l\'onde dépliées.'],
    motsCles: 'double periodicite spatiale temporelle lambda periode frequence sinusoidale relation v = lambda / T'
  }),
  // Corde à 1,5 Hz : λ ≈ 1,33 m, près de 4 longueurs d'onde sur 5 m.
  notionAide({
    id: 'double-periodicite', onglet: 'corde', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.periodes,
    r: { mode: 'sinus', frequence: 1.5, balises: { 1: 1 }, graphe: 'both', lambda: true },
    sections: ['Propriétés de la corde', 'Propriétés de l\'onde'],
    resume: 'Source sinusoïdale prête, flèche λ, graphes y(x) et y(t) côte à côte.',
    parametres: ['Fréquence de la source.', 'Tension T et masse linéique μ de la corde.'],
    reglages: ['Source sinusoïdale à 1,5 Hz, prête : elle part au clic sur Activer. Près de quatre longueurs d\'onde sur la corde.', 'Flèche de longueur d\'onde et balise 1 affichées.', 'Graphes y(x) et y(t) côte à côte.', 'Sections Propriétés de la corde et Propriétés de l\'onde dépliées.'],
    motsCles: 'double periodicite spatiale temporelle lambda periode frequence sinusoidale relation v = lambda / T'
  }),
  // Vagues à 1,5 Hz : λ ≈ 11,4 cm, 9 longueurs d'onde sur la largeur.
  notionAide({
    id: 'lambda-frequence', onglet: 'vagues', niveaux: ['premiere'],
    titre: TITRES_NOTIONS.periodes,
    r: { mode: 'sinus', frequence: 1.5, balises: { 1: 0.2 }, graphe: 'both', lambda: true },
    sections: ['Propriétés du milieu', 'Propriétés de l\'onde'],
    resume: 'Source sinusoïdale prête, flèche λ, graphes y(x) et y(t) côte à côte.',
    parametres: ['Fréquence de la source.', 'Profondeur h de l\'eau.'],
    reglages: ['Source sinusoïdale à 1,5 Hz, prête : elle part au clic sur Activer.', 'Flèche de longueur d\'onde et balise 1 affichées.', 'Graphes y(x) et y(t) côte à côte.', 'Sections Propriétés du milieu et Propriétés de l\'onde dépliées.'],
    motsCles: 'double periodicite spatiale temporelle lambda periode frequence sinusoidale cercles relation v = lambda / T'
  }),

  // ── Points en phase et en opposition de phase ───────────────────────
  // Deux balises distantes d'une longueur d'onde, donc en phase au départ, avec
  // la flèche λ pour juger l'écart et le graphe temporel des deux points.
  // Son à 1 Hz : λ ≈ 12,4 cm, il reste de la place pour glisser la balise 2.
  notionAide({
    id: 'phase-son', onglet: 'son', niveaux: ['premiere', 'terminale'],
    titre: TITRES_NOTIONS.phase,
    r: { mode: 'sinus', frequence: 1, balisesLambda: { 1: 1, 2: 2 }, graphe: 'dpt', lambda: true },
    resume: 'Onde sinusoïdale, deux balises distantes de λ, graphe ΔP(t).',
    parametres: ['Position de la balise 2, en la faisant glisser : à 18,6 cm, l\'écart vaut λ/2.'],
    reglages: ['Source sinusoïdale à 1 Hz, prête : elle part au clic sur Activer. Longueur d\'onde d\'environ 12 cm.', 'Balises 1 et 2 écartées d\'une longueur d\'onde.', 'Flèche de longueur d\'onde affichée.', 'Graphe ΔP(t) des deux balises.'],
    motsCles: 'phase opposition de phase dephasage balise lambda demi longueur d onde'
  }),
  // Corde à 1 Hz : λ = 2 m tout rond (c = 2 m/s).
  notionAide({
    id: 'phase', onglet: 'corde', niveaux: ['premiere', 'terminale'],
    titre: TITRES_NOTIONS.phase,
    r: { mode: 'sinus', frequence: 1, balises: { 1: 1, 2: 3 }, graphe: 'dpt', lambda: true },
    resume: 'Onde sinusoïdale de λ = 2 m, deux balises distantes de λ, graphe y(t).',
    parametres: ['Position de la balise 2, en la faisant glisser : à 2 m, l\'écart vaut λ/2.'],
    reglages: ['Source sinusoïdale à 1 Hz, prête : elle part au clic sur Activer. Longueur d\'onde de 2 m.', 'Balise 1 à 1 m, balise 2 à 3 m : écart d\'une longueur d\'onde.', 'Flèche de longueur d\'onde affichée.', 'Graphe y(t) des deux balises.'],
    motsCles: 'phase opposition de phase dephasage balise lambda demi longueur d onde'
  }),
  // Vagues : balises à 2λ et 3λ de la source, à côté de la flèche λ.
  notionAide({
    id: 'phase-vagues', onglet: 'vagues', niveaux: ['premiere', 'terminale'],
    titre: TITRES_NOTIONS.phase,
    r: { mode: 'sinus', frequence: 1.5, balisesLambda: { 1: 2, 2: 3 }, graphe: 'dpt', lambda: true },
    resume: 'Ondes circulaires, deux balises distantes de λ, graphe y(t).',
    parametres: ['Position de la balise 2, en la faisant glisser : à 28,6 cm, l\'écart vaut λ/2.'],
    reglages: ['Source sinusoïdale à 1,5 Hz, prête : elle part au clic sur Activer. Longueur d\'onde d\'environ 11 cm.', 'Balises 1 et 2 écartées d\'une longueur d\'onde.', 'Flèche de longueur d\'onde affichée.', 'Graphe y(t) des deux balises.'],
    motsCles: 'phase opposition de phase dephasage balise lambda demi longueur d onde cercles'
  }),

  // ── Atténuation ─────────────────────────────────────────────────────
  // Graphe spatial : l'enveloppe se lit d'un coup d'œil. Son : à une
  // dimension, seule l'absorption existe.
  notionAide({
    id: 'attenuation-son', onglet: 'son', niveaux: ['terminale'],
    titre: 'Atténuation par absorption',
    r: { mode: 'sinus', frequence: 0.95, attenuation: 0.4, pression: true, graphe: 'dpx' },
    sections: ['Propriétés du milieu'],
    resume: 'Onde sonore dans un milieu absorbant, graphe ΔP(x).',
    parametres: ['Atténuation du milieu.'],
    reglages: ['Source sinusoïdale à 0,95 Hz, prête : elle part au clic sur Activer.', 'Atténuation du milieu réglée à 0,40.', 'Tube colorié selon la pression.', 'Graphe ΔP(x) affiché sous le tube.', 'Section Propriétés du milieu dépliée.'],
    motsCles: 'attenuation absorption amplitude intensite sonore amortissement'
  }),
  // Vagues : atténuation géométrique au départ, l'absorption s'ajoute ou la
  // remplace depuis la même section.
  notionAide({
    id: 'attenuation-vagues', onglet: 'vagues', niveaux: ['terminale'],
    titre: 'Atténuation géométrique et atténuation par absorption',
    r: { mode: 'sinus', frequence: 1.5, amplitude: 3, geometrique: true, graphe: 'dpx' },
    sections: ['Propriétés du milieu'],
    resume: 'Ondes circulaires, les deux atténuations réglables, graphe y(x).',
    parametres: ['Atténuation géométrique, avec son bouton.', 'Atténuation par absorption, avec le curseur Atténuation.'],
    reglages: ['Source sinusoïdale à 1,5 Hz, prête : elle part au clic sur Activer.', 'Amplitude de 3, atténuation géométrique activée, absorption nulle.', 'Graphe y(x) le long de l\'axe qui passe par la source.', 'Section Propriétés du milieu dépliée.'],
    motsCles: 'attenuation geometrique absorption amplitude distance cercles amortissement'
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
    image: 'images/aide/animation-{onglet}.webp',
    html: `
      <p data-fleche="1"><strong>Mettre en pause</strong> : cliquer sur Pause. Le bouton Reprendre relance l'animation.</p>
      <p data-fleche="2"><strong>Tout effacer</strong> : cliquer sur RAZ. L'onde disparaît et le chronomètre revient à zéro.</p>
      <p data-fleche="3"><strong>Ralentir l'animation</strong> : déplacer le curseur Vitesse, de ×1 à ×0,1. Le chronomètre et les graphes suivent le temps ralenti.</p>`
  },

  // ── Source : une rubrique par onglet (types d'onde différents) ──
  {
    id: 'source-son', titre: 'Source', onglets: ['son'],
    motsCles: 'haut-parleur membrane activer impulsion sinusoidale frequence emettre',
    image: 'images/aide/source-son.webp',
    html: `
      <p data-fleche="1"><strong>Choisir le type d'onde</strong> : choisir Impulsion ou Sinusoïdale dans la liste de la source, en haut à gauche de l'animation.</p>
      <p><strong>Changer de type d'onde</strong> : choisir un autre type dans la liste. L'émission en cours s'arrête.</p>
      <p data-fleche="2"><strong>Émettre l'onde</strong> : cliquer sur Activer. En Impulsion, chaque clic envoie une nouvelle perturbation. En Sinusoïdale, le bouton lance puis arrête l'émission.</p>
      <p data-fleche="3"><strong>Régler la fréquence</strong> : déplacer le curseur Fréquence. Il n'est utilisable qu'en Sinusoïdale.</p>`
  },
  {
    id: 'source-corde', titre: 'Source', onglets: ['corde'],
    motsCles: 'vibreur pot vibrant activer impulsion sinusoidale periodique libre frequence amplitude',
    image: 'images/aide/source-corde.webp',
    html: `
      <p data-fleche="1"><strong>Choisir le type d'onde</strong> : choisir Impulsion, Sinusoïdale, Périodique ou Libre dans la liste de la source, en haut à gauche de l'animation.</p>
      <p><strong>Émettre un signal périodique non sinusoïdal</strong> : choisir Périodique. Le vibreur répète le même motif à chaque période.</p>
      <p><strong>Secouer la corde à la main</strong> : choisir Libre, puis faire glisser verticalement l'extrémité de la corde avec la souris.</p>
      <p data-fleche="2"><strong>Émettre l'onde</strong> : cliquer sur Activer. En Impulsion, chaque clic envoie une nouvelle perturbation. En Sinusoïdale et en Périodique, le bouton lance puis arrête l'émission.</p>
      <p data-fleche="3"><strong>Régler la fréquence et l'amplitude</strong> : déplacer les curseurs de la source. La fréquence n'est utilisable qu'en Sinusoïdale et en Périodique.</p>`
  },
  {
    id: 'source-vagues', titre: 'Source', onglets: ['vagues'],
    motsCles: 'source S activer impulsion sinusoidale frequence amplitude cercles',
    image: 'images/aide/source-vagues.webp',
    html: `
      <p data-fleche="1"><strong>Choisir le type d'onde</strong> : choisir Impulsion ou Sinusoïdale dans la liste de la source, en haut à gauche de l'animation.</p>
      <p data-fleche="2"><strong>Émettre l'onde</strong> : cliquer sur Activer. La source S, au centre du bassin, émet des ondes circulaires. En Sinusoïdale, le bouton lance puis arrête l'émission.</p>
      <p><strong>Arrêter la source</strong> : cliquer à nouveau sur Activer. Les vagues déjà émises poursuivent leur route.</p>
      <p data-fleche="3"><strong>Régler la fréquence et l'amplitude</strong> : déplacer les curseurs de la source. La fréquence n'est utilisable qu'en Sinusoïdale.</p>`
  },

  {
    id: 'chronometre', titre: 'Chronomètre', onglets: TOUS_AIDE,
    motsCles: 'chronometre duree mesurer temps lier periode',
    image: 'images/aide/chronometre.webp',
    html: `
      <p data-fleche="1"><strong>Mesurer une durée</strong> : cliquer sur ▶ pour lancer le chronomètre, puis à nouveau pour l'arrêter. Le bouton ⟲ le remet à zéro.</p>
      <p data-fleche="2"><strong>Lancer le chronomètre avec la source</strong> : cocher Lier. Le chronomètre démarre au clic sur Activer.</p>
      <p data-fleche="3"><strong>Compter en périodes</strong> : cliquer sur T. La durée s'affiche en nombre de périodes. Il faut pour cela une source périodique.</p>
      <p data-fleche="4"><strong>Temps mesuré</strong> : c'est le temps de la simulation. Le chronomètre s'arrête avec la pause et suit la vitesse d'animation.</p>`
  },

  // ── Propriétés du milieu : propres à chaque onglet ──
  {
    id: 'milieu-son', titre: 'Propriétés du milieu', onglets: ['son'],
    motsCles: 'masse volumique rho rigidite kappa module compressibilite K gaz solide attenuation celerite',
    image: 'images/aide/milieu-son.webp',
    html: `
      <p data-fleche="1"><strong>Changer la masse des molécules</strong> : déplacer le curseur Masse volumique ρ. La taille des points grandit avec la masse.</p>
      <p data-fleche="2"><strong>Changer la rigidité du milieu</strong> : déplacer le curseur Rigidité κ, de 0 pour un gaz à 1 pour un solide. Le module de compressibilité K correspondant s'affiche dessous.</p>
      <p data-fleche="3"><strong>Atténuer l'onde</strong> : déplacer le curseur Atténuation. À 0, l'onde garde son amplitude tout le long du tube.</p>`
  },
  {
    id: 'milieu-corde', titre: 'Propriétés de la corde', onglets: ['corde'],
    motsCles: 'aspect continu discret masse lineique mu tension attenuation celerite points materiels',
    image: 'images/aide/milieu-corde.webp',
    html: `
      <p data-fleche="1"><strong>Voir les points de la corde</strong> : choisir l'aspect Discret. La corde est dessinée comme une chaîne de points matériels.</p>
      <p data-fleche="2"><strong>Changer la masse de la corde</strong> : déplacer le curseur Masse linéique μ, la masse d'un mètre de corde.</p>
      <p data-fleche="3"><strong>Tendre la corde</strong> : déplacer le curseur Tension T, la force qui tire sur la corde.</p>
      <p data-fleche="4"><strong>Atténuer l'onde</strong> : déplacer le curseur Atténuation. À 0, l'onde garde son amplitude tout le long de la corde.</p>`
  },
  {
    id: 'milieu-vagues', titre: 'Propriétés du milieu', onglets: ['vagues'],
    motsCles: 'profondeur h pesanteur g attenuation geometrique celerite',
    image: 'images/aide/milieu-vagues.webp',
    html: `
      <p data-fleche="1"><strong>Changer la profondeur de l'eau</strong> : déplacer le curseur Profondeur h.</p>
      <p data-fleche="2"><strong>Changer la pesanteur</strong> : déplacer le curseur Pesanteur g. Le curseur s'arrête de lui-même sur 9,81 m/s².</p>
      <p data-fleche="3"><strong>Atténuer l'onde</strong> : déplacer le curseur Atténuation. À 0, l'onde ne perd pas d'énergie en route.</p>
      <p data-fleche="4"><strong>Répartir l'énergie sur le cercle</strong> : cliquer sur Atténuation géométrique. L'amplitude diminue en s'éloignant de la source, comme sur une vraie cuve.</p>`
  },

  {
    id: 'options', titre: 'Options', onglets: ['son', 'corde'],
    motsCles: 'afficher graphe longueur d onde lambda fleche',
    image: 'images/aide/options-{onglet}.webp',
    html: `
      <p data-fleche="1"><strong>Afficher le graphe</strong> : cliquer sur Afficher graphe. Le graphe s'ouvre sous l'animation.</p>
      <p data-fleche="2"><strong>Afficher la longueur d'onde</strong> : cliquer sur Afficher la longueur d'onde. Une flèche de longueur λ apparaît sur l'onde. Elle se fait glisser pour la caler sur deux crêtes.</p>
      <p><strong>Quand le bouton est grisé</strong> : la longueur d'onde n'existe que pour une source périodique. Choisir Sinusoïdale pour l'utiliser.</p>`
  },
  {
    id: 'options-vagues', titre: 'Options', onglets: ['vagues'],
    motsCles: 'afficher graphe longueur d onde lambda fleche',
    image: 'images/aide/options-vagues.webp',
    html: `
      <p data-fleche="1"><strong>Afficher le graphe</strong> : cliquer sur Afficher graphe. Le graphe s'ouvre sous l'animation.</p>
      <p data-fleche="2"><strong>Afficher la longueur d'onde</strong> : cliquer sur Afficher la longueur d'onde. Une flèche de longueur λ apparaît sur l'onde.</p>
      <p><strong>Quand le bouton est grisé</strong> : la longueur d'onde n'existe que pour une source périodique. Choisir Sinusoïdale pour l'utiliser.</p>`
  },

  // ── Graphe et balises : légendes différentes selon l'onglet ──
  {
    id: 'graphe-son', titre: 'Graphe et balises', onglets: ['son'],
    motsCles: 'graphe balise surpression delta P spatial temporel simultane reticule splitter',
    image: 'images/aide/graphe-son.webp',
    html: `
      <p data-fleche="1"><strong>Voir l'onde le long du tube</strong> : choisir ΔP(x) — spatial. Le graphe montre la surpression en chaque point du tube, à l'instant présent.</p>
      <p data-fleche="2"><strong>Voir l'onde en un point</strong> : cliquer sur Balise 1 ou Balise 2, au-dessus de l'animation, puis choisir ΔP(t) — temporel. Le graphe montre la surpression à l'endroit de chaque balise, au cours du temps.</p>
      <p data-fleche="3"><strong>Déplacer une balise</strong> : la faire glisser le long du tube.</p>
      <p data-fleche="4"><strong>Afficher les deux graphes</strong> : choisir Simultané.</p>
      <p data-fleche="5"><strong>Lire une valeur</strong> : cliquer sur + à droite du graphe, puis survoler la courbe.</p>
      <p data-fleche="6"><strong>Agrandir le graphe</strong> : faire glisser la barre qui sépare l'animation du graphe.</p>`
  },
  {
    id: 'graphe-corde', titre: 'Graphe et balises', onglets: ['corde'],
    motsCles: 'graphe balise elongation y spatial temporel simultane reticule splitter',
    image: 'images/aide/graphe-corde.webp',
    html: `
      <p data-fleche="1"><strong>Voir la corde à un instant</strong> : choisir y(x) — spatial. Le graphe montre l'élongation de chaque point de la corde, à l'instant présent.</p>
      <p data-fleche="2"><strong>Voir le mouvement d'un point</strong> : cliquer sur Balise 1 ou Balise 2, au-dessus de l'animation, puis choisir y(t) — temporel. Le graphe montre l'élongation du point marqué par chaque balise, au cours du temps.</p>
      <p data-fleche="3"><strong>Déplacer une balise</strong> : la faire glisser le long de la corde.</p>
      <p data-fleche="4"><strong>Afficher les deux graphes</strong> : choisir Simultané.</p>
      <p data-fleche="5"><strong>Lire une valeur</strong> : cliquer sur + à droite du graphe, puis survoler la courbe.</p>
      <p data-fleche="6"><strong>Agrandir le graphe</strong> : faire glisser la barre qui sépare l'animation du graphe.</p>`
  },
  {
    id: 'graphe-vagues', titre: 'Graphe et balises', onglets: ['vagues'],
    motsCles: 'graphe balise hauteur y spatial temporel axe simultane reticule',
    image: 'images/aide/graphe-vagues.webp',
    html: `
      <p data-fleche="1"><strong>Voir l'onde le long d'un axe</strong> : choisir y(x) — spatial. Le graphe montre la hauteur de l'eau le long de la ligne pointillée qui passe par la source.</p>
      <p data-fleche="2"><strong>Voir le mouvement d'un point</strong> : cliquer sur Balise 1 ou Balise 2, au-dessus de l'animation, puis choisir y(t) — temporel. Le graphe montre la hauteur de l'eau à l'endroit de chaque balise, au cours du temps.</p>
      <p data-fleche="3"><strong>Déplacer une balise</strong> : la faire glisser n'importe où dans le bassin. Près de la ligne pointillée, elle s'y accroche.</p>
      <p data-fleche="4"><strong>Afficher les deux graphes</strong> : choisir Simultané.</p>
      <p data-fleche="5"><strong>Lire une valeur</strong> : cliquer sur + à droite du graphe, puis survoler la courbe.</p>`
  },

  {
    id: 'onde', titre: 'Propriétés de l\'onde', onglets: TOUS_AIDE,
    motsCles: 'celerite frequence periode longueur d onde lambda c T f valeurs',
    image: 'images/aide/onde-{onglet}.webp',
    html: `
      <p data-fleche="1"><strong>Lire la célérité</strong> : déplier la section Propriétés de l'onde. Elle affiche la célérité c et la formule qui la donne.</p>
      <p data-fleche="2"><strong>Lire f, T et λ</strong> : choisir une source périodique. La section affiche aussi la fréquence, la période et la longueur d'onde, rangées selon ce qui les impose.</p>`
  },

  // ── Zones propres à un onglet ──
  {
    id: 'particules', titre: 'Particules du tube', onglets: ['son'],
    motsCles: 'colorier pression couleur selectionner particules suivre ctrl maj',
    image: 'images/aide/particules.webp',
    html: `
      <p data-fleche="1"><strong>Colorier selon la pression</strong> : cliquer sur Colorier selon la pression, au-dessus de l'animation. Les zones en surpression virent au rose, celles en dépression au jaune.</p>
      <p data-fleche="2"><strong>Suivre des particules</strong> : cliquer sur Sélectionner des particules, puis cliquer dans le tube. Les particules proches du clic sont mises en évidence.</p>
      <p><strong>Ajouter ou retirer des particules</strong> : <kbd>Ctrl</kbd> + clic en ajoute, <kbd>Maj</kbd> + clic en retire.</p>
      <p><strong>Quand la sélection est grisée</strong> : le coloriage selon la pression est actif. Le désactiver pour sélectionner des particules.</p>`
  },
  {
    id: 'vue-coupe', titre: 'Vue en coupe', onglets: ['vagues'],
    motsCles: 'vue coupe dessus profil bassin',
    image: 'images/aide/vue-coupe.webp',
    html: `
      <p data-fleche="1"><strong>Voir le bassin de profil</strong> : cliquer sur Vue en coupe, au-dessus de l'animation. Le bassin pivote pour montrer la surface de l'eau le long de l'axe.</p>
      <p data-fleche="1"><strong>Revenir à la vue du dessus</strong> : cliquer sur Vue du dessus.</p>
      <p data-fleche="2"><strong>Balises en vue en coupe</strong> : seules les balises posées sur l'axe, à droite de la source, restent affichées.</p>`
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

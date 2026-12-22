'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs, dans
//    l'ordre du programme de Terminale. Chaque notion repart de zéro, puis
//    choisit les valeurs qui la rendent la plus visible en classe.
//  - RUBRIQUES : le mode d'emploi, pour tous, une rubrique par section du
//    panneau, plus la scène. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

// Pose la valeur d'un curseur comme si l'utilisateur l'avait réglée
function curseurAide(id, v) {
  const c = document.getElementById(id);
  c.value = v;
  c.dispatchEvent(new Event('input', { bubbles: true }));
}

// Remet la page dans son état de départ, puis applique les réglages r :
// f1, f2 (cm), alpha (°), lunette (mode Lunette, sinon Libre), distance
// (O₁O₂ en cm, mode Libre), oeil (écart oculaire–œil en cm), legende, mode,
// marges : [gauche, droite], place à garder autour du montage, en cm.
function reglerLunetteAide(r) {
  // Départ propre. Le mode Construction se quitte en premier, car il rend
  // alors les réglages d'avant.
  setRayMode('instant');
  if (sim.oeilActif)    toggleOeil();
  if (sim.legendeActif) toggleLegende();
  setSystemMode('libre');
  reglerVitesse(SPEED_VALS.length - 1);
  document.getElementById('drag-hint').classList.add('hidden');

  curseurAide('sl-nrays', 3);
  curseurAide('sl-alpha', r.alpha);
  curseurAide('sl-f1', r.f1);
  curseurAide('sl-f2', r.f2);
  sim.x1 = 60;
  sim.x2 = sim.x1 + (r.distance ?? r.f1 + r.f2);
  sim.eyeGapCm = r.oeil ?? 20;
  sim.xOeil = sim.x2 + sim.eyeGapCm;
  if (r.lunette) setSystemMode('lunette');
  if (r.legende) toggleLegende();
  if (r.oeil)    toggleOeil();
  if (r.mode)    setRayMode(r.mode);   // à l'arrêt, au départ du tracé

  // Cadrage : le montage et ses marges occupent toute la largeur
  const [g, d] = r.marges;
  sim.zoom = Math.min(ZOOM_MAX, sim.W / (sim.x2 + d - (sim.x1 - g)) / sim.baseScale);
  applyScale();
  sim.originXpx = -(sim.x1 - g) * sim.scale;
  compute();
  sim.rayMode === 'instant' ? draw() : restartAnim();
}

const NOTIONS_AIDE = [
  {
    id: 'reglage', titre: 'Réglage d\'une lunette afocale',
    niveaux: ['terminale'],
    motsCles: 'afocal regler foyers confondus F\'1 F2 distance oculaire objectif rayons paralleles image a l\'infini',
    resume: 'L\'oculaire est mal placé : les rayons ressortent de la lunette sans être parallèles.',
    parametres: ['Position de l\'oculaire L₂, à faire glisser sur l\'axe'],
    reglages: [
      'Mode Libre, lentilles déplaçables séparément',
      'f\'₁ = 50 cm et f\'₂ = 20 cm',
      'Lentilles distantes de 95 cm, foyers F\'₁ et F₂ séparés',
      'Angle α de 10°'
    ],
    sections: [],
    // F'₁ et F₂ séparés de 25 cm : l'image finale A₂B₂ est dans la vue, et la
    // convergence des rayons saute aux yeux. L'oculaire a un long trajet à
    // faire vers la gauche avant de s'accrocher à 70 cm.
    illustrer() { reglerLunetteAide({ f1: 50, f2: 20, alpha: 10, distance: 95, marges: [25, 45] }); }
  },
  {
    id: 'construction', titre: 'Construction du faisceau émergent d\'une lunette afocale',
    niveaux: ['terminale'],
    motsCles: 'construire tracer etapes schema faisceau emergent rayons image intermediaire objectif oculaire point objet infini',
    resume: 'Le faisceau issu d\'un point à l\'infini se construit étape par étape à travers les deux lentilles.',
    parametres: ['Étapes de la construction', 'Angle α des rayons incidents'],
    reglages: [
      'Mode Construction, avant la première étape',
      'f\'₁ = 50 cm et f\'₂ = 20 cm',
      'Angle α de 10°',
      'Noms de l\'objectif et de l\'oculaire affichés'
    ],
    sections: ['Paramètres'],
    // f'₁ > f'₂ : l'image finale est bien plus grande que l'objet, comme dans une
    // vraie lunette. À 10°, A₁B₁ mesure 9 cm : assez pour placer B₁ et la
    // droite (B₁O₂) sans confusion, et B'∞ reste dans la vue.
    illustrer() { reglerLunetteAide({ f1: 50, f2: 20, alpha: 10, lunette: true, legende: true, mode: 'construction', marges: [25, 40] }); }
  },
  {
    id: 'grossissement', titre: 'Grossissement d\'une lunette afocale',
    niveaux: ['terminale'],
    motsCles: 'grossissement G rapport angles alpha diametre apparent focales demonstration expression petits angles',
    resume: 'Les angles α et α\' et l\'image intermédiaire sont visibles sur le schéma complet.',
    parametres: ['Distance focale f\'₁ de l\'objectif', 'Distance focale f\'₂ de l\'oculaire'],
    reglages: [
      'Lunette réglée, tracé complet',
      'f\'₁ = 60 cm et f\'₂ = 20 cm',
      'Angle α de 5°',
      'Section Valeurs repliée, car elle affiche le grossissement'
    ],
    sections: ['Paramètres'],
    // f'₁/f'₂ = 3 tombe juste. À 5°, α' = 14,7° : le rapport des angles vaut
    // 2,9, encore proche de 3. À 15°, il tomberait à 2,6. La marge de droite
    // garde l'oculaire dans la vue jusqu'à f'₁ = 100 cm.
    illustrer() { reglerLunetteAide({ f1: 60, f2: 20, alpha: 5, lunette: true, marges: [25, 45] }); }
  },
  {
    id: 'oeil', titre: 'Observation à l\'œil à travers une lunette afocale',
    niveaux: ['terminale'],
    motsCles: 'oeil retine cristallin accommoder observation image finale infini',
    resume: 'L\'œil placé derrière l\'oculaire reçoit les rayons, qui se croisent sur la rétine.',
    parametres: ['Position de l\'œil, à faire glisser sur l\'axe', 'Angle α des rayons incidents'],
    reglages: [
      'Lunette réglée, œil ajouté derrière l\'oculaire',
      'f\'₁ = 30 cm et f\'₂ = 15 cm',
      'Angle α de 10°'
    ],
    sections: ['Paramètres'],
    // Lunette courte : l'œil, large de 5 cm, paraît plus grand. À 22 cm de
    // l'oculaire, les trois rayons encadrent l'axe en arrivant au cristallin,
    // et F'₂ reste lisible devant lui.
    illustrer() { reglerLunetteAide({ f1: 30, f2: 15, alpha: 10, lunette: true, oeil: 22, marges: [15, 35] }); }
  }
];

const RUBRIQUES_AIDE = [
  {
    id: 'scene', titre: 'Schéma',
    motsCles: 'glisser deplacer lentille fond zoom molette pincer echelle defaut recentrer foyers aimant',
    image: 'images/aide/scene.webp',
    html: `
      <p data-fleche="1"><strong>Déplacer une lentille</strong> : la faire glisser le long de l'axe optique. En mode Lunette, les deux lentilles se déplacent ensemble.</p>
      <p data-fleche="2"><strong>Confondre les foyers</strong> : approcher F'₁ de F₂ en mode Libre. La lentille s'accroche toute seule quand ils se touchent.</p>
      <p data-fleche="3"><strong>Changer d'échelle</strong> : tourner la molette. Sur un écran tactile, pincer avec deux doigts. La barre d'échelle, en bas à gauche, indique les longueurs.</p>
      <p><strong>Se déplacer le long de l'axe</strong> : faire glisser le fond du schéma.</p>
      <p data-fleche="4"><strong>Revenir à la vue de départ</strong> : cliquer sur Défaut. Un double clic sur le fond fait de même.</p>`
  },
  {
    id: 'systeme', titre: 'Mode système',
    motsCles: 'libre lunette afocal distance lentilles',
    image: 'images/aide/systeme.webp',
    html: `
      <p data-fleche="1"><strong>Placer les lentilles librement</strong> : choisir Libre. Chaque lentille se déplace seule.</p>
      <p data-fleche="2"><strong>Régler la lunette automatiquement</strong> : choisir Lunette. Les foyers F'₁ et F₂ sont confondus. Ils le restent quand une distance focale change.</p>`
  },
  {
    id: 'mode', titre: 'Mode d\'affichage',
    motsCles: 'instantane propagation lancer pause raz rembobiner vitesse animation',
    image: 'images/aide/mode.webp',
    html: `
      <p data-fleche="1"><strong>Afficher tous les rayons</strong> : choisir Instantané. Le tracé complet apparaît d'un coup.</p>
      <p data-fleche="2"><strong>Faire avancer les rayons</strong> : choisir Propagation, puis cliquer sur Lancer. Pause arrête les rayons où ils sont. RAZ les ramène au départ.</p>
      <p data-fleche="3"><strong>Revenir en arrière</strong> : maintenir le bouton ⏪ enfoncé.</p>
      <p data-fleche="4"><strong>Ralentir la propagation</strong> : régler le curseur Vitesse.</p>`
  },
  {
    id: 'mode-construction', titre: 'Mode Construction',
    motsCles: 'construction etape suivante precedente lecture raz bandeau consigne tracer rayons plan focal image',
    image: ['images/aide/construction.webp', 'images/aide/construction-schema.webp'],
    html: `
      <p data-fleche="1"><strong>Construire le tracé étape par étape</strong> : choisir Construction. Les rayons sont tracés un par un, comme sur une feuille. La lunette se règle toute seule.</p>
      <p data-fleche="2"><strong>Tracer l'étape suivante</strong> : cliquer sur Étape ▶. Un clic pendant le tracé termine l'étape et lance la suivante.</p>
      <p data-fleche="3"><strong>Revenir en arrière</strong> : cliquer sur ◀ Étape. RAZ efface toute la construction.</p>
      <p data-fleche="4"><strong>Enchaîner les étapes</strong> : cliquer sur Lecture. Un court arrêt laisse le temps de lire chaque étape.</p>
      <hr>
      <p data-fleche="5"><strong>Suivre la construction</strong> : lire le bandeau au-dessus du schéma. Il décrit l'étape en cours.</p>
      <p data-fleche="6"><strong>Modifier la lunette</strong> : faire glisser les lentilles ou régler les curseurs. La construction reste à la même étape.</p>
      <p><strong>Retrouver les autres réglages</strong> : revenir en mode Instantané ou Propagation. Le mode Construction bloque le mode Libre, l'œil et le nombre de rayons.</p>`
  },
  {
    id: 'parametres', titre: 'Paramètres',
    motsCles: 'angle alpha distance focale objectif oculaire nombre de rayons curseur saisir clavier valeur exacte',
    image: 'images/aide/parametres.webp',
    html: `
      <p data-fleche="1"><strong>Incliner les rayons</strong> : régler le curseur Angle α. L'objet est toujours à l'infini. Passer de l'autre côté de zéro change le sens d'inclinaison. Dans la case, un signe − ou + tapé devant la valeur choisit ce sens.</p>
      <p data-fleche="2"><strong>Régler les distances focales</strong> : utiliser les curseurs f'₁ pour l'objectif et f'₂ pour l'oculaire.</p>
      <p data-fleche="3"><strong>Ajouter des rayons</strong> : utiliser le curseur Nombre de rayons.</p>
      <p data-fleche="4"><strong>Saisir une valeur exacte</strong> : cliquer dans la case à côté du curseur, puis taper la valeur. Elle est arrondie au dixième. Entrée valide et Échap annule. Les touches ↑ et ↓ changent la valeur d'un dixième.</p>`
  },
  {
    id: 'options', titre: 'Options',
    motsCles: 'oeil retine cristallin legende objectif oculaire nom',
    image: 'images/aide/options.webp',
    html: `
      <p><strong>Trouver cette section</strong> : choisir le mode Lunette. Elle n'apparaît pas en mode Libre.</p>
      <p data-fleche="1"><strong>Ajouter un œil</strong> : cliquer sur Ajouter un œil. Le cristallin et la rétine apparaissent derrière l'oculaire. L'œil se fait glisser le long de l'axe.</p>
      <p data-fleche="2"><strong>Nommer les lentilles</strong> : cliquer sur Légende. Les mots Objectif et Oculaire s'affichent sous les lentilles.</p>`
  },
  {
    id: 'valeurs', titre: 'Valeurs',
    motsCles: 'valeurs distance image intermediaire grossissement grandissement angle afocal',
    image: 'images/aide/valeurs.webp',
    html: `
      <p data-fleche="1"><strong>Lire les longueurs</strong> : déplier la section Valeurs. Elle donne la distance entre les lentilles, la position et la taille de l'image intermédiaire. Les longueurs sont algébriques.</p>
      <p data-fleche="2"><strong>Lire l'angle de sortie et le grossissement</strong> : régler d'abord la lunette. Sinon, ces cases sont remplacées par la position et la taille de l'image finale. Le grossissement est calculé avec les distances focales.</p>
      <p data-fleche="3"><strong>Savoir si la lunette est réglée</strong> : lire la case Système. L'écart Δ est la distance qui sépare F'₁ et F₂.</p>`
  },
  {
    id: 'export', titre: 'Exporter le schéma',
    motsCles: 'export image png pdf imprimer copier coller enregistrer telecharger exercice cours document noir et blanc carreaux',
    image: 'images/aide/export.webp',
    html: `
      <p><strong>Ouvrir la fenêtre d'export</strong> : cliquer sur Exporter le schéma…, en bas du panneau. L'aperçu reprend les réglages de la page. Les options choisies ici ne changent pas la simulation.</p>
      <p data-fleche="1"><strong>Choisir le fond</strong> : cliquer sur Blanc ou Carreaux.</p>
      <p data-fleche="2"><strong>Préparer un exercice</strong> : choisir Aucun, Avant L₁ ou Avant L₂, sous Rayons. L'image finale est alors décochée. Sa place reste libre sur le schéma pour la construire.</p>
      <p data-fleche="3"><strong>Choisir ce qui apparaît</strong> : cocher ou décocher les rayons, la droite (B₁O₂), les images, les angles, les foyers, les noms, l'œil et l'échelle. Les cases grisées sont sans effet avec les réglages en cours.</p>
      <p data-fleche="4"><strong>Cadrer le schéma</strong> : choisir Au plus près pour couper les bords vides, ou Comme la page. En dessous, la case Noir et blanc prépare l'impression.</p>
      <p data-fleche="5"><strong>Coller le schéma dans un document</strong> : cliquer sur Copier l'image, puis coller dans le document.</p>
      <p data-fleche="6"><strong>Enregistrer un fichier</strong> : choisir l'image ou le PDF. Le PDF tient sur une page A4.</p>`
  }
];

// Deux animations possibles : la propagation des rayons et le tracé d'une
// construction. L'aide n'arrête, puis ne relance, que celle qui avançait.
const pauseAide = {
  propagation: false, construction: null,
  avance() {
    return { propagation: sim.rayMode === 'anim' && !sim.animPaused,
             construction: consEnCours ? { cible: consCible, lecture: consLecture } : null };
  },
  enPause() { const a = this.avance(); return !a.propagation && !a.construction; },
  basculer() {
    if (!this.enPause()) Object.assign(this, this.avance());   // on retient quoi relancer
    if (this.propagation) togglePausePlay();
    if (this.construction) {
      if (consEnCours) { consArreter(); majConstruction(); }
      else consDemarrer(this.construction.cible, this.construction.lecture);
    }
  }
};

Aide.init({
  titre: 'Lunette astronomique',
  pause: { enPause: () => pauseAide.enPause(), basculer: () => pauseAide.basculer() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

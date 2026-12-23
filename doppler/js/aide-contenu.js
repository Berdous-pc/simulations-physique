'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  Une aide par onglet. L'onglet Principe n'a pas de notion : ses modes
//  Libre et Démonstration s'ouvrent déjà avec les bons réglages.
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion repart de zéro, puis choisit les valeurs qui la rendent la plus
//    visible en classe.
//  - RUBRIQUES : le mode d'emploi, une rubrique par section du panneau, plus
//    la scène. Un nom suffit pour ce qui est évident ;
//    une phrase seulement si elle apprend quelque chose.
// ═══════════════════════════════════════════════════════════════════════

const TITRES_AIDE = { 'demonstration': trad('Principe de l\'effet Doppler'), 'vue-de-dessus': trad('Effet Doppler') };

// Pose la valeur d'un curseur comme si l'utilisateur l'avait réglée
function curseurAide(id, v) {
  const c = document.getElementById(id);
  c.value = v;
  c.dispatchEvent(new Event('input', { bubbles: true }));
}

// Remet l'onglet Effet Doppler dans un état connu, à l'arrêt à t = 0. r : {
//   vE (m/s), fE (Hz), ralenti (ms simulées par seconde), calibre (indice dans
//   VD_CALIBRES), scopeE, scopeR (écrans affichés),
//   E: [x, y], R: [x, y] : positions en m, y = 0 au milieu de la scène, vers le bas }
function reglerDessusAide(r) {
  vdArreter();
  vdSetMode('auto');
  const centres = document.getElementById('vd-cb-centres');
  if (!centres.checked) centres.click();
  curseurAide('vd-sl-c', 340);
  curseurAide('vd-sl-fe', r.fE);
  curseurAide('vd-sl-ve', r.vE);
  curseurAide('vd-sl-vr', 0);
  curseurAide('vd-sl-ralenti', r.ralenti);
  curseurAide('vd-sl-calibre', r.calibre);
  // Écrans à leur place d'origine, dans les coins du haut
  for (const [qui, cle] of [['e', 'scopeE'], ['r', 'scopeR']]) {
    const win = document.getElementById('vd-scope-' + qui);
    win.style.left = win.style.right = win.style.top = '';
    delete win.dataset.deplace;
    if (simV[cle] !== !!r[cle]) vdToggleScope(qui);
  }
  _vdDepart = { E: { x: r.E[0], y: r.E[1], dir: 0 }, R: { x: r.R[0], y: r.R[1], dir: Math.PI } };
  vdRaz();
}

const NOTIONS_AIDE = [
  {
    id: 'passage-emetteur', idEn: 'passing-source', titre: 'Passage d\'un émetteur devant un récepteur',
    niveaux: ['terminale'], onglets: ['vue-de-dessus'],
    motsCles: 'decalage doppler observation qualitative ambulance sirene approche eloignement aigu grave frequence recue',
    resume: 'L\'émetteur se rapproche du récepteur, passe tout près de lui, puis s\'en éloigne.',
    parametres: ['Vitesse de l\'émetteur'],
    reglages: [
      'Émetteur à gauche, trajectoire passant à 0,8 m du récepteur',
      'Vitesse de l\'émetteur : 150 m/s',
      'Signal émis et signal reçu affichés',
      'Section Fréquences repliée',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    note: 'RAZ replace l\'émetteur à gauche, pour recommencer.',
    sections: ['Mouvement'],
    // 150 m/s, soit 0,44 c : 7 périodes reçues par écran à l'approche contre 3,5
    // après, la différence se voit sans mesurer. 0,8 m d'écart : E ne recouvre
    // pas R, et le changement reste net. Ralenti 4 : traversée en 18 s.
    illustrer() { reglerDessusAide({ vE: 150, fE: 500, ralenti: 4, calibre: 2, scopeE: true, scopeR: true, E: [0.6, 0], R: [6, 0.8] }); }
  },
  {
    id: 'mesure-vitesse', idEn: 'finding-speed', titre: 'Détermination d\'une vitesse par effet Doppler',
    niveaux: ['terminale'], onglets: ['vue-de-dessus'],
    motsCles: 'decalage doppler mesure vitesse emetteur oscilloscope periode frequence radar exploiter expression velocimetrie',
    resume: 'Le signal émis et le signal reçu se mesurent sur les oscilloscopes. La vitesse de l\'émetteur est masquée.',
    parametres: ['Base de temps des oscilloscopes'],
    reglages: [
      'Émetteur qui se dirige droit vers le récepteur',
      'Fréquence émise de 500 Hz et célérité du son de 340 m/s',
      'Signal émis et signal reçu affichés, base de temps de 2 ms par division',
      'Sections Mouvement et Fréquences repliées, car elles affichent la vitesse et la fréquence reçue',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    note: 'La vitesse à trouver se lit en dépliant la section Mouvement.',
    sections: ['Onde sonore', 'Oscilloscopes'],
    // 60 m/s : 10 périodes émises contre 12 reçues sur un écran de 20 ms, l'écart
    // se mesure bien et la valeur ne se devine pas. E part à 10,4 m de R : le
    // signal reçu remplit l'écran bien avant le passage, vers 43 s de lecture.
    illustrer() { reglerDessusAide({ vE: 60, fE: 500, ralenti: 4, calibre: 3, scopeE: true, scopeR: true, E: [0.6, 0], R: [11, 0] }); }
  },
  {
    id: 'cone-de-mach', idEn: 'mach-cone', titre: 'Mur du son et cône de Mach',
    niveaux: ['terminale'], onglets: ['vue-de-dessus'],
    motsCles: 'supersonique mach 1 bang onde de choc avion vitesse superieure celerite',
    resume: 'L\'émetteur va exactement à la vitesse du son et passe au large du récepteur.',
    parametres: ['Vitesse de l\'émetteur, à augmenter au-delà de 340 m/s'],
    reglages: [
      'Vitesse de l\'émetteur : 340 m/s, égale à la célérité du son',
      'Fréquence émise de 1000 Hz, pour des crêtes nombreuses',
      'Récepteur à 2 m de la trajectoire',
      'Signal reçu affiché',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    note: 'RAZ replace l\'émetteur à gauche, pour recommencer.',
    sections: ['Mouvement'],
    // Mach 1 au départ (choix de l'auteur) : le cône apparaît quand le prof
    // augmente la vitesse. 1000 Hz : crêtes assez serrées pour dessiner son
    // contour. R à 2 m et au milieu : l'onde l'atteint quand E est encore dans
    // la vue, à Mach 1 comme à 600 m/s. Ralenti 2 : traversée en 16 s à Mach 1.
    illustrer() { reglerDessusAide({ vE: 340, fE: 1000, ralenti: 2, calibre: 2, scopeE: false, scopeR: true, E: [0.6, 0], R: [6, 2] }); }
  }
];

const RUBRIQUES_AIDE = [
  // ── Onglet Principe ──────────────────────────────────────────────────
  {
    id: 'scene-principe', titre: 'Schéma', onglets: ['demonstration'],
    motsCles: 'emetteur recepteur vitesse echelle chronometre clignoter membrane particules',
    image: 'images/aide/scene-principe.webp',
    html: `
      <p data-fleche="1"><strong>Émetteur E</strong> : il clignote à chaque début de motif émis.</p>
      <p data-fleche="2"><strong>Récepteur R</strong> : il est fixe et clignote à chaque début de motif reçu.</p>
      <p data-fleche="3"><strong>Échelle</strong></p>
      <p data-fleche="4"><strong>Date</strong></p>`
  },
  {
    id: 'frise', titre: 'Frise du temps', onglets: ['demonstration'],
    motsCles: 'frise temps emissions receptions periode TE TR debuts de motif glisser relier',
    image: 'images/aide/frise.webp',
    html: `
      <p><strong>Afficher la frise</strong> : cocher Frise du temps, dans la section Affichage.</p>
      <p data-fleche="1"><strong>Émissions</strong> : un rond par début de motif émis.</p>
      <p data-fleche="2"><strong>Réceptions</strong> : un rond par début de motif reçu.</p>
      <p data-fleche="3"><strong>Parcourir le temps</strong> : faire glisser la souris sur la frise. L'animation se met en pause.</p>
      <p data-fleche="4"><strong>Liens entre émissions et réceptions</strong> : à cocher dans la section Affichage.</p>`
  },
  {
    id: 'mode', titre: 'Mode', onglets: ['demonstration'],
    motsCles: 'libre demonstration temoin emetteur immobile mobile deux bandes cotes longueur d\'onde',
    image: ['images/aide/mode.webp', 'images/aide/mode-demonstration.webp'],
    html: `
      <p data-fleche="1"><strong>Libre</strong> : un seul émetteur, immobile au départ. Sa vitesse et sa fréquence se règlent pendant la lecture.</p>
      <p data-fleche="2"><strong>Démonstration</strong> : un émetteur immobile et un émetteur mobile, comparés étape par étape pour établir la formule.</p>
      <p>Chaque mode garde ses réglages quand on passe de l'un à l'autre.</p>
      <hr>
      <p data-fleche="3"><strong>Émetteur immobile</strong> : il sert de témoin.</p>
      <p data-fleche="4"><strong>Émetteur mobile</strong> : il part en même temps que le témoin.</p>
      <p data-fleche="5"><strong>Longueurs d'onde λ<sub>E</sub> et λ<sub>R</sub></strong> : les barres se construisent pendant l'animation.</p>
      <p data-fleche="6"><strong>Distance parcourue par l'émetteur pendant une période</strong></p>`
  },
  {
    id: 'type-onde', titre: 'Type d\'onde', onglets: ['demonstration'],
    motsCles: 'son vague eau surface particules membrane motif point trait vert',
    image: ['images/aide/type-onde.webp', 'images/aide/vague.webp'],
    html: `
      <p data-fleche="1"><strong>Son</strong> : une membrane vibre à la place de l'émetteur et les points représentent l'air. Chaque début de motif correspond à une zone où ils sont resserrés.</p>
      <p data-fleche="2"><strong>Vague</strong> : onde à la surface de l'eau.</p>
      <p>Le type d'onde peut changer à tout moment. La date et les réglages sont conservés.</p>
      <hr>
      <p data-fleche="3"><strong>Début d'un motif</strong> : deux motifs voisins ont des couleurs différentes.</p>
      <p data-fleche="4"><strong>Position de l'émetteur à chaque début de motif</strong> : visible en mode Démonstration.</p>`
  },
  {
    id: 'animation-principe', titre: 'Animation', onglets: ['demonstration'],
    motsCles: 'lecture pause raz etape temps curseur vitesse ralentir',
    image: 'images/aide/animation-principe.webp',
    html: `
      <p data-fleche="1"><strong>Lecture et pause</strong> : en mode Libre, l'animation revient au départ quand l'émetteur atteint le récepteur ou sort de l'écran.</p>
      <p data-fleche="2"><strong>Retour au départ</strong> : les réglages sont gardés.</p>
      <p data-fleche="3"><strong>Étape suivante</strong> : l'animation avance puis s'arrête d'elle-même à l'instant clé suivant. Ces deux boutons existent en mode Démonstration.</p>
      <p data-fleche="4"><strong>Étape précédente</strong></p>
      <p data-fleche="5"><strong>Date</strong> : la changer met l'animation en pause.</p>
      <p data-fleche="6"><strong>Vitesse d'animation</strong></p>`
  },
  {
    id: 'emetteur', titre: 'Émetteur', onglets: ['demonstration'],
    motsCles: 'sens rapproche eloigne vitesse vE frequence fE celerite',
    image: 'images/aide/emetteur.webp',
    html: `
      <p data-fleche="1"><strong>Sens du mouvement</strong> : le changer fait repartir l'animation de zéro.</p>
      <p data-fleche="2"><strong>Vitesse de l'émetteur</strong></p>
      <p data-fleche="3"><strong>Fréquence émise</strong></p>
      <p><strong>Changer un réglage en cours de lecture</strong> : en mode Libre, seule l'onde émise ensuite change. En mode Démonstration, toute la scène est recalculée et l'étape reste la même.</p>`
  },
  {
    id: 'affichage-principe', titre: 'Affichage', onglets: ['demonstration'],
    motsCles: 'cotes frise relier demonstration ecrite formule lignes',
    image: ['images/aide/affichage-principe.webp', 'images/aide/demonstration-ecrite.webp'],
    html: `
      <p data-fleche="1"><strong>Longueurs sur la scène</strong> : en mode Démonstration.</p>
      <p data-fleche="2"><strong>Frise du temps</strong></p>
      <p data-fleche="3"><strong>Lien entre chaque émission et sa réception</strong> : la frise doit être affichée.</p>
      <p data-fleche="4"><strong>Démonstration écrite</strong> : en mode Démonstration.</p>
      <hr>
      <p data-fleche="5"><strong>Étape en cours</strong></p>
      <p data-fleche="6"><strong>Étapes à venir</strong> : elles s'allument au fil de l'animation.</p>`
  },
  {
    id: 'valeurs', titre: 'Valeurs', onglets: ['demonstration'],
    motsCles: 'periode longueur d\'onde frequence emission reception TE TR fR lambda',
    image: 'images/aide/valeurs.webp',
    html: `
      <p data-fleche="1"><strong>Grandeurs à l'émission</strong></p>
      <p data-fleche="2"><strong>Grandeurs à la réception</strong></p>
      <p>Le modèle est très ralenti. Ces valeurs ne sont pas celles d'un son dans l'air.</p>`
  },

  // ── Onglet Effet Doppler ─────────────────────────────────────────────
  {
    id: 'scene-dessus', titre: 'Schéma', onglets: ['vue-de-dessus'],
    motsCles: 'emetteur recepteur deplacer glisser orienter fleche cretes cercles echelle date direction rebond',
    image: 'images/aide/scene-dessus.webp',
    html: `
      <p data-fleche="1"><strong>Placer l'émetteur ou le récepteur</strong> : mettre en pause, puis faire glisser E ou R. Pendant la lecture, seul un objet de vitesse nulle peut être déplacé.</p>
      <p>L'émetteur n'émet plus tant qu'il est tenu à la souris.</p>
      <p data-fleche="2"><strong>Orienter un mouvement</strong> : faire glisser le rond au bout de la flèche. L'objet rebondit sur les bords de la scène.</p>
      <p data-fleche="3"><strong>Crête de l'onde</strong> : chaque cercle est centré sur le point où la crête a été émise.</p>
      <p data-fleche="4"><strong>Échelle</strong></p>
      <p data-fleche="5"><strong>Date</strong> : en millisecondes, car l'animation est très ralentie.</p>`
  },
  {
    id: 'animation-dessus', titre: 'Animation', onglets: ['vue-de-dessus'],
    motsCles: 'lecture pause raz ralenti millisecondes vitesse',
    image: 'images/aide/animation-dessus.webp',
    html: `
      <p data-fleche="1"><strong>Lecture et pause</strong></p>
      <p data-fleche="2"><strong>Retour au départ</strong> : l'onde est effacée. L'émetteur et le récepteur retrouvent leur position de départ.</p>
      <p data-fleche="3"><strong>Ralenti</strong> : durée simulée pendant une seconde réelle.</p>`
  },
  {
    id: 'mouvement', titre: 'Mouvement', onglets: ['vue-de-dessus'],
    motsCles: 'automatique souris vitesse emetteur recepteur supersonique poursuite elastique cone de mach',
    image: ['images/aide/mouvement.webp', 'images/aide/mouvement-souris.webp'],
    html: `
      <p data-fleche="1"><strong>Automatique</strong> : les objets avancent à vitesse constante.</p>
      <p data-fleche="2"><strong>Vitesse de l'émetteur</strong> : au-delà de la célérité du son, le cône de Mach apparaît.</p>
      <p data-fleche="3"><strong>Vitesse du récepteur</strong></p>
      <hr>
      <p data-fleche="4"><strong>À la souris</strong> : lancer la lecture, maintenir le clic sur E ou R et éloigner la souris. L'objet la poursuit, d'autant plus vite qu'elle est loin. Il s'arrête au relâchement du clic.</p>
      <p data-fleche="5"><strong>Vitesses mesurées</strong> : celle de l'objet tenu s'affiche aussi sur la scène.</p>
      <p data-fleche="6"><strong>Dépasser la vitesse du son</strong> : sans cette case, la vitesse est limitée à 0,9 c.</p>`
  },
  {
    id: 'onde-sonore', titre: 'Onde sonore', onglets: ['vue-de-dessus'],
    motsCles: 'celerite c frequence fE milieu',
    image: 'images/aide/onde-sonore.webp',
    html: `
      <p data-fleche="1"><strong>Célérité du son</strong></p>
      <p data-fleche="2"><strong>Fréquence émise</strong></p>
      <p>Pendant la lecture, seule l'onde émise ensuite change. L'onde déjà partie garde ses caractéristiques.</p>`
  },
  {
    id: 'oscilloscopes', titre: 'Oscilloscopes', onglets: ['vue-de-dessus'],
    motsCles: 'signal emis recu ecran base de temps figer mesurer periode deplacer fenetre ms/div',
    image: ['images/aide/oscilloscopes.webp', 'images/aide/ecrans.webp'],
    html: `
      <p data-fleche="1"><strong>Écrans des signaux émis et reçu</strong></p>
      <p data-fleche="2"><strong>Base de temps</strong> : elle est la même sur les deux écrans.</p>
      <p data-fleche="3"><strong>Figer les écrans</strong> : l'image est gardée pour la mesurer pendant que l'animation continue.</p>
      <hr>
      <p data-fleche="4"><strong>Déplacer un écran</strong> : le faire glisser par sa barre de titre.</p>
      <p data-fleche="5"><strong>Fermer un écran</strong></p>
      <p data-fleche="6"><strong>Graduations</strong> : en millisecondes. L'écran compte dix divisions.</p>
      <p>Comme en TP, le tracé repart quand le signal passe par zéro en montant. Un signal périodique paraît donc immobile.</p>`
  },
  {
    id: 'frequences', titre: 'Fréquences', onglets: ['vue-de-dessus'],
    motsCles: 'frequence recue emise ecart decalage fR fE',
    image: 'images/aide/frequences.webp',
    html: `
      <p data-fleche="1"><strong>Fréquence émise</strong></p>
      <p data-fleche="2"><strong>Fréquence reçue</strong> : elle s'affiche quand l'onde a atteint le récepteur.</p>
      <p data-fleche="3"><strong>Décalage</strong></p>
      <p>La fréquence reçue n'est pas affichée quand plusieurs ondes arrivent en même temps sur le récepteur, comme dans le cas supersonique.</p>`
  },
  {
    id: 'affichage-dessus', titre: 'Affichage', onglets: ['vue-de-dessus'],
    motsCles: 'points emission cretes centres masquer',
    image: 'images/aide/affichage-dessus.webp',
    html: `
      <p data-fleche="1"><strong>Points d'émission des crêtes</strong> : un petit point vert marque la position de l'émetteur à chaque émission.</p>`
  }
];

Aide.init({
  titre: o => TITRES_AIDE[o],
  onglet: () => activeTab,
  pause: {
    enPause: () => activeTab === 'demonstration' ? !simD.lecture : !simV.lecture,
    basculer() {
      if (activeTab !== 'demonstration') vdBasculerLecture();
      else if (simD.lecture) arreterLecture();
      else demarrerLecture(simD.cible);   // reprend vers l'étape visée
    }
  },
  ouvrirOnglet: o => setMainTab(o),
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

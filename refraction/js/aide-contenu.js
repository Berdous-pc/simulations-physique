'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  Une aide PAR ONGLET (Snell-Descartes, Prisme) : chaque notion et chaque
//  rubrique porte la liste des onglets où elle apparaît.
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion repart de zéro, puis choisit les valeurs qui la rendent la plus
//    visible en classe. Les sections utiles à la démonstration sont dépliées.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
//  La scène est fixe dans les deux onglets : rien à mettre en pause.
// ═══════════════════════════════════════════════════════════════════════

// Pousse une case de la section Affichage jusqu'à l'état voulu
function caseAide(cle, voulu) {
  const c = document.querySelector(`.check-row input[onchange*="'${cle}'"]`);
  if (c.checked !== voulu) c.click();
}

// Remet l'onglet Snell-Descartes à zéro, puis applique r :
// mode 'milieux' (m1, m2, i) ou 'disque' (n, i), valeurs (angles chiffrés)
function reglerSnellAide(r) {
  ['normale', 'rayonInc', 'rayonRefl', 'rayonRefr', 'angles'].forEach(c => caseAide(c, true));
  caseAide('valeurs', r.valeurs !== false);

  // Laser à gauche de la normale, dans les deux modes
  simDM.cote = 1;
  onSelectMilieu(1, r.m1 || 'air');
  onSelectMilieu(2, r.m2 || 'eau');
  document.querySelectorAll('.milieu-n').forEach(c => c.classList.remove('invalide'));
  onSliderIncidence(r.i);

  reinitialiserDisque();
  document.getElementById('sl-n-disque').value = r.n || DD_DEFAUT.n;
  onSliderIndiceDisque(r.n || DD_DEFAUT.n);
  simDD.laser = -90 - r.i;   // −90 : laser sur la normale, au-dessus de la face plane

  setModeSnell(r.mode);
}

// Remet l'onglet Prisme à zéro, puis applique r : source, lambda, milieu, i
function reglerPrismeAide(r) {
  setSourcePrisme('blanche');   // le choix du spectre est inactif en monochromatique
  setSpectrePR('continu');
  caseAide('normales', false);
  onSelectPrisme(r.milieu);
  onSliderLambda(r.lambda || 589);
  reinitialiserPrisme();
  onSliderIncidencePR(r.i);
  setSourcePrisme(r.source);
}

const NOTIONS_AIDE = [

  // ── Onglet Snell-Descartes ──────────────────────────────────────────

  {
    id: 'mesure', titre: 'Tester les lois de Snell-Descartes et déterminer un indice',
    onglets: ['snell-descartes'], niveaux: ['seconde'],
    motsCles: 'demi disque rapporteur plexiglas mesure tp experience serie sinus indice optique milieu determiner reflexion refraction incidence',
    resume: 'Le montage du TP : un demi-disque de plexiglas sur un rapporteur, angles à lire.',
    parametres: ['Position du laser, à faire glisser', 'Indice du demi-disque'],
    reglages: [
      'Mode Demi-disque, rapporteur aligné sur la normale',
      'Angle d\'incidence de 40°',
      'Valeurs des angles et de l\'indice masquées sur le schéma'
    ],
    sections: ['Affichage'],
    // i = 40° : sur une graduation chiffrée, avec r = 25,6° bien écarté de la
    // normale. Affichage dépliée : la case Valeurs des angles donne la réponse.
    illustrer() { reglerSnellAide({ mode: 'disque', i: 40, valeurs: false }); }
  },
  {
    id: 'reflexion-totale', titre: 'Réflexion totale et angle limite',
    onglets: ['snell-descartes'], niveaux: ['seconde'],
    motsCles: 'reflexion totale angle limite critique fibre optique verre air',
    resume: 'Un rayon passe du verre à l\'air, juste avant la disparition du rayon réfracté.',
    parametres: ['Angle d\'incidence', 'Milieu 1'],
    reglages: [
      'Mode Deux milieux, du verre vers l\'air',
      'Angle d\'incidence de 35°, sous l\'angle limite',
      'Trois rayons et valeurs des angles affichés'
    ],
    sections: [],
    // Angle limite verre/air : 41,1°. À 35°, r = 60,7° : le rayon réfracté est
    // encore net, et il reste 6° pour le voir se coucher puis disparaître.
    // Mesures repliée : elle donne l'angle limite.
    illustrer() { reglerSnellAide({ mode: 'milieux', m1: 'verre', m2: 'air', i: 35 }); }
  },

  // ── Onglet Prisme ───────────────────────────────────────────────────

  {
    id: 'dispersion', titre: 'Dispersion de la lumière blanche par un prisme',
    onglets: ['prisme'], niveaux: ['seconde'],
    motsCles: 'dispersion spectre continu couleurs arc en ciel decomposition monochromatique longueur d onde lambda deviation indice laser rouge violet',
    resume: 'Un rayon d\'une seule couleur traverse le prisme, avant de passer à la lumière blanche.',
    parametres: ['Longueur d\'onde λ', 'Source, de monochromatique à lumière blanche'],
    reglages: [
      'Source monochromatique rouge, de longueur d\'onde 650 nm',
      'Prisme en verre flint, angle au sommet de 60°',
      'Angle d\'incidence de 54°',
      'Mesures affichées'
    ],
    sections: ['Mesures'], panneauEnHaut: true,   // source et curseur λ sont en haut du panneau
    // Flint : le verre le plus dispersif de la liste. i = 54° : 3,8° entre le
    // rouge et le violet. Une incidence plus faible étale davantage (5,4° à
    // 45°), mais sur un affichage large le spectre sort alors de l'écran.
    // Départ dans le rouge : tout le curseur reste à parcourir vers le violet.
    illustrer() { reglerPrismeAide({ source: 'mono', lambda: 650, milieu: 'flint', i: 54 }); }
  }
];

const RUBRIQUES_AIDE = [

  // ── Onglet Snell-Descartes ──────────────────────────────────────────

  {
    id: 'milieux', titre: 'Deux milieux', onglets: ['snell-descartes'],
    motsCles: 'milieu indice inverser personnalise laser incidence angle curseur glisser',
    image: 'images/aide/milieux.webp',
    html: `
      <p data-fleche="1"><strong>Choisir un milieu</strong> : ouvrir la liste Milieu 1 ou Milieu 2. L'indice s'affiche dans la case de droite.</p>
      <p data-fleche="2"><strong>Saisir un indice</strong> : écrire une valeur entre 1,00 et 3,00 dans la case de droite. Le milieu devient Personnalisé.</p>
      <p data-fleche="3"><strong>Échanger les milieux</strong> : cliquer sur Inverser les milieux.</p>
      <p data-fleche="4"><strong>Orienter le laser</strong> : déplacer le curseur Angle d'incidence. Autre possibilité : faire glisser le laser dans le milieu du haut.</p>`
  },
  {
    id: 'disque', titre: 'Demi-disque', onglets: ['snell-descartes'],
    motsCles: 'demi disque rapporteur couronne aligner normale plexiglas indice laser tourner reinitialiser',
    image: 'images/aide/disque.webp',
    html: `
      <p data-fleche="1"><strong>Changer l'indice</strong> : déplacer le curseur Indice du plexiglas.</p>
      <p data-fleche="2"><strong>Placer le zéro sur la normale</strong> : cliquer sur Aligner le rapporteur sur la normale.</p>
      <p data-fleche="3"><strong>Revenir au montage de départ</strong> : cliquer sur Réinitialiser. L'indice est conservé.</p>`
  },
  {
    id: 'affichage-snell', titre: 'Affichage', onglets: ['snell-descartes'],
    motsCles: 'afficher masquer rayon normale angles valeurs exercice',
    image: 'images/aide/affichage-snell.webp',
    html: `
      <p data-fleche="1"><strong>Afficher ou masquer un élément</strong> : cocher ou décocher sa case. Masquer le rayon incident masque aussi le laser.</p>
      <p data-fleche="2"><strong>Faire mesurer les angles</strong> : décocher Valeurs des angles. Les arcs restent tracés, sans leur valeur. En mode Demi-disque, l'indice est masqué lui aussi sur le schéma.</p>`
  },
  {
    id: 'mesures-snell', titre: 'Mesures', onglets: ['snell-descartes'],
    motsCles: 'mesures angle limite lecture incidence reflexion refraction',
    image: 'images/aide/mesures-snell.webp',
    html: `
      <p data-fleche="1"><strong>Lire les angles</strong> : déplier la section Mesures. Elle donne les trois angles, au dixième de degré.</p>
      <p data-fleche="2"><strong>Lire l'angle limite</strong> : regarder la dernière ligne. L'angle limite n'existe que si le premier milieu a l'indice le plus grand.</p>`
  },

  {
    id: 'scene-disque', titre: 'Rapporteur et demi-disque', onglets: ['snell-descartes'],
    motsCles: 'laser rapporteur demi-disque plexiglas tourner glisser graduation normale',
    image: 'images/aide/scene-disque.webp',
    html: `
      <p><strong>Voir ce montage</strong> : choisir Demi-disque en haut du panneau.</p>
      <p data-fleche="1"><strong>Déplacer le laser</strong> : le faire glisser autour du rapporteur. Il s'accroche tous les 5°.</p>
      <p data-fleche="2"><strong>Tourner le demi-disque</strong> : le faire glisser. Le rapporteur ne le suit pas.</p>
      <p data-fleche="3"><strong>Tourner le rapporteur</strong> : faire glisser sa couronne graduée.</p>`
  },

  // ── Onglet Prisme ───────────────────────────────────────────────────

  {
    id: 'scene-prisme', titre: 'Scène', onglets: ['prisme'],
    motsCles: 'glisser source poignee tourner prisme zoom molette vue ecran loupe agrandi double clic',
    image: 'images/aide/scene-prisme.webp',
    html: `
      <p data-fleche="1"><strong>Déplacer la source</strong> : faire glisser son boîtier.</p>
      <p data-fleche="2"><strong>Orienter la source</strong> : faire glisser sa poignée ronde.</p>
      <p data-fleche="3"><strong>Tourner le prisme</strong> : le faire glisser.</p>
      <p data-fleche="4"><strong>Voir la lumière reçue par l'écran</strong> : regarder l'encart de droite. Il montre l'écran agrandi dix fois.</p>
      <p><strong>Zoomer</strong> : tourner la molette. La vue s'agrandit autour du pointeur. Faire glisser la souris déplace alors la vue.</p>
      <p><strong>Revenir à la vue d'ensemble</strong> : double-cliquer sur la scène.</p>`
  },
  {
    id: 'source-prisme', titre: 'Source', onglets: ['prisme'],
    motsCles: 'lumiere blanche monochromatique longueur d onde lambda couleur',
    image: 'images/aide/source-prisme.webp',
    html: `
      <p data-fleche="1"><strong>Changer de source</strong> : choisir Lumière blanche ou Monochromatique.</p>
      <p data-fleche="2"><strong>Choisir la couleur</strong> : en Monochromatique, déplacer le curseur Longueur d'onde λ.</p>`
  },
  {
    id: 'prisme', titre: 'Prisme', onglets: ['prisme'],
    motsCles: 'materiau verre flint angle sommet rotation incidence reinitialiser',
    image: 'images/aide/prisme.webp',
    html: `
      <p data-fleche="1"><strong>Changer de matériau</strong> : ouvrir la liste. L'indice est écrit entre parenthèses.</p>
      <p data-fleche="2"><strong>Changer la forme du prisme</strong> : déplacer le curseur Angle au sommet A.</p>
      <p data-fleche="3"><strong>Tourner le prisme</strong> : déplacer le curseur Rotation du prisme.</p>
      <p data-fleche="4"><strong>Changer l'angle d'incidence</strong> : déplacer le curseur Angle d'incidence. La source tourne autour du point où le rayon entre dans le prisme.</p>
      <p data-fleche="5"><strong>Revenir au montage de départ</strong> : cliquer sur Réinitialiser. Le matériau et la source sont conservés.</p>`
  },
  {
    id: 'affichage-prisme', titre: 'Affichage', onglets: ['prisme'],
    motsCles: 'normales faces spectre continu discret six couleurs',
    image: 'images/aide/affichage-prisme.webp',
    html: `
      <p data-fleche="1"><strong>Tracer les normales</strong> : cocher Normales aux faces.</p>
      <p data-fleche="2"><strong>Séparer les couleurs</strong> : choisir Spectre discret. La lumière blanche est réduite à six couleurs. Spectre continu les rétablit toutes.</p>`
  },
  {
    id: 'mesures-prisme', titre: 'Mesures', onglets: ['prisme'],
    motsCles: 'mesures indice deviation rouge violet ecart',
    image: 'images/aide/mesures-prisme.webp',
    html: `
      <p data-fleche="1"><strong>Lire l'indice et la déviation</strong> : déplier la section Mesures. En lumière blanche, les valeurs sont données pour le rouge et pour le violet.</p>
      <p><strong>Si un message s'affiche</strong> : le faisceau manque le prisme, ou une réflexion totale s'y produit.</p>`
  }
];

Aide.init({
  titre: onglet => ({ 'snell-descartes': 'Lois de Snell-Descartes', prisme: 'Dispersion par un prisme' })[onglet],
  onglet: () => activeTab,
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

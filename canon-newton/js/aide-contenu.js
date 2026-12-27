// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//  RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ══════════════════════════════════════════════════════════════════════

'use strict';

const RUBRIQUES_AIDE = [
  {
    id: 'scene', titre: 'Zone d\'animation',
    motsCles: 'montagne canon boulet trajectoire chute croix orbite echelle atmosphere rotation zoom molette',
    image: 'images/aide/scene.webp',
    html: `
      <p data-fleche="1"><strong>Montagne</strong> : elle est à la même échelle que la Terre. Le canon est agrandi pour rester visible.</p>
      <p data-fleche="2"><strong>Tir en cours</strong></p>
      <p data-fleche="3"><strong>Tirs précédents</strong> : ils restent affichés pour les comparer.</p>
      <p data-fleche="4"><strong>Point de chute</strong></p>
      <p><strong>Zoomer</strong> : la molette zoome aussi sur l'animation. Un double-clic ramène à la vue d'ouverture.</p>
      <p><strong>Boulet hors de la vue</strong> : une flèche au bord de l'écran indique sa direction et sa distance au centre de la Terre. En vue Boulet, une flèche indique la Terre.</p>
      <p><strong>Boulet qui ne revient pas</strong> : l'animation s'arrête à 120 rayons terrestres et un message s'affiche.</p>
      <p><strong>Modèle</strong> : l'atmosphère et la rotation de la Terre sont négligées. Le boulet ne heurte pas le canon après un tour complet.</p>`
  },
  {
    id: 'controles', titre: 'Contrôles',
    motsCles: 'lancer pause reprendre raz effacer trajectoires vitesse animation',
    image: 'images/aide/controles.webp',
    html: `
      <p data-fleche="1"><strong>Lancer le boulet</strong></p>
      <p data-fleche="2"><strong>Retour au canon</strong> : la trajectoire en cours est effacée. Les tirs précédents restent affichés.</p>
      <p data-fleche="3"><strong>Effacer les tirs précédents</strong></p>
      <p data-fleche="4"><strong>Vitesse d'animation</strong> : elle donne la durée réelle écoulée pendant une seconde d'animation.</p>`
  },
  {
    id: 'tir', titre: 'Paramètres du tir',
    motsCles: 'hauteur montagne angle alpha vitesse initiale v0 clavier saisie curseur repere orbite minimale liberation',
    image: 'images/aide/tir.webp',
    html: `
      <p data-fleche="1"><strong>Hauteur de la montagne</strong> : de 0 à 1 000 km.</p>
      <p data-fleche="2"><strong>Angle de tir</strong> : il est mesuré à partir de l'horizontale.</p>
      <p data-fleche="3"><strong>Vitesse initiale</strong></p>
      <p data-fleche="4"><strong>Valeur précise</strong> : la taper au clavier, puis appuyer sur Entrée.</p>
      <p data-fleche="5"><strong>Vitesse minimale d'orbite et vitesse de libération</strong> : cocher « Repères de vitesse ». Cliquer sur un repère pour régler la vitesse initiale. Les repères s'adaptent à la hauteur et à l'angle.</p>
      <p><strong>Changer un réglage pendant un tir</strong> : le tir s'arrête et sa trajectoire reste affichée.</p>`
  },
  {
    id: 'zoom-vecteurs', titre: 'Zoom et vecteurs',
    motsCles: 'zoom centre suivre canon boulet courbure terre entiere sol vecteur vitesse acceleration force attraction gravitationnelle',
    image: 'images/aide/zoom-vecteurs.webp',
    html: `
      <p data-fleche="1"><strong>Suivre le canon ou le boulet</strong> : la vue Boulet se déplace sans tourner. Le sol peut donc apparaître au-dessus du boulet.</p>
      <p data-fleche="2"><strong>Zoom</strong></p>
      <p data-fleche="3"><strong>Vecteurs affichés</strong> : l'échelle de chaque vecteur est la même pour tous les tirs.</p>`
  }
];

Aide.init({
  titre: 'Canon de Newton',
  pause: { enPause: () => !sim.play, basculer: () => togglePlay() },
  notions: [],
  rubriques: RUBRIQUES_AIDE
});

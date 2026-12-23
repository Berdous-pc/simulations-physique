'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

// Remet la page à plat sur la trajectoire z(t), puis pose le point d'étude
// t0 (s), l'écart dt (s) et la définition du taux ('sym' ou 'avant')
function reglerDeriveeAide(r) {
  stopAnimDt();
  setFonction(0);
  if (sim.fusee) toggleFusee();
  if (sim.chrono) toggleChrono();
  if (sim.showDeriv) toggleGraphDeriv();
  [['ck-tangente', false, toggleTangente], ['ck-cotes', true, toggleCotes], ['ck-coords', false, toggleCoords]]
    .forEach(([id, etat, poser]) => { document.getElementById(id).checked = etat; poser(etat); });
  document.getElementById('sl-fusee-speed').value = 2;
  onFuseeSpeed(2);
  razTout();
  if (r.fusee) { toggleFusee(); toggleChrono(); }
  // t0 multiple du pas des relevés : sinon la chronophotographie retouche dt
  sim.t0 = sim.chronoAncre = r.t0;
  sim.dt = r.dt;
  setEncadrement(r.taux);
  syncDtUI();
  recadre();
  majAffichages();
}

const NOTIONS_AIDE = [
  {
    // Non symétrique : sur une parabole, le taux symétrique vaut exactement
    // le nombre dérivé, la valeur affichée ne bougerait pas. M à 1 s : N reste
    // visible, à gauche de l'encadré
    id: 'nombre-derive', idEn: 'rate-of-change',
    titre: 'Du taux de variation au nombre dérivé', niveaux: ['terminale'],
    motsCles: 'limite secante tangente pente coefficient directeur delta t influence pas de temps',
    resume: 'La sécante s\'approche de la tangente quand l\'écart Δt diminue.',
    parametres: ['Écart Δt', 'Définition du taux'],
    reglages: [
      'Trajectoire z(t) = 3,5 t² + 30',
      'Point M à 1,00 s',
      'Taux non symétrique, calculé de M à N',
      'Écart Δt de 1,00 s'
    ],
    note: 'Cliquer sur Δt → 0, ou déplacer le curseur. En symétrique, la valeur ne change pas : pour une parabole, le taux est égal au nombre dérivé quel que soit Δt.',
    sections: ['Encadrement'], panneauEnHaut: true,
    illustrer() { reglerDeriveeAide({ t0: 1, dt: 1, taux: 'avant' }); }
  },
  {
    id: 'vitesse-derivee-position', idEn: 'velocity-from-position',
    titre: 'La vitesse, dérivée de la position', niveaux: ['terminale'],
    motsCles: 'chronophotographie fusee decollage releves position vitesse instantanee point mobile',
    resume: 'Une fusée décolle et sa position est relevée toutes les secondes.',
    parametres: ['Point d\'étude', 'Écart Δt'],
    reglages: [
      'Décollage de fusée, avec chronophotographie',
      'Un relevé par seconde',
      'Écart Δt de 2,00 s, de part et d\'autre du point étudié',
      'Fusée au sol, vol de 12 s environ'
    ],
    note: 'Cliquer sur Lancer. À l\'arrivée, cliquer sur un point pour lire la vitesse. La courbe de la vitesse s\'ajoute dans les Options, avec Afficher la courbe dérivée.',
    sections: ['Encadrement', 'Options'], panneauEnHaut: true,
    illustrer() { reglerDeriveeAide({ t0: 2, dt: 2, taux: 'sym', fusee: true }); }
  }
];

const RUBRIQUES_AIDE = [
  {
    id: 'graphe', titre: 'Lire et déplacer le graphe',
    motsCles: 'point m a b secante glisser zoom molette vue double-clic pente',
    image: 'images/aide/graphe.webp',
    html: `
      <p data-fleche="1"><strong>Déplacer le point étudié</strong> : faire glisser M le long de la courbe.</p>
      <p data-fleche="2"><strong>Sécante</strong> : elle passe par les deux points qui servent à calculer le taux de variation.</p>
      <p data-fleche="3"><strong>Pente</strong></p>
      <p><strong>Déplacer la vue</strong> : faire glisser le graphe loin de la courbe.</p>
      <p><strong>Zoomer sur M</strong> : tourner la molette. Un double-clic revient à la vue de départ.</p>`
  },
  {
    id: 'fonction', titre: 'Fonction et paramètres',
    motsCles: 'choisir trajectoire oscillateur condensateur cube valeurs par defaut',
    image: 'images/aide/fonction.webp',
    html: `
      <p data-fleche="1"><strong>Choix de la fonction</strong></p>
      <p data-fleche="2"><strong>Paramètres de la fonction</strong></p>
      <p data-fleche="3"><strong>Paramètres de départ</strong></p>`
  },
  {
    id: 'encadrement', titre: 'Encadrement',
    motsCles: 'symetrique non symetrique ecart delta t limite animation',
    image: 'images/aide/encadrement.webp',
    html: `
      <p data-fleche="1"><strong>Position des deux points du calcul</strong> : en Symétrique, ils sont de part et d'autre de M. En Non symétrique, le premier est M.</p>
      <p data-fleche="2"><strong>Écart entre ces points</strong></p>
      <p data-fleche="3"><strong>Faire tendre l'écart vers zéro</strong></p>`
  },
  {
    id: 'options', titre: 'Options',
    motsCles: 'tangente cotes coordonnees courbe derivee chronophotographie releves separateur',
    image: ['images/aide/options.webp', 'images/aide/derivee.webp'],
    html: `
      <p data-fleche="1"><strong>Tangente en M</strong></p>
      <p data-fleche="2"><strong>Écarts Δ sur le graphe</strong></p>
      <p data-fleche="3"><strong>Coordonnées de M</strong></p>
      <p data-fleche="4"><strong>Courbe de la dérivée</strong></p>
      <p data-fleche="5"><strong>Chronophotographie</strong> : le point étudié se choisit alors parmi des relevés réguliers.</p>
      <p data-fleche="6"><strong>Décollage de fusée</strong></p>
      <p>La chronophotographie et le décollage sont réservés à la trajectoire z(t).</p>
      <hr>
      <p data-fleche="7"><strong>Nombre dérivé</strong> : le point de la courbe dérivée est à la verticale de M.</p>
      <p data-fleche="8"><strong>Hauteur des graphes</strong> : faire glisser la barre qui les sépare.</p>`
  },
  {
    id: 'decollage', titre: 'Décollage de fusée',
    motsCles: 'lancer pause rejouer raz vitesse animation rembobiner altitude chronophotographie quitter',
    image: ['images/aide/decollage.webp', 'images/aide/fusee.webp'],
    html: `
      <p data-fleche="1"><strong>Lancer la fusée</strong></p>
      <p data-fleche="2"><strong>Retour au sol</strong></p>
      <p data-fleche="3"><strong>Revenir en arrière</strong> : maintenir le bouton appuyé.</p>
      <p data-fleche="4"><strong>Vitesse d'animation</strong></p>
      <p>Le bouton Quitter le décollage se trouve dans les Options.</p>
      <hr>
      <p data-fleche="5"><strong>Lien entre la fusée et le graphe</strong> : la fusée est à la même hauteur que son point.</p>
      <p data-fleche="6"><strong>Durée du vol</strong> : la pente s'affiche à l'arrivée.</p>`
  },
  {
    id: 'mesures', titre: 'Mesures et réinitialisation',
    motsCles: 'abscisse valeur ecart taux nombre derive pourcentage reinitialiser',
    image: 'images/aide/mesures.webp',
    html: `
      <p data-fleche="1"><strong>Position de M et écarts</strong></p>
      <p data-fleche="2"><strong>Taux de variation</strong> : c'est la pente de la sécante.</p>
      <p data-fleche="3"><strong>Nombre dérivé</strong> : l'écart entre les deux valeurs est écrit en dessous.</p>
      <p data-fleche="4"><strong>Réinitialiser</strong> : la fonction et les options choisies sont conservées.</p>`
  }
];

// Deux animations possibles : le vol et « Δt → 0 ». L'aide arrête celles qui
// tournent et ne relance qu'elles.
let _animAide = { vol: false, dt: false };

Aide.init({
  titre: 'Dérivée d\'une fonction',
  pause: {
    enPause: () => !sim.fuseePlay && !sim.animDt,
    basculer() {
      const arret = sim.fuseePlay || sim.animDt;
      if (arret) _animAide = { vol: sim.fuseePlay, dt: sim.animDt };
      if (_animAide.vol) toggleFuseePlay();
      if (_animAide.dt) lanceAnimDt();
    }
  },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

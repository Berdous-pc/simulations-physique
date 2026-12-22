'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Une
//    seule ici : trois voitures à préparer demandent neuf saisies.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

const NOTIONS_AIDE = [
  {
    // Valeurs choisies par l'utilisateur. La voiture 3 passe tout juste la
    // ligne : elle s'arrêterait à 42,6 m et la course s'achève à 42 m
    id: 'mouvements',
    titre: 'Mouvements rectilignes uniforme et uniformément accéléré', niveaux: ['terminale'],
    motsCles: 'position vitesse acceleration equation horaire courbe droite parabole ralenti freinage trois voitures',
    resume: 'Trois voitures sont prêtes au départ : une uniforme, une accélérée, une ralentie.',
    parametres: ['Conditions initiales', 'Accélération'],
    reglages: [
      'Voiture 1 : départ à 9 m, 7 m/s, accélération nulle',
      'Voiture 2 : 2 m/s au départ, accélération de 4 m/s²',
      'Voiture 3 : 14 m/s au départ, accélération de −2,3 m/s²',
      'Piste de 40 m, course de 5 s environ',
      'Seul le graphe x(t) est affiché'
    ],
    note: 'Cliquer sur Lancer. Les graphes de la vitesse et de l\'accélération s\'ajoutent en bas du panneau.',
    sections: [], panneauEnHaut: true,
    illustrer() {
      razTout();
      sim.voitures = [{ x0: 9, v0: 7, a: 0 }, { x0: 0, v0: 2, a: 4 }, { x0: 0, v0: 14, a: -2.3 }];
      construitVoitures();
      apresModif();
    }
  }
];

const RUBRIQUES_AIDE = [
  {
    id: 'course', titre: 'Graphe et piste',
    motsCles: 'courbe voiture position chronometre depart arrivee origine',
    image: 'images/aide/course.webp',
    html: `
      <p data-fleche="1"><strong>Suivre une voiture</strong> : sa courbe s'écrit pendant la course, dans la même couleur.</p>
      <p data-fleche="2"><strong>Relier le graphe et la piste</strong> : la voiture est à la même hauteur que son point sur la courbe. Le pointillé apparaît quand x(t) est affiché seul.</p>
      <p data-fleche="3"><strong>Lire la durée</strong> : le chronomètre suit la course.</p>
      <p><strong>Repérer la position</strong> : elle est mesurée au centre de la voiture. L'origine est la ligne de départ.</p>`
  },
  {
    id: 'controles', titre: 'Contrôles',
    motsCles: 'lancer pause rejouer raz vitesse animation ralenti rembobiner',
    image: 'images/aide/controles.webp',
    html: `
      <p data-fleche="1"><strong>Lancer la course</strong> : cliquer sur Lancer. Le même bouton la met en pause.</p>
      <p data-fleche="2"><strong>Revenir au départ</strong> : cliquer sur RAZ. Les réglages des voitures sont conservés.</p>
      <p data-fleche="3"><strong>Revenir en arrière</strong> : maintenir le bouton de rembobinage appuyé.</p>
      <p data-fleche="4"><strong>Changer la vitesse d'animation</strong> : déplacer le curseur.</p>`
  },
  {
    id: 'voitures', titre: 'Piste et voitures',
    motsCles: 'longueur position initiale vitesse initiale acceleration equation horaire ajouter retirer reinitialiser',
    image: 'images/aide/voitures.webp',
    html: `
      <p data-fleche="1"><strong>Régler la longueur de la piste</strong> : déplacer le curseur, ou taper une valeur de 20 à 200 m.</p>
      <p data-fleche="2"><strong>Régler une voiture</strong> : taper sa position initiale, sa vitesse initiale et son accélération. Les valeurs négatives sont acceptées pour la vitesse et l'accélération.</p>
      <p data-fleche="3"><strong>Lire l'équation horaire</strong> : elle s'adapte aux valeurs choisies.</p>
      <p data-fleche="4"><strong>Retirer une voiture</strong> : cliquer sur ✕.</p>
      <p data-fleche="5"><strong>Ajouter une voiture</strong> : cliquer sur Ajouter une voiture. Il peut y en avoir trois. Une voiture retirée puis remise retrouve ses réglages.</p>
      <p data-fleche="6"><strong>Retrouver les réglages d'ouverture</strong> : cliquer sur Réinitialiser.</p>`
  },
  {
    id: 'graphes', titre: 'Graphes, tangente et réticule',
    motsCles: 'position vitesse acceleration pente derivee coordonnees lire point',
    image: ['images/aide/graphes.webp', 'images/aide/tangente.webp'],
    html: `
      <p data-fleche="1"><strong>Choisir les graphes</strong> : cliquer sur x(t), v<sub>x</sub>(t) ou a<sub>x</sub>(t). Il est possible d'en afficher plusieurs, ou aucun.</p>
      <hr>
      <p data-fleche="2"><strong>Tracer une tangente</strong> : cliquer sur Tangente, puis sur une courbe.</p>
      <p data-fleche="3"><strong>Lire la pente</strong> : elle est écrite à côté du point.</p>
      <p data-fleche="4"><strong>Retirer une tangente</strong> : cliquer sur sa croix.</p>
      <p data-fleche="5"><strong>Lire des coordonnées</strong> : cliquer sur +, puis survoler le graphe.</p>`
  }
];

Aide.init({
  titre: 'Cinématique en 1 dimension',
  // togglePlay() rejouerait une course terminée : elle compte comme une pause
  pause: { enPause: () => !sim.play, basculer: () => togglePlay() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

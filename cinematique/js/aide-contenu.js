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
    id: 'mouvements-rectilignes', idEn: 'straight-line-motion',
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
      <p data-fleche="1"><strong>Courbe d'une voiture</strong> : elle s'écrit pendant la course, dans la même couleur.</p>
      <p data-fleche="2"><strong>Lien entre le graphe et la piste</strong> : la voiture est à la même hauteur que son point sur la courbe. Le pointillé apparaît quand x(t) est affiché seul.</p>
      <p data-fleche="3"><strong>Durée</strong></p>
      <p><strong>Position d'une voiture</strong> : elle est mesurée au centre de la voiture. L'origine est la ligne de départ.</p>`
  },
  {
    id: 'controles', titre: 'Contrôles',
    motsCles: 'lancer pause rejouer raz vitesse animation ralenti rembobiner',
    image: 'images/aide/controles.webp',
    html: `
      <p data-fleche="1"><strong>Lancer la course</strong></p>
      <p data-fleche="2"><strong>Retour au départ</strong> : les réglages des voitures sont conservés.</p>
      <p data-fleche="3"><strong>Revenir en arrière</strong> : maintenir le bouton appuyé.</p>
      <p data-fleche="4"><strong>Vitesse d'animation</strong></p>`
  },
  {
    id: 'voitures', titre: 'Piste et voitures',
    motsCles: 'longueur position initiale vitesse initiale acceleration equation horaire ajouter retirer reinitialiser',
    image: 'images/aide/voitures.webp',
    html: `
      <p data-fleche="1"><strong>Longueur de la piste</strong> : de 20 à 200 m.</p>
      <p data-fleche="2"><strong>Réglages d'une voiture</strong> : les valeurs négatives sont acceptées pour la vitesse et l'accélération.</p>
      <p data-fleche="3"><strong>Équation horaire</strong> : elle s'adapte aux valeurs choisies.</p>
      <p data-fleche="4"><strong>Retirer une voiture</strong></p>
      <p data-fleche="5"><strong>Ajouter une voiture</strong> : il peut y en avoir trois. Une voiture retirée puis remise retrouve ses réglages.</p>
      <p data-fleche="6"><strong>Réglages d'ouverture</strong></p>`
  },
  {
    id: 'graphes', titre: 'Graphes, tangente et réticule',
    motsCles: 'position vitesse acceleration pente derivee coordonnees lire point',
    image: ['images/aide/graphes.webp', 'images/aide/tangente.webp'],
    html: `
      <p data-fleche="1"><strong>Choix des graphes</strong> : il est possible d'en afficher plusieurs, ou aucun.</p>
      <hr>
      <p data-fleche="2"><strong>Tracer une tangente</strong> : cliquer sur Tangente, puis sur une courbe.</p>
      <p data-fleche="3"><strong>Pente de la tangente</strong></p>
      <p data-fleche="4"><strong>Retirer une tangente</strong></p>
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

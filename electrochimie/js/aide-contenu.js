'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Chaque
//    notion règle le montage et laisse l'interrupteur K ouvert.
//    Aucune pour l'onglet Oxydoréduction : la page s'ouvre déjà prête.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

function curseurAide(id, valeur) {
  const c = document.getElementById(id);
  c.value = valeur;
  c.dispatchEvent(new Event('input'));
}

// Onglet Pile et électrolyse, K ouvert, compteurs à zéro. r : { experience,
// demiPiles (montage libre), dipole, iR, iU (crans), vitesse (cran, 2 = ×1),
// zone (de la loupe), courant, migration (affichés) }
function reglerPileAide(r) {
  setMainTab('pile-electrolyse');
  if (sim.paused) togglePause();
  curseurAide('sl-speed-pile', r.vitesse === undefined ? 2 : r.vitesse);
  document.getElementById('sel-experience').value = r.experience;
  onSelectExperience(r.experience);
  if (r.demiPiles) {
    pile.metaux = r.demiPiles.slice();
    pile.iC0 = [2, 2];
    _apresChangement();
  }
  if (r.dipole) onSelectDipole(r.dipole);
  curseurAide('sl-resistance', r.iR === undefined ? 3 : r.iR);
  // Sans générateur : tension et bornes d'ouverture, s'il est choisi ensuite
  if (pile.dipole !== 'generateur') pile.polarite = 1;
  curseurAide('sl-tension', r.iU !== undefined ? r.iU : pile.dipole === 'generateur' ? pile.iU : 30);
  if (!pile.pontBaisse) togglePont();
  if (pile.showEquations) toggleEquationsPile();
  if (pile.showCourant !== !!r.courant) toggleOptionPile('btn-courant', 'showCourant');
  if (pile.showMigration !== !!r.migration) toggleOptionPile('btn-migration', 'showMigration');
  if (pile.showPoles) toggleOptionPile('btn-poles', 'showPoles');
  setZonePile(r.zone || 'gauche');
  resetPile();
}

const NOTIONS_AIDE = [
  {
    // Montage libre : changer de demi-pile garde le voltmètre, alors que
    // choisir une autre pile dans la liste remet la résistance
    id: 'tension-a-vide', onglets: ['pile-electrolyse'],
    titre: 'Tension à vide et polarité des électrodes', niveaux: ['terminale'],
    motsCles: 'pile daniell voltmetre pole positif negatif demi-pile couple force electromotrice',
    resume: 'Un voltmètre est branché entre deux demi-piles au choix.',
    parametres: ['Demi-pile de gauche', 'Demi-pile de droite'],
    reglages: [
      'Demi-piles zinc et cuivre, solutions à 0,10 mol/L',
      'Voltmètre entre les électrodes',
      'Pôles masqués'
    ],
    note: 'Le voltmètre mesure la tension entre l\'électrode de droite et celle de gauche. Pour afficher les pôles, cliquer sur Pôles, anode et cathode dans les Options.',
    sections: ['Options'], panneauEnHaut: true,
    illustrer() { reglerPileAide({ experience: 'libre', demiPiles: ['Zn', 'Cu'], dipole: 'voltmetre' }); }
  },
  {
    id: 'fonctionnement', onglets: ['pile-electrolyse'],
    titre: 'Fonctionnement d\'une pile et rôle du pont salin', niveaux: ['terminale'],
    motsCles: 'daniell electrons courant circuit exterieur anode cathode oxydation reduction migration ions transfert spontane loupe',
    resume: 'Le sens du courant, les électrons et la migration des ions sont affichés.',
    parametres: ['Zone observée à la loupe', 'Pont salin'],
    reglages: [
      'Pile zinc – cuivre, solutions à 0,10 mol/L',
      'Ampèremètre et résistance de 100 Ω',
      'Loupe sur l\'électrode de zinc',
      'Interrupteur K ouvert'
    ],
    note: 'Fermer K pour lancer la pile. Cliquer sur l\'autre électrode, le fil ou le pont salin pour y déplacer la loupe. Le bouton Sortir le pont salin est dans les Options.',
    sections: ['Options'], panneauEnHaut: true,
    illustrer() { reglerPileAide({ experience: 'daniell', dipole: 'resistance', courant: true, migration: true }); }
  },
  {
    // 22 Ω et ×2 : pile usée en 21 s environ, contre 2 min avec les réglages d'ouverture
    id: 'usure', onglets: ['pile-electrolyse'],
    titre: 'Usure et capacité électrique d\'une pile', niveaux: ['terminale'],
    motsCles: 'quantite d\'electricite charge duree intensite reactif limitant epuisement daniell faraday',
    resume: 'La pile débite jusqu\'à l\'épuisement d\'un réactif.',
    parametres: ['Concentrations', 'Résistance'],
    reglages: [
      'Pile zinc – cuivre : 100 mL à 0,10 mol/L de chaque côté',
      'Résistance de 22 Ω',
      'Vitesse ×2 : pile usée en 20 s environ',
      'Interrupteur K ouvert'
    ],
    sections: ['Paramètres', 'Mesures'], panneauEnHaut: true,
    illustrer() { reglerPileAide({ experience: 'daniell', dipole: 'resistance', iR: 1, vitesse: 3, zone: 'droite' }); }
  },
  {
    id: 'passage-force', onglets: ['pile-electrolyse'],
    titre: 'Passage forcé d\'un courant', niveaux: ['terminale'],
    motsCles: 'generateur electrolyse recharge sens d\'evolution forcer inversion tension seuil accumulateur daniell',
    resume: 'Un générateur est branché en opposition avec la pile zinc – cuivre.',
    parametres: ['Tension du générateur'],
    reglages: [
      'Générateur réglé à 0,50 V',
      'Borne + du générateur reliée au cuivre',
      'Sens du courant et électrons affichés',
      'Interrupteur K ouvert'
    ],
    note: 'Fermer K, puis augmenter peu à peu la tension.',
    sections: [], panneauEnHaut: true,
    illustrer() { reglerPileAide({ experience: 'recharge', iU: 10, courant: true }); }
  },
  {
    id: 'electrolyse', onglets: ['pile-electrolyse'],
    titre: 'Électrolyse : durée, intensité et quantités de produits', niveaux: ['terminale'],
    motsCles: 'electrolyseur eau dihydrogene dioxygene volume gaz quantite d\'electricite faraday',
    resume: 'Les volumes de gaz dégagés s\'affichent près des électrodes.',
    parametres: ['Durée', 'Tension du générateur'],
    reglages: [
      'Électrolyse de l\'eau acidifiée, électrodes de graphite',
      'Générateur réglé à 3,00 V',
      'Intensité constante de 34 mA',
      'Interrupteur K ouvert'
    ],
    note: 'Mettre en pause pour relever la durée, l\'intensité et les volumes.',
    sections: ['Mesures'], panneauEnHaut: true,
    illustrer() { reglerPileAide({ experience: 'eau', iU: 60 }); }
  }
];

const RUBRIQUES_AIDE = [
  // ═══ Onglet Oxydoréduction ═══
  {
    id: 'scene-o', onglets: ['oxydoreduction'], titre: 'Bécher et loupe',
    motsCles: 'plonger lame glisser temoin tube couleur atomes ions electrons modele limites oxyde aluminium',
    image: 'images/aide/scene-o.webp',
    html: `
      <p data-fleche="1"><strong>Plonger la lame</strong> : la faire glisser dans le bécher, ou cliquer dessus.</p>
      <p data-fleche="2"><strong>Comparer les couleurs</strong> : le tube témoin garde la solution de départ.</p>
      <p data-fleche="3"><strong>Observer les atomes et les ions</strong> : la loupe montre la surface de la lame.</p>
      <p><strong>Connaître les limites du modèle</strong> : la couche d'oxyde qui protège certains métaux n'est pas représentée. C'est le cas de l'aluminium.</p>`
  },
  {
    id: 'experience-o', onglets: ['oxydoreduction'], titre: 'Expérience et contrôles',
    motsCles: 'metal solution choisir gras plonger retirer pause raz vitesse raccourcis clavier espace',
    image: 'images/aide/experience-o.webp',
    html: `
      <p data-fleche="1"><strong>Choisir la lame</strong> : ouvrir la liste des métaux.</p>
      <p data-fleche="2"><strong>Choisir la solution</strong> : ouvrir la liste. Les solutions en gras réagissent avec la lame choisie.</p>
      <p data-fleche="3"><strong>Plonger la lame</strong> : cliquer sur Plonger la lame. Le même bouton la retire.</p>
      <p data-fleche="4"><strong>Arrêter ou reprendre</strong> : cliquer sur Pause, ou appuyer sur la barre d'espace.</p>
      <p data-fleche="5"><strong>Recommencer</strong> : cliquer sur RAZ, ou appuyer sur la touche R. La lame et la solution redeviennent neuves.</p>
      <p data-fleche="6"><strong>Changer la vitesse</strong> : déplacer le curseur.</p>`
  },
  {
    id: 'options-o', onglets: ['oxydoreduction'], titre: 'Options',
    motsCles: 'equations demi-equations electrons ions spectateurs temoin',
    image: ['images/aide/options-o.webp', 'images/aide/equations-o.webp'],
    html: `
      <p data-fleche="1"><strong>Écrire la réaction</strong> : cliquer sur Afficher les équations.</p>
      <p data-fleche="2"><strong>Voir les électrons échangés</strong> : cliquer sur Afficher les électrons.</p>
      <p data-fleche="3"><strong>Voir les ions qui ne réagissent pas</strong> : cliquer sur Afficher les ions spectateurs.</p>
      <p data-fleche="4"><strong>Afficher ou masquer le tube témoin</strong> : cliquer sur Afficher le tube témoin.</p>
      <hr>
      <p data-fleche="5"><strong>Lire les équations</strong> : les demi-équations et l'équation de la réaction s'écrivent sous la scène.</p>
      <p><strong>Repérer les ions spectateurs</strong> : ils restent en solution, loin de la lame.</p>`
  },
  // ═══ Onglet Pile et électrolyse ═══
  {
    id: 'montage', onglets: ['pile-electrolyse'], titre: 'Montage et loupe',
    motsCles: 'interrupteur k pont salin sortir electrode fil zoom duree concentration temps accelere volume limites modele',
    image: 'images/aide/montage.webp',
    html: `
      <p data-fleche="1"><strong>Fermer ou ouvrir le circuit</strong> : cliquer sur l'interrupteur K.</p>
      <p data-fleche="2"><strong>Déplacer la loupe</strong> : cliquer sur un petit cercle du montage. Il y en a un sur chaque électrode, un sur le pont salin et un sur le fil.</p>
      <p data-fleche="3"><strong>Sortir le pont salin</strong> : cliquer sur le tube. Un autre clic le replonge.</p>
      <p data-fleche="4"><strong>Suivre les concentrations</strong> : elles sont écrites sous chaque bécher. Chaque bécher contient 100 mL de solution.</p>
      <p data-fleche="5"><strong>Lire la durée</strong> : le temps est accéléré. Une seconde représente 30 min de fonctionnement à la vitesse ×1. Le chronomètre s'arrête quand il n'y a plus de courant.</p>`
  },
  {
    id: 'controles-p', onglets: ['pile-electrolyse'], titre: 'Contrôles',
    motsCles: 'pause raz vitesse raccourcis clavier espace',
    image: 'images/aide/controles-p.webp',
    html: `
      <p data-fleche="1"><strong>Arrêter ou reprendre</strong> : cliquer sur Pause, ou appuyer sur la barre d'espace.</p>
      <p data-fleche="2"><strong>Recommencer</strong> : cliquer sur RAZ, ou appuyer sur la touche R. Les solutions et les électrodes redeviennent neuves. Le circuit est conservé.</p>
      <p data-fleche="3"><strong>Changer la vitesse</strong> : déplacer le curseur.</p>`
  },
  {
    id: 'experience-p', onglets: ['pile-electrolyse'], titre: 'Choix du montage',
    motsCles: 'pile electrolyse montage libre deux bechers demi-pile electrolyseur cuve solution electrode',
    image: ['images/aide/montage-libre.webp', 'images/aide/electrolyseur.webp'],
    html: `
      <p data-fleche="1"><strong>Choisir un montage tout prêt</strong> : ouvrir la liste. Elle propose des piles et des électrolyses.</p>
      <p data-fleche="2"><strong>Construire une pile</strong> : choisir Montage deux béchers à la fin de la liste, puis les deux demi-piles.</p>
      <hr>
      <p data-fleche="3"><strong>Construire un électrolyseur</strong> : choisir Électrolyseur à la fin de la liste.</p>
      <p data-fleche="4"><strong>Choisir la solution</strong> : les espèces présentes sont écrites sous la liste.</p>
      <p data-fleche="5"><strong>Choisir les électrodes</strong> : graphite, platine ou métal.</p>`
  },
  {
    id: 'circuit', onglets: ['pile-electrolyse'], titre: 'Appareils entre les électrodes',
    motsCles: 'voltmetre amperemetre resistance lampe generateur tension interrupteur inverser bornes seuil',
    image: ['images/aide/circuit.webp', 'images/aide/voltmetre.webp'],
    html: `
      <p data-fleche="1"><strong>Choisir l'appareil</strong> : cliquer sur un symbole. De gauche à droite : rien, voltmètre, résistance, lampe, générateur. Un ampèremètre accompagne les trois derniers.</p>
      <p data-fleche="2"><strong>Fermer le circuit</strong> : cliquer sur l'interrupteur. Changer d'appareil l'ouvre à nouveau.</p>
      <p data-fleche="3"><strong>Régler la tension ou la résistance</strong> : déplacer le curseur.</p>
      <p data-fleche="4"><strong>Inverser les bornes du générateur</strong> : cliquer sur ⇄.</p>
      <hr>
      <p data-fleche="5"><strong>Lire le voltmètre</strong> : il mesure la tension entre l'électrode de droite et celle de gauche.</p>
      <p><strong>Lire l'ampèremètre</strong> : l'intensité est positive quand le courant entre par la borne A.</p>`
  },
  {
    id: 'parametres-p', onglets: ['pile-electrolyse'], titre: 'Paramètres',
    motsCles: 'concentration initiale gauche droite',
    image: 'images/aide/parametres-p.webp',
    html: `
      <p data-fleche="1"><strong>Régler les concentrations de départ</strong> : déplacer un curseur. Le montage est remis à zéro.</p>`
  },
  {
    id: 'options-p', onglets: ['pile-electrolyse'], titre: 'Options',
    motsCles: 'equations courant electrons migration ions poles anode cathode pont salin',
    image: ['images/aide/options-p.webp', 'images/aide/affichages-p.webp'],
    html: `
      <p data-fleche="1"><strong>Écrire les réactions</strong> : cliquer sur Afficher les équations.</p>
      <p data-fleche="2"><strong>Voir le courant et les électrons</strong> : cliquer sur Sens du courant et électrons.</p>
      <p data-fleche="3"><strong>Voir les ions se déplacer</strong> : cliquer sur Migration des ions.</p>
      <p data-fleche="4"><strong>Nommer les électrodes</strong> : cliquer sur Pôles, anode et cathode.</p>
      <p data-fleche="5"><strong>Sortir le pont salin</strong> : cliquer sur Sortir le pont salin. Le même bouton le replonge.</p>
      <hr>
      <p data-fleche="6"><strong>Suivre les électrons</strong> : ils circulent dans les fils, en sens inverse du courant.</p>
      <p data-fleche="7"><strong>Suivre les ions</strong> : ils se déplacent dans les solutions et dans le pont salin.</p>
      <p data-fleche="8"><strong>Lire les équations</strong> : elles s'écrivent sous le montage.</p>`
  },
  {
    id: 'mesures', onglets: ['pile-electrolyse'], titre: 'Mesures',
    motsCles: 'duree intensite quantite d\'electricite charge gaz volume',
    image: ['images/aide/mesures.webp', 'images/aide/gaz.webp'],
    html: `
      <p data-fleche="1"><strong>Lire la durée et l'intensité</strong> : elles sont mises à jour en continu.</p>
      <p data-fleche="2"><strong>Lire la quantité d'électricité</strong> : elle est comptée depuis la dernière remise à zéro.</p>
      <hr>
      <p data-fleche="3"><strong>Lire un volume de gaz</strong> : il est écrit près de l'électrode où le gaz se dégage.</p>`
  }
];

Aide.init({
  titre: o => ({ 'oxydoreduction': 'Oxydoréduction', 'pile-electrolyse': 'Pile et électrolyse' })[o],
  onglet: () => sim.onglet,
  pause: { enPause: () => sim.paused, basculer: () => togglePause() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

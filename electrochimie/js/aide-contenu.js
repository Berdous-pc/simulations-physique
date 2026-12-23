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
    id: 'tension-a-vide', idEn: 'open-circuit-voltage', onglets: ['pile-electrolyse'],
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
    id: 'fonctionnement-pile', idEn: 'galvanic-cell', onglets: ['pile-electrolyse'],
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
    id: 'usure-pile', idEn: 'cell-discharge', onglets: ['pile-electrolyse'],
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
    id: 'passage-force-courant', idEn: 'forced-reaction', onglets: ['pile-electrolyse'],
    titre: 'Passage forcé d\'un courant', niveaux: ['terminale'],
    motsCles: 'generateur electrolyse recharge sens d\'evolution forcer inversion tension seuil accumulateur daniell',
    resume: 'Un générateur est branché en opposition avec la pile zinc – cuivre.',
    parametres: ['Tension du générateur'],
    reglages: [
      'Générateur réglé à 0 V',
      'Borne + du générateur reliée au cuivre',
      'Sens du courant et électrons affichés',
      'Interrupteur K ouvert'
    ],
    note: 'Le but est d\'augmenter progressivement la tension du générateur, une fois K fermé.',
    sections: [], panneauEnHaut: true,
    illustrer() { reglerPileAide({ experience: 'recharge', iU: 0, courant: true }); }
  },
  {
    id: 'electrolyse', idEn: 'electrolysis', onglets: ['pile-electrolyse'],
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
      <p data-fleche="2"><strong>Tube témoin</strong> : il garde la solution de départ, pour comparer les couleurs.</p>
      <p data-fleche="3"><strong>Loupe</strong> : elle montre les atomes et les ions à la surface de la lame.</p>
      <p><strong>Limites du modèle</strong> : la couche d'oxyde qui protège certains métaux n'est pas représentée. C'est le cas de l'aluminium.</p>`
  },
  {
    id: 'experience-o', onglets: ['oxydoreduction'], titre: 'Expérience et contrôles',
    motsCles: 'metal solution choisir gras plonger retirer pause raz vitesse raccourcis clavier espace',
    image: 'images/aide/experience-o.webp',
    html: `
      <p data-fleche="1"><strong>Métal de la lame</strong></p>
      <p data-fleche="2"><strong>Solution</strong> : celles en gras réagissent avec la lame choisie.</p>
      <p data-fleche="3"><strong>Plonger ou retirer la lame</strong></p>
      <p data-fleche="4"><strong>Pause</strong> : la barre d'espace fait de même.</p>
      <p data-fleche="5"><strong>Remise à zéro</strong> : la touche R fait de même. La lame et la solution redeviennent neuves.</p>
      <p data-fleche="6"><strong>Vitesse d'animation</strong></p>`
  },
  {
    id: 'options-o', onglets: ['oxydoreduction'], titre: 'Options',
    motsCles: 'equations demi-equations electrons ions spectateurs temoin',
    image: ['images/aide/options-o.webp', 'images/aide/equations-o.webp'],
    html: `
      <p data-fleche="1"><strong>Équations</strong></p>
      <p data-fleche="2"><strong>Électrons échangés</strong></p>
      <p data-fleche="3"><strong>Ions spectateurs</strong></p>
      <p data-fleche="4"><strong>Tube témoin</strong></p>
      <hr>
      <p data-fleche="5"><strong>Demi-équations et équation de la réaction</strong></p>
      <p>Les ions spectateurs restent en solution, loin de la lame.</p>`
  },
  // ═══ Onglet Pile et électrolyse ═══
  {
    id: 'montage', onglets: ['pile-electrolyse'], titre: 'Montage et loupe',
    motsCles: 'interrupteur k pont salin sortir electrode fil zoom duree concentration temps accelere volume limites modele',
    image: 'images/aide/montage.webp',
    html: `
      <p data-fleche="1"><strong>Interrupteur</strong> : un clic ferme ou ouvre le circuit.</p>
      <p data-fleche="2"><strong>Déplacer la loupe</strong> : cliquer sur un petit cercle du montage. Il y en a un sur chaque électrode, un sur le pont salin et un sur le fil.</p>
      <p data-fleche="3"><strong>Sortir le pont salin</strong> : cliquer sur le tube. Un autre clic le replonge.</p>
      <p data-fleche="4"><strong>Concentrations</strong> : chaque bécher contient 100 mL de solution.</p>
      <p data-fleche="5"><strong>Durée</strong> : le temps est accéléré. Une seconde représente 30 min de fonctionnement à la vitesse ×1. Le chronomètre s'arrête quand il n'y a plus de courant.</p>`
  },
  {
    id: 'controles-p', onglets: ['pile-electrolyse'], titre: 'Contrôles',
    motsCles: 'pause raz vitesse raccourcis clavier espace',
    image: 'images/aide/controles-p.webp',
    html: `
      <p data-fleche="1"><strong>Pause</strong> : la barre d'espace fait de même.</p>
      <p data-fleche="2"><strong>Remise à zéro</strong> : la touche R fait de même. Les solutions et les électrodes redeviennent neuves. Le circuit est conservé.</p>
      <p data-fleche="3"><strong>Vitesse d'animation</strong></p>`
  },
  {
    id: 'experience-p', onglets: ['pile-electrolyse'], titre: 'Choix du montage',
    motsCles: 'pile electrolyse montage libre deux bechers demi-pile electrolyseur cuve solution electrode',
    image: ['images/aide/montage-libre.webp', 'images/aide/electrolyseur.webp'],
    html: `
      <p data-fleche="1"><strong>Montages tout prêts</strong> : la liste propose des piles et des électrolyses.</p>
      <p data-fleche="2"><strong>Construire une pile</strong> : choisir Montage deux béchers à la fin de la liste, puis les deux demi-piles.</p>
      <hr>
      <p data-fleche="3"><strong>Construire un électrolyseur</strong> : choisir Électrolyseur à la fin de la liste.</p>
      <p data-fleche="4"><strong>Solution</strong> : les espèces présentes sont écrites sous la liste.</p>
      <p data-fleche="5"><strong>Électrodes</strong> : graphite, platine ou métal.</p>`
  },
  {
    id: 'circuit', onglets: ['pile-electrolyse'], titre: 'Appareils entre les électrodes',
    motsCles: 'voltmetre amperemetre resistance lampe generateur tension interrupteur inverser bornes seuil',
    image: ['images/aide/circuit.webp', 'images/aide/voltmetre.webp'],
    html: `
      <p data-fleche="1"><strong>Appareil branché</strong> : de gauche à droite : rien, voltmètre, résistance, lampe, générateur. Un ampèremètre accompagne les trois derniers.</p>
      <p data-fleche="2"><strong>Interrupteur</strong> : changer d'appareil l'ouvre à nouveau.</p>
      <p data-fleche="3"><strong>Tension ou résistance</strong></p>
      <p data-fleche="4"><strong>Inverser les bornes du générateur</strong></p>
      <hr>
      <p data-fleche="5"><strong>Voltmètre</strong> : il mesure la tension entre l'électrode de droite et celle de gauche.</p>
      <p><strong>Ampèremètre</strong> : l'intensité est positive quand le courant entre par la borne A.</p>`
  },
  {
    id: 'parametres-p', onglets: ['pile-electrolyse'], titre: 'Paramètres',
    motsCles: 'concentration initiale gauche droite',
    image: 'images/aide/parametres-p.webp',
    html: `
      <p data-fleche="1"><strong>Concentrations de départ</strong> : les changer remet le montage à zéro.</p>`
  },
  {
    id: 'options-p', onglets: ['pile-electrolyse'], titre: 'Options',
    motsCles: 'equations courant electrons migration ions poles anode cathode pont salin',
    image: ['images/aide/options-p.webp', 'images/aide/affichages-p.webp'],
    html: `
      <p data-fleche="1"><strong>Équations</strong></p>
      <p data-fleche="2"><strong>Sens du courant et électrons</strong></p>
      <p data-fleche="3"><strong>Migration des ions</strong></p>
      <p data-fleche="4"><strong>Pôles, anode et cathode</strong></p>
      <p data-fleche="5"><strong>Sortir ou replonger le pont salin</strong></p>
      <hr>
      <p data-fleche="6"><strong>Électrons</strong> : ils circulent dans les fils, en sens inverse du courant.</p>
      <p data-fleche="7"><strong>Ions</strong> : ils se déplacent dans les solutions et dans le pont salin.</p>
      <p data-fleche="8"><strong>Demi-équations et équation de la réaction</strong></p>`
  },
  {
    id: 'mesures', onglets: ['pile-electrolyse'], titre: 'Mesures',
    motsCles: 'duree intensite quantite d\'electricite charge gaz volume',
    image: ['images/aide/mesures.webp', 'images/aide/gaz.webp'],
    html: `
      <p data-fleche="1"><strong>Durée et intensité</strong></p>
      <p data-fleche="2"><strong>Quantité d'électricité</strong> : elle est comptée depuis la dernière remise à zéro.</p>
      <hr>
      <p data-fleche="3"><strong>Volume de gaz</strong> : il est écrit près de l'électrode où le gaz se dégage.</p>`
  }
];

Aide.init({
  titre: o => ({ 'oxydoreduction': trad('Oxydoréduction'), 'pile-electrolyse': trad('Pile et électrolyse') })[o],
  onglet: () => sim.onglet,
  pause: { enPause: () => sim.paused, basculer: () => togglePause() },
  ouvrirOnglet: o => setMainTab(o),
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

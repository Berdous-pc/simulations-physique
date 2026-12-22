// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide de la page (aide/aide.js)
//
//  Deux parties :
//  - NOTIONS : « Explorer une notion », toujours en tête de l'index,
//    destinée d'abord aux profs. Chaque notion charge un circuit tout prêt
//    et règle l'affichage pour l'illustrer au mieux en classe. Sa fiche dit
//    la notion (mots du programme), le niveau, les paramètres pour lesquels
//    elle a été pensée et la mise en place ; ni conclusion ni déroulé.
//  - RUBRIQUES : le mode d'emploi de la page, pour tous, une rubrique par geste.
//
//  Chargé après ui.js (il utilise chargerPrereglage, basculerAffichage,
//  choisirVue, basculerPause) et avant sections-repliables.js.
// ═══════════════════════════════════════════════════════════════════════

// Affichage voulu pour une notion : ce qui n'est pas demandé est remis à
// sa valeur par défaut (schéma, noms et valeurs des composants, tensions
// avec nom et valeur quand elles sont affichées, rien d'autre)
function reglerAffichageAide(voulu) {
  const v = Object.assign({ vue: 'schema', noms: true, valeurs: true, sens: false, tensions: false, noeuds: false,
                            tensionsNom: true, tensionsValeur: true }, voulu);
  choisirVue(v.vue);
  for (const quoi of ['noms', 'valeurs', 'sens', 'tensions', 'noeuds']) {
    if (!!editeur.affichage[quoi] !== v[quoi]) basculerAffichage(quoi);
  }
  // Nom et Valeur des flèches de tension : cases du panneau tenues à jour
  for (const quoi of ['tensionsNom', 'tensionsValeur']) {
    if (!!editeur.affichage[quoi] !== v[quoi]) {
      document.getElementById('btn-' + quoi).checked = v[quoi];
      basculerAffichage(quoi);
    }
  }
}

// Notion à partir de sa définition : circuit tout prêt et affichage.
// d.reglages : ce que la mise en place montre, en plus du circuit chargé.
function notionAide(d) {
  const p = PREREGLAGES[d.circuit];
  return {
    id: d.id, titre: d.titre, niveaux: d.niveaux, resume: d.resume, parametres: d.parametres,
    motsCles: d.motsCles, sections: d.sections || [],
    reglages: ['Charge le circuit « ' + p.titre + ' ».'].concat(d.reglages || []),
    note: 'Le circuit en cours est remplacé. Ctrl+Z permet de le retrouver.',
    illustrer() {
      chargerPrereglage(d.circuit, true);
      reglerAffichageAide(d.affichage);
    }
  };
}


// ═══════════════════════════════════════════════════════════════════════
//  Explorer une notion (programme de Seconde)
//  Les paramètres à faire varier sont tous dans les bulles des composants :
//  aucune section du panneau n'est dépliée.
// ═══════════════════════════════════════════════════════════════════════
const NOTIONS_AIDE = [
  // Deux lampes différentes (0,1 A et 0,3 A nominaux) : les trois
  // ampèremètres lisent 75,0 mA partout, alors que les lampes diffèrent.
  // K1 ouvert au départ : le prof présente le montage, puis ferme le circuit.
  notionAide({
    id: 'intensite-serie', titre: 'Intensité dans un circuit en série', niveaux: ['seconde'],
    circuit: 'intensite-serie', affichage: { sens: true },
    resume: 'Deux lampes en série, un interrupteur et trois ampèremètres.',
    parametres: ['Caractéristiques des lampes L1 et L2, dans leur bulle.', 'Tension du générateur, dans sa bulle.'],
    reglages: ['Affiche le sens du courant.', 'Laisse l\'interrupteur K1 ouvert : un clic dessus ferme le circuit.'],
    motsCles: 'serie unicite intensite ampèremetre courant'
  }),
  // Lampes de 0,1 A et 0,3 A : 100 mA + 300 mA = 400 mA, valeurs rondes.
  // K1 ouvert au départ, dans la branche principale.
  notionAide({
    id: 'loi-noeuds', titre: 'Loi des nœuds', niveaux: ['seconde'],
    circuit: 'mesure-intensite', affichage: { sens: true },
    resume: 'Deux lampes en dérivation, un ampèremètre par branche, un interrupteur dans la branche principale.',
    parametres: ['Caractéristiques des lampes L1 et L2, dans leur bulle.', 'Tension du générateur, dans sa bulle.'],
    reglages: ['Affiche le sens du courant.', 'Laisse l\'interrupteur K1 ouvert : un clic dessus ferme le circuit.'],
    motsCles: 'derivation intensite noeud branche ampèremetre additivite'
  }),
  // Points A, B, C, D nommés : les flèches portent U_AD (générateur), U_AB
  // (interrupteur), U_BC et U_CD (lampes) ; K1 ouvert au départ. Les
  // voltmètres donnent les valeurs, les flèches seulement les noms (pas de
  // valeur affichée deux fois).
  notionAide({
    id: 'loi-mailles', titre: 'Loi des mailles', niveaux: ['seconde'],
    circuit: 'mesure-tension', affichage: { tensions: true, tensionsValeur: false },
    resume: 'Deux lampes en série, un interrupteur, points A, B, C, D nommés, deux voltmètres.',
    parametres: ['Caractéristiques des lampes L1 et L2, dans leur bulle.', 'Tension du générateur, dans sa bulle.'],
    reglages: ['Affiche les flèches de tension entre A, B, C et D, avec leur nom.', 'Laisse l\'interrupteur K1 ouvert : un clic dessus ferme le circuit.'],
    motsCles: 'additivite tensions serie voltmetre maille UAB'
  }),
  // Deux lampes différentes en dérivation, un voltmètre sur chacune.
  // Points A à F nommés ; K1 ouvert au départ, dans la branche principale.
  notionAide({
    id: 'tensions-derivation', titre: 'Tensions en dérivation', niveaux: ['seconde'],
    circuit: 'tensions-derivation', affichage: { noms: false, tensions: true, tensionsValeur: false },
    resume: 'Deux lampes en dérivation, un voltmètre sur chacune, un interrupteur dans la branche principale, points A à F nommés.',
    parametres: ['Caractéristiques des deux lampes, dans leur bulle.', 'Tension du générateur, dans sa bulle.'],
    reglages: ['Affiche les flèches de tension, avec leur nom.', 'Masque les noms des composants.', 'Laisse l\'interrupteur ouvert : un clic dessus ferme le circuit.'],
    motsCles: 'derivation parallele voltmetre maille tension'
  }),
  // R = 100 Ω : I = U / 100, des valeurs qui se lisent de tête
  // (6 V → 60,0 mA). K1 ouvert au départ.
  notionAide({
    id: 'loi-ohm', titre: 'Loi d\'Ohm', niveaux: ['seconde'],
    circuit: 'loi-ohm', affichage: { noms: false },
    resume: 'Une résistance de 100 Ω, un interrupteur, un ampèremètre et un voltmètre.',
    parametres: ['Tension du générateur, dans sa bulle.', 'Valeur de la résistance, dans sa bulle.'],
    reglages: ['Résistance de 100 Ω : l\'intensité se calcule de tête.', 'Masque les noms des composants.', 'Laisse l\'interrupteur ouvert : un clic dessus ferme le circuit.'],
    motsCles: 'resistance caracteristique proportionnalite U = R I dipole ohmique'
  }),
  // Une diode dans chaque sens, une lampe en série avec chacune : une
  // branche allumée, l'autre éteinte, d'un seul coup d'œil.
  // K1 ouvert au départ, dans la branche principale.
  notionAide({
    id: 'diode', titre: 'Diode : sens passant et sens bloquant', niveaux: ['seconde'],
    circuit: 'diode-deux-sens', affichage: { sens: true },
    resume: 'Deux branches avec une lampe et une diode, une diode dans chaque sens, un interrupteur dans la branche principale.',
    parametres: ['Sens d\'une diode, avec ⇄ Inverser dans sa bulle.'],
    reglages: ['Affiche le sens du courant.', 'Laisse l\'interrupteur K1 ouvert : un clic dessus ferme le circuit.'],
    motsCles: 'diode bloquant passant caracteristique dipole seuil'
  })
];


// ═══════════════════════════════════════════════════════════════════════
//  Mode d'emploi
// ═══════════════════════════════════════════════════════════════════════
const RUBRIQUES_AIDE = [
  {
    id: 'prise-en-main', titre: 'Construire un circuit',
    motsCles: 'poser ajouter composant palette fil relier brancher bulle reglage valeur interrupteur nouveau',
    image: 'images/aide/prise-en-main.webp',
    html: `
      <p data-fleche="1"><strong>Poser un composant</strong> : faire glisser le composant depuis la palette jusqu'à la grille. Pour l'insérer dans un circuit existant, le lâcher directement sur un fil.</p>
      <p data-fleche="2"><strong>Relier deux composants</strong> : faire glisser la souris d'une borne à l'autre. Les bornes sont les petits ronds blancs. Pour brancher un fil sur un autre fil, partir de ce fil ou y arriver. Un nœud se crée à cet endroit.</p>
      <p data-fleche="3"><strong>Régler un composant</strong> : cliquer sur le composant. Une bulle s'ouvre avec ses réglages. Un condensateur peut y être chargé dès le départ.</p>
      <p data-fleche="4"><strong>Ouvrir ou fermer un interrupteur</strong> : cliquer sur l'interrupteur.</p>
      <p data-fleche="5"><strong>Partir d'un circuit tout prêt</strong> : choisir un circuit dans la liste Circuits tout prêts, dans la section Circuit. Pour repartir d'une grille vide, cliquer sur Nouveau circuit.</p>`
  },
  {
    id: 'modifier', titre: 'Modifier le circuit',
    motsCles: 'deplacer pivoter tourner rotation supprimer effacer selection multiple groupe dupliquer annuler refaire inverser',
    image: 'images/aide/modifier.webp',
    html: `
      <p data-fleche="1"><strong>Déplacer un composant</strong> : faire glisser le composant. Il se détache de ses fils. Pour que les fils suivent le composant, maintenir la touche <kbd>Maj</kbd> pendant le déplacement.</p>
      <p data-fleche="2"><strong>Faire pivoter un composant</strong> : cliquer sur le composant, puis sur ⟳ Pivoter dans sa bulle. La molette et la touche <kbd>R</kbd> font de même. Les fils ne bougent pas. Après un demi-tour, le composant est donc branché à l'envers. Quand la place manque, le composant devient rouge et suit la souris. Cliquer à un endroit libre pour le poser, ou appuyer sur <kbd>Échap</kbd> pour annuler.</p>
      <p data-fleche="3"><strong>Inverser les bornes d'un composant</strong> : cliquer sur le composant, puis sur ⇄ Inverser dans sa bulle. Ce bouton existe pour les composants qui ont un sens : générateur, pile, diode, DEL, ampèremètre, voltmètre et moteur.</p>
      <p data-fleche="4"><strong>Supprimer un élément</strong> : faire un clic droit sur le composant ou sur le fil. Autre possibilité : le sélectionner, puis cliquer sur Supprimer ou appuyer sur <kbd>Suppr</kbd>.</p>
      <p><strong>Sélectionner plusieurs éléments</strong> : faire glisser la souris dans le vide pour tracer un cadre autour des éléments. Pour ajouter un élément à la sélection, maintenir <kbd>Ctrl</kbd> et cliquer dessus. Le groupe se déplace, pivote, se duplique ou se supprime d'un seul coup. Pour désélectionner, cliquer dans le vide.</p>
      <p data-fleche="5"><strong>Annuler une modification</strong> : cliquer sur Annuler dans le panneau, ou appuyer sur <kbd>Ctrl</kbd>+<kbd>Z</kbd>. Refaire, ou <kbd>Ctrl</kbd>+<kbd>Y</kbd>, rétablit la modification annulée.</p>`
  },
  {
    id: 'vue', titre: 'Zoomer, se déplacer',
    motsCles: 'zoom vue deplacer molette pincer doigt tactile ajuster',
    image: 'images/aide/vue.webp',
    html: `
      <p data-fleche="1"><strong>Zoomer</strong> : tourner la molette quand rien n'est sélectionné. Les boutons + et −, en bas du schéma, font de même.</p>
      <p data-fleche="2"><strong>Voir tout le circuit</strong> : cliquer sur ⤢ en bas du schéma. La vue s'ajuste au circuit.</p>
      <p><strong>Déplacer la vue</strong> : faire glisser avec le bouton droit de la souris, ou avec la molette enfoncée.</p>
      <p><strong>Sur un écran tactile</strong> : pincer avec deux doigts pour zoomer. Glisser avec deux doigts pour déplacer la vue.</p>`
  },
  {
    id: 'calcul', titre: 'Calcul et mesures',
    motsCles: 'calcul temps reel pause grise boucle ampèremetre voltmetre afficheur court-circuit grille fondu remplacer condensateur decharger moteur bloquer alerte',
    image: 'images/aide/calcul.webp',
    html: `
      <p data-fleche="1"><strong>Lire les mesures</strong> : les grandeurs du circuit sont calculées en temps réel. Les ampèremètres et les voltmètres affichent leur mesure comme au laboratoire. Ils se branchent par leurs bornes COM et A, ou COM et V.</p>
      <p data-fleche="2"><strong>Repérer un composant hors circuit</strong> : un composant grisé n'est pas dans une boucle fermée. Aucun courant ne le traverse.</p>
      <p data-fleche="3"><strong>Figer le circuit</strong> : cliquer sur Pause. Les afficheurs ne changent plus, ce qui laisse le temps de les lire.</p>
      <p data-fleche="4"><strong>Décharger les condensateurs</strong> : cliquer sur Décharger les condensateurs pour les vider tous. Pour n'en vider qu'un, utiliser le bouton Décharger de sa bulle.</p>
      <p data-fleche="5"><strong>Remplacer un composant grillé</strong> : cliquer sur la lampe, la DEL ou le fusible, puis sur Remplacer dans sa bulle.</p>
      <p data-fleche="6"><strong>Bloquer un moteur</strong> : cliquer sur le moteur, puis sur Bloquer dans sa bulle. Le bouton Débloquer le libère.</p>
      <p data-fleche="7"><strong>Lire les alertes</strong> : les alertes s'affichent sous les boutons de la section Contrôles. Elles signalent un court-circuit, une pile qui s'use ou un moteur bloqué.</p>`
  },
  {
    id: 'affichage', titre: 'Affichage',
    motsCles: 'schema montage symbole paillasse sens du courant fleche tension potentiel couleur point nom A B',
    image: 'images/aide/affichage.webp',
    html: `
      <p data-fleche="1"><strong>Passer du schéma au montage</strong> : dans la section Affichage, choisir Schéma ou Montage. Schéma utilise les symboles normalisés. Montage dessine les composants comme sur la paillasse. Le circuit et les mesures restent les mêmes.</p>
      <p data-fleche="2"><strong>Afficher le sens du courant</strong> : cliquer sur Sens du courant. Une flèche apparaît sur chaque fil parcouru par un courant. Les flèches indiquent le sens conventionnel du courant.</p>
      <p data-fleche="3"><strong>Afficher les tensions</strong> : cliquer sur Tensions. Une flèche apparaît à côté de chaque dipôle. Elle pointe vers la borne au potentiel le plus élevé. Les cases Nom et Valeur choisissent ce qui est écrit à côté de la flèche.</p>
      <p><strong>Nommer un point</strong> : cliquer sur une jonction, un bout de fil ou une borne. Le nom se donne dans la bulle qui s'ouvre. Une tension entre deux points nommés A et B s'appelle alors U<sub>AB</sub>.</p>
      <p data-fleche="4"><strong>Colorer les potentiels</strong> : cliquer sur Couleur des potentiels. Les fils reliés entre eux prennent la même couleur. Deux fils de même couleur sont au même potentiel.</p>`
  },
  {
    id: 'partager', titre: 'Partager un circuit',
    motsCles: 'exporter importer copier coller lien fichier txt image png pdf nom verrou verrouiller enregistrer ouvrir exercice',
    image: 'images/aide/partager.webp',
    html: `
      <p data-fleche="1"><strong>Donner un nom au circuit</strong> : ouvrir le menu Exporter. Le nom se saisit en haut du menu.</p>
      <p data-fleche="2"><strong>Envoyer un circuit</strong> : ouvrir le menu Exporter, puis choisir Copier le texte, Copier le lien ou Enregistrer dans un fichier. Le texte se colle dans un message ou un document. Le lien ouvre la page avec ce circuit.</p>
      <p data-fleche="3"><strong>Faire une image pour un cours</strong> : ouvrir le menu Exporter, puis choisir Exporter sous forme d'image. Un aperçu sur fond blanc s'ouvre. Cocher ce qui doit apparaître sur l'image. Pour une image d'exercice, décocher Mesures. Les appareils n'affichent alors aucune valeur. L'image se copie, ou s'enregistre en PNG ou en PDF.</p>
      <p data-fleche="4"><strong>Ouvrir un circuit reçu</strong> : ouvrir le menu Importer, puis coller le texte ou le lien, ou choisir le fichier. Un fichier peut aussi être déposé directement sur le schéma.</p>
      <p><strong>Verrouiller un circuit</strong> : cliquer sur Verrouiller. Le circuit ne peut plus être modifié. Les interrupteurs et les réglages restent utilisables. Le verrou est conservé quand le circuit est copié, enregistré ou partagé.</p>`
  },
  {
    id: 'raccourcis', titre: 'Raccourcis clavier',
    motsCles: 'clavier touche raccourci',
    html: `
      <table>
        <tr><td><kbd>R</kbd> ou molette</td><td>Faire pivoter</td></tr>
        <tr><td><kbd>Suppr</kbd></td><td>Supprimer</td></tr>
        <tr><td><kbd>Échap</kbd></td><td>Annuler le geste en cours</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>Z</kbd></td><td>Annuler</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>Y</kbd></td><td>Refaire</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>C</kbd></td><td>Copier</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>X</kbd></td><td>Couper</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>V</kbd></td><td>Coller</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>D</kbd></td><td>Dupliquer</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>A</kbd></td><td>Tout sélectionner</td></tr>
        <tr><td><kbd>Maj</kbd> en déplaçant</td><td>Garder les fils attachés au composant</td></tr>
      </table>`
  },
  {
    id: 'modele', titre: 'Modèle des composants',
    motsCles: 'modele lampe diode del seuil pile resistance interne generateur ideal moteur fusible calibre',
    html: `
      <p><strong>Lampe</strong> : sa résistance est constante. Elle grille au-delà de 1,5 fois sa puissance nominale.</p>
      <p><strong>Diode et DEL</strong> : elles ne conduisent qu'au-delà d'une tension de seuil. Une DEL grille au-delà de 40 mA.</p>
      <p><strong>Ampèremètre et voltmètre</strong> : ils sont presque idéaux. Ils ne modifient pratiquement pas le circuit.</p>
      <p><strong>Pile et générateur</strong> : une pile possède une résistance interne. Le générateur est idéal.</p>
      <p><strong>Moteur</strong> : il est réglé par sa tension et son intensité nominales, à vide. Il consomme davantage au démarrage et lorsqu'il est bloqué. Sous un courant trop faible, il ne démarre pas.</p>
      <p><strong>Fusible</strong> : il fond rapidement quand l'intensité dépasse son calibre.</p>`
  }
];

Aide.init({
  titre: 'Circuits électriques',
  pause: { enPause: () => calcul.enPause, basculer: basculerPause },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

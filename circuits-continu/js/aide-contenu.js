// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide de la page (aide/aide.js)
//
//  Deux parties :
//  - NOTIONS : « Explorer une notion », toujours en tête de l'index. Chaque
//    notion charge un circuit tout prêt, règle l'affichage et déplie les
//    sections utiles. La consigne dit quoi faire, jamais ce qu'on doit
//    constater (l'aide explique la page, pas la physique).
//  - RUBRIQUES : le mode d'emploi de la page, une rubrique par geste.
//
//  Chargé après ui.js (il utilise chargerPrereglage, basculerAffichage,
//  choisirVue, basculerPause) et avant sections-repliables.js.
// ═══════════════════════════════════════════════════════════════════════

// Affichage voulu pour une notion : ce qui n'est pas demandé est remis à
// sa valeur par défaut (schéma, noms et valeurs, rien d'autre)
function reglerAffichageAide(voulu) {
  const v = Object.assign({ vue: 'schema', noms: true, valeurs: true, sens: false, tensions: false, noeuds: false }, voulu);
  choisirVue(v.vue);
  for (const quoi of ['noms', 'valeurs', 'sens', 'tensions', 'noeuds']) {
    if (!!editeur.affichage[quoi] !== v[quoi]) basculerAffichage(quoi);
  }
}

// Description lisible de ce que règle une notion
const NOMS_AFFICHAGE_AIDE = { sens: 'le sens du courant', tensions: 'les flèches de tension', noeuds: 'la couleur des potentiels' };

// Notion à partir de sa définition : circuit tout prêt, affichage, sections
function notionAide(d) {
  const p = PREREGLAGES[d.circuit];
  const reglages = ['Charge le circuit « ' + p.titre + ' ».'];
  const options = Object.keys(d.affichage || {}).filter(k => NOMS_AFFICHAGE_AIDE[k] && d.affichage[k]).map(k => NOMS_AFFICHAGE_AIDE[k]);
  if (options.length) reglages.push('Affiche ' + options.join(' et ') + '.');
  if (d.sections && d.sections.length) reglages.push('Déplie la section ' + d.sections.join(', ') + ' du panneau.');
  return {
    id: d.id, titre: d.titre, consigne: d.consigne, motsCles: d.motsCles, reglages, sections: d.sections,
    note: 'Le circuit en cours est remplacé. Ctrl+Z permet de le retrouver.',
    illustrer() {
      chargerPrereglage(d.circuit, true);
      reglerAffichageAide(d.affichage);
    }
  };
}


// ═══════════════════════════════════════════════════════════════════════
//  Explorer une notion (programme de Seconde)
// ═══════════════════════════════════════════════════════════════════════
const NOTIONS_AIDE = [
  notionAide({
    id: 'intensite-serie', titre: 'Intensité dans un circuit en série',
    circuit: 'intensite-serie', affichage: { sens: true }, sections: ['Affichage'],
    consigne: 'Comparer les valeurs affichées par les trois ampèremètres. Modifier ensuite une lampe dans sa bulle, puis comparer à nouveau.',
    motsCles: 'serie unicite ampèremetre courant'
  }),
  notionAide({
    id: 'loi-noeuds', titre: 'Loi des nœuds',
    circuit: 'mesure-intensite', affichage: { sens: true }, sections: ['Affichage'],
    consigne: 'Lire l\'intensité dans la branche principale. La comparer aux intensités mesurées dans les deux branches.',
    motsCles: 'derivation intensite noeud branche ampèremetre'
  }),
  notionAide({
    id: 'loi-mailles', titre: 'Loi des mailles',
    circuit: 'mesure-tension', affichage: { tensions: true }, sections: ['Affichage'],
    consigne: 'Lire la tension aux bornes du générateur. La comparer aux tensions mesurées aux bornes des deux lampes.',
    motsCles: 'additivite tensions serie voltmetre maille'
  }),
  notionAide({
    id: 'tensions-derivation', titre: 'Tensions en dérivation',
    circuit: 'tensions-derivation', affichage: { tensions: true }, sections: ['Affichage'],
    consigne: 'Comparer les tensions mesurées aux bornes des deux lampes. Les comparer ensuite à la tension aux bornes du générateur.',
    motsCles: 'derivation parallele voltmetre maille'
  }),
  notionAide({
    id: 'loi-ohm', titre: 'Loi d\'Ohm',
    circuit: 'loi-ohm', affichage: {},
    consigne: 'Cliquer sur le générateur pour changer sa tension. Pour chaque réglage, relever la tension U aux bornes de la résistance et l\'intensité I qui la traverse.',
    motsCles: 'resistance caracteristique proportionnalite U = R I'
  }),
  notionAide({
    id: 'diode', titre: 'Sens passant d\'une diode',
    circuit: 'diode-deux-sens', affichage: { sens: true }, sections: ['Affichage'],
    consigne: 'Comparer les deux branches. Cliquer ensuite sur une diode, puis sur ⇄ Inverser dans sa bulle.',
    motsCles: 'diode bloquant passant caracteristique dipole'
  })
];


// ═══════════════════════════════════════════════════════════════════════
//  Mode d'emploi
// ═══════════════════════════════════════════════════════════════════════
const RUBRIQUES_AIDE = [
  {
    id: 'prise-en-main', titre: 'Construire un circuit',
    motsCles: 'poser ajouter composant palette fil relier brancher bulle reglage valeur interrupteur nouveau',
    html: `
      <p><strong>Poser un composant</strong> : faire glisser le composant depuis la palette jusqu'à la grille. Pour l'insérer dans un circuit existant, le lâcher directement sur un fil.</p>
      <p><strong>Relier deux composants</strong> : faire glisser la souris d'une borne à l'autre. Les bornes sont les petits ronds blancs. Pour brancher un fil sur un autre fil, partir de ce fil ou y arriver. Un nœud se crée à cet endroit.</p>
      <p><strong>Régler un composant</strong> : cliquer sur le composant. Une bulle s'ouvre avec ses réglages. Un condensateur peut y être chargé dès le départ.</p>
      <p><strong>Ouvrir ou fermer un interrupteur</strong> : cliquer sur l'interrupteur.</p>
      <p><strong>Partir d'un circuit tout prêt</strong> : choisir un circuit dans la liste Circuits tout prêts, dans la section Circuit. Pour repartir d'une grille vide, cliquer sur Nouveau circuit.</p>`
  },
  {
    id: 'modifier', titre: 'Modifier le circuit',
    motsCles: 'deplacer pivoter tourner rotation supprimer effacer selection multiple groupe dupliquer annuler refaire inverser',
    html: `
      <p><strong>Déplacer un composant</strong> : faire glisser le composant. Il se détache de ses fils. Pour que les fils suivent le composant, maintenir la touche <kbd>Maj</kbd> pendant le déplacement.</p>
      <p><strong>Faire pivoter un composant</strong> : cliquer sur le composant, puis tourner la molette ou appuyer sur <kbd>R</kbd>. Les fils ne bougent pas. Après un demi-tour, le composant est donc branché à l'envers.</p>
      <p><strong>Inverser les bornes d'un composant</strong> : cliquer sur le composant, puis sur ⇄ Inverser dans sa bulle. Ce bouton existe pour les composants qui ont un sens : générateur, pile, diode, DEL, ampèremètre, voltmètre et moteur.</p>
      <p><strong>Supprimer un élément</strong> : faire un clic droit sur le composant ou sur le fil. Autre possibilité : le sélectionner, puis appuyer sur <kbd>Suppr</kbd>.</p>
      <p><strong>Sélectionner plusieurs éléments</strong> : faire glisser la souris dans le vide pour tracer un cadre autour des éléments. Pour ajouter un élément à la sélection, maintenir <kbd>Ctrl</kbd> et cliquer dessus. Le groupe se déplace, pivote, se duplique ou se supprime d'un seul coup. Pour désélectionner, cliquer dans le vide.</p>
      <p><strong>Annuler une modification</strong> : cliquer sur Annuler dans le panneau, ou appuyer sur <kbd>Ctrl</kbd>+<kbd>Z</kbd>. Refaire, ou <kbd>Ctrl</kbd>+<kbd>Y</kbd>, rétablit la modification annulée.</p>`
  },
  {
    id: 'vue', titre: 'Zoomer, se déplacer',
    motsCles: 'zoom vue deplacer molette pincer doigt tactile ajuster',
    html: `
      <p><strong>Zoomer</strong> : tourner la molette quand rien n'est sélectionné. Les boutons + et −, en bas du schéma, font de même.</p>
      <p><strong>Voir tout le circuit</strong> : cliquer sur ⤢ en bas du schéma. La vue s'ajuste au circuit.</p>
      <p><strong>Déplacer la vue</strong> : faire glisser avec le bouton droit de la souris, ou avec la molette enfoncée.</p>
      <p><strong>Sur un écran tactile</strong> : pincer avec deux doigts pour zoomer. Glisser avec deux doigts pour déplacer la vue.</p>`
  },
  {
    id: 'calcul', titre: 'Calcul et mesures',
    motsCles: 'calcul temps reel pause grise boucle ampèremetre voltmetre afficheur court-circuit grille fondu remplacer condensateur decharger moteur bloquer alerte',
    html: `
      <p><strong>Lire les mesures</strong> : le circuit est calculé en temps réel, à chaque modification. Les ampèremètres et les voltmètres affichent leur mesure comme au laboratoire. Ils se branchent par leurs bornes COM et A, ou COM et V.</p>
      <p><strong>Repérer un composant hors circuit</strong> : un composant grisé n'est pas dans une boucle fermée. Aucun courant ne le traverse.</p>
      <p><strong>Figer le circuit</strong> : cliquer sur Pause. Les afficheurs ne changent plus, ce qui laisse le temps de les lire.</p>
      <p><strong>Décharger les condensateurs</strong> : cliquer sur Décharger les condensateurs pour les vider tous. Pour n'en vider qu'un, utiliser le bouton Décharger de sa bulle.</p>
      <p><strong>Remplacer un composant grillé</strong> : cliquer sur la lampe, la DEL ou le fusible, puis sur Remplacer dans sa bulle.</p>
      <p><strong>Bloquer un moteur</strong> : cliquer sur le moteur, puis sur Bloquer dans sa bulle. Le bouton Débloquer le libère.</p>
      <p><strong>Lire les alertes</strong> : les alertes s'affichent sous les boutons de la section Contrôles. Elles signalent un court-circuit, une pile qui s'use ou un moteur bloqué.</p>`
  },
  {
    id: 'affichage', titre: 'Affichage',
    motsCles: 'schema montage symbole paillasse sens du courant fleche tension potentiel couleur point nom A B',
    html: `
      <p><strong>Passer du schéma au montage</strong> : dans la section Affichage, choisir Schéma ou Montage. Schéma utilise les symboles normalisés. Montage dessine les composants comme sur la paillasse. Le circuit et les mesures restent les mêmes.</p>
      <p><strong>Afficher le sens du courant</strong> : cliquer sur Sens du courant. Une flèche apparaît sur chaque fil parcouru par un courant. Les flèches indiquent le sens conventionnel du courant.</p>
      <p><strong>Afficher les tensions</strong> : cliquer sur Tensions. Une flèche apparaît à côté de chaque dipôle. Elle pointe vers la borne au potentiel le plus élevé. Les cases Nom et Valeur choisissent ce qui est écrit à côté de la flèche.</p>
      <p><strong>Nommer un point</strong> : cliquer sur une jonction, un bout de fil ou une borne. Le nom se donne dans la bulle qui s'ouvre. Une tension entre deux points nommés A et B s'appelle alors U<sub>AB</sub>.</p>
      <p><strong>Colorer les potentiels</strong> : cliquer sur Couleur des potentiels. Les fils reliés entre eux prennent la même couleur. Deux fils de même couleur sont au même potentiel.</p>`
  },
  {
    id: 'partager', titre: 'Partager un circuit',
    motsCles: 'exporter importer copier coller lien fichier txt image png pdf nom verrou verrouiller enregistrer ouvrir exercice',
    html: `
      <p><strong>Donner un nom au circuit</strong> : ouvrir le menu Exporter. Le nom se saisit en haut du menu.</p>
      <p><strong>Envoyer un circuit</strong> : ouvrir le menu Exporter, puis choisir Copier le texte, Copier le lien ou Enregistrer dans un fichier. Le texte se colle dans un message ou un document. Le lien ouvre la page avec ce circuit.</p>
      <p><strong>Faire une image pour un cours</strong> : ouvrir le menu Exporter, puis choisir Exporter sous forme d'image. Un aperçu sur fond blanc s'ouvre. Cocher ce qui doit apparaître sur l'image. Pour une image d'exercice, décocher Mesures. Les appareils n'affichent alors aucune valeur. L'image se copie, ou s'enregistre en PNG ou en PDF.</p>
      <p><strong>Ouvrir un circuit reçu</strong> : ouvrir le menu Importer, puis coller le texte ou le lien, ou choisir le fichier. Un fichier peut aussi être déposé directement sur le schéma.</p>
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

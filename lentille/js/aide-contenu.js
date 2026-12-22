'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs, dans
//    l'ordre des programmes de Seconde puis de Première. Chaque notion
//    repart de zéro, puis choisit les valeurs qui la rendent la plus
//    visible en classe. Sont dépliées les sections des paramètres à faire
//    varier, et Valeurs quand la valeur lue fait partie de la démonstration.
//  - RUBRIQUES : le mode d'emploi, pour tous, une rubrique par section du
//    panneau, plus la scène. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

// Pose la valeur d'un curseur comme si l'utilisateur l'avait réglée
function curseurAide(id, v) {
  const c = document.getElementById(id);
  c.value = v;
  c.dispatchEvent(new Event('input', { bubbles: true }));
}

// Remet la page dans son état de départ, puis applique les réglages r :
// f, AB, OA, OE (cm), rayons, ecranAuto, infini, conjugaison, cadresReplies,
// mode, demiVue (demi-largeur de scène à garder visible, en cm).
// Les cadres Objet et Image sont repliés quand la notion ne s'en sert pas.
// Le cadre Objet couvre la scène au-delà de −28 cm environ, à partir de 13 cm
// au-dessus de l'axe : un objet haut se place plus près.
function reglerLentilleAide(r) {
  // Départ propre : animations arrêtées, bascules ramenées à NON. Le mode
  // Construction se quitte en premier, car il rend alors les réglages d'avant.
  if (sim.mode === 'construction') setMode('instant');
  if (sim.infiniAnim)  toggleInfiniAnim();
  if (sim.infini)      toggleInfini();
  if (sim.multiPoints) toggleMultiPoints();
  setMode('instant');
  setLensType('conv');
  reglerVitesse(SPEED_VALS.length - 1);
  curseurAide('sl-alpha', 0);
  if (sim.hideObject) document.getElementById('chk-hide-object').click();
  sim.objCollapsed = sim.imgCollapsed = !!r.cadresReplies;
  document.getElementById('drag-hint').classList.add('hidden');

  sim.lensX = sim.W / 2;   // la lentille a pu être déplacée
  sim.OA = r.OA ?? sim.OA_DEFAULT;
  sim.OE = r.OE ?? sim.OE_DEFAULT;
  sim.autoScreen = !!r.ecranAuto;
  // Sur un petit écran, la vue recule juste assez pour contenir la scène
  sim.zoom = 1;
  setZoom(Math.min(1, sim.W / 2 / ((r.demiVue ?? 0) * sim.baseScale || 1)));
  applyScale();

  curseurAide('sl-f', r.f);
  curseurAide('sl-h', 2 * r.AB);   // le curseur compte en demi-centimètres
  curseurAide('sl-nrays', r.rayons ?? 3);
  if (r.infini) toggleInfini();
  if (sim.conjugaison !== !!r.conjugaison) toggleConjugaison();
  if (r.mode) setMode(r.mode);   // à l'arrêt, au départ du tracé
  compute();
  updateTableHeight();
  draw();
}

const NOTIONS_AIDE = [
  {
    id: 'foyers', titre: 'Foyers et distance focale',
    niveaux: ['seconde'],
    motsCles: 'foyer image objet F distance focale rayons paralleles infini plan focal convergente vergence',
    resume: 'Des rayons parallèles traversent la lentille et se croisent au foyer image.',
    parametres: ['Distance focale f\'', 'Angle α des rayons incidents'],
    reglages: [
      'Objet à l\'infini, rayons parallèles à l\'axe optique',
      'Distance focale de 20 cm',
      '7 rayons',
      'Cadres Objet et Image sur écran repliés'
    ],
    sections: ['Paramètres optiques', 'Objet à l\'infini'],
    // f' = 20 cm : F et F' bien séparés de O, le faisceau reste dans la vue.
    // 7 rayons : la convergence en un seul point se voit mieux qu'avec 3.
    illustrer() { reglerLentilleAide({ f: 20, AB: 10, OE: 40, cadresReplies: true, rayons: 7, infini: true, demiVue: 45 }); }
  },
  {
    id: 'construction', titre: 'Construction de l\'image réelle d\'un objet',
    niveaux: ['seconde'],
    motsCles: 'construire tracer etapes trois rayons particuliers centre optique image reelle schema',
    resume: 'L\'image se construit étape par étape, avec les trois rayons particuliers.',
    parametres: ['Étapes de la construction', 'Position de l\'objet, à faire glisser sur l\'axe', 'Taille de l\'objet AB'],
    reglages: [
      'Mode Construction, avant la première étape',
      'Objet de 12 cm, placé à 25 cm de la lentille',
      'Distance focale de 10 cm'
    ],
    sections: ['Paramètres optiques'],
    // OA = −25, f' = 10 : OA' = 16,7 cm et A'B' = −8 cm. Les trois rayons sont
    // bien écartés et l'image se distingue de F'. L'écran n'est pas dessiné dans
    // ce mode. Il attend à 30 cm, loin derrière l'image : en Instantané, le prof
    // l'amène lui-même là où l'image devient nette.
    illustrer() { reglerLentilleAide({ f: 10, AB: 12, OA: -25, OE: 30, mode: 'construction', demiVue: 45 }); }
  },
  {
    id: 'grandissement', titre: 'Grandissement',
    niveaux: ['seconde', 'premiere'],
    motsCles: 'gamma taille image agrandie reduite thales rapport',
    resume: 'L\'image est deux fois plus grande que l\'objet, et renversée.',
    parametres: ['Position de l\'objet, à faire glisser sur l\'axe', 'Taille de l\'objet AB'],
    reglages: [
      'Grandissement de −2 : objet à 18 cm de la lentille, image à 36 cm',
      'Objet de 10 cm, distance focale de 12 cm',
      'Écran placé automatiquement sur l\'image',
      'Valeurs affichées'
    ],
    sections: ['Paramètres optiques', 'Valeurs'],
    // γ = −2 (choix de l'auteur) : OA = −1,5 f' et OA' = 3 f'. Avec f' = 12,
    // toutes les longueurs sont entières : −18, 36, 10 et −20 cm.
    illustrer() { reglerLentilleAide({ f: 12, AB: 10, OA: -18, ecranAuto: true, demiVue: 45 }); }
  },
  {
    id: 'construction-virtuelle', titre: 'Construction de l\'image virtuelle d\'un objet',
    niveaux: ['premiere'],
    motsCles: 'construire tracer etapes rayons prolongement pointille image virtuelle droite agrandie loupe foyer propagation nature caracteristiques',
    resume: 'Les rayons ressortent de la lentille sans se croiser, et leurs prolongements donnent l\'image.',
    parametres: ['Étapes de la construction', 'Position de l\'objet, à faire glisser entre F et O', 'Taille de l\'objet AB'],
    reglages: [
      'Mode Construction, avant la première étape',
      'Objet de 7 cm, placé à 9 cm de la lentille, entre F et O',
      'Distance focale de 15 cm'
    ],
    sections: ['Paramètres optiques'],
    // f' = 15, OA = −9 : OA' = −22,5 cm et A'B' = 17,5 cm. A', F, A et O sont
    // bien espacés, et l'image, agrandie 2,5 fois, reste à droite du cadre Objet. Les
    // cadres sont dépliés : ils reviennent quand on passe en Instantané.
    illustrer() { reglerLentilleAide({ f: 15, AB: 7, OA: -9, OE: 30, mode: 'construction', demiVue: 45 }); }
  },
  {
    id: 'conjugaison', titre: 'Relation de conjugaison',
    niveaux: ['premiere'],
    motsCles: 'conjugaison descartes formule calcul inverse position image algebrique',
    resume: 'Le calcul de la position de l\'image, détaillé ligne par ligne à côté du schéma.',
    parametres: ['Position de l\'objet, à faire glisser sur l\'axe', 'Distance focale f\''],
    reglages: [
      'Relation de conjugaison affichée',
      'Objet à 40 cm de la lentille, distance focale de 8 cm',
      'Cadres Objet et Image sur écran repliés'
    ],
    sections: ['Paramètres optiques'],
    // 0,125 − 0,025 = 0,100 : les trois inverses sont exacts à trois
    // décimales, et OA' = 10 cm. AB = 20 cm pour que l'image, quatre fois
    // plus petite, reste bien visible. Le cadre Objet cacherait le haut de l'objet.
    illustrer() { reglerLentilleAide({ f: 8, AB: 20, OA: -40, OE: 40, cadresReplies: true, conjugaison: true, demiVue: 45 }); }
  },
  {
    id: 'infini', titre: 'Image d\'un objet à l\'infini',
    niveaux: ['premiere'],
    motsCles: 'infini foyer image F\' eloigner objet lointain animation conjugaison estimer distance focale',
    resume: 'L\'objet s\'éloigne, et le calcul suit la position de l\'image en direct.',
    parametres: ['Éloignement de l\'objet, avec le bouton Animation'],
    reglages: [
      'Animation vers l\'infini à l\'arrêt, prête à être lancée',
      'Objet à 25 cm de la lentille, distance focale de 15 cm',
      'Relation de conjugaison et valeurs affichées',
      'Cadres Objet et Image sur écran repliés'
    ],
    sections: ['Objet à l\'infini', 'Valeurs'],
    // f' = 15, OA = −25 : l'image part de 37,5 cm et finit à 15 cm, soit un
    // long trajet visible. −25 cm est aussi la position que reprend l'objet
    // quand on arrête l'animation (OA_DEFAULT) : elle se relance à l'identique.
    illustrer() { reglerLentilleAide({ f: 15, AB: 10, OA: -25, OE: 45, cadresReplies: true, conjugaison: true, demiVue: 50 }); }
  }
];

const RUBRIQUES_AIDE = [
  {
    id: 'scene', titre: 'Schéma',
    motsCles: 'glisser deplacer objet lentille ecran zoom molette pincer echelle foyer aimant',
    image: 'images/aide/scene.webp',
    html: `
      <p data-fleche="1"><strong>Déplacer un élément</strong> : faire glisser l'objet, la lentille ou l'écran le long de l'axe optique. L'image est recalculée en direct.</p>
      <p data-fleche="2"><strong>Placer l'objet au foyer</strong> : approcher l'objet du point F. Il s'y accroche tout seul.</p>
      <p data-fleche="3"><strong>Changer d'échelle</strong> : tourner la molette. Sur un écran tactile, pincer avec deux doigts. La barre d'échelle, en bas à gauche, indique les longueurs.</p>
      <p><strong>Revenir à l'échelle de départ</strong> : double-cliquer dans une zone vide du schéma.</p>`
  },
  {
    id: 'cadres', titre: 'Cadres Objet et Image',
    motsCles: 'cadre objet image sur ecran auto flou net replier lettre P',
    image: 'images/aide/cadres.webp',
    html: `
      <p data-fleche="1"><strong>Voir ce que reçoit l'écran</strong> : regarder le cadre Image sur écran. L'image est nette quand l'écran est bien placé. Elle devient floue quand il s'en éloigne.</p>
      <p data-fleche="2"><strong>Placer l'écran sur l'image</strong> : cliquer sur Auto, sous le cadre. L'écran suit alors l'image. Il se libère dès qu'il est déplacé à la main.</p>
      <p data-fleche="3"><strong>Replier un cadre</strong> : cliquer sur le bouton − du cadre. Un second clic le rouvre.</p>`
  },
  {
    id: 'mode', titre: 'Mode d\'affichage',
    motsCles: 'instantane propagation lancer pause raz rembobiner vitesse animation',
    image: 'images/aide/mode.webp',
    html: `
      <p data-fleche="1"><strong>Afficher tous les rayons</strong> : choisir Instantané. Le tracé complet apparaît d'un coup.</p>
      <p data-fleche="2"><strong>Faire avancer les rayons</strong> : choisir Propagation, puis cliquer sur Lancer. Pause arrête les rayons où ils sont. RAZ les ramène au départ.</p>
      <p data-fleche="3"><strong>Revenir en arrière</strong> : maintenir le bouton ⏪ enfoncé.</p>
      <p data-fleche="4"><strong>Ralentir la propagation</strong> : régler le curseur Vitesse.</p>`
  },
  {
    id: 'mode-construction', titre: 'Mode Construction',
    motsCles: 'construction etape suivante precedente lecture raz bandeau consigne tracer rayons image nature grandissement',
    image: ['images/aide/construction.webp', 'images/aide/construction-schema.webp'],
    html: `
      <p data-fleche="1"><strong>Construire l'image étape par étape</strong> : choisir Construction. Les rayons sont tracés un par un, comme sur une feuille.</p>
      <p data-fleche="2"><strong>Tracer l'étape suivante</strong> : cliquer sur Étape ▶. Un clic pendant le tracé termine l'étape et lance la suivante.</p>
      <p data-fleche="3"><strong>Revenir en arrière</strong> : cliquer sur ◀ Étape. RAZ efface toute la construction.</p>
      <p data-fleche="4"><strong>Enchaîner les étapes</strong> : cliquer sur Lecture. Un court arrêt laisse le temps de lire chaque étape.</p>
      <hr>
      <p data-fleche="5"><strong>Suivre la construction</strong> : lire le bandeau au-dessus du schéma. Il décrit l'étape en cours. La dernière donne la nature de l'image et le grandissement.</p>
      <p data-fleche="6"><strong>Modifier le montage</strong> : faire glisser l'objet ou régler les curseurs. La construction reste à la même étape. Le texte s'adapte à une image réelle, virtuelle ou à l'infini.</p>
      <p><strong>Retrouver l'écran et les cadres</strong> : revenir en mode Instantané ou Propagation. Le mode Construction les masque. Il bloque aussi le nombre de rayons, Objet à l'infini, Points sources et Masquer l'objet.</p>`
  },
  {
    id: 'lentille', titre: 'Choix de la lentille',
    motsCles: 'convergente divergente type',
    image: 'images/aide/lentille.webp',
    html: `
      <p data-fleche="1"><strong>Changer de lentille</strong> : choisir Convergente ou Divergente. La position de l'objet et la distance focale sont conservées. Pour une lentille divergente, la distance focale f' devient négative.</p>`
  },
  {
    id: 'parametres', titre: 'Paramètres optiques',
    motsCles: 'distance focale taille objet AB nombre de rayons curseur renverser saisir clavier valeur exacte',
    image: 'images/aide/parametres.webp',
    html: `
      <p data-fleche="1"><strong>Régler la distance focale</strong> : utiliser le curseur Distance focale f'. Les points F et F' se déplacent sur l'axe.</p>
      <p data-fleche="2"><strong>Régler la taille de l'objet</strong> : utiliser le curseur Taille objet. Une valeur négative place l'objet sous l'axe.</p>
      <p data-fleche="3"><strong>Ajouter des rayons</strong> : utiliser le curseur Nombre de rayons. Les trois premiers sont les rayons particuliers.</p>
      <p data-fleche="4"><strong>Saisir une valeur exacte</strong> : cliquer dans la case à côté du curseur, puis taper la valeur. Elle est arrondie au dixième. Entrée valide et Échap annule. Les touches ↑ et ↓ changent la valeur d'un dixième.</p>`
  },
  {
    id: 'objet-infini', titre: 'Objet à l\'infini',
    motsCles: 'infini angle alpha animation pause arreter rayons paralleles',
    image: 'images/aide/objet-infini.webp',
    html: `
      <p data-fleche="1"><strong>Placer l'objet à l'infini</strong> : cliquer sur Objet à l'infini. Les rayons arrivent parallèles entre eux. Un second clic ramène l'objet à 25 cm de la lentille.</p>
      <p data-fleche="2"><strong>Éloigner l'objet peu à peu</strong> : cliquer sur Animation. L'objet recule jusqu'à l'infini en une dizaine de secondes. Pause fige le mouvement. Arrêter ramène l'objet à 25 cm de la lentille. Ce bouton est disponible en mode Instantané.</p>
      <p data-fleche="3"><strong>Incliner les rayons</strong> : régler le curseur Angle α, ou taper une valeur dans la case. Un signe − ou + tapé devant la valeur choisit le sens d'inclinaison. L'angle se règle quand l'objet est à l'infini.</p>`
  },
  {
    id: 'options', titre: 'Options',
    motsCles: 'points sources conjugaison calcul masquer objet tableau',
    image: 'images/aide/options.webp',
    html: `
      <p data-fleche="1"><strong>Tracer les rayons de plusieurs points</strong> : cliquer sur Points sources sur tout l'objet. Passer la souris sur un rayon met en valeur ceux qui partent du même point.</p>
      <p data-fleche="2"><strong>Afficher le calcul</strong> : cliquer sur Relation de conjugaison. Le calcul apparaît en bas à gauche du schéma. Il suit les réglages en direct.</p>
      <p data-fleche="3"><strong>Cacher l'objet</strong> : cocher Masquer l'objet AB. Les rayons restent tracés.</p>`
  },
  {
    id: 'valeurs', titre: 'Valeurs',
    motsCles: 'valeurs OA OA\' grandissement taille image nature reelle virtuelle',
    image: 'images/aide/valeurs.webp',
    html: `
      <p data-fleche="1"><strong>Lire les grandeurs</strong> : déplier la section Valeurs. Elle donne les positions de l'objet et de l'image, le grandissement et la taille de l'image. Les longueurs sont algébriques.</p>
      <p data-fleche="2"><strong>Connaître la nature de l'image</strong> : lire la dernière case. Pour laisser chercher les élèves, garder la section repliée.</p>`
  },
  {
    id: 'legende', titre: 'Légende des rayons',
    motsCles: 'couleur orange bleu vert pointille prolongement virtuel',
    image: 'images/aide/legende.webp',
    html: `
      <p data-fleche="1"><strong>Identifier un rayon</strong> : déplier la section Légende des rayons. Chaque rayon particulier a sa couleur. Les pointillés représentent les prolongements virtuels.</p>`
  },
  {
    id: 'export', titre: 'Exporter le schéma',
    motsCles: 'export image png pdf imprimer copier coller enregistrer telecharger exercice cours document noir et blanc carreaux',
    image: 'images/aide/export.webp',
    html: `
      <p><strong>Ouvrir la fenêtre d'export</strong> : cliquer sur Exporter le schéma…, en bas du panneau. L'aperçu reprend les réglages de la page. Les options choisies ici ne changent pas la simulation.</p>
      <p data-fleche="1"><strong>Choisir le fond</strong> : cliquer sur Blanc ou Carreaux.</p>
      <p data-fleche="2"><strong>Préparer un exercice</strong> : choisir Aucun ou Avant la lentille, sous Rayons. L'image A'B' est alors décochée. Sa place reste libre sur le schéma pour la construire.</p>
      <p data-fleche="3"><strong>Choisir ce qui apparaît</strong> : cocher ou décocher les rayons, l'objet, l'image, les foyers, les noms, l'écran et l'échelle. Les cases grisées sont sans effet avec les réglages en cours.</p>
      <p data-fleche="4"><strong>Cadrer le schéma</strong> : choisir Au plus près pour couper les bords vides, ou Comme la page. En dessous, la case Noir et blanc prépare l'impression.</p>
      <p data-fleche="5"><strong>Coller le schéma dans un document</strong> : cliquer sur Copier l'image, puis coller dans le document.</p>
      <p data-fleche="6"><strong>Enregistrer un fichier</strong> : choisir l'image ou le PDF. Le PDF tient sur une page A4.</p>`
  }
];

// Trois animations possibles : la propagation des rayons, l'éloignement de
// l'objet et le tracé d'une construction. L'aide n'arrête, puis ne relance,
// que celles qui avançaient.
const pauseAide = {
  propagation: false, infini: false, construction: null,
  avance() {
    return { propagation: sim.mode === 'anim' && !sim.animPaused,
             infini: sim.infiniAnim && !sim.infiniAnimPaused,
             construction: consEnCours ? { cible: consCible, lecture: consLecture } : null };
  },
  enPause() { const a = this.avance(); return !a.propagation && !a.infini && !a.construction; },
  basculer() {
    if (!this.enPause()) Object.assign(this, this.avance());   // on retient quoi relancer
    if (this.propagation) togglePausePlay();
    if (this.infini)      toggleInfiniPlay();
    if (this.construction) {
      if (consEnCours) { consArreter(); draw(); }
      else consDemarrer(this.construction.cible, this.construction.lecture);
    }
  }
};

Aide.init({
  titre: 'Lentilles minces',
  pause: { enPause: () => pauseAide.enPause(), basculer: () => pauseAide.basculer() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

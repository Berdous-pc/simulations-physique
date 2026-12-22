'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Onglet
//    Transformations seulement (CPGE) : l'onglet Pression s'ouvre déjà
//    prêt. Chaque notion prépare le montage et laisse le gaz au repos en A.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

// Montage de l'onglet Transformations, gaz au repos en A. r : { gamma,
// P0 (Pa), T1, T2 (sources, K), tenu, paroi,
// organe, vise (SI), N (nombre de pas), cycle : { cle, v (réglages, SI) },
// vues (encarts affichés), courbes (options des graphes), aff (options de
// la scène) }.
// Sources à 300 et 450 K partout, gaz à 0,6 L en A sauf mention : au contact
// de la source chaude, P ou V est multiplié par 1,5 exactement et tient dans
// les axes de départ
function reglerTransfoAide(r) {
  setMainTab('transformations');
  if (tf.paused) tfBasculerPause();
  tfOnInterrompre();
  tfCyArreter();
  if (tfCycle.cle) tfOnCycle(tfCycle.cle);        // aucun cycle choisi
  tfOnParoi('isolant');
  tfOnFond('1');
  tfDepart.montage = 'Pair';
  tfDepart.gamma = r.gamma || 1.4;
  tfDepart.P0 = r.P0 || 100e3;
  tfDepart.V0 = r.V0 || 0.6e-3;
  tfDepart.T0 = 300;
  tfReinitialiser();
  tfFixerTSource('1', r.T1 || 300);
  tfFixerTSource('2', r.T2 || 450);
  tfOnMode('viser');
  tfOnVitesseCurseur(TF_VITESSES.indexOf(1));     // ×1 au repos, comme à l'ouverture
  tfOnVitesseAuto(true);

  if (r.cycle) {
    tfOnCycle(r.cycle.cle);
    Object.assign(tfCycle.v, r.cycle.v);
    _tfCyRepartir();
    _tfCyMettreAJour();
    tfReinitialiser();
    tfCyOnNbPas(TF_NB_PAS.indexOf(r.N));
  } else {
    if (r.tenu) tfOnPiston(true);
    if (r.paroi) tfOnParoi(r.paroi);
    tfOnOrgane(r.organe || 'piston');
    if (r.vise) { _tfViser(r.vise); _tfMajChampVise(true); }
    const cran = TF_NB_PAS.indexOf(r.N || 10);
    document.getElementById('tf-sl-nbpas').value = cran;
    tfOnNbPas(cran);
  }

  // Graphes : encarts et courbes utiles, le reste masqué
  TF_G_VUES.forEach(v => { tfGraph.vues[v] = r.vues.includes(v); });
  _tfgMajVues();
  for (const cle of ['tranches', 'piston', 'isotherme', 'adiabatique', 'isochore', 'isobare']) {
    const c = document.getElementById('tf-ckg-' + cle), veut = (r.courbes || ['tranches']).includes(cle);
    if (c.checked !== veut) c.click();
  }
  for (const cle of ['molecules', 'couleurT', 'sondes', 'profil', 'profilT']) {
    const c = document.getElementById('tf-ck-' + cle), veut = (r.aff || ['molecules', 'couleurT']).includes(cle);
    if (c.checked !== veut) c.click();
  }
  tfMajAfficheurs();
}

const NOTIONS_AIDE = [
  {
    // 300 → 450 K à 0,6 L : P passe de 100 à 150 kPa, dans les axes de départ.
    // 4 s à l'écran
    id: 'isochore', onglets: ['transformations'],
    titre: 'Transformation isochore', niveaux: ['cpge'], famille: 'Les transformations',
    motsCles: 'evolution volume constant piston tenu chauffage source thermostat premier principe energie interne capacite thermique',
    resume: 'Le gaz est prêt à être chauffé de 300 K à 450 K, piston tenu.',
    parametres: ['Température visée pour la source'],
    reglages: [
      'Gaz diatomique en A : 100 kPa, 0,6 L, 300 K',
      'Piston tenu, paroi conductrice',
      'Source à 300 K, 450 K visés en 1 pas',
      'Diagramme de Clapeyron et T, P, V au cours du temps',
      'Gaz au repos'
    ],
    note: 'Cliquer sur Appliquer pour lancer le chauffage.',
    sections: ['Bilan'], panneauEnHaut: true,
    illustrer() { reglerTransfoAide({ tenu: true, paroi: 'cond', organe: 'source', vise: 450, N: 1, vues: ['pv', 'temps'] }); }
  },
  {
    // Même chauffage que l'isochore, pour comparer les bilans : V passe de 0,6 à
    // 0,9 L, dans les axes de départ. 5 s à l'écran
    id: 'monobare', onglets: ['transformations'],
    titre: 'Transformation monobare', niveaux: ['cpge'], famille: 'Les transformations',
    motsCles: 'evolution isobare pression constante piston libre chauffage source thermostat premier principe enthalpie capacite thermique',
    resume: 'Le gaz est prêt à être chauffé de 300 K à 450 K, piston libre.',
    parametres: ['Température visée pour la source'],
    reglages: [
      'Gaz diatomique en A : 100 kPa, 0,6 L, 300 K',
      'Piston libre, paroi conductrice',
      'Source à 300 K, 450 K visés en 1 pas',
      'Diagramme de Clapeyron et T, P, V au cours du temps',
      'Gaz au repos'
    ],
    note: 'Cliquer sur Appliquer pour lancer le chauffage.',
    sections: ['Bilan'], panneauEnHaut: true,
    illustrer() { reglerTransfoAide({ paroi: 'cond', organe: 'source', vise: 450, N: 1, vues: ['pv', 'temps'] }); }
  },
  {
    // 100 → 300 kPa, réversible : V passe de 0,6 à 0,2 L. Les deux courbes de
    // référence sont bien séparées à l'arrivée. 16 s à l'écran, 14 s en 1 pas (monotherme, T non définie)
    id: 'isotherme', onglets: ['transformations'],
    titre: 'Transformation isotherme', niveaux: ['cpge'], famille: 'Les transformations',
    motsCles: 'travail forces de pression aire decoupage reversible irreversible monotherme quasi statique compression clapeyron thermostat mariotte',
    resume: 'Le gaz est prêt à être comprimé au contact d\'une source à 300 K.',
    parametres: ['Nombre de pas', 'Pression visée'],
    reglages: [
      'Gaz diatomique en A : 100 kPa, 0,6 L, 300 K',
      'Paroi conductrice, source 1 à 300 K',
      'Pression visée de 300 kPa, en pas infinitésimaux',
      'Diagramme de Clapeyron et T, P, V au cours du temps',
      'Courbes isotherme et adiabatique réversible affichées',
      'Gaz au repos'
    ],
    note: 'Cliquer sur Appliquer pour lancer la compression. Elle est réversible au départ. Diminuer le nombre de pas avant de lancer la rend irréversible. Le menu Options des graphes ajoute la pression sur le piston, pour relier le travail à une aire.',
    sections: ['Bilan'], panneauEnHaut: true,
    illustrer() { reglerTransfoAide({ paroi: 'cond', vise: 300e3, N: Infinity, courbes: ['isotherme', 'adiabatique'], vues: ['pv', 'temps'] }); }
  },
  {
    // Même compression que l'isotherme, pour comparer les pentes : V passe de
    // 0,6 à 0,27 L et T de 300 à 411 K. 10 s à l'écran, 13 s en 1 pas (0,31 L, 471 K)
    id: 'adiabatique', onglets: ['transformations'],
    titre: 'Transformation adiabatique, loi de Laplace', niveaux: ['cpge'], famille: 'Les transformations',
    motsCles: 'reversible irreversible isentropique quasi statique compression clapeyron pente coefficient gamma isolant',
    resume: 'Le gaz est prêt à être comprimé derrière une paroi isolante.',
    parametres: ['Nombre de pas', 'Pression visée', 'Nature du gaz'],
    reglages: [
      'Gaz diatomique en A : 100 kPa, 0,6 L, 300 K',
      'Paroi isolante',
      'Pression visée de 300 kPa, en pas infinitésimaux',
      'Diagramme de Clapeyron et T, P, V au cours du temps',
      'Courbes isotherme et adiabatique réversible affichées',
      'Gaz au repos'
    ],
    note: 'Cliquer sur Appliquer pour lancer la compression. Elle est réversible au départ. Diminuer le nombre de pas avant de lancer la rend irréversible. La nature du gaz se change dans la section État initial.',
    sections: ['Bilan'], panneauEnHaut: true,
    illustrer() { reglerTransfoAide({ paroi: 'isolant', vise: 300e3, N: Infinity, courbes: ['isotherme', 'adiabatique'], vues: ['pv', 'temps'] }); }
  },
  {
    // Départ à 45 cm et course de 20 cm : front raide, haute colonne de gaz,
    // et le front a le temps de descendre et de remonter au ralenti. Course
    // plus longue (15 cm visés) : le front ne se raidit pas à temps. Sans
    // graphe, le cylindre et les profils ont toute la place. 18 s à l'écran
    id: 'front', onglets: ['transformations'],
    titre: 'Transformation brutale : gaz hors d\'équilibre', niveaux: ['cpge'], famille: 'Équilibre et irréversibilité',
    motsCles: 'front onde pression temperature non uniforme non definie equilibre verin ralenti profil quasi statique irreversible',
    resume: 'Le vérin comprime le gaz plus vite que le son ne le traverse, et la scène passe au ralenti.',
    parametres: ['Nombre de pas', 'Hauteur visée du piston'],
    reglages: [
      'Gaz diatomique en A : 100 kPa, 0,9 L, 300 K',
      'Piston tenu par le vérin, paroi isolante',
      'Hauteur visée de 25 cm, en 1 pas',
      'Profils de pression et de température affichés',
      'Graphes masqués pour agrandir le cylindre'
    ],
    note: 'Cliquer sur Appliquer. La vitesse s\'adapte toute seule : ×1/5000 pendant la course, puis accélérée jusqu\'à l\'équilibre.',
    sections: ['Options'], panneauEnHaut: true,
    illustrer() { reglerTransfoAide({ V0: 0.9e-3, tenu: true, vise: 0.25, N: 1, aff: ['molecules', 'couleurT', 'profil', 'profilT'], vues: [] }); }
  },
  {
    // 100 → 250 kPa : en 1 pas, retour à 0,89 L et 355 K au lieu de 0,75 L et
    // 300 K ; en 10 pas, 0,76 L. À 300 kPa, le retour brutal frôle le haut du
    // cylindre (0,95 L). 27 s à l'écran
    id: 'irreversibilite-mecanique', onglets: ['transformations'],
    titre: 'Irréversibilité mécanique : aller-retour adiabatique', niveaux: ['cpge'], famille: 'Équilibre et irréversibilité',
    motsCles: 'deuxieme principe entropie creee compression detente brutale nombre de pas cause irreversible reversible',
    resume: 'Le gaz est comprimé puis détendu jusqu\'à la pression de départ, sans échange de chaleur.',
    parametres: ['Nombre de pas par étape', 'Pression maximale'],
    reglages: [
      'Gaz diatomique en A : 100 kPa, 0,75 L, 300 K',
      'Paroi isolante, piston libre',
      'Cycle Aller-retour entre 100 et 250 kPa, en 1 pas par étape',
      'Diagrammes de Clapeyron et entropique',
      'Gaz au repos'
    ],
    note: 'Cliquer sur Étape suivante, ou sur Tout le cycle. Les pointillés gris montrent le chemin réversible.',
    sections: ['Cycles', 'Bilan'],
    illustrer() { reglerTransfoAide({ cycle: { cle: 'allerretour', v: { Pmin: 100e3, Pmax: 250e3 } }, N: 1, vues: ['pv', 'ts'] }); }
  },
  {
    // Piston tenu : ni travail ni oscillation, seule la chaleur compte. S créée
    // de 36 mJ/K en 1 pas, 4 en 10, 0 en pas infinitésimaux (21 s à l'écran)
    id: 'irreversibilite-thermique', onglets: ['transformations'],
    titre: 'Irréversibilité thermique : transfert avec une source', niveaux: ['cpge'], famille: 'Équilibre et irréversibilité',
    motsCles: 'deuxieme principe entropie echangee creee thermostat ecart de temperature quasi statique irreversible paroi peu conductrice cause',
    resume: 'La source chauffe le gaz d\'un coup ou progressivement, et le bilan d\'entropie se trace en direct.',
    parametres: ['Nombre de pas', 'Paroi du fond'],
    reglages: [
      'Gaz diatomique en A : 100 kPa, 0,6 L, 300 K',
      'Piston tenu, paroi conductrice',
      'Source 1 à 300 K, température visée de 450 K, en 1 pas',
      'Diagramme entropique et bilans au cours du temps',
      'Gaz au repos'
    ],
    note: 'Cliquer sur Appliquer. Avec la paroi peu conductrice, la transformation est quasi statique mais reste irréversible.',
    sections: ['Bilan'], panneauEnHaut: true,
    illustrer() { reglerTransfoAide({ tenu: true, paroi: 'cond', organe: 'source', vise: 450, N: 1, vues: ['ts', 'bilans'] }); }
  },
  {
    // Gaz monoatomique : à sources égales, ses adiabatiques laissent des
    // isothermes plus longues, le cycle est nettement plus large qu'en
    // diatomique. 300 et 450 K : rendement 1/3. 29 s à l'écran
    id: 'carnot', onglets: ['transformations'],
    titre: 'Cycle de Carnot', niveaux: ['cpge'], famille: 'Les cycles des machines thermiques',
    motsCles: 'machine thermique ditherme moteur rendement theoreme de carnot isotherme adiabatique reversible source chaude froide',
    resume: 'Un moteur ditherme réversible, sur les diagrammes de Clapeyron et entropique.',
    parametres: ['Températures des sources', 'Pressions minimale et maximale', 'Nombre de pas par étape'],
    reglages: [
      'Gaz monoatomique, pression de 50 à 250 kPa',
      'Source froide à 300 K, source chaude à 450 K',
      'Étapes en pas infinitésimaux',
      'Diagrammes de Clapeyron et entropique',
      'Gaz au repos en A'
    ],
    note: 'Cliquer sur Étape suivante, ou sur Tout le cycle. Le rendement s\'affiche dans Bilan quand le cycle est fermé.',
    sections: ['Cycles', 'Bilan'],
    illustrer() { reglerTransfoAide({ gamma: 5 / 3, cycle: { cle: 'carnot', v: { Pmin: 50e3, Pmax: 250e3 } }, N: Infinity, vues: ['pv', 'ts'] }); }
  },
  {
    // Même gaz, mêmes sources et même pression maximale que Carnot, pour
    // comparer. Volumes de 0,3 à 0,75 L : cycle bien ouvert. 26 s à l'écran
    id: 'stirling', onglets: ['transformations'],
    titre: 'Cycle de Stirling', niveaux: ['cpge'], famille: 'Les cycles des machines thermiques',
    motsCles: 'machine thermique ditherme moteur rendement isotherme isochore regenerateur source chaude froide',
    resume: 'Un moteur ditherme à deux isothermes et deux isochores, avec les mêmes sources que le cycle de Carnot.',
    parametres: ['Volumes minimal et maximal', 'Températures des sources', 'Nombre de pas par étape'],
    reglages: [
      'Gaz monoatomique, volume de 0,3 à 0,75 L',
      'Pression de 250 kPa en A',
      'Source froide à 300 K, source chaude à 450 K',
      'Étapes en pas infinitésimaux',
      'Diagrammes de Clapeyron et entropique',
      'Gaz au repos en A'
    ],
    note: 'Cliquer sur Étape suivante, ou sur Tout le cycle. Le rendement s\'affiche dans Bilan quand le cycle est fermé.',
    sections: ['Cycles', 'Bilan'],
    illustrer() { reglerTransfoAide({ gamma: 5 / 3, P0: 250e3, cycle: { cle: 'stirling', v: { Vmin: 0.3e-3, Vmax: 0.75e-3 } }, N: Infinity, vues: ['pv', 'ts'] }); }
  }
];

const RUBRIQUES_AIDE = [
  // ── Onglet Pression ──
  {
    id: 'recipient', onglets: ['pression'], titre: 'Récipient et tableau',
    motsCles: 'piston glisser souris volume molecules chocs parois moyenne temperature quantite de matiere',
    image: 'images/aide/recipient.webp',
    html: `
      <p data-fleche="1"><strong>Changer le volume</strong> : faire glisser le piston vers le haut ou vers le bas.</p>
      <p data-fleche="2"><strong>Lire l'état du gaz</strong> : le tableau rappelle la température, la quantité de matière et le volume.</p>
      <p data-fleche="3"><strong>Compter les chocs</strong> : le nombre de chocs par seconde est donné pour chaque paroi. La paroi du haut est le piston.</p>
      <p data-fleche="4"><strong>Lire la moyenne</strong> : elle porte sur les quatre parois.</p>`
  },
  {
    id: 'controle-pression', onglets: ['pression'], titre: 'Contrôle',
    motsCles: 'pause reprendre reinitialiser vitesse ralenti raccourcis clavier touche espace',
    image: 'images/aide/controle-pression.webp',
    html: `
      <p data-fleche="1"><strong>Arrêter ou reprendre</strong> : cliquer sur Pause, ou appuyer sur la barre d'espace.</p>
      <p data-fleche="2"><strong>Revenir aux réglages d'ouverture</strong> : cliquer sur Réinitialiser, ou appuyer sur la touche R.</p>
      <p data-fleche="3"><strong>Ralentir l'animation</strong> : déplacer le curseur. Le ralenti aide à suivre une molécule jusqu'à la paroi.</p>`
  },
  {
    id: 'parametres-pression', onglets: ['pression'], titre: 'Paramètres',
    motsCles: 'temperature quantite de matiere mol volume litre pesanteur gravite',
    image: 'images/aide/parametres-pression.webp',
    html: `
      <p data-fleche="1"><strong>Régler la température</strong> : la vitesse des molécules change aussitôt.</p>
      <p data-fleche="2"><strong>Régler la quantité de matière</strong> : des molécules sont ajoutées ou retirées. Pour 0,10 mol, 100 molécules sont dessinées.</p>
      <p data-fleche="3"><strong>Régler le volume</strong> : le piston se déplace.</p>
      <p data-fleche="4"><strong>Ajouter la pesanteur</strong> : elle est nulle au départ.</p>`
  },

  // ── Onglet Transformations ──
  {
    id: 'cylindre', onglets: ['transformations'], titre: 'Cylindre et enceinte',
    motsCles: 'piston verin pince source isolant manometre chronometre temps molecules tranches modele limites echelle masse',
    image: 'images/aide/cylindre.webp',
    html: `
      <p data-fleche="1"><strong>Suivre le piston</strong> : sa hauteur se lit sur la graduation. Le vérin le saisit quand il est tenu.</p>
      <p data-fleche="2"><strong>Lire la pression de l'air</strong> : le manomètre indique celle de l'air au-dessus du piston.</p>
      <p data-fleche="3"><strong>Lire la durée</strong> : le chronomètre mesure les transformations et s'arrête à l'équilibre. La vitesse d'animation est écrite dessous.</p>
      <p data-fleche="4"><strong>Observer le gaz</strong> : il est rouge quand il est plus chaud que 20 °C, bleu quand il est plus froid.</p>
      <p data-fleche="5"><strong>Repérer la source</strong> : sa température est écrite dessus. La paroi du fond apparaît entre elle et le gaz.</p>
      <p><strong>Connaître les limites du modèle</strong> : le gaz est calculé en 80 tranches, les molécules ne font que l'illustrer. Les échanges de chaleur sont accélérés, et le cylindre est élargi sur le dessin.</p>`
  },
  {
    id: 'controle-tf', onglets: ['transformations'], titre: 'Contrôle',
    motsCles: 'pause reprendre raz vitesse ralenti accelere auto raccourcis clavier touche espace',
    image: 'images/aide/controle-tf.webp',
    html: `
      <p data-fleche="1"><strong>Arrêter ou reprendre</strong> : cliquer sur Pause, ou appuyer sur la barre d'espace.</p>
      <p data-fleche="2"><strong>Recommencer</strong> : cliquer sur RAZ, ou appuyer sur la touche R. Le gaz revient en A et les étapes sont effacées.</p>
      <p data-fleche="3"><strong>Changer la vitesse d'animation</strong> : déplacer le curseur, de ×1/5000 à ×10 000.</p>
      <p data-fleche="4"><strong>Laisser la page choisir la vitesse</strong> : garder Auto activé. Chaque transformation dure alors quelques secondes à l'écran.</p>`
  },
  {
    id: 'etat-initial', onglets: ['transformations'], titre: 'État initial',
    motsCles: 'dispositif air enceinte masses gaz monoatomique diatomique polyatomique gamma point de depart pression volume temperature',
    image: 'images/aide/etat-initial.webp',
    html: `
      <p data-fleche="1"><strong>Choisir comment la pression s'exerce</strong> : par l'air de l'enceinte, ou par des masses posées sur le piston.</p>
      <p data-fleche="2"><strong>Choisir le gaz</strong> : la valeur de γ s'affiche au-dessus.</p>
      <p data-fleche="3"><strong>Régler le point de départ A</strong> : taper les valeurs, ou cliquer sur − et +.</p>
      <p>Si des étapes sont déjà faites, le changement attend un clic sur Recommencer depuis A.</p>`
  },
  {
    id: 'montage', onglets: ['transformations'], titre: 'Montage',
    motsCles: 'piston libre tenu verin source temperature paroi isolante conductrice peu conductrice thermostat',
    image: ['images/aide/montage.webp', 'images/aide/source.webp'],
    html: `
      <p data-fleche="1"><strong>Tenir ou libérer le piston</strong> : cliquer sur Tenu pour garder le volume constant, ou sur Libre.</p>
      <p data-fleche="2"><strong>Changer de source</strong> : cliquer sur Source 1 ou Source 2.</p>
      <p data-fleche="3"><strong>Choisir la paroi du fond</strong> : Isolant bloque la chaleur. Peu conductrice la laisse passer lentement. Conductrice la laisse passer.</p>
      <p>Un changement qui agit sur le gaz commence une nouvelle étape.</p>
      <hr>
      <p data-fleche="4"><strong>Régler la température d'une source</strong> : cliquer sur sa flèche, puis taper la valeur.</p>
      <p>La source au contact du gaz se règle dans la section Transformation.</p>`
  },
  {
    id: 'transformation', onglets: ['transformations'], titre: 'Transformation',
    motsCles: 'viser valeur appliquer nombre de pas brutal reversible infinitesimal a la main voyant equilibre compression detente chauffage interrompre',
    image: ['images/aide/viser.webp', 'images/aide/main.webp'],
    html: `
      <p data-fleche="1"><strong>Choisir la manière d'agir</strong> : Viser une valeur, ou agir À la main.</p>
      <p data-fleche="2"><strong>Choisir sur quoi agir</strong> : le piston ou la source. La source demande une paroi non isolante.</p>
      <p data-fleche="3"><strong>Régler la valeur visée</strong> : c'est une pression ou une masse si le piston est libre, une hauteur s'il est tenu. La liste reprend la valeur d'un état déjà noté.</p>
      <p>L'état d'arrivée prévu s'affiche dessous. Il est aussi marqué en orange sur les diagrammes.</p>
      <p data-fleche="4"><strong>Choisir le nombre de pas</strong> : 1 donne une transformation brutale, ∞ une transformation réversible.</p>
      <p data-fleche="5"><strong>Lancer</strong> : cliquer sur Appliquer. Un carré rouge permet d'interrompre.</p>
      <hr>
      <p data-fleche="6"><strong>Attendre l'équilibre</strong> : à la main, le voyant passe au vert quand le gaz est à l'équilibre.</p>
      <p data-fleche="7"><strong>Faire un pas</strong> : cliquer sur un des deux boutons. Garder le bouton appuyé enchaîne les pas.</p>
      <p data-fleche="8"><strong>Régler la taille du pas</strong> : déplacer le curseur.</p>`
  },
  {
    id: 'cycles', onglets: ['transformations'], titre: 'Cycles',
    motsCles: 'aller-retour carnot stirling lenoir moteur etape suivante tout le cycle nombre de pas',
    image: 'images/aide/cycles.webp',
    html: `
      <p data-fleche="1"><strong>Choisir un cycle</strong> : cliquer sur son nom. Le cycle idéal s'affiche en gris sur les diagrammes. Un second clic le retire.</p>
      <p data-fleche="2"><strong>Régler le cycle</strong> : taper ses valeurs extrêmes. Les températures des sources se règlent dans Montage.</p>
      <p data-fleche="3"><strong>Suivre les étapes</strong> : l'étape à faire est mise en avant.</p>
      <p data-fleche="4"><strong>Choisir le nombre de pas</strong> : il vaut pour chaque étape du cycle.</p>
      <p data-fleche="5"><strong>Faire une étape</strong> : cliquer sur Étape suivante.</p>
      <p data-fleche="6"><strong>Parcourir le cycle entier</strong> : cliquer sur Tout le cycle.</p>`
  },
  {
    id: 'etapes', onglets: ['transformations'], titre: 'Étapes',
    motsCles: 'journal frise etat lettre revenir annuler derniere',
    image: 'images/aide/etapes.webp',
    html: `
      <p data-fleche="1"><strong>Annuler la dernière étape</strong> : cliquer sur Annuler la dernière.</p>
      <p data-fleche="2"><strong>Revenir à un état</strong> : cliquer sur ↺ et sa lettre. Les étapes suivantes sont effacées.</p>
      <p data-fleche="3"><strong>Mettre une étape en évidence</strong> : cliquer sur elle. Son bilan s'affiche dans la section Bilan.</p>
      <p data-fleche="4"><strong>Déplacer les courbes de référence</strong> : cliquer sur un état pour qu'elles passent par lui.</p>`
  },
  {
    id: 'bilan', onglets: ['transformations'], titre: 'Bilan',
    motsCles: 'premier principe deuxieme principe energie interne travail chaleur entropie creee echangee rendement cycle reversible irreversible',
    image: 'images/aide/bilan.webp',
    html: `
      <p data-fleche="1"><strong>Choisir la durée du bilan</strong> : la dernière étape, depuis A, ou un cycle fermé.</p>
      <p data-fleche="2"><strong>Lire l'énergie</strong> : ΔU, W et Q sont en joules, comptés positivement quand le gaz reçoit.</p>
      <p data-fleche="3"><strong>Lire l'entropie</strong> : S<sub>e</sub> est échangée avec la source, S<sub>c</sub> est créée.</p>
      <p data-fleche="4"><strong>Lire le verdict</strong> : il dit si la transformation est réversible.</p>
      <p>Pour un cycle fermé, le rendement ou l'efficacité s'affiche en plus.</p>`
  },
  {
    id: 'options-tf', onglets: ['transformations'], titre: 'Options et profils',
    motsCles: 'molecules couleur sondes profil pression temperature amplifie',
    image: ['images/aide/options-tf.webp', 'images/aide/profils.webp'],
    html: `
      <p data-fleche="1"><strong>Choisir l'affichage du gaz</strong> : cocher Molécules ou Couleur selon la température.</p>
      <p data-fleche="2"><strong>Mesurer en trois points</strong> : cocher Sondes.</p>
      <p data-fleche="3"><strong>Tracer les profils</strong> : cocher Profil de pression ou Profil de température.</p>
      <hr>
      <p data-fleche="4"><strong>Lire une sonde</strong> : elle donne la température et la pression à sa hauteur.</p>
      <p data-fleche="5"><strong>Lire un profil</strong> : chaque hauteur de la courbe correspond à la même hauteur dans le gaz.</p>
      <p data-fleche="6"><strong>Agrandir les petits écarts</strong> : cocher Profils amplifiés.</p>`
  },
  {
    id: 'vues', onglets: ['transformations'], titre: 'Diagrammes et graphes',
    motsCles: 'clapeyron entropique P(V) T(S) bilans tableau courbes de reference isotherme adiabatique isochore isobare pointilles hachures ajuster zoom molette reticule',
    image: ['images/aide/vues.webp', 'images/aide/tableau.webp'],
    html: `
      <p data-fleche="1"><strong>Afficher ou masquer un graphe</strong> : cliquer sur son nom. Tout masquer agrandit le cylindre.</p>
      <p data-fleche="2"><strong>Ajouter des courbes de référence</strong> : ouvrir Options, puis cocher Isotherme, Adiabatique, Isochore ou Isobare. La pression sur le piston s'y trouve aussi.</p>
      <p data-fleche="3"><strong>Recadrer</strong> : Ajuster cadre au plus près du tracé, Auto revient au cadrage de départ. La flèche ↶ revient à la vue précédente.</p>
      <p><strong>Zoomer</strong> : tourner la molette sur le graphe, ou cliquer sur Zoom puis tracer un rectangle. Faire glisser le graphe déplace la vue.</p>
      <p data-fleche="4"><strong>Lire des valeurs</strong> : cliquer sur +, puis survoler le graphe.</p>
      <p data-fleche="5"><strong>Lire le chemin</strong> : il est plein quand le gaz reste uniforme, pointillé d'un équilibre au suivant pour une transformation par pas.</p>
      <p data-fleche="6"><strong>Reconnaître une grandeur non définie</strong> : elle est remplacée par une bande hachurée, de la plus petite à la plus grande valeur dans le gaz.</p>
      <p><strong>Changer la place de chaque graphe</strong> : faire glisser les barres de séparation.</p>
      <hr>
      <p data-fleche="7"><strong>Comparer le gaz et l'extérieur</strong> : afficher le Tableau. Le signe = indique un équilibre, le signe ≠ un déséquilibre. Le point d'interrogation indique une grandeur non définie.</p>
      <p data-fleche="8"><strong>Suivre les bilans</strong> : afficher Bilans. Les cases de la légende affichent ou masquent chaque courbe.</p>`
  }
];

Aide.init({
  titre: o => o === 'pression' ? 'Pression d\'un gaz' : 'Transformations d\'un gaz parfait',
  onglet: () => ongletPrincipal,
  pause: {
    enPause: () => ongletPrincipal === 'pression' ? sim.paused : tf.paused,
    basculer: () => ongletPrincipal === 'pression' ? togglePause() : tfBasculerPause()
  },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

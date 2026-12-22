/* ══════════════════════════════════════════════════════════════════
   aide-contenu.js — Contenu de l'aide de Dissolution (fenêtre : aide/aide.js)
   Mode d'emploi illustré, une aide par onglet. Pas de notion à explorer :
   Mécanisme est une animation à lancer, Dissolution n'a que deux réglages.
   Chargé après ui.js et aide/aide.js.
   Auteur : Mathieu Berdous — berdouspc.com
   ══════════════════════════════════════════════════════════════════ */

const RUBRIQUES_AIDE = [
  // ═══ Onglet Mécanisme ═══
  {
    id: 'animation', onglets: ['mecanisme'], titre: 'Lire l\'animation',
    motsCles: 'cristal chlorure de sodium ions sodium chlorure eau verre zoom microscopique dissociation solvatation dispersion',
    image: 'images/aide/animation.webp',
    html: `
      <p data-fleche="1"><strong>Situer la scène</strong> : le cadre sur la photo indique la zone agrandie.</p>
      <p data-fleche="2"><strong>Suivre les étapes</strong> : un texte présente chaque étape. L'animation s'arrête quelques secondes pour laisser le temps de le lire.</p>
      <p data-fleche="3"><strong>Observer les ions</strong> : des molécules d'eau les arrachent au cristal et les entourent.</p>`
  },
  {
    id: 'controles-m', onglets: ['mecanisme'], titre: 'Contrôles',
    motsCles: 'lancer pause reprendre remettre a zero progression revenir en arriere vitesse lecture plein ecran projection',
    image: 'images/aide/controles-m.webp',
    html: `
      <p data-fleche="1"><strong>Lancer l'animation</strong> : cliquer sur Lancer. Le même bouton la met en pause.</p>
      <p data-fleche="2"><strong>Recommencer</strong> : cliquer sur Remettre à zéro.</p>
      <p data-fleche="3"><strong>Aller à un moment précis</strong> : déplacer le curseur. L'animation se met alors en pause.</p>
      <p data-fleche="4"><strong>Changer la vitesse</strong> : ouvrir la liste Vitesse de lecture.</p>
      <p data-fleche="5"><strong>Projeter l'animation</strong> : cliquer sur Plein écran. Un clic sur l'animation la met en pause. Bouger la souris fait apparaître la barre de lecture.</p>`
  },

  // ═══ Onglet Dissolution ═══
  {
    id: 'scene', onglets: ['dissolution'], titre: 'Dissoudre le soluté',
    motsCles: 'glisser coupelle solide verre ions molecules legende millimole paillasse table nettoyer',
    image: 'images/aide/scene.webp',
    html: `
      <p data-fleche="1"><strong>Lire la légende</strong> : elle donne la couleur de chaque entité. Une entité dessinée représente 1 mmol.</p>
      <p data-fleche="2"><strong>Prendre du soluté</strong> : cliquer sur le solide, puis le faire glisser au-dessus du verre et le lâcher. Chaque prise apporte 1 mmol.</p>
      <p data-fleche="3"><strong>Observer la solution</strong> : le soluté se dissout au contact de l'eau. Un solide ionique se sépare en ions.</p>
      <p data-fleche="4"><strong>Ramasser le soluté tombé</strong> : le reprendre sur la table, puis le lâcher dans le verre ou dans la coupelle. À partir de 10 morceaux sur la table, il faut la nettoyer avant d'en prendre d'autres.</p>`
  },
  {
    id: 'tableau', onglets: ['dissolution'], titre: 'Équation et tableau',
    motsCles: 'equation de dissolution quantite apportee effective concentration',
    image: 'images/aide/tableau.webp',
    html: `
      <p data-fleche="1"><strong>Lire l'équation</strong> : elle change avec le soluté choisi.</p>
      <p data-fleche="2"><strong>Lire ce qui est apporté</strong> : la première ligne compte le soluté versé dans l'eau.</p>
      <p data-fleche="3"><strong>Lire ce qui est présent en solution</strong> : la deuxième ligne donne les quantités effectives, après dissolution.</p>`
  },
  {
    id: 'controles-d', onglets: ['dissolution'], titre: 'Contrôles',
    motsCles: 'ajouter 1 mmol pause compter remettre a zero',
    image: 'images/aide/controles-d.webp',
    html: `
      <p data-fleche="1"><strong>Ajouter du soluté sans le glisser</strong> : cliquer sur Ajouter 1 mmol de soluté. Il tombe directement dans le verre.</p>
      <p data-fleche="2"><strong>Figer les entités</strong> : cliquer sur Pause, par exemple pour les compter.</p>
      <p data-fleche="3"><strong>Recommencer</strong> : cliquer sur Remettre à zéro. Le soluté et le volume sont conservés.</p>`
  },
  {
    id: 'reglages', onglets: ['dissolution'], titre: 'Soluté, volume et unité',
    motsCles: 'choisir solute ionique moleculaire volume solution litre concentration quantite de matiere mmol unite',
    image: 'images/aide/reglages.webp',
    html: `
      <p data-fleche="1"><strong>Choisir le soluté</strong> : ouvrir la liste. Changer de soluté vide la solution.</p>
      <p data-fleche="2"><strong>Régler le volume</strong> : déplacer le curseur, de 0,10 à 2,00 L. Le soluté déjà dissous reste en solution.</p>
      <p data-fleche="3"><strong>Choisir la grandeur du tableau</strong> : cliquer sur n pour les quantités de matière, ou sur c pour les concentrations.</p>`
  }
];

Aide.init({
  titre: o => ({ mecanisme: 'Mécanisme de dissolution', dissolution: 'Dissolution' })[o],
  onglet: () => state.onglet,
  // Chaque onglet a sa propre pause
  pause: {
    enPause: () => state.onglet === 'mecanisme' ? state.paused || state.ended : dissState.paused,
    basculer: () => { if (state.onglet === 'mecanisme') togglePause(); else dissTogglePause(); }
  },
  rubriques: RUBRIQUES_AIDE
});

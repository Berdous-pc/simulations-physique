/* ══════════════════════════════════════════════════════════════════
   aide-contenu.js — Contenu de l'aide de Réaction (fenêtre : aide/aide.js)
   Mode d'emploi illustré, une aide par onglet. Pas de notion à explorer :
   choisir une réaction et deux quantités suffit à préparer la page.
   Chargé après ui.js et aide/aide.js.
   Auteur : Mathieu Berdous — berdouspc.com
   ══════════════════════════════════════════════════════════════════ */

// Pause de l'aide : l'équilibrage a déjà la sienne (bouton Pause). La réaction
// de l'onglet Réactif limitant est figée ici, puis reprend où elle en était.
function animationEnPauseAide() {
  if (state.animEq) return state.animEq.paused || state.animEq.done;
  if (state.animLim) return state.animLim.figeeA !== undefined;
  return true;                               // rien ne bouge
}
function basculerAnimationAide() {
  if (state.animEq) { if (state.animEq.paused) resumeAnimEq(); else pauseAnimEq(); return; }
  const anim = state.animLim;
  if (!anim) return;
  if (anim.figeeA === undefined) {
    cancelAnimationFrame(anim.rafId);
    anim.figeeA = performance.now();
  } else {
    if (anim.t0 !== null) anim.t0 += performance.now() - anim.figeeA;
    delete anim.figeeA;
    anim.rafId = requestAnimationFrame(t => tickAnimLim(t));
  }
}

const RUBRIQUES_AIDE = [
  // ═══ Onglet Équilibrage ═══
  {
    id: 'equation', onglets: ['equilibrage'], titre: 'Équation et coefficients',
    motsCles: 'choisir reaction stoechiometrique nombre molecules reactifs produits ajuster',
    image: ['images/aide/choix-eq.webp', 'images/aide/equation.webp'],
    html: `
      <p data-fleche="1"><strong>Choisir la réaction</strong> : ouvrir la liste. Les réactions sont rangées de la plus simple à la plus difficile.</p>
      <hr>
      <p data-fleche="2"><strong>Régler un coefficient</strong> : cliquer sur les flèches, ou taper un nombre de 1 à 11. Une case vide compte pour 1.</p>
      <p data-fleche="3"><strong>Voir les réactifs</strong> : le nombre de molécules suit les coefficients.</p>
      <p data-fleche="4"><strong>Voir les produits</strong> : leurs colonnes restent vides jusqu'au test.</p>`
  },
  {
    id: 'tester', onglets: ['equilibrage'], titre: 'Tester l\'équilibrage',
    motsCles: 'animation pause reprendre raz vitesse zone de transition atomes restants conservation',
    image: ['images/aide/actions-eq.webp', 'images/aide/tester.webp'],
    html: `
      <p data-fleche="1"><strong>Changer la vitesse</strong> : déplacer le curseur. Sur Instantané, le résultat s'affiche sans animation.</p>
      <p data-fleche="2"><strong>Lancer le test</strong> : cliquer sur Tester. Les réactifs se séparent en atomes, qui se regroupent pour former les produits. Pendant l'animation, le même bouton la met en pause.</p>
      <p data-fleche="3"><strong>Recommencer</strong> : cliquer sur RAZ. Les coefficients sont conservés.</p>
      <hr>
      <p data-fleche="4"><strong>Voir les produits formés</strong> : ils apparaissent dans leur colonne.</p>
      <p data-fleche="5"><strong>Repérer les atomes en trop</strong> : ils restent dans la zone de transition.</p>
      <p data-fleche="6"><strong>Lire le résultat</strong> : le message indique si la réaction est équilibrée. Sinon, il compte les atomes restants et les molécules manquantes.</p>`
  },
  {
    id: 'options-eq', onglets: ['equilibrage'], titre: 'Options',
    motsCles: 'afficher produits reactifs coefficients 1 pales',
    image: 'images/aide/options-eq.webp',
    html: `
      <p data-fleche="1"><strong>Montrer les produits attendus</strong> : cliquer sur Afficher les produits. Ils apparaissent en pâle, selon leurs coefficients.</p>
      <p data-fleche="2"><strong>Garder les réactifs visibles</strong> : cliquer sur Afficher les réactifs. Ils restent en pâle pendant et après le test.</p>
      <p data-fleche="3"><strong>Écrire les coefficients égaux à 1</strong> : cliquer sur Afficher les coefficients 1.</p>`
  },
  {
    id: 'test-eq', onglets: ['equilibrage'], titre: 'Mode Test',
    motsCles: 'exercice quiz evaluation score points',
    image: 'images/aide/test-eq.webp',
    html: `
      <p data-fleche="1"><strong>S'entraîner</strong> : cliquer sur Mode Test. Cinq réactions sont tirées au hasard, de difficulté croissante.</p>
      <p><strong>Répondre</strong> : régler les coefficients, puis cliquer sur Tester. Il y a deux essais par réaction. Le premier rapporte 1 point, le second 0,5 point.</p>
      <p><strong>Quitter le test</strong> : cliquer sur Sortir du mode test, à la place du bouton Mode Test.</p>`
  },

  // ═══ Onglet Réactif limitant ═══
  {
    id: 'tableau', onglets: ['limitant'], titre: 'Réaction et quantités initiales',
    motsCles: 'choisir tableau avancement quantite de matiere mol aleatoire molecules',
    image: ['images/aide/choix-lim.webp', 'images/aide/tableau.webp'],
    html: `
      <p data-fleche="1"><strong>Choisir la réaction</strong> : ouvrir la liste. Les équations sont déjà équilibrées.</p>
      <p data-fleche="2"><strong>Tirer des quantités au hasard</strong> : cliquer sur Quantités initiales aléatoires.</p>
      <hr>
      <p data-fleche="3"><strong>Régler une quantité initiale</strong> : cliquer sur − ou +, ou taper une valeur de 0 à 20 mol.</p>
      <p data-fleche="4"><strong>Voir les quantités</strong> : une molécule dessinée représente 1 mol.</p>
      <p data-fleche="5"><strong>Lire l'avancement et les quantités</strong> : la dernière ligne se met à jour pendant la réaction.</p>`
  },
  {
    id: 'avancement', onglets: ['limitant'], titre: 'Faire avancer la réaction',
    motsCles: 'reagir xmax avancement maximal pas a pas raz vitesse etat final reactif restant exces',
    image: ['images/aide/actions-lim.webp', 'images/aide/avancement.webp'],
    html: `
      <p data-fleche="1"><strong>Changer la vitesse</strong> : déplacer le curseur. Sur Instantané, le résultat s'affiche sans animation.</p>
      <p data-fleche="2"><strong>Aller jusqu'à l'état final</strong> : cliquer sur Réagir jusqu'à x<sub>max</sub>.</p>
      <p data-fleche="3"><strong>Avancer pas à pas</strong> : cliquer sur Augmenter l'avancement de 1 mol.</p>
      <p data-fleche="4"><strong>Recommencer</strong> : cliquer sur RAZ. Les quantités initiales sont conservées.</p>
      <hr>
      <p data-fleche="5"><strong>Voir les réactifs restants</strong> : les molécules consommées disparaissent. Celles qui ne participent pas à l'étape suivante sont en pâle.</p>
      <p data-fleche="6"><strong>Voir les produits formés</strong> : ils apparaissent dans leur colonne.</p>
      <p data-fleche="7"><strong>Lire l'avancement maximal</strong> : x<sub>max</sub> s'affiche à la fin de la réaction.</p>`
  },
  {
    id: 'options-lim', onglets: ['limitant'], titre: 'Options',
    motsCles: 'prediction prevoir comparaison coefficients stoechiometriques limitant',
    image: ['images/aide/options-lim.webp', 'images/aide/lignes-lim.webp'],
    html: `
      <p data-fleche="1"><strong>Faire prévoir l'état final</strong> : cliquer sur Mode prédiction.</p>
      <p data-fleche="2"><strong>Comparer les quantités initiales</strong> : cliquer sur Comparaison. Le premier clic compare les quantités seules. Le deuxième les divise par leur coefficient. Le troisième masque la comparaison.</p>
      <p data-fleche="3"><strong>Écrire les coefficients égaux à 1</strong> : cliquer sur Afficher les coefficients 1.</p>
      <hr>
      <p data-fleche="4"><strong>Remplir la prédiction</strong> : compléter toutes les cases avant de lancer la réaction. À la fin, les cases justes deviennent vertes et les cases fausses deviennent rouges.</p>
      <p data-fleche="5"><strong>Lire la comparaison</strong> : avec les coefficients, le réactif limitant est écrit au bout de la ligne.</p>`
  },
  {
    id: 'test-lim', onglets: ['limitant'], titre: 'Mode Test',
    motsCles: 'exercice quiz evaluation score points prediction',
    image: 'images/aide/test-lim.webp',
    html: `
      <p data-fleche="1"><strong>S'entraîner</strong> : cliquer sur Mode Test. Cinq réactions sont tirées au hasard, avec leurs quantités initiales.</p>
      <p><strong>Répondre</strong> : remplir la ligne de prédiction, puis cliquer sur Réagir jusqu'à x<sub>max</sub>. Une prédiction entièrement juste rapporte 1 point.</p>
      <p><strong>Quitter le test</strong> : cliquer sur Sortir du mode test, à la place du bouton Mode Test.</p>`
  }
];

Aide.init({
  titre: o => ({ equilibrage: 'Équilibrage', limitant: 'Réactif limitant' })[o],
  onglet: () => state.onglet,
  pause: { enPause: animationEnPauseAide, basculer: basculerAnimationAide },
  rubriques: RUBRIQUES_AIDE
});

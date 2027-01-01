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
      <p data-fleche="1"><strong>Choix de la réaction</strong> : la liste va de la plus simple à la plus difficile.</p>
      <hr>
      <p data-fleche="2"><strong>Coefficients</strong> : de 1 à 11. Une case vide compte pour 1.</p>
      <p data-fleche="3"><strong>Réactifs</strong> : le nombre de molécules suit les coefficients.</p>
      <p data-fleche="4"><strong>Produits</strong> : leurs colonnes restent vides jusqu'au test.</p>`
  },
  {
    id: 'tester', onglets: ['equilibrage'], titre: 'Tester l\'équilibrage',
    motsCles: 'animation pause reprendre raz vitesse zone de transition atomes restants conservation',
    image: ['images/aide/actions-eq.webp', 'images/aide/tester.webp'],
    html: `
      <p data-fleche="1"><strong>Vitesse</strong> : sur Instantané, le résultat s'affiche sans animation.</p>
      <p data-fleche="2"><strong>Tester les coefficients</strong> : les réactifs se séparent en atomes, qui se regroupent pour former les produits. Pendant l'animation, le même bouton la met en pause.</p>
      <p data-fleche="3"><strong>Remise à zéro</strong> : les coefficients sont conservés.</p>
      <hr>
      <p data-fleche="4"><strong>Produits formés</strong></p>
      <p data-fleche="5"><strong>Atomes en trop</strong> : ils restent dans la zone de transition.</p>
      <p data-fleche="6"><strong>Résultat</strong> : si la réaction n'est pas équilibrée, le message compte les atomes restants et les molécules manquantes.</p>`
  },
  {
    id: 'options-eq', onglets: ['equilibrage'], titre: 'Options',
    motsCles: 'afficher produits reactifs coefficients 1 pales',
    image: 'images/aide/options-eq.webp',
    html: `
      <p data-fleche="1"><strong>Produits attendus</strong> : ils apparaissent en pâle, selon leurs coefficients.</p>
      <p data-fleche="2"><strong>Réactifs toujours visibles</strong> : ils restent en pâle pendant et après le test.</p>
      <p data-fleche="3"><strong>Coefficients égaux à 1</strong></p>`
  },
  {
    id: 'test-eq', onglets: ['equilibrage'], titre: 'Se tester',
    motsCles: 'mode test exercice quiz evaluation score points',
    image: 'images/aide/test-eq.webp',
    html: `
      <p data-fleche="1"><strong>Se tester</strong> : cinq réactions sont tirées au hasard, de difficulté croissante.</p>
      <p><strong>Répondre</strong> : régler les coefficients, puis cliquer sur Tester. Il y a deux essais par réaction. Le premier rapporte 1 point, le second 0,5 point.</p>
      <p>Le bouton Quitter le test prend la place du bouton Se tester.</p>`
  },

  // ═══ Onglet Réactif limitant ═══
  {
    id: 'tableau', onglets: ['limitant'], titre: 'Réaction et quantités initiales',
    motsCles: 'choisir tableau avancement quantite de matiere mol aleatoire molecules',
    image: ['images/aide/choix-lim.webp', 'images/aide/tableau.webp'],
    html: `
      <p data-fleche="1"><strong>Choix de la réaction</strong> : les équations sont déjà équilibrées.</p>
      <p data-fleche="2"><strong>Quantités initiales au hasard</strong></p>
      <hr>
      <p data-fleche="3"><strong>Quantités initiales</strong> : de 0 à 20 mol.</p>
      <p data-fleche="4"><strong>Molécules</strong> : une molécule dessinée représente 1 mol.</p>
      <p data-fleche="5"><strong>Avancement et quantités</strong> : la dernière ligne se met à jour pendant la réaction.</p>`
  },
  {
    id: 'avancement', onglets: ['limitant'], titre: 'Faire avancer la réaction',
    motsCles: 'reagir xmax avancement maximal pas a pas raz vitesse etat final reactif restant exces',
    image: ['images/aide/actions-lim.webp', 'images/aide/avancement.webp'],
    html: `
      <p data-fleche="1"><strong>Vitesse</strong> : sur Instantané, le résultat s'affiche sans animation.</p>
      <p data-fleche="2"><strong>Aller jusqu'à l'état final</strong></p>
      <p data-fleche="3"><strong>Avancer pas à pas</strong></p>
      <p data-fleche="4"><strong>Remise à zéro</strong> : les quantités initiales sont conservées.</p>
      <hr>
      <p data-fleche="5"><strong>Réactifs restants</strong> : les molécules consommées disparaissent. Celles qui ne participent pas à l'étape suivante sont en pâle.</p>
      <p data-fleche="6"><strong>Produits formés</strong></p>
      <p data-fleche="7"><strong>Avancement maximal</strong> : il s'affiche à la fin de la réaction.</p>`
  },
  {
    id: 'options-lim', onglets: ['limitant'], titre: 'Options',
    motsCles: 'prediction prevoir comparaison coefficients stoechiometriques limitant',
    image: ['images/aide/options-lim.webp', 'images/aide/lignes-lim.webp'],
    html: `
      <p data-fleche="1"><strong>Faire prévoir l'état final</strong></p>
      <p data-fleche="2"><strong>Comparaison des quantités initiales</strong> : le premier clic compare les quantités seules. Le deuxième les divise par leur coefficient. Le troisième masque la comparaison.</p>
      <p data-fleche="3"><strong>Coefficients égaux à 1</strong></p>
      <hr>
      <p data-fleche="4"><strong>Prédiction</strong> : toutes les cases doivent être remplies avant de lancer la réaction. À la fin, les cases justes deviennent vertes et les cases fausses deviennent rouges.</p>
      <p data-fleche="5"><strong>Résultat de la comparaison</strong> : avec les coefficients, le réactif limitant est écrit au bout de la ligne.</p>`
  },
  {
    id: 'test-lim', onglets: ['limitant'], titre: 'Se tester',
    motsCles: 'mode test exercice quiz evaluation score points prediction',
    image: 'images/aide/test-lim.webp',
    html: `
      <p data-fleche="1"><strong>Se tester</strong> : cinq réactions sont tirées au hasard, avec leurs quantités initiales.</p>
      <p><strong>Répondre</strong> : remplir la ligne de prédiction, puis cliquer sur Réagir jusqu'à x<sub>max</sub>. Une prédiction entièrement juste rapporte 1 point.</p>
      <p>Le bouton Quitter le test prend la place du bouton Se tester.</p>`
  }
];

Aide.init({
  titre: o => ({ equilibrage: trad('Équilibrage'), limitant: trad('Réactif limitant') })[o],
  onglet: () => state.onglet,
  pause: { enPause: animationEnPauseAide, basculer: basculerAnimationAide },
  rubriques: RUBRIQUES_AIDE
});

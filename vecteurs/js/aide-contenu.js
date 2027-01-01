// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//  RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
//  Pas de notion à illustrer : la page se règle en un ou deux gestes.
// ══════════════════════════════════════════════════════════════════════

'use strict';

const RUBRIQUES_AIDE = [
  {
    id: 'plan', titre: 'Plan',
    motsCles: 'tracer modifier deplacer glisser pointe origine repere grille zoom zoomer molette recentrer souris v',
    image: 'images/aide/plan.webp',
    html: `
      <p><strong>Tracer un vecteur</strong> : appuyer sur la touche V, puis glisser dans le plan.</p>
      <p data-fleche="1"><strong>Modifier un vecteur</strong> : glisser sa pointe.</p>
      <p data-fleche="2"><strong>Déplacer un vecteur</strong> : glisser son corps. Ses coordonnées ne changent pas.</p>
      <p data-fleche="3"><strong>Vecteur calculé</strong> : il n'a pas de poignée. Sa formule fixe ses coordonnées.</p>
      <p data-fleche="4"><strong>Zoomer et recentrer</strong> : la molette zoome aussi. Recentrer montre tous les vecteurs.</p>
      <p><strong>Déplacer la vue</strong> : glisser dans le vide.</p>`
  },
  {
    id: 'bulle', titre: 'Bulle d\'un vecteur',
    motsCles: 'norme angle theta renommer nom dupliquer supprimer origine coefficient formule construction rejouer animation selectionner',
    image: ['images/aide/bulle-libre.webp', 'images/aide/bulle-calcule.webp'],
    html: `
      <p><strong>Ouvrir la bulle</strong> : cliquer sur un vecteur. Un clic dans le vide la ferme.</p>
      <p data-fleche="1"><strong>Renommer</strong> : cliquer sur le nom. Taper « F1 » écrit F avec l'indice 1.</p>
      <p data-fleche="2"><strong>Norme et angle avec l'axe des x</strong> : taper une valeur pour l'imposer.</p>
      <p data-fleche="3"><strong>Autres actions</strong> : dupliquer, ramener à l'origine, supprimer.</p>
      <hr>
      <p data-fleche="4"><strong>Coefficients d'un vecteur calculé</strong> : le résultat change aussitôt dans le plan.</p>
      <p data-fleche="5"><strong>Construction</strong> : les vecteurs transparents sont des copies mises bout à bout.</p>
      <p data-fleche="6"><strong>Rejouer la construction</strong> : ouvrir ce menu ou appuyer sur Espace. Le menu donne aussi la norme et l'angle.</p>`
  },
  {
    id: 'vecteurs', titre: 'Vecteurs',
    motsCles: 'liste coordonnees taper saisir supprimer base i j annuler vider raz ajouter',
    image: 'images/aide/vecteurs.webp',
    html: `
      <p data-fleche="1"><strong>Coordonnées</strong> : les taper pour une valeur précise. Celles d'un vecteur calculé ne se modifient pas.</p>
      <p data-fleche="2"><strong>Supprimer</strong></p>
      <p data-fleche="3"><strong>Vecteurs de base</strong> : ils apparaissent dans le plan et dans Combiner.</p>
      <p data-fleche="4"><strong>Tracer un vecteur</strong> : le prochain glisser dans le plan le trace. Le plan contient huit vecteurs au plus.</p>
      <p data-fleche="5"><strong>Annuler la dernière action</strong></p>
      <p data-fleche="6"><strong>RAZ</strong> : le plan se vide et l'affichage revient au départ. Vider garde l'affichage choisi.</p>`
  },
  {
    id: 'combiner', titre: 'Combiner',
    motsCles: 'somme addition additionner difference soustraction soustraire multiplier coefficient combinaison lineaire oppose relation de chasles',
    image: 'images/aide/combiner.webp',
    html: `
      <p data-fleche="1"><strong>Nombre de chaque vecteur</strong> : un nombre négatif retranche le vecteur. Les nombres décimaux se tapent au clavier.</p>
      <p data-fleche="2"><strong>Calcul préparé</strong></p>
      <p data-fleche="3"><strong>Tracer le résultat</strong> : la construction s'anime dans le plan.</p>
      <p><strong>Modifier un vecteur de départ</strong> : le résultat suit.</p>
      <p><strong>Changer le calcul ensuite</strong> : cliquer sur le résultat, puis régler ses coefficients dans sa bulle.</p>`
  },
  {
    id: 'comparer', titre: 'Comparer deux vecteurs',
    motsCles: 'angle produit scalaire orthogonaux perpendiculaires colineaires determinant paralleles',
    image: 'images/aide/comparer.webp',
    html: `
      <p data-fleche="1"><strong>Choisir les vecteurs</strong> : cliquer sur un nom.</p>
      <p data-fleche="2"><strong>Angle entre les deux vecteurs</strong> : il est aussi tracé dans le plan tant que la section est ouverte.</p>
      <p data-fleche="3"><strong>Produit scalaire</strong></p>
      <p data-fleche="4"><strong>Colinéarité</strong></p>`
  },
  {
    id: 'decomposer', titre: 'Décomposer',
    motsCles: 'decomposition base exprimer combinaison lineaire directions',
    image: 'images/aide/decomposer.webp',
    html: `
      <p data-fleche="1"><strong>Vecteur à décomposer</strong> : cliquer sur son nom pour en choisir un autre.</p>
      <p data-fleche="2"><strong>Vecteurs de décomposition</strong> : i et j sont toujours proposés.</p>
      <p data-fleche="3"><strong>Résultat</strong> : il est aussi tracé dans le plan tant que la section est ouverte.</p>`
  },
  {
    id: 'affichage', titre: 'Affichage',
    motsCles: 'coordonnees norme angle projections axes constructions points a b grille entieres arrondi aimant',
    image: 'images/aide/affichage.webp',
    html: `
      <p data-fleche="1"><strong>Valeurs écrites à côté des vecteurs</strong></p>
      <p data-fleche="2"><strong>Projections sur les axes</strong></p>
      <p data-fleche="3"><strong>Montrer toutes les constructions</strong> : sans cette option, seule celle du vecteur sélectionné est visible.</p>
      <p data-fleche="4"><strong>Points A et B</strong> : ce sont l'origine et l'extrémité du vecteur sélectionné, avec leurs coordonnées.</p>
      <p data-fleche="5"><strong>Coordonnées entières</strong> : décocher pour tracer au dixième.</p>`
  },
  {
    id: 'test', titre: 'Se tester',
    motsCles: 'mode test exercice question theme serie score point essai unite force somme vitesse variation travail definition copie construction entrainement',
    image: ['images/aide/test-choix.webp', 'images/aide/test-question.webp'],
    html: `
      <p data-fleche="1"><strong>Thème</strong> : les questions vont de la plus simple à la plus difficile. Le mélange les tire au hasard.</p>
      <p data-fleche="2"><strong>Longueur de la série</strong> : en 10 questions, chaque type de question revient deux fois.</p>
      <p data-fleche="3"><strong>Définitions utilisées</strong> : choisir celles du cours. Elles sont rappelées dans les énoncés et retenues pour la prochaine fois.</p>
      <hr>
      <p data-fleche="4"><strong>Copier un vecteur donné</strong> : le glisser. L'original reste en place. Un double-clic inverse la copie.</p>
      <p data-fleche="5"><strong>Tracer la réponse</strong> : glisser dans le plan. Un nouveau tracé remplace le précédent.</p>
      <p data-fleche="6"><strong>Échelle</strong></p>
      <p><strong>Réponse chiffrée</strong> : écrire la valeur suivie de son unité, par exemple « 12 N » ou « 3,5 m/s ».</p>
      <p><strong>Points</strong> : 1 point au premier essai, 0,5 au second. Une valeur juste sans la bonne unité perd la moitié des points. Une question à laquelle on répond par oui ou non n'a qu'un essai.</p>
      <p><strong>Quitter le test</strong> : le plan d'avant le test revient.</p>`
  },
  {
    id: 'raccourcis', titre: 'Raccourcis clavier',
    motsCles: 'clavier touche raccourci fleches espace',
    html: `
      <table>
        <tr><td><kbd>V</kbd></td><td>Tracer un vecteur</td></tr>
        <tr><td>Flèches</td><td>Modifier le vecteur sélectionné</td></tr>
        <tr><td><kbd>Maj</kbd> + flèches</td><td>Déplacer le vecteur sélectionné</td></tr>
        <tr><td><kbd>Espace</kbd></td><td>Rejouer la construction du vecteur sélectionné</td></tr>
        <tr><td><kbd>Suppr</kbd></td><td>Supprimer le vecteur sélectionné</td></tr>
        <tr><td><kbd>Ctrl</kbd>+<kbd>Z</kbd></td><td>Annuler</td></tr>
        <tr><td><kbd>+</kbd> et <kbd>-</kbd></td><td>Zoomer</td></tr>
        <tr><td><kbd>R</kbd></td><td>RAZ</td></tr>
        <tr><td><kbd>Échap</kbd></td><td>Abandonner le tracé, fermer la bulle</td></tr>
        <tr><td><kbd>Entrée</kbd></td><td>Valider une réponse du test</td></tr>
      </table>`
  }
];

Aide.init({
  titre: 'Vecteurs',
  notions: [],
  rubriques: RUBRIQUES_AIDE
});

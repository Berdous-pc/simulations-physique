# Vecteurs — architecture

Auteur : Mathieu Berdous. Licence CC BY-NC 4.0.

Page sans onglet : un plan Oxy où l'on trace, modifie, additionne et décompose des vecteurs, et un mode test par thèmes. Niveau Seconde et Première.

**Reste à faire après validation de l'auteur** : aide (`js/aide-contenu.js`), anglais (`i18n/en.js`, bouton de langue, `hreflang`), carte d'accueil, aperçu, `sitemap.xml`, ligne dans `CONTEXTE_PROJET.md`. Les textes passent déjà par `trad` et les nombres par `I18n.decimal`.

**Exemples en physique** : retirés en décembre 2026, décors trop rigides dans une page où tout se modifie (dernière version : commit 3549a08). S'ils reviennent, la situation doit réagir aux vecteurs ; plutôt dans une page à part.

## Fichiers (ordre de chargement)

| Fichier | Rôle |
|---|---|
| `js/sim.js` | État `sim`, vecteurs de base `BASE`, calcul vectoriel, noms, annuler, mise en forme |
| `js/plan.js` | Repère, dessin, placement des étiquettes, constructions animées, gestes |
| `js/bulle.js` | Bulle du vecteur sélectionné, compteurs, menus, renommage |
| `js/questions.js` | Tirage des questions (`THEMES`, `tireSerie`) ; ne touche pas à la page |
| `js/test.js` | Déroulé du mode test : question, correction, score |
| `js/ui.js` | Panneau, clavier, boucle de rendu |

## Principe des contrôles (décidé avec l'auteur, décembre 2026)

**« Combiner » crée, la bulle modifie.** Combiner a un compteur par vecteur et se remet à zéro après « Tracer ». La bulle d'un vecteur libre donne sa norme et son angle ; celle d'un vecteur calculé, sa formule et ses compteurs, qui agissent en temps réel. L'affichage reste dans le panneau, comme sur tout le site.

Trois styles de traits, un seul sens chacun :
- flèche franche : vecteur du plan ;
- flèche transparente (`copie`) : copie qui sert à une construction ou à une décomposition ;
- pointillés sans pointe : projection.

## Vecteurs

`{ id, nom, coul, ox, oy, x, y, termes }`. `ox, oy` : origine du représentant dessiné. `termes` : `null` pour un vecteur libre, sinon `[{ k, id }]`. `recalcule()` met alors `x, y` à jour. Les opérandes précèdent toujours leur résultat dans la liste. Supprimer un opérande rend le résultat libre. `i` et `j` ont les id -1 et -2, hors de la liste ; `disponibles()` les ajoute à Combiner quand « Vecteurs de base » est coché. Comparer et Décomposer les proposent toujours ; ils sont dessinés s'ils y sont choisis (`baseVisible`). Un nom `v_1` s'écrit avec un indice ; `nomSaisi()` lit « v1 » et refuse les noms pris ou réservés.

## Gestes

- Pointe (poignée) : modifier. Corps : déplacer. Vide : déplacer la vue.
- « + Vecteur » (`sim.trace`) : le prochain glisser trace, même depuis un autre vecteur. Le plan est vide à l'ouverture : `#invite` indique la touche V, puis le geste.
- Molette ou deux doigts : zoomer. Clic sans glisser dans le vide : ferme la bulle.
- `aimante()` : bouts des autres vecteurs, puis nœuds de la grille ; au dixième si « Coordonnées entières » est décoché.

## Clavier

Flèches : modifier le vecteur sélectionné ; Maj + flèches : le déplacer. Suppr : supprimer. Ctrl + Z : annuler. V : « + Vecteur ». Espace : rejouer la construction. + et − : zoomer. R : RAZ. Échap : fermer le menu, sinon abandonner le tracé, sinon fermer la bulle. Entrée : valider en mode test. Rien ne se déclenche pendant une saisie ; en mode test, seuls Entrée, + et − agissent.

## Mises à jour

`construitPanneau()` refait le HTML après un changement de structure. `majValeurs()` ne change que les nombres. La bulle n'est replacée (`bulle.aPlacer`) qu'après une sélection, un glisser ou un zoom : ses boutons ne doivent pas bouger sous la souris.

Comparer et Décomposer : une seule section ouverte à la fois, ses tracés sont visibles dans le plan (événement `sectionrepliee`).

## Constructions

`sim.cons = { id, p }`, avec `p` de 0 à 1, est la construction animée, toujours bout à bout. Hors test, on montre celle du vecteur calculé sélectionné, ou toutes si « Montrer toutes les constructions » est coché ; seules les copies du vecteur sélectionné sont nommées. « ⋯ » de la bulle ou Espace la rejoue. `deroule(v)` donne les dates des gestes : chaque terme est multiplié sur place, origine fixe, puis déplacé sans tourner ; le résultat est tracé en dernier. Une pause suit chaque geste, les gestes inutiles sont sautés. Le terme en cours est surligné dans la formule de la bulle.

## Mode test

- Séries de 10. 1 point au premier essai, 0,5 au second, 0 ensuite. « Oui ou non » n'a qu'un essai (`unEssai`).
- `planTest` (plan.js) porte les réglages du plan pendant le test ; `null` en dehors. Le plan de l'élève est rendu à la sortie.
- **Ajouter une question** : écrire une fonction dans la liste du thème (`Q_…`). Le format est décrit en tête de `questions.js`. `erreurs` contient les erreurs reconnues et leur message. `corrige.termes` rejoue la construction.
- Mélange : chaque thème au moins une fois, puis bilan par thème.

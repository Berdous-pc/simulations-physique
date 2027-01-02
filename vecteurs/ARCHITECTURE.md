# Vecteurs — architecture

Auteur : Mathieu Berdous. Licence CC BY-NC 4.0.

Page sans onglet : un plan Oxy où l'on trace, modifie, additionne et décompose des vecteurs, et un mode test par thèmes. Niveau Seconde et Première.

**Anglais** : `en/vectors/`, fabriquée par `i18n/generer.py`. Les classes (Seconde, Première) n'y sont pas affichées. Dans le mode test, la virgule des milliers est acceptée (« 1,200 N »). `trad('Annuler{c}')` donne « Cancel » pour la fenêtre de choix, car « Annuler » y vaut « Undo ».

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
| `js/panneau-repliable.js` | flèches du panneau, commandes dans la scène (panneau replié) |
| `js/defilement.js` | barre de défilement au bon endroit, iPhone couché |
| `js/aide-contenu.js` | Mode d'emploi. Aucune notion à illustrer : la page se règle en un ou deux gestes |
| `js/sections-repliables.js` | sections du panneau repliables (chargé en dernier) |
| `aide-captures.js` | Images de l'aide, pour `aide/captures.py` |
| `i18n/en.js` | Textes anglais |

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

- **Physique uniquement** (choix de l'auteur, professeur de physique-chimie). Séries de 5 ou de 10 au choix (`serie.n`, retenu). Un thème a cinq places, de la plus simple à la plus difficile, posées dans cet ordre ; une place peut contenir plusieurs modèles. En série de 10, chaque place donne deux questions. 1 point au premier essai, 0,5 au second, 0 ensuite. « Oui ou non » n'a qu'un essai (`unEssai`).
- **Somme des forces en Seconde** : construction graphique seulement, ni axes ni coordonnées. Les coordonnées, somme comprise, sont en Première. Les constructions portent sur 3 ou 4 forces en tout (`desForces(n, somme)`), jamais 2 : choix de l'auteur. Restent à deux forces la première question, forces alignées, et le thème de Première avec coordonnées ; en série de 10, les questions à moins de forces viennent d'abord. Avec quatre forces données, la limite de 8 vecteurs passe à 9 (`planTest.nbMax`) : quatre forces, une copie de chacune, un tracé.
- `decal` décale la numérotation des points d'une figure à l'autre (M₁ à M₅, M₃ à M₇…).
- **Échelle** : si une question donne des valeurs et que ses vecteurs peuvent servir à construire, ils sont à l'échelle et elle est affichée. Dès qu'une question en a une, les axes perdent leurs nombres, qui compteraient des carreaux ; à la correction, les coordonnées s'écrivent sur le vecteur avec leur unité.
- **Unités** : l'élève les écrit avec la valeur. `litMesure()` lit « 12 N », « 3,5 m·s⁻¹ », « 1,2×10³ J » ; `ECRITURES` liste les écritures acceptées. Valeur juste sans la bonne unité : la moitié des points.
- **Définitions au choix** (`defs`, fenêtre de choix du thème, retenues dans `localStorage`) : v2 = M1M3/(2Δt) ou M2M3/Δt ; Δv2 = v3 − v1 ou v3 − v2. Par défaut, point d'avant et point d'après pour les deux (choix de l'auteur). Elles sont rappelées dans l'énoncé.
- **Mouvements** (`MOUVEMENTS`) : on tire un mouvement, pas une courbe. Cinq positions à intervalles de temps égaux ; vitesses et variations en sont déduites avec les définitions choisies, donc la direction attendue est exacte.
- **Tracé libre** (`libre`) : hors de la grille, jugé par `ecart()` : 6° et 10 %, un quart de carreau au moins, départ au bon point. Les trajectoires sont assez courbées pour que l'autre définition soit refusée.
- Glisser un vecteur donné en fait une copie transparente (`copie`), l'original reste en place ; un double-clic inverse la copie.
- **Brouillon** (`auBrouillon`) : quand la réponse est une valeur ou un choix et que plusieurs vecteurs sont donnés, l'élève peut copier et tracer avant de répondre. Ce tracé n'est pas noté et disparaît à la correction.
- `planTest` (plan.js) porte les réglages du plan pendant le test ; `null` en dehors. Le plan de l'élève est rendu à la sortie.
- **Ajouter une question** : écrire une fonction dans la liste du thème (`Q_…`), en gardant cinq places, dans l'ordre de difficulté. Le format est décrit en tête de `questions.js`.
- Mélange : au hasard, tous les thèmes avant d'en reprendre un, puis bilan par thème.

---

## Téléphone et tactile

Règles communes : `CONTEXTE_PROJET.md` §3. Propre à cette page :

- **Commandes dans la scène, panneau replié** : + Vecteur et Annuler, en bas à droite. Téléphone droit : dans la barre du bas.
- Disposition commune, sans réglage propre à la page.
- Mode test : le champ de réponse n'est activé d'office qu'à la souris (`test.js`) : au doigt, le clavier du téléphone surgirait.
- **Chargement** : `panneau-repliable.js` puis `defilement.js`, après les scripts de la page et avant `../aide/aide.js`.

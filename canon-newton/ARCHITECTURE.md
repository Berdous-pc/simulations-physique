# Canon de Newton — architecture

Auteur : Mathieu Berdous — CC BY-NC 4.0

Page de mécanique, niveau Terminale, sans onglets. Un canon placé au sommet d'une montagne tire un boulet, qui retombe ou se met en orbite. Seule force : l'attraction gravitationnelle de la Terre. Ni atmosphère, ni rotation de la Terre.

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/sim.js` | constantes, état `sim`, relief de la montagne, calcul des tirs, échelle de la vue |
| `js/scene.js` | dessin sur `#canvas-scene` : ciel, Terre, montagne, canon, trajectoires, vecteurs |
| `js/ui.js` | tirs et tirs précédents, réglages, zoom, boucle de rendu ; chargé avant l'aide |
| `js/doigt.js` | gestes au doigt pour le code qui n'écoute que la souris ou la molette |
| `js/panneau-repliable.js` | flèches du panneau, commandes dans la scène (panneau replié) |
| `js/defilement.js` | barre de défilement au bon endroit, iPhone couché |
| `js/aide-contenu.js` | mode d'emploi (pas de notion) |
| `aide-captures.js` | images fléchées de l'aide (outil local) |
| `terre.png` | carte de la Terre, copie de celle de `kepler/` |

Ordre de chargement : `i18n.js` → `sim.js` → `scene.js` → `ui.js` → `aide.js` → `aide-contenu.js`.

## Calcul d'un tir

- Repère : centre de la Terre à l'origine, montagne sur +y, tir vers +x. Unités : km, s, km/s.
- `calculeTir(H, alpha, v0)` donne toute la trajectoire dès que le canon est chargé. La solution est exacte (anomalie universelle χ, fonctions de Stumpff) et vaut pour l'ellipse, la parabole, l'hyperbole et le tir vertical. Une orbite fermée ne dérive pas.
- `type` : `sol` (retombe, point de chute par dichotomie), `orbite` (premier tour complet, `periode`), `libre` (s'éloigne, suivi jusqu'à 120 rayons terrestres).
- Le boulet peut heurter le flanc de la montagne (`relief`), jamais le canon.
- `etatA(tir, t)` rend position et vitesse à la date t.

Repères pour H = 500 km et α = 0 : orbite dès 7,48 km/s, orbite circulaire à 7,617 km/s, départ sans retour vers 10,8 km/s.

`vitessesReperes(H, alpha)` rend la vitesse minimale d'orbite (`null` si l'angle l'interdit) et la vitesse de libération, arrondies juste au-dessus du seuil. `majReperes()` les place sous le curseur de v₀ quand « Repères de vitesse » est cochée (décochée à l'ouverture, pour ne pas donner la réponse).

## Vue

- `sim.zoom` va de 0 à 1, en échelle logarithmique. `calculeVue()` en déduit l'échelle et l'ordonnée du pied de la montagne. La montagne reste au milieu de la largeur, et le canon reste toujours visible.
- `sim.centre` : `canon` (ci-dessus) ou `boulet` (boulet au centre de l'écran, vue sans rotation). Sol et ciel sont dessinés autour de la direction du centre de l'écran (`_centreVue`), et les étoiles défilent lentement en vue Boulet.
- `dessineRappels()` : flèche au bord de l'écran vers le boulet, le point de chute ou la Terre quand ils sont hors de la vue.
- `#message` : affiché quand un tir de type `libre` atteint 120 rayons terrestres.
- La montagne est à l'échelle de la Terre. Canon, boulet et vecteurs ont une taille en pixels.
- Vue large : carte `terre.png`. Vue serrée : terrain en coupe. Fondu entre les deux dans `dessineTerre()`.
- Le contour du sol est une ligne brisée et le ciel un dégradé vertical en vue serrée : un arc de rayon immense serait imprécis.

## Trajectoires

- `dessineTrajectoire()` : pointillés, tracés sur les seules portions visibles. `tir.L` (longueur parcourue) cale les tirets pour qu'ils ne glissent pas.
- `dessineTrainee()` : traînée de longueur fixe à l'écran derrière le boulet, qui s'affine et s'efface. Elle disparaît à l'impact.

## Tirs précédents

Changer un réglage ou relancer après une chute garde la trajectoire (`archiveTir`), au plus 12. Un tir identique n'est gardé qu'une fois. RAZ efface seulement le tir en cours.

## Identifiants du panneau

`btn-play`, `btn-raz`, `btn-effacer`, `sl-speed`, `lbl-speed`, `sl-H` / `num-H`, `sl-alpha` / `num-alpha`, `sl-v0` / `num-v0`, `ck-reperes`, `reperes`, `rep-orbite`, `rep-liberation`, `btn-centre-canon`, `btn-centre-boulet`, `sl-zoom`, `ck-vecV`, `ck-vecA`, `ck-vecF`.

---

## Téléphone et tactile

Règles communes : `CONTEXTE_PROJET.md` §3. Propre à cette page :

- **Commandes dans la scène, panneau replié** : Pause / Lancer et RAZ, en bas au centre de la scène. Téléphone droit : dans la barre du bas.
- Disposition commune, sans réglage propre à la page (seul le texte des boutons « segmentés » est réduit, téléphone couché).
- **Chargement** : `doigt.js`, `panneau-repliable.js` puis `defilement.js`, après les scripts de la page et avant `../aide/aide.js`.

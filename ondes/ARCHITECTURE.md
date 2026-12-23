# Architecture — Simulations de propagation d'ondes

Page à **trois onglets** partageant un même squelette : *Corde* (onde
transversale sur une corde), *Son* (onde longitudinale dans un tube) et
*Vagues* (ondes de surface circulaires).

## Arborescence

```
ondes/
├── index.html
├── i18n/en.js       ← textes anglais ; `../i18n/i18n.js` est le premier script de la page, `en/mechanical-waves/` est fabriquée par `../i18n/generer.py`
├── ARCHITECTURE.md         ← ce fichier
├── aide-captures.js       ← description des images fléchées de l'aide (non chargé par la page)
├── images/aide/           ← ces images, fabriquées par `../aide/captures.py`
├── css/
│   └── style.css
└── js/
    ├── sim.js       état + physique — Son et Corde
    ├── tube.js      rendu canvas + interactions — Son et Corde
    ├── graph.js     graphes — Son et Corde, + chrome commun aux 3 onglets
    ├── vagues.js    état + physique + rendu + graphes — Vagues (autonome)
    ├── ui.js        boucle d'animation, contrôles, onglets
    └── sections-repliables.js  copie de titrage/ : sections du panneau repliables (chargé en dernier)
```

> Tous les fichiers travaillent dans le scope global (`var`, pas de modules ES).
> **L'ordre de chargement est critique** : `sim → tube → graph → vagues → ui`.

---

## Vue d'ensemble

Les trois onglets se partagent **deux canvas uniques** (`#tube-canvas` pour
l'animation, `#graph-canvas` pour les graphes) et un panneau de contrôle dont
seule la section correspondante est affichée.

Le routage se fait par la variable globale **`activeTab`** (`'son' | 'corde' |
'vagues'`), définie dans `ui.js` et lue par `tube.js`, `graph.js` et
`vagues.js`. Chaque onglet possède son propre objet d'état — `sim`, `simCorde`,
`simVagues` — jamais mélangés ; `_activeSv()` dans `graph.js` renvoie celui de
l'onglet courant.

Changer d'onglet (`setMainTab`) bascule les sections du panneau, la box source,
les boutons au-dessus du canvas, resynchronise les boutons Balise et mode
graphe, puis provoque un resize du canvas concerné.

Le temps de simulation n'avance que pour l'onglet visible : `loop()` ne traite
que la branche correspondant à `activeTab`. Un onglet quitté se fige et reprend
là où il en était.

---

## Les trois modèles physiques

C'est le point le plus important à comprendre avant de toucher au code : les
onglets **ne suivent pas la même stratégie** de calcul du champ.

| | Vagues | Son et Corde |
|---|---|---|
| Modèle | analytique, recalculé à chaque frame | historique de la source enregistré |
| Formule | `y = f(t − r/c)` évaluée avec les paramètres **courants** | on relit ce qui a réellement été émis |
| Changer f, c en cours de route | réécrit **rétroactivement** toute l'onde présente | n'affecte que la suite de l'émission |
| Relancer la source | efface l'onde encore en vol | l'onde en vol poursuit sa route |
| Superposer deux impulsions | — (source continue) | oui |

Les trois onglets partagent la même mécanique d'historique (`_srcPush`,
`_srcDAtS`, etc., en tête de `sim.js`), au détail près de l'unité enregistrée :
centimètres pour le Son, mètres pour la Corde, pixels CSS pour les Vagues. Ce
dernier est un cas plus simple qu'il n'y paraît : sa source est **fixe** et le
milieu **isotrope**, si bien que la distance parcourue ne dépend que de `r` —
un seul historique 1D décrit tout le plan.

---

## `index.html`

Structure HTML pure, aucune logique. En CSS Grid :

- `#left-col` : `#anim-area` (box source + canvas) → `#left-splitter`
  draggable → `#graph-area` (barre de contrôle + canvas graphe)
- `#panel` : onglets Corde/Son/Vagues, sections `#section-*`, et en bas la
  barre `.panel-pied` (Accueil, ? Aide). L'aide est la fenêtre commune du
  site (`../aide/aide.js`, `../aide/aide.css`) ; son contenu, une aide par
  onglet, est dans `js/aide-contenu.js`

Les boutons au-dessus du canvas portent des classes `.son-only` / `.vagues-only`
qui pilotent leur visibilité selon l'onglet ; les boutons Balise sont communs
aux trois.

---

## `css/style.css`

Tout le CSS. Sections : reset et grille principale, `#anim-area`, `#source-box`,
`#tube-container`, `#left-splitter`, `#graph-area`, panneau droit
(`.panel-main-tabs`, `.btn`, `.param-row`, `.readout`). La barre du bas et la
fenêtre d'aide sont stylées par `../aide/aide.css`.

**Colonne source en Vagues : overlay, pas colonne.** En `.vagues-layout` la
grille de `#anim-area` se réduit à une cellule ; `#source-col` y est **empilé
avec le canvas** (`grid-column: 1; grid-row: 1; justify-self: start;
z-index: 12`) plutôt que masqué. Il garde donc la place qu'il occupe à l'écran
dans les deux autres onglets — bord gauche, centré verticalement — pendant que
le canvas reste en pleine largeur.

Ce qui disparaît ainsi, c'est la négociation de **largeur** : la colonne ne
prend plus rien au canvas. La contrainte de **hauteur** reste entière —
`.src-hidden #source-col { display: none }` s'applique toujours, et
`_applySourceScale` rapetisse puis escamote la colonne comme ailleurs. C'est
d'ailleurs le seul endroit où `.src-hidden` et `.vagues-layout` peuvent
coexister sur le même élément : `.src-hidden` est déclaré **avant**
`.vagues-layout` pour que celle-ci garde la priorité à spécificité égale sur
`grid-template-columns`.

En vue de coupe, c'est le **contenu du canvas** qui s'écarte, pas la colonne :
`_syncCoupeLeftMargin` (vagues.js) élargit `COUPE_LEFT_MARGIN` d'après la
largeur peinte de la colonne. Rien n'est donc à animer pendant la transition.

**Échelle de la colonne source** : `#source-col` porte un
`transform: scale(var(--src-s))` et une **largeur de mise en page fixe**
(`clamp(132px, 14vw, 177px) − 12px`, indépendante du facteur), avec
`transform-origin: left center` pour que la boîte réduite occupe exactement la
colonne de grille — elle-même multipliée par le facteur, d'où la largeur rendue
au canvas. La hauteur de layout, elle, ne diminue pas : le débordement qui
subsiste n'est jamais rogné, puisque ce qui est peint est plus petit et centré.

Le facteur est posé par `_applySourceScale` (`tube.js`) d'après la hauteur
**mesurée** de `#anim-area`, pas celle du viewport, puisque le splitter la
change sans que la fenêtre bouge. Comme la mise en page interne ne dépend pas
du facteur, la hauteur naturelle de la colonne est invariante : `_srcFitFor`
calcule donc, sans rien mesurer d'autre que les hauteurs relevées une fois par
`_sourceNatural` (mémoïsées par largeur, onglet et largeur de fenêtre) :

1. **l'échelle voulue** — proportionnée à la place (`SRC_MAX_FILL` borne la part
   de la row 2 que la box peut occuper, contre l'effet de disproportion), jamais
   au-dessus de 1, jamais en dessous de `SRC_S_MIN` ;
2. **tient-elle ?** Si la box dépasse la row 2, ou si le chrono n'a plus la
   place au-dessus d'elle, `gone`.

**Le point important** : `gone` n'est **pas** ce qui décide de retirer la
colonne (`.src-hidden`) — c'est un filet de sécurité. La vraie décision est
prise en amont, par `_animHideThreshold`, qui combine en **un seul seuil** le
besoin de la colonne source (`_srcMinAnimH`, résolution analytique des mêmes
contraintes à `s = SRC_S_MIN`) et celui du tube (`_minUsefulAnimHeight`). Ce
seuil unique pilote à la fois `_snapAnimHeight` (qui escamote toute la zone
d'animation d'un coup en dessous) et `_applySourceScale` (qui retire la
colonne dans le même mouvement). Avant cette unification, les deux avaient
chacun leur propre seuil, avec une bande intermédiaire où l'un avait disparu
et pas l'autre — colonne source absente mais canvas encore visible, ou
l'inverse. `_srcFitFor` n'entre plus en jeu qu'au-dessus du seuil, où elle ne
peut par construction plus renvoyer `gone` (sinon indication d'un cas où
`#anim-area` a atteint sa hauteur par un chemin qui ne passe pas par le snap
— cf. plus bas, `clearSplitSizes`).

`_sourceNatural` retire `.src-hidden` le temps de mesurer : masquée, la colonne
mesurerait 0, serait jugée « tient partout », donc réaffichée puis remasquée
indéfiniment.

Sur grand écran la box occupe environ 35 % de la row : le facteur vaut 1 et
l'aspect d'origine est conservé au pixel près. Seule exception à l'homothétie,
le titre « Source » est masqué (`.src-tiny`) sous `SRC_S_NOTITLE`, ou dès que
récupérer sa hauteur suffit à éviter le retrait complet.

> Deux approches ont été essayées avant, et écartées. Une loi fonction de la
> seule hauteur de fenêtre : elle réduisait trop peu, trop tard, et ne
> garantissait rien — la répartition par défaut (`#anim-area` `flex: 3`) peut
> donner à la zone d'animation moins que la hauteur naturelle des boîtes, et le
> plancher du splitter ne s'applique qu'au drag. Puis un facteur multipliant une
> à une les tailles de police, marges et hauteurs : la colonne rétrécissant, les
> textes finissaient par passer à la ligne et la boîte grandissait quand on
> cherchait à la réduire — il fallait une recherche par essais mesurés pour
> compenser, et le moindre `font-size` oublié ressortait comme un élément
> refusant de rapetisser. Le `scale()` supprime les deux problèmes par
> construction.

---

## `js/sim.js` — état et physique (Son + Corde)

Chargé en premier. Contient aussi deux utilitaires partagés par tous les
fichiers :

- **`fmtFR(v, decimals)`** — séparateur décimal virgule. À utiliser pour **tout**
  nombre affiché à l'élève, DOM comme canvas.
- **`fmtSciHTML(v, decimals)`** — écriture scientifique, renvoie du HTML
  (exposant en `<sup>`) : à injecter via `innerHTML`.
- **`_cbufMake / _cbufPush / _cbufClear / _cbufIdx`** — tampon circulaire sur
  `Float32Array`, utilisé par les séries temporelles des trois onglets. Il
  remplace `push()` + `shift()`, dont le décalage en O(n) à 300 échantillons/s
  pesait lourd sur la durée.
- **`_srcPush / _srcSAtTime / _srcDAtS / _srcClear / _srcIsQuiet`** — la
  mécanique d'historique de source, décrite plus bas, partagée par les trois
  onglets. Chaque fonction prend l'objet d'état en premier argument.
  `SRC_DT` = 1/600 s, `SRC_CAP` = 40 s d'historique — largement de quoi couvrir
  la traversée du canvas en Vagues, où l'onde met ~6 s à parcourir la largeur
  quels que soient les réglages (`C_BASE_VAGUES` est recalibré au resize).

### Onglet Son — objet `sim`

Modèle à historique de source (cf. Corde plus bas pour le principe) :
`u(x,t) = d_émis(S(t) − x) · memAmplitude · exp(−α·x/L)`, la surpression étant
obtenue par différence finie `ΔP = K·(u(x−h) − u(x+h))/(2h)`.

`srcD` est enregistré **normalisé** (sans dimension) et non en pixels :
`memAmplitude` est recalibrée à chaque resize, et une amplitude figée en pixels
ne suivrait pas le redimensionnement. `srcS` progresse en centimètres
(`TUBE_LENGTH_CM` = 40).

#### Le nombre d'onde figé à l'émission

Le champ seul ne suffit pas : deux normalisations dépendent de **k**, et si on
les recalcule à partir de la fréquence courante, bouger le curseur f
redimensionne d'un coup tout ce qui est affiché — y compris la partie déjà
propagée. C'est pourquoi `stepSourceSon` range le nombre d'onde de l'instant
d'émission dans le champ auxiliaire `srcA` (en rad/cm, donc insensible aux
redimensionnements), relu ensuite avec le déplacement.

Deux consommateurs :

- **`_sonDisplayGain(k, q)`** — gain de lisibilité des colonnes. La modulation de
  densité `A·k` couvre trois décades sur les plages de curseurs : en dessous de
  `AK_MIN` (0,45) la compression serait invisible, au-dessus de `AK_CAP` (0,75)
  les colonnes se chevaucheraient. Le gain est appliqué par
  `waveDisplacementDisplay()`, réservée au rendu ; `waveDisplacement()` reste la
  grandeur physique, non pondérée.

  Ces bornes restent en retrait des valeurs d'origine (0,55 / 0,90) : le cas
  qui les rendait disgracieuses — les grandes longueurs d'onde — est pris en
  charge par le plafond absolu ci-dessous, et non plus par un serrage de la
  bande.

  **Plafond absolu.** Maintenir `A·k` dans une bande impose que l'amplitude
  affichée soit *proportionnelle à λ* : à `f = 0,5 Hz` (λ = tube entier) elle
  atteignait le tiers de la hauteur du tube et la membrane pompait de façon
  disgracieuse. `_sonDisplayGain` la borne donc en dur à `sonMaxDisplayPx()`
  = `SON_A_MAX_FRAC` (0,13) × hauteur du tube. Le contraste de densité passe
  alors sous `AK_MIN` : c'est le prix à payer, mais il ne se paie qu'aux très
  basses fréquences, où la compression s'étale sur tout le tube et reste
  lisible malgré un contraste plus doux.

  **Plancher d'aspect (`SON_H_REF_FRAC`).** Adossé à la seule hauteur, ce
  plafond faisait dépendre la physique visible d'un réglage de mise en page :
  `k` ne dépend que de la LARGEUR (`λ_px ∝ tubeLength`), donc écraser le volet
  — splitter, petite fenêtre, ouverture du graphe — divisait `ak_disp` d'autant.
  Aux réglages par défaut il tombait de 0,73 à 0,20, très en dessous d'`AK_MIN`,
  et les compressions cessaient d'être lisibles. Le mouvement de la membrane
  étant *horizontal*, ce qui doit le borner est la longueur : la hauteur retenue
  est donc `max(H, SON_H_REF_FRAC × L)`, avec `SON_H_REF_FRAC = 0,35` — le
  rapport d'aspect d'un volet non écrasé. Au-dessus de ce rapport, comportement
  inchangé au pixel près ; en dessous, l'amplitude se fige à ≈ 4,5 % de `L` et
  le contraste cesse de se dégrader.

  Le plafond ne dépendant **que de la géométrie du tube**, il est aussi ce qui
  dimensionne les zones virtuelles de `initCols` : le domaine des particules
  est devenu insensible à f, K et ρ.
- **`waveDeltaP`** — la normalisation `K·aEff·kEff` et le pas `h` de la
  différence finie utilisent eux aussi le k local.

Chaque portion de l'onde conserve donc son propre gain : après un changement de
f, les deux longueurs d'onde qui cohabitent s'affichent chacune avec un contraste
lisible, au lieu que l'ensemble du tube se dilate ou se contracte.

#### Retiré : la source « Périodique » du Son

Le Son a longtemps proposé un troisième mode de source, « Périodique » — un
signal non sinusoïdal destiné à donner des zones de compression plus
marquées. Il a été **retiré** ; la Corde conserve le sien.

Le motif y était structurellement désavantagé, parce que le Son n'affiche pas
le déplacement mais sa **dérivée** (densité des particules et graphe ΔP valent
tous deux `∂u/∂x`) :

- La pente affichée est bornée par `AK_CAP` — au-delà de 1, `x₀ ↦ x₀ + u`
  cesse d'être monotone et les particules se replient. Rendre les pics plus
  fins augmentait la pente maximale du motif, que le gain divisait aussitôt
  d'autant : **le contraste au sommet des pics ne dépendait pas de la forme
  du motif**, seulement du plafond.
- Conservation de la matière : sur une période, `∫(∂u/∂x)dx = 0`. Des
  compressions étroites ne peuvent donc déplacer que peu de gaz, et la
  détente — étalée sur tout le reste — restait pâle. Compressions marquées et
  détente creusée sont **mutuellement exclusives** à pente bornée.
- Deux calibrations du rendu, toutes deux établies sur une sinusoïde, se
  retournaient contre un motif à structure fine : le budget d'errance
  thermique (alors indexé sur λ) valait ~40 % de la largeur d'un pic
  et le floutait, et le nombre de color-stops du voile de fond
  (14 par λ) n'échantillonnait qu'environ 1,7 point par pic.

Le retrait a permis de supprimer la mécanique du **facteur de forme** (`srcQ`,
`PERIODIC_DP_FACTOR`), qui n'existait que pour ce mode : `q` valait 1 partout
ailleurs. `_srcPush` ne range donc plus qu'une seule grandeur auxiliaire par
échantillon — le nombre d'onde `k`.

#### L'enveloppe de démarrage et d'arrêt

Une sinusoïde démarrée brutalement est continue en `u`, mais **pas en
`∂u/∂x`** — or c'est `∂u/∂x` que l'élève voit (densité des particules) et que
trace le graphe ΔP. Le tout premier lobe de compression arrivait donc avec un
bord franc et ne mesurait qu'un **quart** de longueur d'onde au lieu d'une
demie ; l'arrêt produisait la même coupure nette à l'arrière du train.

`stepSourceSon` module donc l'amplitude par une enveloppe demi-cosinus étalée
sur **exactement une période** : la source démarre et s'arrête comme un vrai
haut-parleur, dont la membrane ne peut pas accélérer instantanément. Passé
cette période, le signal est une sinusoïde pure — λ reste mesurable partout
ailleurs.

L'arrêt étant progressif, l'émission survit à `sinusoidalActive` /
`periodicActive` : c'est **`sonEmitMode`** (avec `sonEnv`, la progression de
l'enveloppe) qui dit ce qui sort réellement de la membrane, et c'est lui que
consultent la génération du signal et le facteur `dpFactor`. Rallumer pendant
l'extinction ne remet pas la phase à zéro (cf. `toggleSinusoidalSon`), sans
quoi on recréerait le saut que l'enveloppe est censée supprimer.

> Le défaut n'existait pas sur Corde — qui affiche `y`, pas sa dérivée — ni en
> mode Impulsion, dont l'enveloppe `(1 − cos)/2` démarre déjà à dérivée nulle.

| Propriété | Rôle |
|---|---|
| `simTime`, `paused`, `speedFactor` | contrôle de l'animation |
| `sourceMode` | `null` \| `'impulse'` \| `'sinus'` |
| `sinusoidalActive`, `sinPhase` | source sinusoïdale, phase accumulée |
| `impulses[]` | impulsions actives `{startTime}`, superposables |
| `srcD/srcS/srcA/srcN/srcHead/srcTNew/srcSCur/srcSeq` | historique de la membrane |
| `srcKMin` | plus petit k émis — dimensionne les zones virtuelles |
| `freq`, `rho`, `kappa`, `K`, `attenuation` | paramètres du milieu (`K` dérivé de `kappa`) |
| `c_sim`, `c_cms` | célérité (px/s et cm/s) |
| `cols[]` | colonnes de particules `{x0, ry, offX, offY, selected, wx, wy}` |
| `selectionMode`, `selectionRadius` | sélection par proximité |
| `beacon1/2` | balises `{active, x, frac}` |
| `pressureColorMode` | coloriage des particules selon ΔP |
| `graphMode`, `dpxX/dpxY/dpxN/dpxSig`, `dptBuf1/2` | données graphes |

Fonctions : `updateCelerite`, `stepSourceSon`, `waveDisplacement`,
`waveDisplacementDisplay`, `waveDeltaP`, `sonIsQuiet`, `_sonDisplayGain`,
`sonMaxDisplayPx`, `particleCount`, `particleSpacingPx`, `particleRadius`,
`kappaToK`, `particleGrid`, `initCols`, `latDisorderFactor`, `colRestX`, `colRestRy`,
`updateDpxData`,

**ρ pilote la taille des points, pas leur nombre.** Historiquement `N ∝ ρ` et
le rayon était tenu à l'écart de ρ. Ce partage avait deux défauts :

- sur une grande fenêtre, `N` butait sur son plafond **dès ρ = 1** :
  bouger le curseur ne changeait alors plus rien à l'écran. Le curseur était
  muet là où la page est le plus souvent projetée.
- le grain du nuage suivait ρ : à ρ = 0,5 les bandes de compression étaient
  dessinées par deux fois moins de points, donc deux fois moins bien résolues.
  La faible densité était punie deux fois — moins d'encre **et** moins de
  résolution.

Désormais `N` est indépendant de ρ et c'est le **rayon** qui le porte :
`r = espacement × √(φ_ref/π) × s(ρ)`, avec `φ_ref = PARTICLE_FILL_MAX/RHO_MAX_UI
= 1/3` qui fixe l'**échelle** du rayon (le premier facteur vaut exactement le
`rSat` historique à `H_ref`) et `s(ρ)` qui porte la masse volumique. C'est un
choix de représentation assumé : `ρ = n·m`, et on fait varier
`m` à `n` fixé — des molécules plus **lourdes**, pas plus nombreuses. C'est la
lecture la plus directe du ρ de `c = √(K/ρ)` : ce qui ralentit l'onde, c'est
l'inertie. Réserve à garder en tête : la taille d'un atome vient de son cortège
électronique, pas de sa masse ; le rayon est ici un **symbole** de masse, et le
libellé du curseur le dit.

Conséquences favorables : le grain devient indépendant de ρ (bandes aussi bien
résolues à ρ = 0,5 qu'à ρ = 3) ; et comme `N` ne dépend plus de ρ, la
signature d'`initCols` non plus — bouger ρ ne reconstruit plus les particules
et **n'efface plus la sélection de l'élève**.

**`s(ρ)` est linéaire, pas une loi de puissance.** La première version suivait
`r ∝ ρ^0,35`. Une loi concave grossit vite au début de la course puis
s'aplatit : à l'usage le point devenait *trop vite trop gros* dans le premier
tiers du curseur, puis ne répondait presque plus dans le dernier.
`s` est donc interpolé **linéairement** entre les deux bornes du curseur —
variation à taux constant sur toute la course, ce qu'on attend d'un curseur
qu'on manipule devant une classe. (`RHO_MIN_UI`/`RHO_MAX_UI` sont à tenir
synchronisés avec `index.html`.)

Le premier calage était `PARTICLE_S_AT_RHO_MAX = 1,066` — à ρ = 3 le point
valait ce que l'ancienne loi donnait à ρ = 1,2 — et `PARTICLE_S_AT_RHO_MIN =
0,57`, pour conserver le rapport max/min ≈ 1,87 de la loi précédente. Les deux
bornes ont depuis été **relevées à 0,84 / 1,225**, pour la raison suivante.

**Pourquoi relever le remplissage.** Ce premier calage laissait `φ = 0,15` au
réglage par défaut. À ce taux les disques ne se touchent jamais : une zone
comprimée reste un semis un peu plus serré, jamais une bande. Ce qui fait
sauter le contraste aux yeux, c'est la **fusion** des disques, et elle s'amorce
vers `φ ≈ 0,5` — seuil à atteindre *localement*, dans la compression, pas en
moyenne. Une compression de taux `ak` porte `φ` à `φ/(1−ak)` ; à `ak = 0,45`
(le régime courant, cf. `AK_MIN`) le facteur vaut 1,8, donc viser 0,5 en
compression demande `φ ≈ 0,28` en moyenne.

| ρ | 0,5 | 1,0 | 2,0 | 3,0 |
|---|---|---|---|---|
| `φ` | 0,235 | 0,280 | 0,382 | 0,500 |
| `φ` en compression | 0,43 | 0,51 | 0,70 | 0,91 |

Le haut de plage est borné par l'autre bout de `ΔC(φ)` : à `φ = 0,5` le
diamètre vaut 0,80 espacement, les points se touchent presque au repos, et
au-delà le nuage tourne à l'aplat. Le garde-fou `r ≤ espacement/2` (soit
`φ ≤ π/4`) reste en réserve derrière, pour qu'un relèvement ultérieur ne casse
pas le rendu en silence.

**Contrepartie assumée : la course de ρ se comprime.** Le haut ne pouvant pas
suivre, le rapport de rayon max/min passe de 1,87 à 1,46. ρ se lit toujours
comme un curseur de taille, mais moins franchement. C'est **contraste des
bandes contre expressivité de ρ** : les deux tirent sur le même bouton, et on a
tranché pour le contraste, qui sert toute la classe là où ρ ne sert qu'un point
du cours. Si le haut de plage devait redevenir plus expressif sans virer à
l'aplat, le levier n'est pas cette loi-ci mais `COL_SLOT_PX2` : plus de
particules à `φ` constant, donc des points plus petits en pixels absolus, ce
qui rend de la marge pour remonter `s_max`. Sur un tube très écrasé
(H ≈ 120 px), `r` à ρ = 0,5 tombe à 1,68 px et frôle le plancher de lisibilité
de 1,6 px. C'est la limite basse de la densification : à `slot = 24` le
plancher prend la main et `φ` y dépasse la loi `s(ρ)`. On ne peut donc plus
guère descendre `COL_SLOT_PX2` sans le revoir.

**`COL_SLOT_PX2` : 113 → 32.** Le relèvement de φ a fait apparaître une limite
au coin le plus serré du domaine — κ = 0, ρ = 3, f = 5 Hz, soit λ ≈ 34 px.
Les points y atteignaient le quart de λ et, surtout, le nuage n'y comptait que
**2,84 espacements par longueur d'onde** : moins d'une colonne et demie par
demi-onde. Il n'y avait pas assez de colonnes pour *dessiner* une bande. Le
seuil déclaré par ailleurs dans le code est de 4,2 espacements
(`DENS_LAM_TIGHT_SP`) — on était dessous.

Ce coin est fautif pour une raison structurelle : ρ fait grossir les points
**et** raccourcir la longueur d'onde, puisque `c = √(K/ρ)` donne `λ ∝ 1/√ρ`.
Les deux effets conspirent, et c'est toujours en haut du curseur ρ que la
limite se voit.

Densifier les traite tous les deux d'un coup, parce que `φ = FILL_REF × s(ρ)²`
ne contient pas l'effectif : à `φ` constant, plus de particules donne des
points plus petits *et* un grain plus fin, sans rendre un gramme de l'encre
gagnée. `COL_SLOT_PX2 = 32` porte le coin serré à 3,90 espacements par λ et
ramène le diamètre à λ/5 :

| à H = 245 | espacement | `r` (ρ = 1) | `r` (ρ = 3) | esp./λ au coin serré |
|---|---|---|---|---|
| `slot = 113` | 12,0 px | 3,58 px | 4,79 px | 2,84 |
| `slot = 32` | 8,7 px | **2,61 px** | **3,49 px** | **3,90** |
| `slot = 24` | 8,1 px | 2,43 px | 3,25 px | 4,19 |

Le rayon à ρ = 1 revient ainsi exactement à sa valeur d'avant le relèvement de
φ : le nuage a doublé d'encre sans que les points aient grossi. Le coût est en
effectif — `N` croît comme `1/√COL_SLOT_PX2`, soit ×1,9 — d'où le relèvement
conjoint de `PARTICLE_N_MAX` (8000 → 12000), sans quoi la densification
n'aurait pas lieu sur les grandes fenêtres. Ce plafond reste sans danger pour
le rendu : `particleSpacingPx` lit l'effectif **après** écrêtage, donc
`φ = FILL_REF × s(ρ)²` tient même quand il joue, et seul le grain grossit. Il
joue d'ailleurs là où il coûte le moins : sur un grand écran `λ` croît comme la
longueur du tube alors que l'espacement ne croît que comme `√H`, si bien que le
nombre d'espacements par `λ` y est déjà meilleur.

**Où va le coût en effectif.** Les deux modes de rendu ne le paient pas du tout
au même prix, et il faut le savoir avant de redescendre `COL_SLOT_PX2`.

- *Mode normal* : tous les disques sont accumulés dans **un seul chemin**, et
  il n'y a que **deux `fill()` par frame**, quel que soit `N`. Par particule,
  une recherche dichotomique dans l'historique, deux `Math.random` et un
  `arc()`. Doubler `N` double un coût déjà modeste.
- *Mode pression coloré* : `_drawParticles` y faisait, **par particule et par
  frame**, une allocation de chaîne `'rgb(r,g,b)'` (`_dpToColor`), une
  affectation de `fillStyle` — que le canvas reparse — puis un `beginPath` et
  un `fill()` à lui seul ; `waveDeltaP` ajoute deux recherches dichotomiques.
  C'était `N` appels de dessin par frame au lieu de deux.

C'est donc le mode pression qui décide, et il était déjà le point faible avant
la densification.

**Le groupement par couleur (`_dpBucket`).** Le correctif envisagé ici était de
quantifier `_dpToColor` sur ~24 teintes. Il s'est avéré inutile de quantifier :
`_dpToColor` **arrondit déjà** ses trois canaux à l'entier, et ses deux rampes
sont courtes (`g` : 100 → 30 et 100 → 150), si bien que l'ensemble des couleurs
qu'il peut produire compte une **centaine de valeurs, quel que soit `N`**. On
range donc les particules par couleur *exacte* — celle qu'elles avaient déjà —
et on ne fait plus qu'un `fill()` par couleur présente. La table
couleur → seau n'est jamais purgée : elle sert de cache d'une frame à l'autre,
seules les listes de points sont vidées en gardant leur capacité.

Une seule chose change à l'image : l'**ordre de dessin**. Deux disques qui se
recouvrent sont peints dans l'ordre des couleurs et non plus de gauche à
droite. Comme des particules qui se recouvrent sont voisines en `x`, donc de
`ΔP` quasi identique, l'écart de teinte au point de recouvrement est de l'ordre
de l'unité sur 255. C'est le seul écart de rendu de toute cette passe
d'optimisation — le reste est à l'identique, au bit près.

**Trois autres allègements, strictement sans effet sur l'image.**

- *Dichotomie sans modulo.* `_srcIdx` calcule un index physique avec un `%`,
  soit une division entière à chaque tour de dichotomie — une quinzaine par
  appel, quelques dizaines de milliers par frame. `_srcBase` sort la base de la
  boucle et `_srcFindLo` ne fait plus qu'une soustraction conditionnelle : la
  somme `base + rang` déborde d'au plus un tour. Même intervalle trouvé, mêmes
  valeurs interpolées.
- *`S(t)` évalué une fois par frame.* Les quatre fonctions de champ
  (`waveDisplacement`, `waveDisplacementDisplay`, `waveDeltaP`,
  `sonDisplayAkAt`) commençaient chacune par `_srcSAtTime` — une quantité qui
  ne dépend **que du temps**. Elles acceptent désormais un paramètre `sNow`
  optionnel, que les boucles de rendu (`_drawParticles`, les deux dégradés de
  fond) calculent une seule fois via `sonSNow`. En mode pression, cela retirait
  quatre évaluations redondantes par particule. Omis, le paramètre est
  recalculé : le comportement des autres appelants est inchangé.
- *Court-circuit à `α = 0`.* L'atténuation vaut 0 par défaut, et
  `Math.exp(−0·x/L)` vaut exactement 1 : c'était une transcendante par
  particule pour un facteur neutre.

Un quatrième a été envisagé puis écarté : sauter la seconde passe du mode
normal quand rien n'est sélectionné. Détecter « rien n'est sélectionné » coûte
le même parcours de `N` que la passe évitée — le gain net est nul, et il
faudrait maintenir un compteur à travers les cinq points d'écriture de
`.selected` pour qu'il en vaille la peine.

**`particleCount` : `N` ne dépend ni de ρ ni de `H`.** La case allouée à une
particule suit `πr²`, donc `slot = COL_SLOT_PX2 × H/H_ref` ; le facteur `H` de
l'aire du domaine se simplifie et il reste
`N = domaine × H_ref / COL_SLOT_PX2`. Un tube écrasé (petite fenêtre, ou graphe
affiché) montre le **même nombre** de molécules, simplement dessinées plus
petites et plus serrées — exactement une vue dézoomée. `H_ref ≈ 102 px` (∝ `√COL_SLOT_PX2`) est la
hauteur où l'ancienne loi `H × 0,018` atteignait
`rSat = √(FILL_MAX·COL_SLOT_PX2/(π·ρ_max)) ≈ 1,84 px`.

**Pourquoi le `min(1, H/H_ref)` a disparu.** L'ancien rayon *saturait* au-delà
de `H_ref`. La case cessait alors de suivre `H`, le facteur `H` ne se
simplifiait plus et `N ∝ domaine × H` repartait à la hausse — d'où le plafond
atteint sur les grandes fenêtres. En laissant `r` croître comme `√H` au-delà
aussi, `N` redevient `∝ domaine` seul : il faudrait un tube de plus de 4 500 px
de large pour toucher le plafond (à 3 400 px, `N ≈ 6 600`). Contrepartie
assumée : sur un grand écran les points sont plus **gros** qu'avant — ce qui est
exactement ce qu'on veut au vidéoprojecteur. Cela corrige au passage un second
défaut : avec `N` plafonné, `φ` tombait à 0,16 sur un tube de 2 200 px, soit un
gaz deux fois trop raréfié ; il vaut maintenant 1/3 partout.

`particleSpacingPx` passe par le `N` réellement construit plutôt que par la
formule théorique, de sorte que le plafond — s'il venait à jouer — soit pris en
compte au lieu d'être ignoré. Le plancher résiduel de 1,6 px sur le rayon est
purement une garantie de lisibilité.

**Où placer `PARTICLE_FILL_MAX` ?** « Ne pas saturer » ne dit pas *où* se
placer, et la valeur d'origine (0,50) plaçait le nuage beaucoup trop bas. Dans
un semis aléatoire de taux de remplissage `φ`, la couverture perçue vaut
`C = 1 − e^(−φ)` ; une compression de taux `ak` porte localement `φ` à
`φ/(1−ak)`, une détente à `φ/(1+ak)`, et ce qui se **voit** est l'écart
`ΔC(φ) = e^(−φ/(1+ak)) − e^(−φ/(1−ak))`. Nul aux deux bouts — nuage vide,
nuage saturé — il est maximal vers `φ ≈ 0,9` à `ak = 0,45` (le régime courant,
cf. `AK_MIN`). Le réglage d'origine donnait `φ = 0,167` à ρ = 1 : on travaillait
à un cinquième de l'optimum, et le contraste perdu là ne se rattrape par aucun
fond ni aucune couleur.

`updateDptData`, `pruneImpulses`, `resetAnim`, `selectNearbyParticles`.

**`initCols` ne reconstruit qu'en cas de nécessité.** Reconstruire, c'est
retirer aux particules leur position de repos, donc effacer la sélection de
l'élève — ce qui arrivait à chaque `input` des curseurs f, ρ et K, et à chaque
resize. Une signature `L|H|N` court-circuite désormais l'appel quand rien de
géométrique n'a bougé — soit les **trois** curseurs, le domaine ne dépendant ni
de f ni de K et `N` ne dépendant plus de ρ ; et quand la reconstruction est
inévitable (resize), la sélection est relevée
sous forme d'intervalles de `x0` **en fraction de `colsL`** puis réappliquée,
si bien qu'elle se transpose à la nouvelle largeur.

> `stepParticles` et `rescaleThermalVelocities` sont des **no-op** conservés
> pour compatibilité : le modèle en colonnes n'intègre pas de vitesses.

### Onglet Corde — objet `simCorde`

**Toute la physique est en unités réelles** : mètres, m/s, centimètres. Aucune
grandeur physique n'est exprimée en pixels, si bien qu'un redimensionnement de
la fenêtre ne déforme pas l'onde en vol. `cordeDisplacement()` **retourne des
centimètres** ; la conversion à l'écran n'a lieu qu'au tracé, via
`simCorde.pxPerCmAmpl`.

Constantes : `CORDE_LENGTH_M` (5 m), `CORDE_AMPL_CM_MAX` (5 cm) et
`CORDE_Y_AXIS_CM` (demi-étendue **fixe** de l'axe y des graphes). `SRC_DT` et
`SRC_CAP` sont partagés avec l'onglet Son.

#### Le modèle à historique de source

Deux tampons circulaires parallèles, remplis à pas fixe par `stepSourceCorde()` :

- **`srcD`** — déplacement émis par le pot vibrant (cm)
- **`srcS`** — abscisse curviligne cumulée `S(t) = ∫ c dt` (m), soit la distance
  totale parcourue depuis `t = 0` par un front parti à `t = 0`

La lecture inverse cette relation : un point situé à la distance `x` lit
l'échantillon dont le `S` vaut `S(t) − x`.

```
y(x, t) = d_émis( S(t) − x ) × exp(−α·x/L)
```

`_srcSAtTime(s, t, c)` interpole `S` (et l'extrapole au-delà du dernier échantillon,
pour le point « vivant » des graphes) ; `_srcDAtS(s, sT)` inverse `S` par
dichotomie, puisqu'elle est croissante. Un `sT` antérieur au plus ancien
échantillon renvoie 0 : c'est ce qui produit naturellement le front d'onde et
le comportement « corde semi-infinie, aucune réflexion ».

**Ce que ce modèle garantit** — et que l'ancien `d(t − x/c)` ne garantissait pas :

- une onde déjà émise ne peut plus être ni modifiée ni effacée ;
- changer T ou μ accélère l'onde présente **sans déformer sa longueur d'onde**,
  et le vibreur émet ensuite `λ′ = c′/f` : deux longueurs d'onde cohabitent
  alors sur la corde, ce qui est la physique correcte d'un changement de milieu
  *temporel* (à l'inverse d'un changement *spatial*, où c'est f qui se conserve) ;
- la phase du sinus est **accumulée** (`sinPhase += 2π·f·dt`), donc changer f ne
  crée aucun saut de phase ;
- les impulsions se **superposent**.

`cordeIsQuiet()` indique que plus rien n'est émis et que la dernière
perturbation a eu le temps de traverser la corde — sert à décider si la fenêtre
du graphe y(t) peut être réinitialisée sans tronquer une courbe en cours.

Autres fonctions : `updateCeleriteCorde` (`c = √(T/μ)`), `updateYxData`
(snapshot y(x), en cm, avec signature anti-recalcul), `updateYtData`
(enregistrement aux balises), `pruneImpulsesCorde`, `resetAnimCorde`.

---

## `js/tube.js` — rendu canvas et interactions (Son + Corde)

### Son

`resizeTube()` recalibre `C_BASE` puis réinitialise les colonnes. `drawTube()`
dessine fond, membrane, colonnes, balises, règle graduée.

**La bande basse se réserve la place de ses textes.** Elle valait `h × 0,12`,
alors que la police de la règle et des positions de balises a un plancher de
lisibilité (13 px) qui, lui, ne rapetisse pas : en dessous de `h ≈ 145 px` —
splitter tiré vers le haut pour agrandir le graphe — les étiquettes
réclamaient plus que la bande et le bord du canvas les coupait net. La bande
vaut donc `clamp(h × 0,12, RULER_BAND_MIN_PX, h × 0,34)` : identique au pixel
près sur grand écran, plancher égal au besoin réel (`tick + 1 + police`),
plafond au tiers de la hauteur pour que le tube reste le sujet. Symétriquement,
`_drawTubeRuler` et `_drawOneBeacon` calent leur police sur la place
*restante* sous les ticks et **taisent** les étiquettes en dessous de
`RULER_FONT_MIN` — une règle réduite à ses ticks vaut mieux qu'une rangée de
chiffres tronqués. Le seuil de dessinabilité du tube passe de 28 à
`MIN_TUBE_CANVAS_H` = 37 px (`0,66 h − 4 ≥ 20`), et remonte jusqu'au splitter
via `_minUsefulAnimHeight`. Le tab **Corde** partageant le canvas, la bande et
les plancher de police, il avait le défaut à l'identique : `resizeCorde`,
`_drawCordeRuler` et les positions de balises corde appliquent exactement les
mêmes constantes.

**`C_BASE` ne doit dépendre d'aucune valeur par défaut.** `c_sim` (px/s) est
tenu d'être *exactement* la conversion en pixels de `c_cms`, sans quoi tout ce
qui exprime une longueur d'onde en pixels — au premier rang la flèche λ — est
faux d'un facteur constant :

```
c_sim = c_cms × (L_px / L_cm) = c_norm × C_DISPLAY_FACTOR × L_px / TUBE_LENGTH_CM
⟹ C_BASE = C_DISPLAY_FACTOR × L_px / TUBE_LENGTH_CM = L_px / 4
```

La formule employée auparavant, `L_px / (2 × √(K_DEFAULT/RHO_DEFAULT))`, ne
donnait cette valeur **que par coïncidence** : elle suppose
`√(K_DEFAULT/RHO_DEFAULT) = 2`, vrai avec `K_DEFAULT = 4` seulement. Relever
`K_DEFAULT` à 6 a donc raccourci la flèche λ d'un facteur `√6/2 ≈ 1,22`, dans
tous les modes de source. La propagation, elle, n'était pas touchée : elle se
calcule en centimètres, via `c_cms` — d'où un défaut purement d'affichage, et
d'autant plus déroutant.

> Piège à retenir : une constante calibrée sur une valeur par défaut est une
> bombe à retardement dès que cette valeur bouge. Le temps de traversée du
> tube est maintenant une *conséquence* (4/c_norm, ~1,6 s par défaut) et non
> une contrainte imposée.

**Deux fonds intérieurs, jamais superposés.** Le bouton « Colorier selon la
pression » donne la palette pastel signée de `_drawTubePressureBg`, qui code
ΔP dans les deux sens. Sinon, `_drawTubeDensityBg` pose un **voile bleu de
densité**, dans la couleur même des particules (`#2a6aaa`), sous les seules
zones de forte compression.

Ce voile ne code pas une grandeur de plus : il redit ce que les particules
disent déjà — « il y a du monde ici » — mais en aplat, donc lisible d'un coup
d'œil et sans légende. D'où son caractère **unilatéral** : ne teinter que les
compressions laisse les détentes se lire d'elles-mêmes comme les zones restées
claires, au lieu d'introduire un second code couleur concurrent.

**Le dosage suit le pire de DEUX manques.** « Discret » ne vaut que tant que
les particules font le travail, et elles échouent pour deux raisons
indépendantes, aux deux **bouts** de la plage de réglages.

*Manque de résolution*, aux petites λ (`_densTightLam`) : à λ = 45 px une
bande de compression fait 22 px, soit deux espacements à peine — aucun réglage
d'amplitude n'y changera rien. Le voile, lui, est un champ **continu** : il
résout parfaitement ces échelles. Il s'appuie donc à mesure que λ rétrécit
(teinte 0,14 → 0,22).

Ses bornes sont exprimées **en espacements et non en pixels**
(`DENS_LAM_*_SP`, converties par `_densGrainPx`). Elles ont d'abord été des
pixels absolus — 140 px et 45 px — calés sur ce que le nuage savait montrer à
ρ = 1 : sans le dire, c'était déjà une mesure du grain, mais figée à une seule
valeur de ρ. À l'époque le grain suivait ρ, l'aire par particule valant
`COL_SLOT_PX2/ρ` : l'espacement moyen valait 10,6 px à ρ = 1, mais **15,0 px à
ρ = 0,5 et 6,1 px à ρ = 3**. Un nuage dense résout des bandes deux fois plus
fines qu'un nuage clairsemé, et des bornes en pixels absolus l'ignoraient — le
voile s'appuyait autant sur un nuage qui n'en avait pas besoin qu'il
s'abstenait sur un nuage incapable de suivre.

Depuis, ρ pilote le rayon et non l'effectif : le grain ne dépend plus de ρ du
tout. L'expression en espacements n'en est pas devenue inutile, elle a changé
d'objet — elle suit maintenant `COL_SLOT_PX2` et la hauteur du tube. C'est ce
qui a rendu la densification de `COL_SLOT_PX2` (113 → 32) indolore pour le
voile : l'espacement tombant de 12,0 à 8,7 px, le seuil de 4,2 espacements
passe tout seul de λ ≈ 50 px à λ ≈ 37 px. Le voile se retire exactement dans
la mesure où le nuage s'est mis à résoudre mieux, sans qu'on ait à le
retoucher.

*Manque de contraste*, aux grandes λ (`_densTightAk`) : le déplacement affiché
est plafonné par `sonMaxDisplayPx()`, donc `ak_disp = min(clamp(A·k, AK_MIN,
AK_CAP), sonMaxDisplayPx()·k)` s'écrase quand λ grandit. À f = 0,5 Hz le
rapport de densité tombe à 1,17 — les particules sont parfaitement résolues et
ne montrent rien. Ce cas n'était **pas traité** : le voile s'y allumait (ΔP
atteint bien ±1, cf. plus bas) mais à sa teinte *minimale*, précisément là où
il aurait dû porter le plus. Se déclencher n'est pas se doser, et la nuance a
longtemps masqué le défaut.

**Chaque arm sa variable : le contraste porte `H`, la résolution porte `ρ`.**
Le critère de résolution complet serait le comptage — une bande `λ/2 × H`
contient `n = (λ/2)·H·ρ/COL_SLOT_PX2` particules, de bruit relatif `1/√n` —
ce qui ferait aussi dépendre l'arm de la hauteur du tube. On s'en garde
délibérément : la hauteur est déjà l'affaire de l'autre arm, puisque
`ak_disp ≤ 0,817·H/λ`. Écraser le volet d'animation avec le splitter fait donc
déjà monter le renfort par la voie du contraste ; le faire monter une seconde
fois par la voie de la résolution le compterait deux fois — même écueil que
l'atténuation, écartée de `sonDisplayAkAt` pour la même raison.

Le dosage retenu est le **maximum** des deux manques. L'arm de contraste est
ancrée sur `AK_MIN` — la valeur en dessous de laquelle le code considère déjà
le contraste comme insuffisant — donc elle ne contribue rien aux réglages par
défaut et au-dessus (`ak_disp` ≈ 0,445 ≈ `AK_MIN`), et plafonne au même
`DENS_TINT_HI`. **L'intensité maximale du voile est inchangée** : il devient
seulement atteignable dans un cas où il ne l'était pas.

Les deux transitions sont lissées (smoothstep), sans quoi le fond changerait
visiblement d'aspect au franchissement d'un seuil du curseur f.

**La mesure de contraste est locale.** `sonDisplayAkAt` lit `ak_disp` dans
l'**historique**, à l'abscisse du color-stop — comme le gain d'affichage
lui-même. Si f a bougé en cours de route, le tube contient des portions d'onde
de nombres d'onde différents : chacune reçoit alors le renfort qui lui manque,
au lieu d'un dosage global calé sur ce que la source émet en ce moment.
L'atténuation n'entre volontairement pas dans `sonDisplayAkAt` : elle réduit
déjà ΔP dans les mêmes proportions, et la compter deux fois surdoserait.

**Le renfort reste volontairement modeste.** Un réglage plus appuyé a été
essayé (teinte 0,42, genou abaissé à 0,22 pour élargir les bandes) : il se
dénonçait immédiatement comme un **artefact**. Un aplat de couleur uniforme ne
ressemble pas à « beaucoup de particules au même endroit », il ressemble à un
rectangle peint — d'autant plus qu'on l'appuie. La limite est structurelle et
non affaire de dosage : c'est pourquoi le genou reste **haut** même en régime
serré (0,55 → 0,45 seulement). Ne marquer que les cœurs de compression donne
des taches douces et isolées, un halo qui se lit comme un effet du milieu ;
un genou bas donnait des bandes régulières, qui se lisent comme un décor.

> Aller plus loin sur les très petites λ demanderait de faire porter
> l'information par **les particules elles-mêmes** plutôt que par le fond —
> par exemple en les dessinant semi-transparentes, l'accumulation dans les
> zones comprimées devenant alors émergente au lieu d'être codée. Cela
> impose un `fill()` par particule au lieu des deux passes groupées
> actuelles, d'où un coût sensiblement plus élevé aux fortes densités.

Le **nombre de color-stops suit λ** lui aussi (~14 par λ, borné à
[`N_PRESSURE_BANDS`, 1400]) : à 300 stops sur 900 px, une λ de 55 px n'en
recevrait que 3 par alternance et le dégradé rendrait un moiré au lieu des
bandes.

> C'est aussi pourquoi le curseur **K démarre à 2,0 et non 0,5** : en dessous,
> combiné à ρ maximal et f maximale, λ tombait sous le centimètre sur un tube
> de 40 cm — 56 longueurs d'onde à l'écran, sous la résolution du nuage comme
> du voile.

Deux détails qui comptent :

- le genou est **adouci par un smoothstep** et non appliqué
  comme un seuil franc — un seuil net sur un champ continu crée des bords qui
  glissent le long du tube au passage de l'onde, et cela se voit comme un
  artefact ;
- `waveDeltaP` étant normalisée sur l'amplitude **physique** et non sur le
  gain d'affichage, le voile se déclenche à pleine force même aux basses
  fréquences — là où le plafond de `sonMaxDisplayPx()` bride le mouvement
  visible et où le regroupement des particules est le moins net. C'est le
  dosage, et non le déclenchement, qui manquait là : cf. `_densTightAk`.

**Le fond part de la face réelle de la membrane** (`_sonTubeFillLeft` =
`tubeLeft + min(0, disp)`) et non de `tubeLeft`, dans les deux fonds comme
dans le remplissage à plat. Quand la membrane recule, elle découvre entre sa face et
`tubeLeft` une bande qui appartient bel et bien à l'intérieur du tube :
peindre à partir de `tubeLeft` y laissait apparaître le fond général du canvas
— c'était la bande blanche visible en mode pression (invisible en mode normal,
les deux crèmes étant presque identiques).

Dans cette bande, `x_px` devient négatif, et **`waveDeltaP` ne peut pas y être
appelée telle quelle** : c'est une différence finie, et pour un `x` négatif ses
deux points de calcul `u(x−h)` et `u(x+h)` tombent tous deux au-delà du dernier
échantillon émis. `_srcSampleAtS` les écrête à la *même* valeur, dont la
différence vaut exactement zéro. Ce zéro produisait une bande neutre large de
`|disp| − h` (près de 20 px) plaquée contre la membrane, d'autant plus visible
que l'excursion était grande — donc précisément aux très grandes longueurs
d'onde. `_sonBgDeltaP` écrête donc `x` à 0, ce qui y met la pression de la face
de la membrane : c'est aussi la valeur juste, ce fluide étant celui que la
membrane vient d'emmener avec elle, dans son état de compression.

**La membrane suit exactement les particules** : `_sonMembraneDisp()` renvoie
`waveDisplacementDisplay(0, t)`, ni plus ni moins — c'est la particule en
`x0 = 0`. L'ancien `min(|uDisp|, |uPhys|)` la bridait pour éviter le « boost »
basse fréquence, mais les particules, elles, suivaient `uDisp` : quand le gain
amplifiait, elles partaient à droite plus loin que la membrane et ouvraient
devant sa face un vide que rien ne peignait. L'amplitude excessive qui motivait
ce bridage est traitée à sa source, par le plafond de `sonMaxDisplayPx()` —
lequel s'applique au gain d'affichage, donc au fluide **et** à la membrane
ensemble.

**Agitation thermique** : chaque particule garde SA hauteur, tirée une fois
pour toutes à la création (`ry`) ; l'agitation est une errance **2D** autour
d'elle (`wx`, `wy` — marche aléatoire bornée avec rappel, cf. `_wander`).
L'ancien code réaffectait `ry = Math.random()` à chaque frame : ce n'était pas
une agitation thermique mais un ré-échantillonnage complet du nuage, un
scintillement à 60 Hz qui brouillait la lecture des compressions et rendait
impossible le suivi d'une particule — donc l'essentiel de l'intérêt de la
sélection.

La calibration est le point délicat : une marche de pas σ parcourt σ√n en n
frames, on déduit donc le pas de l'excursion voulue (`_wanderAmp`, ~4,5 % de
la hauteur du tube) et du temps qu'on veut y mettre (~25 frames). Le premier
réglage essayé, dix fois plus discret, donnait un gaz visuellement figé. À
l'inverse, le pas doit rester inférieur au rayon d'une particule, faute de
quoi on retombe sur du scintillement.

**L'errance est isotrope.** Elle a longtemps été franchement **anisotrope** :
amplitude pleine en vertical, bridée à une fraction de λ en horizontal, au
motif que le vertical est « gratuit » (déplacer une particule de haut en bas
ne change rien à la densité lue le long du tube) alors que l'horizontal
« floute » la structure. Le rapport atteignait **3:1** aux réglages par défaut
et 5:1 en haut de la plage de fréquence — et ça se voit : une agitation trois
fois plus ample en hauteur qu'en largeur n'est pas lue comme de l'agitation
thermique, elle est lue comme de la **pluie**. L'œil est très sensible à
l'anisotropie d'un mouvement brownien.

Le motif ne tenait pas, pour deux raisons superposées :

- *« l'errance fabrique des amas parasites »* — non : chaque particule erre
  **indépendamment** de ses voisines, une telle marche ne peut pas créer
  d'amas, elle ne fait que flouter (un déplacement indépendant laisse
  d'ailleurs un processus de Poisson inchangé) ;
- *« le flou horizontal dissout les bandes »* — beaucoup moins qu'estimé : sur
  une sinusoïde de longueur d'onde λ, une errance d'écart-type σ réduit le
  contraste d'un facteur `exp(−2π²σ²/λ²)`, soit **2 % à σ = λ/30** et 5 % à
  σ = λ/20. Le budget horizontal était bien plus large que ce qu'on lui
  accordait.

Le réglage se pose donc à l'envers de l'ancien : **une seule amplitude pour
les deux axes**. Elle a d'abord été fixée par un budget de flou en λ, depuis
supprimé (cf. plus bas) ; elle l'est aujourd'hui par l'espacement du réseau,
via la loi de Lindemann. L'écart-type stationnaire est visé directement et le
pas par frame déduit de `σ_pas = σ_stat·√(2·pull)` (`_wanderSigma`,
`_wanderStep`).
C'est **exactement le réglage du gaz de l'onglet Principe des interférences**
(`_prinGazWander`) : mêmes constantes, même calibration. Ce qui masque le
mouvement d'ensemble du gaz n'est pas l'amplitude de l'errance mais son **pas
par frame**, à comparer à la vitesse de l'onde ; on baisse donc à la fois
l'amplitude et le rappel (`WANDER_PULL = 0,014`, relaxation ≈ 71 frames), et
le gaz reste vivant sans scintiller. L'errance est exactement isotrope ; elle
ne se resserre qu'en haut de la plage de fréquence, où λ devient petite — et
le nuage s'y calme sur les **deux** axes, ce qui est cohérent à l'œil et
profite en prime à la lecture des bandes, devenues fines. `WANDER_MIN` empêche
le nuage de figer tout à fait.
L'errance n'entre pas dans la sélection, qui travaille sur `x0`.

**κ pilote l'agitation, en amplitude et en fréquence.** L'amplitude est tenue
en unités d'**espacement** et non en pixels, via le critère de Lindemann — un
solide fond quand l'excursion quadratique moyenne atteint ~0,1 fois
l'espacement du réseau :

| | `σ/a` | `σ` (px, défaut) | rappel | relaxation |
|---|---|---|---|---|
| `κ = 0` (gaz) | 0,55 | 6,6 | 0,014 | 1,19 s |
| `κ = 0,35` (défaut) | 0,37 | 4,5 | 0,021 | 0,81 s |
| `κ = 1` (solide) | 0,040 | 0,48 | 0,042 | 0,40 s |

Les deux bouts encadrent donc le seuil de fusion : très au-dessus à `κ = 0`
(désordre entretenu, les points se croisent et se touchent), très en dessous à
`κ = 1` (le réseau tient, mais frémit — il reste de l'agitation thermique, ce
qui est le point à ne pas perdre pédagogiquement). Le **rappel** suit `√K`
(cf. plus bas) : gaz lent et ample, solide rapide et minuscule. C'est la
différence entre un transport quasi balistique et un oscillateur d'Einstein, et
c'est ce qui fait lire « ça vibre encore, mais ça ne se déplace plus » plutôt
que « ça s'est arrêté ».

> **Ce que κ ne doit surtout pas réduire : le déplacement dû à l'ONDE.** Un
> milieu rigide ne fait pas moins bouger ses molécules au passage d'un son ;
> l'amplitude est fixée par la source. Ce que la rigidité change, c'est `c`,
> `λ` et `ΔP` à déplacement égal. Croire l'inverse est une fausse idée coriace
> — d'où le fait que κ n'agisse que sur l'errance désordonnée, jamais sur
> `waveDisplacementDisplay`.

**Le désordre est une amplitude, pas un morph** (`particleGrid`, `initCols`,
`latDisorderFactor`, `_latDisorderPx`, `colRestX`, `colRestRy`). Les particules
sont construites **sur** un réseau : chacune porte un site (`x0` = abscisse de
colonne, `ry` = rangée) et un décalage aléatoire figé, normalisé (`offX`,
`offY`, écart-type 1, borné à ±3). La position de repos affichée vaut

```
repos = site + d(κ) × décalage        d : 0,70 a (gaz) → 0 (solide)
```

Deux versions ont échoué avant celle-ci, et pour la même raison de fond :
elles interpolaient les positions entre deux **configurations** — un nuage
aléatoire d'un côté, un réseau de l'autre. Tout intermédiaire était alors une
chimère, un réseau à moitié effondré qui ne correspond à aucun matériau. La
seconde tentative échelonnait les particules par des seuils individuels
(nucléation puis croissance) : ça remplaçait « tout le monde à mi-chemin » par
« certains arrivés, d'autres pas », soit un réseau à défauts et à traînards —
toujours pas un matériau — et, quand les seuils étaient spatialement corrélés,
ça cassait en prime l'homogénéité du milieu, alors que la page affiche **une**
célérité pour tout le tube.

Avec une amplitude, il n'y a plus deux configurations à relier mais une seule
famille continue. Chaque κ est une structure légitime — « réseau + désordre
d'amplitude `d` » — jamais un réseau à moitié formé : à `d` grand c'est
statistiquement un nuage aléatoire, à `d = 0` le réseau parfait, et entre les
deux la description standard d'un liquide dense (ordre à courte distance, pas
d'ordre à grande distance). Bénéfice gratuit : plus aucun mouvement d'ensemble
en manipulant le curseur, puisque les décalages pointent dans toutes les
directions et se contractent chacun vers **son** site, isotropiquement.

**Où placer l'apparition du réseau.** La visibilité d'un ordre périodique
brouillé par un désordre d'amplitude `d` suit le facteur de Debye-Waller,
`exp(−2π²(d/a)²)`. L'ordre devient perceptible vers `d/a ≈ 0,3` et domine sous
0,2 ; pour que le milieu de course ne montre pas de pseudo-ordre, il **faut**
donc que `d` y reste au-dessus de ~0,35 a. D'où `d(κ) = LAT_D0·a·(1 − κ)^LAT_Q`
avec `LAT_Q = 0,40` :

| κ | 0 | 0,5 | 0,8 | 0,85 | 0,9 | 0,95 | 1 |
|---|---|---|---|---|---|---|---|
| `d/a` | 0,70 | 0,53 | 0,37 | 0,33 | 0,28 | 0,21 | 0 |
| ordre perçu | 0 % | 0,4 % | 7 % | 12 % | 22 % | 42 % | 100 % |

Le réseau n'apparaît donc que dans le dernier dixième de la course. Le curseur
n'y est pas muet pour autant sur le reste : il agit visiblement sur `c`, sur λ
et sur l'agitation. C'est aussi pourquoi son pas est à **0,01** et non 0,05 —
sans quoi la cristallisation n'aurait que deux crans.

**Deux courbes, et pas une seule.** Une première version faisait suivre à
l'agitation la même courbe tardive que le désordre statique. Résultat : **rien
ne bougeait à l'œil sur les trois premiers quarts du curseur**, qui paraissait
mort. Or le désordre statique ne *peut pas* porter ce signal — au-dessus de
`d/a ≈ 0,4` l'ordre perçu est nul quelle que soit la valeur exacte, donc y
faire varier `d` ne se voit pas, par construction.

C'est donc **l'agitation** qui porte le continu, en interpolant `σ`
**linéairement** en κ (`latDisorderFactor` pour l'ordre, κ nu pour l'errance) :

| κ | 0 | 0,2 | 0,35 | 0,5 | 0,7 | 0,8 | 0,9 | 1 |
|---|---|---|---|---|---|---|---|---|
| `σ` (px) | 6,6 | 5,4 | 4,5 | 3,5 | 2,3 | 1,7 | 1,1 | 0,5 |
| relaxation (s) | 1,19 | 0,46 | 0,31 | 0,24 | 0,18 | 0,16 | 0,15 | 0,13 |
| ordre perçu | 0 % | 0 % | 0 % | 0,1 % | 1,2 % | 5 % | 18 % | 97 % |

`σ` est divisé par 14 sur la course, avec un pas visible partout, et le
*caractère* du mouvement change surtout dans la première moitié — d'une
ébullition lente et ample à un frémissement rapide. C'est la bonne lecture
physique de la suite gaz → liquide → solide à densité constante : ce qui
distingue ces états, c'est l'excursion des atomes rapportée à leur espacement.

Baisser `σ` ne révèle pas le réseau pour autant : ce qui le brouille est le
déplacement quadratique **total** `√(d² + σ²)`, où `d` domine tant qu'il vaut
plusieurs dixièmes d'espacement — d'où la dernière ligne du tableau. Et ce
n'est pas un verre : à κ = 0,5, `σ` vaut encore 56 % de `d`, les atomes
continuent de visiter le voisinage de leur site, ce qui est bien le régime
liquide.

**L'agitation ne dépend NI de `f` NI de `ρ`.** C'est une propriété du milieu :
bouger le pot vibrant ne doit rien changer à l'agitation thermique. Deux
plafonds l'en empêchaient.

Le **budget de flou en λ est supprimé**. Il valait `λ/52`, puis `λ/30`, et
servait à ne pas brouiller la structure de l'onde aux petites longueurs
d'onde — mais il faisait entrer la fréquence de la source dans l'aspect du
milieu : à f = 5 Hz le gaz plafonnait à 1,97 px contre 6,6 px à f = 1,5 Hz. Le
supprimer coûte peu, parce qu'il protégeait un régime où les particules ne
portent déjà plus rien :

| f (Hz) | 1,5 | 3 | 5 | 5 (ρ = 3) |
|---|---|---|---|---|
| λ (px) | 197 | 98 | 59 | 34 |
| perte de contraste | 2,2 % | 8,6 % | 22 % | 53 % |

À f = 5 Hz la bande ne fait plus que 4,9 espacements de large, et 2,8 à ρ = 3 —
bien en deçà de `DENS_LAM_TIGHT_SP`, donc le voile de densité y est déjà à
pleine intensité et c'est **lui** qui porte le signal ; ce qu'on dégrade là est
une contribution résiduelle. Aux réglages où le nuage travaille vraiment, la
perte est de quelques pour cent.

Le plafond par la hauteur de bande passe de 4,5 px à **9 px**
(`WANDER_BAND_MAX`) : à 4,5 il mordait avant même la loi de Lindemann sur un
tube de hauteur courante, alors que 3σ = 13 px d'excursion dans une bande de
245 px est très loin des parois. Le terme `H × 0,028` reste et continue de
protéger les tubes réellement écrasés — c'est désormais la **seule** borne, et
elle est purement géométrique.

**L'agitation doit être maximale à κ = 0** — elle passait par un maximum au
milieu de la course, ce qui se voit immédiatement et n'a aucun sens. Trois
causes, toutes venant de ce que `c`, donc `λ`, **croît** avec κ :

1. *Le budget de flou remontait avec κ*, puisqu'il se calculait sur la λ
   courante, trois fois plus grande à κ = 1. Il montait plus vite que la loi de
   Lindemann ne descendait, et σ **suivait le plafond** au lieu de suivre la
   loi. Ce plafond a depuis été supprimé tout court (cf. ci-dessus) : il
   faisait de surcroît dépendre l'agitation de `f`.
2. *Le rappel montait trop vite.* Ce que l'œil lit comme « ça s'agite » est le
   **pas par frame**, `σ·√(24·pull)` ; un rappel ×9 faisait croître `√pull`
   trois fois plus vite que σ ne décroissait au départ. Le rappel suit
   maintenant la physique : `ω = √(k/m)`, donc `ω ∝ √K` à masse fixée, d'où
   `pull ∝ √(K/K_GAZ)` — soit ×3 sur la course, le même facteur que `c`, ce qui
   est cohérent puisque `c ∝ √K` lui aussi.
3. *Le plafond écrêtait au lieu d'échelonner.* Écrire `σ = min(loi(κ),
   plafond)` paraît naturel et ne l'est pas : dès qu'un plafond mord, σ s'y
   colle et cesse de suivre κ, pendant que le rappel continue de monter — à
   f = 5 Hz, où le budget de flou mordait jusqu'à κ ≈ 0,7, le pas remontait de
   1,14 à 1,68 px. Le plafond fixe donc l'agitation de **l'état gaz**
   (`_wanderSigmaGaz`), une bonne fois, et κ ne fait plus que l'atténuer par un
   facteur ≤ 1. σ et le pas sont alors décroissants **par construction**, à
   toute géométrie, et le garde-fou garde le même pouvoir puisqu'il s'applique
   à la plus grande valeur de la plage. Depuis la suppression du budget de
   flou, la seule borne restante est géométrique et ne peut plus mordre qu'en
   tube écrasé, mais l'échelonnement reste la bonne écriture : il rend la
   propriété vraie par construction plutôt que par coïncidence de calibrage.

Seul défaut de monotonie résiduel : `WANDER_MIN` reste un plancher **absolu**,
de sorte que le solide frémisse encore. Il ne mord plus que sur un tube très
écrasé (`H ≈ 120 px`, où `σ` à `κ = 1` vaut 0,24 px) ; le pas y remonte alors de
quelques pour cent sur les derniers centièmes du curseur, soit un centième de
pixel. L'atténuer aussi supprimerait le défaut mais rendrait le frémissement du
solide invisible : arbitrage fait en faveur du frémissement.

Le réseau est **carré, colonnes alignées** : une quinconce ressemblerait
davantage à un empilement compact mais brouillerait les colonnes, or c'est le
rapprochement et l'écartement des colonnes qui donne à lire une onde
longitudinale. À `κ = 1` toutes les particules d'une colonne partagent la même
abscisse, donc le même `u` : la colonne reste une droite franche. C'est aussi
un **amplificateur de contraste** — l'œil lit un écart à une trame régulière
bien mieux qu'un écart à un désordre — et il le devient là où l'autre voie
faiblit, aux grandes λ (cf. `sonDisplayAkAt`). Les deux effets sont
anti-corrélés dans le bon sens. Maille au réglage par défaut : 20 rangées ×
69 colonnes, soit 11,7 × 12,3 px. `particleGrid` arrondit l'effectif à
`nX × nY` pour qu'aucune colonne ne soit incomplète, et les colonnes sont
poussées de gauche à droite — `cols` reste donc rempli par `x0` croissant, ce
dont dépend `_colsSelectionSnapshot`.

Le tirage des décalages est **borné à ±3σ** (somme de trois uniformes) et non
gaussien : une gaussienne vraie produirait quelques particules très loin de
leur site, lues comme des intrus. `colRestRy` ramène en outre la hauteur dans
`[0,1]`, un décalage de 3σ sortant de la bande à fort désordre.

La sélection compare le clic à la position de repos **effective** (`colRestX`)
— à faible κ la particule n'est plus sur sa colonne — mais définit le paquet
sur le site canonique. La sélection porte donc sur des **colonnes entières**,
et sa composition ne change pas quand on bouge le curseur Rigidité.

L'errance est ramenée dans la bande **à l'affichage** et non en lui réservant
sa place dans la bande utile : lui réserver l'excursion maximale laissait le
gaz flotter entre deux marges vides, alors qu'une particule a le droit d'aller
toucher la paroi.

**Rebond, pas écrasement** (`_foldY`). L'errance a un écart-type stationnaire
σ de quelques px, avec des excursions bornées à 3σ : une particule proche
d'une paroi en sort régulièrement. Un simple *clamp*
sur `yMin`/`yMax` ne les faisait pas disparaître, il les **empilait** sur deux
droites — le tube se bordait de deux liserés sombres, permanents et
insensibles à ΔP, qui consommaient une part appréciable de l'encre disponible
sans rien dire de l'onde. Le repliement (triangle itéré, pour tenir même quand
la bande est plus courte que l'excursion) rend la position à l'intérieur de la
bande, ce qui est aussi la bonne image physique : une molécule qui atteint la
paroi rebondit, elle ne s'y colle pas.

**Sélection de particules par proximité** : clic simple = remplace la sélection,
Ctrl+clic = ajoute, Maj+clic = retire, dans un rayon `selectionRadius`
proportionnel à la densité des colonnes (recalculé dans `initCols`). Le mode est
exclusif du coloriage par pression : activer l'un désactive et grise l'autre.

Le clic désigne une particule **telle qu'elle est affichée** :
`selectNearbyParticles` reçoit l'abscisse écran, balaie les colonnes pour
trouver l'affichée la plus proche (O(N), une fois par clic), et sélectionne
ensuite le paquet autour de **son `x0`**. Comparer directement le clic à `x0`,
comme on le faisait, revenait à ignorer le déplacement de l'onde : on cliquait
sur un paquet et on en sélectionnait un autre, décalé de `u(x0)` — précisément
quand l'onde est la plus ample. Le paquet reste défini sur `x0` et non sur la
position affichée, pour que ses membres restent solidaires quand l'onde les
déplace.

### Corde

- `resizeCorde()` — géométrie de la zone, échelle verticale, positions des
  balises depuis leur `frac`, `C_BASE_CORDE = cordeLength / CORDE_LENGTH_M`
  (ce facteur ne sert plus qu'à exprimer λ en pixels pour calibrer la finesse
  du tracé — la propagation, elle, se calcule en mètres).
- `_recalcCordeScale()` — échelle cm → px. L'amplitude maximale du curseur
  occupe `CORDE_AMPL_FRAC` (45 %) de la demi-hauteur. Ce plafond laisse de la
  marge : deux impulsions émises à moins de `T_IMPULSE` d'intervalle se
  superposent et atteignent le double, soit 90 %. Le facteur **ne dépend pas**
  de l'amplitude courante, sans quoi toutes les amplitudes s'afficheraient à
  la même taille.
- `_cordeAttachY()` — **source de vérité unique** du point d'accroche de la
  corde sur le pot vibrant, partagée par `_drawCordeWire` et `_drawShaker`.
  Tant que chacun calculait son y avec ses propres bornes, une excursion ample
  pouvait les désolidariser visuellement.
- `_drawCordeWire()` — le chemin est construit dans un **`Path2D`** (avec repli
  si indisponible) : contrairement au chemin courant du contexte, figé dès sa
  construction, un `Path2D` est transformé au moment du tracé, ce qui permet de
  le réutiliser tel quel pour le passage d'ombre décalé, sans recalculer un
  seul point. Pas de `shadowBlur` : sur un chemin de plusieurs milliers de
  points, le flou coûte bien plus cher que le tracé lui-même.
- `_drawCordeBeads()` — aspect **Discret** (`simCorde.aspect`, réglé par
  `setCordeAspect` dans `ui.js`) : la corde devient un chapelet de points
  matériels espacés de `CORDE_BEAD_STEP_M` (10 cm, soit 51 points sur 5 m),
  reliés par de petits liens. Rien ne change côté physique ni côté graphes —
  c'est un pur choix de rendu, destiné à faire voir que chaque point ne fait
  qu'osciller verticalement en reproduisant, avec retard, le mouvement de son
  voisin de gauche. Le rayon des sphères vient de `cordeBeadR()`,
  indexé sur μ et sur l'espacement entre points.
  Le point d'indice 0 n'est jamais dessiné dans cette fonction (le clip de
  zone le couperait en deux) : il est tracé en fin de scène, hors clip, par
  `_drawCordeFreeHandle()` en mode Libre (la poignée attrapable le remplace)
  et par `_drawCordeFirstBead()` sinon.
- `snapCordeBeaconX()` / `snapCordeBeacon()` — en aspect Discret, une balise
  se cale sur le point matériel le plus proche (elle ne peut pas se poser sur
  un lien). Appelés au drag, au resize, à l'activation d'une balise et au
  passage Continu → Discret. En aspect Continu, sans effet.

### Interactions communes

`initTubeInteractions` gère le drag des balises (Son et Corde, hit-test sur x à
±10 px) et la sélection de particules (Son). Sur Corde, prendre ou lâcher une
balise vide son tampon y(t) : les points antérieurs ne décrivent plus le même
point de la corde.

`initSplitter` gère le drag ; les bornes viennent de `_splitBounds`. Il n'y a
**pas de plancher** : la zone d'animation peut être réduite à zéro et le graphe
occuper toute la colonne. `hideBelow` (`_animHideThreshold`, cf. plus haut)
n'est pas une borne mais un seuil de bascule, en dessous duquel
`_snapAnimHeight` escamote toute la zone d'un coup — boîte source et canvas
ensemble, jamais l'un avant l'autre, puisque c'est le même seuil qui pilote
les deux. Le drag et `applySplitFrac` passent tous deux par ce même
escamotage, et une fraction de 0 est une valeur mémorisable comme une autre.

**Réapparition depuis l'état escamoté** : suivre le pointeur au pixel près
depuis une hauteur de 0 obligerait à glisser sur toute la valeur de
`hideBelow` (potentiellement 100-200 px) avant que quoi que ce soit ne bouge à
l'écran — le splitter paraît alors ne pas répondre. `REVEAL_GRAB_PX` (24 px)
introduit une exception dans le `pointermove` : depuis 0, un petit geste suffit
à faire réapparaître la zone d'un coup à `hideBelow`, après quoi le pointeur
reprend le contrôle au pixel près, sans discontinuité (c'est exactement ce que
`_snapAnimHeight` aurait donné à cette position). `_setAnimCollapsed` pose en
parallèle `.anim-collapsed` sur `#left-col`, qui élargit vers le bas la zone
cliquable du splitter (`::after` en position absolue, sans repousser
`#graph-area`) — collé au bord supérieur sans rien pour le distinguer, il
serait sinon difficile à attraper précisément sur ses seuls 6 px de haut.

Le chronomètre, posé en absolu au-dessus de la box source, a le droit de
déborder dans la rangée 1, vide côté colonne 1 (`#anim-source-spacer`) — sa
hauteur n'est donc réservée qu'une fois, et non des deux côtés de la box
centrée.

La position réglée est mémorisée en **fraction** de l'espace partageable
(`splitFrac`, persistée en `localStorage` sous `ondes.splitFrac`) et appliquée
par `applySplitFrac` en **flex-grow** sur les deux zones : elle survit alors au
resize de la fenêtre sans recalcul. Les hauteurs en pixels ne servent que
pendant le drag. `applySplitFrac` est rappelée au resize, au changement
d'onglet et à la bascule du graphe ; quand le graphe est masqué (`.graph-hidden`,
onglet Corde) elle efface les styles inline via `clearSplitSizes` — sans quoi
une hauteur héritée d'un drag figerait `#anim-area` et laisserait une bande vide
sous l'animation.

---

## `js/graph.js` — graphes

Trois modes par onglet : `'dpx'` (spatial), `'dpt'` (temporel), `'both'`
(simultané, deux demi-largeurs séparées par un filet).

`drawGraph()` aiguille vers Vagues, Corde ou Son. Le décor (fond, grilles,
axes, étiquettes) est **mis en cache dans un canvas hors écran** par
`_drawGraphChrome`, réinvalidé par une clé qui résume la géométrie ; seules les
courbes sont redessinées à chaque frame.

**`graphView` est une sortie, pas une entrée** : chaque fonction de tracé y
inscrit les bornes qu'elle vient d'appliquer, à l'usage du réticule et du
survol snappé. Les bornes elles-mêmes sont recalculées à chaque frame.

- Corde : axe y **fixe** à `±CORDE_Y_AXIS_CM`, jamais calé sur l'amplitude
  courante — sinon l'axe se redimensionnerait exactement comme la courbe et le
  curseur Amplitude semblerait sans effet. Axe x en mètres pour y(x), fenêtre
  cyclique de 5 s pour y(t).
- Son : axe y `±1,12`, axe x en cm (40 cm de tube).
- La marge gauche est alignée sur la position de la membrane / du pot, pour
  que l'origine du graphe tombe sous la source (`_syncLeftMarginWithTube`,
  `_syncLeftMarginWithCorde`). En mode simultané cet alignement n'a plus de
  sens, les deux graphes n'occupant pas la pleine largeur.

Outils : `toggleGraphCursor()` (réticule libre) et le survol snappé, qui
accroche le point de courbe le plus proche du curseur.

---

## `js/vagues.js` — onglet Vagues (autonome)

Champ scalaire 2D échantillonné sur une grille, rendu par blocs de `BLOCK_V`
pixels, avec cache reconstruit à la demande (`_rebuildVaguesFieldCache`).

```
y(r, t) = A · d_émis(S(t) − r) × enveloppe(r)
```

avec `c = √(g·h)`, `S(t)` la distance cumulée par le front et `d_émis` le
déplacement lu dans l'historique de la source (cf. `stepSourceVagues`). La
source est **fixe au centre du canvas** (`resizeVagues`) et n'est pas
déplaçable ; le champ ne dépend donc que de `r`.

L'**enveloppe causale** n'est plus une condition à part : au-delà du front,
l'historique n'a rien à donner et renvoie 0 de lui-même. `_vaguesFrontR()` en
lit le rayon (la distance couverte par l'historique) pour les rendus qui ont
besoin de savoir où s'arrête l'onde.

### Box source

Même gabarit que les deux autres onglets : bouton **Activer** et sélecteur de
mode (`#source-vagues`), avec les curseurs de fréquence et d'amplitude dans la
box — ce sont des réglages de la source, pas du milieu, et ils ont donc quitté
le panneau de droite, dont la section « Source » a disparu. Deux modes,
`Impulsion` et `Sinusoïdale`, cette dernière sélectionnée par défaut : c'est la
houle continue qui fait l'identité de l'onglet.

Comme au Son, `sourceMode` décrit l'**émission en cours** et non le mode choisi
dans le sélecteur — que lit `_vaguesSourceMode()`. Le bouton Activer reflète
l'état de la source elle-même : en impulsion il s'éteint dès qu'elle a fini son
mouvement (`sourceActiveUntil`, un `T_IMPULSE` après l'appui), bien avant que la
crête n'ait atteint le bord. Il est réévalué à chaque frame, comme côté Corde.

Chaque appui en mode Impulsion envoie une **nouvelle** crête : celles qui
parcourent déjà le bassin poursuivent leur route et se superposent dans
l'historique. `pruneImpulsesVagues` les oublie une fois qu'elles ont fini d'être
émises **et** de sortir du champ — la diagonale du canvas est la plus grande
distance qu'elles aient à parcourir.

#### Ce qui se verrouille en mode Impulsion

Une impulsion n'a **ni période ni longueur d'onde**. Tout ce qui en suppose une
se verrouille dès que le mode est choisi dans le sélecteur — donc sur
`_vaguesModeIsImpulse()` (jumeau de `_sonModeIsImpulse`), qui lit le sélecteur
et **non** `sourceMode`, lequel ne reflète que l'émission en cours :

| verrouillé | par |
|---|---|
| curseur f | `_applySourceModeVagues` |
| flèche λ (et son drag, gardé par `lambdaVisible`) | `_syncLambdaBtnStateVagues` |
| readout étendu (f, T, λ) | `_syncWavePropsBtnStateVagues` |
| unité T du chronomètre | `CHRONO_DEFS.vagues.noPeriod` |

Chacun *éteint* aussi l'option si elle était active, plutôt que de laisser un
affichage faux à l'écran.

Les **trajectoires de molécules** ont figuré dans ce tableau et n'y sont plus.
Elles y étaient parce que l'option ne savait dessiner qu'une *orbite fermée*,
laquelle suppose bien une onde monochromatique. En Impulsion elle trace
désormais autre chose — le chemin réellement parcouru — qui ne suppose aucune
période. Cf. la section « Trajectoire des molécules d'eau ».

#### Forme de l'impulsion — pourquoi un creux

`d(τ) = sin(2πτ/T) × (1 − cos(2πτ/T)) / 2`, normalisée par `IMPULSE_V_NORM`
(= 8/3√3, l'inverse de sa crête, atteinte en 2π/3). Elle part de 0 avec une
pente nulle, monte en crête, redescend en creux et revient à 0 — **de moyenne
nulle**.

Le creux n'est pas décoratif. La source monte puis **revient à sa position de
repos** : elle n'injecte aucun volume d'eau net, et une onde purement positive
ferait donc apparaître de l'eau venue de nulle part. Une vraie vague solitaire
— le soliton de Russell — *est* bien une bosse `sech²` sans creux, mais elle
suppose une source qui pousse l'eau et reste avancée, et une physique non
linéaire que ce modèle n'a pas.

C'est aussi l'analogue visuel de l'impulsion du Son : là-bas la membrane décrit
une bosse unipolaire, mais l'observable est ΔP, sa **dérivée** — compression
puis dépression. Ici l'observable est le déplacement lui-même : il doit porter
les deux.

La source est **à l'arrêt au chargement**, sélecteur sur **Impulsion** :
l'onglet s'ouvre sur un bassin au repos et c'est l'utilisateur qui déclenche la
première vague. L'arrêter ne fait pas disparaître l'onde — elle vit dans
l'historique et poursuit sa route jusqu'au bord. C'est précisément ce que le
bouton donne à voir.

Le curseur d'**amplitude** est **causal**, comme la fréquence : sa valeur est
gravée à l'émission dans le canal `srcB` de l'historique et relue au même
échantillon que le déplacement (cf. `_vaguesFieldAtR`). Bouger le curseur ne
change donc que l'onde émise **à partir de cet instant** ; le train déjà parti
garde la hauteur qu'il avait en quittant S, et le changement se propage à la
célérité de l'onde comme tout le reste. `srcD`, lui, reste **normalisé** dans
[−1, 1] : la vue du dessus y code la phase en couleur et non en relief, elle a
besoin d'un champ non mis à l'échelle (cf. `drawVagues`) — d'où le canal
séparé plutôt qu'une amplitude multipliée dans `srcD`. C'est aussi pourquoi
l'animation vue du dessus reste insensible au curseur, alors que les graphes
*y(x)* et *y(t)*, gradués en centimètres, le suivent.

Contrairement au Son, la source Vagues n'a **pas d'enveloppe de fondu** : elle
émet des **motifs élémentaires entiers**, à pleine amplitude dès le premier.
L'enveloppe demi-cosinus étalée sur une période, reprise du Son, faisait passer
devant le train d'ondes une période d'échauffement de faible amplitude qui se
lisait comme un aller-retour parasite. Rien ne la justifiait vraiment ici :
`sin(0) = 0`, la source part de sa position de repos, seule sa **vitesse** est
discontinue — comme celle d'un vibreur qu'on allume.

L'arrêt, lui, demande une précaution : couper au milieu d'une période
téléporterait la source à sa position de repos, discontinuité de **position**
bien visible celle-là. `stepSourceVagues` **termine donc le motif en cours**
(d'où `vaguesEmitMode`, qui survit à la coupure jusqu'au prochain passage de
`sinPhase` par 2π). Le train émis est toujours un nombre entier de périodes,
il commence et finit à zéro. Relancer avant la fin du motif ne coupe rien : la
phase court, `toggleSourceActiveVagues` ne la remet à zéro que si
`vaguesEmitMode` s'est effectivement éteint entre-temps.

`stepSourceVagues` grave un échantillon **même quand la source se tait** —
c'est ce silence qui, en s'éloignant, dessine l'arrière du train d'ondes.

### Le point S suit l'historique, pas l'horloge

`_vaguesSourceMotion()` donne la position et la vitesse réelles de la source,
**lues dans l'historique** (différence finie sur deux pas pour la vitesse) et
non recalculées en `sin(2πf·t)`. C'est la seule façon que le dessin décrive ce
que la source fait vraiment : elle est immobile entre deux impulsions, et une
fois désactivée — auparavant elle continuait de s'agiter dans le vide. La
flèche jaune suit la **vitesse** (la position seule la ferait pointer dans le
même sens une demi-période durant) et disparaît au repos. Les deux sites de
dessin, coupe stabilisée et transition 3D, lisent la même fonction.

### Une table radiale par frame

La vue du dessus lit le champ en ~120 000 points par frame : une recherche
dichotomique dans l'historique par point serait ruineuse. Comme le champ ne
dépend que de `r`, `_vaguesRadLUT(t)` tabule `d(r)` une seule fois par frame,
au quart de pixel, d'un seul balayage (r croissant ⇔ S décroissant : un curseur
descend l'historique sans jamais revenir). Chaque point interpole ensuite entre
deux entrées.

**Deux** tables sortent de ce balayage : `_radD`, le déplacement normalisé, et
`_radA`, l'amplitude qui régnait à l'émission. Les lecteurs qui dessinent un
déplacement (graphe *y(x)*, rendu 3D) multiplient l'une par l'autre ; ceux qui
n'en veulent que la forme — la couleur de la vue du dessus — lisent `_radD`
seul.

Le cache de `_rebuildVaguesFieldCache` survit mais s'allège : il ne garde plus
que ce qui ne dépend pas du temps — `gridR` (la distance à la source) et
`gridEnv` / `yxCacheEnv` (les enveloppes d'atténuation). Les tables `cos(k·r)` /
`sin(k·r)` ont disparu : elles supposaient un `k` unique, ce qu'une forme d'onde
quelconque n'a pas.

**Tous** les lecteurs du champ passent par là — `_waveFieldRaw`,
`_waveFieldCoupeAt`, le rendu de la vue du dessus, `_renderTopDown`,
`_render3DWaveView`, `updateYxDataVagues`, `rebuildYtDataVagues`. C'est la
condition pour que la vue du dessus, la coupe et la transition entre les deux
montrent la même onde. La **quadrature** du couple rendu par
`_coupeFieldPairAt` (mouvement horizontal des molécules d'eau) en fait partie :
elle est gravée à l'émission dans le canal auxiliaire `srcA` et relue au même
échantillon que le déplacement, donc soumise au même retard. La reconstituer
analytiquement en `cos(2πf·(t − r/c))` supposait une source ayant oscillé
depuis `t = 0` sans jamais s'interrompre ; couper puis relancer la source, ou
passer par le mode Impulsion, remet `sinPhase` à zéro et faisait alors partir
les orbites en vrille.

Le fondu du front (`frontFeather`, qui évite la coupure nette en anneau) se
fait désormais **vers l'intérieur** : l'ancien rendu prolongeait la sinusoïde
hors du cône causal pour l'y faire décroître, ce que l'historique ne permet
plus.

Deux atténuations distinctes : `attenuation` (exponentielle) et
`geoAttenuation` (en 1/√r, désactivée par défaut).

Spécificités de l'onglet : balises draggables dans le plan (et non sur un axe),
flèche λ draggable, et une **vue en coupe** (`viewMode`, avec animation de
transition `transAnim`).

### Largeur de la bande de gauche en vue de coupe

`COUPE_LEFT_MARGIN` n'est plus une constante : `_syncCoupeLeftMargin(w)`, en
tête de `resizeVagues`, la recalcule d'après la largeur **peinte** de
`#source-col` (donc déjà multipliée par `--src-s`), afin que la colonne source
posée en overlay ne recouvre pas l'onde en vue de profil.

Ce qu'il faut dégager n'est pas la position de la source mais **l'avancée de sa
flèche d'oscillation**, dessinée à sa gauche : `COUPE_SRC_ARROW_DX` (22 px) plus
la demi-pointe `COUPE_SRC_ARROW_HALF` (4 px). Les deux sites de dessin — la
coupe stabilisée et la transition — lisent ces constantes, pour qu'elles ne
puissent pas diverger du calcul de marge.

Le prix est direct : `max_r_coupe = canvasW − COUPE_LEFT_MARGIN` est la
distance de propagation exploitable, si bien qu'élargir la bande **raccourcit
l'onde visible** en coupe. `COUPE_LEFT_MAX_FRAC` (0,38) plafonne donc la part de
largeur concédée ; en dessous d'environ 660 px de canvas c'est lui qui décide,
et la flèche peut repasser sous la colonne. Le remède serait alors de faire
rapetisser la colonne, pas de rogner davantage la bande.

### Transition vue du dessus ↔ vue en coupe

Deux phases enchaînées (`VAGUES_TRANS_ROT` puis `VAGUES_TRANS_SLIDE`,
2,0 s au total) : rotation de la caméra θ : 0 → π/2, puis panoramique
horizontal amenant la source sur sa marge de gauche (`COUPE_LEFT_MARGIN`).
Le fondu croisé final d’origine ayant disparu, toute la durée est consacrée
au mouvement.

`_vaguesTransProgress()` est le **point d'entrée unique** de la progression :
le canvas (`_drawVaguesTransition`) et le graphe y(x) (`_drawYxGraphVagues`,
qui anime `xMin`/`xMax` en parallèle) le partagent, les durées ne sont donc
écrites qu'une fois.

Tout le rendu intermédiaire passe par `_render3DWaveView(θ, pan)`, qui
**converge exactement** vers `_drawVaguesCoupe` — mêmes formules
d'atténuation (interpolées en sin θ entre celle du cache de champ et celle
de `_waveFieldCoupeAt`), mêmes dégradés (reproduits ligne par ligne par
`_fillCoupeColorLUTs`), mêmes décors. Il n'y a donc **pas** de fondu croisé
final : la bascule de `viewMode` est invisible.

Trois paramètres de fondu pilotent le rendu intermédiaire :

| | piloté par | ce qui suit |
|---|---|---|
| `sinT` | rotation | ciel, dégradé d'eau, écume, labels Air/Eau, hauteur de la flèche λ, style des balises |
| `bandAlpha` | panoramique | bandeau et tige de source, repli de l'axe et des graduations sur le demi-axe x > 0 |
| `focus` = sin 2θ | mi-rotation | estompage des bandes z hors du plan de coupe (nul aux deux extrémités, maximum à θ = 45°) |

Aucun décor n'est masqué pendant la transition (`_draw3DAxis`,
`_draw3DLambdaArrow`, `_draw3DBeacons`, …) : les balises, posées sur l'axe,
montent sur la vague au fur et à mesure de la rotation, et la flèche λ garde
sa longueur — c'est ce qui relie les deux vues pour l'élève.

### Raideur maximale dessinée en coupe

`_coupeAmpPx(H)` est le **point d'entrée unique** de l'amplitude visuelle
de la vue de profil : la coupe, la transition 3D et le hit-test des
balises doivent partager la même valeur, sinon la transition n'arrive plus
exactement sur la coupe.

Au-delà du seuil `COUPE_STEEP_FRAC·λ`, elle **comprime** le déplacement
dessiné en loi de puissance (`COUPE_STEEP_EXP`). Sans ce garde-fou, à
λ = 75 px (réglages par défaut) la vue dessine une amplitude de 46 px,
soit une houle haute de **0,6 λ** — une raideur qu'aucune vague réelle
n'atteint, même sur le point de déferler, et qui rend le tracé des
trajectoires de molécules impossible (cf. la borne λ/π plus bas).

**Comprimer, et non plafonner** : c'est la leçon d'une première version
qui saturait en `tanh`. Le seuil est toujours très en dessous de la course
du curseur Amplitude (≈ 9 px pour une course de 23 à 138 px aux réglages
par défaut) ; toute saturation le rend donc parfaitement **inerte** en vue
de profil. Avec l'exposant, sa course de 1 à 6 se lit encore comme une
course de 1 à ~1,9 à l'écran. Les deux constantes se règlent
indépendamment : `FRAC` déplace le seuil (donc la platitude générale),
`EXP` dose ce qui reste de course au curseur au-delà (1 = aucune
compression, 0 = plafond dur).

En dessous du seuil la fonction est l'identité : la compression ne mord
que là où le dessin était invraisemblable, c'est-à-dire aux petites λ — à
f = 1 Hz et h = 10 mm (λ ≈ 410 px) la houle est rendue à l'identique.
L'amplitude reste par ailleurs lisible quantitativement sur le graphe
y(x), gradué en cm et auto-échelonné.

Un dernier facteur, `COUPE_AMP_BOOST` (1,5), grossit le résultat. Il est
appliqué à la **sortie** de la fonction et non à sa `base` : la compression se
calibrant sur `base × VAGUES_AMPL_MAX`, grossir la base n'en ressortirait qu'à
la puissance `COUPE_STEEP_EXP` (×1,5 donnerait ×1,15 à l'écran). En sortie, le
facteur est exact dans les deux régimes — mais il relâche d'autant le garde-fou
de raideur : la crête maximale passe de `COUPE_STEEP_FRAC·λ` à
`1,5·COUPE_STEEP_FRAC·λ`, soit ~0,24 λ à fond de course, ce qui reste sous la
borne λ/π des trajectoires de molécules.

### Trajectoire des molécules d'eau (vue en coupe)

> **DÉSACTIVÉE, EN ATTENTE DE REFONTE.** Le tracé est faux à l'écran —
> nettement en Impulsion et sur les rangées profondes. `VAGUES_ORBITS_ENABLED`
> (juste au-dessus de `syncBtnOrbitesVagues`) retire le bouton de l'interface
> et coupe le rendu ; tout le code est conservé tel quel, la refonte repartira
> de là. Deux défauts identifiés — réels, mais insuffisants à eux seuls — sont
> notés en commentaire à côté du drapeau, à reprendre comme pistes.
> **Tout ce qui suit décrit l'état gelé**, pas un rendu visible aujourd'hui.

Option `simVagues.showOrbits`, rendue par `_drawOrbitesCoupeVagues()` en
étape 4 de `_drawVaguesCoupe` — après l'écume, pour que la molécule de la
rangée de surface se voie **sur** la ligne blanche qu'elle suit, et avant
la source, l'axe et les balises.

Objectif pédagogique : montrer qu'il n'y a **pas de transport de matière**
— la molécule décrit une boucle fermée pendant que la forme, elle, avance.

L'option marche dans les **deux modes de source**, et y dessine la même chose :
la bille, et derrière elle la **traînée** du chemin qu'elle vient de parcourir.
Aucune courbe n'est peinte. L'ellipse d'Airy reste la physique du tracé — tout
ce qui suit la décrit — mais elle n'apparaît jamais à l'écran. Cf. « Une
traînée, pas l'ellipse » en fin de section.

Le modèle est la **théorie d'Airy à profondeur finie**, celle qui
correspond au `c = √(gh)` de l'onglet — et non le cas eau profonde des
cercles en `e^(−kd)`. Une particule de position moyenne à la profondeur
*d* décrit une **ellipse** de demi-axes
`V(d) = a·sinh(k(h−d))/sinh(kh)` (vertical) et
`Hz(d) = a·cosh(k(h−d))/sinh(kh)` (horizontal) : en surface `V = a`, au
fond `V = 0` (va-et-vient purement horizontal). Le rapport
`Hz/V = coth(k(h−d))` couvre tout le spectre sur la plage des curseurs,
`kh = 2π·f·√(h/g)` allant de ≈ 0,02 à ≈ 3,1 : du segment quasi horizontal
jusqu'au quasi-cercle.

La fréquence qui entre dans `kh` sort de `_vaguesOrbitFreq()` : le curseur en
Sinusoïdale, `1/T_IMPULSE` en Impulsion — la fréquence centrale du motif, qui
est une oscillation unique. Évaluer les facteurs d'Airy à une fréquence unique
pour une impulsion large bande n'ajoute **aucune** approximation à celles que
la page fait déjà : le modèle est non dispersif, `c = √(gh)` valant pour toutes
les fréquences.

**La colonne d'eau dessinée représente h.** Le fond marin est posé à
`H − ORBIT_SEABED_PAD` et matérialisé par `_drawSeabedVagues()` (bande de
sable dégradée, ligne de crête, galets), sans quoi l'ellipse écrasée en
segment de la rangée du bas n'aurait pas de sens visible.

Deux détails de rendu à ne pas défaire :

- **Traînée et molécule sont doublées d'un halo sombre.** La traînée de la
  rangée de surface monte jusqu'au niveau des crêtes : elle traverse donc
  des zones de ciel clair autant que d'eau profonde, et un trait d'une
  seule couleur y disparaît forcément d'un côté ou de l'autre. Un halo
  sombre est donc passé d'abord sur toute sa longueur, puis les trois
  tronçons clairs par-dessus ; la bille porte un liseré sombre appuyé.
- **La molécule est un sprite mis en cache** (`_orbitBeadSprite`), pas un
  dégradé radial recréé à chaque frame — il y en aurait une trentaine par
  image. Les galets du fond ont des positions **déterministes** : un
  `Math.random` dans une boucle de rendu ferait grésiller le fond d'une
  frame à l'autre.

Le reste du cadrage découle d'un **conflit d'échelles** qu'il faut avoir
en tête avant de retoucher quoi que ce soit. La vue en coupe exagère
l'échelle **verticale** devant l'horizontale ; c'est `COUPE_STEEP_FRAC`
(section précédente) qui borne cette exagération, et sans lui rien de ce
qui suit ne tiendrait.

Même borné, il reste **impossible** d'avoir simultanément (a) la molécule
de surface à l'échelle exacte de la houle, (b) le rapport d'aplatissement
exact et (c) une boucle plus étroite que λ. L'objectif étant de montrer
l'absence de transport de matière, **on garde (a), on lâche (b)** :

- **Demi-axe vertical : échelle exacte de la surface.** La molécule du
  haut monte exactement à la crête quand la crête arrive, et descend au
  creux dans le creux, d'où la synchronisation visible avec l'avancement
  de la vague ; sa boucle couvre exactement la bande balayée par la houle.
  Elle n'est pas *collée* à l'écume pour autant — son abscisse est décalée
  de `ξ` tandis que l'écume est tracée en eulérien — et il est donc
  *normal* qu'une partie de son tracé soit momentanément au-dessus de la
  surface locale : c'est la trajectoire, pas de l'eau.
- **Demi-axe horizontal : comprimé par un `hScale` global**, calculé sur
  la rangée de surface et appliqué tel quel aux autres. La largeur reste
  ainsi quasi constante avec la profondeur — c'est la physique — pendant
  que la hauteur décroît jusqu'à s'annuler sur le fond. L'aplatissement
  affiché n'est pas mesurable.

**La borne λ/π est la contrainte dure du tracé.** La molécule est dessinée
en `px = x₀ − Hz·cos φ` alors que sa hauteur est celle de sa propre
trajectoire ; pour qu'elle reste sous la surface il faut
`sin(φ + β·cos φ) ≤ sin φ` pour tout φ, avec `β = k·Hz`. Le développement
au voisinage de `φ = π/2` (cas critique) donne `1 − (1 − β)² ≥ 0`, soit
**`β ≤ 2`, c'est-à-dire `Hz ≤ λ/π`**. Au-delà, la molécule double la forme
de la vague et se retrouve en l'air — invisible aux grandes λ, flagrant
aux petites. D'où le plafond `ORBIT_LAMBDA_FRAC·λ`, qui prime sur le
plafond par case. Corollaire à assumer : plus λ est petite devant
l'amplitude **dessinée**, plus la boucle est étroite et verticale. Une
boucle large et plate suppose une vague plate.

Le garde-fou du tracé compare la molécule à la surface prise **à
l'abscisse où elle est dessinée**, pas à celle de sa position moyenne —
confondre les deux était précisément le bug d'origine.
- **Le nombre de rangées s'adapte à l'amplitude** (2 à
  `ORBIT_MAX_ROWS`) : à échelle verticale exacte, une ellipse de surface
  haute de `2a` exige des rangées espacées de plus de `1,1·a`, faute de
  quoi elles s'interpénètrent — c'était le principal défaut de la
  première version.
- **Les colonnes sont espacées d'un multiple impair de λ/2**, donc en
  antiphase : à un instant donné une molécule est au sommet de sa boucle
  sous la crête pendant que sa voisine est au fond de la sienne sous le
  creux. Repli sur `ORBIT_TARGET_STEP` nu quand λ est trop grand ou trop
  petit pour que ce calage donne un nombre de colonnes exploitable — et
  calage désactivé en Impulsion, où il n'y a pas de train dont les colonnes
  puissent être en opposition, seulement une bosse qui passe.

Les rangées gardent leur profondeur moyenne **exacte** (une orbite ne
dérive pas avec la vague).

**La rangée de surface est posée sur l'écume, les autres non.** C'est le point
qu'il faut comprendre avant de retoucher le placement des billes, parce qu'il
n'est pas symétrique.

La bille est **lagrangienne** : elle est en `(x₀ + ξ, y₀ + ζ)`. La surface
dessinée est **eulérienne** : `ζ(x)`, tracé à l'abscisse non déplacée. En
théorie linéaire les deux coïncident au premier ordre — mais la vue en coupe
exagère le vertical d'un facteur ~35 et comprime l'horizontal, si bien qu'elles
**divergent visiblement à l'écran**. Prendre l'abscisse de l'une et la hauteur
de l'autre, comme on le faisait, n'a de sens dans aucune des deux descriptions.

- **Rangée de surface** : sa hauteur est celle de la surface dessinée *à
  l'abscisse où la bille est peinte* (`_waveFieldCoupeAt(px)`), et sa traînée
  est posée de la même façon (`snapSurf`), sans quoi la bille flotterait à côté
  de son propre tracé. Elle suit donc l'écume exactement, monte au sommet de la
  crête et descend au fond du creux, tout en gardant son va-et-vient
  horizontal. En sinusoïdal cela ne change presque rien (`Q = 0` quand `F` est
  maximal, la bille était déjà sur la crête) ; en **Impulsion** c'est
  déterminant, car `ξ` ne s'annule pas au sommet de la crête et la bille
  flottait à droite de l'impulsion, à la bonne hauteur mais décalée.
- **Rangées profondes** : lagrangien pur. Elles n'ont aucune courbe où se
  poser, et n'en ont pas besoin.

**Aucun test conditionnel ne doit revenir.** Il y en a eu un — molécule
comparée à la surface puis rabattue dessus ou escamotée quand elle passait
au-dessus. Un test qui ne se déclenche qu'une partie du cycle introduit
forcément une discontinuité : en sinusoïdal il précipitait la molécule au fond
au quart de période, alors qu'elle devait passer à mi-hauteur. La borne λ/π et
l'espacement des rangées suffisent à garder les rangées profondes sous l'eau.

La phase ne coûte rien : le champ de la coupe vaut `F = env·sin(φ)` et la
composante horizontale est sa **quadrature** `Q = env·cos(φ)`, les deux
renvoyées par `_coupeFieldPairAt()` — dont `out[0]` doit rester la copie
exacte de `_waveFieldCoupeAt`. `ζ = +(V/a)·F` et `ξ = −(Hz/a)·Q` : la
molécule avance sur la crête et recule dans le creux, sens de rotation
correct pour une onde allant vers +x. Les deux atténuations étant déjà dans
`F` et `Q`, les boucles rétrécissent avec la distance à S gratuitement.

#### Mise en page nominale, et molécules au repos

La **mise en page** — profondeur des rangées, `hScale` — est calculée sur
l'amplitude **nominale** : celle que les curseurs promettent, rendue par
`_coupeEnvNomAt()`, qui n'est que `_coupeFieldPairAt` privée de sa lecture
d'historique.

Cette séparation porte trois choses d'un coup, et c'est pour cela qu'il ne faut
pas revenir à l'ancien maximum instantané :

- la grille ne se replace plus pendant que le front arrive — elle était
  recalculée à chaque frame sur une enveloppe qui grandissait ;
- **les molécules existent avant l'onde.** Source coupée, la grille et le
  filet vertical sont en place, les billes posées sur leur position moyenne, et
  c'est l'onde qui vient les mettre en mouvement quand elle arrive ;
- le mode Impulsion devient représentable, puisqu'il n'a aucune enveloppe
  stationnaire à mesurer.

#### Une traînée, pas l'ellipse

`_orbitFillTrace()` échantillonne le **chemin réellement parcouru** par la
molécule sur la dernière fraction de période (`ORBIT_TRAIL_ARC`),
`_orbitStrokeTrace()` le peint en trois tronçons de plus en plus vifs vers la
bille. C'est vrai des **deux modes** : l'ellipse d'Airy donne les demi-axes qui
mettent ce chemin à l'échelle de sa rangée, et rien de plus.

**Aucune courbe fermée n'est peinte, et il ne faut pas en réintroduire.** Deux
tentatives ont échoué :

- l'**ellipse pré-dessinée** surgissait d'un coup, complète, dès que le front
  touchait la colonne — avant que la molécule n'en ait parcouru le moindre arc
  — et disparaissait aussi sèchement au passage de l'arrière du train ;
- la **boucle tracée au fur et à mesure** (balayage d'une période entière)
  réglait ce point mais en créait un pire : tant qu'une partie du passé balayé
  est au repos, la polyligne tire un segment droit de l'arc parcouru jusqu'au
  point de repos. C'est le « rayon » qui vibrait au centre de l'ellipse
  jusqu'à ce qu'elle se referme, et qui rendait le mode Impulsion illisible —
  lui n'a jamais de boucle achevée, le défaut y était donc permanent.

La traînée courte n'a ni l'un ni l'autre défaut, et elle porte déjà la seule
information que la courbe ajoutait : le sens de parcours.

Le mécanisme tient en une remarque : la position d'une molécule à l'instant
`t − Δ` est le champ lu à la distance `r + c·Δ`, aux **mêmes** échantillons
d'historique. Le passé d'une molécule est donc littéralement la forme de l'onde
devant elle, et la traînée se lit d'un seul balayage vers la droite — sans rien
mémoriser, donc sans rien à réinitialiser au resize, à la pause ou au
changement de curseur. Longueur balayée : `λ·ORBIT_TRAIL_ARC/2π`. Les points
au-delà du front — ou en deçà de l'arrière du train — ressortent à `(0, 0)`,
c'est-à-dire à la position de repos, où la molécule était effectivement : la
traînée naît et meurt donc toute seule avec le passage de l'onde, sans aucune
condition d'arrêt à écrire.

Une traînée par **colonne** (≤ 9 × `ORBIT_TRACE_PTS`), partagée par les quatre
rangées qui ne font que la mettre à l'échelle par `fV` et `fH` : ~150 lectures
par frame, contre les ~120 000 points du rendu de la vue de dessus.

L'atténuation appliquée est celle de la **colonne**, pas celle du point lu :
`_orbitFillTrace` lit le déplacement émis nu (`_vaguesSrcPairAtR`) et
l'atténue une fois, en `r`. Passer par `_coupeFieldPairAt` reviendrait à
atténuer le passé de la molécule comme s'il appartenait au point plus lointain
où on est allé le chercher, et la traînée rapetissait vers sa queue d'un
facteur sans contenu physique.

En **Impulsion**, la molécule boucle et
revient **exactement** à son point de départ, une fois, sous les yeux de
l'élève. C'est une propriété du motif, pas un effet de dessin — le déplacement
horizontal étant l'intégrale du déplacement vertical (en eau peu profonde
`u = c·ζ/h`), et le motif d'impulsion étant à intégrale nulle. D'où la
quadrature émise par `stepSourceVagues` :

```
q(τ) = (A/2)·[cos u − ¼·cos 2u − ¾]        u = 2πτ/T_IMPULSE
```

primitive du motif normalisée en `−ω·∫d dt`, la constante étant fixée par
`q(0) = 0` — et `q(2π/ω) = 0` par-dessus le marché. Attention au piège :
`−ω·∫d dt` **et** `(1/ω)·dd/dt` valent tous deux `cos φ` pour une sinusoïde, et
ne se distinguent qu'ici, hors bande étroite. Seule l'intégrale est juste.

Sa crête vaut `IMPULSE_Q_PEAK` (= `IMPULSE_V_NORM` ≈ 1,54) là où celle du
déplacement vaut 1 : la compression horizontale en tient compte, sans quoi la
trace franchirait la borne λ/π de 54 %.

#### Rampe de la quadrature (sinusoïdal)

`simVagues.sinQRamp`, dans `stepSourceVagues`. Le déplacement démarre à zéro
tout seul (`sin(0) = 0`) et finit à zéro (motifs entiers) ; **pas la
quadrature**, puisque `cos(0) = 1`. Gravée nue, elle saute de 0 à 1 au premier
échantillon émis et retombe de 1 à 0 au dernier — deux discontinuités qui
**téléportent latéralement la molécule** au passage du front puis de l'arrière
du train, son déplacement horizontal étant porté par ce canal.

La quadrature est donc fondue sur une période au démarrage, et ramenée à zéro
sur ce qu'il reste du dernier motif à l'arrêt (d'où le `min` avec la fraction
de période restante, sans quoi la rampe n'aurait pas le temps d'atteindre zéro
si l'on coupe en fin de motif). Le facteur ne dépend que du temps d'émission,
jamais de la phase : il n'altère pas la forme de la boucle, il l'ouvre puis la
referme.

**Pourquoi pas la vraie primitive**, qui vaudrait `cos φ − 1` pour une source
partie du repos : elle est bien continue, mais son terme constant décale le
*centre* de la boucle d'un demi-axe vers l'aval — la molécule tournerait à côté
de son filet au lieu d'autour, exactement l'inverse de ce que l'option montre.
Ce terme est le transitoire de démarrage d'un batteur, que le retour
d'écoulement (non modélisé) annule dans la réalité. L'impulsion, elle, n'a
besoin d'aucune rampe : sa quadrature est nulle aux deux bouts par
construction.

Le bouton vit dans une **seconde bande** `#orbites-btns`, posée sous
`#tube-top-btns` — même dispositif que le bouton « Décomposer » de la page
diffraction. Elle n'existe à l'écran qu'en onglet Vagues, vue coupe,
transition terminée ; `syncBtnOrbitesVagues()` en est le point d'entrée
unique (appelé par `setMainTab`, `toggleViewVagues`, la fin de transition
et `resizeVagues`) et mesure la hauteur de la bande du dessus plutôt que
de coder son `top` en dur, celle-ci suivant les `clamp()` de
`.btn-tube-top`.

---

## `js/ui.js` — boucle et contrôles

Chargé en dernier, démarre tout via `init()` → `requestAnimationFrame(loop)`.

`loop(ts)` calcule `dtReal` (plafonné à 50 ms pour absorber les changements
d'onglet et les pauses navigateur), puis traite la branche de `activeTab` :
avancement du temps, échantillonnage, mise à jour des données graphes, tracé,
rafraîchissement des readouts.

Pour la Corde, une seule boucle à pas fixe pilote tout :

```javascript
while (simCorde.simTime - lastSrcUpdate >= SRC_DT) {
    lastSrcUpdate += SRC_DT;
    stepSourceCorde(lastSrcUpdate);          // grave l'onde émise (600 Hz)
    _srcTickCorde = 1 - _srcTickCorde;
    if (_srcTickCorde === 0) updateYtData(lastSrcUpdate);   // balises (300 Hz)
}
```

Contrôles : `sendImpulse*`, `toggleSinusoidal*`, `togglePause*`,
`resetSimAnim*`, `onSlider*`, `toggleBeaconActive`,
`toggleSelect`, `togglePressureColor`, `setMainTab`.

## `js/aide-contenu.js`

Contenu de la fenêtre d'aide, chargé après `ui.js` et avant
`sections-repliables.js`. Une aide par onglet : chaque notion et chaque
rubrique porte la liste `onglets` où elle apparaît, et `Aide.init` reçoit
`onglet: () => activeTab`. Les notions (« Explorer une notion ») passent par
`reglerOngletAide(onglet, r)`, qui remet l'onglet dans un état connu (RAZ,
milieu par défaut) puis règle source, vitesse, graphe, flèche λ, balises (à une
distance donnée de la source, ou à un nombre de λ), atténuation, chronomètre lié,
et selon l'onglet : coloriage et particules suivies, aspect de la corde, vue en
coupe, toujours via les fonctions des boutons et curseurs. La source reste prête
mais non activée : c'est le prof qui la lance. `NOTIONS_AIDE` est rangé dans
l'ordre des programmes ; une notion commune à plusieurs onglets y a une version
par onglet, sous le même titre (`TITRES_NOTIONS`). La pause pendant l'aide vise la
simulation de l'onglet affiché.

`_syncUIToSim()` recale au chargement tous les curseurs et readouts sur l'état
initial des trois objets, puis ouvre l'onglet indiqué par le hash de l'URL
(`#corde`, `#son`, `#vagues`), Son par défaut. `setMainTab` met le hash à jour
par `history.replaceState` : un onglet est donc partageable par lien.

### Chronomètre — un seul module pour tous les onglets

`chronos[tab]` porte l'état (`running`, `elapsed`, `periods`, `unit`), et un
seul jeu de fonctions le manipule : `chronoTick`, `toggleChrono`,
`resetChrono`, `setChronoUnit`, `_syncChronoBtn`, `_syncChronoUnits`,
`_updateChrono`, `_chronoLinked`, `_syncChronoLink`, `_startChronoIfLinked`.
Toutes prennent l'onglet en premier argument.

Ce qui distingue un onglet tient dans **`CHRONO_DEFS[tab]`**, et nulle part
ailleurs :

| | rôle |
|---|---|
| `sim()` | l'objet d'état d'où sort `freq` (conversion en T) |
| `noPeriod()` | le mode courant a-t-il une période définie ? |
| `linkDefault(mode)` | la case « Lier » est-elle cochée par défaut pour ce mode ? |

Côté HTML, **un seul gabarit** de box, au suffixe d'id près : tous les
éléments d'un onglet s'appellent `<base>-<tab>` (`chrono-value-son`,
`btn-chrono-start-corde`, …), ce que résout `_chronoEl(base, tab)`. Le style
passe par des **classes** (`.chrono-box`, `.chrono-display`, `.chrono-value`,
`.chrono-ctrl`, `.chrono-link`, `.chrono-units`) : elles se répètent d'une box
à l'autre, ce qu'un id ne peut pas faire — les deux premières versions
dupliquaient d'ailleurs `#chrono-display` et `#chrono-ctrl` en HTML invalide.

Deux points de comportement à ne pas défaire :

- Le chrono compte le temps de **simulation** : il se fige avec la pause et
  suit le facteur de vitesse, sinon les durées lues ne correspondraient plus à
  celles des graphes.
- Les périodes sont **cumulées pas à pas** dans `chronoTick`, jamais
  recalculées en `t × f` : changer la fréquence en cours de chronométrage
  requalifierait sinon rétroactivement tout le temps déjà écoulé.

Ajouter un onglet au chronomètre se réduit donc à trois gestes : recopier le
gabarit HTML avec le bon suffixe, ajouter une entrée à `CHRONO_DEFS` et une à
`chronos`, brancher `chronoTick` et `_updateChrono` dans sa branche de `loop`
(et `resetChrono` dans sa remise à zéro). C'est ce qu'a fait l'onglet Vagues,
en deux temps : la box d'abord, puis la case « Lier » une fois sa box source
pourvue d'un bouton Activer — avant quoi elle aurait été un contrôle mort.

### Conventions à respecter

- Les readouts sont rafraîchis **dans les gestionnaires de curseur** et pas
  seulement dans la boucle : celle-ci ne les met à jour que si l'animation
  tourne, si bien qu'en pause les valeurs resteraient figées.
- Les positions de balises (`frac`) sont **conservées** quand on masque puis
  réaffiche une balise ; seul « Remettre à zéro » restaure les valeurs par
  défaut.

---

## Ordre de chargement et dépendances

```
index.html
  └── sim.js      fmtFR, fmtSciHTML, tampons circulaires,
  │                sim + physique Son, simCorde + physique Corde
  └── tube.js     dépend de sim.js
  │                resizeTube/drawTube, resizeCorde/drawCorde,
  │                splitter, interactions canvas
  └── graph.js    dépend de sim.js
  │                resizeGraph, drawGraph, setGraphMode, toggleGraphCursor
  └── vagues.js   dépend de sim.js (tampons circulaires) et de graph.js (GM, chrome)
  │                simVagues + physique + rendu + graphes Vagues
  └── ui.js       dépend de tous les précédents
                   activeTab, loop, contrôles, onglets ; démarre init()
```

---

## Points ouverts

- **Vagues : la flèche λ et le readout λ restent calés sur la fréquence
  courante.** Depuis le portage sur l'historique, l'onde déjà émise garde la
  longueur d'onde qu'elle avait à l'émission : après un coup de curseur sur f,
  g ou h, ces repères ne décrivent plus que la portion la plus proche de la
  source. C'est le prix — assumé — de la fin de la réécriture rétroactive. (En
  mode Impulsion la question ne se pose pas : ils y sont verrouillés.)
- Reste calé sur les réglages courants côté Son : `aEff` dans `waveDeltaP`
  (facteur 1/2 en mode impulsion). Il ne change qu'au basculement de
  `sourceMode`, jamais au glissement d'un curseur, et ce basculement n'a lieu
  qu'une fois l'impulsion sortie du tube — donc sans effet visible.
- **Valeurs de μ peu réalistes** (jusqu'à 4 kg/m sur 5 m). C'est un compromis
  assumé : une corde de laboratoire (μ ≈ 1 g/m, T ≈ 5 N) donnerait c ≈ 70 m/s,
  soit une traversée en 0,07 s — inobservable. Les valeurs actuelles restent
  cohérentes entre elles (`c = √(T/μ)` exact).
- Le mode `'both'` ne peut pas aligner l'origine des graphes sur la source,
  les deux graphes n'occupant chacun qu'une demi-largeur.

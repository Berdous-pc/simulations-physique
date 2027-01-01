# Refonte de la page Titrage

Auteur : Mathieu Berdous. Document de travail, commencé le 1er janvier 2027.

**Objectif** : une page intuitive et la plus facile possible à utiliser, **sans perdre de fonctionnalités**. Surtout l'onglet Titrage, un peu l'onglet Principe.

**État** : refonte terminée et publiée le 1er janvier 2027. Ce document garde les décisions de l'auteur.

Repères : **[validé]** = accepté par l'auteur ; **[proposé]** = à confirmer ; **[à trancher]** = question ouverte.

---

## 1. Points ajoutés par l'auteur

Chaque point est discuté, validé, puis écrit ici avant de passer au suivant. Le code ne commence qu'une fois les trois terminés.

1. **Graphes** : ce qu'il faut améliorer dans l'affichage, la clarté et l'utilisation. **[validé]**, voir la partie 5 bis.
2. **Écran tactile** : être sûr que toute la page s'y utilise. **[validé]**, voir la partie 7 bis.
3. **Mode Test** : les élèves remplissent eux-mêmes un tableau de valeurs pour construire la courbe de pH ou de conductivité, au lieu que le logiciel la trace pour eux. **[validé]**, voir la partie 7 ter.

---

## 2. Panneau de droite [validé]

Tout est visible : aucune section repliable. La section « Options » disparaît, ses commandes vont là où elles servent (parties 3, 4 et 5). Une ligne par réglage : nom à gauche, valeur à droite.

1. **Type de suivi** : trois boutons côte à côte à la place de la liste. Colorimétrique / pH-métrique / Conductimétrique si la largeur le permet, sinon Couleur / pH / Conductivité.
2. **Carte « Dans le bécher : solution titrée »**, liseré terracotta `#c05020` :
   - choix de la solution ;
   - Concentration (mol/L) sur une ligne, mantisse × 10 exposant, unité écrite une seule fois ;
   - « Au hasard » et « Cacher » (qui devient « Montrer ») côte à côte ;
   - Volume ;
   - Eau ajoutée.
3. **Carte « Dans la burette : solution titrante »**, liseré bleu `#2a6aaa` : nom de la solution, Concentration.
4. **Mode Test**, en bas.

Détails :
- « Au hasard » change aussi la concentration titrante, pour que l'équivalence tienne dans la burette : court message affiché après le clic (une infobulle serait invisible au doigt).
- « Bécher utilisé : n mL » sort du panneau et s'écrit près du bécher.
- Panneau étroit (environ 225 px à 1024 px de large) : la ligne de concentration se resserre ou passe sur deux lignes.
- Objectif : pas de défilement à 1440 × 780. À 1366 × 650, un léger défilement est sans doute inévitable.

## 3. Barre « Affichage » [validé]

Sous l'équation, au-dessus de la zone centrale. Boutons indépendants :

**Courbe de pH** ou **Courbe de conductivité** (absente en colorimétrie) · **Quantités de matière** · **Bécher agrandi** · | · **Molécules et ions**

- À l'ouverture : bécher agrandi en colorimétrie, courbe en pH et en conductimétrie.
- Quantités de matière toujours éteintes au départ : elles révèlent l'équivalence.
- Noms fixes ; la couleur indique l'état (fini « Fermer le zoom »).
- Graphes toujours incrustés à droite du bécher agrandi, comme aujourd'hui.
- Tout éteint : courte phrase « Choisir ce qu'il faut afficher ».
- Mode Test : les boutons interdits sont cachés, pas grisés.
- Demande de l'auteur : ne pas l'intégrer au bandeau de l'équation, et la garder discrète. Elle est posée sur le cadre de la zone centrale, alignée à son bord gauche, même fond ; 28 px de haut, boutons de 26 px.
- Trois paliers selon la largeur de la **zone centrale**, pas de la fenêtre :
  - large : noms longs, avec « Afficher » ;
  - moyenne (moins de 530 px) : pH (ou Conductivité) · Quantités · Bécher · Molécules ;
  - très étroite : noms courts serrés, puis passage sur deux lignes.
- Jamais de « … » ni de menu « Afficher ▾ ». Nom complet en infobulle.

## 4. Encadré Burette [validé]

De haut en bas :
1. Verser : « + 0,5 mL », « + 1 mL », puis « Vidage automatique » ;
2. Vitesse d'écoulement, plus compacte ;
3. « Un point tous les [1 mL] » (pH et conductimétrie seulement), venu du panneau ;
4. Remise à zéro : bouton « RAZ » à droite de « Vidage automatique » (demande de l'auteur, 1er janvier 2027).

On garde l'indication « Appuyer sur le robinet » et la légende des espèces.

- **Vidage automatique en colorimétrie** : arrêt à l'équivalence, sauf si la concentration est cachée ; il continue alors 5 mL plus loin. En pH et en conductimétrie, toujours 10 mL après l'équivalence.
- **Changer un réglage en cours de titrage** : message « Courbe effacée » avec un bouton **Annuler** qui rétablit les réglages et la courbe.

Gagner de la place :
- vitesse sur une seule ligne ;
- légende des espèces sur deux colonnes, sur une seule si l'encadré est trop étroit (il descend à environ 160 px) ;
- quand le montage passe au-dessus du graphe, légende à côté des commandes.

Constat : l'encadré ne recouvre ni la zone centrale ni le montage (sept tailles vérifiées, en suivi pH). Son défaut est la hauteur : avec la légende, il manque 40 px à 1366 × 650, 63 px à 900 × 600 et 120 px à 1000 × 450.

## 5. Outils du graphe [validé]

| Nom actuel | Nouveau nom |
|---|---|
| + | Réticule |
| Modéliser la courbe | Modéliser la courbe (inchangé : l'outil trace bien un modèle, pas des segments entre les points) |
| Courbe dérivée | Dérivée |
| Méthode des tangentes | Tangentes |
| Indicateur coloré | Zone de virage |
| Tracer des droites | Droites |

- Noms entiers si la place le permet, sinon tout passe dans le menu « Outils ▾ », qui existe déjà avec le bécher agrandi. Plus de nom coupé (c'est le cas aujourd'hui dès 1440 px).
- Dérivée et Tangentes toujours disponibles, hors test comme en test : elles travaillent sur la partie de la courbe déjà tracée. Aucun message ne doit trahir l'équivalence.
- « Zone de virage » sans indicateur choisi : message « Choisir un indicateur coloré » dans le graphe, sans ouvrir le tableau (changé par l'auteur après la publication). La notion « Choix d'un indicateur coloré » part avec la zone de virage activée.
- Consigne écrite sur le graphe pendant un tracé : « Cliquer sur la courbe pour placer la première tangente », puis « Placer la seconde tangente ». Même principe pour les droites.

## 5 bis. Affichage et utilisation des graphes [validé]

**Erreurs à corriger**
- Décimales avec une virgule en français (axes, étiquettes au survol, réticule) ; point en anglais.
- Premier point (V = 0) dessiné en entier, aujourd'hui coupé par l'axe.
- Bornes de la zone de virage visibles : elles sont écrites hors de la zone affichée.
- Première tangente impossible à placer au-delà du volume versé.
- Construction des tangentes : rien ne doit déborder du cadre quand le graphe est zoomé (petits carrés d'angle droit, marques d'égalité).
- « Réinitialiser le zoom » ne doit pas recouvrir le titre de l'axe.

**Clarté**
- Quantités de matière : l'étiquette au survol nomme l'espèce, par exemple « n(Fe²⁺) = 0,75 × 10⁻³ mol ».
- Axe des quantités calé sur le maximum réellement atteint, au lieu du double de la quantité initiale.
- Même couleur pour une espèce dans l'équation et sur sa courbe ; couleurs bien différentes pour la dérivée et les tangentes.
- Marge droite réduite (environ 60 px à récupérer).
- Deux graphes affichés : axes des volumes alignés, textes de taille comparable, et points du même volume mis en avant sur les deux au survol (décision de l'étape 4 bis, à la place d'un trait vertical).

**Utilisation**
- Droites : rien ne s'affiche avant le premier clic ; chaque droite se corrige dès qu'elle est tracée.
- Tangentes : déplaçables après coup, comme les droites.

**Dérivée avec son signe** (décision de l'auteur) : dpH/dV, et non plus |dpH/dV|, hors test comme en mode Test.
- Acide titré par une base : pic vers le haut. Base titrée par un acide : pic vers le bas.
- Ligne du zéro en pointillé, marquée « 0 », de la couleur de la dérivée : près du bas du graphe si le pic monte, près du haut s'il descend. Elle reste toujours visible.
- L'étiquette devient « dpH/dV ».

**Décision de l'auteur** : ne jamais marquer le résultat d'une construction (ni point d'intersection, ni pointillé vers l'axe). C'est à l'élève de savoir où regarder.

## 6. Onglet Principe [validé]

- « Comparaison » : trois choix visibles (Non / Brute / Avec coefficients) au lieu d'un bouton qui change à chaque clic.
- L'action principale (augmenter l'avancement) remonte dans le panneau.
- Le reste ne change pas.

## 7. Agencement selon la fenêtre [validé]

Constat, en suivi pH : sur petite fenêtre, **la zone centrale encaisse toute la perte de largeur**, car le montage garde au moins 280 px et le panneau 200 px. La hauteur manque aussi dès 1366 × 650.

| Fenêtre | Disposition |
|---|---|
| Large | Trois colonnes, comme aujourd'hui |
| Étroite et haute (demi-écran, tablette verticale) | Montage au-dessus de la zone centrale, panneau à droite |
| Étroite et basse (petit portable, téléphone horizontal) | Trois colonnes, avec le bouton pour masquer le panneau |
| Moins de 500 px (téléphone vertical) | Tout empilé : montage, zone centrale, panneau |

- **Seuil** : on quitte les trois colonnes quand la zone centrale passerait sous environ 500 px. Limite entre fenêtre haute et basse à régler à l'écran.
- **Bouton pour masquer le panneau** : au bout de la barre « Affichage », présent à toutes les tailles (utile en projection), panneau ouvert au départ. La largeur libérée va à la zone centrale, sans agrandir le montage.
- **Téléphone vertical** : montage sur toute la largeur, encadré Burette à droite du tube ; graphe dessous ; panneau en faisant défiler la page. Même seuil que `champ_uniforme/` ; seuls les champs de saisie passent en 16 px (voir la partie 7 bis).
- **Fenêtre basse (moins de 700 px environ)** : bandeau de l'équation plus fin, espacements resserrés. Les deux graphes se partagent la hauteur ; le défilement ne revient que s'ils deviennent illisibles.
- **Écarté** : afficher soit le montage, soit le graphe. Voir la courbe se construire pendant qu'on verse est l'intérêt de la page.

Largeur de la zone centrale :

| Fenêtre | Aujourd'hui | Estimée après |
|---|---|---|
| 768 × 1024 | 287 px | 570 px |
| 800 × 900 | 320 px (calculé) | 600 px |
| 960 × 950 | 463 px | 750 px |
| 900 × 600 | 420 px (calculé) | 620 px, panneau masqué |
| 1024 × 700 | 495 px (calculé) | 720 px, panneau masqué |

Défilement mesuré, sections actuelles dépliées :

| Fenêtre | Panneau caché | Les deux graphes |
|---|---|---|
| 1920 × 950 | 203 px | 0 |
| 1440 × 780 | 373 px | 75 px |
| 1366 × 650 | 502 px | 205 px |
| 1280 × 560 | 630 px | 295 px |

## 7 bis. Écran tactile [validé]

Essayé avec des gestes simulés dans Chrome (1180 × 820, 820 × 1180, 390 × 844). Marchent déjà : verser, placer les droites et les tangentes, lire un point, zoomer à deux doigts.

**À corriger**
- **Robinet** : il peut rester ouvert quand l'appui est interrompu (notification, geste du système). Il doit se fermer dans tous les cas (`touchcancel`, perte de la fenêtre), dans le montage et dans le bécher agrandi.
- **Droites** : impossible de déplacer un point au doigt, le code n'écoute que la souris.
- **Réticule** : il doit suivre le doigt ; aujourd'hui il saute à l'endroit touché.
- **Fenêtre Résultats du mode Test** : elle se bloque après quelques pixels. Réglé par sa suppression (partie 7 ter).

**À faire**
- Réticule, droites et tangentes se glissent au doigt. Le point visé s'affiche un peu au-dessus du doigt, sinon le doigt le cache.
- Zone sensible du robinet élargie à 44 px (10 px aujourd'hui), sans changer le dessin. Zone sensible du curseur de vitesse un peu plus haute, sans grossir la barre.
- « Molette : zoom » devient « Deux doigts : zoom ».
- Aucune information seulement dans une infobulle : elles n'apparaissent pas au doigt.
- Pas de zoom accidentel de la page quand on tape vite sur « + 1 mL ».
- Champs de saisie en 16 px sur téléphone, sinon l'iPhone zoome sur la page.

**Décision de l'auteur** : ne pas grossir les boutons (30 px suffisent), même sur téléphone.

À essayer par l'auteur sur une vraie tablette, si possible un iPad.

## 7 ter. Mode Test de l'onglet Titrage [validé]

**Principe** : en pH et en conductimétrie, l'élève construit lui-même la courbe à partir d'un tableau de valeurs. Cela remplace le tracé automatique en mode Test ; celui-ci reste disponible hors test, avec la concentration cachée.

**Préparation du montage** (demande de l'auteur, 1er janvier 2027), pour les quatre tests, avant d'arriver sur le dispositif :
- Une fenêtre annonce le titrage : « On souhaite réaliser le titrage d'une solution de… par une solution de…, suivi par… ». L'élève choisit la solution du bécher et celle de la burette ; les deux sont affichées dans un ordre tiré au hasard. Placer l'une place l'autre.
- Erreur : rappel (la titrée va dans le bécher, la titrante dans la burette), puis l'élève recommence. Aucun placement automatique.
- Derrière la fenêtre, le montage est vide : ni solutions, ni mesure, ni données avant la bonne réponse (le fond uni a été écarté par l'auteur). « Réessayer » garde la même réaction et ne repasse pas par cette fenêtre.

**Consigne d'arrivée** (demande de l'auteur) : un petit message « À faire » liste les étapes du titrage, et une flèche part du message vers ce par quoi commencer, entouré en violet (tableau, bouton de l'indicateur ou encadré Burette). Pas de flèche si l'élément est hors de l'écran (tableau, sur téléphone vertical). Fermé par « Compris », ou dès la première mesure, le choix de l'indicateur ou une réponse. Il ne dit rien de la sonde à sec ni de l'eau ; en pH et en conductimétrie, il donne le but (remplir le tableau pour tracer la courbe) et non « verser », qui ferait croire qu'il n'y a rien à faire avant.

**Sonde à sec** : possible au départ (environ un tirage sur cinq). L'appareil affiche « -- » et aucun message ne le dit : à l'élève de comprendre qu'il faut ajouter de l'eau distillée.

**Eau ajoutée en cours de titrage** : le volume versé et le tableau restent. C'est à l'élève de comprendre que ses mesures ne vont plus ensemble. Un point juste avec l'eau du moment où il a été pris n'est pas compté faux.

**Panneau de droite pendant le test**, à la place des réglages verrouillés :
1. Données : solutions, volume titré, concentration titrante.
2. Tableau V (mL) | pH ou σ (mS/cm) à remplir (pas en colorimétrie).
3. Réponses : volume équivalent, concentration, Valider, sortir du test.

La fenêtre flottante « Résultats » disparaît.

**Tableau**
- L'élève verse, lit le volume et l'appareil, puis tape ses valeurs. Il choisit ses volumes : « Un point tous les… » est caché.
- Entrée passe à la case suivante ; une ligne se corrige ou se supprime. Virgule et point acceptés.
- Chaque ligne remplie place aussitôt un point sur le graphe, vide au départ.
- Une valeur fausse n'est pas signalée pendant le travail. Après validation, les points faux sont entourés en rouge.
- « Remise à zéro » remplit la burette et garde le tableau ; un bouton à part vide le tableau. « Trier » range les mesures par volume croissant.

**Outils** : Réticule, Dérivée, Tangentes et Droites, **sur les deux graphes et toujours disponibles**. C'est à l'élève de choisir la bonne méthode.
- Ils ne connaissent que les points du tableau, jamais la formule exacte. Aujourd'hui, Dérivée et Tangentes s'activent 5 mL après l'équivalence, ce qui trahit la réponse.
- Moins de trois points : un message dit qu'il en faut davantage.
- **Dérivée** : pente entre deux points voisins, placée au milieu, avec son signe. En conductimétrie (dσ/dV), elle montre une marche à l'équivalence. La ligne du zéro se place pour que toute la dérivée soit visible.
- **Tangentes** : une courbe lisse passant par tous les points, sans bosse ni creux inventés, apparaît avec l'outil et disparaît avec lui.
- **Droites** : tracées à la main, sans ajustement par le logiciel.
- Cachés pendant le test : « Modéliser la courbe » et « Zone de virage ».
- Hors test, les outils de chaque graphe ne changent pas.

**Correction**
- Première erreur : dire ce qui est faux sans donner la réponse, avec « Corriger » ou « Voir la réponse ».
- Volume faux mais calcul de la concentration juste : le dire à l'élève.
- Conductimétrie, à la première erreur sur le volume, s'il y a trop peu d'eau : « Indice : les portions de la courbe sont-elles bien droites ? ».
- Tolérances en pH et en conductimétrie : ± 0,3 mL sur le volume équivalent, 5 % sur la concentration. Elles récompensent ceux qui resserrent leurs mesures : avec un point tous les 1 mL, le pic de la dérivée peut être décalé de 0,5 mL ; tous les 0,5 mL, d'environ 0,25 mL.
- Les deux tests colorimétriques gardent leurs tolérances actuelles.

**Tirages** (1 000 tirages simulés en pH)
- Retirer le phénol et l'éthanoate de sodium du test en pH : presque tous les sauts inférieurs à 1 unité de pH (15 % des tirages) viennent d'eux.
- Volume équivalent limité à 18 mL en pH et en conductimétrie, pour garder des points après lui. Aujourd'hui, 1 tirage sur 5 laisse moins de 5 mL.
- Le titrage doit rester faisable avec le maximum d'eau (250 mL) et un appareil à deux décimales : en pH, saut d'au moins 1,2 unité sur 1 mL ; en conductimétrie, deux droites qui se coupent à moins de 0,15 mL de l'équivalence (`_titrageTestFaisable`).

**Technique** : courbe lisse par interpolation cubique monotone ; points triés par volume ; deux lignes au même volume à gérer.

## 8. Défauts relevés

- **[fait, non commité]** Mode Test : « Valeur aléatoire » restait utilisable et changeait les concentrations sans changer la réponse attendue. Le bouton y est maintenant bloqué (`setTitrageTestUI`).
- **[à faire avec le panneau]** Mode Test colorimétrique acide-base : le type affiché était « pH-métrique ». Le sélecteur doit montrer Colorimétrique, et la barre « Afficher » cacher la courbe de pH.
- **[validé]** Adapter les concentrations par défaut à chaque changement de réaction. Aujourd'hui elles ne conviennent pas à toutes les réactions colorimétriques : l'équivalence tombe à 2 mL pour les ions fer(II), 4 mL pour l'eau oxygénée, l'acide oxalique et les ions nitrite, et à 50 mL pour permanganate / fer(II), soit deux burettes. En conductimétrie, 40 mL pour le chlorure de magnésium.
- **[validé]** Au retour en colorimétrie après le suivi pH, remettre les concentrations de la réaction affichée. Aujourd'hui, celles du pH restent (1,00 × 10⁻² pour les deux solutions).
- **[validé]** En sortant du mode Test, rétablir les réglages d'avant le test. Aujourd'hui, la réaction et les concentrations tirées au hasard restent en place.

## 9. Ordre de réalisation

Chaque étape est essayée à l'écran avant la suivante.

1. Panneau bécher / burette (partie 2) et réglages validés de la partie 8 — **fait et validé le 1er janvier 2027**
   - Concentrations par défaut : titrante 2,00 × 10⁻² mol/L, titrée calculée pour une équivalence à 10 mL (`_concentrationsParDefaut`), à chaque changement de réaction ou de type de suivi.
   - Le texte des cartes rétrécit avec la largeur du panneau avant de passer sur deux lignes (11,5 px au minimum).
2. Barre « Affichage » (partie 3) — **fait et validé le 1er janvier 2027**
   - Entre pH et conductimétrie, la vue en cours est gardée ; la vue d'ouverture ne revient qu'en passant par la couleur, ou en lançant un test.
   - Bécher agrandi seul, en couleur : centré dans la zone.
3. Encadré Burette (partie 4), outils et affichage des graphes (parties 5 et 5 bis) — **fait et validé le 1er janvier 2027**
   - « Annuler » reste proposé 15 secondes, ou jusqu'au versement suivant (`_changerReglage`, `annulerChangement`). Sans courbe affichée, le message est « Titrage remis à zéro ». Le bouton « Remise à zéro » ne le propose pas.
   - Outils : en barre si leurs noms tiennent, sinon dans le menu « Outils ▾ » (`_rangerTete`).
   - Droites et tangentes se corrigent par leurs points, avec le même code (`_poignees`).
   - Encadré Burette resserré à la demande de l'auteur : 215 px de large, complet avec la légende pour toutes les réactions, de 1920 × 950 à 900 × 600. Indication raccourcie en « Appuyer sur le robinet pour verser. »
4. Agencement selon la fenêtre et écran tactile (parties 7 et 7 bis) — **fait et validé le 1er janvier 2027**
   - Seuils (fin de `style.css`) : montage au-dessus de la zone centrale à 1033 px de large et moins si la hauteur dépasse 700 px ; tout empilé à 500 px et moins ; affichage resserré à 700 px de haut et moins.
   - Panneau : languette étroite (14 px) à une flèche, sans texte (`#btn-panneau`), au bout de la barre « Affichage » et accolée au panneau. Onglet Titrage seulement : dans Principe, tout se fait depuis le panneau, qui reste visible. Écartés par l'auteur : la poignée à mi-hauteur, qui débordait sur le graphe, le bouton au bout des onglets, le bouton nommé « Réglages ». Absente sur téléphone vertical.
   - Panneau sans vide sous le dernier bouton et resserré à 640 px de haut et moins : la barre de défilement n'apparaît que vers 500 à 560 px de haut.
   - Téléphone vertical : montage sur toute la largeur, encadré à droite du tube comme sur grand écran (demande de l'auteur : le montage était minuscule). Le graphe vient dessous ; en faisant défiler, robinet, bécher, appareil et graphe se voient ensemble.
   - Un graphe garde au moins 170 px de haut et des graduations de 12 px ; en dessous, la zone défile.
   - Au doigt : toucher vise l'endroit touché, glisser vise 40 px au-dessus du doigt.
   - Reste connu : la légende des espèces défile encore dans l'encadré sur téléphone horizontal (844 × 390), et un peu à 1000 × 450.
   - Pour l'étape 5 : sur téléphone vertical, les colonnes du tableau de l'onglet Principe sont trop étroites, les mots y sont coupés.
   - Textes nouveaux à traduire : « Réduire le panneau », « Rouvrir le panneau », « Deux doigts : zoom ».
   - À essayer par l'auteur sur une vraie tablette : essayé seulement avec des gestes simulés dans Chrome.
4 bis. Graphes redessinés, à la demande de l'auteur — **fait, à valider**
   - Deux graphes côte à côte dès que la zone fait 850 px de large, sinon l'un sous l'autre (CSS seul, `flex-wrap`).
   - Bécher agrandi calé à gauche ; le graphe prend toute la largeur restante (`--gx`, `--gbas`). Zone trop basse pour deux graphes : elle défile.
   - Un seul cadre fin, fond blanc, quadrillage clair. Écriture de 13 à 17 px selon la fenêtre, et non plus selon le graphe.
   - Ligne de titre au-dessus du tracé (`.graphe-tete`) : grandeur et unité, puis outils ou légende ; menu si la ligne est trop étroite (`_rangerTete`).
   - Légende : noms cliquables, rôle de l'espèce au survol ; classement réactifs, produits, spectatrices dans le menu.
   - Pas de trait vertical commun (écarté par l'auteur) : le point lu est mis en avant, comme dans champ uniforme, et les points du même volume aussi sur l'autre graphe (`_drawPointsLies`).
   - Les trois graphes partagent le même dessin (`_cadreGraphe`, `_drawGrille`, `_drawAxes`).
   - Textes nouveaux à traduire : « Réactif », « Produit », « Espèce spectatrice ». Images de l'aide à refaire.
   - Reste connu : vers 510 px de large (fenêtre haute), l'encadré Burette touche le bouton de l'indicateur et l'appareil.
5. Onglet Principe (partie 6) — **fait, à valider**
   - Panneau : Réaction, Actions (avancement, en gros bouton sur deux lignes, et RAZ à côté ; vitesse d'animation), Quantité (« Au hasard » et « Cacher » / « Montrer » côte à côte, comme dans Titrage), Options (toujours dépliée : comparaison en trois boutons, coefficients 1), Mode Test. Nom de la réaction écrit en entier, sur deux lignes au besoin.
   - Tableau : colonne de gauche proportionnelle à la largeur ; sur tableau étroit, réactifs élargis, case des molécules plus haute et molécules plus serrées. « = 4 mol » ne se coupe jamais.
   - Mode Test de Principe : score au-dessus de l'équation (il s'écrivait par-dessus) ; question sur toute la largeur sur téléphone vertical.
   - « Valider » avec une réponse vide ne bloque plus la question (corrigé à l'étape 6). Reste connu : téléphone horizontal : formules longues, la quantité passe sous son nom.
   - Étape 8 : textes à traduire « Brute », « Avec coefficients » ; « Comparaison brute » et « Comparaison avec coeff. stœch. » ne servent plus ; fiche d'aide « Comparaison des quantités » (elle décrit les trois clics) et images de l'onglet à refaire.
6. Mode Test du titrage (partie 7 ter) — **fait, à valider**
   - Tableau, courbe lisse et correction des points dans un fichier à part, `js/mesures.js` ; les outils des graphes y prennent leurs points dès que `modeEleve()` est vrai.
   - Essayé de 1920 × 950 à 360 × 640 : aucun texte coupé. Le tableau prend la hauteur libre du panneau et défile seul.
   - Droites et Tangentes ne s'utilisent pas en même temps : allumer l'une éteint l'autre.
   - Reste connu : sur téléphone vertical, le tableau est sous le montage et le graphe ; il faut défiler entre la lecture et la saisie. Une fenêtre très basse (moins de 500 px) fait défiler la préparation et le panneau.
   - Étape 8 : textes à traduire de la préparation, du panneau du test et des messages ; `nomTitree` dans `data.js` ; fiche d'aide « Mode Test » (`test-t`) et ses images à refaire (`aide/captures.py` cite l'ancienne fenêtre Résultats).
7. Vérification complète (partie 10) — **faite le 1er janvier 2027, sauf l'anglais (étape 8)**
   - Essayé dans Chrome, aux onze tailles de la partie 10 : les trois suivis avec toutes les combinaisons de la barre « Affichage » (40 par taille), les quatre tests du titrage et celui de Principe du début à la fin, « Annuler » après six sortes de réglage dans chaque suivi, le redimensionnement en plein titrage. Principe avec toutes les réactions. Gestes tactiles simulés en 1024 × 768 et 390 × 844.
   - Corrigé : avec les deux graphes et le bécher agrandi allumés ensemble, les graphes tombaient à 86 px de haut ; la zone défile maintenant. Cases de saisie du test en 16 px sur téléphone (sinon l'iPhone zoome).
   - Reste connu : téléphone horizontal (844 × 390), la légende des espèces défile dans l'encadré Burette et la quantité passe sous son nom pour trois réactions de Principe. Avertissement « ResizeObserver loop » vu une seule fois au redimensionnement, sans effet, non reproduit.
   - À essayer par l'auteur : vraie tablette, si possible un iPad.
8. **Tout à la fin, ensemble, une fois les modifications validées** : aide et ses images, notions à explorer, page anglaise, `ARCHITECTURE.md`, `CONTEXTE_PROJET.md`, plan du site, aperçu de l'accueil
   - 8.1 Gras de la solution titrante — **fait, confirmé par l'auteur**
   - 8.2 Aide : fiches réécrites et toutes les images refaites (`aide-captures.js`) — **fait, à valider**. Nouvelles fiches « Affichage » et « Mesures et réponses du test ». L'aide ne dit ni d'ajouter de l'eau quand la sonde est à sec, ni à quel volume s'arrête le vidage automatique quand la concentration est cachée : les élèves peuvent l'ouvrir pendant un test.
   - 8.3 Notions : réglages conservés, textes accordés à la barre « Affichage », note des 5 mL retirée — **fait, à valider**
   - Bouton « Mode Test » renommé **« Se tester »** dans les deux onglets, ainsi que les fenêtres et les fiches d'aide (demande de l'auteur). À porter ensuite aux autres pages du site.
   - 8.4 Anglais : 130 textes traduits, 80 textes inutiles retirés, page et images d'aide refaites — **fait, à valider**. Vérifié aux onze tailles (affichages, tests des deux onglets, « Annuler »). « Se tester » = *Test yourself*, « Quitter le test » = *Leave the test*, « Modéliser la courbe » = *Theoretical curve*.
   - 8.5 Documents du site (`ARCHITECTURE.md`, `CONTEXTE_PROJET.md`, `sitemap.xml`) et aperçus de l'accueil, français et anglais — **fait, à valider**
   - 8.6 Publication, le 1er janvier 2027 — **fait**

Gras de la solution titrante : corrigé, il désigne l'espèce qui réagit (H₃O⁺, Ag⁺, Ba²⁺, confirmé par l'auteur), en français et dans les clés de `i18n/en.js`.

## 10. Vérifications

- Les trois suivis, chacun avec toutes les combinaisons de la barre « Afficher ».
- Les modes Test des deux onglets, entrée et sortie.
- Mode Test : tableau incomplet, valeur fausse, volumes en désordre ou en double, moins de trois points, les quatre outils sur les deux graphes.
- Tailles : 1920 × 950, 1440 × 780, 1366 × 650, 1280 × 560, 1024 × 700, 960 × 950, 900 × 600, 800 × 900, 768 × 1024, 375 × 700 et téléphone horizontal.
- À chaque taille : aucun recouvrement, aucun nom coupé, encadré Burette complet avec la légende, zone centrale lisible.
- Changement de taille en plein titrage : rien ne s'efface.
- Annuler après un changement de réglage : réglages et courbe retrouvés.
- Au doigt : robinet, droites, tangentes, zoom des graphes.
- À la fin, les mêmes largeurs en anglais ; console sans erreur.

## 11. Précautions techniques

- **Identifiants** : les garder autant que possible. L'aide (`js/aide-contenu.js`) et ses captures (`aide-captures.js`) pilotent la page par ces identifiants et par des fonctions comme `onTypeTitrageChange`, `cycleComparaison`, `toggleZoomBecher`, `toggleCacherTitreTitrage`.
- **Sections** : les notions et les captures citent « Options » et « Paramètres » ; à reprendre à l'étape 8. Ne jamais changer l'`id` d'une notion.
- **Encadré Burette** : placé par calcul d'après le dessin (`_updateBuretteBoxPosition`), à revoir pour les dispositions empilées.
- **Annuler** : sauvegarder les réglages, le volume versé, l'indicateur, l'amidon et les points des courbes.
- **Zone centrale** : paliers réglés en CSS sur sa propre largeur (container queries).
- **Graphes** : hauteur minimale de 380 px imposée par le CSS, à assouplir ; `_updateGraphBtnsSize` coupe les noms, à remplacer par le passage au menu « Outils ▾ ».
- **Page anglaise** : `en/titration/` est fabriquée, ne jamais la modifier à la main. Tout nouveau texte passe par `trad()`.
- **Pages indépendantes** : copier dans la page plutôt que modifier un fichier partagé.
- `git fetch` avant de commencer.

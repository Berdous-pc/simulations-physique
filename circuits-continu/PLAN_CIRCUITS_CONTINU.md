# Plan — page « Circuits électriques en continu » (niveau lycée)

> Document de planification. À relire avant chaque palier ; à fondre dans
> `ARCHITECTURE.md` une fois la page terminée.
>
> **État au 19 décembre 2026** : plan rédigé, aucun code. Prochaine étape : palier 1.
>
> Page sœur, plus simple, de la page « Circuits RLC » (niveau CPGE, branche locale
> `circuits-rlc`, dossier `circuits/`, en pause). Elle en reprend le moteur, la
> signature et la lecture des valeurs, **par copie** (règle du site : aucun fichier
> commun entre deux pages), et laisse de côté tout ce qui sert au régime sinusoïdal.

---

## 0. Décisions prises

| Sujet | Décision |
|---|---|
| Emplacement | Dossier `circuits-continu/` (nom provisoire, §12), arborescence standard du site. Travail dans la branche locale `circuits-continu` : un push sur `main` déploie le site |
| Niveau | **Seconde** (programme : lois de l'électricité, dipôles, caractéristiques) ; utilisable aussi au collège et en Première |
| Cœur de la page | Un **éditeur de petits circuits** : on pose des dipôles sur une grille, on les relie par des fils, et le circuit est calculé en direct |
| Régime | Générateurs **continus** uniquement. Le **régime transitoire des condensateurs est modélisé** (charge, décharge, flash d'une lampe) |
| Temps | **Temps réel, toujours, sans ralenti**, quelle que soit la constante de temps. Un transitoire plus court qu'une image à l'écran apparaît comme instantané : c'est ce qu'on verrait en TP |
| Composants | Résistance, lampe, interrupteur, générateur idéal, pile (f.é.m. + résistance interne), condensateur, diode, DEL, ampèremètre, voltmètre, fil |
| Appareils de mesure | **Vrais dipôles** placés dans le circuit (en série ou en dérivation, bornes COM / A ou COM / V), et non des sondes accrochées à un composant comme dans la page RLC : savoir les brancher fait partie de la leçon |
| Graphisme | **Sobre** : schéma normalisé, lampes qui éclairent, DEL qui s'allument, afficheurs des appareils. Pas d'électrons animés, pas de graphe, pas de mosaïque de vues |
| Import / export | Signature texte lisible (même esprit que la page RLC) : copier-coller, fichier `.txt`. Préréglages au même format |
| Reporté (second temps) | **Illustration des lois des nœuds et des mailles** (nœuds nommés, sommes de courants, mailles parcourues), caractéristique I(U) d'un dipôle (§11) |
| Hors périmètre | Bobine, générateur alternatif, GBF, oscilloscope, régime sinusoïdal |

---

## 1. Ordres de grandeur et bornes

| Composant | Valeur par défaut | Bornes acceptées | Remarque |
|---|---|---|---|
| Résistance | 100 Ω | 0 à 10 MΩ | 0 Ω accepté (équivaut à un fil) |
| Lampe | 6 V – 0,1 A (R = 60 Ω, P_nom = 0,6 W) | liste de lampes usuelles (§3.2) | Grillée au-delà de ~1,5 × P_nom |
| Générateur idéal | 6 V | 0 à 30 V | Pas de résistance interne |
| Pile | 4,5 V, r = 1,5 Ω | E de 0 à 30 V, r de 0 à 100 Ω | Préréglages 1,5 V / 4,5 V / 9 V |
| Condensateur | 1000 µF | 1 nF à 1 F | Avec 1 kΩ, τ = 1 s : la charge se voit à l'œil |
| Diode | seuil 0,6 V | seuil 0 à 1 V | |
| DEL | rouge | rouge 1,8 V, jaune 2,0 V, verte 2,1 V, bleue 3,0 V, blanche 3,1 V | Grillée au-delà de ~40 mA |
| Ampèremètre | — | — | Résistance 0 (idéal) |
| Voltmètre | — | — | Résistance 10 MΩ |

---

## 2. Moteur de calcul (`moteur.js`)

### 2.1 Repris de la page RLC (copie de `circuits/js/moteur.js`)

- **Analyse nodale modifiée** sous forme G·x + C·x' = b, factorisation LU avec pivot partiel et cache, conductance de garde 10⁻¹² S de chaque nœud vers la masse, contact fermé = 10⁶ S.
- **Des positions aux nœuds** (`construireNetlist`) : union-find sur les points de grille reliés par des fils ; les interrupteurs ne fusionnent pas les nœuds (basculer ne renumérote rien) ; liste des composants isolés.
- **Intégration TR-BDF2** (L-stable, second ordre, aucune oscillation numérique) et redémarrage par 10 pas d'Euler implicite après chaque discontinuité (bascule, modification, changement d'état d'une diode).
- **Continuité de u_C** à tout changement de topologie : c'est la variable d'état, jamais recalculée.
- Le moteur ne connaît ni le DOM ni le dessin : il se teste seul dans le banc headless.

### 2.2 Retiré

Bobine, formes du GBF (sinus, créneau, triangle) et fronts, régime sinusoïdal complexe, ralenti. L'inverseur est retiré sauf s'il est retenu (§12). Le calcul des pôles est **gardé**, mais seulement pour choisir le pas (§2.4).

### 2.3 Nouveaux timbres

| Dipôle | Modèle dans la MNA |
|---|---|
| Lampe | Conductance 1/R (R = U_nom / I_nom), constante |
| Pile | Source de tension E en série avec r : une inconnue de courant, comme le générateur, avec −r sur la diagonale de sa ligne (même écriture que la résistance interne de la bobine dans la page RLC : pas de nœud interne) |
| Ampèremètre | Source de tension nulle : son courant est une inconnue, donc **lu exactement**, sans résistance fictive |
| Voltmètre | Conductance 10⁻⁷ S (10 MΩ) |
| Diode, DEL | **Modèle à seuil, par morceaux** : bloquée = conductance de garde seule ; passante = source de seuil U_s en série avec une petite résistance (1 Ω pour une diode, 10 Ω pour une DEL) |

### 2.4 Pas de temps en temps réel (sans ralenti)

- À chaque image, le moteur avance du temps réellement écoulé (`dt` de `requestAnimationFrame`, plafonné à 0,1 s pour un onglet qui reprend la main).
- Pas idéal : τ_min / 50, où τ_min est la plus petite constante de temps tirée des pôles du circuit (dans l'état actuel des diodes).
- **Plafond de pas par image** (de l'ordre de 200) : si τ_min est trop court, on prend des pas plus grands que τ_min. TR-BDF2 étant L-stable, un pas trop grand **amortit** le mode rapide au lieu de le faire diverger : le transitoire est alors fini en une image, ce qui est exactement ce que l'œil verrait. Le régime établi reste exact.
- Circuit sans condensateur : aucun état, chaque image donne directement le régime établi.

### 2.5 Diodes : choix de l'état à chaque pas

1. On résout le pas avec l'état courant de chaque diode.
2. On vérifie la cohérence : diode bloquée avec une tension > U_s → à passer passante ; diode passante avec un courant < 0 → à passer bloquée.
3. S'il y a un changement, on refait le pas avec les nouveaux états (discontinuité : micro-pas d'Euler).
4. Au plus 10 essais par pas ; au-delà (cas pathologique d'états qui alternent), on garde le dernier état et on lève le drapeau `nonConvergence` (message discret, testé au banc).

Les factorisations sont gardées **par combinaison d'états** des diodes : avec quelques diodes, il n'y en a que quelques-unes.

### 2.6 Circuits particuliers

| Cas | Traitement |
|---|---|
| Générateur **idéal** court-circuité (fil, interrupteur fermé, ampèremètre, résistance nulle) | Pas de calcul possible : la branche fautive est dessinée en rouge, message « Court-circuit du générateur G1 », les autres afficheurs passent à « — ». Pas de refus de la modification : l'élève voit le court-circuit et le corrige |
| **Pile** court-circuitée | Calculée (I = E/r) ; avertissement « Court-circuit : la pile s'use très vite » au-delà d'un courant seuil |
| Lampe ou DEL court-circuitée par un fil | Calcul normal : elle s'éteint. C'est une situation à montrer |
| Générateurs idéaux en parallèle, de f.é.m. différentes | Même traitement que le court-circuit (boucle de sources) |
| Condensateur directement aux bornes d'un générateur idéal | Accepté (charge instantanée) ; le pic de courant n'est pas affiché à l'ampèremètre (on montre la valeur après le pas) |
| Voltmètre en série | Calcul normal : courant quasi nul, lampes éteintes, le voltmètre affiche à peu près E |
| Ampèremètre en dérivation sur un dipôle | Calcul normal : le dipôle est court-circuité |
| Morceau isolé, composant à une borne libre | Conductance de garde ; composants pendants **grisés**, sans message (le circuit est souvent incomplet pendant la construction) |
| Lampe ou DEL au-delà de son seuil de destruction | État **grillé** : dessin noirci, circuit ouvert, jusqu'à un clic « Remplacer » dans sa bulle |

### 2.7 Conservation de la charge

- La charge de chaque condensateur est **gardée quand on modifie le circuit** (associée à son identifiant) : on peut charger un condensateur, le débrancher, le rebrancher ailleurs.
- Un condensateur supprimé perd sa charge ; un condensateur posé arrive déchargé.
- Bouton **Décharger** dans la bulle de chaque condensateur, et **Tout décharger** dans le panneau.

---

## 3. Vue Schéma (`schema.js`)

### 3.1 Principes

- Dessin dans un **repère virtuel** ramené au canvas par une homothétie unique, comme `condensateur/` : ce qui ne se chevauche pas à la taille de référence ne se chevauche à aucune taille.
- **Grille** : chaque dipôle occupe un segment de 2 pas, horizontal ou vertical ; les fils sont des segments alignés de longueur quelconque ; pas de diagonales. Jonctions marquées par un point.
- Symboles normalisés (norme européenne), étiquettes (R1, L1…) et valeurs à côté du symbole, masquables.
- Couleurs de la charte du site ; fond `#fdf8f0`.
- **Calque fixe en cache** : fils, symboles et étiquettes rendus dans un canvas hors écran, recopié à chaque image ; seuls lampes, DEL, afficheurs et flèches sont redessinés.

### 3.2 Dipôles

| Dipôle | Dessin et animation |
|---|---|
| Lampe | Cercle à croix ; **halo jaune d'intensité ∝ P/P_nom** (dégradé radial, **sans `ctx.filter`**, ignoré par Safari) ; grillée : filament noirci. Choix dans la bulle : 6 V – 0,1 A, 6 V – 0,3 A, 12 V – 0,1 A, 3,5 V – 0,2 A… |
| DEL | Triangle-barre et deux flèches ; s'allume dans sa couleur quand elle conduit, éclat ∝ courant |
| Diode | Triangle-barre ; rien d'animé |
| Résistance | Rectangle |
| Condensateur | Deux armatures ; signes + / − d'opacité ∝ |q| / q_max, sur l'armature qui convient |
| Générateur, pile | Symboles normalisés, borne + repérée |
| Interrupteur | Ouvert / fermé ; **un clic le bascule**, à tout moment |
| Ampèremètre, voltmètre | Cercle « A » ou « V », bornes **COM** et **A / V** repérées ; **afficheur numérique** accolé (3 chiffres significatifs, signe compris : brancher à l'envers donne une valeur négative, comme en TP) |

### 3.3 Options d'affichage (panneau)

- Valeurs des composants (affichées par défaut).
- Noms des composants (affichés par défaut).
- **Sens conventionnel du courant** : petites flèches sur les fils, de taille fixe (masqué par défaut).

---

## 4. Éditeur (`editeur.js`)

La partie la plus lourde de la page, et celle dont dépend son intérêt : elle doit être utilisable **au vidéoprojecteur, à la souris et au doigt**.

### 4.1 Toujours actif

- **Pas de mode « Modifier » séparé** (écart volontaire avec la page RLC) : le circuit reste calculé pendant qu'on le construit. Poser le dernier fil allume la lampe, en direct.
- Un circuit **verrouillé** (option de la signature) ne se modifie pas : seuls les interrupteurs se basculent et les valeurs se règlent. Sert à donner un circuit « à étudier ».

### 4.2 Gestes

| Action | Geste |
|---|---|
| Poser un dipôle | Glisser depuis la **palette** (bande sur le bord du schéma, gros boutons à icône) jusqu'à la grille ; ou clic sur la palette puis clic sur la grille. Aimantation sur la grille |
| Tracer un fil | Cliquer-glisser d'un point de grille à un autre ; **coude automatique** (un segment horizontal puis un vertical) ; ou clics successifs de point en point, Échap pour finir |
| Sélectionner | Clic sur un dipôle ou un fil |
| Déplacer | Glisser un dipôle sélectionné ; **les fils qui lui sont reliés le suivent** (leur extrémité se déplace, un coude est ajouté si besoin) |
| Pivoter | Touche R ou bouton de la bulle |
| Supprimer | Touche Suppr ou bouton de la bulle |
| Régler | Bulle au clic (§4.3) |
| Annuler / refaire | Ctrl+Z / Ctrl+Y et deux boutons ; pile d'états dont chaque état est une signature |

- Pointeur unifié (`pointer*`) : souris et tactile.
- Grille de 24 × 16 points environ, à confirmer à la maquette (§10, palier 2) ; zoom et défilement si elle ne tient pas sur petit écran (§12).

### 4.3 Bulle de réglage

Reprise de la maquette RLC : elle s'ouvre à côté du composant cliqué.

- **Champ de saisie** (`4,7k`, `1000µ`, `1 mF`, `220 Ω`) appliqué à Entrée ou en quittant le champ, réaffiché normalisé, encadré en rouge si illisible ou hors bornes ; flèches haut / bas pour un petit pas.
- **Curseur** en complément pour E du générateur et R (explorer en continu).
- Choix propres au composant : modèle de lampe, couleur de DEL, Décharger (condensateur), Remplacer (lampe ou DEL grillée).
- Boutons **Pivoter** et **Supprimer**.
- Une seule fonction de lecture des valeurs (`lireValeur()` de la page RLC), partagée avec la signature.

---

## 5. Signature, import et export (`signature.js`)

### 5.1 Format lisible

```
CIRCUIT v1
# Charge d'un condensateur à travers une lampe
PILE   0,4 0,2  4,5V r=1,5      ← borne a (−), borne b (+)
K      0,2 0,0  ouvert          ← interrupteur
LAMPE  0,0 2,0  6V 0,1A
W      2,0 4,0
C      4,0 4,2  1000µ
W      4,2 4,4
A      4,4 2,4                  ← ampèremètre : borne a = COM, borne b = A
W      2,4 0,4
V      4,0 6,0                  ← voltmètre : a = COM, b = V
W      6,0 6,2
W      6,2 4,2
VERROU
```

- Une ligne par élément : type, bornes, valeur(s). Mots-clés de type : `R`, `LAMPE`, `K`, `G` (générateur idéal), `PILE`, `C`, `D`, `DEL` (suivi de la couleur), `A`, `V`, `W` (fil), `M` (masse, facultative). Identifiants attribués dans l'ordre d'apparition par type (R1, L1, C1, D1, DEL1, A1, V1…).
- Orientation : borne b = + pour un générateur ou une pile ; a = anode, b = cathode pour une diode ; a = COM pour un appareil de mesure.
- La **charge des condensateurs n'est pas écrite** : un circuit importé arrive déchargé (à rediscuter si le besoin apparaît, §12).
- `#` pour un commentaire ; lignes vides ignorées ; majuscules et minuscules indifférentes pour les mots-clés seulement (`m` milli ≠ `M` méga).

### 5.2 Moyens d'échange

| Moyen | Mise en œuvre |
|---|---|
| Copier | `navigator.clipboard.writeText` ; **repli** : texte affiché et présélectionné (Ctrl+C) si le navigateur refuse, notamment en `file://` |
| Coller | Zone de texte + bouton « Charger » (pas de lecture du presse-papiers, qui demande une autorisation) |
| Fichier | Enregistrer un `.txt` (Blob + lien `download`) ; ouvrir par `<input type="file">`. Fonctionne hors ligne |
| Lien (facultatif) | Forme compacte sur une ligne dans le `#hash` (§10.1) |

### 5.3 Validation à l'import

- Texte **non fiable** : lecture ligne par ligne, aucune évaluation de code.
- Message précis : « ligne 3 : valeur illisible (« 10x ») », « ligne 5 : type inconnu « Z » ».
- **Tout ou rien** : un circuit invalide ne remplace jamais le circuit affiché.
- Limites : 40 dipôles, 150 fils, grille de 40 × 30.

### 5.4 Préréglages (`prereglages.js`)

Signatures, au même format que les circuits de l'élève (l'import est ainsi testé en permanence) :

- Circuit vide (avec un générateur).
- Lampe et interrupteur.
- Deux lampes en série ; deux lampes en dérivation.
- Lampe court-circuitée par un fil.
- Mesure d'intensité (ampèremètres dans les branches d'une dérivation) ; mesure de tensions (voltmètres).
- DEL avec sa résistance de protection ; DEL sans résistance (elle grille).
- Diode dans les deux sens.
- Charge d'un condensateur à travers une lampe (flash) ; charge puis décharge dans une lampe (deux interrupteurs).

---

## 6. Panneau de droite

Structure canonique du site (`CONTEXTE_PROJET.md` §5), sans onglets principaux :

| Section | Contenu | Repliable |
|---|---|---|
| `.panel-title` | « Circuits électriques » | — |
| Contrôles | Pause / Reprendre (pour lire les afficheurs pendant un transitoire), Tout décharger, Annuler / Refaire | non |
| Circuit | Préréglages (liste), Nouveau circuit, Copier, Coller, Enregistrer, Ouvrir, Verrouiller | oui |
| Affichage | Valeurs, noms, sens du courant | oui |
| Informations | **Mode d'emploi** court, une ligne par geste et par section (expliquer la page, pas la physique) ; une ligne **Modèle** pour les choix assumés (lampe à résistance constante, diode à seuil, appareils idéaux) | — |

Les valeurs des composants ne sont pas dans le panneau : elles se règlent dans la bulle (§4.3).

---

## 7. Boucle d'animation et performance

- **Une seule boucle** `requestAnimationFrame` ; le moteur avance du temps réel écoulé (§2.4).
- Redessin seulement si quelque chose a changé (transitoire en cours, édition, bascule) ; circuit au repos sans condensateur en charge : rien n'est redessiné.
- Boucle suspendue quand l'onglet du navigateur est caché (`visibilitychange`).
- Moteur : tableaux typés réutilisés, aucune allocation dans la boucle (repris de la page RLC).

---

## 8. Responsivité

- Pattern de hauteur du site (`100vh` + repli `100dvh`, `overflow: hidden`), tailles en `clamp()`, `devicePixelRatio` dans `resize()`.
- Palette et boutons assez grands pour le vidéoprojecteur et le doigt.
- Vérifiée de 1024×768 à 1920×1080.

---

## 9. Validation (banc Chrome headless + Python d'Anaconda)

Runs **courts et ciblés** (quelques tests rapides par palier). Banc `circuits-continu/tests/tests.html` + `tests.js`, ouvrable aussi en double-clic, sur le modèle de celui de la page RLC.

| Test | Attendu |
|---|---|
| Lecture des valeurs | écritures usuelles lues, erreurs refusées, m ≠ M |
| Circuits résistifs | série et dérivation : courants et tensions exacts à 10⁻⁹ ; loi des nœuds à chaque nœud |
| Pile | U = E − r·I ; court-circuit I = E/r et avertissement |
| Court-circuit d'un générateur idéal | détecté (fil, interrupteur, ampèremètre, résistance nulle), aucun NaN |
| Appareils | ampèremètre exact ; voltmètre en série : lampe éteinte, lecture ≈ E ; lecture négative si inversé |
| Charge RC | u_C(t) = E(1 − e^(−t/RC)) à 10⁻³ |
| Décharge dans une lampe | décroissance exponentielle de τ = R_lampe·C |
| Conservation de la charge | condensateur chargé, isolé puis recâblé : u_C inchangée |
| Temps réel, τ très court | 1 nF et 100 Ω : au plus ~200 pas par image, régime établi exact, aucune oscillation |
| Indépendance au découpage | même u_C(t) pour des images de 16 ms et de 33 ms (à la précision du pas) |
| Diode | passante dans un sens (U = U_s), bloquée dans l'autre ; seuil exact |
| DEL | sans résistance de protection : grillée ; avec : allumée, courant attendu |
| Diode + condensateur | charge à travers la diode, pas de décharge en sens inverse |
| Plusieurs diodes | convergence des états en moins de 10 essais sur les préréglages |
| Lampe grillée | au-delà du seuil de puissance : circuit ouvert |
| Signature | aller-retour de tous les préréglages ; erreurs signalées à la bonne ligne ; tout ou rien |

---

## 10. Fichiers et deep-linking

```
circuits-continu/
├── index.html
├── ARCHITECTURE.md          ← à la fin
├── PLAN_CIRCUITS_CONTINU.md ← ce fichier
├── css/style.css
├── tests/tests.html, tests.js
└── js/
    ├── sim.js               ← état global, lireValeur, fmtValeur (repris de la page RLC)
    ├── moteur.js            ← MNA, TR-BDF2, diodes, court-circuits (repris et allégé)
    ├── signature.js         ← lecture, écriture, validation (repris et adapté)
    ├── prereglages.js
    ├── schema.js            ← dessin du circuit, lampes, DEL, afficheurs
    ├── editeur.js           ← palette, fils, sélection, déplacement, bulle, annuler
    ├── ui.js                ← panneau, boucle d'animation, deep-linking (chargé en dernier)
    └── sections-repliables.js
```

Ordre de chargement : `sim.js` → `moteur.js` → `signature.js` → `prereglages.js` → `schema.js` → `editeur.js` → `ui.js` → `sections-repliables.js`.

### 10.1 Deep-linking

`#p=<préréglage>` ou `#c=<forme compacte>`, lu au chargement et mis à jour par `history.replaceState` au changement de préréglage. Par défaut : `#p=lampe-interrupteur`. Sert aux cartes de la page d'accueil.

---

## 11. Paliers

1. **Moteur et signature** (sans interface) : copie allégée du moteur RLC, nouveaux timbres (lampe, pile, appareils, diodes à seuil), temps réel avec plafond de pas, court-circuits, conservation de la charge ; signature adaptée ; préréglages ; banc du §9.
2. **Schéma et éditeur, sans physique** : squelette de la page (grille, panneau canonique), dessin des symboles, palette, pose, fils, sélection, déplacement, rotation, suppression, bulle, annuler / refaire. **Essayé par l'auteur sur son écran et au vidéoprojecteur** avant d'aller plus loin : c'est l'ergonomie de l'éditeur qui fait la page.
3. **Branchement du moteur** : calcul en direct, boucle temps réel, lampes et DEL qui éclairent, afficheurs, interrupteurs au clic, grisé des composants isolés, court-circuits dessinés, grillage, Décharger. **Page montrable en classe.**
4. **Import / export** : copier (avec repli), coller, enregistrer et ouvrir un `.txt`, verrou, lien.
5. **Intégration** : bandeau Informations en mode d'emploi, option sens du courant, responsivité, `ARCHITECTURE.md`, carte d'accueil (thème Électricité, niveau Seconde), aperçu `.jpg`, `meta description`, `h1`, GoatCounter, sitemap, §8 et §9 de `CONTEXTE_PROJET.md`.

**Second temps** (après la mise en ligne) :

6. **Loi des nœuds** : nœuds nommés (A, B, C…, renommables), clic sur un nœud → courants qui arrivent et qui partent, et leur somme.
7. **Loi des mailles** : clic successif sur des nœuds pour parcourir une maille → « U_AB + U_BC + U_CA = 0 » avec les valeurs ; liste automatique des mailles en option.
8. Éventuellement : **caractéristique I(U)** d'un dipôle (générateur balayé, un petit graphe).

Chaque palier se termine par un commit sur la branche `circuits-continu`.

---

## 12. Points encore ouverts

- **Nom du dossier** : `circuits-continu/` provisoire ; autres pistes `electricite/`, `circuits-electriques/`.
- **Inverseur** (commutateur à deux positions) : non demandé, mais il rend la charge puis la décharge d'un condensateur plus simple qu'avec deux interrupteurs ; déjà géré par le moteur RLC.
- **Lampe à résistance variable** (filament plus résistant à chaud) : plus réaliste, mais non linéaire ; la résistance constante suffit au lycée.
- **Condensateur électrochimique polarisé** (claque s'il est branché à l'envers) : intéressant mais à décider.
- **Charge des condensateurs dans la signature** : utile pour donner un condensateur « déjà chargé » à étudier.
- **Chronomètre** affichant le temps écoulé depuis la dernière manœuvre, pour mesurer τ à la main.
- **Taille de la grille** et zoom sur petit écran.
- **Tactile** : gestes de l'éditeur au doigt sur tablette, à essayer dès le palier 2.

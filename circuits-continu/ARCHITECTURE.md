# Architecture — page « Circuits électriques » (courant continu, niveau lycée)

> Ancien plan de la page (`PLAN_CIRCUITS_CONTINU.md`), devenu son document d'architecture
> à la mise en ligne : les décisions, le modèle, les fichiers et l'historique des paliers.
>
> **État au 20 décembre 2026** : **paliers 1 à 5 faits**, page en ligne (`circuits-continu/`,
> carte « Circuits électriques » de la page d'accueil, thème Électricité, Seconde).
> Banc `circuits-continu/tests/tests.html`, 40 tests sur 40 (§9). Suite prévue : lois des
> nœuds et des mailles (paliers 6 et 7, §11).
>
> Page sœur, plus simple, de la page « Circuits RLC » (niveau CPGE, branche locale
> `circuits-rlc`, dossier `circuits/`, en pause). **L'éditeur doit servir aux deux
> pages** (décision du 19 décembre) : tout ce dont il dépend est dans un socle commun
> `editeur-circuits/` (§10). Le moteur, lui, reste propre à chaque page : celui-ci est
> une copie allégée du moteur RLC, sans ce qui sert au régime sinusoïdal.

---

## 0. Décisions prises

| Sujet | Décision |
|---|---|
| Emplacement | Dossier `circuits-continu/` (nom gardé le 20 décembre), arborescence standard du site. Travail dans la branche locale `circuits-continu` : un push sur `main` déploie le site |
| Éditeur commun | **Réutilisable par la page RLC** : modèle d'un circuit, catalogue des composants, signature, passage aux nœuds, puis (palier 2) dessin des symboles et éditeur, dans le dossier racine **`editeur-circuits/`**. Deuxième exception, après `libs/`, à la règle « aucun fichier commun entre deux pages » (notée dans `CONTEXTE_PROJET.md`). Scripts classiques, scope global, chemins relatifs `../editeur-circuits/js/…` : la page reste ouvrable en double-clic |
| Niveau | **Seconde** (programme : lois de l'électricité, dipôles, caractéristiques) ; utilisable aussi au collège et en Première |
| Cœur de la page | Un **éditeur de petits circuits** : on pose des dipôles sur une grille, on les relie par des fils, et le circuit est calculé en direct |
| Régime | Générateurs **continus** uniquement. Le **régime transitoire des condensateurs est modélisé** (charge, décharge, flash d'une lampe) |
| Temps | **Temps réel, toujours, sans ralenti**, quelle que soit la constante de temps. Un transitoire plus court qu'une image à l'écran apparaît comme instantané : c'est ce qu'on verrait en TP |
| Composants | Résistance, lampe, interrupteur, **inverseur** (retenu le 19 décembre), générateur idéal, pile (f.é.m. + résistance interne), condensateur, diode, DEL, ampèremètre, voltmètre, fil |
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
| Ampèremètre | — | — | Résistance 1 µΩ (idéal en pratique) |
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

Bobine, formes du GBF (sinus, créneau, triangle) et fronts, régime sinusoïdal complexe, ralenti, bilans d'énergie. L'inverseur est **gardé**. Le calcul des pôles est **gardé**, mais seulement pour choisir le pas (§2.4).

### 2.3 Nouveaux timbres

| Dipôle | Modèle dans la MNA |
|---|---|
| Lampe | Conductance 1/R (R = U_nom / I_nom), constante |
| Pile | Source de tension E en série avec r : une inconnue de courant, comme le générateur, avec r sur la diagonale de sa ligne (même écriture que la résistance interne de la bobine dans la page RLC : pas de nœud interne) |
| Ampèremètre | Conductance 10⁶ S (1 µΩ), comme un contact fermé. **Écart au plan initial** (source de tension nulle) : deux ampèremètres en parallèle, ou un ampèremètre court-circuité par un fil, rendaient le système singulier — erreurs d'élève courantes. Avec 1 µΩ, ils se calculent (le second lit 0) ; l'erreur de lecture est de 10⁻⁷ en relatif (mesuré) |
| Voltmètre | Conductance 10⁻⁷ S (10 MΩ) |
| Diode, DEL | **Modèle à seuil, par morceaux** : bloquée = conductance de garde seule ; passante = source de seuil U_s en série avec une petite résistance (1 Ω pour une diode, 10 Ω pour une DEL) |
| Moteur | Branche à courant inconnu : résistance r en série avec une **f.c.é.m. E' = k·ω**, remise dans b après chaque pas. Mécanique : J·dω/dt = k·i − f·ω − C_s (frottement visqueux implicite ; frottement sec C_s = 0,25 × couple nominal : en dessous de ce couple, il ne démarre pas, et il s'arrête). Tiré de U_nom et I_nom (à vide) : r = U_nom / (5·I_nom) (courant bloqué et de démarrage = 5·I_nom), 1,5 tour/s au nominal (vitesse affichée, lisible à l'écran), constante de temps mécanique 0,35 s. Bloqué (bulle) : ω = 0. Vitesse et angle gardés d'un moteur de calcul au suivant (`etatsMoteurs`, option `moteurs`) |
| Fusible | Conductance 20 S (0,05 Ω) ; échauffement ∫((i/I_cal)² − 1) dt (borné à 0) ; **fond** au-delà de 0,1 s (presque aussitôt à 3·I_cal, en 0,23 s à 1,5·I_cal, ~0,5 s à 1,1·I_cal) : circuit ouvert, comme une lampe grillée (`grillee`, Remplacer) |

### 2.4 Pas de temps en temps réel (sans ralenti)

- À chaque image, le moteur avance du temps réellement écoulé (`dt` de `requestAnimationFrame`) ; un retard de plus de 0,1 s (onglet qui reprend la main) est abandonné plutôt que rattrapé d'un bloc.
- Pas **fixe** h = τ_min / 50, où τ_min est la plus petite constante de temps tirée des pôles du circuit (dans l'état actuel des diodes), **borné entre 0,1 ms et 1 ms** : au plus ~170 pas par image à 60 images/s, et le résultat ne dépend pas du nombre d'images par seconde (vérifié : écart nul entre 16 et 33 ms par image).
- **Plafond de pas** : si τ_min est trop court, on prend des pas plus grands que τ_min. TR-BDF2 étant L-stable, un pas trop grand **amortit** le mode rapide au lieu de le faire diverger : le transitoire est alors fini en une image, ce qui est exactement ce que l'œil verrait. Le régime établi reste exact.
- Circuit sans condensateur : aucun état, chaque image donne directement le régime établi.
- **État à t = 0⁺** (création du moteur, Décharger) : un pas d'Euler de 1 ns met tout en place, condensateurs à leur tension donnée ; les afficheurs sont justes dès la première image, sans attendre un pas.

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

- La charge de chaque condensateur est **gardée quand on modifie le circuit** (associée à son identifiant) : on peut charger un condensateur, le débrancher, le rebrancher ailleurs. La page reconstruit le moteur à chaque modification avec `creerMoteur(circuit, { tensions: ancien.tensionsCondensateurs() })`.
- Le moteur part de la **charge de chaque nœud** (C·x), construite à partir des q = C·u : la charge est conservée même quand on relie des condensateurs de tensions différentes (deux condensateurs égaux à 6 V et 0 V reliés : 3 V chacun, vérifié).
- Un condensateur supprimé perd sa charge ; un condensateur posé arrive déchargé.
- Bouton **Décharger** dans la bulle de chaque condensateur, et **Tout décharger** dans le panneau.

---

## 3. Vue Schéma (`editeur-circuits/js/symboles.js` et `editeur.js`)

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
| Moteur | Cercle et lettre M, toujours droite ; bloqué : étiquette rouge « bloqué ». Choix dans la bulle : 6 V – 0,2 A, 3 V – 0,3 A, 4,5 V – 0,25 A, 12 V – 0,15 A ; Bloquer / Débloquer |
| Fusible | Rectangle traversé par le fil ; fondu : fil coupé et étiquette rouge « fondu ». Calibres usuels dans la bulle : 100 mA à 2 A |
| Diode | Triangle-barre ; rien d'animé |
| Résistance | Rectangle |
| Condensateur | Deux armatures ; signes + / − d'opacité ∝ |q| / q_max, sur l'armature qui convient |
| Générateur, pile | Symboles normalisés, borne + repérée |
| Interrupteur | Ouvert / fermé ; **un clic le bascule**, à tout moment |
| Ampèremètre, voltmètre | Cercle « A » ou « V », bornes **COM** et **A / V** repérées ; **afficheur numérique** accolé (3 chiffres significatifs, signe compris : brancher à l'envers donne une valeur négative, comme en TP) |

### 3.3 Options d'affichage (panneau)

- **Schéma / Montage** (décidé le 20 décembre) : deux boutons en tête de la section Affichage. La vue Montage dessine les composants comme sur la paillasse, en dessins vectoriels (pas de photos), sur les mêmes bornes que le schéma : même grille, mêmes gestes, même calcul. Voir §3.4.
- Valeurs des composants (affichées par défaut).
- Noms des composants (affichés par défaut).
- **Couleur des potentiels** (« Couleur des nœuds » jusqu'au 20 décembre, renommée : au sens du programme un nœud est un embranchement d'au moins trois conducteurs ; masquée par défaut) : une couleur par **potentiel lu sur le schéma** (choix B du 20 décembre, sans physique) : points reliés par des fils, ou à travers un conducteur parfait — interrupteur fermé, contact actif d'un inverseur, ampèremètre ; un groupe est coloré s'il a un fil ou touche au moins deux composants (bornes qui se touchent directement). Ce n'est donc pas le nœud au sens strict (la loi des nœuds, palier 6, gardera les vrais nœuds), ni le potentiel calculé (une lampe sans courant garde deux couleurs ; écarté pour ne pas voir les couleurs fusionner pendant un transitoire). La lame d'un interrupteur fermé prend la couleur commune. Détails : les fils de chaque nœud électrique, ses jonctions et les noms de ses points dans une couleur propre (8 couleurs distinctes du bleu de sélection, du rouge du court-circuit et du gris ; au-delà, elles reviennent). Une couleur suit son nœud pendant qu'on construit : chaque nœud reprend celle que portaient le plus de ses points (le plus grand choisit d'abord). Les pattes des composants prennent aussi la couleur du nœud de leur borne, le corps restant noir (`opt.pattes` de `dessinerSymbole`, lu par `_arrivees` ; trois pattes pour l'inverseur). Sans l'option, le nœud sélectionné et les noms restent en violet.
- **Sens du courant** (masqué par défaut, palier 5) : une flèche de taille fixe au milieu de chaque fil parcouru par plus de 0,1 mA, dans le sens conventionnel. Le moteur ne connaît que le courant des composants (un nœud n'a qu'un potentiel) : `courantsDesFils(circuit, courantDe)` (`netlist.js`) le retrouve dans les fils par la loi des nœuds, sur un arbre couvrant de chaque nœud (des fils qui ferment une boucle entre eux, au courant indéterminé, portent 0). La page passe le sens à l'éditeur par `etatDe(id).courant` (+1 de a vers b, −1, ou 0).
- **Tensions** (masqué par défaut, décidé le 20 décembre) : à côté de chaque dipôle, du côté opposé à son étiquette (donc en général à l'extérieur du circuit), une flèche verte parallèle à lui et la valeur de la tension à ses bornes. La flèche pointe vers la borne au potentiel le plus élevé, donc la valeur est toujours positive (convention récepteur pour un récepteur, vers le + pour un générateur). Rien sous 1 mV, ni pour les appareils de mesure (le voltmètre l'affiche), l'inverseur ou un composant isolé ; un interrupteur ouvert a la sienne. La page passe `etatDe(id).tension = { versA, texte }` ; l'éditeur dessine (`_flecheTension`) : flèche d'un côté ou de l'autre (de préférence à l'opposé de l'étiquette ; sans étiquette, vers l'extérieur du circuit), au-delà du dessin du composant (montage), des flèches de lumière d'une DEL (schéma) et, du côté de l'étiquette, au-delà de celle-ci ; texte à côté de la flèche, au-delà de l'une de ses extrémités ou au-delà d'une borne, à la place qui mord le moins sur les composants (poids 4), les fils (poids 3 : un texte posé sur un fil le coupe et ferait croire à un circuit ouvert), les étiquettes de tous les composants (poids 40, cadre élargi : placées avant toutes les flèches, texte sur texte refusé même de quelques pixels) et ce qui est déjà écrit. L'image exportée est recadrée sur tout ce qui est dessiné : elle s'agrandit pour que tout tienne. Sous le bouton, deux petites cases à cocher **Nom** et **Valeur** (cochées par défaut) choisissent le texte : « U<sub>AB</sub> = 4,50 V », « U<sub>AB</sub> », « 4,50 V » ou la flèche seule. Le nom est U<sub>AB</sub> (A : borne vers laquelle pointe la flèche) quand les deux bornes sont sur des points nommés (nom du point, sinon un nom de son nœud), sinon celui du dipôle (U<sub>L1</sub>), indice en petit et plus bas ; pour un dipôle vertical, nom et valeur sur deux lignes. Les tensions orientées au choix de l'élève, donc signées, viendront avec la loi des mailles (palier 7).

---
### 3.4 Vue Montage (`DESSINS_MONTAGE` dans `symboles.js`)

Choisie après deux maquettes validées par l'auteur (20 décembre). `editeur.affichage.vue` vaut `'schema'` ou `'montage'` ; `dessinerSymbole` reçoit alors `opt.montage` et prend le dessin de `DESSINS_MONTAGE` (la masse et la bobine gardent leur symbole ; les icônes de la palette restent des symboles).

- **Fils** : câbles bleus avec ombre et reflet, dans la couleur du nœud si l'option est cochée.
- **Lampe** : ampoule sur sa douille, culot, filament ; allumée, verre jaune et lueur ; grillée, verre sombre et filament cassé. **DEL** : sur un support comme la lampe (socle, deux vis), ▶| imprimé sur le socle (sens passant ; sans les flèches de lumière, trop petites), dôme de sa couleur au-dessus sur deux pattes droites (une patte coudée, essayée, ressemblait à une flèche du sens du courant, à l'envers), halo allumée. **Diode** : symbole ▶| imprimé sur le corps, la barre du côté de la bague (cathode). **Grillée** (lampe, DEL) : verre ou dôme noirci et fendu, fumée qui monte ; dans les deux vues, étiquette rouge « grillée » sous le composant (sous son nom s'il est vertical).
- **Orientation** (décidé le 20 décembre, après deux essais écartés : « vers l'extérieur du circuit », puis un bouton Retourner qui changeait le côté du dessin, incohérent avec la molette) : **le dessin tourne d'un bloc avec le composant** (molette, R, Pivoter) : son dessus (ampoule, dôme, levier, lamelles, écran) est à gauche du sens a → b, à droite si `el.retourne`. Seuls le générateur et les multimètres restent droits sur une branche horizontale (jamais d'écran à l'envers) ; sur une verticale, ils sont tournés d'un quart de tour, du côté de leur dessus. **⇄ Inverser** (bulle, dans les deux vues, composants polarisés : générateur, pile, DEL, diode, ampèremètre, voltmètre) échange les bornes sans déplacer le composant ni changer le côté de son dessin (a ↔ b et `el.retourne` basculé) ; il remplace le demi-tour pour rebrancher à l'envers. `retourne` s'écrit en fin de ligne dans la signature (dipôles seulement).
- **Polarité lisible** : + et − en grand sur le générateur (entre l'écran et chaque douille), la pile et la DEL (+ près de l'anode, − près de la cathode, toujours à l'endroit).
- **Moteur** : sur un support (socle, borne rouge du côté a, noire du côté b), carcasse ronde vue de face et **hélice qui tourne** de l'angle calculé (sens des aiguilles d'une montre à l'écran quand le courant entre par la borne rouge ; inversé, l'autre sens) ; bloqué : hélice grise barrée de rouge.
- **Fusible** : cartouche de verre entre deux capuchons, tenue par deux pinces sur un support ; fondu, fil coupé et verre noirci.
- **Résistance** : anneaux du code des couleurs calculés à partir de la valeur (deux chiffres, multiplicateur, or pour la tolérance), lus de gauche à droite ou de haut en bas.
- **Multimètres** (variante choisie parmi trois) : boîtier sur le fil, écran avec la lecture (plus d'afficheur à côté), douilles en bas ; câble rouge de la borne A ou V, noir de COM, tendus **par-dessus** le boîtier jusqu'à leur douille. **Générateur** : alimentation de TP, même montage (rouge sur +).
- **Pile** : pile plate, lamelles en haut (courte = +, longue = −, comme une vraie), une **pince croco** au bout du câble de chaque borne.
- Ce qui porte du texte (générateur, pile, multimètres, valeur du condensateur) tourne **au plus d'un quart de tour** : jamais à l'envers, lu de bas en haut sur une branche verticale.
- **Interrupteur** : levier sur socle, levé quand il est ouvert ; **inverseur** : socle mince entre les trois vis, levier vers le contact actif. **Condensateur** : radial, comme en TP (décidé le 20 décembre ; le premier dessin, axial avec une patte à chaque bout, était peu réaliste) : cylindre bleu debout sur un support (symbole du condensateur sur le socle), ses deux pattes dans le socle, valeur imprimée le long du cylindre (lue de bas en haut s'il est vertical), signes + / − de la charge au-dessus des vis ; pas de bande « − » d'électrochimique, le condensateur n'étant pas polarisé dans la simulation. **Diode** : cylindre noir, bague côté cathode.
- Débord de chaque dessin de part et d'autre de son axe (`debordMontage`) : l'étiquette s'en écarte, les flèches de tension l'évitent, et tout le dessin est cliquable (`_toucher`). Sélection : halo bleu sous le dessin.
- **Enregistré avec le circuit** : ligne `VUE montage` (forme compacte `VUE=montage`), écrite seulement en vue Montage. Un fichier ou un lien importé impose sa vue (sans ligne VUE : schéma) ; un circuit tout prêt garde la vue choisie.

## 4. Éditeur (`editeur.js`)

La partie la plus lourde de la page, et celle dont dépend son intérêt : elle doit être utilisable **au vidéoprojecteur, à la souris et au doigt**.

### 4.1 Toujours actif

- **Pas de mode « Modifier » séparé** (écart volontaire avec la page RLC) : le circuit reste calculé pendant qu'on le construit. Poser le dernier fil allume la lampe, en direct.
- Un circuit **verrouillé** (option de la signature) ne se modifie pas : seuls les interrupteurs se basculent et les valeurs se règlent. Sert à donner un circuit « à étudier ».

### 4.2 Gestes

| Action | Geste |
|---|---|
| Poser un dipôle | Glisser depuis la **palette** (bande sur le bord du schéma, gros boutons à icône) jusqu'à la grille ; ou clic sur la palette puis clic sur la grille. Aimantation sur la grille |
| Tracer un fil | **Cliquer-glisser depuis une borne d'un dipôle** (décidé le 19 décembre) jusqu'à une autre borne, un fil ou un point libre ; **coude automatique** (un segment horizontal puis un vertical) |
| Créer un nœud | **Cliquer-glisser depuis un fil existant** : le fil est coupé en deux au point de départ, ce qui crée un nœud (point de jonction dessiné), et le nouveau fil en part. Un fil qui se termine sur un fil existant le coupe de même |
| Sélectionner | Clic sur un dipôle ou un fil. **Plusieurs éléments** (décidé le 19 décembre) : glisser dans le vide trace un cadre, qui sélectionne ce qui y est **entièrement** (composants avec toutes leurs bornes, fils avec leurs deux bouts) ; **Ctrl + clic** ajoute ou retire un élément (sans basculer un interrupteur), Ctrl + cadre ajoute ; Ctrl+A tout ; clic dans le vide : rien |
| Déplacer | Glisser un composant : **il est arraché de ses fils**, qui ne bougent pas (extrémités libres) ; reposé sur une extrémité de fil, il s'y rebranche. **Maj maintenue** (décidé le 19 décembre, d'abord Ctrl) : ses fils le suivent, reroutés ; Maj peut être enfoncée ou relâchée en cours de glissé. Glisser un élément d'une sélection multiple (composant, **fil ou borne** : décidé le 19 décembre, on ne part pas d'un fil du groupe, il faut d'abord désélectionner ; une sélection d'un seul fil permet toujours d'en partir) emmène tout le groupe : les fils internes le suivent tels quels, ceux qui le relient au reste sont arrachés (ou reroutés avec Maj) |
| Groupe | Molette ou R sur un élément du groupe : quart de tour du groupe autour du centre de son cadre (fils extérieurs immobiles) ; Suppr : tout le groupe. À la place de la bulle, une **barre de groupe** (nombre d'éléments ; Pivoter, Dupliquer, Copier, Supprimer), nécessaire au doigt |
| Nœud | **Clic sur un point** (jonction, extrémité de fil, borne ; décidé le 19 décembre) : le nœud est sélectionné, tout le nœud électrique (fils reliés entre eux) se colore en violet ; sa bulle donne un **nom** au point (proposé : le premier libre, A, B…), Entrée ou Nommer, Effacer le nom (ou Suppr). Plusieurs points d'un même nœud peuvent avoir chacun un nom (A et A' aux deux bouts d'un fil) ; la bulle cite les autres noms du nœud. Un clic au milieu d'un fil sélectionne le fil. Un nom suit son point quand on déplace, pivote ou copie (renommé au collage s'il est pris) et disparaît avec le dernier fil ou la dernière borne du point. Rangés à part (`circuit.noeuds`, `edition.js`) : ni le moteur ni le passage aux nœuds ne les voient |
| Copier, coller | Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+D (dupliquer, aussi bouton de la bulle ou de la barre) : le morceau collé suit le pointeur comme un composant de la palette, molette ou R le fait tourner, un clic le pose (fantôme rouge si impossible), Échap ou clic droit l'abandonne. Nouveaux noms (L3, L4…). Presse-papiers interne à la page (l'échange de texte est au palier 4) |
| Pivoter | **Molette** : la sélection active tourne, où que soit le pointeur (décidé le 19 décembre) ; vers le bas : sens horaire ; aussi pendant la pose ; touche R ou bouton de la bulle. Sans sélection, la molette zoome (décidé le 20 décembre : plus de rotation au simple survol). **Seul le composant tourne, les fils ne bougent pas** (décidé le 19 décembre) : un quart de tour le détache, un demi-tour le rebranche bornes inversées. **Place insuffisante** (voisin à un seul pas, bord de la grille ; décidé le 22 décembre) : il tourne quand même, devient **rouge** et reste **en main** ; il suit le pointeur jusqu'au clic sur une place libre. Un quart de tour de plus le repose s'il tient sur place ; Échap, clic droit ou Annuler le rendent à sa place |
| Vue | (décidé le 20 décembre) Grille de 40 × 30 pas ; la vue est **ajustée au circuit** au chargement (marge de 2 pas, cadre minimal 14 × 10 pas, retourné si la zone est plus haute que large, bande de 240 px laissée libre à droite pour la bulle si la zone est assez large), et garde son réglage au redimensionnement une fois zoomée ou déplacée. **Molette sans sélection** : zoom autour du pointeur (Ctrl + molette et pincement du pavé tactile : toujours) ; boutons **+, −, ⤢ Ajuster** en bas à droite du schéma ; **bouton droit ou clic de la molette glissé** : déplacer la vue (le cadre de sélection garde le glisser simple) ; au doigt : **pincer, glisser à deux doigts**. Zoom de « toute la grille visible » à 120 px par pas |
| Supprimer | **Clic droit** (sans glisser) sur le composant ou le fil (lui seul, même dans une sélection multiple), touche Suppr ou bouton de la bulle (clic droit pendant une pose : l'abandonner) |
| Régler | Bulle au clic (§4.3) |
| Annuler / refaire | Ctrl+Z / Ctrl+Y et deux boutons ; pile d'états dont chaque état est une signature |

- Pointeur unifié (`pointer*`) : souris et tactile.
- Grille de **40 × 30 pas** (décidé le 20 décembre ; 20 × 12 au palier 2, trop petite dans une fenêtre plus haute que large) ; la vue s'ajuste au circuit, zoom et déplacement (§4.2, ligne Vue).
- **Bulle** placée là où elle cache le moins le circuit (décidé le 20 décembre) : places essayées autour de la sélection, juste à l'extérieur du circuit et dans les coins ; on retient celle qui recouvre le moins (poids : sélection 30, afficheurs 6, composants 4, étiquettes et noms 2, fils 1, boutons de zoom 50 ; étiquettes et afficheurs mesurés au dessin), puis la plus proche.
- Détails réglés au palier 2 :
  - priorité au toucher : **borne** (0,32 pas) > corps d'un composant (0,45 pas) > fil (0,22 pas) ; partir d'une borne ou d'un fil trace toujours un fil, saisir le corps déplace ;
  - coude d'un fil tracé : selon la première direction du geste, sauf si l'autre coude passe moins sur un corps (court-circuit), une borne ou un fil (`choisirCoude`) ;
  - fils qui suivent un composant déplacé avec Maj : **reroutés** sur la grille (`_routerFil`, plus court chemin avec pénalité de virage) : corps des composants interdits, bornes et fils d'un autre nœud évités, croisement à angle droit permis (deux fils qui se croisent en leur milieu ne sont pas reliés). Contrôle au banc : sur tous les préréglages, chaque composant déplacé de 7 façons avec Maj garde ses bornes dans les mêmes nœuds ; sans Maj et en quart de tour, les fils sont inchangés ; un demi-tour garde les nœuds, bornes échangées ;
  - clic sur un interrupteur ou un inverseur : il bascule **et** sa bulle s'ouvre (bouton Basculer / Ouvrir / Fermer) ;
  - le circuit est **normalisé** après chaque geste (`normaliser`, dans `edition.js`) : un fil est coupé à chaque borne ou extrémité de fil posée sur son tracé, de sorte que toutes les jonctions sont explicites ; deux fils qui se croisent en leur milieu ne sont pas reliés ;
  - **dipôle posé sur un fil** (décidé le 19 décembre) : les morceaux de fil couverts par son corps sont retirés (`normaliser`). Posé au milieu d'un fil, il s'y insère en série ; posé à cheval sur le bout d'un fil, il s'y branche sans fil caché dessous (avant : un bout de fil restait sous lui, ou le court-circuitait) ;
  - pendant un déplacement, la dernière position valable est gardée. Position valable : dans la grille, sans chevauchement d'un autre composant, et sans extrémité de fil au milieu du corps (`filSousCorps`, fil accroché au milieu d'un symbole). Une pose impossible est montrée par un fantôme rouge ;
  - étiquettes (pas de modèle de lampe ni de couleur de DEL sur le schéma : seulement dans la bulle) : **nom et valeur vers l'intérieur du circuit, flèches de tension vers l'extérieur** (décidé le 20 décembre). **Exception, les appareils à afficheur (A, V, vue Schéma) : nom et bandeau vers l'extérieur** (décidé le 22 décembre : le bandeau, large, surchargeait l'intérieur, et un appareil n'a jamais de flèche de tension) ; l'intérieur seulement si l'extérieur est pris. Composants du bord du circuit d'abord : côté intérieur, sauf si l'étiquette (afficheur compris) y mordrait trop sur un composant ou une autre étiquette ; puis branches du milieu : côté qui mord le moins sur les étiquettes déjà placées (écart de quelques pixels exigé : deux étiquettes collées se lisent comme une seule) et sur les composants, à égalité le moins encombré. L'étiquette s'écarte du débord du dessin (montage) ou des flèches de lumière d'une DEL (schéma) ; afficheur noir des appareils de mesure (« — — — » tant que le moteur n'est pas branché) ;
  - bornes libres dessinées en rond blanc, nœuds (3 connexions ou plus) en point plein.

### 4.3 Bulle de réglage

Reprise de la maquette RLC : elle s'ouvre à côté du composant cliqué.

- **Champ de saisie** (`4,7k`, `1000µ`, `1 mF`, `220 Ω`) appliqué à Entrée ou en quittant le champ, réaffiché normalisé, encadré en rouge si illisible ou hors bornes ; flèches haut / bas pour un petit pas.
- **Curseur** en complément pour E du générateur et R (explorer en continu).
- Choix propres au composant : modèle de lampe ou de moteur, calibre de fusible, couleur de DEL, **état du condensateur au départ** (déchargé par défaut, ou chargé sous une tension réglable, proposée égale à la f.é.m. du premier générateur ; + du côté de la borne a, signes + / − dessinés), Décharger (condensateur, palier 3), Remplacer (lampe ou DEL grillée, fusible fondu), Bloquer / Débloquer (moteur).
- Boutons **Pivoter** et **Supprimer**.
- Une seule fonction de lecture des valeurs (`lireValeur()` de la page RLC), partagée avec la signature.

---

## 5. Signature, import et export (`signature.js`)

### 5.1 Format lisible

```
CIRCUIT v1
TITRE  Charge d'un condensateur   ← nom du circuit, facultatif (forme compacte : T=…)
# Charge d'un condensateur à travers une lampe
PILE   0,4 0,2  4,5V r=1,5      ← borne a (−), borne b (+) ; r = 1,5 Ω si omis
K      0,2 0,0  ouvert          ← interrupteur (ferme / ouvert)
LAMPE  0,0 2,0  6V 0,1A         ← tension et intensité nominales (« retourne » en fin de ligne : en vue
                                  Montage, dessin à droite du sens a → b au lieu de gauche)
W      2,0 4,0
C      4,0 4,2  1000µ
W      4,2 4,4
A      2,4 4,4                  ← ampèremètre : a = borne A, b = COM
W      2,4 0,4
V      4,0 6,0                  ← voltmètre : a = borne V, b = COM
W      6,0 6,2
W      6,2 4,2
K      4,0 3,0 5,0  1           ← inverseur : commun, contact 1, contact 2, position
G      8,4 8,2  6V              ← générateur idéal (« continu » sous-entendu)
D      0,6 2,6                  ← diode : a = anode ; seuil 0,6 V si omis
DEL    4,6 6,6  rouge
POINT  A 2,0                    ← nom d'un point du circuit (forme compacte : N=A,2,0)
VUE    montage                  ← style d'affichage, facultatif (schema par défaut ; compacte : VUE=montage)
VERROU
```

- Une ligne par élément : type, bornes, valeur(s). Mots-clés de type : `R`, `LAMPE`, `K`, `G` (générateur idéal), `PILE`, `C`, `D`, `DEL` (suivi de la couleur), `MOTEUR` (tension et intensité nominales : `MOTEUR 0,0 2,0 6V 0,2A`), `FUSIBLE` (calibre : `FUSIBLE 0,0 2,0 0,5A`), `A`, `V`, `W` (fil), `M` (masse, facultative). Identifiants attribués dans l'ordre d'apparition **par préfixe** (R1, L1, P1, C1, D1, DEL1, M1, F1, A1, V1…) ; le moteur a le préfixe M, et le mot-clé `MOTEUR` : `M` reste la masse, dont l'identifiant n'apparaît jamais : la lampe a le préfixe L, comme la bobine de la page RLC ; le compteur étant tenu par préfixe, les identifiants restent uniques même si une page avait les deux.
- Orientation : borne b = + pour un générateur ou une pile ; a = anode, b = cathode pour une diode ; **a = borne A ou V, b = COM** pour un appareil de mesure (écart au plan initial : la lecture est alors le courant ou la tension du dipôle en convention récepteur, sans changement de signe).
- **Format commun aux deux pages** : même lecteur (`editeur-circuits/js/signature.js`), chaque page passe la liste des types qu'elle accepte (`OPTIONS_SIGNATURE` dans `js/sim.js`). Un type d'une autre page donne « composant « Bobine » non disponible sur cette page ». Le générateur n'accepte ici que `continu`. Les lignes propres à la page RLC (DISPOSITION, sondes) passeront par le crochet `ligneSpeciale`.
- La **charge des condensateurs au départ** s'écrit `u=6V` sur la ligne C (0 par défaut, §12).
- **Nom du circuit** (décidé le 20 décembre) : `TITRE` puis le texte, une fois au plus, 60 caractères, sans `#` ; forme compacte `T=…` (`;` → `%3B`, `%` → `%25`), il passe ainsi dans le lien.
- **Noms des points** (décidé le 19 décembre ; mot `POINT` depuis le 20 décembre, `NOEUD`, l'ancien mot, toujours lu) : `POINT nom x,y`, un nom par point (extrémité ou tracé d'un fil, borne), unique dans le circuit ; une lettre puis au plus deux lettres ou chiffres et deux apostrophes (A, B1, A'). Refusés : nom illisible, nom ou point déjà pris, point sur aucun fil ni aucune borne.
- `#` pour un commentaire ; lignes vides ignorées ; majuscules et minuscules indifférentes pour les mots-clés seulement (`m` milli ≠ `M` méga).

### 5.2 Moyens d'échange

| Moyen | Mise en œuvre |
|---|---|
| Copier | `navigator.clipboard.writeText` ; **repli** : texte affiché et présélectionné (Ctrl+C) si le navigateur refuse, notamment en `file://` |
| Coller | Zone de texte + bouton « Charger » (pas de lecture du presse-papiers, qui demande une autorisation) |
| Fichier | Enregistrer un `.txt` (Blob + lien `download`) ; ouvrir par `<input type="file">`. Fonctionne hors ligne |
| Lien (facultatif) | Forme compacte sur une ligne dans le `#hash` (§10.1) |
| Image (pour les profs) | « Exporter sous forme d'image… » (`export-image.js`) : fenêtre avec aperçu et options (style, noms, valeurs, noms des points, mesures, lueur des lampes et DEL — halo retiré ; en Montage, ampoule et dôme restent allumés ; en Schéma, rond de la lampe et triangle de la DEL blancs —, tensions, sens du courant, couleur des nœuds, nom du circuit au-dessus) ; Copier l'image (`ClipboardItem` PNG), Enregistrer l'image (.png) ou Enregistrer en PDF (une page A4, portrait ou paysage, image sans perte en FlateDecode via `CompressionStream`, JPEG à défaut ; PDF écrit à la main, sans bibliothèque). Image : `editeur.rendreImage` (fond blanc, sans grille, sans sélection ni bornes libres, recadrée sur les pixels dessinés, échelle 3). Sans « Mesures » : image d'exercice (`calculerEtats(aff, false)` : appareils à « — — — », rien d'allumé ni de chargé, tensions sans valeur). Les options partent de l'affichage de la page à la première ouverture, puis la fenêtre garde les siennes ; elles ne changent pas la page |

### 5.3 Validation à l'import

- Texte **non fiable** : lecture ligne par ligne, aucune évaluation de code.
- Message précis : « ligne 3 : valeur illisible (« 10x ») », « ligne 5 : type inconnu « Z » ».
- **Tout ou rien** : un circuit invalide ne remplace jamais le circuit affiché.
- Limites : 40 dipôles, 150 fils, grille de 40 × 30.

### 5.4 Préréglages (`prereglages.js`)

Signatures, au même format que les circuits de l'élève (l'import est ainsi testé en permanence) :

- Circuit vide (aucun composant depuis le 21 décembre ; un générateur auparavant).
- Lampe et interrupteur.
- Deux lampes en série ; deux lampes en dérivation.
- Lampe court-circuitée par un fil.
- Mesure d'intensité (ampèremètres dans les branches d'une dérivation) ; mesure de tensions (voltmètres).
- DEL avec sa résistance de protection ; DEL sans résistance (elle grille).
- Diode dans les deux sens.
- Charge d'un condensateur à travers une lampe (flash, 47 mF : τ ≈ 2,8 s) ; charge puis décharge dans une lampe (**inverseur**).
- Fusible et court-circuit (`fusible-court-circuit`) ; moteur et ampèremètre (`moteur` : démarrage, blocage).

Faits au palier 1 (12) : `vide`, `lampe-interrupteur`, `lampes-serie`, `lampes-derivation`, `lampe-court-circuit`, `mesure-intensite`, `mesure-tension`, `del-protection`, `del-sans-resistance`, `diode-deux-sens`, `condensateur-lampe`, `charge-decharge`.

---

## 6. Panneau de droite

Structure canonique du site (`CONTEXTE_PROJET.md` §5), sans onglets principaux :

| Section | Contenu | Repliable |
|---|---|---|
| `.panel-title` | « Circuits électriques » | — |
| Contrôles | Pause / Reprendre pleine largeur (taille fixe), Annuler / Refaire moitié-moitié, **Décharger les condensateurs** (seulement s'il y en a un), messages (décidé le 20 décembre) | non |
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
- Vérifiée de 1024×768 à 1920×1080 (captures headless au palier 5, et 760×1000 en portrait) : vue ajustée au circuit, bulle placée là où elle cache le moins (quadrillage de places candidates, marge de 8 px autour des étiquettes, afficheurs et composants).

---

## 9. Validation (banc Chrome headless + Python d'Anaconda)

Runs **courts et ciblés** (quelques tests rapides par palier). Banc `circuits-continu/tests/tests.html` + `tests.js`, ouvrable aussi en double-clic, sur le modèle de celui de la page RLC. Lancement headless : `chrome --headless=new --allow-file-access-from-files --dump-dom …/tests.html`, résultats dans `<pre id="diag">` ; le tout tourne en moins d'une seconde.

Résultats au palier 1 (19 décembre, **19 / 19**) :

| Test | Attendu | Mesuré |
|---|---|---|
| Lecture des valeurs | écritures usuelles lues, erreurs refusées, m ≠ M | ✅ |
| Signature | aller-retour des 12 préréglages, formes lisible et compacte ; 8 erreurs signalées à la bonne ligne ; raccourcis (`G … 6V`, pile sans r) | ✅ |
| Circuits résistifs | série et dérivation exacts à 10⁻⁶ | ✅ 4·10⁻¹⁰ |
| Pile | U = E − r·I ; court-circuit I = E/r et avertissement | ✅ 2·10⁻¹² ; 3,000 A |
| Court-circuit d'un générateur idéal | détecté (fil, ampèremètre, interrupteur fermé), aucun NaN, retour au calcul à la réouverture | ✅ |
| Appareils | ampèremètres et voltmètres justes ; voltmètre en série : lampe éteinte, lecture ≈ E ; ampèremètre inversé : lecture négative | ✅ 10⁻⁷ ; 5,99996 V ; −0,1 A |
| Charge RC (τ = 1 s), en images de 1/60 s | u_C(t) = E(1 − e^(−t/RC)) à 10⁻³ | ✅ 5·10⁻⁸ |
| Décharge dans une lampe (inverseur) | exponentielle de τ = R_lampe·C à 10⁻³ | ✅ 7·10⁻⁹ |
| État initial imposé | u_C = 2 V et i = 4 mA dès t = 0 | ✅ |
| Conservation de la charge | condensateur chargé puis recâblé : seule fuite, le voltmètre de 10 MΩ ; mise en commun de deux condensateurs : 3 V / 3 V | ✅ |
| Temps réel, τ = 100 ns | au plus ~200 pas par image, régime établi exact, aucune oscillation | ✅ 175 pas |
| Indépendance au découpage | même u_C(t) pour des images de 16 ms et de 33 ms | ✅ écart nul |
| Diode | passante (seuil 0,6 V + 1 Ω), bloquée dans l'autre sens | ✅ |
| DEL | avec 220 Ω : 18,26 mA ; sans résistance : grillée | ✅ |
| Diode + condensateur | charge à E − U_s, pas de décharge en sens inverse quand E = 0 | ✅ 5,4000 V |
| Plusieurs diodes | états trouvés sans `nonConvergence` | ✅ |
| Lampe grillée | à 12 V : grillée, courant nul ; remplacée à 6 V : éclat 1 | ✅ |
| Moteur | 6 V – 0,2 A sous 6 V : 1 A au démarrage, 0,2 A et 1,5 tour/s en régime, 1 A bloqué ; derrière 200 Ω, ne démarre pas | ✅ |
| Fusible 0,5 A | tient à 0,45 A ; fond à 0,6 A et ouvre le circuit | ✅ |
| Préréglages | tous calculés, sans erreur | ✅ |
| Performance (indicatif) | 10 s de temps réel | ✅ 7 ms pour 10 000 pas |

---

## 10. Fichiers et deep-linking

```
editeur-circuits/            ← socle commun aux pages de circuits (cette page, puis circuits/)
└── js/
    ├── valeurs.js           ← lireValeur, fmtValeur, fmtSig3 (fait, repris de circuits/js/sim.js)
    ├── catalogue.js         ← types de composants : mot-clé, préfixe, bornes, valeurs (fait)
    ├── netlist.js           ← union-find, des positions aux nœuds (fait, repris du moteur RLC)
    ├── signature.js         ← lecture, écriture, validation, options par page (fait)
    ├── edition.js           ← opérations pures sur un circuit : créer, fil, normaliser, déplacer, pivoter… (fait)
    ├── symboles.js          ← dessin des symboles et des icônes de la palette (fait)
    └── editeur.js           ← classe EditeurCircuit : palette, gestes, bulle, annuler, dessin (fait)

circuits-continu/
├── index.html
├── i18n/en.js       ← textes anglais ; `../i18n/i18n.js` est le premier script de la page, `en/circuit-simulator/` est fabriquée par `../i18n/generer.py`
├── ARCHITECTURE.md          ← ce fichier (ancien PLAN_CIRCUITS_CONTINU.md)
├── aide-captures.js       ← description des images fléchées de l'aide (non chargé par la page)
├── images/aide/           ← ces images, fabriquées par `../aide/captures.py`
├── css/style.css
├── tests/tests.html, tests.js ← banc du moteur, de la signature et de l'édition (fait)
└── js/
    ├── sim.js               ← état global ; options de la signature de la page (fait)
    ├── moteur.js            ← MNA, TR-BDF2, diodes, court-circuits (fait, repris et allégé)
    ├── prereglages.js       ← (fait)
    ├── ui.js                ← panneau, boucle d'animation, deep-linking
    ├── export-image.js      ← Exporter sous forme d'image (aperçu, PNG, PDF)
    ├── aide-contenu.js      ← notions et mode d'emploi (fenêtre commune `../aide/`)
    ├── panneau-repliable.js ← flèches du panneau, commandes dans la scène (panneau replié)
    ├── defilement.js        ← barre de défilement au bon endroit, iPhone couché
    └── sections-repliables.js
```

Ordre de chargement : `editeur-circuits/js/valeurs.js` → `catalogue.js` → `netlist.js` → `signature.js` → `edition.js` → `symboles.js` → `editeur.js` → `circuits-continu/js/sim.js` → `moteur.js` → `prereglages.js` → `ui.js` → `export-image.js` → `sections-repliables.js`.

Pas de `schema.js` propre à la page (écart au plan initial) : le dessin du circuit est dans l'éditeur commun, et la page lui passe l'état physique de chaque composant par le rappel `etatDe(id)` (éclat, grillé, charge, couleur, texte de l'afficheur, grisé).

**Règle du socle commun** : il ne connaît aucune physique (ni moteur, ni valeurs calculées) ; l'éditeur rend la main à la page par des rappels : `quandModifie(circuit, {type: 'structure' | 'valeur' | 'bascule', id})`, `etatDe(id)`, `boutonsBulle(el)` (Décharger, Remplacer…). Toute modification du socle doit garder la page RLC en tête : quand elle reprendra, elle remplacera ses copies de `sim.js` (valeurs), de `construireNetlist` et de `signature.js` par le socle (ses sondes et sa ligne DISPOSITION passant par `ligneSpeciale`).

### 10.1 Deep-linking

`#p=<préréglage>` ou `#c=<forme compacte>`, lu au chargement et mis à jour par `history.replaceState` au changement de préréglage. Par défaut (adresse nue, carte de la page d'accueil, Nouveau circuit) : **circuit vide**, sans aucun composant, adresse sans `#` (décidé le 21 décembre ; auparavant `#p=lampe-interrupteur`, et la carte ouvrait `#p=mesure-intensite`). L'aperçu `assets/previews/circuits-continu.jpg` montre toujours le préréglage « Mesure d'intensités ».

---

## 11. Paliers

1. ✅ **Moteur et signature** (sans interface, fait le 19 décembre) : socle commun `editeur-circuits/` (valeurs, catalogue, netlist, signature généralisée) ; copie allégée du moteur RLC, nouveaux timbres (lampe, pile, appareils, diodes à seuil), temps réel avec plafond de pas, court-circuits, conservation de la charge, grillage ; préréglages ; banc du §9, 19 / 19. Écarts au plan : ampèremètre de 1 µΩ au lieu d'une source nulle (§2.3), bornes des appareils a = A/V, b = COM (§5.1).
2. ✅ **Schéma et éditeur, sans physique** (fait le 19 décembre) : squelette de la page (grille, panneau canonique), dessin des symboles, palette, pose, fils, nœuds, sélection, déplacement, rotation, suppression, bulle, annuler / refaire, préréglages et `#p=`. Banc : 18 tests d'édition (37 / 37) et un scénario de gestes simulés au pointeur (pose, fils, nœud, déplacement, rotation, bascule, annuler). Détails : §4.2. **À essayer par l'auteur sur son écran, au vidéoprojecteur et au doigt** avant d'aller plus loin : c'est l'ergonomie de l'éditeur qui fait la page.
3. ✅ **Branchement du moteur** (fait le 20 décembre, `js/ui.js`) : à chaque modification de l'éditeur, nouveau moteur sur une copie du circuit, charge des condensateurs gardée par identifiant (une charge au départ changée dans la bulle repart de cette charge ; un préréglage chargé part des charges au départ), lampes et DEL grillées gardées jusqu'à Remplacer ; boucle `requestAnimationFrame` en temps réel, redessin seulement quand un état dessiné change (éclat au centième, texte des afficheurs, charge au 1/50) ; lampes et DEL qui éclairent, afficheurs à 3 chiffres significatifs zéros compris (« 4,50 V », « 400 mA », 0,00 sous 0,1 mA ou 0,1 mV), signes + / − du condensateur ∝ u / (plus grande f.é.m. ou charge au départ), composants pendants grisés, source en court-circuit en rouge et afficheurs à « — — — » ; boutons Décharger et Remplacer dans la bulle ; section Contrôles : Pause / Reprendre, Tout décharger, messages (court-circuit, pile qui s'use, composant grillé). Scénario simulé : fermeture de K, afficheurs, charge, charge gardée après modification, Décharger, court-circuit, DEL grillée et Remplacer, composant isolé grisé. Non fait : flèches du sens du courant (palier 5, option d'affichage). Chrome headless ne fait presque pas tourner `requestAnimationFrame` : le scénario avance le moteur à la main. **Page montrable en classe.**
4. ✅ **Import / export** (fait le 20 décembre, `js/ui.js`) : section Circuit = Nouveau circuit, **Importer ▾ · Exporter ▾**, **Verrouiller / Déverrouiller**. Les deux menus (décidé le 20 décembre, pour alléger le panneau) : Exporter → Copier le texte, Copier le lien, Enregistrer dans un fichier… ; Importer → Coller un texte ou un lien…, Ouvrir un fichier… (et « ou déposer un fichier .txt sur le schéma »). Chaque ligne porte une courte explication (pas d'infobulle au doigt) ; menu fermé par un clic ailleurs, Échap ou le choix ; flèches haut / bas ; « ✓ Copié » sur le bouton Exporter. Le fichier est gardé après discussion : lisible au Bloc-notes, geste connu des élèves, casier de l'ENT. Verrouiller reste un bouton : c'est un état du circuit, visible d'un coup d'œil.
   - **Nom du circuit** (décidé le 20 décembre) : champ « Nom du circuit » en haut du menu Exporter (prérempli, « Sans nom » si vide) ; écrit en ligne `TITRE` (texte, lien, fichier `circuit-<nom>.txt` ou `circuit.txt`). Gardé par la page hors de l'historique (Ctrl+Z ne le défait pas). Un circuit tout prêt garde son nom, Nouveau circuit repart sans nom ; renommé, la liste des préréglages affiche le nouveau nom (« Circuit sans nom » pour un circuit importé sans nom) et l'adresse perd son `#p=`.
   - Copier le texte, Copier le lien : `navigator.clipboard`, « ✓ Copié » sur le bouton Exporter ; repli (refus, `file://`, pas de réponse en 1 s) : fenêtre avec le texte sélectionné.
   - Coller : fenêtre sur le schéma (Charger, Ctrl+Entrée ; Fermer, Échap) ; accepte la signature lisible, la forme compacte ou un lien entier (`…#c=…`). Erreurs par ligne (6 au plus), tout ou rien. Un fichier ou un lien illisible ouvre cette fenêtre avec son texte et ses erreurs.
   - Enregistrer : fenêtre « Enregistrer sous » du système (`showSaveFilePicker`, Chrome et Edge sur ordinateur, aussi en `file://`) pour choisir dossier et nom ; ailleurs (Firefox, Safari, tablettes), téléchargement. Annuler la fenêtre n'enregistre rien.
   - Ouvrir : `<input type="file">`, ou fichier déposé sur le schéma ; 100 ko au plus.
   - Circuit importé : doit tenir dans la grille (40 × 30 depuis le 20 décembre), **toujours centré**, condensateurs à leur charge au départ, liste des préréglages sur « Circuit importé », adresse `#c=<forme compacte>`. Un lien `#c=` est lu au démarrage avant le préréglage par défaut.
   - Verrou : `editeur.verrouiller()` vide l'historique (Ctrl+Z ne déverrouille pas) ; palette désactivée ; Déverrouiller sans mot de passe (décidé : un élève pourrait de toute façon effacer la ligne VERROU).
   - Scénario simulé (22 vérifications) : aller-retour lisible, compacte et lien, erreurs, trop grand, recentrage, verrou, fichier bon et faux, copie ; lien `#c=` au démarrage, bon et faux.
5. ✅ **Intégration** (fait le 20 décembre). Puis, avant la mise en ligne : flèches des tensions, couleur des nœuds par potentiel, **vue Montage** (§3.4).
   Palier 5 : option Sens du courant (§3.3) ; bandeau Informations réécrit en mode d'emploi, avec une ligne Modèle (lampe de résistance constante, diodes à seuil, appareils presque idéaux) ; responsivité vérifiée (§8) ; ce fichier ; titre « Circuits électriques », `meta description`, `h1`, GoatCounter, `noindex` retiré ; carte d'accueil, aperçu `.jpg`, sitemap ; `CONTEXTE_PROJET.md` §7 (exception du socle commun) et §8.

**Second temps** (après la mise en ligne) :

6. **Loi des nœuds** : nœuds nommés (A, B, C…, renommables : fait au palier 2), clic sur un nœud → courants qui arrivent et qui partent, et leur somme, dans sa bulle.
7. **Loi des mailles** : clic successif sur des nœuds pour parcourir une maille → « U_AB + U_BC + U_CA = 0 » avec les valeurs ; liste automatique des mailles en option.
8. Éventuellement : **caractéristique I(U)** d'un dipôle (générateur balayé, un petit graphe).

Chaque palier se termine par un commit sur la branche `circuits-continu`.

---

## 12. Points encore ouverts

- ~~**Nom du dossier**~~ : `circuits-continu/` gardé (20 décembre).
- ~~**Inverseur**~~ : retenu (décidé le 19 décembre).
- **Lampe à résistance variable** (filament plus résistant à chaud) : plus réaliste, mais non linéaire ; la résistance constante suffit au lycée.
- **Condensateur électrochimique polarisé** (claque s'il est branché à l'envers) : intéressant mais à décider.
- ~~**Charge des condensateurs dans la signature**~~ : retenue (19 décembre) : option `u=6V` de la ligne C (tension au départ u = V(a) − V(b), 0 par défaut) ; le moteur en part quand la page ne lui donne pas d'autre tension.
- **Chronomètre** affichant le temps écoulé depuis la dernière manœuvre, pour mesurer τ à la main.
- ~~**Taille de la grille** et zoom sur petit écran~~ : grille 40 × 30, vue ajustée, zoom et déplacement (20 décembre).
- **Tactile** : gestes de l'éditeur au doigt sur tablette, à essayer dès le palier 2.

---

## 13. Téléphone et tactile

Règles communes : `CONTEXTE_PROJET.md` §3. Propre à cette page :

- **Commandes dans la scène, panneau replié** : Pause / Lancer, Annuler et Refaire, en haut au centre. Téléphone droit : dans la barre du bas.
- Disposition commune, sans réglage propre à la page. Les gestes de l'éditeur sont en `pointer*` (voir §4).
- **Chargement** : `panneau-repliable.js` puis `defilement.js`, après les scripts de la page et avant `../aide/aide.js`.

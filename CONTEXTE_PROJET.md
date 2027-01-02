# Contexte du projet — Simulations pédagogiques lycée

> Lire ce fichier en début de session avant de créer ou modifier une page.

---

## 1. Contexte

- **Auteur** : Professeur de physique-chimie au lycée
- **Usage** : Projection vidéoprojecteur en classe + utilisation élèves sur PC personnel
- **Public** : Élèves lycée (Seconde, Première, Terminale) ; une page de niveau CPGE (onglet Transformations de `pression/`)
- **Env. technique** : Windows 11, Chrome/Firefox, Anaconda/Spyder pour Python

---

## 2. Objectif

Collection de **simulations interactives** de physique-chimie. Chaque simulation est un **fichier HTML unique autonome** (pas de dépendance externe, pas d'Internet requis en principe — une référence externe CDN est tolérée si vraiment nécessaire).

---

## 3. Responsivité — exigence prioritaire

**Toutes les pages doivent être pleinement responsives**, afin de s'adapter sans perte de lisibilité à trois contextes d'usage très différents :

| Contexte | Écran typique | Priorités |
|---|---|---|
| Projection en classe (vidéoprojecteur) | 1280–1920 px, distance > 3 m | Textes et chiffres grands, contrastes forts, pas de scroll |
| Utilisation élève sur PC personnel | 1024–1440 px, parfois 768 px | Interface complète visible, panneau scrollable si besoin |
| Téléphone ou tablette, au doigt | 320–430 px de large (droit), 300–430 px de haut (couché), 768–1024 px (tablette) | Tout se fait au doigt, la scène reste grande, rien de coupé |

**L'usage au doigt sur un petit écran doit valoir celui sur ordinateur.** Ce n'est pas une finition : une page se conçoit dès le départ pour les trois contextes, et elle n'est terminée qu'une fois les contrôles de « Téléphone et tactile » (plus bas) passés.

### Principes appliqués dans toutes les pages

- **Pas de `<header>`** : aucune page de **simulation** ne comporte de balise `<header>`. Le `<body>` contient directement le `<main>`, qui occupe 100 % de la hauteur disponible. (Exception assumée : la page d'accueil a un `<header class="page-header">` pour son titre.)
- **`height: 100vh` + repli `100dvh` + `overflow: hidden` sur `body`** : l'interface tient dans la fenêtre sans scroll de page. Le pattern complet (à recopier tel quel) :
  ```css
  /* dvh : suit la hauteur réellement visible (barres dynamiques du navigateur) ;
     vh reste le repli pour les navigateurs sans support dvh. */
  height: 100vh;
  max-height: 100vh;
  height: 100dvh;
  max-height: 100dvh;
  ```
- **Grille CSS fluide** : `grid-template-columns: 1fr clamp(200px, 22vw, 300px)` — écriture unique sur tout le site (min, **valeur préférée fluide**, max) ; le panneau droit se rétrécit sur petite fenêtre. Toute valeur qui doit « coller » au panneau (overlay en `position: absolute/fixed`, `right:` …) réutilise la même formule `clamp(200px, 22vw, 300px)`.
- **`clamp()` systématique** pour les tailles de police, paddings et dimensions : garantit un minimum lisible sur petit écran et un maximum raisonnable sur grand écran.
  - Exemple panneau : `font-size: clamp(11px, 1.1vw, 14px)`
  - Exemple formules chimiques (`reaction.html`) : `font-size: clamp(28px, 4vw, 52px)`
- **Canvas redimensionné dynamiquement** via `resizeCanvases()` appelé à chaque `resize` (avec anti-rebond `requestAnimationFrame`), pour que la zone de simulation occupe toujours tout l'espace disponible.
- **Container queries (`cqmin`/`cqw`) pour un overlay HTML posé sur un conteneur qui n'a pas la taille de la fenêtre** (ex. légende de `dissolution/`, posée sur `#diss-scene-wrap`, plus petit que le viewport à cause de la grille de l'onglet) : un `clamp(…, Nvw, …)` classique suit la largeur de la FENÊTRE, pas celle du conteneur réel, et ignore totalement sa hauteur. Poser `container-type: size` sur le conteneur, puis dimensionner l'overlay en `cqmin` (le plus petit des deux axes du conteneur) fait suivre les DEUX dimensions réelles. Distinguer largeur/hauteur si besoin : une propriété qui ne doit être contrainte que par la largeur disponible (ex. `max-width` d'une boîte qui doit s'aplatir plutôt que se resserrer quand seule la hauteur diminue) doit rester en `cqw`, pas `cqmin`.
- **Splitter draggable** (condensateur, radioactivité) : l'élève peut ajuster la proportion simulation / graphe selon la taille de son écran.
- **Panneau droit scrollable** (`overflow-y: auto`) quand le contenu est plus long que la fenêtre (petits écrans).
- **Textes des zones de simulation** (canvas) dessinés proportionnellement à la taille du canvas, pas en px fixes — avec un minimum lisible (11–12 px) sur petit écran.

### Téléphone et tactile

Posé sur toutes les pages en janvier 2027. Pages modèles : `canon-newton/` (la plus simple, sans onglets), `ondes/` (onglets, scène dense, menus), `atome/` (test sur téléphone). On **copie** les fichiers et les styles dans la nouvelle page, on ne les partage pas.

#### Disposition

| Fenêtre | Disposition |
|---|---|
| Plus de 500 px de large (ordinateur, tablette, **téléphone couché**) | Scène à gauche, panneau à droite, repliable |
| 500 px ou moins (**téléphone droit**) | Scène en haut (`50dvh`, davantage avec un graphe), panneau dessous sur toute la largeur ; replié, il n'en reste qu'une barre de 54 px en bas |

Les deux sont dans le bloc « PANNEAU REPLIABLE » en fin de `style.css` ; le téléphone droit dans `@media (max-width: 500px)`. Écrire `minmax(0, 1fr)`, jamais `1fr` seul, pour la colonne ou la ligne d'un canvas : sinon il refuse de rétrécir.

**Plusieurs zones sur petit écran** (500 px ou moins en largeur **ou** en hauteur) : ne pas tasser la scène, les graphes et les tableaux dans la hauteur de l'écran. Chaque zone prend une **taille fixe lisible** (graphe : 215 à 290 px de haut, légende hors du tracé) et la **colonne de gauche défile** (`overflow-y: auto`). L'ordre suit l'usage : ce qui bouge, puis le graphe, puis le tableau ou la légende. Un séparateur n'y sert plus à rien : le masquer. Modèles : `radioactivite/`, `equilibre/`, `cinematique/` (premier graphe à côté de la piste, les autres dessous).

**Téléphone couché, panneau replié** : la scène et ses commandes restent en vue dans une moitié, les graphes défilent dans l'autre (`condensateur/`). Ne jamais réserver une marge vide à côté de la scène pour les boutons.

**Deux simulations comparées** : leurs deux scènes ont exactement la même taille, à toutes les tailles de fenêtre (le volume du récipient change la cinétique : `equilibre/`, `cinetique/`).

#### Panneau repliable (toutes les pages)

- **`#btn-panneau`** replie : au bout de la barre d'onglets, ou de `.panel-tete` (titre + flèche) sur une page sans onglets. **`#btn-deplier`** rouvre : premier niveau de `<main>`, **au même endroit**. Même dessin partout, sans arrondi ; flèches tournées vers le bas et vers le haut au téléphone droit.
- **Panneau replié, seules les commandes importantes** restent dans la scène (`#commandes-scene`) : Pause / Lancer, RAZ, rarement une ou deux de plus. Elles sont au même endroit dans tous les onglets de la page et ne couvrent rien d'utile. Seul Pause / Lancer est coloré, RAZ reste beige. Au téléphone droit, elles vont dans la barre du bas, centrées en hauteur.
- **`js/panneau-repliable.js`** : ne régler que `COMMANDES` et `PLACES` en tête de fichier. Chaque commande double un bouton du panneau (même action, même état). Une page sans commande utile prend la version courte d'`atome/`. Un réglage indispensable panneau replié (Δt) prend le type `curseur` (`interferences/`, `derivee/`). `si` ajoute une condition d'affichage (« Quitter » pendant le test, `reaction/`).
- Aucun éclair blanc à la bascule (le script s'en charge) : le vérifier.
- Pas de rubrique à ce sujet dans l'aide.

Solutions essayées et refusées : languette au bord de la scène, panneau en tiroir, colonne fine de commandes, bouton pour rouvrir placé loin de la flèche.

#### Au doigt

- **Toute action possible à la souris l'est au doigt** : glisser un objet, lire une courbe, zoomer, déplacer la vue, remettre à zéro. Rien ne dépend du seul survol, de la molette ou du clic droit.
- **Nouvelle page : événements `pointer…`** (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) avec `setPointerCapture`, jamais `mouse…` seuls. Code existant qui n'écoute que la souris ou la molette : ajouter `js/doigt.js` (modèle : `condensateur/`), un doigt y vaut la souris, deux doigts la molette, toucher deux fois un double-clic.
- **`touch-action: none`** sur tout ce qui se glisse (canvas, séparateur), sinon c'est la page qui défile ; `manipulation` sur les boutons. Un canvas qu'on ne touche jamais garde le défilement normal.
- **Graphe dans une colonne qui défile** : `touch-action: pan-y`. Glisser verticalement fait défiler, toucher ou glisser horizontalement agit sur le graphe ; `none` seulement pendant que l'outil zoom est allumé (le doigt trace le cadre).
- **Cible d'environ 40 px** pour les boutons de la scène, 26 px de haut au moins pour un curseur. Un objet petit (balise, point, séparateur) garde son dessin mais reçoit une **zone de saisie plus large** : `@media (pointer: coarse)` en CSS, rayon de capture plus grand en JS.
- **Clavier du téléphone** : il couvre la moitié de l'écran. Il ne s'ouvre que si l'on touche un champ : tout `focus()` automatique sur un champ est réservé à la souris (`matchMedia('(hover: hover) and (pointer: fine)')`). Zone numérique en `inputmode="decimal"` ou `"numeric"` ; si plusieurs saisies s'enchaînent devant un schéma, préférer un pavé de touches dans la page (`atome/js/test-telephone.js`).

#### Petite scène

- **Ne pas réduire les boutons jusqu'à l'illisible** : quand la place manque, les regrouper dans un menu « Outils ▾ » (`champ_uniforme/`, `ondes/`), à taille normale.
- Un menu ouvert passe **par-dessus** tout le reste, panneau compris, et tient en entier dans l'écran. Attention à l'`overflow: hidden` de `#left-col`, qui le rogne.
- Le bouton « Outils » n'est coloré que si un outil **de l'onglet affiché** est allumé. Un choix de vue ne compte pas.
- **Le schéma d'abord** : la place gagnée va à la scène ; les légendes et valeurs se logent dans ses coins vides plutôt que dans une bande à part.
- **Mesurer le conteneur, pas la fenêtre** : dès qu'un bloc n'occupe qu'une colonne, ses seuils s'écrivent en `@container`, pas en `@media (max-width)`. Un seuil en largeur de fenêtre devient faux dès qu'on change la largeur d'une colonne.

#### iPhone (Safari)

Bloc « IPHONE ET TACTILE » en fin de `style.css`, à copier avec les deux lignes du `<head>` (`viewport-fit=cover` et le petit script `data-encoche`) :

- **Encoche** : téléphone couché, la page va jusqu'aux bords (`--bord-g`, `--bord-d`) ; sans cela, Safari laisse une bande vide.
- **Barre de défilement** : téléphone couché, Safari la décale de la largeur de l'encoche, jusqu'au milieu du panneau. Le bloc CSS la masque et `js/defilement.js` (à copier, chargé après `panneau-repliable.js`) dessine la sienne au bord de la zone.
- **Canvas qui remplit une zone : en `position: absolute`**, jamais dans le flux. Sinon Safari agrandit la zone avec le canvas à chaque redimensionnement.
- **Double appui** : `touch-action: manipulation` sur `html` et sur les boutons, sinon la page zoome. Ne pas interdire le zoom à deux doigts.
- **Champs et listes à 16 px** au moins sur petit écran, sinon Safari zoome à l'ouverture.
- **Police plus large** : l'iPhone n'a pas Segoe UI. Vérifier les textes serrés avec Arial.
- **Pas de plein écran** (`requestFullscreen` absent) : prévoir l'équivalent en pleine page (`dissolution/`).
- **`ctx.filter` n'existe pas** : dessiner les flous avec un dégradé.
- **Rotation** : Safari annonce parfois l'ancienne taille. Redessiner avec un `ResizeObserver` sur la scène, posé à la fin de l'initialisation ; donner au canvas sa taille affichée réelle (`clientWidth`, `clientHeight`), et l'ajuster aussi quand un voisin change de taille.

#### « Se tester » sur téléphone

La question, le schéma, les réponses et « Valider » sont visibles **ensemble, sans défilement**, téléphone droit et couché. Le message de correction ne cache ni les réponses ni le schéma. Tourner le téléphone garde les réponses. Le test se joue jusqu'au score final.

#### Contrôles avant d'enregistrer une page

À faire sur une page nouvelle **et** après toute modification de mise en page, en français et en anglais :

1. **Balayer les tailles de façon serrée**, pas seulement quelques formats de téléphone : 320 à 500 px de large pour 420 à 940 px de haut, puis 480 à 1320 px de large pour 300 à 500 px de haut, par pas de 20 à 30 px. Les défauts se cachent entre les formats courants, juste avant ou juste après un seuil.
2. À chaque taille, aucun bouton, champ ou texte ne **sort de sa zone**, n'en **recouvre** un autre, n'est **coupé** ni **caché** sous autre chose, et la page ne défile pas.
3. Dans **chaque état** : chaque onglet, panneau ouvert et replié, graphe affiché ou non, chaque menu ouvert, chaque message affiché (le plus long), noms et valeurs les plus longs.
4. **Au doigt** (mode appareil mobile de Chrome, F12) : refaire chaque geste de la page, puis tourner l'écran en cours d'utilisation.
5. **Ordinateur et tablette inchangés** quand la modification ne visait que le téléphone : comparer à 1280 × 720, 1920 × 1080, 820 × 1180 et 1024 × 768.
6. Regarder des captures de quelques tailles : un affichage peut être sans défaut mesurable et rester laid ou mal équilibré (grands vides, schéma trop petit).
7. Essayer sur un vrai téléphone avant la mise en ligne, iPhone compris si possible : le mode mobile de Chrome ne montre ni le vrai clavier ni les barres du navigateur.

---

## 4. Charte graphique

> **Référence graphique : les pages les plus récentes** — `dissolution/`, `champ_uniforme/`, `ondes/` (et `pression/`). En cas de doute ou de contradiction entre ce document et une page, ce sont ces pages qui font foi ; les anciennes pages ont été alignées sur elles.

### Couleurs

| Rôle | Valeur |
|---|---|
| Fond simulation | `#fdf8f0` (ivoire chaud) |
| Fond page (`body`) / panneau | `#e8e4de` (partout, comme fond de `body` et de `#panel` — l'ancien `#f0ede8` ne subsiste plus qu'en accent ponctuel dans certaines pages, ex. ligne alternée de tableau) |
| Fond graphes | `#faf9f6` |
| Bordures | `#c8c0b4` |
| Texte principal | `#2c3e50` |
| Texte secondaire / labels | `#7a8a96` |
| Accent bleu (charge, actif) | `#2a6aaa` |
| Accent terracotta (décharge, alerte) | `#b04020` / `#c05020` |
| Flèches de courant | `#cc2200` |
| Électrons | `#2a6aaa` (disque bleu, `−` blanc) |
| Ions positifs | `rgba(180,80,40,0.75)` (terracotta, `+` blanc) |
| Borne `+` | `rgba(210,100,20,1)` (orange) |
| Borne `−` | `rgba(40,80,180,1)` (bleu) |

### Typographie

Les tailles sont **volontairement grandes** pour la lisibilité en projection. Les valeurs `clamp()` assurent la responsivité.

| Rôle | Police | Taille / règle |
|---|---|---|
| Corps UI | `'Segoe UI', Arial, sans-serif` | `clamp(11px, 1.1vw, 14px)` sur `#panel` (toutes pages), `14px` au téléphone droit |
| Labels composants (circuit, canvas) | `bold monospace` | `28–36px` (calculé en JS selon taille canvas) |
| Valeurs instantanées | `bold tabular-nums` | `14–20px` |
| Labels / graduations graphes | `monospace` | `12–13px` |
| Titres de section panneau | `uppercase, letter-spacing: 1px` | `11px` (ou `0.78em` relatif) |
| Polices graphe (axes, valeurs) | — | ×2 par rapport à base canvas |
| Légende séries | — | ×1,5 par rapport à base canvas |
| Formules chimiques (`reaction.html`) | idem | `clamp(28px, 4vw, 52px)` |

### Layout

- **Grille principale** : `grid-template-columns: 1fr clamp(200px, 22vw, 300px)` (écriture unique)
  - Colonne gauche : simulation + graphes (flex column avec splitter draggable si applicable)
  - Colonne droite : panneau de contrôle, scrollable, hauteur 100 %, repliable par une flèche
  - Téléphone droit (500 px de large ou moins) : une seule colonne, panneau sous la scène (cf. §3 « Téléphone et tactile »)
- `overflow: hidden` sur `body` et `main` — pas de scroll page, conçu pour `100vh`
- **Pas de `<header>`** — le `<main>` occupe toute la hauteur du `body`
- Sur très petit écran, la zone simulation peut autoriser `overflow-y: auto` localement (cf. `reaction.html`)

---

## 5. Panneau de contrôle — charte (référence : ondes, champ_uniforme & dissolution)

Les pages les plus récentes (`ondes/`, `champ_uniforme/`, `dissolution/`) font référence pour le panneau droit. Toutes les tailles de police du panneau utilisent `clamp()` (jamais de px fixe pour un texte du panneau).

### Structure canonique du panneau (modèle `ondes/`, `champ_uniforme/`, `pression/`)

**Toutes les pages suivent cette structure** (uniformisation terminée en octobre 2026, cf. « État de l'uniformisation » plus bas). Une seule écriture sur tout le site : c'est ce qui permet d'appliquer partout le même CSS et le même script de sections repliables sans réglage page par page.

```
#panel
  ├── .panel-main-tabs              ← onglets principaux, seulement si la page en a
  │     └── #btn-panneau            ← flèche qui replie le panneau, au bout des onglets (cf. §3)
  ├── .panel-tete                   ← seulement si PAS d'onglets : .panel-title + #btn-panneau, hors scroll
  ├── #panel-body                   ← corps scrollable
  │     └── .panel-main-section     ← un par onglet (absent si pas d'onglets : les .panel-section sont alors directement dans #panel-body)
  │           ├── .panel-section    ← UNE section = un bloc
  │           │     ├── .section-title          ← toujours le 1er enfant du bloc
  │           │     └── contenu : .mode-tabs, .param-row, .btn-row, .btn…, .readout, .check-row…
  │           ├── .sep              ← séparateur, ENTRE deux .panel-section (jamais dedans)
  │           └── .panel-section …
  └── .panel-pied                   ← barre du bas, hors scroll : « Accueil » + « ? Aide » (§10)
                                       (pages pas encore migrées : ancien bandeau .panel-hint « Informations »)
```

**HTML type :**

```html
<div id="panel">
  <div class="panel-main-tabs">… <button id="btn-panneau">…</button></div>   <!-- si onglets, sinon .panel-tete -->
  <div id="panel-body">
    <div class="panel-main-section" id="section-xxx">

      <div class="panel-section">
        <div class="section-title">Contrôles</div>
        <div class="btn-row">
          <button class="btn btn-pause" id="btn-playpause" onclick="togglePause()">⏸ Pause</button>
          <button class="btn btn-raz" onclick="resetSim()">↺ RAZ</button>
        </div>
      </div>

      <div class="sep"></div>

      <div class="panel-section">
        <div class="section-title" data-repliable>Paramètres</div>
        <div class="param-row">
          <label>Masse <span class="param-value"><span id="lbl-m">1,0</span> kg</span></label>
          <input type="range" id="sl-m" min="0.1" max="5" step="0.1" value="1" oninput="onSliderM(this.value)">
        </div>
      </div>

      <div class="sep"></div>

      <div class="panel-section">
        <div class="section-title" data-repliable>Options</div>
        <div class="btn-stack">
          <button class="btn btn-toggle-one" id="btn-graph" onclick="toggleGraph()">Afficher graphe</button>
          <button class="btn btn-toggle-one" id="btn-lambda" onclick="toggleLambda()">Afficher la longueur d'onde</button>
        </div>
      </div>

    </div>
  </div>
  <div class="panel-pied">…</div>   <!-- barre Accueil + ? Aide, cf. §10 -->
</div>
```

**Règles :**

- **Chaque section est un `<div class="panel-section">`** dont le premier enfant est le `.section-title`. Pas de titre « à plat » directement dans `.panel-main-section` ou `#panel-body`, pas de `<div>` anonyme comme bloc de section.
- **Séparateur : `<div class="sep"></div>`**, placé entre deux `.panel-section` (pas de `<hr>`). Pas de séparateur avant la première section ni après la dernière.
- **Blocs affichés/masqués par le JS** (commandes propres à un mode, ex. `#bloc-fusee`, `#ctrl-disque`, `#section-oeil`) : un `<div id="…">` qui enveloppe une ou plusieurs `.panel-section` complètes (et leurs `.sep`). On ne coupe jamais une section en deux avec un tel bloc ; un élément isolé masqué par le JS à l'intérieur d'une section reste possible (`style="display:none"` sur cet élément). **Ce bloc est un simple conteneur** : pas de `display: flex`/`grid` ni de `gap` dans son CSS (sinon l'écart s'ajoute entre chaque section et chaque séparateur, cf. `#prin-1d-blocks` d'`interferences/`, qui ajoutait 12px partout). Son affichage est piloté par le JS via `style.display` (`''` / `'none'`).
- **Espacements portés par le CSS des composants, pas par des `style=` en ligne.** Les marges sont en bas des éléments (`margin-bottom`) ; les conteneurs `#panel-body`, `.panel-main-section` et `.panel-section` sont des blocs sans `gap` (ou `gap: 0`). Seul `style="display:none"` reste toléré en ligne, pour l'état initial d'un élément piloté par le JS.
- **Conteneurs en bloc, jamais en flex** : `#panel-body` (pages sans onglets), `.panel-main-section` (pages à onglets) et les blocs intermédiaires sont en `display: block`. En flex, les marges ne fusionnent pas (marge basse de la section + marge haute du `.sep` s'additionnent, la marge du dernier `.param-row` reste dans la section) : on obtenait ~35 px entre deux sections sur les pages sans onglets contre ~19 px sur les pages à onglets. En bloc, tout fusionne et l'espacement est identique partout. (`#panel-body` des pages à onglets peut rester flex : son seul enfant visible est la `.panel-main-section`, elle-même en bloc.)
- **Plusieurs boutons empilés** : les regrouper dans `.btn-stack` (au lieu de `style="margin-top:6px"` sur chacun). Boutons côte à côte : `.btn-row`.
- **Tous les boutons portent la classe `btn`** en plus de leur variante (`class="btn btn-toggle-one"`, jamais `btn-toggle-one` seul).
- **`.panel-title`** : présent uniquement sur les pages sans onglets principaux (les onglets tiennent lieu de titre), dans `.panel-tete` avec la flèche.
- **Onglets principaux** : chaque `.panel-main-section` est affichée/masquée par le JS (`style.display`, comme `ondes/`) ; les pages qui utilisent la classe `.visible` (titrage, reaction, radioactivite) peuvent la garder, c'est équivalent.

**CSS de référence (d'après `ondes/css/style.css`, plus `min-height: 0` et `overflow-x: hidden` sur `#panel-body`, repris de `titrage/`) :**

```css
#panel {
  background: #e8e4de;
  border-left: 1.5px solid #c8c0b4;
  display: flex; flex-direction: column;
  height: 100%;
  font-size: clamp(11px, 1.1vw, 14px);
  overflow: hidden;
}
#panel-body {
  flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden;
  padding: clamp(8px, 1vw, 14px) clamp(8px, 1vw, 12px);
  display: block;   /* PAS flex : voir « Conteneurs en bloc » dans les règles */
}
.panel-title {                      /* pages sans onglets uniquement ; .panel-tete et flèche : copier canon-newton/ */
  font-size: clamp(14px, 1.4vw, 17px); font-weight: 700; color: #2c3e50;
  text-align: center; letter-spacing: 0.3px;
}
.panel-section { margin-bottom: 8px; }
.section-title {
  font-size: 11px; font-weight: 700; text-transform: uppercase;
  letter-spacing: 1px; color: #7a8a96; margin-bottom: 7px;
}
.sep { border: none; border-top: 1px solid #c8c0b4; margin: 8px 0; }
.btn-row { display: flex; gap: 6px; }
.btn-row > .btn { width: auto; flex: 1 1 0; white-space: nowrap; }
.btn-row > .btn-raz { flex: 0 0 auto; }
.btn-stack { display: flex; flex-direction: column; gap: 6px; }
.param-row { display: flex; flex-direction: column; gap: 3px; margin-bottom: 10px; }
.readout { /* … */ margin-bottom: 8px; }
```

Le reste (onglets, sous-onglets, variantes de boutons, `.param-row`, `.readout`, `.panel-hint`) est détaillé dans les sous-sections suivantes.

**État de l'uniformisation (octobre 2026).** Démarche : une page à la fois, un commit « uniformisation du panneau » (rendu quasi identique) puis un commit « sections repliables ».

**Contrôle obligatoire à chaque page uniformisée — conteneurs intermédiaires.** Ne pas se limiter aux sélecteurs standards (`#panel-body`, `.panel-main-section`, `.panel-section`) : lister **tous** les éléments du panneau qui contiennent une `.panel-section` (blocs propres à un mode, sous-groupes, enveloppes d'onglet : `#prin-1d-blocks`, `#bloc-fusee`, `#zoom-section-3`, `#ctrl-milieux`…), retrouver **toutes** les règles CSS qui les visent (par id, par classe, dans les media queries), et vérifier qu'aucune ne leur donne `display: flex`/`grid` avec un `gap`, ni de `margin`/`padding` qui doublerait l'espacement canonique. Contrôle complémentaire : rechercher dans le CSS de la page toute règle `gap:` non nulle et s'assurer qu'elle ne vise pas un conteneur de sections.

| Page | État | Sections repliables |
|---|---|---|
| `pression/` | ✅ terminée | Paramètres (curseur de pesanteur intégré, section Options supprimée) |
| `condensateur/` | ✅ terminée | Paramètres, Valeurs instantanées (Options : un seul bouton) |
| `courant/` | ✅ terminée | Mesures (bouton « Masquer les mesures » supprimé, U toujours affichée sur le schéma), Options (Circuit contient le bouton principal) |
| `atome/` | ✅ terminée | Contrôles, Comparaison (dans cet ordre), Options, Légende (sortie d'Options dans sa propre section) |
| `cinematique/` | ✅ terminée | aucune (Piste et Graphes : une seule commande ; Voitures : contenu principal) |
| `dissolution/` | ✅ terminée | aucune (une seule commande par section) |
| `reaction/` | ✅ terminée | Options (×2 onglets), « Se tester » sorti dans sa propre section |
| `lentille/` | ✅ terminée | Paramètres optiques, Objet à l'infini, Options, Valeurs (bouton « Afficher les valeurs » supprimé), Légende des rayons |
| `lunette/` | ✅ terminée | Paramètres, Options, Valeurs (bouton supprimé) |
| `refraction/` | ✅ terminée | Affichage, Mesures (×2 onglets, boutons « Afficher les mesures » supprimés) |
| `diffraction/` | ✅ terminée | Paramètres expérimentaux / Paramètres, Options, Valeurs (×2 onglets, boutons supprimés ; avertissement d'angle déplacé dans Options) |
| `interferences/` | ✅ terminée | Paramètres, Graphes temporels, Options, Valeurs, Paramètres expérimentaux (×3 onglets) ; tous les boutons « Afficher les valeurs » supprimés — dans l'onglet 1D, déplier Valeurs affiche aussi les valeurs en M sur le canvas (événement `sectionrepliee`) |
| `ondes/` | ✅ terminée | Propriétés du milieu / de la corde, Options, Propriétés de l'onde (×3 onglets) ; boutons « Propriétés de l'onde » remplacés par la section du même nom (événement `sectionrepliee`) |
| `kepler/` | ✅ terminée | Paramètres de l'ellipse (1ʳᵉ et 2ᵉ lois), Affichage, Grandeurs, Mesures, Données du système, Loi des aires (**dépliée par défaut**, `data-repliable="ouvert"`) |
| `champ_uniforme/` | ✅ terminée | dans l'ordre : Trajectoire ; puis Conditions initiales (**dépliée par défaut**, `data-repliable="ouvert"`) et Forces en pesanteur, Condensateur et Particule (**dépliée par défaut**) en électrique ; Vecteurs, Équations, Valeurs. Le bouton « Graphe » est dans les commandes de la scène |
| `derivee/` | ✅ terminée | Paramètres, Encadrement (**dépliée par défaut**, `data-repliable="ouvert"`), Options, Mesures |
| `vecteurs/` | ✅ terminée | Comparer deux vecteurs, Décomposer (une seule ouverte à la fois), Affichage (**dépliée par défaut**, `data-repliable="ouvert"`) |
| `radioactivite/` | ✅ terminée | Paramètres (×2 onglets), Valeurs (bloc `#bloc-valeurs` masqué en mode automatique) |
| `cinetique/`, `equilibre/` | ✅ terminées | Paramètres, Quantités (nouvelle section : encarts « Quantités actuelles » des sims 1 et 2 sortis de Paramètres ; sur équilibre, avec le bouton « Quantités finales théoriques ») |
| `titrage/` | ✅ terminée, refaite en janvier 2027 | aucune (tout est visible : les commandes d'affichage sont dans une barre au-dessus de la zone centrale, celles de l'écoulement dans l'encadré Burette) |

**Classes utilitaires apparues pendant l'uniformisation** (à réutiliser plutôt qu'un `style=` en ligne) : `.param-row-speed { margin-top: 8px; margin-bottom: 0; }` pour le curseur de vitesse placé sous les boutons Lancer/Pause/RAZ ; `.param-row-after-btn { margin-top: 8px; }` pour un curseur placé juste sous un bouton ; `.progress-msg` pour un message texte sous des boutons d'action (`reaction/`) ; `.input-hint-after-btn { margin-top: 6px; }` pour une aide sous un bouton ; `.legend-swatch` + modificateurs `.sw-…` pour les échantillons de couleur d'une légende (`lentille/`), `.cr-…` pour ceux des cases à cocher (`refraction/`) ; `.overline` pour une grandeur algébrique surlignée.

### Onglets principaux (`.panel-main-tab`)

| Propriété | Valeur |
|---|---|
| `font-size` | `clamp(12px, 1.2vw, 15px)`, `font-weight: 700` |
| `padding` | `9px 4px` |
| Fond inactif | `#d4d0c8`, couleur `#8a9aaa` |
| Fond actif | `#e8e4de`, couleur `#2a6aaa` |
| Bordure active | `1.5px solid #b0a898`, bord bas fusionné avec `#panel-body` |

### Sous-onglets (`.mode-tab`)

| Propriété | Valeur |
|---|---|
| `font-size` | `clamp(12px, 1.2vw, 15px)`, `font-weight: 700` |
| `padding` | `8px 4px` |
| Fond inactif | `#dedad2`, couleur `#5a6a78` |
| Fond actif | `#2a6aaa`, couleur `#fff` |
| Bordure ensemble | `1px solid #c8c0b4`, `border-radius: 6px` |

### Titres de section (`.section-title`)

| Propriété | Valeur |
|---|---|
| `font-size` | `11px` (ou `0.78em`) |
| `font-weight` | `700` |
| `text-transform` | `uppercase` |
| `letter-spacing` | `1px` |
| Couleur | `#7a8a96` |

#### Sections repliables (toutes les pages)

But : alléger le panneau de droite. Un titre de section peut porter un petit chevron qui masque/affiche les commandes de la section. **Pliées par défaut.**

**Quelles sections ?** Seulement celles qui regroupent plusieurs commandes secondaires (typiquement « Options », « Paramètres »). **Ne pas** rendre repliable : une section à un seul élément (ex. slider « Vitesse d'animation », select « Réaction »), ni celles qui contiennent les boutons importants (Contrôles, Animation, Actions : Lancer / Pause / RAZ…), ni « Se tester » (ancien « Mode Test », renommé sur tout le site en janvier 2027 ; pour en sortir : « Quitter le test »). Chaque titre concerné est marqué à la main par l'attribut `data-repliable` ; les autres titres restent inchangés. **Section importante mais volumineuse** (ex. Encadrement de `derivee/`, qui porte l'action Δt → 0) : on peut la rendre repliable en la laissant **dépliée au chargement** avec `data-repliable="ouvert"`.

**Fonctionnement.** Le HTML du panneau n'est pas restructuré : au chargement, `js/sections-repliables.js` regroupe tout ce qui suit chaque `.section-title[data-repliable]` dans son `.panel-section` (structure canonique : le titre est le 1er enfant du bloc, donc tout le reste du bloc) dans un `<div class="section-body">`, ajoute un `<button class="section-toggle">` dans le titre, puis plie la section. Un clic sur le titre ou sur le chevron bascule. Les `id` des éléments déplacés sont conservés, donc le JS existant de la page n'est pas affecté.

Le script reste compatible avec l'ancienne structure « à plat » (titres et commandes frères directs, sections délimitées par un `.sep`) : il s'arrête au premier `.sep`, au `.section-title` suivant ou à un élément qui contient un `.section-title`. Ces garde-fous évitent qu'une section repliable n'avale la suivante.

**Le JS de la page ne doit pas masquer un titre repliable seul** (c'était le cas de `title-valeurs` dans `radioactivite/`, remplacé par le bloc `#bloc-valeurs`) : le contenu, déplacé dans `.section-body`, resterait visible. Masquer la `.panel-section` entière à la place.

**Agir sur la simulation au dépliage.** À chaque bascule (y compris le pliage initial au chargement), le script émet sur le titre l'événement `sectionrepliee` (`detail.repliee` : `true` si la section vient d'être pliée), qui remonte jusqu'à la `.panel-section`. Une page peut s'y abonner quand déplier une section doit aussi changer l'affichage de la simulation, ce qui permet de supprimer un bouton « Afficher… » même s'il agissait aussi sur le canvas. Exemple (`interferences/js/principe.js`) :

```js
document.getElementById('section-valeurs-prin').addEventListener('sectionrepliee', function (e) {
  simPrin.showValeurs = !e.detail.repliee;   // encarts du panneau + valeurs en M sur le canvas
  _prinUpdateValeurs();
});
```

L'écouteur doit être posé **avant** le chargement de `sections-repliables.js` (script de la page chargé avant, comme d'habitude).

**Implémentation sur une page** (après uniformisation du panneau) :

1. Marquer les titres : `<div class="section-title" data-repliable>Options</div>` — ou `data-repliable="ouvert"` pour une section dépliée au chargement.
2. Copier `refraction/js/sections-repliables.js` dans le `js/` de la page et le charger **après** le script principal (`ui.js`/`main.js`…) : `<script src="js/sections-repliables.js"></script>`
3. Ajouter ce CSS à la suite de `.section-title` / `.sep` :

```css
/* Sections repliables du panneau : titre inchangé + petit chevron discret */
.section-title[data-repliable] {
  display: flex; align-items: center; justify-content: space-between;
  cursor: pointer; user-select: none;
}
.section-title[data-repliable]:hover { color: #2a6aaa; }
.section-title.section-repliee { margin-bottom: 0; }   /* pas de vide sous un titre plié */
.section-toggle {
  flex: none; width: 18px; height: 18px; padding: 0; cursor: pointer;
  border: none; background: transparent; position: relative;
}
.section-toggle::before {            /* chevron vers le haut (déplié : un clic replie), vers le bas (replié : un clic déplie) */
  content: ''; position: absolute; left: 50%; top: 50%;
  width: 5px; height: 5px; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor;
  color: #7a8a96;
  transform: translate(-50%, -30%) rotate(-135deg); transition: transform .2s;
}
.section-title[data-repliable]:hover .section-toggle::before { color: #2a6aaa; }
.section-toggle[aria-expanded="false"]::before { transform: translate(-50%, -70%) rotate(45deg); }
.section-body.collapsed { display: none; }
/* Avant l'exécution de sections-repliables.js (1er chargement, scripts pas encore
   en cache) : masque déjà le contenu des sections qui seront pliées, pour qu'elles
   n'apparaissent pas dépliées une fraction de seconde. */
html:not(.sections-pretes) .section-title[data-repliable]:not([data-repliable="ouvert"]) ~ * { display: none; }
```

`.section-body` n'a **pas** de style propre dans la structure canonique : c'est un simple bloc, les marges des composants (`.param-row`, `.readout`…) s'y comportent exactement comme directement dans `.panel-section`, le rendu déplié est donc identique à l'original.

**Pas de « flash » au chargement.** Le script est chargé en fin de page : au tout premier chargement (fichiers pas encore en cache), le navigateur peut afficher le panneau avant de l'exécuter, et les sections apparaissaient dépliées une image avant de se replier. La dernière règle CSS ci-dessus masque d'emblée le contenu des sections qui seront pliées ; le script ajoute la classe `sections-pretes` sur `<html>` une fois la mise en place terminée, ce qui lève ce masquage.

**Choix de design (itérations validées avec l'utilisateur) :** pas de barre/fond/bordure autour du titre (« trop voyant »), pas de bouton rond (« moche ») ; chevron gris discret à droite du titre, bleu `#2a6aaa` au survol. Le sens du chevron suit la direction du contenu : **bas = replié (le contenu va descendre), haut = déplié** — jamais une flèche vers la droite. L'état n'est pas mémorisé entre deux chargements.

**Boutons « Afficher… » devenus inutiles.** Une section repliable remplit déjà la fonction des boutons de type « Afficher les valeurs », « Afficher les mesures », etc. dont le seul rôle est de montrer/cacher un bloc de commandes ou d'affichages du panneau : lors de l'implémentation sur une page, on peut les **supprimer**, en regroupant le bloc concerné sous un titre `data-repliable` (pliée par défaut = masqué, dépliée = affiché). Attention : cela ne vaut que pour un bouton qui masque un élément **du panneau**. Un bouton qui active/désactive un élément de la simulation ou du graphe (courbe, tangente, représentation des espèces, zoom…) reste nécessaire. Avant de supprimer un bouton, vérifier dans le JS de la page ce qu'il pilote et retirer proprement son `onclick`/ses références (`getElementById`) pour ne laisser aucune erreur JS. Le bloc qu'il masquait doit alors être visible par défaut (retirer son `style="display:none"`), c'est la section repliée qui le cache. **Cas mixte** (bouton « Afficher les valeurs/mesures » qui montre des valeurs à la fois dans le panneau et sur le canvas) : le supprimer quand même (choix de l'utilisateur), soit en laissant la valeur toujours affichée sur le canvas (`courant/` : U reste sur le schéma), soit en liant l'affichage canvas au dépliage de la section via l'événement `sectionrepliee` (`interferences/`, onglet 1D).

### Boutons (`.btn`)

Tous les boutons partagent : `width: 100%`, `border-radius: 6px`, `font-weight: 700`, `font-family: inherit`, `transition: transform 0.1s`, `:active { transform: scale(0.97) }`.

| Variante | Fond | Couleur texte | `font-size` | `padding` | Usage |
|---|---|---|---|---|---|
| `.btn-raz` | `#dedad2` | `#5a6a78` | `clamp(12px, 1.2vw, 15px)` | `9px 6px` | Remise à zéro |
| `.btn-primary` | `#2a6aaa` | `#fff` | `clamp(13px, 1.3vw, 16px)` | `11px 6px` | Action principale (bleu) |
| `.btn-green` | `#2a8a50` | `#fff` | `clamp(13px, 1.3vw, 16px)` | `11px 6px` | Action positive (vert) |
| `.btn-auto-run` / `.btn-lancer-gris` | `#2a6aaa` | `#fff` | `clamp(14px, 1.4vw, 18px)` | `12px 6px` | Lancer simulation (bleu, grand) |
| `.btn-play` | `#2a8a50` | `#fff` | `clamp(14px, 1.4vw, 18px)` | `10–12px 6px` | Play animation |
| `.btn-pause` | `#c08020` | `#fff` | `clamp(14px, 1.4vw, 18px)` | `10–12px 6px` | Pause animation |
| `.btn-ajouter` | `#d0e8d8` | `#1a4a2a` | `clamp(13px, 1.3vw, 16px)` | `9px 6px` | Ajouter une série |
| `.btn-toggle-one` | `#ece8e0` | `#5a6a78` | `clamp(12px, 1.2vw, 15px)` | `7–9px 6px` | Bascule option (actif : fond orangé `#fde8c8`, texte `#7a3a10`, bordure `#d0a060`) |
| `.btn-test-mode` | `#4a2a8a` | `#fff` | `15px` | `10px 6px` | Mode test (violet) |
| Désactivé (`:disabled`) | `#a0b8c8` | — | — | — | `cursor: not-allowed` |

### Paramètres (`.param-row`)

- `display: flex; flex-direction: column; gap: 3px; margin-bottom: 10px` (valeur de `ondes/` et `kepler/`)
- `label` : `font-size: clamp(12px, 1.15vw, 15px)`, `color: #2c3e50` ; valeur actuelle en `span` : `color: #2a5080; font-weight: 600`
- `input[type=range]` : `width: 100%; accent-color: #4a7aaa`
- `input[type=number/text]` : `width: 100%; padding: 5px 8px; font-size: clamp(13px, 1.3vw, 16px); border: 1px solid #c8c0b4; border-radius: 4px`
- `.input-hint` : `font-size: clamp(10px, 0.9vw, 13px); color: #7a8a96`

### Afficheurs valeur (`.readout`)

- Fond blanc, bordure `#c8c0b4`, `border-radius: 6px`, `padding: 7px 9px`, `margin-bottom: 8px`
- `.ro-label` : `font-size: clamp(11px, 1vw, 13px); color: #7a8a96`
- `.ro-value` : `font-size: clamp(15px, 1.6vw, 20px); font-weight: 700; color: #2a5080; font-variant-numeric: tabular-nums`

### Barre du bas (`.panel-pied`) — remplace le bandeau « Informations »

Depuis décembre 2026, le bandeau `.panel-hint` est remplacé, page par page, par une barre de deux boutons et le menu d'aide commun (§10). **Toute nouvelle page utilise la barre, jamais le bandeau.**

```html
<!-- Barre du bas : retour à la liste des simulations, aide (aide/aide.js) -->
<div class="panel-pied">
  <a class="panel-pied-btn" href="../" title="Retour à la liste des simulations">Accueil</a>
  <button class="panel-pied-btn panel-pied-aide" type="button" onclick="Aide.ouvrir()" title="Mode d'emploi de l'onglet et notions à explorer">? Aide</button>
</div>
```

- Dernier enfant de `#panel`, hors scroll. Styles dans `aide/aide.css`, rien à ajouter dans le CSS de la page.
- Libellé **« Accueil » sans symbole** (le ⌂ a été jugé moche).
- **Invitation à ouvrir l'aide** : à la première visite d'une page, `aide.js` insère un message encadré (`.aide-invitation`) juste au-dessus de la barre, relié par une flèche au bouton « ? Aide ». Il part au premier clic, n'importe où sur la page, et ne revient pas (`localStorage`, une clé par page). Rien à écrire dans la page. Pour le revoir pendant un essai : `localStorage.clear()` dans la console, puis recharger.

### Ancien bandeau bas de panneau (`.panel-hint`)

Règles conservées pour les pages pas encore migrées vers la barre du bas. À la migration, supprimer le bloc HTML, le bloc CSS « BANDEAU INSTRUCTIONS » et le code JS `toggleHint` (et ses appels dans la bascule d'onglets).

- Label du bandeau : **"Informations"** (renommé depuis "Instructions" sur toutes les pages)
- Hors scroll, collé en bas de `#panel`
- `.panel-hint-body` : `font-size: clamp(12px, 1.15vw, 15px); color: #5a6a78; background: #fff; border: 1.5px solid #b0a898`
- **Texte jamais coupé — défilement interne une fois déplié** (bug récurrent : un `.panel-hint-body` en `overflow: hidden` avec un `max-height` fixe coupe la fin du mode d'emploi, sans recours, dès que le texte s'allonge, que la police grandit — `clamp()` jusqu'à 15px en 1920×1080 — ou que le panneau rétrécit). Le `max-height` fixe ne sert qu'à l'animation d'ouverture ; une fois déplié, plafond relatif à la fenêtre et défilement (référence : `doppler/`, `pression/`, `cinematique/`, `circuits-continu/`) :
  ```css
  .panel-hint:not(.collapsed) .panel-hint-body {
    max-height: min(45vh, 360px);
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
  }
  ```
  plus la barre de défilement discrète (`::-webkit-scrollbar` 8px, pouce `#c8d4dc`, `scrollbar-width: thin`). Toute nouvelle page reprend ce bloc ; ne pas « corriger » en augmentant le `max-height`.
- `.panel-hint-title` : `11px`, uppercase, `letter-spacing: 1px`, et **doit pouvoir rétrécir** : `min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-right: 6px` (sinon le bouton ▲ déborde du panneau sur petite fenêtre)
- **Si `#panel` a sa propre `border-left`** (cas de `dissolution/`, `champ_uniforme/`, `ondes/`, `pression/` — `#panel-body`, lui, n'a pas de bordure) : mettre `border-left: none` sur `.panel-hint`. Sinon les deux bordures gauches (celle de `#panel` et celle de `.panel-hint`) se superposent sur une largeur fractionnaire (`clamp()`), et l'arrondi sous-pixel du navigateur les désaligne d'~1px — visible uniquement sur `.panel-hint` car c'est le seul élément à porter sa propre bordure à cet endroit.

---

## 6. Options graphiques avancées (ondes, champ_uniforme & radioactivité)

Les pages `ondes/`, `champ_uniforme/` et `radioactivite/` implémentent un ensemble d'outils interactifs sur les graphes tracés sur `<canvas>`. Ces fonctionnalités constituent la **référence** pour toute nouvelle page comportant un graphe. (`ondes/` n'a que le réticule.)

**Variante de `champ_uniforme/`, quand la place manque ou qu'il y a deux graphes** (`js/outils-graphe.js`) : un seul bouton « Outils ▾ », commun aux graphes affichés, ouvre un menu Tangente, Réticule, Zoom, Vue précédente ; l'outil agit sur le graphe où l'on clique. Le bouton prend le nom de l'outil actif, avec une croix pour le quitter (ou Échap). « Adapter » reste visible. La molette et deux doigts zooment, glisser déplace la vue. La pente de la tangente est la dérivée exacte, lue sur l'état du mobile. À 900 px de large ou moins, la barre tient sur une ligne : des signes remplacent les mots.

### Zoom par sélection rectangulaire

- **Activation** : bouton `🔍` (overlay en haut à droite du canvas), `font-size: 16px`, hauteur `30px`.
- **Comportement** : clic-glissé sur le canvas dessine un rectangle de sélection (contour `#2a6aaa`, fond semi-transparent). Au relâchement, la vue est recadrée sur la zone sélectionnée.
- **État actif** : le bouton passe en `background: #2a6aaa; color: #fff` (classe `.active`).
- **Mode exclusif** avec le réticule et la tangente : activer l'un désactive les autres.
- La vue courante est sauvegardée dans `state.viewHistory` avant chaque zoom.

### Bouton "Adapter" (autoscale)

- Bouton `🔍 Adapter` dans l'overlay graphe.
- Recalcule automatiquement les bornes d'axes pour englober toutes les données visibles.
- Préserve une marge de 5–10 % autour des données.
- `font-size: 13px`, même style que les autres boutons overlay.

### Vue précédente

- Bouton `←` dans l'overlay, désactivé (`opacity: 0.35; cursor: not-allowed`) s'il n'y a pas d'historique.
- Dépile `state.viewHistory` et restaure la vue précédente (utile après un zoom pour "reculer").

### Pan (déplacement) de la vue

- Hors mode zoom, **clic-glissé** sur le canvas déplace la vue (pan).
- Le curseur passe en `grab` / `grabbing`.
- L'état du pan (`dragging`, `startX/Y`, `startView`) est stocké dans un objet dédié (`autoPan` / `continupan`).

### Réticule libre

- **Activation** : bouton `+` (icône réticule, `font-size: 20px`) dans l'overlay.
- Affiche deux lignes croisées (horizontale + verticale) suivant le curseur sur le canvas.
- Une **bulle flottante** (`#reticule-tooltip`) affiche les coordonnées `(x, y)` en temps réel :
  - `font-size: 13px; font-family: monospace; background: #2c3e50; color: #fff; border-radius: 5px; padding: 5px 10px`
  - Position décalée pour rester dans le canvas.
- État actif : bouton en `background: #2a6aaa; color: #fff`.

### Tangente

- **Activation** : bouton `Tangente` dans l'overlay.
- En mode actif, un clic sur la courbe fige une tangente au point cliqué :
  - Calcul de la pente locale par interpolation des points voisins.
  - Tracé d'une droite de couleur contrastée.
  - **Étiquette figée** (`.tangente-label`) avec pente et ordonnée à l'origine, `font-size: 12px; font-family: monospace`, fond `rgba(44,62,80,0.85)`.
  - Bouton `×` dans l'étiquette pour supprimer la tangente individuelle.
- Plusieurs tangentes peuvent coexister (`state.tangentesFig[]`).
- Zones de détection des croix de fermeture stockées dans `tangenteCrossZones[]`.

### Splitter draggable (séparation simulation / graphe)

- Barre de `6px` entre la zone simulation (haut) et la zone graphes (bas), `cursor: row-resize`.
- Fond `#c8c0b4`, passe en `#2a6aaa` au survol et pendant le drag.
- Redimensionnement piloté par `pointermove` (pas `mousemove`), mis à jour via `requestAnimationFrame`.
- Au doigt : `touch-action: none`, et zone de saisie élargie par un `::before` dans `@media (pointer: coarse)` (le trait ne change pas).
- Permet à l'élève d'agrandir la zone qui l'intéresse selon la taille de son écran.

### Overlay "agrandir" le récipient (radioactivité — mode continu)

- Bouton `⛶` (position absolute, coin haut-droite du récipient) ouvre un **overlay pleine largeur gauche** (`#recipient-overlay`), masquant temporairement le graphe.
- L'overlay affiche le canvas des noyaux en grand avec les compteurs en grande police (`font-size: 64px` pour le temps, `56px` pour les stats).
- Bouton `✕ Réduire` pour fermer l'overlay.
- Utile en projection : l'enseignant peut zoomer sur l'échantillon pendant l'animation.

---

## 7. Conventions de développement

### Architecture des fichiers

Chaque simulation est désormais organisée en **dossier autonome** avec une arborescence classique :

```
nom-simulation/
├── index.html       ← structure HTML uniquement
├── ARCHITECTURE.md  ← documentation de l'architecture
├── css/
│   └── style.css    ← tout le CSS
└── js/
    ├── sim.js       ← état global + utilitaires physiques (chargé en premier)
    ├── circuit.js   ← rendu canvas principal + interactions
    ├── graph.js     ← graphes interactifs (zoom/pan/réticule)
    ├── ui.js        ← contrôles UI + boucle d'animation
    ├── doigt.js     ← seulement si le code n'écoute que la souris ou la molette (cf. §3)
    ├── panneau-repliable.js  ← flèches du panneau, commandes dans la scène (chargé après ui.js, cf. §3)
    └── defilement.js  ← barre de défilement au bon endroit, iPhone couché (chargé après panneau-repliable.js)
```

> **Référence d'architecture** : les dossiers `ondes/` et `champ_uniforme/` sont la référence pour toute nouvelle simulation (patterns les plus à jour : deep-linking par `#hash`, graphes interactifs, splitters). Consulter `ondes/ARCHITECTURE.md` avant de créer une nouvelle page.

Les anciennes simulations en fichier unique (`reaction.html`) conservent leur format d'origine. Toute **nouvelle** simulation adopte l'arborescence ci-dessus.

> **Simulations déjà migrées en arborescence** : `lentille/`, `lunette/`, `radioactivite/`, `reaction/`, `titrage/`, `condensateur/`, `pression/`, `champ_uniforme/`, `ondes/`, `dissolution/`, `diffraction/`, `cinetique/`, `equilibre/`, `kepler/`, `interferences/`, `atome/`, `derivee/`, `courant/`, `cinematique/`, `refraction/`, `electrochimie/`, `doppler/`, `circuits-continu/`, `canon-newton/`, `vecteurs/` (créées directement en arborescence).

### Bibliothèques externes vendorées (`libs/`)

Seule exception assumée à la règle « zéro dépendance externe » : le dossier **`libs/`** à la racine du site, **partagé** par toutes les simulations 3D (`diffraction/`, `interferences/`, et toute future page 3D) :

```
libs/
├── three.min.js      ← Three.js, build UMD/global r128
└── OrbitControls.js  ← contrôles de caméra
```

Ces fichiers sont **vendorés** (copiés dans le dépôt, pas chargés depuis un CDN) et inclus en `<script>` classiques **avant** `sim.js` — scope global, pas de modules ES, pour que les pages restent ouvrables en double-clic (`file://`) sans serveur, comme le reste du site. Une nouvelle page 3D réutilise `libs/` plutôt que d'en dupliquer une copie dans son propre dossier.

### Socle commun des pages de circuits (`editeur-circuits/`)

Deuxième exception, après `libs/`, à la règle « aucun fichier commun entre deux pages » : le dossier racine **`editeur-circuits/`** contient l'éditeur de schémas électriques, écrit pour servir à la page `circuits-continu/` et, plus tard, à la page « Circuits RLC » (`circuits/`, en préparation) :

```
editeur-circuits/js/
├── valeurs.js     ← lecture et écriture des valeurs (« 4,7 kΩ », « 100 µF »)
├── catalogue.js   ← types de composants : bornes, valeurs, préfixes
├── netlist.js     ← des positions sur la grille aux nœuds électriques ; courant des fils
├── signature.js   ← texte d'un circuit (lecture, écriture, validation)
├── edition.js     ← opérations pures sur un circuit (poser, relier, déplacer, pivoter, nommer…)
├── symboles.js    ← dessin des symboles normalisés
└── editeur.js     ← classe EditeurCircuit : palette, gestes, bulle, zoom, annuler, dessin
```

Scripts classiques en scope global, chargés **avant** le `sim.js` de la page par des chemins relatifs `../editeur-circuits/js/…` (double-clic préservé). **Le socle ne connaît aucune physique** : la page lui donne l'état de chaque composant (`etatDe(id)`) et reçoit ses modifications (`quandModifie`), chaque page garde son propre moteur de calcul. Toute modification du socle doit être essayée sur les deux pages — voir `circuits-continu/ARCHITECTURE.md` §10.

### Menu d'aide commun (`aide/`)

Troisième exception à la règle « aucun fichier commun entre deux pages » : le dossier racine **`aide/`** contient la fenêtre d'aide qui remplace le bandeau « Informations ».

```
aide/
├── aide.css   ← barre du bas (.panel-pied), fenêtre, index, fiches, cartes, badges de niveau
└── aide.js    ← objet global Aide : init, ouvrir, fermer ; index, recherche, pause, Illustrer
```

**Le socle ne contient aucun texte propre à une page** : chaque page écrit son contenu dans `js/aide-contenu.js` et le donne à `Aide.init(...)`. Toute modification de `aide/` doit être essayée sur toutes les pages déjà migrées. Règles de conception et de contenu : §10.

### Traduction (`i18n/`)

Quatrième exception : le dossier racine **`i18n/`**, chargé par les pages qui ont une version anglaise. Le français sert de clé (`trad('…')`), et la page `en/<adresse>/index.html` est **fabriquée** par `i18n/generer.py` : ne jamais la modifier. **Après toute modification d'une page listée dans `i18n/pages.json`, relancer `python i18n/generer.py <page>`** et traduire ce qu'il signale. Méthode complète : `i18n/METHODE.md`.


### Recherche de l'accueil (`accueil/`)

Cinquième dossier racine commun : **`accueil/`** lit les notions de toutes les pages pour la recherche de la page d'accueil. Les simulations n'en chargent rien. **Après toute modification d'une notion : `python accueil/indexer.py <page>`** (voir §9).

### Règles générales

- **Ordre de chargement JS** : `sim.js` → fichiers métier → `ui.js`. Tous les fichiers utilisent le scope global (pas de modules ES) — l'ordre est donc critique.
- Zéro dépendance externe (CDN toléré si vraiment nécessaire).
- **`requestAnimationFrame`** pour la boucle d'animation (~60 fps).
- Objet **`sim`** (ou `state`) central pour tout l'état de la simulation.
- **Redimensionnement** : fonction `resize()` appelée sur l'événement `resize` avec anti-rebond `requestAnimationFrame`.
- **Canvas et écrans haute densité (`devicePixelRatio`)** : dans toute fonction `resize()` qui pose `canvas.width`/`canvas.height`, multiplier ces deux valeurs par `window.devicePixelRatio || 1` (`canvas.width = Math.round(cssW * dpr)`) puis réappliquer `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` juste après — sinon le rendu est flou sur écran Retina/haute densité. Attention : l'attribut `canvas.width/height` devient alors des pixels **physiques**, donc toute lecture ailleurs dans le code qui l'utilisait comme taille logique (axes de graphe, conversion de coordonnées souris, `getAxDims(canvas.width, ...)`, etc.) doit être remplacée par `canvas.clientWidth`/`canvas.clientHeight` (toujours en pixels CSS, insensibles au dpr). Cas particulier : si le rendu manipule des pixels bruts (`createImageData`/`putImageData`, cf. `ondes/js/vagues.js`), cette API ignore `ctx.setTransform` et travaille toujours en pixels physiques — il faut alors dimensionner le buffer sur `canvas.width/height` (physique) tout en reconvertissant les coordonnées de la boucle en pixels CSS (`/ dpr`) pour les calculs physiques, et garder l'overlay vectoriel (source, balises, axes) en pixels CSS.
- Code entièrement **commenté en français** avec bandeaux de section `══════`.
- **Téléphone et tactile** : critères et contrôles du §3, dès la conception de la page.
- **Responsivité** : utiliser `clamp()` pour toutes les tailles qui doivent s'adapter, ne jamais fixer une dimension critique en `px` sans prévoir une valeur fluide. Hauteur de page : pattern `100vh` + repli `100dvh` (cf. §3).
- **Favicon commun** : toute page HTML inclut dans le `<head>` le favicon ⚛️ inline (aucun fichier externe) :
  ```html
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='0.9em' font-size='90'>⚛️</text></svg>">
  ```
- **Signature obligatoire** : tout fichier créé ou modifié doit porter la signature de l'auteur (voir ci-dessous).

### Signature des fichiers

Tout nouveau fichier **HTML**, **CSS** et **JS** doit inclure une signature d'auteur dès sa création.

**HTML** — commentaire juste après `<!DOCTYPE html>` + balises `<meta>` dans le `<head>` :

```html
<!DOCTYPE html>
<!-- ════════════════════════════════════════════════════
     Simulation pédagogique — Physique-Chimie Lycée
     Auteur  : Mathieu Berdous
     Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
════════════════════════════════════════════════════ -->
<html lang="fr">
<head>
  ...
  <meta name="author" content="Mathieu Berdous">
  <meta name="copyright" content="Mathieu Berdous — CC BY-NC 4.0">
  ...
</head>
```

**CSS** — bloc en tout début de fichier :

```css
/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */
```

**JS** — bloc en tout début de fichier (après `'use strict';` s'il est présent) :

```js
// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════
```

### Référencement (SEO)

Toute page **HTML autonome** destinée à être publiée (page d'accueil et chaque `index.html` de simulation) doit inclure, en plus du `<title>` :

- **Une `<meta name="description">`** dans le `<head>`, juste après `<meta name="copyright">` : une phrase courte et spécifique au contenu réel de la page (sujet + niveau), pas une reformulation générique du titre.
  ```html
  <meta name="description" content="Simulation interactive (Terminale) : ...">
  ```
- **Un `<h1>` juste après `<body>`**, reprenant le sujet de la page en une phrase. Comme les pages de simulation n'ont pas de `<header>` visible (cf. §3), ce `<h1>` est **masqué visuellement** via la classe `.sr-only` (reste lisible par les moteurs de recherche et les lecteurs d'écran, sans impact sur le layout) :
  ```html
  <body>
  <h1 class="sr-only">Simulation de ... — sujet complet de la page</h1>

  <main>
  ```
  La classe `.sr-only` doit être présente dans le `css/style.css` de la page (juste après la règle de reset) :
  ```css
  .sr-only {
    position: absolute;
    width: 1px; height: 1px;
    padding: 0; margin: -1px;
    overflow: hidden;
    clip: rect(0,0,0,0);
    white-space: nowrap;
    border: 0;
  }
  ```
- **Une entrée dans `sitemap.xml`** (à la racine du site), avec l'URL du dossier de la simulation :
  ```xml
  <url><loc>https://berdouspc.com/<dossier>/</loc><lastmod>AAAA-MM-JJ</lastmod></url>
  ```
  Le `<lastmod>` d'une page est à remettre à la date de son dernier commit (`git log -1 --format=%ad --date=short -- <dossier>`).
  Le fichier `robots.txt`, également à la racine, pointe vers ce sitemap — il n'a pas à être modifié. **Toute nouvelle simulation publiée doit être ajoutée au sitemap**, sinon elle reste invisible pour l'indexation.

### Suivi d'audience (GoatCounter)

Toute page **HTML autonome** destinée à être publiée (page d'accueil `index.html` et chaque `index.html` de simulation) doit intégrer le script de tracking **GoatCounter**, juste avant la fermeture de `</body>` (après tous les `<script>` métier) :

```html
<script data-goatcounter="https://berdous-pc.goatcounter.com/count"
        async src="https://gc.zgo.at/count.js"></script>
</body>
</html>
```

- Ne pas modifier l'URL (`berdous-pc.goatcounter.com`) ni ajouter d'attributs supplémentaires.
- Doit être présent sur **toute nouvelle page créée**, en plus des pages existantes qui l'ont déjà (voir section 8).

---

## 8. Simulations réalisées

| Dossier / Fichier | Sujet | Niveau | Format | Particularités |
|---|---|---|---|---|
| `derivee/` | La dérivée d'une fonction — taux de variation, sécante et tangente | Première/Terminale | **Arborescence** | `sim.js` + `courbe.js` + `graph.js` + `ui.js` ; page sans onglets. Catalogue de fonctions au choix (trajectoire verticale, oscillateur, décharge de condensateur, fonction cube) défini entièrement dans `FONCTIONS` (panneau et unités construits à partir de la définition) ; point M déplaçable sur la courbe, points A/B encadrants réglés par Δ (slider quadratique pour approcher 0 finement), sécante → tangente, animation « Δt → 0 », zoom logarithmique jusqu'à ×2000 recentré sur M (la courbe se confond avec sa tangente), cotes Δt/Δf, graphe optionnel de la fonction dérivée à axe des abscisses aligné sur le graphe principal, splitter draggable — voir `derivee/ARCHITECTURE.md` |
| `vecteurs/` | Outils mathématiques : vecteurs — coordonnées, somme, décomposition, produit scalaire | Seconde/Première | **Arborescence** | `sim.js` + `plan.js` + `bulle.js` + `questions.js` + `test.js` + `ui.js` ; page sans onglets. Plan Oxy vide à l'ouverture où l'on trace les vecteurs (touche V), bulle du vecteur sélectionné (norme, angle, coefficients, renommer), combinaison de vecteurs avec construction bout à bout animée, comparaison de deux vecteurs, décomposition ; mode test en physique (vitesse, forces, variation de vitesse, travail), réponses avec unité, définitions de v et de Δv au choix — voir `vecteurs/ARCHITECTURE.md` |
| `circuits-continu/` | Circuits électriques en courant continu — éditeur de circuits calculés en direct | Seconde | **Arborescence** | Éditeur commun `editeur-circuits/` (§7) + `sim.js` + `moteur.js` (analyse nodale modifiée, TR-BDF2, diodes à seuil, moteur à f.c.é.m., fusible, temps réel) + `prereglages.js` + `ui.js` + `export-image.js` ; page sans onglets. Palette (générateur, pile, lampe, moteur, résistance, fusible, interrupteur, inverseur, condensateur, diode, DEL, ampèremètre, voltmètre) glissée sur une grille 40 × 30, fils tirés d'une borne à l'autre, nœuds créés sur un fil ; sélection multiple, copier-coller, annuler / refaire, rotation à la molette, vue zoomable et déplaçable, bulle de réglage placée là où elle cache le moins ; calcul en direct et en temps réel (charge et décharge des condensateurs comprises), lampes qui éclairent, DEL, afficheurs à 3 chiffres des appareils branchés en vrais dipôles (COM / A, COM / V), composants hors boucle grisés, court-circuit et grillage signalés, moteur qui tourne (démarrage, blocage, sens inversé), fusible qui fond (Remplacer) ; deux vues, Schéma (symboles normalisés) et Montage (composants de TP dessinés, qui tournent d'un bloc ; bouton Inverser pour les polarisés) ; points nommés, couleur des potentiels, sens du courant, flèches de tension nommées (U_AB) ; circuits tout prêts ; import / export d'un circuit en texte (« signature », lignes `POINT`, `NOEUD` toujours lu), lien `#c=`, fichier `.txt`, nom du circuit, verrou ; export en image sur fond blanc (aperçu, options, copie, PNG, PDF) ; deep-linking `#p=<préréglage>` — voir `circuits-continu/ARCHITECTURE.md` |
| `condensateur/` | Circuit RC — charge/décharge condensateur plan | Terminale | **Arborescence** | Splitter draggable, zoom/pan/réticule sur graphes, animation courant et électrons |
| `courant/` | Courant électrique — modèle microscopique dans un fil (conducteur, isolant, semi-conducteur) | Seconde/Première | **Arborescence** | `sim.js` + `fil.js` + `ui.js` ; page sans onglets, sans graphe. Trois matériaux au choix (boutons Conducteur / Isolant / Semi-conducteur). **Conducteur** : modèle de Drude « lycée », réseau d'ions FIXE en empilement compact (colonnes alternées 3 / 2 en quinconce), électrons à énergie cinétique d'agitation constante dont la direction est redistribuée à chaque choc — vitesse de dérive v = a·τ proportionnelle à U ; un électron libre par atome, neutralité tenue à tout réglage et à tout redimensionnement. **Isolant** : électrons liés en orbite autour de leur noyau, orbites déformées en ellipses par la tension (oscillateur amorti), courant seulement transitoire. **Semi-conducteur** : ionisation thermique (électrons libres + lacunes), recapture par attraction, sauts de lacune sous tension, température à 8 crans (100 à 1000 K, affichée en K et en °C). Schéma du circuit fermé (générateur + interrupteur) relié par des traits de loupe au fil agrandi, flèche du sens conventionnel, cote de tension, tous pilotés par un unique `currentSign()`. Curseurs tension signée / résistance (conducteur) / température (semi-conducteur), suivi d'un électron (et d'une lacune), flèches du sens des électrons, mesures U/I/vitesse de dérive dans une section repliable du panneau (U toujours affichée sur le schéma) — voir `courant/ARCHITECTURE.md` |
| `lentille/` | Lentille mince convergente/divergente — construction géométrique | Seconde/Première | **Arborescence** | `sim.js` + `draw.js` + `construction.js` + `ui.js` ; mode Construction en étapes commentées, drag objet/lentille/écran, mode infini avec animation, multi-points, tableau conjugaison, cadres viewfinder avec `drawGlowLetter` ; aide dans `js/aide-contenu.js` (6 notions) |
| `lunette/` | Lunette astronomique — deux lentilles, mode afocal | Terminale | **Arborescence** | `sim.js` + `draw.js` + `construction.js` + `ui.js` ; mode Construction en huit étapes commentées, drag/pan/zoom molette, animation propagation, réglage oculaire interactif |
| `radioactivite/` | Décroissance radioactive — modèle des dés | Terminale | **Arborescence** | `sim.js` + `draw.js` + `ui.js` ; Mode Discret (Libre + Auto) et Mode Continu, zoom/pan/réticule/tangente/autoscale sur graphes, splitter draggable, overlay récipient agrandi, multi-séries avec légende — voir `radioactivite/ARCHITECTURE.md` |
| `reaction/` | Réactions chimiques — stœchiométrie & réactif limitant | Seconde/Première | **Arborescence** | Mode Équilibrage + Mode Réactif limitant, modèles moléculaires 2D animés, mode test avec score, découpée en `css/style.css` + `js/data.js` + `js/sim.js` + `js/ui.js` + `index.html` |
| `cinetique/` | Cinétique chimique — modèle des chocs efficaces A + B → C + D | Terminale | **Arborescence** | Mouvement moléculaire, réaction au contact, suivi en temps réel du nombre de molécules, mode 2 simulations comparées |
| `titrage/` | Titrage colorimétrique, pH-métrique, conductimétrique | Première/Terminale | **Arborescence** | Voir `titrage/ARCHITECTURE.md`, et `titrage/refonte.md` pour les décisions de l'auteur. « Se tester » : en pH et en conductimétrie, l'élève prépare le montage et construit la courbe à partir de son tableau de mesures |
| `pression/` | Gaz parfait — modèle cinétique de la pression (onglet Pression) et transformations (onglet Transformations) | Terminale (Pression), CPGE (Transformations) | **Arborescence** | Onglet **Pression** : `sim.js` + `recipient.js` + `ui.js` ; collisions élastiques 2D détectées en O(N) par **grille spatiale**, PV=nRT, chocs/s sur les 4 parois ; **piston déplaçable à la souris** (en plus des boutons), curseur de vitesse d'animation, volume affiché en litres, bloc d'informations en deux tableaux, responsivité par **container queries**. Onglet **Transformations** (première page de niveau CPGE, terminé en novembre 2026 selon `pression/PLAN_TRANSFORMATIONS.md`) : gaz découpé en 80 tranches (lagrangien 1D, célérité réelle du son), piston tenu (vérin) ou libre, air de l'enceinte ou masses et sable, sources et paroi du fond (isolant, peu conductrice, conductrice), transformations brutales, en N pas ou réversibles, à la main ; cycles Aller-retour, Carnot, Stirling, Lenoir ; diagrammes P(V) et T(S), T, P, V(t), tableau gaz / extérieur, frise des étapes et Bilan (ΔU = W + Q, ΔS = S_e + S_c) ; ralenti jusqu'à ×1/5000, molécules pilotées par le modèle ; scripts préfixés `tf-` ; deep-linking `#pression` / `#transformations` — voir `pression/ARCHITECTURE.md` |
| `champ_uniforme/` | Mécanique : vecteurs cinématiques — champ de pesanteur & champ électrique uniforme | Terminale | **Arborescence** | Référence d'architecture, refaite en décembre 2026 ; `sim.js` (trajets calculés par formules exactes) + `draw.js` + `vue.js` (cadrage, zoom, déplacement) + `prises.js` (ballon et v₀ réglés dans la scène, trajectoire fantôme) + `epingles.js` + `fiches.js` (coordonnées d'un point, fiche déplaçable) + `legende.js` (simulations sauvegardées) + `valeurs.js` (valeurs et équations) + `graph.js` + `outils-graphe.js` (zoom, réticule, tangente) + `saisie.js` (copie propre à la page) + `ui.js` ; onglets Champ de pesanteur / Champ électrique, repères Orthonormé/Adapté, vues Oxy et projections x/y, armatures parallèles ou perpendiculaires, frottements et vent, jusqu'à 5 simulations comparées, graphes d'énergie, deep-linking via `#champ-pesanteur` / `#champ-electrique` |
| `canon-newton/` | Mécanique : canon de Newton — de la chute à la mise en orbite | Terminale | **Arborescence** | `sim.js` + `scene.js` + `ui.js` ; page sans onglets. Canon au sommet d'une montagne de 0 à 1 000 km dessinée à l'échelle de la Terre ; hauteur, angle (0 à 90°) et vitesse initiale (0 à 12 km/s) au curseur ou au clavier ; trajectoire exacte (chute, orbite, départ sans retour), tirs précédents gardés à l'écran ; zoom logarithmique centré sur la montagne, du ras du sol à la Terre entière ; vecteurs vitesse, accélération et force — voir `canon-newton/ARCHITECTURE.md` |
| `cinematique/` | Mécanique : cinématique en 1 dimension — position, vitesse et accélération | Terminale | **Arborescence** | `sim.js` + `graph.js` + `piste.js` + `ui.js` ; page sans onglets. Course de 1 à 3 voitures à accélération constante (x₀, vₓ₀, aₓ réglables) sur une piste vue du dessus (longueur réglable, arrêt après la ligne) ; graphes x(t), vₓ(t), aₓ(t) cochables (un, plusieurs ou aucun) tracés dans un seul canevas découpé en cases, qui s'écrivent pendant la course ; avec x(t) seul, chaque voiture est tenue à la hauteur de son point de courbe (géométrie fixe `geoPiste`) ; tangente au point courant pendant l'animation, tangentes figées au clic, lecture des coordonnées au survol, étiquettes anti-chevauchement ; commandes Lancer/Pause, RAZ, vitesse et rembobinage maintenu comme `derivee/` — voir `cinematique/ARCHITECTURE.md` |
| `ondes/` | Propagation d'ondes — corde, onde sonore (tube), ondes de surface | Première/Terminale | **Arborescence** | Référence d'architecture ; `sim.js` + `tube.js` + `graph.js` + `ui.js` ; onglets Corde/Son/Vagues, sélection de particules par proximité (Ctrl/Maj+clic), mode pression colorée, graphes ΔP(x)/ΔP(t) avec zoom/pan/tangente, deep-linking via `#corde` / `#son` / `#vagues` — voir `ondes/ARCHITECTURE.md` |
| `dissolution/` | Solutions aqueuses — mécanisme de dissolution (NaCl) & quantités de matière | Première | **Arborescence** | Onglets Mécanisme/Dissolution ; animation microscopique scriptée (coupelle, verre, zoom), plein écran type lecteur vidéo, tableau d'avancement ; deep-linking via `#mecanisme` / `#dissolution`. Onglet Dissolution : mouvement brownien + répulsion locale entre espèces dissoutes, légende overlay HTML, libellés coupelle/verre dynamiques selon le soluté |
| `diffraction/` | Diffraction — ondes de surface (cuve à ondes) & diffraction de la lumière (modélisation 3D par une ouverture : fente/carré/cercle/fil) | Terminale | **Arborescence** | `sim.js` + `surfaces.js` (onglet Ondes de surface) + `scene.js` (rendu 3D Three.js, onglet Ondes lumineuses) + `graph.js` + `ui.js` ; onglet Ondes de surface : vue de dessus de la cuve, ouverture réglable, calcul de l'angle de diffraction avec avertissement si hors de portée de la cuve, point de mesure M déplaçable, coupe verticale draggable, graphes Amplitude(t)/Amplitude(y), splitter draggable, zoom par slider à crans ; onglet Ondes lumineuses : calcul de la figure de diffraction via FFT, enveloppe 3D du faisceau, mode lumière blanche avec décomposition spectrale, formes d'ouverture multiples, mesures d/D/L, graphe I(x) lié à la vue Écran ; deep-linking via `#surfaces` / `#lumineuses` — voir `diffraction/ARCHITECTURE.md` et `diffraction/PISTES_EVOLUTION.md` |
| `kepler/` | Les trois lois de Kepler — ellipse et vocabulaire, loi des aires, loi des périodes | Terminale | **Arborescence** | `sim.js` + `orbites.js` + `graph.js` + `ui.js` ; 3 onglets (1 par loi) : ellipse paramétrable (a, e) avec foyers/axes/distances r+r′, balayage d'aires pendant Δt (jusqu'à 6 aires comparées, en ua²), systèmes réels animés (Mercure→Mars, Jupiter→Neptune, lunes de Jupiter) + graphe T/a à axes réglables (T, T², T³ / a, a², a³) avec détection automatique de l'alignement T² = k·a³ ; mouvement képlérien exact (équation de Kepler résolue par Newton) ; deep-linking via `#premiere-loi` / `#deuxieme-loi` / `#troisieme-loi` — voir `kepler/ARCHITECTURE.md` |
| `equilibre/` | Équilibre chimique — réaction réversible A + B ⇌ C + D, modèle des chocs efficaces | Terminale | **Arborescence** | Dérivée de `cinetique/` (récipient + graphe, mode 1/2 simulations) ; 2 sliders de probabilité (A+B, C+D) remplacent température/catalyseur, 4 quantités initiales réglables (A/B/C/D), pas de fin de réaction (équilibre dynamique) ; quotient de réaction Q<sub>r</sub> et constante K = probAB/probCD, quantités théoriques à l'équilibre en pointillés sur le graphe ; **frise** dédiée (`js/frise.js`) : axe log de Qr avec repères K / Qr moyenné / Qr instantané ; rayon des molécules dépendant de N (`molRadiusFrac`) — voir `equilibre/ARCHITECTURE.md` |
| `interferences/` | Interférences — trous/fentes d'Young (modélisation 3D) & interférences d'ondes de surface (cuve à ondes) | Terminale | **Arborescence** | Dossier dupliqué depuis `diffraction/` puis adapté (même pipeline FFT et rendu 3D), mais **aucun fichier commun** : `sim.js` + `scene.js` (rendu 3D Three.js) + `surfaces.js` + `graph.js` + `marche.js` + `principe.js` + `temporel.js` + `ui.js` ; 3 onglets — **Interférences en 1D** (mode 1D : deux haut-parleurs sur un axe et un micro déplaçable, trois bandes y₁ / y₂ / y₁+y₂, représentation en courbe de surpression ou en gaz de particules, λ et amplitudes réglables, enveloppe, repères d'interférences, cotes S₁M/S₂M et différence de marche, graphes temporels y(M,t) en fenêtres flottantes ; représentation Temporelle au choix : y₁(t), y₂(t), y₁+y₂ figés, décalage Δt réglable, T et amplitudes, flèches T et Δt, comparaison Δt/T ; mode 2D en placeholder), **Ondes de surface** (2 sources ponctuelles vues de dessus, en phase, déphasées ou de fréquences différentes, champ précalculé P/Q par géométrie, λ et écartement b réglables, sources activables séparément, distances S₁M/S₂M et différence de marche, zones d'interférences, vue plongeante 3D, graphe y(t), zoom et vitesse d'animation), **Ondes lumineuses** (figure d'interférences par FFT, enveloppe 3D du faisceau, fentes ou trous d'Young, écartement b 0,1–1 mm, mode lumière blanche, graphe I(x), point M et schéma de la différence de marche en vue Écran) ; deep-linking via `#principe` / `#surfaces` / `#lumineuses` — voir `interferences/ARCHITECTURE.md` |
| `refraction/` | Réfraction — lois de Snell-Descartes (réflexion, réfraction, réflexion totale) et dispersion par un prisme | Seconde | **Arborescence** | `sim.js` + `dioptre.js` + `prisme.js` + `ui.js` ; onglets Snell-Descartes / Prisme. Onglet Snell-Descartes à deux modes : **Deux milieux** (milieux au choix dans une liste avec indices, ou indice saisi librement → « Personnalisé », bouton inverser, laser orientable au curseur au dixième de degré ou à la souris) et **Demi-disque** (demi-disque de plexiglas d'indice réglable sur un rapporteur papier ; laser, disque et rapporteur tournent indépendamment à la souris, angles toujours mesurés par rapport à la vraie normale, aimantation à 5° et du rapporteur sur la normale). Luminosité des rayons réfléchi/réfracté selon les coefficients de Fresnel, arcs i / i′ / r masquables, mesures (masquées par défaut) i, i′, r et angle limite. Onglet **Prisme** en **salle noire** : lumière blanche (121 longueurs d'onde, couleurs additives, éventail coloré) ou monochromatique (λ réglable 400–700 nm), matériau au choix (indice selon la loi de Cauchy), angle au sommet, rotation et angle d'incidence réglables (le curseur i fait tourner la source autour du point d'incidence), source déplaçable et orientable à la souris, zoom molette jusqu'à ×50 (en vue zoomée, le glisser déplace la vue et la loupe est masquée), boutons spectre continu / discret (6 couleurs), réflexion totale suivie dans le prisme, écran avec **loupe ×10** sur le spectre, mesures n rouge/violet, incidence, déviations ; deep-linking via `#snell-descartes` / `#prisme` — voir `refraction/ARCHITECTURE.md` |
| `atome/` | Structure électronique des atomes et des ions — 3 premières lignes du tableau périodique (H → Ar) | Seconde | **Arborescence** | `sim.js` (données `ELEMENTS` / `SUBSHELLS`) + `draw.js` + `ui.js` + `test.js` ; tableau périodique cliquable, noyau 3D en empilement compact **rotatif à la souris** (trackball), cercles de sous-couches à échelle commune à tous les éléments, configuration électronique colorée, option « sous-couches vides », vue **éclatée** du noyau et vue **charge** (protons/électrons) animées nucléon par nucléon, mode **Comparer** (zone de schéma coupée en deux), **mode test** (quiz) — voir `atome/ARCHITECTURE.md` |
| `electrochimie/` | Oxydoréduction (lame métallique dans une solution d'ions métalliques), piles et électrolyse | Première (Terminale pour l'onglet Pile) | **Arborescence** | `sim.js` (table `METAUX` des couples, commune aux deux onglets) + `becher.js` + `loupe.js` + `pile.js` + `pile-loupe.js` + `ui.js` ; onglets Oxydoréduction / Pile et électrolyse (**ce dernier aux paliers 1 à 4, terminé** : piles Mⁿ⁺/M et à gaz (H⁺/H₂, O₂/H₂O sur platine) à deux béchers, préréglages Daniell… et montages libres, voltmètre / ampèremètre + résistance, lampe ou générateur réglable (bornes inversables, seuil d'électrolyse) / interrupteur, pont salin amovible, recharge d'une pile, électrolyses en cuve unique (anode soluble : affinage du cuivre, zingage ; avec l'eau : eau, chlorure de sodium, sulfate de cuivre ; cuve libre : solution et électrodes graphite, platine ou métal) par la règle « réduction / oxydation la plus facile, eau comprise » avec surtensions des gaz et exception Cl⁻, pile à combustible H₂–O₂, tension par Nernst (pH compris) en coulisse, usure jusqu'à épuisement en temps accéléré, bulles et volumes de gaz, loupes cliquables sur les électrodes (molécules d'eau, bulles), le pont salin ou la membrane et le fil ; accumulateur au plomb : décharge sur une lampe, charge par le générateur, sulfate de plomb sur les plaques, acide qui se dilue, électrolyse de l'eau en fin de charge, mailles Pb / PbO₂ / PbSO₄ dans la loupe). Onglet Oxydoréduction : 7 métaux (Mg, Al, Zn, Fe, Pb, Cu, Ag) × 7 solutions au choix, cas sans transformation inclus ; lame glissée à la souris dans le bécher (entrée par le haut seulement) ou bouton Plonger/Retirer ; couleur de la solution, usure de la lame et dépôt (taches, aiguilles pour Ag et Pb) pilotés par un avancement qui se stabilise ; **loupe** sur la surface en **cycle scénarisé** (l'ion oxydant se colle contre l'atome de la lame avec lequel il réagit, jamais sur le dépôt ; transfert des électrons dans le métal ; l'ion formé part en diagonale vers le bas, l'atome formé reste là où l'ion s'est collé ; un cycle = l'équation de la réaction sur une même zone, ex. 2 Ag⁺ de part et d'autre d'un Cu ; au plus deux cycles légèrement décalés ; pas de texte d'étape), ligne correspondante surlignée dans les équations, couche de dépôt qui se détache en plaque et tombe, ions de fond estompés ; options électrons et ions spectateurs ; bloc HTML des couples, demi-équations et équation de la réaction sous la scène ; deep-linking via `#oxydoreduction` / `#pile-electrolyse` — voir `electrochimie/ARCHITECTURE.md` |
| `doppler/` | Effet Doppler — démonstration de la formule (vue de profil) ; onde sonore en vue de dessus | Terminale | **Arborescence** | `sim.js` + `profil.js` + `dessus.js` + `ui.js` ; onglet **Principe** : vague vue de côté, eau plate à t = 0, émetteur E (flotteur à cheval sur la surface) qui se rapproche ou s'éloigne d'un récepteur fixe R, onde émise des deux côtés (train serré devant, étiré derrière), modèle entièrement analytique en fonction de la date (temps parcourable dans les deux sens), front de l'onde et début du motif 2 suivis, cotes λ_E, v_E·T_E et λ_R qui se construisent puis λ_R qui voyage avec le premier motif, frise des instants (émissions / réceptions, T_E et T_R) que l'on fait glisser, boutons Lecture et Étape, démonstration écrite en cinq lignes qui s'allument au fil de l'animation ; onglet **Effet Doppler** (`dessus.js`, autonome, vue de dessus) : onde sonore ralentie, émetteur et récepteur que l'on fait glisser ou qui se déplacent seuls (vitesse au curseur, direction en tirant la pointe du vecteur vitesse, rebond aux bords), crêtes circulaires centrées sur leur point d'émission, supersonique autorisé (cône de Mach), célérité c et fréquence f_E réglables, deux écrans d'oscilloscope déplaçables (signal émis, signal reçu, même base de temps), fréquence reçue mesurée ; deep-linking via `#demonstration` / `#vue-de-dessus` — voir `doppler/ARCHITECTURE.md` |

---

## 9. Page d'accueil (`index.html`)

Le fichier `site/index.html` est la **page d'accueil** du site. C'est un fichier HTML autonome, à part `i18n/i18n.js` (menu de langue) et `accueil/recherche.js` (recherche).

### Structure

- **Layout** : `flex-column` sur `body` (`min-height: 100vh`, repli `min-height: 100dvh`) — scroll autorisé (contrairement aux simulations).
- **Grille CSS** (`.page-body`) : panel de filtres à gauche (`<aside>`), champ de recherche puis cartes (`<main>`) à droite. Téléphone debout (≤ 500 px) : recherche et bouton « Filtrer » sur une ligne, puis filtres dépliés, puis cartes.
- **Footer fixe en bas** de page (Mathieu Berdous · CC BY-NC 4.0).

### Cartes (`<a class="card">`)

Chaque simulation est représentée par une ou plusieurs cartes. Les simulations avec plusieurs onglets principaux ont **une carte par onglet**.

Structure d'une carte :
```
.card                         ← <a> cliquable, fond coloré selon discipline
  .card-meta                  ← ligne du haut
    .card-theme               ← thème en majuscules (ex: "Électricité")
    .card-level               ← badge(s) de niveau (Seconde / Première / Terminale)
  .card-title                 ← titre de la carte (ex: "Circuit RC")
  .card-preview               ← image de prévisualisation (screenshot 800 px de large max recommandé)
    img                       ← src dans assets/previews/<nom>.jpg, avec width/height et loading="lazy"
  .card-desc                  ← description courte
```

**Couleurs par discipline :**
- Physique : fond `#fdf4ee` (terracotta), `card-theme` `#b04020`
- Chimie : fond `#f2f7fd` (bleu), `card-theme` `#2a6aaa`
- Maths : fond `#f7f3fd` (violet pastel), `card-theme` `#7a5aa8`

**Attributs `data-*`** sur chaque `.card` pour le filtrage JS :
- `data-discipline` : `"physique"`, `"chimie"` ou `"maths"`
- `data-theme` : `"outils-mathematiques"` | `"electricite"` | `"optique"` | `"radioactivite"` | `"transformations-chimiques"` | `"dosages"` | `"solutions-aqueuses"` | `"thermodynamique"` | `"ondes"` | `"mecanique"` | `"constitution-matiere"`
- `data-levels` : niveaux séparés par espace, ex: `"seconde premiere"` (valeurs : `seconde`, `premiere`, `terminale`, `cpge`)

Chaque valeur `data-theme`/`data-value` est le libellé affiché mis en kebab-case (accents retirés) — pas de slug arbitraire déconnecté du texte visible.

Cinétique chimique et Équilibre chimique sont des **cartes** du thème `"transformations-chimiques"` — ce ne sont pas des thèmes à part entière, il n'existe pas de `data-theme="cinetique"` ni `"equilibre"`.

### Panel de filtres

Trois groupes de checkboxes (**toutes décochées par défaut**) :
- **Niveau** : Seconde, Première, Terminale, CPGE (badge `.level-cpge`, rose : fond `#f4dde8`, texte `#7a1a4a`)
- **Discipline** : Physique, Chimie, Maths
- **Thème** : Outils mathématiques (`data-value="outils-mathematiques"`, cartes : Dérivée, Vecteurs), Constitution de la matière (`data-value="constitution-matiere"`), Électricité, Optique, Radioactivité, Transformations chimiques (`data-value="transformations-chimiques"`), Dosages (`data-value="dosages"`), Solutions aqueuses (`data-value="solutions-aqueuses"`), Thermodynamique, Ondes, Mécanique

Logique : cocher une case **restreint** l'affichage. Une catégorie sans aucune case cochée n'impose aucune contrainte (rien de coché ⇒ toutes les cartes visibles) ; sinon **OU au sein d'une catégorie**, **ET entre catégories**.

Bouton « Tout afficher » (`#btn-reset-filters`) décoche toutes les cases et vide la recherche.

### Recherche (`accueil/`)

Le champ trouve deux choses : les **cartes** de l'accueil, qu'il filtre pendant la frappe, et les **notions** de l'aide (§10), listées au-dessus des cartes sous « Explorer une notion ». Un clic sur une notion ouvre la simulation déjà réglée (`?notion=`, `?topic=` en anglais).

```
accueil/
├── recherche.js   ← champ, comparaison des mots, liste des notions, surlignage
├── indexer.py     ← fabrique les deux index (outil local, jamais chargé par le site)
├── notions-fr.js  ← index français, FABRIQUÉ : ne jamais le modifier
└── notions-en.js  ← index anglais, FABRIQUÉ : ne jamais le modifier
```

**Emplacement.** Au-dessus des cartes, aligné sur elles. Téléphone debout (≤ 500 px) : à gauche de « Filtrer », sur la même ligne. Écartés : le panneau de filtres (étroit, replié au téléphone) et une icône loupe (un clic de plus). Champ en 16 px, sinon l'iPhone zoome ; il ne prend jamais le focus tout seul.

**Règles de recherche.**
- Tous les mots sont exigés, **en début de mot** : « onde » ne doit pas trouver « seconde ». L'aide, elle, cherche n'importe où dans le mot.
- Sans accents, majuscules ni pluriels. Mots-outils (« de », « la »…) et lettres seules ignorés.
- Carte : titre, thème, niveaux, description. Elle reste aussi visible si l'une de ses notions est trouvée.
- Notion : mot dans le titre d'abord, puis dans les mots-clés ou le titre de la carte, puis dans le résumé ou les niveaux. À égalité, le mot entier passe avant le début de mot (« pH » avant « phase »).
- 6 notions au plus (3 sur téléphone), le reste derrière « Voir toutes les notions ».
- Se combine aux cases cochées (**ET**) : niveaux de la notion, discipline et thème de sa carte.
- Croix, Échap et « Tout afficher » vident le champ. Entrée : premier résultat au clavier, clavier rangé au téléphone.

**L'index.** Charger les `aide-contenu.js` de toutes les pages sur l'accueil serait trop lourd (390 Ko). `indexer.py` ouvre donc chaque page de `i18n/pages.json` dans Chrome sans fenêtre, en français et en anglais, lit ses notions déjà traduites et n'en garde que l'utile (40 Ko par langue) : lien, carte, titre, mots-clés et famille, résumé, niveaux. `recherche.js` le charge quand on touche le champ ; s'il manque, les cartes restent trouvées. Les textes des cartes n'y sont pas : ils sont lus sur l'accueil.
- Une page sans notion y met les `motsCles` de son mode d'emploi, rattachés à ses cartes (« Chasles » trouve Vecteurs).
- La carte d'une notion est celle dont l'adresse porte le nom de son premier `onglets` (`refraction/#prisme`), sinon la carte sans onglet de la page. L'indexeur s'arrête s'il n'y en a aucune.

**Entretien.** L'index est une copie, il ne se met pas à jour seul. **Après toute modification d'une notion, de sa traduction, ou de l'adresse d'une carte** (Python d'Anaconda) :

```
python accueil/indexer.py refraction     une page (sans argument : toutes, environ 5 s)
python accueil/indexer.py --verifier     contrôler sans écrire
```

`i18n/generer.py` signale une notion absente de l'index, mais pas un texte modifié : seul `--verifier` le voit. Un mot évident ne trouve pas une notion : l'ajouter à ses `motsCles`, puis relancer l'indexeur.

`recherche.js` ne contient aucun texte affiché : ils sont dans `index.html`, traduits par `generer.py` (`i18n/accueil-en.js`).

### Tri alphabétique automatique (thème, puis titre)

Au chargement, un script en fin de page (voir bloc `// Page d'accueil — filtres`) trie **dynamiquement** :
- les checkboxes du groupe "Thème" du panel de filtres, par ordre alphabétique de leur libellé ;
- les cartes de `.cards-grid`, d'abord par texte de `.card-theme` (même thème regroupé), puis par texte de `.card-title` au sein d'un même thème.

Le tri utilise `Intl.Collator('fr', { sensitivity: 'base' })` et réordonne les éléments DOM via `appendChild` (pas de duplication, les écouteurs d'événements restent attachés). **Conséquence pratique** : l'ordre des cartes/checkboxes dans le code source `index.html` n'a plus besoin d'être alphabétique ni cohérent — une nouvelle carte ou un nouveau thème peut être ajouté n'importe où dans le HTML, l'ordre visuel se recalcule automatiquement à chaque chargement de page.

Le tri étant purement alphabétique sur le texte de `.card-title`, **le titre d'une carte peut volontairement différer du libellé de l'onglet correspondant** pour obtenir la position voulue dans le groupe. Cas existants : la carte « **Effet Doppler (principe)** » (onglet « Principe ») porte le nom de la notion en tête pour suivre directement la carte « **Effet Doppler** » de l'autre onglet ; la carte « **Interférences 1D** » (l'onglet, lui, s'intitule « Interférences **en** 1D ») — le chiffre `1` se classe avant la lettre `d`, la carte passe donc avant « Interférences d'ondes de surface » et « Interférences lumineuses », alors que « Interférences en 1D » serait arrivée en dernier.

### Images de prévisualisation

Stockées dans `assets/previews/` au format **`.jpg`** (converties depuis les screenshots PNG d'origine — redimensionnées à 800 px de large max, qualité JPEG ~82) :

| Fichier | Carte |
|---|---|
| `canon-newton.jpg` | Canon de Newton (cinq tirs, dont une orbite en cours ; scène seule, sans le panneau) |
| `cinematique.jpg` | Cinématique en 1 dimension |
| `circuits-continu.jpg` | Circuits électriques (préréglage « Mesure d'intensités (dérivation) » ; cadrage sur le circuit, sans la palette ni le panneau) |
| `condensateur.jpg` | Circuit RC |
| `courant.jpg` | Courant électrique |
| `lentille.jpg` | Lentille mince |
| `lunette.jpg` | Lunette astronomique |
| `refraction-snell.jpg` | Réfraction de la lumière |
| `refraction-prisme.jpg` | Dispersion par un prisme |
| `radioactivite-continu.jpg` | Décroissance radioactive |
| `radioactivite-discret.jpg` | Lancers de dés |
| `reaction-equilibrage.jpg` | Équilibrage |
| `reaction-limitant.jpg` | Réactif limitant |
| `titrage-principe.jpg` | Principe du titrage (eau oxygénée / permanganate, x = 1 mol, comparaison avec coefficients ; 800 × 450 pour que l'équation ne soit pas rognée) |
| `titrage-titrage.jpg` | Titrage (pH-métrie, 14 mL versés, bécher agrandi et molécules ; zone centrale seule, 800 × 450) |
| `pression.jpg` | Pression d'un gaz |
| `pression-transformations.jpg` | Transformations d'un gaz parfait (cycle de Carnot choisi ; cadrage sur les diagrammes et la scène, sans le panneau) |
| `mecanique_pesanteur.jpg` | Champ de pesanteur (α = 50°, v₀ = 15 m/s, t ≈ 1,7 s, chronophotographie, v et a ; scène seule, au format 16:9) |
| `champ_electrique.jpg` | Champ électrique (électron, E = −3,5×10⁴ V/m, t ≈ 3,3 ns, chronophotographie, v et a ; cadrage « Armatures », scène seule, au format 16:9) |
| `onde_corde.jpg` | Onde dans une corde |
| `onde_sonore.jpg` | Propagation d'une onde sonore |
| `onde_vagues.jpg` | Ondes de surface |
| `mecanisme_dissolution.jpg` | Mécanisme de dissolution |
| `dissolution-dissolution.jpg` | Dissolution |
| `diffraction-lumiere.jpg` | Diffraction de la lumière |
| `diffraction-vagues.jpg` | Diffraction d'ondes de surface |
| `interferences-1d.jpg` | Interférences 1D |
| `interferences-lumiere.jpg` | Interférences lumineuses |
| `interferences-vagues.jpg` | Interférences d'ondes de surface |
| `cinetique.jpg` | Cinétique chimique |
| `equilibre.jpg` | Équilibre chimique |
| `kepler-loi1.jpg` | 1ʳᵉ loi de Kepler (ellipses) |
| `kepler-loi2.jpg` | 2ᵉ loi de Kepler (loi des aires) |
| `kepler-loi3.jpg` | 3ᵉ loi de Kepler (loi des périodes) |
| `atomes.jpg` | Structure des atomes/ions |
| `oxydoreduction.jpg` | Oxydoréduction (cadrage sur la scène, sans le panneau) |
| `pile-electrolyse.jpg` | Piles et électrolyses (cadrage sur la scène, sans le panneau) |
| `derivee.jpg` | Dérivée |
| `vecteurs.jpg` | Vecteurs (w = u + v, construction bout à bout visible ; plan seul, sans le panneau) |
| `doppler-principe.jpg` | Effet Doppler (principe) (date t = 5,30 s, émetteur qui se rapproche ; frise des instants masquée, scène seule sans le panneau, au format 16:9 de l'aperçu pour qu'aucun recadrage ne coupe l'onde du haut) |
| `doppler-effet.jpg` | Effet Doppler (t ≈ 29 ms, deux écrans d'oscilloscope ouverts ; scène seule sans le panneau, au format 16:9 de l'aperçu pour que les écrans du haut ne soient pas coupés) |

**Optimisation poids/performance (juillet 2026)** : les screenshots d'origine (PNG plein format, jusqu'à 2273×1268 px et 300+ Ko chacun) alourdissaient inutilement le chargement de la page d'accueil et pénalisaient les Core Web Vitals (LCP, CLS), donc le référencement. Conversion en `.jpg` redimensionné (800 px de large max, qualité ~82) : dossier `assets/previews/` passé de ~1,4 Mo à ~630 Ko. Toute **nouvelle** image de preview doit suivre ce format (JPEG, 800 px de large max) plutôt que déposer un screenshot PNG brut.

Sur chaque `<img>` de preview dans `index.html` :
- `width` et `height` (dimensions réelles du fichier) pour éviter le layout shift (CLS) au chargement.
- `loading="lazy"` pour ne charger l'image qu'à l'approche du scroll (aucune preview n'est au-dessus de la ligne de flottaison sur cette page).

### Deep linking (`?tab=` ou `#hash`)

Les simulations avec plusieurs onglets lisent un paramètre au chargement pour ouvrir directement le bon onglet. Deux conventions coexistent : les pages les plus anciennes utilisent le paramètre de requête `?tab=`, les plus récentes (`champ_uniforme`, `ondes`, `dissolution`) utilisent le fragment d'URL `#hash` (lu via `window.location.hash`). Implémenté dans :

| Fichier | Paramètre | Valeurs |
|---|---|---|
| `radioactivite/js/ui.js` | `?tab=` | `discret` · `continu` |
| `reaction/js/ui.js` | `?tab=` | `equilibrage` · `limitant` |
| `titrage/js/ui.js` | `?tab=` | `principe` · `titrage` |
| `champ_uniforme/js/ui.js` | `#hash` | `champ-pesanteur` · `champ-electrique` |
| `ondes/js/ui.js` | `#hash` | `corde` · `son` · `vagues` |
| `dissolution/js/ui.js` | `#hash` (repli `?tab=`) | `mecanisme` · `dissolution` |
| `diffraction/js/ui.js` | `#hash` | `surfaces` · `lumineuses` |
| `kepler/js/ui.js` | `#hash` | `premiere-loi` · `deuxieme-loi` · `troisieme-loi` |
| `interferences/js/ui.js` | `#hash` | `principe` · `surfaces` · `lumineuses` |
| `refraction/js/ui.js` | `#hash` | `snell-descartes` · `prisme` |
| `pression/js/ui.js` | `#hash` | `pression` · `transformations` |
| `electrochimie/js/ui.js` | `#hash` | `oxydoreduction` · `pile-electrolyse` |
| `doppler/js/ui.js` | `#hash` | `demonstration` · `vue-de-dessus` |

Toute **nouvelle** page à onglets utilise la convention `#hash`.

Chaque fonction de bascule d'onglet (`setOnglet`/`setMainTab`/`setModePrincipal`) met aussi à jour l'URL via `history.replaceState(null, '', ...)` dès qu'on change d'onglet — pas seulement à la lecture initiale. Sans ça, un reload après un changement de tab ramènerait l'utilisateur à l'onglet d'entrée (celui de la card d'accueil) au lieu de rester sur l'onglet affiché. `replaceState` est utilisé plutôt que `pushState`/`location.hash=` pour ne pas empiler d'entrées d'historique ni provoquer de saut de scroll. Toute **nouvelle** fonction de bascule d'onglet doit faire de même.

### Ajouter une nouvelle simulation

0. **La page elle-même** : structure du panneau (§5), panneau repliable, disposition au téléphone et gestes au doigt (§3 « Téléphone et tactile ») prévus **dès le départ**, puis les sept contrôles du §3 passés. Ne pas aller plus loin avant
1. Créer la(les) carte(s) dans `index.html` avec les bons attributs `data-*`
2. Ajouter le screenshot dans `assets/previews/<nom>.jpg` (redimensionné à 800 px de large max, qualité JPEG ~82 — pas de PNG plein format), et sur la balise `<img>` : `width`/`height` réels + `loading="lazy"`
3. Si la simulation a des onglets : ajouter le deep linking dans son `ui.js`
4. Ajouter une checkbox dans le panel de filtres si un nouveau thème ou niveau apparaît (position dans le HTML indifférente, voir « Tri alphabétique automatique » ci-dessus)
5. Ajouter la `<meta name="description">`, le `<h1 class="sr-only">` et la règle CSS `.sr-only` (voir §7 « Référencement (SEO) »)
6. Ajouter le script GoatCounter juste avant `</body>` (voir §7 « Suivi d'audience »)
7. **Ajouter l'URL du dossier dans `sitemap.xml`** (voir §7 « Référencement (SEO) ») — étape la plus souvent oubliée
8. Barre du bas « Accueil / ? Aide » et `js/aide-contenu.js` : mode d'emploi et notions à explorer (voir §10)
9. **Traduire la page en anglais** : suivre « Traduire une nouvelle page » dans `i18n/METHODE.md` (adresse, `trad`, dictionnaire, images d'aide, contrôle)
10. Après toute modification de l'accueil : `python i18n/generer.py accueil`, qui refait l'accueil anglais
11. Ajouter la page à la recherche de l'accueil : `python accueil/indexer.py <page>` (voir §9)
12. Refaire le contrôle des tailles sur la page anglaise (textes souvent plus longs ou plus courts) et ouvrir l'aide sur téléphone

### Modifier une page existante

Toute modification visible (bouton, texte, section, message, mise en page) repasse les contrôles du §3 « Téléphone et tactile », à toutes les tailles et pas seulement à celle où l'on travaille.

Suivre « Après une modification d'une page traduite » dans `i18n/METHODE.md` : sans `python i18n/generer.py <page>`, la page anglaise reste à l'ancienne version.

---

## 10. Menu d'aide et notions à explorer

Référence pour **migrer une page existante** et pour **toute nouvelle page**. Décisions prises avec l'auteur en décembre 2026 sur la branche `menu-aide`. Pages migrées, dans l'ordre : `circuits-continu/`, `ondes/`, `diffraction/`, `interferences/`, `lentille/`, `refraction/`, `kepler/`, `champ_uniforme/`, `equilibre/`, `cinetique/`, `radioactivite/`, `condensateur/`, `titrage/`, `reaction/`, `dissolution/`, `atome/` (ces trois dernières sans notion), `electrochimie/`, `cinematique/`, `derivee/`, `courant/` (sans notion), `pression/` (notions dans l'onglet Transformations seulement), `lunette/` et `doppler/` (notions dans l'onglet Effet Doppler seulement). Créées depuis avec le menu : `canon-newton/` et `vecteurs/` (sans notion). **Toutes les pages sont migrées.**

### Pourquoi

L'ancien bandeau « Informations » était illisible : tout le mode d'emploi au même endroit, dans un petit cadre. Le bouton « ? Aide » ouvre une vraie fenêtre, avec un index, une zone de contenu, une recherche, et surtout une entrée **« Explorer une notion »**.

**Public visé : d'abord les profs.** Le site sert à illustrer une notion en classe. Les simulations sont très complètes, donc longues à régler. Une notion règle en un clic tout ce qu'il faut pour que le phénomène soit bien visible au tableau, sans fouiller dix paramètres répartis dans quatre sections.

### Fenêtre

- Grande, centrée, sur un fond assombri.
- **Recherche prête à l'ouverture à l'ordinateur seulement.** Au doigt, c'est la fenêtre qui reçoit le focus : le clavier du téléphone ne s'ouvre que si l'on touche le champ.
- **Page entièrement inerte** tant que l'aide est ouverte : aucun clic, aucune touche, aucun raccourci n'atteint la simulation.
- **Pause automatique** à l'ouverture, reprise à la fermeture, sauf si la simulation était déjà en pause.
- **Pages à onglets : une aide par onglet.** L'index, les notions et le titre ne concernent que l'onglet affiché. Le titre de la fenêtre est « Aide — <titre de l'onglet> ».

### Index

- **« Explorer une notion » toujours en premier**, en gras et cliquable : il ouvre l'aperçu des cartes. Les notions sont listées dessous, en retrait.
- **Familles** : quand les notions d'un onglet sont nombreuses (une dizaine), les ranger en familles avec la propriété `famille`. Son titre s'affiche dans l'index et au-dessus des cartes. Les notions d'une même famille doivent se suivre. Exemple : `pression/`.
- **Lancement direct** : une fois la notion illustrée, un seul clic sur le bouton de lancement de la page doit suffire. Deux situations à comparer font deux notions.
- Puis **« Mode d'emploi »**, en gras mais non cliquable, avec ses rubriques en retrait.
- Recherche insensible aux accents et aux majuscules, mots trouvés surlignés. Elle porte aussi sur le résumé, les paramètres, la mise en place, les niveaux et les `motsCles`.

### Mode d'emploi (rubriques)

- **Écrit pour tout le monde**, élèves compris. Il explique **comment utiliser la page**, jamais la physique.
- **Une rubrique par section du panneau**, dans l'ordre du panneau. Plus une rubrique par zone hors panneau : scène, vues, graphes, éléments à faire glisser, chronomètre…
- **Style imposé** : un paragraphe par geste, écrit `<p><strong>But</strong> : phrases.</p>`. Le but est en gras noir, suivi de deux-points et d'une minuscule. Verbes à l'**infinitif**. Phrases courtes, **une seule idée par phrase**. Pas de parenthèses, pas de points-virgules, pas de « On peut aussi… ». Une précision de vocabulaire va dans sa propre phrase.
- **Ne pas prendre le lecteur pour un idiot.** Quand la flèche montre une chose évidente, écrire seulement son nom : `<strong>Échelle</strong>`, `<strong>Date</strong>`, `<strong>Fréquence émise</strong>`. Jamais « Mesurer une distance : utiliser l'échelle » ni « Lancer : cliquer sur Lecture ». Une phrase ne suit que si elle apprend quelque chose : un geste qui ne se devine pas, un comportement inattendu, une condition. Modèle : `doppler/`.
- Pas de halo ni d'animation sur les sections dépliées par l'aide (refusé).

### Images fléchées du mode d'emploi

Un texte seul est trop abstrait : on ne sait pas de quoi il parle. **Chaque rubrique a une image avec des flèches numérotées**, et chaque numéro est repris devant sa ligne de texte (`<p data-fleche="1">`). Toutes les pages migrées sont illustrées. Toute nouvelle rubrique a son image. Exception : un tableau de raccourcis ou une liste de modèles, qui ne montrent rien à l'écran.

- **Section du panneau** : montrer **le panneau entier**, onglets compris. Seules les sections de la rubrique sont dépliées, les autres sont pliées et pâlies (`panneau: ['Contrôles']`). Une section sans titre se désigne par une de ses commandes (`panneau: ['#sl-n-disque']`).
- **Rubrique commune à plusieurs onglets** : une image par onglet, car le panneau change. Écrire `{onglet}` dans le nom (`image: 'images/aide/animation-{onglet}.webp'`).
- **Zone de la scène** (graphe, tableau, légende…) : montrer la zone seule, en action : courbe tracée, tangente posée, point survolé.
- **Scène à plusieurs vues** (3D, Dessus, Profil, Écran) : une rubrique par vue, avec ses contrôles (souris, molette, cadrage) et les boutons qui n'apparaissent que là. Une fonctionnalité forte, comme « Décomposer la figure », a sa propre rubrique.
- **Avant / après** : plusieurs images dans une rubrique, `image: ['…/avant.webp', '…/apres.webp']`, et le texte coupé par `<hr>` : chaque image est suivie de sa partie. La numérotation continue d'une image à l'autre.
- **Texte toujours visible à côté de l'image.** L'image sert à repérer où se trouve la chose, pas à lire les détails : elle est petite, à gauche du texte. Un texte plus long que l'image passe dessous et prend toute la largeur, sans laisser de colonne vide. Une image en largeur, au moins 1,35 fois plus large que haute, se met au-dessus du texte et prend alors presque toute la largeur. Sur un écran peu haut, elle rétrécit pour laisser voir les premières lignes. `captures.py` limite les tailles (410 × 500 px à côté, 700 × 440 px au-dessus) et garde les numéros à leur taille normale.
- **Panneau très long** (`pression/`, onglet Transformations) : `coupe: true` ne garde que la section concernée et le bord de ses voisines. Les autres pages montrent le panneau entier.
- **Une ligne par flèche**, numérotée dans l'ordre de lecture de l'image. Les flèches ne cachent rien d'utile. Une ligne sans flèche n'a pas de numéro. Elle est alignée sur les autres et se lit comme la suite du point précédent : **la placer juste après le point auquel elle se rapporte**, jamais rejetée en fin de liste par défaut.
- Panneau long : flèches sur les côtés plutôt qu'en bas, pour qu'elles se voient sans défiler.
- **Ne jamais faire les images à la main** : les décrire dans `<page>/aide-captures.js`, puis lancer `python aide/captures.py <page> [id…]`. Le script écrit `<page>/images/aide/<id>.webp`, à déclarer dans la rubrique (`image: 'images/aide/<id>.webp'`). **À relancer après toute modification visible de la page.** Regarder ensuite les images : une flèche placée par des coordonnées ne suit pas un élément déplacé.

### Choisir les notions

**Une notion doit simplifier la vie du prof.** Elle existe pour les pages qui ont beaucoup de paramètres et d'options, afin qu'aucun prof ne soit perdu devant la quantité de réglages. C'est le premier critère, avant même le programme :

- **Si la page suffit telle qu'elle s'ouvre** pour illustrer la notion pour laquelle elle a été conçue, **ne pas ajouter de notion**. Une carte qui ne changerait rien, ou presque rien, par rapport aux réglages de base est inutile.
- Avant de proposer une notion, la **comparer à l'état d'ouverture de l'onglet** et compter les gestes qu'elle épargne. Un seul curseur à bouger ne justifie pas une carte.
- Un onglet, ou une page entière, peut donc n'avoir **aucune notion**. Le mode d'emploi suffit alors.

- **Pour savoir quelles notions préparer, aller lire les programmes officiels** sur les chapitres concernés par la page : Seconde, Première spécialité et Terminale spécialité physique-chimie. **La CPGE ne compte que si la carte de la page sur l'accueil porte le tag CPGE** : sinon, ni notion ni badge CPGE. Si elle le porte, les filières **MPSI/MP et PCSI/PC** font référence. La liste des notions en découle : chaque notion du programme que la simulation peut illustrer est une candidate. Ne pas travailler de mémoire. Les PDF officiels sont dans **`aide/programmes/`**, sur le PC de l'auteur seulement (dossier exclu de Git) : Seconde, Première et Terminale spécialité (2019), MPSI, PCSI, MP et PC (2021). Vérifier de temps en temps qu'ils sont toujours en vigueur.
- Le titre est **la notion dans les mots du programme** : c'est lui qui porte le sens, et la recherche s'appuie dessus. Les badges de niveau suivent les programmes où la notion apparaît.
- **Pas de nombre imposé** par onglet. Ce qui compte : une liste **cohérente**, et **aucune carte créée pour rien**. Une carte se justifie si elle montre autre chose que ses voisines.
- Une notion illustrable dans plusieurs onglets a **une version dans chacun**, avec le même titre et à la même place dans la liste.
- **Ordre du programme** : dans chaque onglet, les notions suivent l'ordre des programmes, de la Seconde à la Terminale, puis l'ordre des chapitres.
- Deux notions trop proches, par exemple avec la même vue et les mêmes réglages, sont **fusionnées**.
- Claude propose la liste, l'auteur valide avant le codage.

### Fiche d'une notion

Dans l'ordre :

1. **Titre**, dans les mots du programme.
2. **Badge(s) de niveau** : Seconde, Première, Terminale ou CPGE, aux couleurs de la page d'accueil. Plusieurs badges sont possibles.
3. Encadré **« Paramètre(s) à faire varier »** : ce pour quoi la fiche a été pensée, et que le prof modifiera en direct.
4. **« Mise en place »** : la liste des réglages appliqués.
5. Bouton **« ▶ Illustrer dans la simulation »**, puis une note courte, par exemple « Les réglages en cours sont remplacés. ».

**Jamais** de conclusion ni de message physique : les profs le connaissent. **Jamais** de déroulé en étapes : c'est la liberté pédagogique du prof. Aucune consigne adressée aux élèves.

Un clic sur une notion dans l'index **ouvre sa fiche**, sans rien appliquer.

### Aperçu « Explorer une notion » (cartes)

- Intro : « Chaque notion règle la simulation en un clic pour l'illustrer en classe. »
- Une carte par notion, avec le titre, les badges et un **résumé** d'une ligne : ce qu'on voit, pas ce qu'on en conclut.
- Deux boutons par carte : **« ▶ Illustrer »** en vert, qui applique la notion et ferme l'aide, et **« Détails »**, qui ouvre la fiche. La carte elle-même n'est pas cliquable.

### Règles du réglage — le cœur du travail

- **Priorité absolue : les valeurs.** Chaque paramètre est choisi pour que la notion soit **la plus visible possible** en projection. Il faut justifier chaque valeur en commentaire dans `aide-contenu.js`, et l'essayer à l'écran avec deux ou trois valeurs candidates avant de la retenir.
- **Départ propre** : remettre la simulation à zéro, puis appliquer les réglages. Le résultat ne doit pas dépendre de ce que l'utilisateur avait fait avant.
- **Afficher ce qui sert la notion** : noms de points, flèches, valeurs, longueurs. **Masquer le reste**.
- **Ne déplier que les sections où le prof modifiera un paramètre**, et replier les autres. Seules les sections affichées sont concernées, car d'autres onglets peuvent avoir des sections de même titre.
- **Section Valeurs** : dépliée quand la valeur lue fait partie de la démonstration, par exemple θ ou l'interfrange.
- **Graphes** : affichés d'emblée s'ils servent à comprendre directement le phénomène. S'ils ne font que renforcer dans un second temps, déplier leur section sans les afficher. Exemple : en lumière blanche, l'écran est visible, la section du bouton qui sépare les taches est dépliée, et le graphe est éteint.
- **Le prof lance lui-même l'animation.** Chaque notion laisse la simulation **à l'arrêt à t = 0**, ou la source **prête mais non activée**, comme le bouton Activer d'Ondes. Cela vaut aussi pour les bassins d'ondes de surface. « Mise en place » le dit : « Animation à l'arrêt, prête à être lancée. » ou « … prête : elle part au clic sur Activer. ». Le prof présente d'abord le montage, puis montre l'arrivée de l'onde. De même, quand un bouton fait le geste clé, comme « Décomposer » en lumière blanche, la notion le laisse prêt sans le presser.
- **Lien direct vers une notion** : `<page>/?notion=<id>`, et `en/<adresse>/?topic=<idEn>` en anglais. Chaque carte et chaque fiche ont un bouton « Copier le lien ». Chaque notion porte donc un `id` français et un `idEn` anglais : mots du programme, sans accents, compréhensibles seuls, avec l'onglet à la fin si la notion existe dans plusieurs (`retard-son`, `retard-corde`). **Ne jamais changer un `id` ni un `idEn` déjà en ligne** : des profs ont partagé ces liens. `i18n/generer.py` signale un `idEn` oublié ou un nom en double.
- **Recherche de l'accueil** : elle trouve aussi les notions. Après en avoir ajouté, modifié ou retiré une : `python accueil/indexer.py <page>` (voir §9).
- Dans `Aide.init` : `ouvrirOnglet` (fonction qui affiche un onglet) si la page a des onglets. Son `init()` doit démarrer à `DOMContentLoaded` au plus tard, **jamais à `load`** : cet événement attend le script de statistiques, parfois plusieurs secondes. Dans le `<head>`, après `aide.css`, la ligne `notion-attendue` (la copier de `refraction/index.html`) masque la page jusqu'au réglage. Ces liens ne vont pas dans `sitemap.xml` et ne changent pas l'adresse `canonical`.
- Circuits électriques : les liens de circuits (`#p=…`, `#c=…`) sont indépendants. Charger ou copier un circuit retire `?notion=` de l'adresse.
- **Pas de spoil** : ne pas prérégler ce que les élèves doivent trouver. Exemple : le graphe de la troisième loi de Kepler s'ouvre sur T en fonction de a, jamais sur T² et a³. Le résumé de la carte ne donne pas non plus la réponse. En interférences, ni zones ni repères de points constructifs ou destructifs quand les élèves doivent les découvrir.
- **Lumière, diffraction et interférences : D le plus grand possible**, soit d = 0,15 m et D = 3 m, sauf si D est lui-même le paramètre de la notion. C'est ce qu'on répète aux élèves en TP.
- **Vue** : celle qui montre le mieux la notion. Pour la notion d'entrée sur un montage, garder la vue 3D, avec la section Options dépliée.

### Intégration technique (checklist de migration)

1. `index.html` :
   - ajouter `<link rel="stylesheet" href="../aide/aide.css" />` ;
   - remplacer le `.panel-hint` par la barre `.panel-pied` (§5) ;
   - charger `../aide/aide.js` puis `js/aide-contenu.js` **après `ui.js` et avant `sections-repliables.js`**.
2. Supprimer l'ancien bandeau : HTML, CSS « BANDEAU INSTRUCTIONS », `toggleHint` et ses appels.
3. Écrire `js/aide-contenu.js` :
   ```js
   Aide.init({
     titre: o => TITRES_AIDE[o],            // ou une chaîne si pas d'onglets
     onglet: () => …,                       // onglet affiché (pages à onglets)
     pause: { enPause: () => …, basculer: () => … },
     notions: NOTIONS_AIDE,                 // { id, titre, niveaux, resume, parametres, reglages,
                                            //   note, sections, illustrer(), motsCles, onglets, famille }
     rubriques: RUBRIQUES_AIDE              // { id, titre, motsCles, html, image, onglets }
   });
   ```
   - Un **réglage par onglet**, par exemple `reglerSurfacesAide(r)`. Il remet à zéro, règle les curseurs par `curseurAide(id, v)`, qui pose la valeur et émet `input`. Il pousse les boutons à bascule **jusqu'à l'état voulu**, en comparant l'état avant de cliquer. Puis il laisse l'animation à l'arrêt.
   - `enPause` doit être vrai quand rien n'avance, par exemple une vue statique ou un onglet sans animation. Sinon l'aide relancerait la simulation à la fermeture.
4. Mettre à jour `ARCHITECTURE.md` de la page : IDs, arbre des dépendances.
5. Tester en Chrome headless. Il faut vérifier :
   - l'index et le titre de chaque onglet ;
   - la pause à l'ouverture et à la fermeture ;
   - pour chaque notion, l'état obtenu et les sections dépliées ;
   - l'absence d'erreur JS.

   Pour **voir** une notion animée, faire avancer le temps à la main, car le budget virtuel de Chrome ne fait pas avancer `requestAnimationFrame`. Poser le temps simulé, ou appeler la boucle avec des instants fabriqués, puis redessiner. Ajouter `--use-angle=swiftshader --enable-unsafe-swiftshader` pour les canvas WebGL ou accélérés.

---

## 11. Environnement

| Élément | Valeur |
|---|---|
| OS | Windows 10 |
| Dossier de travail | `C:\Users\mathi\Desktop\site\` |
| Python | `C:\Users\mathi\anaconda3\python.exe` ; sur le PC sans Anaconda, celui de Spyder 6 : `C:\Users\mathi\AppData\Local\spyder-6\envs\spyder-runtime\python.exe` (sans le module `websocket-client`, que `aide/captures.py` demande) |
| IDE Python | Spyder |
| Navigateurs | Chrome, Firefox |

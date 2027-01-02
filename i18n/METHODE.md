# Traduction des pages — méthode

Auteur : Mathieu Berdous. Page modèle : `refraction/`.

## Principe

Un seul code pour toutes les langues. **Le texte français sert de clé** : `trad('Rayon réfracté')` rend ce texte sur la page française et sa traduction ailleurs. Sans traduction, le français s'affiche.

```
i18n/
├── i18n.js       ← trad(), I18n.decimal(), menu de langue ; premier script de la page
├── en.js         ← anglais des textes communs (barre du bas, aide, sections repliables)
├── accueil-en.js ← anglais de l'accueil, lu par generer.py seulement
├── apercus.py    ← aperçus anglais des cartes de l'accueil (assets/previews/en/)
├── pages.json    ← pages traduites et leur adresse dans chaque langue
├── controler.py  ← ouvre une page dans les deux langues : erreurs, notions, français restant
└── generer.py    ← fabrique <langue>/<adresse>/index.html et liste ce qui manque
<page>/i18n/en.js ← anglais des textes de la page
en/<adresse>/     ← page FABRIQUÉE (ne jamais la modifier) et ses images d'aide
```

## Après une modification d'une page traduite

1. `python i18n/generer.py <page>` (Python d'Anaconda). Rien d'autre si aucun texte n'a changé.
2. Traduire dans `<page>/i18n/en.js` les textes signalés « sans traduction », relancer. Avant de retirer une traduction signalée « inutile », chercher le texte dans la page : dans `ondes/`, `diffraction/` et `radioactivite/`, des textes rangés dans des constantes sont signalés à tort. De même, « à passer par trad() » relève parfois un commentaire ou un identifiant (DEL, ECS, HO⁻).
3. Si une zone montrée dans l'aide a changé d'aspect : `python aide/captures.py <page> --langue en`.
4. `python i18n/controler.py <page>` : aucune erreur, aucun texte français.
5. Si une notion de l'aide ou sa traduction a changé : `python accueil/indexer.py <page>` (recherche de l'accueil).

## Écrire du code traduisible

- Tout texte affiché par un script passe par `trad('…')`, avec une chaîne écrite en toutes lettres : `generer.py` ne voit pas `trad(variable)`.
- Pas de phrase en morceaux : `trad('Indice n ({l} nm)', { l: 589 })`, jamais `'Indice n (' + l + ' nm)'`.
- Tout nombre affiché passe par `I18n.decimal(x.toFixed(2))`, jamais par `.replace('.', ',')`. Une saisie accepte la virgule et le point.
- Dans le HTML, une phrase coupée par des balises (`<i>`, `<sub>`…) reçoit l'attribut `data-trad` sur son élément : elle est alors traduite d'un bloc, balises comprises.
- Au milieu d'une expression : `x.toFixed(2).replace('.', I18n.virgule)`.
- Deux-points et point-virgule isolés : `trad(' :')`, `trad(' ;')` (l'anglais ne met pas d'espace avant).
- Un même mot français à traduire de deux façons : ajouter un paramètre vide à l'une des clés, `trad('Résistance{c}', { c: '' })`.
- Un module partagé (`editeur-circuits/`) utilise `trad` ; ses textes se traduisent dans le dictionnaire de la page qui le charge.
- `aide-captures.js` : un libellé qui sert à trouver un bouton passe par `trad`, sinon la capture anglaise échoue.
- Aucune logique ne doit dépendre d'un texte affiché. Un identifiant (`nom: 'Rouge'`) reste en français, le texte affiché va dans un autre champ (`libelle: trad('Rouge')`).
- Une image chargée par un script prend son adresse sur celle du script : `img.src = new URL('../terre.png', document.currentScript.src).href`, au chargement du script et jamais dans une fonction appelée plus tard (`currentScript` y vaut `null`). Un simple `'terre.png'` serait cherché dans `en/<adresse>/`.
- Le HTML et `js/aide-contenu.js` s'écrivent en français normal, sans `trad` : `generer.py` et `aide.js` s'en chargent. Seul un `titre` donné par une fonction a besoin de `trad`.

## Traduire une nouvelle page

1. L'ajouter à `pages.json`, avec une **adresse en anglais** (`lentille` → `converging-lens`). Elle ne doit plus changer ensuite.
2. Dans son `index.html` : `../i18n/i18n.js` en premier script, bouton `.panel-pied-langue` à droite de « ? Aide » (copier celui de `refraction/` ; `i18n.js` en fait un menu déroulant), balises `hreflang`. Les adresses vont aussi dans `sitemap.xml`. `generer.py` signale ce qui manque.
3. Remplacer `js/sections-repliables.js` par celui de `refraction/`.
4. Passer les textes et nombres des scripts par `trad` et `I18n.decimal`, y compris ceux dessinés sur les canvas.
5. Créer `<page>/i18n/en.js` (du JSON strict entre `I18n.ajouter(` et `)`, lignes `//` permises), traduire, générer, faire les images.
6. `python i18n/controler.py <page> --images <dossier>`, puis regarder les deux langues, modes test compris : un texte plus long peut déborder d'un bouton ou d'un canvas.

## Ajouter une langue

1. `i18n.js`, tableau `LANGUES` : nom, texte « Choisir la langue », drapeau. Le menu déroulant liste les langues annoncées par les balises `hreflang` de la page, dans leur ordre.
2. `generer.py` : `RETOUR` et `DRAPEAUX`.
3. `pages.json` : l'adresse des pages dans cette langue. `generer.py` signale les balises `hreflang` et les lignes de `sitemap.xml` à ajouter.
4. Dictionnaires `i18n/<langue>.js`, `i18n/accueil-<langue>.js` et `<page>/i18n/<langue>.js`.

Le bouton est un simple lien vers l'autre langue tant que le script n'a pas agi : il reste utilisable sans JavaScript.

## Accueil

`python i18n/generer.py accueil` fabrique `en/index.html` à partir de `index.html`. Il ne garde que les cartes des pages de `pages.json`, retire les niveaux et les filtres qui ne servent plus. Traduire une page ajoute donc ses cartes : écrire leurs textes dans `accueil-en.js` et, si leur aperçu contient des mots ou des nombres, ajouter une ligne à `apercus.py`. Relancer aussi après toute modification de l'accueil français.

`export/export.js` est commun à `lentille/` et `lunette/` : il traduit si `trad` existe, et reste en français sinon.

## Vocabulaire

À reprendre tel quel sur une nouvelle page. En cas de doute : chercher le mot français dans les `*/i18n/en.js`.

| Français | Anglais |
|---|---|
| Contrôles, Paramètres, Options | Controls, Settings, Options |
| Affichage, Valeurs, Mesures | Display, Values, Measurements |
| Légende | Key (jamais *Legend*) |
| Lancer, Pause, Reprendre, Lecture | Start, Pause, Resume, Play |
| RAZ, Réinitialiser | Reset |
| Annuler | Cancel (une fenêtre), Undo (une action) |
| Vitesse d'animation, Instantané | Animation speed, Instant |
| Graphe, Schéma, Réticule libre | Graph, Diagram, Free crosshair |
| Balise, Chronomètre | Marker, Stopwatch |
| Épingler | Pin |
| Illustrer (notion), Détails | Demonstrate, Details |
| Valider, Réessayer, Sortir | Check, Try again, Leave |
| Se tester, Quitter le test | Test yourself, Leave the test |
| point(s) d'un test | mark(s) |
| célérité, retard, opposition de phase | wave speed, time delay, antiphase |
| réactif, avancement, réactif limitant | reactant, extent, limiting reactant |
| solution titrante, solution titrée | titrant, analyte |
| générateur, pile, lampe | power supply, cell ou battery, bulb |
| HO⁻ | OH⁻ |
| montage | selon le sens : set-up, apparatus, realistic (vue des circuits) |

## Choix de rédaction en anglais

- Titre et description : les mots que cherche un anglophone (« Snell's law simulation »), pas une traduction mot à mot.
- Orthographe britannique ; les mots-clés de l'aide contiennent aussi les variantes américaines (*colour color*).
- Pas de badge de niveau (Seconde, Première…) : `aide.js` les retire, choix de l'auteur. Ne pas les remplacer par des âges.
- `x-default` désigne la page anglaise.
- Pas de traduction littérale : écrire ce qu'écrirait un professeur anglophone (« fringe spacing », « ripple tank »).

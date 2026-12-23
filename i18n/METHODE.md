# Traduction des pages — méthode

Auteur : Mathieu Berdous. Page modèle : `refraction/`.

## Principe

Un seul code pour toutes les langues. **Le texte français sert de clé** : `trad('Rayon réfracté')` rend ce texte sur la page française et sa traduction ailleurs. Sans traduction, le français s'affiche.

```
i18n/
├── i18n.js       ← trad(), I18n.decimal(), bouton de langue ; premier script de la page
├── en.js         ← anglais des textes communs (barre du bas, aide, sections repliables)
├── pages.json    ← pages traduites et leur adresse dans chaque langue
└── generer.py    ← fabrique <langue>/<adresse>/index.html et liste ce qui manque
<page>/i18n/en.js ← anglais des textes de la page
en/<adresse>/     ← page FABRIQUÉE (ne jamais la modifier) et ses images d'aide
```

## Après une modification d'une page traduite

1. `python i18n/generer.py <page>` (Python d'Anaconda). Rien d'autre si aucun texte n'a changé.
2. Traduire dans `<page>/i18n/en.js` les textes signalés « sans traduction », retirer les « inutiles », relancer.
3. Si une zone montrée dans l'aide a changé d'aspect : `python aide/captures.py <page> --langue en`.

## Écrire du code traduisible

- Tout texte affiché par un script passe par `trad('…')`, avec une chaîne écrite en toutes lettres : `generer.py` ne voit pas `trad(variable)`.
- Pas de phrase en morceaux : `trad('Indice n ({l} nm)', { l: 589 })`, jamais `'Indice n (' + l + ' nm)'`.
- Tout nombre affiché passe par `I18n.decimal(x.toFixed(2))`, jamais par `.replace('.', ',')`. Une saisie accepte la virgule et le point.
- Aucune logique ne doit dépendre d'un texte affiché.
- Le HTML et `js/aide-contenu.js` s'écrivent en français normal, sans `trad` : `generer.py` et `aide.js` s'en chargent. Seul un `titre` donné par une fonction a besoin de `trad`.

## Traduire une nouvelle page

1. L'ajouter à `pages.json`, avec une **adresse en anglais** (`lentille` → `converging-lens`). Elle ne doit plus changer ensuite.
2. Dans son `index.html` : `../i18n/i18n.js` en premier script, bouton `.panel-pied-langue` à droite de « ? Aide » (il montre la langue affichée, le clic mène à l'autre), balises `hreflang`. Les adresses vont aussi dans `sitemap.xml`. `generer.py` signale ce qui manque.
3. Remplacer `js/sections-repliables.js` par celui de `refraction/`.
4. Passer les textes et nombres des scripts par `trad` et `I18n.decimal`, y compris ceux dessinés sur les canvas.
5. Créer `<page>/i18n/en.js` (du JSON strict entre `I18n.ajouter(` et `)`, lignes `//` permises), traduire, générer, faire les images.
6. Regarder les deux langues : un texte plus long peut déborder d'un bouton ou d'un canvas.

Une image chargée par un script avec un chemin relatif serait cherchée dans `en/<adresse>/` : vérifier ce point sur les pages concernées (`derivee/`).

## Choix de rédaction en anglais

- Titre et description : les mots que cherche un anglophone (« Snell's law simulation »), pas une traduction mot à mot.
- Orthographe britannique ; les mots-clés de l'aide contiennent aussi les variantes américaines (*colour color*).
- Niveaux : l'âge des élèves (« Age 15–16 »), compris partout.
- `x-default` désigne la page anglaise.
- Le bouton « Home » mène à l'accueil français tant que l'accueil n'est pas traduit (`chemin()` dans `generer.py`).

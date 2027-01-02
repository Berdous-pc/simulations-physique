# Architecture — Simulation Décroissance radioactive

## Arborescence

```
radioactivite/
├── index.html
├── i18n/en.js       ← textes anglais ; `../i18n/i18n.js` est le premier script de la page, `en/radioactive-decay/` est fabriquée par `../i18n/generer.py`
├── ARCHITECTURE.md         ← ce fichier
├── aide-captures.js        ← description des images fléchées de l'aide (non chargé par la page)
├── images/aide/            ← ces images, fabriquées par `../aide/captures.py`
├── css/
│   └── style.css
└── js/
    ├── sim.js              ← constantes, objet `state`, tirages de dés, séries, formats
    ├── draw.js             ← canvas : dés, graphes, échantillon, légendes
    ├── ui.js               ← initialisation, commandes du panneau, souris, animation
    ├── aide-contenu.js     ← notions à explorer et mode d'emploi (fenêtre commune `../aide/`)
    ├── doigt.js            ← gestes au doigt pour le code qui n'écoute que la souris ou la molette
    ├── panneau-repliable.js ← flèches du panneau, commandes dans la scène (panneau replié)
    ├── defilement.js       ← barre de défilement au bon endroit, iPhone couché
    └── sections-repliables.js  ← sections du panneau repliables (chargé en dernier)
```

Scripts classiques en portée globale, chargés dans l'ordre `sim.js` → `draw.js`
→ `ui.js` → `../aide/aide.js` → `aide-contenu.js` → `sections-repliables.js`.

---

## Vue d'ensemble

Deux onglets (`state.modePrincipal`), chacun avec sa carte sur la page
d'accueil. L'adresse suit l'onglet : `?tab=discret` ou `?tab=continu`.

### Onglet Discret : lancers de dés

Un dé représente un noyau, un 6 représente une désintégration. Deux modes
(`state.mode`) :

- **Libre** : lancers un par un, dés dessinés, tableau et graphe N(i).
- **Automatique** : chaque série contient `nSim` simulations menées jusqu'au
  dernier dé (`runSims`). Le graphe trace leur moyenne `nmoy`, et les courbes
  individuelles si `showIndiv` est vrai. « Simuler et remplacer » conserve ce
  réglage. 10 séries au plus (`MAX_SERIES`).

La probabilité de faire 6 est réglable de 1/24 à 1/2 (`PIP_PROBS`).

### Onglet Continu : loi exponentielle

N(t) = N₀·exp(−λt), calculée exactement. L'échantillon de disques est une image
de N/N₀, pas un tirage au sort à chaque instant : seul l'ordre dans lequel les
disques se désintègrent est aléatoire.

- La durée tracée est un multiple du temps de demi-vie (`nThalfContinu`). Deux
  courbes de λ différentes n'ont donc la même durée que si ce multiple change
  dans le même rapport que λ.
- `animStepContinu` avance l'animation. La courbe en cours est dans
  `state.animCurrentSerie`, les courbes finies dans `state.seriesContinu`.
- `setContinuGraphMode` passe de N(t) à A(t) = λN(t). Il recalcule les courbes
  et convertit les tangentes figées (valeur et pente multipliées par λ).
- `pickTimeUnit` choisit l'unité de l'axe des temps, de la nanoseconde au
  milliard d'années. La pente d'une tangente est donnée dans cette unité.

### Outils des graphes

Présents sur le graphe automatique et sur le graphe continu, avec des fonctions
jumelles suffixées `Auto` / `Continu` : tangente, réticule, zoom par
encadrement, vue précédente, molette, déplacement, Adapter. Une vue `null`
signifie « adaptée aux courbes ».

---

## Menu d'aide (`js/aide-contenu.js`)

Règles : `CONTEXTE_PROJET.md` §10. Une aide par onglet. Chaque notion efface les
courbes de son onglet, car elles se retracent en un clic.

| Onglet | Notion | Réglages |
|---|---|---|
| Discret | Caractère aléatoire de la désintégration | 30 dés, 1/6, 10 simulations, courbes individuelles |
| Discret | Probabilité de désintégration | 1 000 dés, séries à 1/12, 1/6 et 1/3 ; vue limitée à 40 lancers |
| Continu | Loi de décroissance et temps de demi-vie | iode 131, 5 t½, soit 40 jours |
| Continu | Constante radioactive | λ = 0,1 s⁻¹ sur 4 t½ tracée ; λ = 0,2 s⁻¹ sur 8 t½ prête à être ajoutée |
| Continu | Activité d'un échantillon | λ = 0,1 s⁻¹, 5 t½, tangente ; axe en secondes pour comparer la pente à A en s⁻¹ |
| Continu | Datation au carbone 14 | carbone 14, 6 t½, réticule |

---

## Téléphone et tactile

Règles communes : `CONTEXTE_PROJET.md` §3. Propre à cette page :

- **Commandes dans la scène, panneau replié** : Discret : Lancer tous, Lancer les gris, RAZ ; continu : Simuler ; Pause / Lancer, en haut à droite du graphe ou de la légende. Téléphone droit : dans la barre du bas.
- Chaque zone a une taille lisible et la colonne défile, séparateur masqué. Téléphone droit : dés, graphe, tableau ; ou graphe, échantillon, légende.
- Les canvas prennent leur taille affichée réelle (`draw.js`) : le tableau qui s'allonge peut réduire le graphe, qui serait sinon mal effacé.
- Gestes sur un graphe : `pan-y`, et `none` quand l'outil zoom est allumé.
- **Chargement** : `doigt.js`, `panneau-repliable.js` puis `defilement.js`, après les scripts de la page et avant `../aide/aide.js`.

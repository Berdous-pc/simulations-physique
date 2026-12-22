/* ══════════════════════════════════════════════════════════════════
   aide-contenu.js — Contenu de l'aide d'Atome (fenêtre : aide/aide.js)
   Mode d'emploi illustré. Pas de notion à explorer : un clic dans le
   tableau périodique suffit à préparer la page. Pas de pause non plus,
   les animations ne durent que quelques secondes.
   Chargé après test.js et aide/aide.js.
   Auteur : Mathieu Berdous — berdouspc.com
   ══════════════════════════════════════════════════════════════════ */

const RUBRIQUES_AIDE = [
  {
    id: 'atome', titre: 'Choisir et lire un atome',
    motsCles: 'element tableau periodique noyau tourner proton neutron electron sous-couche configuration electronique numero atomique nombre de masse reduire',
    image: 'images/aide/atome.webp',
    html: `
      <p data-fleche="1"><strong>Choisir un élément</strong> : cliquer sur sa case dans le tableau périodique.</p>
      <p data-fleche="2"><strong>Passer à l'élément voisin</strong> : cliquer sur Élément précédent ou Élément suivant.</p>
      <p data-fleche="3"><strong>Faire tourner le noyau</strong> : le faire glisser avec la souris.</p>
      <p data-fleche="4"><strong>Repérer les électrons</strong> : ils sont placés sur des cercles, un par sous-couche.</p>
      <p data-fleche="5"><strong>Lire la configuration électronique</strong> : elle est écrite sous l'atome, avec Z et A.</p>
      <p data-fleche="6"><strong>Agrandir l'atome</strong> : cliquer sur Réduire pour replier le tableau périodique.</p>`
  },
  {
    id: 'controles', titre: 'Compter et ioniser',
    motsCles: 'disperser noyau nucleons visualiser charge protons electrons ion cation anion ajouter retirer rassembler',
    image: ['images/aide/controles.webp', 'images/aide/charge.webp'],
    html: `
      <p data-fleche="1"><strong>Compter les nucléons</strong> : cliquer sur Disperser le noyau. Les protons et les neutrons se rangent dans un cadre. Le même bouton rassemble le noyau.</p>
      <p data-fleche="2"><strong>Comparer les charges</strong> : cliquer sur Visualiser la charge. Les protons et les électrons se rangent dans un cadre.</p>
      <p data-fleche="3"><strong>Former un ion</strong> : cliquer sur ▲ pour ajouter un électron, ou sur ▼ pour en retirer un. La limite est de 3 électrons.</p>
      <hr>
      <p data-fleche="4"><strong>Lire le cadre</strong> : les protons et les électrons sont rangés face à face. Ceux qui restent seuls donnent la charge de l'ion.</p>
      <p data-fleche="5"><strong>Lire le symbole de l'ion</strong> : la charge et la configuration électronique suivent les électrons ajoutés ou retirés.</p>`
  },
  {
    id: 'comparaison', titre: 'Comparer deux atomes',
    motsCles: 'comparaison cote a cote gaz noble famille colonne',
    image: ['images/aide/comparer.webp', 'images/aide/deux-atomes.webp'],
    html: `
      <p data-fleche="1"><strong>Afficher deux atomes</strong> : cliquer sur Comparer. Le même bouton revient à un seul atome.</p>
      <p data-fleche="2"><strong>Choisir le deuxième atome</strong> : ouvrir la liste. Les gaz nobles y sont en gras.</p>
      <hr>
      <p data-fleche="3"><strong>Changer l'atome de gauche</strong> : cliquer dans le tableau périodique, ou utiliser ses boutons.</p>
      <p data-fleche="4"><strong>Changer l'atome de droite</strong> : utiliser ses boutons ou la liste. Sa case est entourée dans le tableau périodique.</p>`
  },
  {
    id: 'options', titre: 'Options et légende',
    motsCles: 'sous-couches vides stabilite stable instable duet octet couche de valence saturee legende couleurs',
    image: ['images/aide/options.webp', 'images/aide/stabilite.webp'],
    html: `
      <p data-fleche="1"><strong>Voir les sous-couches vides</strong> : cliquer sur Afficher les sous-couches vides.</p>
      <p data-fleche="2"><strong>Voir si l'atome ou l'ion est stable</strong> : cliquer sur Afficher la stabilité.</p>
      <p data-fleche="3"><strong>Retrouver les couleurs</strong> : déplier la légende.</p>
      <hr>
      <p data-fleche="4"><strong>Repérer une sous-couche vide</strong> : son cercle est pâle et ne porte aucun électron.</p>
      <p data-fleche="5"><strong>Lire la stabilité</strong> : le message indique si la couche de valence est saturée.</p>`
  },
  {
    id: 'test', titre: 'Mode Test',
    motsCles: 'exercice quiz evaluation score points constitution stabilite ion stable',
    image: 'images/aide/test.webp',
    html: `
      <p data-fleche="1"><strong>S'entraîner</strong> : cliquer sur Mode Test, puis choisir un thème. Le premier porte sur la constitution des atomes, le second sur les ions stables. Cinq éléments sont tirés au hasard.</p>
      <p><strong>Répondre</strong> : remplir les cases sous l'atome, puis cliquer sur Valider. Il y a deux essais par élément. Le premier rapporte 1 point, le second 0,5 point.</p>
      <p><strong>Quitter le test</strong> : cliquer sur Sortir du mode test, à la place du bouton Mode Test.</p>`
  }
];

Aide.init({
  titre: 'Structure des atomes et des ions',
  rubriques: RUBRIQUES_AIDE
});

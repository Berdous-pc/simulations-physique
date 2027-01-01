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
      <p data-fleche="1"><strong>Choix de l'élément</strong></p>
      <p data-fleche="2"><strong>Éléments voisins</strong></p>
      <p data-fleche="3"><strong>Faire tourner le noyau</strong> : le faire glisser avec la souris.</p>
      <p data-fleche="4"><strong>Électrons</strong> : ils sont placés sur des cercles, un par sous-couche.</p>
      <p data-fleche="5"><strong>Configuration électronique</strong></p>
      <p data-fleche="6"><strong>Replier le tableau périodique</strong> : l'atome est alors agrandi.</p>`
  },
  {
    id: 'controles', titre: 'Compter et ioniser',
    motsCles: 'disperser noyau nucleons visualiser charge protons electrons ion cation anion ajouter retirer rassembler',
    image: ['images/aide/controles.webp', 'images/aide/charge.webp'],
    html: `
      <p data-fleche="1"><strong>Compter les nucléons</strong> : les protons et les neutrons se rangent dans un cadre.</p>
      <p data-fleche="2"><strong>Comparer les charges</strong> : les protons et les électrons se rangent dans un cadre.</p>
      <p data-fleche="3"><strong>Ajouter ou retirer un électron</strong> : la limite est de 3 électrons.</p>
      <hr>
      <p data-fleche="4"><strong>Cadre des charges</strong> : les protons et les électrons sont rangés face à face. Ceux qui restent seuls donnent la charge de l'ion.</p>
      <p data-fleche="5"><strong>Symbole de l'ion</strong> : la charge et la configuration électronique suivent les électrons ajoutés ou retirés.</p>`
  },
  {
    id: 'comparaison', titre: 'Comparer deux atomes',
    motsCles: 'comparaison cote a cote gaz noble famille colonne',
    image: ['images/aide/comparer.webp', 'images/aide/deux-atomes.webp'],
    html: `
      <p data-fleche="1"><strong>Comparer deux atomes</strong></p>
      <p data-fleche="2"><strong>Deuxième atome</strong> : les gaz nobles sont en gras dans la liste.</p>
      <hr>
      <p data-fleche="3"><strong>Changer l'atome de gauche</strong> : cliquer dans le tableau périodique, ou utiliser ses boutons.</p>
      <p data-fleche="4"><strong>Changer l'atome de droite</strong> : sa case est entourée dans le tableau périodique.</p>`
  },
  {
    id: 'options', titre: 'Options et légende',
    motsCles: 'sous-couches vides stabilite stable instable duet octet couche de valence saturee legende couleurs',
    image: ['images/aide/options.webp', 'images/aide/stabilite.webp'],
    html: `
      <p data-fleche="1"><strong>Sous-couches vides</strong></p>
      <p data-fleche="2"><strong>Stabilité de l'atome ou de l'ion</strong></p>
      <p data-fleche="3"><strong>Légende</strong></p>
      <hr>
      <p data-fleche="4"><strong>Sous-couche vide</strong> : son cercle est pâle et ne porte aucun électron.</p>
      <p data-fleche="5"><strong>Message de stabilité</strong> : il indique si la couche de valence est saturée.</p>`
  },
  {
    id: 'test', titre: 'Se tester',
    motsCles: 'mode test exercice quiz evaluation score points constitution stabilite ion stable',
    image: 'images/aide/test.webp',
    html: `
      <p data-fleche="1"><strong>Se tester</strong> : le premier thème porte sur la constitution des atomes, le second sur les ions stables. Cinq éléments sont tirés au hasard.</p>
      <p><strong>Répondre</strong> : remplir les cases sous l'atome. Il y a deux essais par élément. Le premier rapporte 1 point, le second 0,5 point.</p>
      <p>Le bouton Quitter le test prend la place du bouton Se tester.</p>
      <p><strong>Petit écran</strong> : un pavé de touches remplace le clavier. Les boutons Tableau et Quitter se trouvent en haut.</p>`
  }
];

Aide.init({
  titre: 'Structure des atomes et des ions',
  rubriques: RUBRIQUES_AIDE
});

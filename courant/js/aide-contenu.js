'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//  Mode d'emploi illustré. Pas de notion à explorer : un clic ou un
//  curseur suffit à préparer chaque situation.
// ═══════════════════════════════════════════════════════════════════════

const RUBRIQUES_AIDE = [
  {
    id: 'fil', titre: 'Circuit et fil agrandi',
    motsCles: 'generateur borne interrupteur ion electron libre sens du courant tension echelle modele limites derive agitation',
    image: 'images/aide/fil.webp',
    html: `
      <p data-fleche="1"><strong>État du circuit</strong></p>
      <p data-fleche="2"><strong>Intérieur du fil</strong> : la partie étudiée est agrandie. Les ions sont fixes et les électrons se déplacent.</p>
      <p data-fleche="3"><strong>Sens du courant</strong> : la flèche apparaît quand un courant circule.</p>
      <p data-fleche="4"><strong>Légende</strong> : elle s'adapte au matériau choisi.</p>
      <p><strong>Limites du modèle</strong> : le déplacement d'ensemble des électrons est très exagéré. Dans un fil réel, l'agitation atteint 10⁵ m/s et le déplacement d'ensemble 0,1 mm/s.</p>`
  },
  {
    id: 'controles', titre: 'Contrôles',
    motsCles: 'pause reprendre raz vitesse ralenti raccourcis clavier touche espace',
    image: 'images/aide/controles.webp',
    html: `
      <p data-fleche="1"><strong>Pause</strong> : la barre d'espace fait de même.</p>
      <p data-fleche="2"><strong>Remise à zéro</strong> : la touche R fait de même. Le circuit s'ouvre et les réglages de départ reviennent.</p>
      <p data-fleche="3"><strong>Vitesse d'animation</strong></p>`
  },
  {
    id: 'circuit', titre: 'Matériau et circuit',
    motsCles: 'conducteur isolant semi-conducteur interrupteur ouvrir fermer tension resistance temperature lacune trou raccourcis clavier',
    image: ['images/aide/circuit.webp', 'images/aide/semi.webp'],
    html: `
      <p data-fleche="1"><strong>Matériau</strong> : la touche M passe de l'un à l'autre.</p>
      <p data-fleche="2"><strong>Fermer ou ouvrir le circuit</strong> : la touche G fait de même.</p>
      <p data-fleche="3"><strong>Tension</strong> : une valeur négative inverse les bornes du générateur.</p>
      <p data-fleche="4"><strong>Résistance du conducteur</strong> : quand elle augmente, les ions deviennent plus gros et gênent davantage les électrons.</p>
      <hr>
      <p data-fleche="5"><strong>Température du semi-conducteur</strong> : ce curseur remplace celui de la résistance.</p>`
  },
  {
    id: 'mesures', titre: 'Mesures',
    motsCles: 'tension intensite vitesse moyenne electrons libres',
    image: 'images/aide/mesures.webp',
    html: `
      <p data-fleche="1"><strong>Tension</strong> : elle est nulle quand le circuit est ouvert.</p>
      <p data-fleche="2"><strong>Intensité</strong> : elle varie légèrement, car elle est calculée à partir du mouvement des électrons.</p>
      <p data-fleche="3"><strong>Vitesse moyenne des électrons</strong> : elle correspond au déplacement d'ensemble, sans l'agitation.</p>
      <p>Avec le semi-conducteur, le nombre d'électrons libres s'affiche aussi.</p>`
  },
  {
    id: 'options', titre: 'Options',
    motsCles: 'suivre electron trajectoire trace lacune fleches sens raccourcis clavier',
    image: ['images/aide/options.webp', 'images/aide/trajet.webp'],
    html: `
      <p data-fleche="1"><strong>Suivre un électron</strong> : la touche E fait de même.</p>
      <p data-fleche="2"><strong>Sens de déplacement de chaque électron</strong> : la touche F fait de même.</p>
      <p><strong>Suivre une lacune</strong> : ce bouton existe avec le semi-conducteur. La touche L fait de même.</p>
      <p>Ces options ne sont pas proposées avec l'isolant.</p>
      <hr>
      <p data-fleche="3"><strong>Électron suivi</strong> : il change de couleur et laisse une trace derrière lui.</p>`
  }
];

Aide.init({
  titre: 'Courant électrique',
  pause: { enPause: () => sim.paused, basculer: () => togglePause() },
  rubriques: RUBRIQUES_AIDE
});

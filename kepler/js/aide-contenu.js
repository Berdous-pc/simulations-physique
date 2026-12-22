'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide-contenu.js — Contenu de la fenêtre d'aide (aide/aide.js)
//
//  Une aide PAR ONGLET (une loi par onglet).
//  - NOTIONS : « Explorer une notion », destinée d'abord aux profs. Elles ne
//    couvrent que ce que la page ne montre pas à l'ouverture : la 1re loi et
//    la loi des aires sont prêtes d'emblée, elles n'ont donc pas de carte.
//    L'onglet de la 1re loi n'a aucune notion, seulement le mode d'emploi.
//  - RUBRIQUES : le mode d'emploi, pour tous. Écrit « But : phrases courtes ».
// ═══════════════════════════════════════════════════════════════════════

// Pose la valeur d'un curseur comme si l'utilisateur l'avait réglée
function curseurAide(id, v) {
  const c = document.getElementById(id);
  c.value = v;
  c.dispatchEvent(new Event('input', { bubbles: true }));
}

// Pousse une case à cocher jusqu'à l'état voulu
function caseAide(id, voulu) {
  const c = document.getElementById(id);
  if (c.checked !== voulu) c.click();
}

// Remet l'onglet de la 2e loi à zéro, puis applique r : e, rayon, vitesse, accel
function reglerLoi2Aide(r) {
  curseurAide('sl-e-2', r.e);
  curseurAide('sl-dt-2', 30);
  curseurAide('sl-speed-2', 2);
  caseAide('ck-ray-2', !!r.rayon);
  caseAide('ck-vit-2', !!r.vitesse);
  caseAide('ck-acc-2', !!r.accel);
  razLoi2();   // t = 0, à l'arrêt, aires effacées
}

// Remet l'onglet de la 3e loi à zéro, puis applique r : systeme (indice dans
// SYSTEMES), preset (zoom et vitesse associés), graphe, geo
function reglerLoi3Aide(r) {
  sys3.sysIdx = -1;         // force la remise à zéro, même si le système est déjà affiché
  setSysteme(r.systeme);
  if (r.preset !== undefined) {
    setZoomPreset3(r.preset);
    setZoom3(sys3.zoomCible);   // vue en place tout de suite, sans zoom animé
  }
  caseAide('ck-noms-3', true);
  caseAide('ck-orb-3', true);
  if (r.geo) caseAide('ck-geo-3', true);
  setAxeY(1);   // T en fonction de a : jamais T² et a³, ce serait donner la réponse
  setAxeX(1);
  if (sys3.showGraph !== !!r.graphe) toggleGraph3();
  razLoi3();
}

const NOTIONS_AIDE = [
  {
    id: 'vecteurs', titre: 'Vecteurs vitesse et accélération dans un mouvement circulaire',
    onglets: ['deuxieme-loi'], niveaux: ['terminale'],
    motsCles: 'vecteur vitesse acceleration circulaire uniforme centripete champ de gravitation orbite cercle norme',
    resume: 'Une planète décrit un cercle, avec ses vecteurs vitesse et accélération.',
    parametres: ['Excentricité e, pour passer du cercle à l\'ellipse'],
    reglages: [
      'Excentricité nulle : trajectoire circulaire',
      'Vecteurs vitesse et accélération affichés',
      'Mesures affichées',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Paramètres de l\'ellipse', 'Mesures'],
    // e = 0 : les normes restent constantes, 29,8 km/s et 5,93 mm/s².
    // Vecteur position masqué : il se superposerait au vecteur accélération.
    illustrer() { reglerLoi2Aide({ e: 0, vitesse: true, accel: true }); }
  },
  {
    id: 'verification', titre: 'Vérifier la troisième loi de Kepler à l\'aide du graphe',
    onglets: ['troisieme-loi'], niveaux: ['terminale'],
    motsCles: 'troisieme loi periode demi grand axe graphe T2 a3 proportionnelle droite modelisation lineaire constante',
    resume: 'Chaque planète est placée sur un graphe, selon sa période et son demi-grand axe.',
    parametres: ['Grandeurs portées sur les axes', 'Modélisation linéaire', 'Système étudié'],
    reglages: [
      'Système Solaire, vue sur les planètes internes',
      'Graphe affiché, avec T en ordonnée et a en abscisse',
      'Modélisation linéaire prête, non activée'
    ],
    sections: [],
    // T et a au départ : trouver les bonnes puissances est le but de la séance.
    // Planètes internes : quatre points bien répartis, quelles que soient les
    // grandeurs choisies. Sur le système complet, six planètes sur huit se
    // tassent près de l'origine dès que les puissances augmentent.
    illustrer() { reglerLoi3Aide({ systeme: 0, preset: 1, graphe: true }); }
  },
  {
    id: 'geostationnaire', titre: 'Satellite géostationnaire',
    onglets: ['troisieme-loi'], niveaux: ['terminale'],
    motsCles: 'geostationnaire satellite terre periode orbite altitude 24 h rotation jour sideral',
    resume: 'La position d\'un satellite est repérée par rapport à la Terre, parmi d\'autres satellites.',
    parametres: ['Zoom, pour comparer aux autres satellites'],
    reglages: [
      'Satellites terrestres, vue sur les orbites hautes',
      'Position du satellite géostationnaire repérée',
      'Vitesse d\'animation de 1 h par seconde',
      'Données du système affichées',
      'Animation à l\'arrêt, prête à être lancée'
    ],
    sections: ['Affichage', 'Données du système'],
    // Vue « Orbites hautes » : l'orbite géostationnaire (42 164 km) remplit la
    // vue. 1 h/s : un tour dure 24 s, une seconde à l'écran vaut une heure.
    illustrer() { reglerLoi3Aide({ systeme: 1, preset: 1, geo: true }); }
  }
];

const RUBRIQUES_AIDE = [

  // ── Commun aux trois onglets ────────────────────────────────────────

  {
    id: 'controles', titre: 'Contrôles', onglets: ['premiere-loi', 'deuxieme-loi'],
    motsCles: 'lancer pause raz vitesse animation',
    image: 'images/aide/controles-{onglet}.webp',
    html: `
      <p data-fleche="1"><strong>Lancer le mouvement</strong> : cliquer sur Lancer. Le bouton devient Pause.</p>
      <p data-fleche="2"><strong>Revenir au départ</strong> : cliquer sur RAZ. La planète revient au périhélie. Les paramètres de l'ellipse sont conservés.</p>
      <p data-fleche="3"><strong>Accélérer ou ralentir</strong> : déplacer le curseur Vitesse d'animation. Il indique le nombre de jours simulés par seconde.</p>`
  },

  // ── 1re loi ─────────────────────────────────────────────────────────

  {
    id: 'ellipse-1', titre: 'Paramètres de l\'ellipse', onglets: ['premiere-loi'],
    motsCles: 'demi grand axe a excentricite e cercle aplatir',
    image: 'images/aide/ellipse-1.webp',
    html: `
      <p data-fleche="1"><strong>Changer la taille de l'orbite</strong> : déplacer le curseur Demi-grand axe a.</p>
      <p data-fleche="2"><strong>Aplatir l'orbite</strong> : augmenter l'excentricité e. Pour obtenir un cercle, la mettre à 0.</p>`
  },
  {
    id: 'affichage-1', titre: 'Affichage', onglets: ['premiere-loi'],
    motsCles: 'foyers centre axe distances r masquer afficher',
    image: 'images/aide/affichage-1.webp',
    html: `
      <p data-fleche="1"><strong>Afficher ou masquer un élément</strong> : cocher ou décocher sa case.</p>
      <p data-fleche="2"><strong>Tracer les distances aux foyers</strong> : cocher Distances r et r′ aux foyers. Les deux segments suivent la planète.</p>`
  },
  {
    id: 'grandeurs-1', titre: 'Grandeurs', onglets: ['premiere-loi'],
    motsCles: 'valeurs perihelie aphelie periode demi petit axe distance somme',
    image: 'images/aide/grandeurs-1.webp',
    html: `
      <p data-fleche="1"><strong>Lire les valeurs</strong> : déplier la section Grandeurs. Les distances r et r′ changent pendant le mouvement.</p>`
  },

  // ── 2e loi ──────────────────────────────────────────────────────────

  {
    id: 'ellipse-2', titre: 'Paramètres de l\'ellipse', onglets: ['deuxieme-loi'],
    motsCles: 'excentricite e cercle aplatir',
    image: 'images/aide/ellipse-2.webp',
    html: `
      <p data-fleche="1"><strong>Aplatir l'orbite</strong> : augmenter l'excentricité e. Ce réglage efface les aires déjà balayées.</p>`
  },
  {
    id: 'aires', titre: 'Loi des aires', onglets: ['deuxieme-loi'],
    motsCles: 'balayer aire duree delta t effacer vecteur position vitesse acceleration',
    image: 'images/aide/aires.webp',
    html: `
      <p data-fleche="1"><strong>Balayer une aire</strong> : régler la durée Δt, puis cliquer sur Balayer l'aire pendant Δt. Si l'animation est en pause, elle démarre, puis s'arrête à la fin du balayage.</p>
      <p><strong>Comparer plusieurs aires</strong> : recommencer à un autre endroit de l'orbite. Dix aires peuvent être affichées en même temps.</p>
      <p data-fleche="2"><strong>Tout effacer</strong> : cliquer sur Effacer les aires.</p>
      <p data-fleche="3"><strong>Afficher un vecteur</strong> : cocher Vecteur position, Vecteur vitesse ou Vecteur accélération.</p>`
  },
  {
    id: 'mesures-2', titre: 'Mesures', onglets: ['deuxieme-loi'],
    motsCles: 'aires balayees distance vitesse acceleration valeurs',
    image: 'images/aide/mesures-2.webp',
    html: `
      <p data-fleche="1"><strong>Lire les aires</strong> : déplier la section Mesures. Chaque aire garde sa couleur et ses dates de début et de fin.</p>
      <p data-fleche="2"><strong>Lire la vitesse et l'accélération</strong> : regarder sous les aires. Les valeurs suivent la planète.</p>`
  },

  // ── 3e loi ──────────────────────────────────────────────────────────

  {
    id: 'systeme', titre: 'Système étudié', onglets: ['troisieme-loi'],
    motsCles: 'systeme solaire satellites terrestres lunes jupiter saturne choisir',
    image: 'images/aide/systeme.webp',
    html: `
      <p data-fleche="1"><strong>Changer de système</strong> : ouvrir la liste. Quatre systèmes sont proposés. L'animation revient au départ.</p>`
  },
  {
    id: 'controles-3', titre: 'Contrôles', onglets: ['troisieme-loi'],
    motsCles: 'lancer pause raz vitesse animation zoom molette planetes internes orbites lier graphe',
    image: 'images/aide/controles-3.webp',
    html: `
      <p data-fleche="1"><strong>Lancer le mouvement</strong> : cliquer sur Lancer. Le bouton devient Pause. RAZ ramène les astres au départ.</p>
      <p data-fleche="2"><strong>Accélérer ou ralentir</strong> : déplacer le curseur Vitesse d'animation.</p>
      <p data-fleche="3"><strong>Zoomer</strong> : tourner la molette sur l'animation, ou déplacer le curseur Zoom. Un double-clic ramène à la vue complète. Le zoom existe pour le Système Solaire et pour les satellites terrestres.</p>
      <p data-fleche="4"><strong>Aller à une vue toute prête</strong> : cliquer sur un bouton sous le curseur Zoom. La vitesse s'adapte à la vue choisie.</p>
      <p data-fleche="5"><strong>Zoomer sur l'animation seule</strong> : décocher Lier le zoom du graphe.</p>`
  },
  {
    id: 'affichage-3', titre: 'Affichage', onglets: ['troisieme-loi'],
    motsCles: 'graphe noms astres trajectoires geostationnaire',
    image: 'images/aide/affichage-3.webp',
    html: `
      <p data-fleche="1"><strong>Afficher le graphe</strong> : cliquer sur Afficher graphe.</p>
      <p data-fleche="2"><strong>Alléger l'animation</strong> : décocher Noms des astres ou Trajectoires.</p>
      <p data-fleche="3"><strong>Repérer le satellite géostationnaire</strong> : choisir Satellites terrestres, puis cocher Position du satellite géostationnaire.</p>`
  },
  {
    id: 'graphe-3', titre: 'Graphe', onglets: ['troisieme-loi'],
    motsCles: 'axes T a carre cube modelisation lineaire droite coefficient molette survol',
    image: 'images/aide/graphe-3.webp',
    html: `
      <p data-fleche="1"><strong>Choisir les grandeurs</strong> : cliquer sur les boutons posés le long des axes. L'ordonnée propose T, T² ou T³. L'abscisse propose a, a² ou a³.</p>
      <p data-fleche="2"><strong>Tracer une droite</strong> : cliquer sur Modélisation linéaire.</p>
      <p data-fleche="3"><strong>Identifier un point</strong> : passer la souris dessus.</p>
      <p><strong>Zoomer</strong> : tourner la molette sur le graphe. Un double-clic ramène au graphe complet.</p>`
  },
  {
    id: 'donnees-3', titre: 'Données du système', onglets: ['troisieme-loi'],
    motsCles: 'tableau valeurs demi grand axe periode unites',
    image: 'images/aide/donnees-3.webp',
    html: `
      <p data-fleche="1"><strong>Lire les données</strong> : déplier la section Données du système. Le tableau donne le demi-grand axe et la période de chaque astre.</p>`
  }
];

// Animation de l'onglet affiché
const ANIM_AIDE = {
  'premiere-loi':  { etat: () => sim1, basculer: () => togglePause1() },
  'deuxieme-loi':  { etat: () => sim2, basculer: () => togglePause2() },
  'troisieme-loi': { etat: () => sys3, basculer: () => togglePause3() }
};

Aide.init({
  titre: onglet => ({ 'premiere-loi': 'Première loi de Kepler', 'deuxieme-loi': 'Deuxième loi de Kepler',
                      'troisieme-loi': 'Troisième loi de Kepler' })[onglet],
  onglet: () => activeTab,
  pause: { enPause: () => ANIM_AIDE[activeTab].etat().paused, basculer: () => ANIM_AIDE[activeTab].basculer() },
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

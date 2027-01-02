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

// Remet l'onglet de la 2e loi à zéro, puis applique r : e, rayon, vitesse, accel, force
function reglerLoi2Aide(r) {
  curseurAide('sl-e-2', r.e);
  curseurAide('sl-dt-2', 30);
  curseurAide('sl-speed-2', 2);
  caseAide('ck-ray-2', !!r.rayon);
  caseAide('ck-vit-2', !!r.vitesse);
  caseAide('ck-acc-2', !!r.accel);
  caseAide('ck-force-2', !!r.force);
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
    id: 'vecteurs-mouvement-circulaire', idEn: 'circular-motion-vectors', titre: 'Vecteurs vitesse et accélération dans un mouvement circulaire',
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
    sections: ['Paramètres de l\'ellipse', 'Affichage', 'Mesures'],
    // e = 0 : les normes restent constantes, 29,8 km/s et 5,93 mm/s².
    // Vecteur position masqué : il se superposerait au vecteur accélération.
    illustrer() { reglerLoi2Aide({ e: 0, vitesse: true, accel: true }); }
  },
  {
    id: 'verification-troisieme-loi', idEn: 'checking-third-law', titre: 'Vérifier la troisième loi de Kepler à l\'aide du graphe',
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
    id: 'satellite-geostationnaire', idEn: 'geostationary-satellite', titre: 'Satellite géostationnaire',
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
      <p data-fleche="1"><strong>Lancer le mouvement</strong></p>
      <p data-fleche="2"><strong>Retour au départ</strong> : la planète revient au périhélie. Les paramètres de l'ellipse sont conservés.</p>
      <p data-fleche="3"><strong>Vitesse d'animation</strong> : elle est donnée en jours simulés par seconde.</p>`
  },

  // ── 1re loi ─────────────────────────────────────────────────────────

  {
    id: 'ellipse-1', titre: 'Paramètres de l\'ellipse', onglets: ['premiere-loi'],
    motsCles: 'demi grand axe a excentricite e cercle aplatir',
    image: 'images/aide/ellipse-1.webp',
    html: `
      <p data-fleche="1"><strong>Demi-grand axe</strong></p>
      <p data-fleche="2"><strong>Excentricité</strong> : à 0, l'orbite est un cercle.</p>`
  },
  {
    id: 'affichage-1', titre: 'Affichage', onglets: ['premiere-loi'],
    motsCles: 'foyers centre axe distances r masquer afficher',
    image: 'images/aide/affichage-1.webp',
    html: `
      <p data-fleche="1"><strong>Éléments à afficher</strong></p>
      <p data-fleche="2"><strong>Distances aux foyers</strong> : les deux segments suivent la planète.</p>`
  },
  {
    id: 'grandeurs-1', titre: 'Grandeurs', onglets: ['premiere-loi'],
    motsCles: 'valeurs perihelie aphelie periode demi petit axe distance somme',
    image: 'images/aide/grandeurs-1.webp',
    html: `
      <p data-fleche="1"><strong>Valeurs</strong> : les distances r et r′ changent pendant le mouvement.</p>`
  },

  // ── 2e loi ──────────────────────────────────────────────────────────

  {
    id: 'ellipse-2', titre: 'Paramètres de l\'ellipse', onglets: ['deuxieme-loi'],
    motsCles: 'excentricite e cercle aplatir',
    image: 'images/aide/ellipse-2.webp',
    html: `
      <p data-fleche="1"><strong>Excentricité</strong> : ce réglage efface les aires déjà balayées.</p>`
  },
  {
    id: 'aires', titre: 'Loi des aires', onglets: ['deuxieme-loi'],
    motsCles: 'balayer aire duree delta t effacer comparer',
    image: 'images/aide/aires.webp',
    html: `
      <p data-fleche="1"><strong>Balayer une aire pendant Δt</strong> : si l'animation est en pause, elle démarre, puis s'arrête à la fin du balayage.</p>
      <p><strong>Comparer plusieurs aires</strong> : recommencer à un autre endroit de l'orbite. Dix aires peuvent être affichées en même temps.</p>
      <p data-fleche="2"><strong>Effacer les aires</strong></p>`
  },
  {
    id: 'affichage-2', titre: 'Affichage', onglets: ['deuxieme-loi'],
    motsCles: 'vecteur position vitesse acceleration force gravitation masquer afficher',
    image: 'images/aide/affichage-2.webp',
    html: `
      <p data-fleche="1"><strong>Vecteurs</strong> : leurs valeurs s'affichent dans un encadré, en haut de l'animation.</p>`
  },
  {
    id: 'mesures-2', titre: 'Mesures', onglets: ['deuxieme-loi'],
    motsCles: 'aires balayees distance vitesse acceleration force gravitation valeurs',
    image: 'images/aide/mesures-2.webp',
    html: `
      <p data-fleche="1"><strong>Aires balayées</strong> : chaque aire garde sa couleur et ses dates de début et de fin.</p>
      <p data-fleche="2"><strong>Vitesse, accélération et force</strong> : les valeurs suivent la planète.</p>`
  },

  // ── 3e loi ──────────────────────────────────────────────────────────

  {
    id: 'systeme', titre: 'Système étudié', onglets: ['troisieme-loi'],
    motsCles: 'systeme solaire satellites terrestres lunes jupiter saturne choisir',
    image: 'images/aide/systeme.webp',
    html: `
      <p data-fleche="1"><strong>Choix du système</strong> : en changer ramène l'animation au départ.</p>`
  },
  {
    id: 'controles-3', titre: 'Contrôles', onglets: ['troisieme-loi'],
    motsCles: 'lancer pause raz vitesse animation zoom molette planetes internes orbites lier graphe',
    image: 'images/aide/controles-3.webp',
    html: `
      <p data-fleche="1"><strong>Lecture et retour au départ</strong></p>
      <p data-fleche="2"><strong>Vitesse d'animation</strong></p>
      <p data-fleche="3"><strong>Zoom</strong> : la molette zoome aussi sur l'animation, et un double-clic ramène à la vue complète. Le zoom existe pour le Système Solaire et pour les satellites terrestres.</p>
      <p data-fleche="4"><strong>Vues toutes prêtes</strong> : la vitesse s'adapte à la vue choisie.</p>
      <p data-fleche="5"><strong>Lien entre les deux zooms</strong> : décocher cette case pour zoomer sur l'animation seule.</p>`
  },
  {
    id: 'affichage-3', titre: 'Affichage', onglets: ['troisieme-loi'],
    motsCles: 'graphe noms astres trajectoires geostationnaire',
    image: 'images/aide/affichage-3.webp',
    html: `
      <p data-fleche="1"><strong>Graphe</strong></p>
      <p data-fleche="2"><strong>Noms et trajectoires</strong> : les masquer allège l'animation.</p>
      <p data-fleche="3"><strong>Satellite géostationnaire</strong> : cette case existe pour les satellites terrestres.</p>`
  },
  {
    id: 'graphe-3', titre: 'Graphe', onglets: ['troisieme-loi'],
    motsCles: 'axes T a carre cube modelisation lineaire droite coefficient molette survol',
    image: 'images/aide/graphe-3.webp',
    html: `
      <p data-fleche="1"><strong>Grandeurs des axes</strong> : T, T² ou T³ en ordonnée, a, a² ou a³ en abscisse.</p>
      <p data-fleche="2"><strong>Modélisation linéaire</strong></p>
      <p data-fleche="3"><strong>Nom d'un point</strong> : il s'affiche au passage de la souris. Les noms de points trop proches sont masqués : zoomer pour les lire.</p>
      <p><strong>Zoomer</strong> : tourner la molette sur le graphe. Un double-clic ramène au graphe complet.</p>`
  },
  {
    id: 'donnees-3', titre: 'Données du système', onglets: ['troisieme-loi'],
    motsCles: 'tableau valeurs demi grand axe periode unites',
    image: 'images/aide/donnees-3.webp',
    html: `
      <p data-fleche="1"><strong>Demi-grand axe et période de chaque astre</strong></p>`
  }
];

// Animation de l'onglet affiché
const ANIM_AIDE = {
  'premiere-loi':  { etat: () => sim1, basculer: () => togglePause1() },
  'deuxieme-loi':  { etat: () => sim2, basculer: () => togglePause2() },
  'troisieme-loi': { etat: () => sys3, basculer: () => togglePause3() }
};

Aide.init({
  titre: onglet => ({ 'premiere-loi': trad('Première loi de Kepler'), 'deuxieme-loi': trad('Deuxième loi de Kepler'),
                      'troisieme-loi': trad('Troisième loi de Kepler') })[onglet],
  onglet: () => activeTab,
  pause: { enPause: () => ANIM_AIDE[activeTab].etat().paused, basculer: () => ANIM_AIDE[activeTab].basculer() },
  ouvrirOnglet: o => setMainTab(o),
  notions: NOTIONS_AIDE,
  rubriques: RUBRIQUES_AIDE
});

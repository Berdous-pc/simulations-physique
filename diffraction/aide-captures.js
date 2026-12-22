// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

function surf() { document.getElementById('tab-surfaces').click(); }
function valeurs() { return [...sectionAide('Valeurs').querySelectorAll('.readout')].find(e => e.getClientRects().length); }
// Points relevés sur la scène, dans la fenêtre de 1280 × 760
const pt = (x, y) => () => ({ x, y });
// Figure en lumière blanche, vue de face et un peu agrandie à la molette
function figureBlanche() {
  reglerLumineusesAide({ d: 0.15, D: 3, a: 50, source: 'blanche', vue: 'screen' });
  screenViewZoom = 2;
  syncGraphAvecVueEcran();
}

var CAPTURES_AIDE = [
  // ── Ondes lumineuses ──
  { id: 'parametres-lum', panneau: ['Paramètres expérimentaux'],
    fleches: [[1, '#btn-light-mono', 'gauche'], [2, '#sl-mask-shape', 'gauche'], [2, '#sl-a', 'gauche'],
              [3, '#sl-D', 'gauche'], [4, '#sl-d', 'gauche'], [5, () => sectionAide('Paramètres expérimentaux').querySelector('.btn-reset'), 'gauche']] },
  { id: 'options-lum', panneau: ['Options'],
    fleches: [[1, '#btn-beam-mode', 'gauche'], [2, '#btn-rays', 'gauche'], [3, '#btn-lengths', 'gauche'], [4, '#btn-graph-intensite', 'gauche']] },
  { id: 'valeurs-lum', panneau: ['Valeurs'], fleches: [[1, valeurs, 'gauche']] },
  { id: 'vue-3d', largeur: 560, haut: 620, preparer() { reglerLumineusesAide({ d: 0.5, D: 1.5, a: 60, faisceau: 'visible' }); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[1, '#view-buttons [data-view="3d"]', 'haut'], [2, pt(420, 390), 'gauche', 60]] },
  { id: 'vue-dessus', largeur: 560, haut: 560, preparer() { reglerLumineusesAide({ d: 0.15, D: 2, a: 80, faisceau: 'visible', vue: 'top' }); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[1, '#view-buttons [data-view="top"]', 'haut'], [2, '#btn-echelle-angle', 'droite']] },
  { id: 'vue-dessus-echelle', largeur: 560, haut: 560,
    preparer() {
      reglerLumineusesAide({ d: 0.15, D: 2, a: 80, faisceau: 'visible', vue: 'top', longueurs: true });
      toggleRays(); toggleEchelleAngle();
    }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[3, pt(450, 300), 'bas', 60], [4, pt(690, 280), 'droite', 50]] },
  { id: 'vue-profil', largeur: 560, haut: 560, preparer() { reglerLumineusesAide({ d: 0.15, D: 2, a: 80, faisceau: 'visible', vue: 'side', longueurs: true }); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[1, '#view-buttons [data-view="side"]', 'haut'], [2, pt(390, 350), 'bas', 50]] },
  { id: 'vue-ecran', largeur: 560, preparer() { reglerLumineusesAide({ source: 'blanche', vue: 'screen', graphe: true, d: 0.15, D: 3, a: 50 }); }, attente: 800,
    cadre: '#lumineuses-area', marge: 0,
    fleches: [[1, '#view-buttons [data-view="screen"]', 'haut'], [2, pt(420, 235), 'bas', 50], [3, pt(380, 620), 'gauche', 60], [4, '#btn-decompose', 'droite']] },
  { id: 'decomposer-avant', largeur: 520, haut: 440, preparer() { figureBlanche(); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[1, '#view-buttons [data-view="screen"]', 'haut'], [2, '#btn-decompose', 'droite']] },
  { id: 'decomposer-apres', largeur: 520, haut: 440, preparer() { figureBlanche(); toggleDecompose(); }, attente: 3000,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[3, pt(345, 56), 'gauche', 60], [3, pt(300, 380), 'gauche', 60]] },
  { id: 'graphe-lum', largeur: 580,
    preparer() { reglerLumineusesAide({ d: 0.15, D: 3, a: 50, graphe: true, vue: 'screen' }); document.getElementById('btn-graph-lien').click(); },
    attente: 800, cadre: '#lumineuses-area', marge: 0, souris: pt(508, 523),
    fleches: [[1, pt(500, 524), 'gauche', 60], [2, '#btn-graph-pin', 'haut', 40], [3, '#btn-graph-lien', 'haut', 40], [4, pt(200, 450), 'haut', 50]] },

  // ── Ondes de surface ──
  { id: 'animation-surf', panneau: ['Animation'], preparer: surf,
    fleches: [[1, '#btn-playpause-surf', 'gauche'], [2, '#btn-playpause-surf ~ .btn-raz', 'droite'],
              [3, '#sl-speed-surf', 'gauche'], [4, '#sl-zoom-surf', 'gauche']] },
  { id: 'parametres-surf', panneau: ['Paramètres'], preparer: surf,
    fleches: [[1, '#sl-lambda-surf', 'gauche'], [2, '#sl-a-surf', 'gauche'], [3, () => sectionAide('Paramètres').querySelector('.btn-reset'), 'gauche']] },
  { id: 'options-surf', panneau: ['Options'], preparer: surf,
    fleches: [[1, '#btn-angle-surf', 'gauche'], [2, '#btn-graph-surf', 'gauche']] },
  { id: 'valeurs-surf', panneau: ['Valeurs'], preparer: surf, fleches: [[1, valeurs, 'gauche']] },
  { id: 'graphes-surf', largeur: 580,
    preparer() { surf(); reglerSurfacesAide({ lambda: 4, a: 4, graphe: true }); togglePauseSurfaces(); }, attente: 11000,
    cadre: '#surfaces-area', marge: 0,
    fleches: [[1, '#surf-graph-ctrl .graph-mode-btn', 'gauche'], [2, '#sel-surf-tab1', 'haut', 60],
              [3, pt(634, 190), 'droite', 50], [4, pt(850, 450), 'haut', 50]] }
];

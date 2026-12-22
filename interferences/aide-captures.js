// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

function onglet(o) { document.getElementById('tab-' + o).click(); }
function clic(...ids) { ids.forEach(i => document.getElementById(i).click()); }
function valeurs() { return [...sectionAide('Valeurs').querySelectorAll('.readout')].find(e => e.getClientRects().length); }
function defaut(titre) { return sectionAide(titre).querySelector('.btn-reset'); }
// Points relevés sur la scène, dans la fenêtre de 1280 × 760
const pt = (x, y) => () => ({ x, y });
const P = () => onglet('principe'), S = () => onglet('surfaces');
// Figure en lumière blanche, vue de face et un peu agrandie à la molette
function figureBlanche() {
  reglerLumineusesAide({ d: 0.15, D: 3, a: 50, b: 0.2, source: 'blanche', vue: 'screen' });
  screenViewZoom = 2;
  syncGraphAvecVueEcran();
}

var CAPTURES_AIDE = [
  // ── Interférences en 1D ──
  { id: 'representation-prin', panneau: ['Représentation'], preparer: P,
    fleches: [[1, '#btn-vue-spat-prin', 'gauche'], [2, '#btn-vue-temp-prin', 'droite']] },
  { id: 'controles-prin', panneau: ['Contrôles'], preparer: P,
    fleches: [[1, '#btn-playpause-prin', 'gauche'], [2, '#btn-playpause-prin ~ .btn-raz', 'droite'], [3, '#sl-speed-prin', 'gauche']] },
  { id: 'axe-prin', largeur: 620, haut: 560, preparer() { P(); reglerPrincipeAide({ xM: 1.6 }); togglePausePrincipe(); }, attente: 5000,
    cadre: '#principe-canvas', marge: 0,
    fleches: [[1, pt(56, 342), 'haut', 50], [1, pt(402, 368), 'haut', 50], [1, pt(932, 342), 'haut', 50]] },
  { id: 'parametres-prin', panneau: ['Paramètres'], preparer: P,
    fleches: [[1, '#btn-repr-signal-prin', 'gauche'], [2, '#sl-lambda-prin', 'gauche'], [3, '#sl-a1-prin', 'gauche'], [3, '#sl-a2-prin', 'gauche']] },
  { id: 'particules-prin', panneau: ['Paramètres', 'Options'], preparer() { P(); clic('btn-repr-part-prin'); },
    fleches: [[1, '#btn-repr-part-prin', 'haut', 40], [1, '#btn-env-prin', 'gauche']] },
  { id: 'graphes-prin', largeur: 500, haut: 520,
    preparer() {
      P(); reglerPrincipeAide({ xM: 1.6 }); clic('btn-graph-som-prin', 'btn-playpause-prin');
      preparerPanneauAide(['Graphes temporels']);
    },
    attente: 9000, cadre: () => ({ x: 700, y: 0, w: 580, h: 520 }),
    fleches: [[1, '#btn-graph-y1-prin', 'bas', 45], [2, () => document.querySelector('#prin-win-som input[type=checkbox]'), 'haut', 45],
              [3, '#prin-win-som .prin-graph-close', 'haut', 45]] },
  { id: 'options-prin', panneau: ['Options'], preparer: P,
    fleches: [[1, '#btn-env-prin', 'gauche'], [2, '#btn-reperes-prin', 'gauche'], [3, '#btn-cotes-prin', 'gauche'],
              [4, '#btn-delta-prin', 'gauche'], [5, '#btn-hide-beyond-mic-prin', 'gauche']] },
  { id: 'valeurs-prin', panneau: ['Valeurs'], preparer: P, fleches: [[1, valeurs, 'gauche']] },
  { id: 'temporelle-prin', panneau: ['Décalage temporel', 'Paramètres', 'Options', 'Valeurs'],
    preparer() { P(); clic('btn-vue-temp-prin'); curseurAide('sl-dt-temp', 0.6); },
    fleches: [[1, '#sl-dt-temp', 'gauche'], [2, '#sl-T-temp', 'gauche'], [2, '#sl-a1-temp', 'gauche'], [2, '#sl-a2-temp', 'gauche'],
              [3, '#btn-T-temp', 'gauche'], [3, '#btn-dt-temp', 'gauche'], [4, valeurs, 'gauche']] },

  // ── Ondes de surface ──
  { id: 'animation-surf', panneau: ['Animation'], preparer: S,
    fleches: [[1, '#btn-playpause-surf', 'gauche'], [2, '#btn-playpause-surf ~ .btn-raz', 'droite'],
              [3, '#sl-speed-surf', 'gauche'], [4, '#sl-zoom-surf', 'gauche']] },
  { id: 'parametres-surf', panneau: ['Paramètres'], preparer: S,
    fleches: [[1, '#chk-surf-s1', 'gauche'], [2, '#sel-src-surf', 'gauche'], [3, '#sl-lambda-surf', 'gauche'],
              [4, '#sl-b-surf', 'gauche'], [5, () => defaut('Paramètres'), 'gauche']] },
  { id: 'options-surf', panneau: ['Options'], preparer: S,
    fleches: [[1, '#btn-dist-surf', 'gauche'], [2, '#btn-interf-surf', 'gauche'], [3, '#btn-graph-surf', 'gauche']] },
  { id: 'valeurs-surf', panneau: ['Valeurs'], preparer: S, fleches: [[1, valeurs, 'gauche']] },
  { id: 'bassin-surf', largeur: 580, preparer() { S(); reglerSurfacesAide({ lambda: 4, b: 8, graphe: true }); togglePauseSurfaces(); }, attente: 9000,
    cadre: '#surf-canvas', marge: 0,
    fleches: [[1, '#surf-view-buttons', 'haut'], [2, pt(690, 135), 'droite', 50]] },
  { id: 'graphes-surf', largeur: 580, preparer() { S(); reglerSurfacesAide({ lambda: 4, b: 8, graphe: true }); togglePauseSurfaces(); }, attente: 9000,
    cadre: '#surfaces-area', marge: 0,
    fleches: [[1, '#surf-graph-ctrl .graph-mode-btn', 'gauche'], [2, '#sel-surf-tab1', 'haut', 60], [3, pt(850, 450), 'haut', 50]] },

  // ── Ondes lumineuses ──
  { id: 'parametres-lum', panneau: ['Paramètres expérimentaux'],
    fleches: [[1, '#btn-light-mono', 'gauche'], [2, '#sl-mask-shape', 'gauche'], [3, '#sl-a', 'gauche'], [3, '#sl-b', 'gauche'],
              [4, '#sl-D', 'gauche'], [5, '#sl-d', 'gauche'], [6, () => defaut('Paramètres expérimentaux'), 'gauche']] },
  { id: 'options-lum', panneau: ['Options'],
    fleches: [[1, '#btn-beam-mode', 'gauche'], [2, '#btn-rays', 'gauche'], [3, '#btn-lengths', 'gauche'], [4, '#btn-graph-intensite', 'gauche']] },
  { id: 'valeurs-lum', panneau: ['Valeurs'], fleches: [[1, valeurs, 'gauche']] },
  { id: 'vue-3d', largeur: 560, haut: 620, preparer() { reglerLumineusesAide({ d: 0.5, D: 1.5, a: 60, b: 0.3, faisceau: 'visible' }); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[1, '#view-buttons [data-view="3d"]', 'haut'], [2, pt(420, 390), 'gauche', 60]] },
  { id: 'vue-dessus', largeur: 560, haut: 560, preparer() { reglerLumineusesAide({ d: 0.15, D: 2, a: 80, b: 0.3, faisceau: 'visible', vue: 'top' }); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[1, '#view-buttons [data-view="top"]', 'haut'], [2, '#btn-echelle-angle', 'droite']] },
  { id: 'vue-dessus-echelle', largeur: 560, haut: 560,
    preparer() {
      reglerLumineusesAide({ d: 0.15, D: 2, a: 80, b: 0.3, faisceau: 'visible', vue: 'top', longueurs: true });
      toggleRays(); toggleEchelleAngle();
    }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[3, pt(450, 300), 'bas', 60], [4, pt(690, 280), 'droite', 50]] },
  { id: 'vue-profil', largeur: 560, haut: 560, preparer() { reglerLumineusesAide({ d: 0.15, D: 2, a: 80, b: 0.3, faisceau: 'visible', vue: 'side', longueurs: true }); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[1, '#view-buttons [data-view="side"]', 'haut'], [2, pt(390, 350), 'bas', 50]] },
  { id: 'vue-ecran', largeur: 560, preparer() { reglerLumineusesAide({ b: 0.2, vue: 'screen', graphe: true, d: 0.15, D: 3, a: 50 }); }, attente: 800,
    cadre: '#lumineuses-area', marge: 0,
    fleches: [[1, '#view-buttons [data-view="screen"]', 'haut'], [2, pt(420, 235), 'bas', 50], [3, pt(380, 620), 'gauche', 60], [4, '#btn-marche', 'droite']] },
  { id: 'decomposer-avant', largeur: 520, haut: 440, preparer() { figureBlanche(); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[1, '#view-buttons [data-view="screen"]', 'haut'], [2, '#btn-decompose', 'droite']] },
  { id: 'decomposer-apres', largeur: 520, haut: 440, preparer() { figureBlanche(); toggleDecompose(); }, attente: 3000,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[3, pt(345, 56), 'gauche', 60], [3, pt(300, 380), 'gauche', 60]] },
  { id: 'vue-ecran-marche', largeur: 640, preparer() { reglerLumineusesAide({ d: 0.15, D: 3, a: 50, b: 0.2, vue: 'screen', marche: true }); }, attente: 800,
    cadre: '#scene-canvas', marge: 0,
    fleches: [[5, pt(498, 380), 'bas', 50], [6, pt(405, 600), 'droite', 50], [7, '#btn-marche', 'droite']] },
  { id: 'graphe-lum', largeur: 580,
    preparer() { reglerLumineusesAide({ d: 0.15, D: 3, a: 50, b: 0.2, graphe: true, vue: 'screen' }); clic('btn-graph-lien'); },
    attente: 800, cadre: '#lumineuses-area', marge: 0, souris: pt(500, 519),
    fleches: [[1, pt(490, 519), 'gauche', 60], [2, '#btn-graph-pin', 'haut', 40], [3, '#btn-graph-lien', 'haut', 40], [4, pt(200, 450), 'haut', 50]] }
];

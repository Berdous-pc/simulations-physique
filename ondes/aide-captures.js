// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const SUFFIXE = { son: '', corde: '-corde', vagues: '-vagues' };
const CURSEURS_MILIEU = {
  son: ['#sl-rho', '#sl-kappa', '#sl-atten'],
  corde: ['#btn-aspect-discret', '#sl-mu', '#sl-T-tension', '#sl-atten-corde'],
  vagues: ['#sl-h-vagues', '#sl-g-vagues', '#sl-atten-vagues', '#btn-geo-atten-vagues']
};
function onglet(o) { document.getElementById('tab-' + o).click(); }
// Onde sinusoïdale émise dans l'onglet, avec les réglages r de reglerOngletAide
function onde(o, r) {
  onglet(o);
  reglerOngletAide(o, Object.assign({ mode: 'sinus' }, r));
  document.getElementById('btn-source-active-' + o).click();
}
// Point de la scène, repéré dans la zone de dessin
const surScene = (x, y) => () => { const c = document.getElementById('tube-canvas').getBoundingClientRect(); return { x: c.left + x(), y: c.top + y }; };
// Lignes de l'encadré « Propriétés de l'onde » : c, f, T, λ
function valeurOnde(o, n) { return document.querySelectorAll('#readout-props' + SUFFIXE[o] + ' .ro-props-row')[n]; }

const PANNEAUX = [].concat(...['son', 'corde', 'vagues'].map(o => [
  { id: 'animation-' + o, panneau: ['Animation'], preparer: () => onglet(o),
    fleches: [[1, '#btn-playpause' + (SUFFIXE[o]), 'gauche'], [2, `#btn-playpause${SUFFIXE[o]} ~ .btn-raz`, 'droite'], [3, '#sl-speed' + SUFFIXE[o], 'gauche']] },
  { id: 'milieu-' + o, panneau: [o === 'corde' ? 'Propriétés de la corde' : 'Propriétés du milieu'], preparer: () => onglet(o),
    fleches: CURSEURS_MILIEU[o].map((c, i) => [i + 1, c, c === '#btn-aspect-discret' ? 'droite' : 'gauche']) },
  { id: 'options-' + o, panneau: ['Options'], preparer() { onglet(o); reglerOngletAide(o, { mode: 'sinus' }); },
    fleches: [[1, '#btn-show-graph-' + o, 'gauche'], [2, '#btn-lambda-' + o, 'gauche']] },
  { id: 'onde-' + o, panneau: ["Propriétés de l'onde"], preparer() { onglet(o); reglerOngletAide(o, { mode: 'sinus' }); },
    fleches: [0, 1, 2, 3].map(n => [n ? 2 : 1, () => valeurOnde(o, n), 'gauche']) },
  { id: 'source-' + o, cadre: '#source-box', preparer() { onglet(o); reglerOngletAide(o, { mode: 'sinus' }); },
    fleches: [[1, '#sel-mode-' + o, 'gauche'], [2, '#btn-source-active-' + o, 'gauche'], [3, '#sl-freq' + SUFFIXE[o], 'gauche']]
      .concat(o === 'son' ? [] : [[3, '#sl-ampl' + SUFFIXE[o], 'gauche']]) }
]));
const GRAPHE = [[1, '#btn-graph-dpx', 'haut', 40], [2, '#btn-graph-dpt', 'haut', 40], [2, '#btn-beacon1', 'haut'],
                [4, '#btn-graph-both', 'haut', 40], [5, '#btn-graph-cursor', 'droite']];
const BARRE = [6, () => ({ x: 640, y: 450 }), 'haut', 40];

var CAPTURES_AIDE = PANNEAUX.concat([
  { id: 'chronometre', cadre: '#chrono-son', preparer() { onde('son', {}); }, attente: 3000,
    fleches: [[1, '#btn-chrono-start-son', 'bas'], [1, '#btn-chrono-reset-son', 'bas'], [2, '#chk-chrono-link-son', 'bas'],
              [3, '#btn-chrono-unit-T-son', 'droite'], [4, '#chrono-value-son', 'haut']] },
  { id: 'graphe-son', largeur: 640, preparer() { onde('son', { balises: { 1: 20 }, graphe: 'dpt' }); }, attente: 9000, cadre: '#left-col', marge: 0,
    fleches: [...GRAPHE, [3, surScene(() => sim.tubeLeft + sim.tubeLength * sim.beacon1.frac, 200), 'gauche', 50], BARRE] },
  { id: 'graphe-corde', largeur: 640, preparer() { onde('corde', { balises: { 1: 2.25 }, graphe: 'dpt' }); }, attente: 9000, cadre: '#left-col', marge: 0,
    fleches: [...GRAPHE, [3, surScene(() => simCorde.cordeLeft + simCorde.cordeLength * simCorde.beacon1.frac, 270), 'gauche', 50], BARRE] },
  { id: 'graphe-vagues', largeur: 640, preparer() { onde('vagues', { balises: { 1: 0.2 }, graphe: 'dpt' }); }, attente: 9000, cadre: '#left-col', marge: 0,
    fleches: [...GRAPHE, [3, surScene(() => simVagues.beacon1.x, 236), 'bas', 50]] },
  { id: 'particules', largeur: 640, preparer() { onde('son', { selection: 0.4 }); }, attente: 4000, cadre: '#anim-area', marge: 0,
    fleches: [[1, '#btn-pressure-color', 'haut'], [2, '#btn-select', 'haut']] },
  { id: 'vue-coupe', largeur: 640, preparer() { onde('vagues', { balises: { 1: 0.2 }, coupe: true }); }, attente: 9000, cadre: '#anim-area', marge: 0,
    fleches: [[1, '#btn-view-coupe-vagues', 'haut'], [2, () => ({ x: 420, y: 400 }), 'bas', 60]] }
]);

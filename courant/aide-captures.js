// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const attendre = ms => new Promise(z => setTimeout(z, ms));
const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
const scene = { largeur: 700, cadre: '#left-col', marge: 0, attente: 300 };

var CAPTURES_AIDE = [
  { id: 'fil', ...scene, async preparer() { toggleCircuit(); await attendre(1500); },
    fleches: [[1, point(735, 158), 'droite', 60], [2, point(790, 402), 'haut', 50], [3, point(325, 343), 'gauche', 60], [4, '#legend', 'droite', 45]] },
  { id: 'controles', panneau: ['Contrôles'],
    fleches: [[1, '#btn-playpause', 'gauche'], [2, '.btn-row .btn-raz', 'droite'], [3, '#sl-speed', 'gauche']] },
  { id: 'circuit', panneau: ['Circuit'],
    fleches: [[1, '.mat-row', 'gauche'], [2, '#btn-circuit', 'gauche'], [3, '#sl-U', 'gauche'], [4, '#sl-gene', 'gauche']] },
  { id: 'semi', preparer() { setMaterial('semi'); }, panneau: ['Circuit'], fleches: [[5, '#sl-temp', 'gauche']] },
  { id: 'mesures', async preparer() { toggleCircuit(); await attendre(2500); }, panneau: ['Mesures'],
    fleches: [[1, '#measures .readout:nth-child(1)', 'gauche', 45], [2, '#measures .readout:nth-child(2)', 'gauche', 45], [3, '#measures .readout:nth-child(3)', 'gauche', 45]] },
  { id: 'options', panneau: ['Options'], fleches: [[1, '#btn-trace', 'gauche'], [2, '#btn-arrows', 'gauche']] },
  { id: 'trajet', ...scene, async preparer() { toggleCircuit(); toggleArrows(); await attendre(2500); toggleTrace(); await attendre(600); togglePause(); },
    fleches: [[3, () => { const p = tracedPosition(), r = document.getElementById('scene-canvas').getBoundingClientRect(); return { x: r.left + p.x, y: r.top + p.y + 14 }; }, 'bas', 60]] }
];

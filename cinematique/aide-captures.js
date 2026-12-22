// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
// Course arrêtée à la date t (s)
function courseA(t) { NOTIONS_AIDE[0].illustrer(); sim.t = t; requestDraw(); }
const scene = { largeur: 700, cadre: '#left-col', marge: 0, attente: 400 };
const croix = () => {
  const r = document.getElementById('canvas-graph').getBoundingClientRect(), c = tangenteCrossZones[0];
  return { x: r.left + c.x + 11, y: r.top + c.y };
};

var CAPTURES_AIDE = [
  { id: 'course', ...scene, preparer() { courseA(2.5); },
    fleches: [[1, point(277, 486), 'bas', 50], [2, point(848, 268), 'haut', 50], [3, point(276, 105), 'droite', 50]] },
  { id: 'controles', panneau: ['Contrôles'],
    fleches: [[1, '#btn-play', 'gauche'], [2, '.btn-row .btn-raz', 'droite'], [3, '#btn-rewind', 'gauche'], [4, '#sl-speed', 'droite']] },
  { id: 'voitures', preparer() { ajouteVoiture(); }, panneau: ['Piste', 'Voitures'],
    fleches: [[1, '#sl-longueur', 'haut', 30], [2, '#num-x0-0', 'gauche', 45], [3, '#eq-0', 'gauche', 45], [4, '.car-suppr', 'droite', 45], [5, '#btn-ajouter', 'gauche'], [6, '.btn-stack .btn-raz', 'gauche']] },
  { id: 'graphes', panneau: ['Graphes'], fleches: [[1, '.seg-toggle', 'gauche']] },
  { id: 'tangente', ...scene, preparer() { razTout(); sim.voitures = [{ x0: 0, v0: 2, a: 4 }]; construitVoitures(); apresModif(); sim.t = 3.5; toggleTangente(); sim.tangentesFig = [{ idx: 0, t: 2, mode: 'x' }]; requestDraw(); },
    fleches: [[2, '#btn-tangente', 'gauche', 50], [3, () => ({ x: croix().x - 150, y: croix().y + 27 }), 'bas', 45], [4, croix, 'droite', 60], [5, '#btn-reticule', 'bas', 45]] }
];

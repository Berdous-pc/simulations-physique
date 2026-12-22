// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const attendre = ms => new Promise(z => setTimeout(z, ms));
const scene = { largeur: 700, cadre: '#left-col', marge: 0, attente: 400 };
// Point (t, z) du graphe principal, décalé de (dx, dy) pixels
const surCourbe = (t, dx = 0, dy = 0, z) => () => {
  const r = document.getElementById('canvas-courbe').getBoundingClientRect();
  return { x: r.left + geoCourbe.gx(t) + dx, y: r.top + geoCourbe.gy(z === undefined ? fVal(t) : z) + dy };
};

var CAPTURES_AIDE = [
  { id: 'graphe', ...scene,
    fleches: [[1, surCourbe(1.6, 0, -14), 'haut', 35], [2, surCourbe(0.6, 0, 4, 28.5), 'bas', 50], [3, () => ({ x: 622, y: 105 }), 'gauche', 35]] },
  { id: 'fonction', panneau: ['Fonction étudiée', 'Paramètres'],
    fleches: [[1, '#fon-select-display', 'gauche'], [2, '#params-box .param-row', 'gauche'], [3, '#params-box .btn-raz', 'gauche']] },
  { id: 'encadrement', panneau: ['Encadrement'],
    fleches: [[1, '#btn-enc-sym', 'gauche'], [2, '#sl-dt', 'gauche'], [3, '#btn-anim', 'gauche']] },
  { id: 'options', panneau: ['Options'],
    fleches: [[1, '#ck-tangente', 'gauche'], [2, '#ck-cotes', 'gauche'], [3, '#ck-coords', 'gauche'], [4, '#btn-graph-deriv', 'gauche'], [5, '#btn-chrono', 'gauche'], [6, '#btn-fusee', 'gauche']] },
  { id: 'derivee', ...scene, preparer() { NOTIONS_AIDE[0].illustrer(); toggleGraphDeriv(); },
    fleches: [[7, () => ({ x: 333, y: 642 }), 'bas', 45], [8, '#splitter', 'haut', 45]] },
  { id: 'decollage', preparer() { toggleFusee(); }, panneau: ['Décollage'],
    fleches: [[1, '#btn-fusee-play', 'gauche'], [2, '#bloc-fusee .btn-raz', 'droite'], [3, '#btn-fusee-rewind', 'gauche'], [4, '#sl-fusee-speed', 'droite']] },
  { id: 'fusee', ...scene, async preparer() { NOTIONS_AIDE[1].illustrer(); toggleFuseePlay(); while (sim.fuseeT < 8) await attendre(30); toggleFuseePlay(); },
    fleches: [[5, () => ({ x: 893, y: 400 }), 'droite', 50], [6, () => ({ x: 545, y: 100 }), 'gauche', 60]] },
  { id: 'mesures', preparer() { NOTIONS_AIDE[0].illustrer(); }, panneau: ['Mesures', '.btn-raz[onclick="razTout()"]'],
    fleches: [[1, '.ro-grid', 'gauche', 45], [2, '.ro-secante', 'gauche', 45], [3, '.ro-tangente', 'gauche', 45], [4, '.btn-raz[onclick="razTout()"]', 'gauche']] }
];

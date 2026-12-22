// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
// Point de la scène de Dissolution, en unités de la scène
function surScene(x, y) {
  const r = document.getElementById('diss-canvas').getBoundingClientRect();
  return { x: r.left + x * r.width / DISS_STAGE_W, y: r.top + y * r.height / DISS_STAGE_H };
}
// Chlorure de magnésium : n mmol dissoutes
async function dissoudre(n) {
  setMainTab('dissolution');
  document.getElementById('diss-select-solute').value = 'mgcl2';
  onDissSoluteChange('mgcl2');
  for (let i = 0; i < n; i++) { dissAddMole(); await new Promise(z => setTimeout(z, 300)); }
  while (dissState.flying.length) await new Promise(z => setTimeout(z, 20));
  await new Promise(z => setTimeout(z, 2500));
  dissTogglePause();
}
// Un morceau posé sur la table et un autre tenu au-dessus
function morceaux() {
  const s = SOLUTES.find(x => x.id === 'mgcl2');
  dissState.restingGrains.push({ x: 445, y: dissState.tableY - 8, solute: s, rot: 0 });
  dissState.heldGrain = { x: 440, y: 260, solute: s, rot: 0, history: [] };
  dissDrawScene();
}

var CAPTURES_AIDE = [
  // ── Onglet Mécanisme ──
  { id: 'animation', largeur: 700, cadre: '#anim-area', marge: 0, preparer() { seekTo(13500); }, attente: 300,
    fleches: [[1, '#zoom-frame', 'bas', 70], [2, point(613, 110), 'droite', 60], [3, point(923, 362), 'bas', 45]] },
  { id: 'controles-m', panneau: ['Contrôles'],
    fleches: [[1, '#btn-playpause', 'gauche'], [2, '#section-mecanisme .btn-raz', 'gauche'], [3, '#progress-bar', 'gauche'], [4, '#speed-select', 'droite'], [5, '.btn-fullscreen', 'gauche']] },
  // ── Onglet Dissolution ──
  { id: 'scene', largeur: 640, cadre: '#diss-scene-wrap', marge: 0, async preparer() { await dissoudre(4); morceaux(); }, attente: 300,
    fleches: [[1, '#diss-legend', 'droite', 50], [2, () => surScene(440, 240), 'haut', 50],
              [3, () => surScene(dissState.glass.x0 + dissState.glass.w, dissState.glass.waterTopY + 30), 'droite', 50], [4, () => surScene(458, dissState.tableY - 8), 'droite', 45]] },
  { id: 'tableau', largeur: 640, cadre: '#diss-bottom-zone', marge: 0, async preparer() { await dissoudre(4); }, attente: 300,
    fleches: [[1, '#diss-eq-solute', 'gauche', 45], [2, '#diss-tbody-initial', 'gauche', 45], [3, '#diss-tbody-final', 'gauche', 45]] },
  { id: 'controles-d', preparer() { setMainTab('dissolution'); }, panneau: ['Contrôles'],
    fleches: [[1, '#diss-btn-add', 'gauche'], [2, '#diss-btn-playpause', 'gauche'], [3, '#section-dissolution .btn-raz', 'gauche']] },
  { id: 'reglages', preparer() { setMainTab('dissolution'); }, panneau: ['Soluté', 'Volume de la solution', 'Unité d\'affichage'],
    fleches: [[1, '#diss-select-solute', 'gauche'], [2, '#diss-sl-vol', 'gauche'], [3, '.diss-unit-toggle', 'gauche']] }
];

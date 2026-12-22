// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

// Une seule simulation, partie loin de l'équilibre
function enCours(lancer) {
  reglerAide({ sims: [{ n: [60, 80, 10, 0], p: [60, 30] }, { n: [60, 80, 10, 0], p: [60, 30] }], vue: 'graphe' });
  setSimCount(1); resetSim();
  if (lancer) togglePause();
}
// Pastille de Qr : dernier disque dessiné par drawFrise
function pastille() {
  const s = sims[0], c = s.friseCtx, arc = c.arc; let p;
  c.arc = function (x, y) { p = { x, y }; return arc.apply(c, arguments); };
  drawFrise(s); delete c.arc;
  const r = s.friseCanvas.getBoundingClientRect();
  return { x: r.left + p.x, y: r.top + p.y };
}

// Point survolé : on vise la courbe B vers 3 s, puis on lit le disque dessiné
function vise() {
  const h = sims[0].history, i = h.t.findIndex(t => t >= 3), b = _axisBounds();
  const c = sims[0].chartCanvas, W = c.clientWidth, H = c.clientHeight, f = Math.max(9, Math.min(W, H) * 0.05);
  return pointAide(c, (4.6 * f + (W - 5.8 * f) * h.t[i] / b.xTop) / W, (H - 3.4 * f - (H - 4.8 * f) * h.B[i] / b.yTop) / H);
}
function survole() {
  const s = sims[0], c = s.chartCtx, arc = c.arc; let p;
  c.arc = function (x, y) { p = { x, y }; return arc.apply(c, arguments); };
  drawChart(s); delete c.arc;
  const r = s.chartCanvas.getBoundingClientRect();
  return { x: r.left + p.x, y: r.top + p.y - 6 };
}

// Attend que la réaction ait duré s secondes
async function jusque(s) {
  while (!(sims[0].history.t.slice(-1)[0] >= s)) await new Promise(r => setTimeout(r, 100));
}

var CAPTURES_AIDE = [
  { id: 'controle', panneau: ['Contrôle'],
    fleches: [[1, '#btn-playpause', 'gauche'], [2, '.btn-raz', 'droite'], [3, '#sl-speed', 'gauche']] },
  { id: 'parametres', panneau: ['Paramètres'], preparer() { enCours(); },
    fleches: [[1, '#btn-nsim-1', 'gauche'], [2, '#sl-NA-1', 'gauche'], [2, '#sl-NB-1', 'gauche'],
              [2, '#sl-NC-1', 'gauche'], [2, '#sl-ND-1', 'gauche'],
              [3, '#sl-probAB-1', 'gauche'], [3, '#sl-probCD-1', 'gauche']] },
  { id: 'quantites', panneau: ['Quantités'], async preparer() { enCours(true); await jusque(4); },
    fleches: [[1, '#btn-theo-1', 'gauche'],
              [2, () => document.getElementById('ro-A-1').closest('.ro-chocs-grid'), 'gauche']] },
  { id: 'graphe', async preparer() { enCours(true); await jusque(4.5); },
    cadre: '#equilibre-chart-1', marge: 0,
    souris: vise,
    fleches: [[1, '#equilibre-legende-1', 'droite'],
              [2, survole, 'haut', 45]] },
  { id: 'frise', async preparer() { enCours(true); await jusque(3); },
    cadre: ['#frise-canvas-1', '#ck-qr-inst-1'], marge: 6,
    fleches: [[1, () => { const p = pastille(); return { x: p.x - 42, y: p.y - 42 }; }, 'gauche', 45], [2, '#ck-qr-inst-1', 'gauche']] }
];

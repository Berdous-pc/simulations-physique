// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const COURANT = [{ T: 35, A: 30, B: 60, cata: 0 }];
function enCours(r) { reglerAide(r || COURANT); togglePause(); }

// Milieu de la paire A-B la plus serrée, ou catalyseur le plus à droite
function molecule(catalyseur) {
  const s = sims[0], r = s.canvas.getBoundingClientRect(), k = r.width / s.cw, m = s.molecules;
  let p;
  if (catalyseur) p = m.filter(a => a.type === 'cata').sort((a, b) => b.x - a.x)[0];
  else {
    let d = Infinity;
    for (const a of m) for (const b of m) {
      const e = Math.hypot(a.x - b.x, a.y - b.y);
      if (a.type === 'A' && b.type === 'B' && e < d && a.x < s.cw / 2) { d = e; p = { x: Math.min(a.x, b.x) - s.molRadius, y: (a.y + b.y) / 2 }; }
    }
  }
  return { x: r.left + (p.x + (catalyseur ? s.molRadius : 0)) * k, y: r.top + p.y * k };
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
  { id: 'parametres', panneau: ['Paramètres'],
    preparer() { reglerAide([{ T: 35, A: 30, B: 60, cata: 3, rayon: true }]); },
    fleches: [[1, '#btn-nsim-1', 'gauche'], [2, '#sl-T-1', 'gauche'], [3, '#sl-NA-1', 'gauche'],
              [3, '#sl-NB-1', 'gauche'], [4, '#sl-CATA-1', 'gauche'], [5, '#ck-radius-1', 'gauche']] },
  { id: 'quantites', panneau: ['Quantités'], async preparer() { enCours(); await jusque(4); },
    fleches: [[1, () => document.getElementById('ro-A-1').closest('.ro-chocs-grid'), 'gauche']] },
  { id: 'recipient', haut: 560, largeur: 380,
    preparer() { reglerAide([{ T: 20, A: 15, B: 15, cata: 3, rayon: true }]); },
    cadre: '#recipient-canvas-1', marge: 0,
    fleches: [[1, () => molecule(false), 'gauche'], [2, () => molecule(true), 'droite']] },
  { id: 'graphe', async preparer() { enCours(); await jusque(4.5); },
    cadre: '#cinetique-chart-1', marge: 0,
    souris: vise,
    fleches: [[1, '#cinetique-legende-1', 'droite'],
              [2, survole, 'haut', 45]] }
];

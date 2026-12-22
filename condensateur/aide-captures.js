// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
// Attend que le circuit ait atteint l'instant t (s) depuis la remise à zéro
async function jusque(t) { while (sim.tTotal < t * 1000) await new Promise(z => setTimeout(z, 20)); }
// Point de la courbe du graphe 1 à l'instant t (s)
function surCourbe(t) {
  const cv = document.getElementById('graph-Uc'), r = cv.getBoundingClientRect(), p = graphPadsFor('graph-Uc');
  const d = graphDefFor(sim.graphTab1), v = d.data.reduce((a, b) => Math.abs(b.t - t * 1000) < Math.abs(a.t - t * 1000) ? b : a).v;
  return { x: r.left + p.l + (t * 1000 - sim.viewOffsetMs) / sim.graphWindowMs * (r.width - p.l - p.r),
           y: r.top + p.t + (d.yMax - v) / (d.yMax - d.yMin) * (r.height - p.t - p.b) };
}

var CAPTURES_AIDE = [
  { id: 'controles', panneau: ['Contrôles'],
    fleches: [[1, '#btn-playpause', 'gauche'], [2, '#btn-playpause ~ .btn-raz', 'droite'], [3, '#sl-speed', 'gauche']] },
  { id: 'phase', panneau: ['Phase'], preparer() { setPhase('charge'); },
    fleches: [[1, '#btn-charge', 'gauche'], [2, '#btn-discharge', 'droite'], [3, '#state-indicator', 'gauche']] },
  { id: 'parametres', panneau: ['Paramètres'],
    fleches: [[1, '#btn-plus-left', 'gauche'], [2, '#sl-E', 'gauche'], [3, '#sl-C', 'gauche'], [4, '#sl-R1', 'gauche'], [4, '#sl-R2', 'gauche']] },
  { id: 'options', panneau: ['Options'], fleches: [[1, '#btn-toggle-graph', 'gauche']] },
  { id: 'valeurs', panneau: ['Valeurs instantanées'],
    async preparer() { curseurAide('sl-speed', 4); setPhase('charge'); await jusque(3); togglePause(); },
    fleches: [[1, () => document.getElementById('ro-Uc').closest('.readout'), 'gauche'], [1, () => document.getElementById('ro-i').closest('.readout'), 'droite'],
              [2, () => document.getElementById('ro-tau-chg').closest('.readout'), 'gauche'], [2, () => document.getElementById('ro-tau-dis').closest('.readout'), 'droite']] },
  { id: 'schema', largeur: 620, haut: 640, cadre: '#circuit-canvas', marge: 0,
    async preparer() { curseurAide('sl-speed', 4); setPhase('charge'); await jusque(3); togglePause(); },
    attente: 300,
    fleches: [[1, point(122, 300), 'gauche', 50], [2, point(702, 95), 'haut', 50], [3, point(750, 312), 'haut', 50], [4, point(430, 400), 'gauche', 60], [4, point(570, 400), 'droite', 60]] },
  { id: 'graphes', largeur: 640, cadre: '#left-col', marge: 0,
    async preparer() {
      reglerAide({ E: 5, C: 200, R1: 5000, R2: 10000, graphe: true, g1: 'Uc', g2: 'i', fenetre: 25 });
      curseurAide('sl-speed', 4);
      setPhase('charge'); while (!sim.syncFrozen) await new Promise(z => setTimeout(z, 20));
      setPhase('discharge'); while (!sim.syncFrozen) await new Promise(z => setTimeout(z, 20));
    },
    souris: () => surCourbe(1.5), attente: 300,
    fleches: [[1, '#btn-graph-mode', 'haut', 45], [2, '#sel-graph1', 'haut', 45], [2, '#sel-graph2', 'droite', 45], [3, () => surCourbe(1.5), 'bas', 70],
              [4, '#btn-graph-cursor', 'haut', 45], [5, '#btn-graph-prev', 'haut', 80], [6, '#btn-graph-zoom', 'haut', 45], [7, '#btn-graph-auto', 'droite'], [8, point(2, 455), 'gauche']] }
];

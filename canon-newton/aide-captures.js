// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

// Tir de vitesse v0 suivi jusqu'à la date t (s)
function tirer(v0, t) { regle('v0', v0); sim.t = Math.min(t, sim.tir.tFin); sim.fini = sim.t >= sim.tir.tFin; majBoutons(); }
// Point de la fenêtre pour une position (km), et pour un tir à la fraction f de sa durée
function surScene(x, y) {
  const c = document.getElementById('canvas-scene'), r = c.getBoundingClientRect(), v = calculeVue(c.clientWidth, c.clientHeight);
  return { x: r.left + _px(v, x), y: r.top + _py(v, y) };
}
const surTir = (tir, t) => { const e = etatA(tir, t); return surScene(e.x, e.y); };

var CAPTURES_AIDE = [
  { id: 'scene', largeur: 700, cadre: '#left-col', marge: 0, attente: 400,
    preparer() { reinitialise(); regle('H', 500); setZoom(zoomPour(0.74)); [4, 6, 7].forEach(v => tirer(v, 1e6)); tirer(7.617, 3000); },
    fleches: [[1, () => surScene(-190, R_TERRE + 130), 'gauche', 60], [2, () => surTir(sim.tir, 1700), 'droite', 60],
      [3, () => surTir(sim.anciens[2].tir, 900), 'gauche', 60], [4, () => surTir(sim.anciens[1].tir, 1e6), 'gauche', 60]] },
  { id: 'controles', preparer() { reinitialise(); tirer(0.2, 1e6); regle('v0', 0.3); }, panneau: ['Contrôles'],
    fleches: [[1, '#btn-play', 'gauche'], [2, '#btn-raz', 'droite'], [3, '#btn-effacer', 'gauche'], [4, '#sl-speed', 'droite']] },
  { id: 'tir', preparer() { reinitialise(); onReperes(true); }, panneau: ['Paramètres du tir'],
    fleches: [[1, '#sl-H', 'gauche'], [2, '#sl-alpha', 'gauche'], [3, '#sl-v0', 'gauche'], [4, '#num-v0', 'droite'], [5, '#rep-liberation', 'droite']] },
  { id: 'zoom-vecteurs', preparer() { reinitialise(); onVecteur('vecV', true); }, panneau: ['Zoom', 'Vecteurs'],
    fleches: [[1, '.centre-ligne .seg-toggle', 'droite'], [2, '#sl-zoom', 'gauche'], [3, '#ck-vecA', 'gauche']] }
];

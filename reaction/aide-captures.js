// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
function choisir(onglet, label) {
  setOnglet(onglet);
  const i = REACTIONS.findIndex(r => r.label === label), eq = onglet === 'equilibrage';
  document.getElementById(eq ? 'sel-reaction-eq' : 'sel-reaction-lim').value = i;
  onReactionChange(eq ? 'eq' : 'lim', i);
}
function equilibrage(coeffs) {
  choisir('equilibrage', '2 H₂ + O₂ → 2 H₂O');
  coeffs.forEach((c, i) => { state.coeffsUser[i] = c; });
  buildEquationUI('eq'); fixAndRedraw('eq');
}
function limitant(quantites) {
  choisir('limitant', '3 H₂ + N₂ → 2 NH₃');
  quantites.forEach((q, i) => { state.qtesLimInit[i] = q; });
  updateQtyWidgets(); razLimitant();
}
function vitesse(id, v) {
  const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event('input'));
}
const cadre = { largeur: 640, cadre: '#sim-area', marge: 0, attente: 900 };

var CAPTURES_AIDE = [
  // ── Onglet Équilibrage ──
  { id: 'choix-eq', preparer() { equilibrage([1, 1, 1]); }, panneau: ['Réaction'], fleches: [[1, '#sel-reaction-eq', 'gauche']] },
  { id: 'equation', ...cadre, haut: 560, preparer() { equilibrage([2, 1, 2]); },
    fleches: [[2, '.coeff-widget', 'gauche', 45], [3, point(165, 385), 'bas', 50], [4, point(610, 270), 'bas', 50]] },
  { id: 'actions-eq', preparer() { equilibrage([2, 1, 2]); }, panneau: ['Vitesse d\'animation', 'Actions'],
    fleches: [[1, '#speed-slider-eq', 'gauche'], [2, '#btn-tester', 'gauche'], [3, '#btn-raz-eq', 'gauche']] },
  { id: 'tester', ...cadre, preparer() { equilibrage([2, 2, 2]); vitesse('speed-slider-eq', 3); testerEquilibrage(); },
    fleches: [[4, point(677, 272), 'droite', 50], [5, point(464, 624), 'gauche', 60], [6, '#status-msg', 'gauche', 45]] },
  { id: 'options-eq', preparer() { equilibrage([2, 1, 2]); }, panneau: ['Options'],
    fleches: [[1, '#btn-show-products-eq', 'gauche'], [2, '#btn-show-reactifs-eq', 'gauche'], [3, '#btn-show-one-eq', 'gauche']] },
  { id: 'test-eq', preparer() { equilibrage([2, 1, 2]); }, panneau: ['#btn-test-mode-eq'], fleches: [[1, '#btn-test-mode-eq', 'gauche']] },
  // ── Onglet Réactif limitant ──
  { id: 'choix-lim', preparer() { limitant([6, 4]); }, panneau: ['Réaction (équilibrée)', 'Actions'],
    fleches: [[1, '#sel-reaction-lim', 'gauche'], [2, '#btn-random-lim', 'gauche']] },
  { id: 'tableau', ...cadre, haut: 600, preparer() { limitant([6, 4]); },
    fleches: [[3, point(594, 209), 'droite', 45], [4, point(588, 266), 'droite', 50], [5, '#foot-avancement', 'bas', 45]] },
  { id: 'actions-lim', preparer() { limitant([6, 4]); }, panneau: ['Vitesse d\'animation', 'Actions'],
    fleches: [[1, '#speed-slider', 'gauche'], [2, '#btn-reagir-max', 'gauche'], [3, '#btn-reagir-step', 'gauche'], [4, '#btn-raz-lim', 'gauche']] },
  { id: 'avancement', ...cadre, haut: 600, async preparer() { limitant([6, 4]); vitesse('speed-slider', 3); await new Promise(z => setTimeout(z, 300)); lancerReactionMax(); await new Promise(z => setTimeout(z, 1200)); clearStatus(); },
    fleches: [[5, point(434, 257), 'gauche', 45], [6, point(756, 265), 'droite', 45], [7, '#foot-avancement', 'bas', 45]] },
  { id: 'options-lim', preparer() { limitant([6, 4]); }, panneau: ['Options'],
    fleches: [[1, '#btn-prediction', 'gauche'], [2, '#btn-comparaison', 'gauche'], [3, '#btn-show-one-lim', 'gauche']] },
  { id: 'lignes-lim', ...cadre, preparer() { limitant([6, 4]); togglePrediction(); cycleComparaison(); cycleComparaison(); },
    fleches: [[4, () => document.querySelectorAll('.pred-widget')[3], 'droite', 45], [5, '.cmp-limitant', 'bas', 45]] },
  { id: 'test-lim', preparer() { limitant([6, 4]); }, panneau: ['#btn-test-mode-lim'], fleches: [[1, '#btn-test-mode-lim', 'gauche']] }
];

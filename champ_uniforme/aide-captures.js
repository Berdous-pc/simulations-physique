// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const PES = 'champ-pesanteur', ELE = 'champ-electrique';
const attendre = ms => new Promise(r => setTimeout(r, ms));
function onglet(o) { document.getElementById('tab-' + o).click(); }
// Commande de l'onglet : mêmes identifiants, avec e- pour le champ électrique
function cmd(o, id) { return document.getElementById(o === ELE ? id.replace('-', '-e-') : id); }
function tirer(o, r) { onglet(o); if (o === PES) reglerPesanteurAide(r); else reglerElectriqueAide(r); cmd(o, 'btn-playpause').click(); }
function fini(o) { return (o === PES ? sim : simE).ended; }
async function attendreFin(o) { for (let i = 0; i < 90 && !fini(o); i++) await attendre(100); }
// Deux mouvements menés à leur fin et sauvegardés
async function sauverDeux(o) {
  const essais = o === PES ? [{ alpha: 45 }, { alpha: 60 }] : [{ E: 1e4 }, { E: 2e4 }];
  for (const r of essais) {
    tirer(o, r);
    await attendreFin(o);
    cmd(o, 'btn-save').click();
  }
  (o === PES ? savedRuns : savedRunsE).forEach(s => { s.hidden = false; });
  majLegende();
}
// Point du canvas des graphes ou de la scène, en px de la fenêtre
function surCanvas(id, x, y) {
  const b = document.getElementById(id).getBoundingClientRect();
  return { x: b.left + x, y: b.top + y };
}
// Point de la course en cours à la fraction f de sa durée
function pointCourse(f) {
  const s = _simActive(), q = s.graphData[Math.round(f * (s.graphData.length - 1))];
  const p = _avecSim(s, () => toCanvas(q.x, q.y));
  return surCanvas('anim-canvas', p.cx, p.cy);
}
// Prise de la scène, à la distance k de l'origine de la flèche v₀
function prise(k) { return () => surCanvas('anim-canvas', _prises.x + _prises.ux * _prises[k], _prises.y + _prises.uy * _prises[k]); }
// Point de la première courbe du graphe n à la fraction f
function pointGraphe(n, f) {
  const g = _gPanneaux[n], s = g.series[0], q = s.courbe[Math.round(f * (s.courbe.length - 1))];
  return surCanvas('graph-canvas', g.ox + g.toGX(s.x(q)), g.toGY(s.y(q)));
}
// Rectangle de la scène en fractions de sa taille
function partScene(x, y, w, h) {
  const b = document.getElementById('anim-area').getBoundingClientRect();
  return { x: b.left + x * b.width, y: b.top + y * b.height, w: w * b.width, h: h * b.height };
}
// Graphes sur la moitié basse, mouvement terminé
async function graphes(o, r) { tirer(o, r); await attendreFin(o); }

// Mouvement terminé, un point épinglé, sa fiche au-dessus de la trajectoire
async function epingler(o) {
  tirer(o, o === PES ? { h: 5, coordonnees: true } : { L: 0.15 });
  await attendreFin(o);
  const p = pointCourse(o === PES ? 0.45 : 0.3), b = document.getElementById('anim-canvas').getBoundingClientRect();
  togglePinMode();
  _updateAnimHover(p.x - b.left, p.y - b.top);
  _coordsEpingle = true;
  clicScene(p.x - b.left, p.y - b.top);
  _simActive().analysisPoints[0].fiche = { dx: 25, dy: -140, libre: true };
}

// Rubriques communes : une image par onglet
const communes = [PES, ELE].flatMap(o => [
  { id: 'controles-' + o, panneau: ['Contrôles'], preparer() { onglet(o); },
    fleches: [[1, () => cmd(o, 'btn-playpause'), 'gauche'],
              [2, () => document.querySelector('#' + cmd(o, 'btn-playpause').id + ' ~ .btn-raz'), 'droite'],
              [3, () => cmd(o, 'btn-rewind'), 'gauche'], [4, () => cmd(o, 'sl-speed'), 'droite'],
              [5, () => cmd(o, 'btn-save'), 'gauche']] },
  { id: 'trajectoire-' + o, panneau: ['Trajectoire'], preparer() { onglet(o); },
    fleches: [[1, () => cmd(o, 'btn-disp-chrono'), 'gauche'], [2, () => cmd(o, 'sl-deltat'), 'gauche']] },
  { id: 'vecteurs-' + o, panneau: ['Vecteurs'], preparer() { onglet(o); },
    fleches: [[1, () => cmd(o, 'btn-vec-pos'), 'gauche'],
              [2, () => cmd(o, 'btn-vec-pos').closest('.panel-section').querySelector('.sel-vec-mode'), 'droite'],
              [3, () => cmd(o, 'chk-hover-coords'), 'gauche'], [4, () => cmd(o, 'btn-vec-pos').closest('.panel-section').querySelector('.field-arrow'), 'droite']] },
  { id: 'equations-' + o, panneau: ['Équations', 'Valeurs'], preparer() { onglet(o); },
    fleches: [[1, o === PES ? '#equations' : '#equations-e', 'gauche'], [2, o === PES ? '#valeurs' : '#valeurs-e', 'gauche']] },
  { id: 'vue-' + o, attente: 900,
    // Zoomée vers le bas : la trajectoire monte dans l'image, et Recadrer est actif
    async preparer() { tirer(o, { vit: true }); await attendreFin(o); zoomer(o === PES ? 2.1 : 1.5, _animW * 0.5, _animH * (o === PES ? 0.95 : 0.8)); },
    cadre: () => partScene(0.3, 0, 0.7, 0.55),
    fleches: [[1, '#btn-axis-ortho', 'haut'], [2, '#btn-zoom-in', 'haut'], [3, '#btn-zoom-default', 'haut'],
              ...(o === ELE ? [[4, '#btn-zoom-armatures', 'haut']] : [])] },
  { id: 'epingler-' + o, attente: 3500, preparer() { return epingler(o); },
    cadre: () => partScene(0.22, 0, 0.78, o === PES ? 0.62 : 0.66),
    fleches: [[1, '#btn-pin-mode', 'haut'], [2, '.fiche .fiche-plier', 'haut', 45], [3, '.fiche .btn-icone:nth-last-child(2)', 'haut', 45],
              [4, '.fiche .btn-icone:last-child', 'droite', 50], [5, '.fiche .fiche-coin', 'droite', 50]] },
  { id: 'regler-epingle-' + o, attente: 1500,
    async preparer() {      // v et a ; fiche et bulle au-dessus du point, pour voir les deux flèches
      await epingler(o);
      const p = _simActive().analysisPoints[0];
      p.vec.acc = true;
      p.fiche.dy = -285;
      await attendre(2500);
      ouvrirEpingle(p);
    },
    cadre: () => {
      const f = document.querySelector('.fiche').getBoundingClientRect(), p = pointCourse(o === PES ? 0.45 : 0.3);
      return { x: f.left - 60, y: f.top - 12, w: f.width + 75, h: p.y - f.top + (o === PES ? 125 : 85) };
    },
    fleches: [[1, '#bulle-epingle .vec-btn-row', 'gauche'], [2, '#bulle-epingle .pin-coords-label', 'gauche'],
              [3, '#bulle-epingle > .btn-scene', 'droite', 50]] },
  { id: 'comparer-' + o, preparer() { return sauverDeux(o); },
    cadre: () => { const b = document.getElementById('legende').getBoundingClientRect();
                   return { x: b.left - 260, y: b.top - 10, w: b.width + 270, h: b.height + 60 }; },
    fleches: [[1, '.legende-ligne .legende-num', 'gauche', 50], [2, '.legende-plus', 'haut'],
              [3, '.legende-ligne .btn-icone:last-child', 'droite'], [4, '#btn-tout-rejouer', 'bas']] }
]);

var CAPTURES_AIDE = [
  ...communes,
  { id: 'conditions', panneau: ['Conditions initiales'],
    fleches: [[1, '#sl-v0', 'gauche'], [2, '#num-v0', 'gauche', 42]] },
  { id: 'forces', panneau: ['Forces'],
    fleches: [[1, '#sl-mass', 'gauche'], [2, '#sl-g', 'gauche'], [3, '#btn-friction', 'gauche'], [4, '#sl-wind', 'gauche']] },
  { id: 'condensateur', panneau: ['Condensateur'], preparer() { onglet(ELE); },
    fleches: [[1, '#btn-e-arm-parallel', 'gauche'], [2, '#sl-e-E', 'gauche'], [3, '#sl-e-L', 'gauche']] },
  { id: 'particule', panneau: ['Particule'], preparer() { onglet(ELE); },
    fleches: [[1, '#sel-e-particle', 'gauche'], [2, '#sl-e-v0', 'gauche'], [3, '#sl-e-alpha', 'gauche']] },
  { id: 'scene', preparer() { onglet(PES); reglerPesanteurAide({ h: 5, alpha: 50, vit: true }); }, attente: 1200,
    cadre: () => partScene(0, 0.28, 0.6, 0.72),
    fleches: [[1, () => surCanvas('anim-canvas', _prises.x, _prises.y + 14), 'bas', 60],
              [2, prise('tete'), 'droite', 70], [3, prise('poignee'), 'gauche', 60]] },
  { id: 'scene-e', preparer() { onglet(ELE); reglerElectriqueAide({ L: 0.15 }); onSliderEAlpha(25); recadrer(simE, true); }, attente: 1200,
    cadre: () => partScene(0, 0.2, 0.6, 0.6),
    fleches: [[1, prise('tete'), 'haut', 60], [2, prise('poignee'), 'haut', 60]] },
  { id: 'projection', attente: 1800, haut: 600,
    async preparer() { tirer(PES, { vit: true }); await attendreFin(PES); setViewMode('proj-y'); await attendre(1500); toggleSplitPhase(); },
    cadre: () => partScene(0, 0, 1, 1),
    fleches: [[1, '#sel-vue', 'haut'], [2, '#btn-split-phase', 'bas', 50]] },
  { id: 'graphes', preparer() { return graphes(PES, { vit: true, graphes: ['y(t)', 'energies'] }); },
    cadre: '#graph-area', marge: 0, souris: () => pointGraphe(0, 0.3),
    fleches: [[1, '#btn-graph-dual', 'haut'], [2, '#graph-ctrl .graph-communs button:nth-child(2)', 'haut'],
              [3, '#sel-tab1', 'haut'], [3, '#sel-tab2', 'haut'], [4, '.graph-energies label', 'haut'],
              [5, () => pointGraphe(0, 0.3), 'gauche', 60]] },
  { id: 'graphes-e', preparer() { return graphes(ELE, { vit: true, graphes: ['x(t)', 'vy(t)'] }); },
    cadre: '#graph-area', marge: 0, souris: () => pointGraphe(0, 0.5),
    fleches: [[1, '#btn-graph-dual', 'haut'], [2, '#graph-ctrl .graph-communs button:nth-child(2)', 'haut'],
              [3, '#sel-tab1', 'haut'], [3, '#sel-tab2', 'haut'], [4, () => pointGraphe(0, 0.5), 'droite', 60]] },
  { id: 'outils-graphe',
    async preparer() {
      await graphes(PES, { vit: true, graphes: ['y(t)'] });
      const g = _gPanneaux[0];
      sim.tangentes.push({ cle: g.cle, nom: g.series[0].nom, run: null, p: sim.graphData[Math.round(sim.graphData.length * 0.75)] });
      _memoriserVue(g);      // « Vue précédente » actif
      document.getElementById('btn-graphe-outils').click();
    },
    cadre: '#graph-area', marge: 0,
    fleches: [[1, '#btn-graphe-tangente', 'droite', 45], [2, '#btn-graphe-reticule', 'droite', 45],
              [3, '#btn-graphe-zoom', 'droite', 45], [4, '#btn-graphe-prec', 'droite', 45]] }
];

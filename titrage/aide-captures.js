// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
const pause = ms => new Promise(z => setTimeout(z, ms));
// Verse n mL d'un coup, avec les points des graphes
function verser(n) {
  for (let i = 1; i <= n; i++) { for (let j = 0; j < 10; j++) ajouterTitrant(0.1); _pushChartPointAt(i); }
  drawTitrageGraph(); _drawMainGraph(); updatePhAnalysisBtns();
}
// Verse n mL par le vidage automatique : les espèces ont le temps de réagir
async function verserVite(n) {
  curseurAide('slider-debit', 5); toggleVidageAuto();
  while (state.titrageVverse < n) await pause(20);
  _arreterVidageAuto(); await pause(2000);
}
// Mode Test : fenêtre de préparation, ou tableau rempli de n mesures (un point tous les 2 mL)
function test(type, n) {
  lancerModeTitrageTest(type);
  if (!n) return;
  choisirPrepa('becher', 'titree'); validerPrepa(); fermerConsigneTest();
  _ecrireLignes(Array.from({ length: n }, (_, i) => ({ v: _nb(2 * i, 1), y: _nb(calcPHAtVolume(2 * i), 2), faux: false })));
}
function principe(x) {
  reglerPrincipeAide({ rxn: 1, n: 5, comparaison: 2 });
  curseurAide('speed-slider', 3);
  for (let i = 0; i < x; i++) avancerStep();
}
const FER = { type: 'colorimetrique', rxn: 1, titrante: [2, -2], titree: [5, -2], n: true };
const CARTE_BECHER = 'Dans le bécher : solution titrée', CARTE_BURETTE = 'Dans la burette : solution titrante';
const DIIODE = { type: 'colorimetrique', rxn: 0, titrante: [2, -2], titree: [5, -3], n: true };
const PH = { type: 'phmetrique', rxn: 1, titrante: [1, -2], titree: [6, -3] };
const SIGMA = { type: 'conductimetrique', rxn: 0, titrante: [1, -2], titree: [6, -3] };
// Point du graphe de conductivité, en unités du graphe
function surSigma(v, s) {
  const r = document.getElementById('titrage-chart-ph').getBoundingClientRect(), l = _sigmaLayout;
  const q = _condDataToPx(v, s, l.pad, l.gw, l.gh, l.vw);
  return { x: r.left + (q.x ?? q.px), y: r.top + (q.y ?? q.py) };
}

var CAPTURES_AIDE = [
  // ── Onglet Principe ──
  { id: 'tableau', largeur: 640, haut: 580, cadre: () => ({ x: 0, y: 0, w: document.getElementById('sim-area').clientWidth, h: 460 }), preparer() { principe(7); }, attente: 400,
    fleches: [[1, '#equation-row', 'droite', 60], [2, point(252, 236), 'droite', 40], [3, point(480, 240), 'bas', 26], [4, point(692, 211), 'droite', 28], [5, point(806, 282), 'droite', 45]] },
  { id: 'reaction', preparer() { principe(0); }, panneau: ['Réaction de titrage', 'Quantité de solution titrée'],
    fleches: [[1, '#sel-reaction', 'gauche'], [2, '.qty-cell-unit', 'droite'], [3, '#btn-alea-qte', 'gauche'], [4, '#btn-prediction', 'droite']] },
  { id: 'avancement', preparer() { principe(0); }, panneau: ['Actions'],
    fleches: [[1, '#btn-avancer', 'gauche'], [2, '#btn-raz', 'droite'], [3, '#speed-slider', 'gauche']] },
  { id: 'options-p', preparer() { principe(0); }, panneau: ['Options'],
    fleches: [[1, '#grp-comparaison', 'gauche'], [2, '#btn-show-one', 'gauche']] },
  { id: 'test-p', preparer() { principe(0); }, panneau: ['#btn-test-mode'], fleches: [[1, '#btn-test-mode', 'gauche']] },
  // ── Onglet Titrage ──
  { id: 'choix', preparer() { reglerTitrageAide(PH); }, panneau: ['Type de suivi', CARTE_BECHER, CARTE_BURETTE],
    fleches: [[1, '#grp-type-titrage', 'gauche'], [2, '#sel-rxn-titrage', 'gauche'], [3, '#titrant-label', 'gauche']] },
  { id: 'parametres', preparer() { reglerTitrageAide(PH); }, panneau: [CARTE_BECHER, CARTE_BURETTE],
    fleches: [[1, '#conc-titre-exp', 'droite'], [2, '#btn-alea-titre', 'gauche'], [3, '#btn-cacher-titre', 'droite'], [4, '#sel-v1', 'droite'], [5, '#sel-veau', 'droite'], [6, '#conc-titrante-exp', 'droite']] },
  { id: 'affichage', largeur: 640, marge: 0, attente: 500,
    cadre: () => { const r = document.getElementById('titrage-charts-zone').getBoundingClientRect(), b = document.getElementById('barre-afficher').getBoundingClientRect(); return { x: r.left, y: b.top, w: r.width, h: 330 }; },
    preparer() { reglerTitrageAide({ ...PH, n: true }); verser(15); },
    fleches: [[1, '#btn-toggle-graph-ph', 'haut'], [2, '#btn-toggle-graph-n', 'haut'], [3, '#btn-zoom-becher', 'haut'], [4, '#btn-toggle-especes', 'haut'], [5, '#btn-panneau', 'droite']] },
  { id: 'burette', largeur: 420, cadre: '#titrage-schema-zone', marge: 0, preparer() { reglerTitrageAide(PH); verser(6); }, attente: 500,
    fleches: [[1, '#robinet-cliquable', 'gauche', 50], [2, '#label-volume-verse', 'haut', 40], [3, '.burette-box-btn-ajout:last-child', 'droite'], [4, '#btn-vidage-auto', 'gauche', 32], [5, '#btn-reinit-titrage', 'droite'], [6, 'label[for="slider-debit"]', 'gauche', 50], [7, '#sel-pas-acquisition', 'droite']] },
  { id: 'suivi-couleur', largeur: 700, cadre: '#sim-area-titrage', marge: 0, preparer() { reglerTitrageAide(DIIODE); verser(6); }, attente: 500,
    fleches: [[1, point(110, 655), 'gauche', 50], [2, '#btn-amidon', 'bas', 40], [3, point(640, 330), 'bas', 50], [4, '#titrage-legende', 'droite', 40]] },
  { id: 'suivi-ph', largeur: 700, haut: 680, cadre: '#sim-area-titrage', marge: 0,
    preparer() { reglerTitrageAide({ ...PH, pas: 0.5 }); choisirIndicateur(INDICATEURS_COLORES.findIndex(i => /Ph.nolpht/.test(i.nom))); verser(22); }, attente: 500,
    fleches: [[1, '#ph-metre', 'bas', 30], [2, '#btn-indicateur-colore', 'droite', 32], [3, '#btn-ph-cursor', 'bas', 40], [4, '#btn-ph-indicateur', 'bas', 40], [5, '#btn-modeliser-courbe', 'bas', 40], [6, '#btn-courbe-derivee', 'bas', 40], [7, '#btn-methode-tangentes', 'bas', 40]] },
  { id: 'suivi-conducti', largeur: 700, haut: 680, cadre: '#sim-area-titrage', marge: 0,
    async preparer() {
      reglerTitrageAide(SIGMA); verser(22); await pause(300); toggleTracerDroites();
      const s = v => { const p = _sigmaExpPoints.reduce((a, b) => Math.abs(b.v - v) < Math.abs(a.v - v) ? b : a); return { v: p.v, sigma: p.sigma }; };
      Object.assign(_condLinesCtx.lines[0], { p1: s(2), p2: s(9) }); Object.assign(_condLinesCtx.lines[1], { p1: s(14), p2: s(20) });
      _condLinesCtx.phase = 5; drawTitrageSigmaGraph();
    }, attente: 500,
    fleches: [[1, '#conductimetre-svg', 'bas', 30], [2, '#btn-ph-cursor', 'bas', 40], [3, '#btn-modeliser-courbe', 'bas', 40], [4, '#btn-tracer-droites', 'bas', 40],
              [5, () => { const p = _condLinesCtx.lines[1].p2, q = surSigma(p.v, p.sigma); return { x: q.x, y: q.y - 8 }; }, 'haut', 50]] },
  { id: 'especes', largeur: 700, haut: 680, cadre: '#sim-area-titrage', marge: 0,
    async preparer() { reglerTitrageAide({ ...DIIODE, especes: true, zoom: true }); await verserVite(6); },
    fleches: [[1, point(124, 260), 'gauche', 50], [2, '#especes-legende-list', 'droite', 40], [3, '#zoom-robinet-cliquable', 'droite', 45], [4, '#btn-legende-n', 'haut', 40]] },
  { id: 'navigation', largeur: 560, cadre: '#titrage-chart-ph-panel', marge: 0,
    preparer() { reglerTitrageAide({ ...PH, pas: 0.5 }); verser(22); _zoomX = { min: 8, max: 16 }; _zoomY.ph = { lo: 4, hi: 12 }; _zoomRedrawAll(); }, attente: 500,
    fleches: [[1, point(620, 300), 'gauche', 50], [2, '#titrage-chart-ph-panel .zoom-badge', 'droite']] },
  { id: 'test-t', preparer() { reglerTitrageAide(FER); }, panneau: ['#btn-test-titrage'], fleches: [[1, '#btn-test-titrage', 'gauche']] },
  { id: 'test-preparation', largeur: 560, cadre: '#test-modal-content', marge: 0, preparer() { test('phmetrique', 0); }, attente: 400,
    fleches: [[2, '.prepa-choix[data-lieu="becher"]:last-child', 'droite']] },
  { id: 'mesures', cadre: '#panel', marge: 0, preparer() { test('phmetrique', 9); }, attente: 400,
    fleches: [[1, '#mes-lignes > :nth-child(3)', 'gauche'], [2, '#btn-trier-mesures', 'gauche', 40], [3, '#btn-vider-mesures', 'droite'], [4, '#mes-lignes > :nth-child(5) button', 'droite'], [5, '#test-titrage-veq', 'droite']] }
];

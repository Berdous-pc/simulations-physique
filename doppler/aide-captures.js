// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

// Onglet Principe à la date t. r : { demo, vague, frise, liens, ecrite, vE }
function principe(r = {}, t = 0) {
  setMainTab('demonstration');
  setModeD(r.demo ? 'demo' : 'libre');
  setRendu(r.vague ? 'vague' : 'son');
  for (const [cle, v] of [['showFrise', r.frise], ['showLiens', r.liens], ['showDemo', r.ecrite]]) {
    const c = document.getElementById('cb-' + cle);
    if (c.checked !== !!v) c.click();
  }
  if (r.vE !== undefined) curseurAide('sl-ve', r.vE);
  allerA(typeof t === 'function' ? t() : t);
}
// Point du canvas de l'onglet Principe : abscisse en cm (ou en fraction si < 1), hauteur en fraction
const pt = (x, fy) => () => pointAide('#canvas-profil', typeof x === 'function' ? x() / SCENE_L : x > 1 ? x / SCENE_L : x, fy);
// Tranche horizontale du canvas, entre deux fractions de sa hauteur
const tranche = (a, b) => () => { const c = document.getElementById('canvas-profil').getBoundingClientRect(); return { x: c.left, y: c.top + a * c.height, w: c.width, h: (b - a) * c.height }; };

// Onglet Effet Doppler, après ms millisecondes simulées
function dessus(r = {}, ms = 0) {
  setMainTab('vue-de-dessus');
  reglerDessusAide(Object.assign({ vE: 150, fE: 500, ralenti: 4, calibre: 2, E: [3, 0], R: [9, 0] }, r));
  for (let t = 0; t < ms; t += 0.05) { vdAvancer(5e-5); _vdMajBalayages(); }
  dessinerDessus(); _vdMajValeurs();
}
// Point de la scène, en mètres (y = 0 au milieu), décalé de (dx, dy) px
const m = (x, y, dx = 0, dy = 0) => { const c = document.getElementById('canvas-dessus').getBoundingClientRect(), g = _vdGeo; return { x: c.left + x * g.s + dx, y: c.top + g.h / 2 + y * g.s + dy }; };

var CAPTURES_AIDE = [
  // ── Principe ──
  { id: 'scene-principe', largeur: 700, preparer() { principe({ vE: 6 }, 7); }, cadre: tranche(0.2, 0.8),
    fleches: [[1, pt(() => trajX(simD.trajet, 7), 0.27), 'haut'], [2, pt(108, 0.27), 'haut'], [3, pt(0.8, 0.735), 'bas'], [4, pt(0.93, 0.735), 'bas']] },
  { id: 'frise', largeur: 700, preparer() { principe({ vE: 6, frise: true, liens: true }, 7); }, cadre: tranche(0.755, 1),
    fleches: [[1, pt(0.02, 0.823), 'gauche'], [2, pt(0.02, 0.886), 'gauche'], [3, pt(0.52, 1), 'bas'], [4, pt(0.525, 0.855), 'droite', 60]] },
  { id: 'mode', panneau: ['Mode'], preparer() { principe(); },
    fleches: [[1, '#mode-libre', 'gauche'], [2, '#mode-demo', 'droite']] },
  { id: 'mode-demonstration', largeur: 700, preparer() { principe({ demo: true, vague: true, frise: true }, dopT1); }, cadre: '#canvas-profil', marge: 0,
    fleches: [[3, pt(0.001, 0.13), 'gauche'], [4, pt(0.001, 0.545), 'gauche'], [5, pt(0.73, 0.385), 'gauche'], [6, pt(0.26, 0.776), 'droite', 60]] },
  { id: 'type-onde', panneau: ["Type d'onde"], preparer() { principe(); },
    fleches: [[1, '#rendu-son', 'gauche'], [2, '#rendu-vague', 'droite']] },
  { id: 'vague', largeur: 700, preparer() { principe({ demo: true, vague: true, frise: true }, 4.2); }, cadre: tranche(0.44, 0.76),
    fleches: [[3, pt(() => dopXRepere(2, 4.2), 0.53), 'haut', 60], [4, pt(() => dopXE(3), 0.76), 'bas']] },
  { id: 'animation-principe', panneau: ['Animation'], preparer() { principe({ demo: true }, 2); },
    fleches: [[1, '#btn-lecture', 'gauche'], [2, '#btn-lecture ~ .btn-raz', 'droite'], [3, '#btn-etape-suiv', 'droite'],
              [4, '#btn-etape-prec', 'gauche'], [5, '#sl-temps', 'gauche'], [6, '#sl-vitesse', 'gauche']] },
  { id: 'emetteur', panneau: ['Émetteur'], preparer() { principe({ vE: 6 }); },
    fleches: [[1, '#sens-rapproche', 'gauche'], [1, '#sens-eloigne', 'droite'], [2, '#sl-ve', 'gauche'], [3, '#sl-fe', 'gauche']] },
  { id: 'affichage-principe', panneau: ['Affichage'], preparer() { principe({ demo: true, frise: true }); },
    fleches: [[1, '#cb-showCotes', 'gauche'], [2, () => document.getElementById('cb-showFrise').parentNode, 'droite'], [3, '#cb-showLiens', 'gauche'], [4, () => document.getElementById('cb-showDemo').parentNode, 'droite']] },
  { id: 'demonstration-ecrite', largeur: 700, preparer() { principe({ demo: true, frise: true, ecrite: true }, dopT1); }, cadre: '#demo-bloc', marge: 0,
    fleches: [[5, '#demo-l4', 'gauche'], [6, '#demo-l5', 'gauche']] },
  { id: 'valeurs', panneau: ['Valeurs'], preparer() { principe({ vE: 6 }); },
    fleches: [0, 1].map(n => [n + 1, () => document.querySelectorAll('#section-demonstration .readout')[n], 'gauche']) },

  // ── Effet Doppler ──
  { id: 'scene-dessus', largeur: 700, preparer() { dessus({}, 16); }, cadre: '#canvas-dessus', marge: 0,
    fleches: [[1, () => m(simV.E.x, simV.E.y, 0, 14), 'bas', 50], [1, () => m(9, 0, 0, 14), 'bas', 50],
              [2, () => { const c = document.getElementById('canvas-dessus').getBoundingClientRect(), p = _vdPointe(simV.E); return { x: c.left + p.x + 6, y: c.top + p.y }; }, 'droite', 50],
              [3, () => { const c = _vdCretes[4], r = c.c * (simV.t - c.t); return m(c.x, c.y - r); }, 'haut', 40],
              [4, () => pointAide('#canvas-dessus', 0.055, 0.94), 'haut', 50], [5, () => pointAide('#canvas-dessus', 0.95, 0.955), 'haut', 50]] },
  { id: 'animation-dessus', panneau: ['Animation'], preparer() { dessus(); },
    fleches: [[1, '#vd-btn-lecture', 'gauche'], [2, '#vd-btn-lecture ~ .btn-raz', 'droite'], [3, '#vd-sl-ralenti', 'gauche']] },
  { id: 'mouvement', panneau: ['Mouvement'], preparer() { dessus(); },
    fleches: [[1, '#vd-mode-auto', 'gauche'], [2, '#vd-sl-ve', 'gauche'], [3, '#vd-sl-vr', 'gauche']] },
  { id: 'mouvement-souris', panneau: ['Mouvement'], preparer() { dessus(); vdSetMode('souris'); },
    fleches: [[4, '#vd-mode-souris', 'droite'], [5, '#vd-bloc-souris .readout', 'gauche'], [6, '#vd-bloc-souris input', 'gauche']] },
  { id: 'onde-sonore', panneau: ['Onde sonore'], preparer() { dessus(); },
    fleches: [[1, '#vd-sl-c', 'gauche'], [2, '#vd-sl-fe', 'gauche']] },
  { id: 'oscilloscopes', panneau: ['Oscilloscopes'], preparer() { dessus(); },
    fleches: [[1, '#vd-btn-scope-e', 'gauche'], [1, '#vd-btn-scope-r', 'droite'], [2, '#vd-sl-calibre', 'gauche'], [3, '#vd-btn-figer', 'gauche']] },
  { id: 'ecrans', largeur: 700, preparer() { dessus({ scopeE: true, scopeR: true }, 45); }, cadre: ['#vd-scope-e', '#vd-scope-r'], marge: 4,
    fleches: [[4, '#vd-scope-e .scope-head', 'gauche'], [5, '#vd-scope-e .scope-close', 'droite', 50], [6, () => pointAide('#vd-scope-r', 0.5, 1), 'bas']] },
  { id: 'frequences', panneau: ['Fréquences'], preparer() { dessus({}, 45); },
    fleches: ['fe', 'fr', 'ecart'].map((x, i) => [i + 1, () => document.getElementById('vd-ro-' + x).closest('.ro-line'), 'gauche']) },
  { id: 'affichage-dessus', panneau: ['Affichage'], preparer() { dessus(); },
    fleches: [[1, '#vd-cb-centres', 'gauche']] }
];

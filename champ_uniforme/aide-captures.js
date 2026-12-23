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
// Deux mouvements menés à leur fin et sauvegardés
async function sauverDeux(o) {
  const essais = o === PES ? [{ alpha: 45 }, { alpha: 60 }] : [{ E: 1e4 }, { E: 2e4 }];
  for (const r of essais) {
    tirer(o, r);
    for (let i = 0; i < 60 && !fini(o); i++) await attendre(100);
    cmd(o, 'btn-save').click();
  }
  (o === PES ? savedRuns : savedRunsE).forEach(s => { s.hidden = false; });
  if (o === PES) renderSavedRuns(); else renderSavedRunsE();
}
// Morceau de la scène en haut à gauche, sous la barre d'outils comprise
function coin(x, w, h) { return { x, y: 0, w, h }; }

// Rubriques communes : une image par onglet
const communes = [PES, ELE].flatMap(o => [
  { id: 'controles-' + o, panneau: ['Contrôles'], preparer() { onglet(o); },
    fleches: [[1, () => cmd(o, 'btn-playpause'), 'gauche'],
              [2, () => document.querySelector('#' + cmd(o, 'btn-playpause').id + ' ~ .btn-raz'), 'droite'],
              [3, () => cmd(o, 'btn-save'), 'gauche'], [4, () => cmd(o, 'btn-rewind'), 'gauche'],
              [5, () => cmd(o, 'sl-speed'), 'droite']] },
  { id: 'trajectoire-' + o, panneau: ['Trajectoire'], preparer() { onglet(o); },
    fleches: [[1, () => cmd(o, 'btn-disp-chrono'), 'gauche'], [2, () => cmd(o, 'sl-deltat'), 'gauche']] },
  { id: 'vecteurs-' + o, panneau: ['Vecteurs'], preparer() { onglet(o); },
    fleches: [[1, () => cmd(o, 'btn-vec-pos'), 'gauche'], [2, () => cmd(o, 'chk-hover-coords'), 'gauche']] },
  { id: 'sauvegardes-' + o, largeur: 620, preparer() { return sauverDeux(o); },
    cadre: () => coin(document.getElementById('saved-runs-label').getBoundingClientRect().left - 8,
                      998 - document.getElementById('saved-runs-label').getBoundingClientRect().left + 8, 130),
    fleches: [[1, `.run-tab:first-child .run-tab-btn[title="${trad('Masquer')}"]`, 'haut'],
              [2, `.run-tab:first-child .run-tab-btn[title="${trad('Détails')}"]`, 'bas', 40],
              [3, '#btn-tout-rejouer', 'haut']] }
]);

var CAPTURES_AIDE = [
  ...communes,
  { id: 'conditions', panneau: ['Conditions initiales'],
    fleches: ['#sl-mass', '#sl-h', '#sl-v0', '#sl-alpha'].map(c => [1, c, 'gauche']) },
  { id: 'forces', panneau: ['Forces extérieures'],
    fleches: [[1, '#sl-g', 'gauche'], [2, '#chk-field-g', 'gauche'], [3, '#btn-friction', 'gauche'], [4, '#sl-wind', 'gauche']] },
  { id: 'conditions-e', panneau: ['Conditions initiales'], preparer() { onglet(ELE); },
    fleches: [[1, '#btn-e-arm-parallel', 'gauche'], [2, '#sel-e-particle', 'gauche'], [3, '#e-field-mantisse', 'gauche'],
              [4, '#sl-e-L', 'gauche'], [5, '#chk-e-field', 'gauche']] },
  { id: 'graphes', largeur: 660, preparer() { tirer(PES, { vit: true, graphes: ['x(t)', 'y(t)'] }); }, attente: 2500,
    cadre: '#graph-area', marge: 0,
    fleches: [[1, '#btn-graph-dual', 'haut'], [2, '#sel-tab1', 'haut'], [2, '#sel-tab2', 'haut']] },
  { id: 'graphes-e', largeur: 660, preparer() { tirer(ELE, { vit: true, graphes: ['x(t)', 'y(t)'] }); }, attente: 3000,
    cadre: '#graph-area', marge: 0,
    fleches: [[1, '#btn-graph-dual', 'haut'], [2, '#sel-tab1', 'haut'], [2, '#sel-tab2', 'haut']] },
  { id: 'barre', largeur: 560, preparer() { tirer(PES, { vit: true }); }, attente: 2500, cadre: () => coin(0, 560, 130),
    fleches: [[1, '#btn-axis-mode', 'haut'], [2, '#btn-vue-dropdown', 'haut'],
              [3, '#btn-vecteurs-dropdown', 'haut'], [4, '#btn-pin-mode', 'haut']] },
  { id: 'barre-e', largeur: 580, preparer() { tirer(ELE, { vit: true }); }, attente: 2500, cadre: () => coin(0, 580, 130),
    fleches: [[1, '#btn-vecteurs-dropdown', 'haut'], [2, '#btn-pin-mode', 'haut'], [3, '#btn-zoom-in', 'haut']] }
];

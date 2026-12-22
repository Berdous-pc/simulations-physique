// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

function prisme() { document.getElementById('tab-prisme').click(); }
function disque() { document.getElementById('mode-disque').click(); }
function coche(cle) { return document.querySelector(`.check-row input[onchange*="'${cle}'"]`); }
function mesure(n) { return [...sectionAide('Mesures').querySelectorAll('.readout, .ro-item')].filter(e => e.getClientRects().length).slice(n)[0]; }
// Points relevés sur la scène, dans la fenêtre de 1280 × 760
const pt = (x, y) => () => ({ x, y });

var CAPTURES_AIDE = [
  // ── Snell-Descartes ──
  { id: 'milieux', panneau: ['#mode-milieux', 'Milieu 1 (haut)', 'Milieu 2 (bas)', '.btn-primary', '#sl-incidence'],
    fleches: [[1, '#sel-milieu-1', 'gauche'], [1, '#sel-milieu-2', 'gauche'], [2, '#inp-n-1', 'droite'], [2, '#inp-n-2', 'droite'],
              [3, '.btn-primary', 'gauche'], [4, '#sl-incidence', 'gauche']] },
  { id: 'disque', panneau: ['#mode-disque', '#sl-n-disque'], preparer: disque,
    fleches: [[1, '#sl-n-disque', 'gauche'],
              [2, () => document.getElementById('sl-n-disque').closest('.panel-section').querySelector('.btn-primary'), 'gauche'],
              [3, () => document.getElementById('sl-n-disque').closest('.panel-section').querySelector('.btn-raz'), 'gauche']] },
  { id: 'affichage-snell', panneau: ['Affichage'],
    fleches: [[1, () => coche('normale'), 'gauche'], [2, () => coche('valeurs'), 'gauche']] },
  { id: 'mesures-snell', panneau: ['Mesures'], preparer() { reglerSnellAide({ m1: 'plexiglas', m2: 'air', i: 30, mode: 'milieux' }); },
    fleches: [[1, () => mesure(0), 'gauche'], [2, () => mesure(-1), 'gauche']] },
  { id: 'scene-disque', largeur: 380, preparer: disque, cadre: () => ({ x: 215, y: 12, w: 570, h: 640 }),
    fleches: [[1, pt(316, 78), 'gauche'], [2, pt(410, 478), 'bas', 60], [3, pt(738, 440), 'droite']] },

  // ── Prisme ──
  { id: 'scene-prisme', largeur: 640, preparer: prisme, cadre: '#canvas-prisme', marge: 0,
    fleches: [[1, pt(98, 408), 'haut', 50], [2, pt(42, 470), 'bas', 50], [3, pt(420, 440), 'bas', 50], [4, pt(968, 380), 'droite']] },
  { id: 'source-prisme', panneau: ['Source'], preparer() { prisme(); setSourcePrisme('mono'); },
    fleches: [[1, '#src-blanche', 'gauche'], [1, '#src-mono', 'droite'], [2, () => sectionAide('Source').querySelector('input[type=range]'), 'gauche']] },
  { id: 'prisme', panneau: ['Prisme'], preparer: prisme,
    fleches: [[1, '#sel-prisme', 'gauche'], [2, '#sl-angle-prisme', 'gauche'], [3, '#sl-rot-prisme', 'gauche'],
              [4, '#sl-inc-prisme', 'gauche'], [5, () => sectionAide('Prisme').querySelector('.btn-raz'), 'gauche']] },
  { id: 'affichage-prisme', panneau: ['Affichage'], preparer: prisme,
    fleches: [[1, () => coche('normales'), 'gauche'], [2, '#spec-discret', 'droite']] },
  { id: 'mesures-prisme', panneau: ['Mesures'], preparer: prisme,
    fleches: [[1, () => mesure(0), 'gauche']] }
];

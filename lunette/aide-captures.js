// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

function scene(r) { reglerLunetteAide(Object.assign({ f1: 50, f2: 20, alpha: 10, marges: [25, 40] }, r)); }
// Point du schéma : abscisse en cm depuis O₁, écart à l'axe en px. Le canvas
// descend sous le bandeau en mode Construction.
const pt = (x, dy) => () => ({ x: xToPx(sim.x1 + x), y: cv.getBoundingClientRect().top + sim.axisY + dy });
// Haut d'un onglet, à droite du titre de la section
const droiteDe = s => () => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.right - 14, y: r.top }; };

// Fenêtre d'export : bord droit d'une rangée de boutons, ou de la colonne d'options
const choixExport = cle => () => document.querySelector(`.exp-choix [data-cle="${cle}"]`).parentNode;
const bordExport = s => { const o = document.querySelector('.exp-options').getBoundingClientRect(), r = document.querySelector(s).getBoundingClientRect();
  return { x: o.right - 60, y: r.top + r.height / 2 }; };

var CAPTURES_AIDE = [
  { id: 'scene', largeur: 640, preparer() { scene({ distance: 85 }); }, attente: 600, cadre: '#canvas-area', marge: 0,
    fleches: [[1, pt(0, 195), 'gauche', 50], [1, pt(85, 195), 'gauche', 50], [2, pt(58.5, -26), 'haut', 70],
              [3, pt(-17, 338), 'haut', 45], [4, '#btn-reset-view', 'droite']] },
  { id: 'systeme', panneau: ['Mode système'], preparer() { scene(); },
    fleches: [[1, '#btn-libre', 'gauche'], [2, '#btn-lunette', 'droite']] },
  { id: 'mode', panneau: ["Mode d'affichage"], preparer() { scene({ lunette: true, mode: 'anim' }); },
    fleches: [[1, '#btn-instant', 'gauche'], [2, droiteDe('#btn-anim'), 'haut', 26],
              [3, '#speed-rewind', 'gauche'], [4, '#speed-track', 'droite']] },
  { id: 'construction', panneau: ["Mode d'affichage"], preparer() { scene({ mode: 'construction' }); consAllerA(2); },
    fleches: [[1, '#btn-construction', 'droite'], [2, '#cons-suiv', 'droite'],
              [3, '#cons-prec', 'gauche'], [4, '#cons-lecture', 'gauche']] },
  { id: 'construction-schema', largeur: 640, preparer() { scene({ mode: 'construction' }); consAllerA(4); }, attente: 600,
    cadre: '#canvas-area', marge: 0,
    fleches: [[5, '#cons-bandeau', 'droite'], [6, pt(0, 150), 'gauche', 50], [6, pt(70, 150), 'gauche', 50]] },
  { id: 'parametres', panneau: ['Paramètres'], preparer() { scene({ lunette: true }); },
    fleches: [[1, '#sl-alpha', 'gauche'], [2, '#sl-f1', 'gauche'], [2, '#sl-f2', 'gauche'], [3, '#sl-nrays', 'gauche'], [4, () => document.getElementById('num-f1').parentNode, 'droite']] },
  { id: 'options', panneau: ['Options'], preparer() { scene({ lunette: true }); },
    fleches: [[1, '#btn-oeil', 'gauche'], [2, '#btn-legende', 'gauche']] },
  { id: 'valeurs', panneau: ['Valeurs'], preparer() { scene({ lunette: true, alpha: 5 }); },
    fleches: [[1, '#res-O1A1', 'gauche'], [2, '#res-alpha2', 'gauche'], [2, '#res-gross-afocal', 'gauche'], [3, '#res-systeme', 'gauche']] },
  { id: 'export', preparer() { scene({ lunette: true }); ExportSchema.ouvrir(); }, attente: 500, cadre: '.exp-boite', marge: 0,
    fleches: [[1, choixExport('fond'), 'droite'], [2, choixExport('rayons'), 'droite'], [3, () => bordExport('[data-cle="foyers"]'), 'droite'],
              [4, choixExport('cadrage'), 'droite'], [5, () => document.querySelectorAll('.exp-boutons button')[0], 'bas'],
              [6, () => document.querySelectorAll('.exp-boutons button')[1], 'bas'], [6, () => document.querySelectorAll('.exp-boutons button')[2], 'bas']] }
];

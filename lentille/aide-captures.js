// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

function scene(r) { reglerLentilleAide(Object.assign({ f: 10, AB: 10 }, r)); }
// Points relevés sur le schéma, dans la fenêtre de 1280 × 760
const pt = (x, y) => () => ({ x, y });
// Haut d'un onglet, à droite du titre de la section
const droiteDe = s => () => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.right - 14, y: r.top }; };

// Fenêtre d'export : bord droit d'une rangée de boutons, ou de la colonne d'options
const choixExport = cle => () => document.querySelector(`.exp-choix [data-cle="${cle}"]`).parentNode;
const bordExport = s => { const o = document.querySelector('.exp-options').getBoundingClientRect(), r = document.querySelector(s).getBoundingClientRect();
  return { x: o.right - 60, y: r.top + r.height / 2 }; };

var CAPTURES_AIDE = [
  { id: 'scene', largeur: 640, preparer() { scene(); }, attente: 900, cadre: '#cv', marge: 0,
    fleches: [[1, pt(242, 330), 'gauche', 50], [1, pt(493, 620), 'gauche', 50], [1, pt(852, 500), 'droite', 50],
              [2, pt(398, 388), 'bas', 50], [3, pt(98, 722), 'haut', 45]] },
  { id: 'cadres', preparer() { scene({ ecranAuto: true }); }, cadre: () => ({ x: 750, y: 0, w: 248, h: 215 }),
    fleches: [[1, pt(768, 95), 'gauche'], [2, '#btn-auto-screen', 'bas'], [3, '#btn-img-collapse', 'droite']] },
  { id: 'mode', panneau: ["Mode d'affichage"], preparer() { scene({ mode: 'anim' }); },
    fleches: [[1, '#btn-instant', 'gauche'], [2, droiteDe('#btn-anim'), 'haut', 26],
              [3, '#speed-rewind', 'gauche'], [4, '#speed-track', 'droite']] },
  { id: 'construction', panneau: ["Mode d'affichage"], preparer() { scene({ mode: 'construction' }); consAllerA(2); },
    fleches: [[1, '#btn-construction', 'droite'], [2, '#cons-suiv', 'droite'],
              [3, '#cons-prec', 'gauche'], [4, '#cons-lecture', 'gauche']] },
  { id: 'construction-schema', largeur: 640, preparer() { scene({ AB: 12, OA: -25, mode: 'construction' }); consAllerA(4); }, attente: 600,
    cadre: '#canvas-area', marge: 0,
    fleches: [[5, '#cons-bandeau', 'droite'], [6, pt(242, 380), 'gauche', 50]] },
  { id: 'lentille', panneau: ['Choix de la lentille'],
    fleches: [[1, '#btn-conv', 'gauche'], [1, '#btn-div', 'droite']] },
  { id: 'parametres', panneau: ['Paramètres optiques'],
    fleches: [[1, '#sl-f', 'gauche'], [2, '#sl-h', 'gauche'], [3, '#sl-nrays', 'gauche'], [4, () => document.getElementById('num-f').parentNode, 'droite']] },
  { id: 'objet-infini', panneau: ["Objet à l'infini"], preparer() { scene(); },
    fleches: [[1, '#btn-infini', 'gauche'], [2, '#btn-infini-anim', 'gauche'], [3, '#sl-alpha', 'gauche']] },
  { id: 'options', panneau: ['Options'],
    fleches: [[1, '#btn-multipoints', 'gauche'], [2, '#btn-conjugaison', 'gauche'], [3, '#chk-hide-object', 'gauche']] },
  { id: 'valeurs', panneau: ['Valeurs'], preparer() { scene(); },
    fleches: [[1, '#res-OA', 'gauche'], [2, () => [...document.querySelectorAll('#results-grid .readout')].pop(), 'gauche']] },
  { id: 'legende', panneau: ['Légende des rayons'], preparer() { scene(); },
    fleches: [[1, '#legend-main', 'gauche']] },
  { id: 'export', preparer() { scene(); ExportSchema.ouvrir(); }, attente: 500, cadre: '.exp-boite', marge: 0,
    fleches: [[1, choixExport('fond'), 'droite'], [2, choixExport('rayons'), 'droite'], [3, () => bordExport('[data-cle="foyers"]'), 'droite'],
              [4, choixExport('cadrage'), 'droite'], [5, () => document.querySelectorAll('.exp-boutons button')[0], 'bas'],
              [6, () => document.querySelectorAll('.exp-boutons button')[1], 'bas'], [6, () => document.querySelectorAll('.exp-boutons button')[2], 'bas']] }
];

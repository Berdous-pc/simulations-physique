// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
const scene = { largeur: 700, cadre: '#left-col', marge: 0, attente: 400 };
const schema = { largeur: 640, cadre: '#atom-zone', marge: 0, attente: 900 };

var CAPTURES_AIDE = [
  { id: 'atome', ...scene,
    fleches: [[1, '#tp-cell-8', 'haut', 45], [2, '#btn-nav-prev-main', 'bas', 40], [2, '#btn-nav-next-main', 'bas', 40], [3, point(482, 238), 'gauche', 160],
              [4, point(603, 219), 'droite', 60], [5, point(585, 458), 'droite', 60], [6, '#tp-toggle', 'gauche', 45]] },
  { id: 'controles', panneau: ['Contrôles'],
    fleches: [[1, '#btn-eclater', 'gauche'], [2, '#btn-charge', 'gauche'], [3, '#ion-atom-main .ion-arrows', 'droite', 60]] },
  { id: 'charge', ...schema, preparer() { selectElement(11); removeElectron('main'); state.charge = true; syncChargeVue(); majBtnCharge(); render(); },
    fleches: [[4, point(784, 267), 'droite', 60], [5, point(400, 458), 'gauche', 60]] },
  { id: 'comparer', panneau: ['Comparaison'], fleches: [[1, '#btn-comparer', 'gauche'], [2, '#cmp-select', 'gauche']] },
  { id: 'deux-atomes', ...scene, preparer() { selectElement(11); setCompareZ(10); toggleCompare(); },
    fleches: [[3, '#tp-cell-11', 'gauche', 80], [3, '#btn-nav-prev-main', 'bas', 40], [4, '#btn-nav-next-cmp', 'bas', 40], [4, '#tp-cell-10', 'droite', 45]] },
  { id: 'options', panneau: ['Options', 'Légende'],
    fleches: [[1, '#btn-empty', 'gauche'], [2, '#btn-stable', 'gauche'], [3, '#atom-legend', 'gauche']] },
  { id: 'stabilite', ...schema, preparer() { toggleEmpty(); toggleStable(); },
    fleches: [[4, point(650, 240), 'droite', 60], [5, point(160, 235), 'gauche', 50]] },
  { id: 'test', panneau: ['#btn-test-mode'], fleches: [[1, '#btn-test-mode', 'gauche']] }
];

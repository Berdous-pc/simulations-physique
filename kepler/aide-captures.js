// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

function onglet(n) { document.getElementById(['', 'tab-premiere-loi', 'tab-deuxieme-loi', 'tab-troisieme-loi'][n]).click(); }
function lancer(n) { document.getElementById('btn-pp-' + n).click(); }
function groupe(titre, n) { return sectionAide(titre).querySelectorAll('.readout')[n || 0]; }

var CAPTURES_AIDE = [
  ...[[1, 'premiere-loi'], [2, 'deuxieme-loi']].map(([n, o]) => (
    { id: 'controles-' + o, panneau: ['Contrôles'], preparer() { onglet(n); },
      fleches: [[1, '#btn-pp-' + n, 'gauche'], [2, '#btn-pp-' + n + ' ~ .btn-raz', 'droite'], [3, '#sl-speed-' + n, 'gauche']] })),

  // ── 1re loi ──
  { id: 'ellipse-1', panneau: ["Paramètres de l'ellipse"],
    fleches: [[1, '#sl-a-1', 'gauche'], [2, '#sl-e-1', 'gauche']] },
  { id: 'affichage-1', panneau: ['Affichage'], preparer() { caseAide('ck-dist-1', true); },
    fleches: [[1, '#ck-foyers-1', 'gauche'], [2, '#ck-dist-1', 'gauche']] },
  { id: 'grandeurs-1', panneau: ['Grandeurs'], preparer() { lancer(1); }, attente: 2000,
    fleches: [[1, () => groupe('Grandeurs'), 'gauche']] },

  // ── 2e loi ──
  { id: 'ellipse-2', panneau: ["Paramètres de l'ellipse"], preparer() { onglet(2); },
    fleches: [[1, '#sl-e-2', 'gauche']] },
  { id: 'aires', panneau: ['Loi des aires'], preparer() { onglet(2); },
    fleches: [[1, '#sl-dt-2', 'gauche'], [1, '#btn-balayer', 'gauche'],
              [2, () => sectionAide('Loi des aires').querySelector('.btn-raz'), 'gauche']] },
  { id: 'affichage-2', panneau: ['Affichage'], preparer() { onglet(2); },
    fleches: [[1, '#ck-ray-2', 'gauche']] },
  { id: 'mesures-2', panneau: ['Mesures'],
    async preparer() {
      onglet(2); reglerLoi2Aide({ e: 0.6, rayon: true });
      for (let k = 0; k < 2; k++) { balayerAire(); await new Promise(r => setTimeout(r, 900)); }
    },
    fleches: [[1, () => groupe('Mesures', 0), 'gauche'], [2, () => groupe('Mesures', 1), 'gauche']] },

  // ── 3e loi ──
  { id: 'systeme', panneau: ['Système étudié'], preparer() { onglet(3); },
    fleches: [[1, '#sys-select', 'gauche']] },
  { id: 'controles-3', panneau: ['Contrôles'], preparer() { onglet(3); },
    fleches: [[1, '#btn-pp-3', 'gauche'], [2, '#sl-speed-3', 'gauche'], [3, '#sl-zoom-3', 'gauche'],
              [4, '#zoom-preset-0', 'gauche'], [5, '#ck-zoom-lie-3', 'gauche']] },
  { id: 'affichage-3', panneau: ['Affichage'], preparer() { onglet(3); reglerLoi3Aide({ systeme: 1, geo: true }); },
    fleches: [[1, '#btn-graph-3', 'gauche'], [2, '#ck-noms-3', 'gauche'], [2, '#ck-orb-3', 'gauche'], [3, '#ck-geo-3', 'gauche']] },
  { id: 'graphe-3', preparer() { onglet(3); reglerLoi3Aide({ systeme: 0, preset: 1, graphe: true }); }, attente: 600, haut: 600,
    cadre: '#chart-wrap-3', marge: 0, largeur: 400,
    souris: () => pointAide('#canvas-graph3', 0.7975, 0.254),
    fleches: [[1, '#axeY-2', 'gauche'], [1, '#axeX-2', 'bas'], [2, '#btn-model-lin-3', 'haut'],
              [3, () => { const p = pointAide('#canvas-graph3', 0.7975, 0.254); return { x: p.x, y: p.y + 8 }; }, 'bas', 45]] },
  { id: 'donnees-3', panneau: ['Données du système'], preparer() { onglet(3); },
    fleches: [[1, '#sys-table-wrap', 'gauche']] }
];

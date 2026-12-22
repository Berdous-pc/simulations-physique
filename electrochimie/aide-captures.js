// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
const attendre = ms => new Promise(z => setTimeout(z, ms));
const redox = () => setMainTab('oxydoreduction');
const pileAide = r => reglerPileAide(Object.assign({ experience: 'daniell' }, r));
const scene = { largeur: 700, cadre: '#left-col', marge: 0, attente: 300 };

var CAPTURES_AIDE = [
  // ── Onglet Oxydoréduction ──
  { id: 'scene-o', ...scene, async preparer() { redox(); togglePlonger(); await attendre(9000); },
    fleches: [[1, point(280, 385), 'gauche', 60], [2, point(443, 400), 'haut', 45], [3, point(735, 600), 'bas', 45]] },
  { id: 'experience-o', preparer: redox, panneau: ['Expérience', 'Contrôles'],
    fleches: [[1, '#sel-metal', 'gauche'], [2, '#sel-solution', 'gauche'], [3, '#btn-plonger', 'gauche'], [4, '#btn-playpause', 'gauche'], [5, '#section-oxydoreduction .btn-raz', 'droite'], [6, '#sl-speed', 'gauche']] },
  { id: 'options-o', preparer: redox, panneau: ['Options'],
    fleches: [[1, '#btn-equations', 'gauche'], [2, '#btn-electrons', 'gauche'], [3, '#btn-spectateurs', 'gauche'], [4, '#btn-temoin', 'gauche']] },
  { id: 'equations-o', ...scene, async preparer() { redox(); toggleEquations(); toggleSpectateurs(); togglePlonger(); await attendre(5000); },
    fleches: [[5, '#equations', 'haut', 45]] },
  // ── Onglet Pile et électrolyse ──
  { id: 'montage', ...scene, async preparer() { pileAide({}); toggleInterrupteur(); await attendre(5000); },
    fleches: [[1, point(343, 212), 'bas', 45], [2, point(160, 464), 'gauche', 60], [2, point(176, 197), 'haut', 45], [2, point(334, 345), 'bas', 45], [3, point(236, 400), 'gauche', 60], [4, point(208, 582), 'bas', 45], [5, point(232, 33), 'droite', 60]] },
  { id: 'controles-p', preparer() { pileAide({}); }, panneau: ['Contrôles'],
    fleches: [[1, '#btn-playpause-pile', 'gauche'], [2, '#section-pile-electrolyse .btn-raz', 'droite'], [3, '#sl-speed-pile', 'gauche']] },
  { id: 'montage-libre', preparer() { pileAide({ experience: 'libre', demiPiles: ['Zn', 'Cu'] }); }, panneau: ['Expérience'],
    fleches: [[1, '#sel-experience', 'gauche'], [2, '#sel-gauche', 'gauche'], [2, '#sel-droite', 'gauche']] },
  { id: 'electrolyseur', preparer() { pileAide({ experience: 'libre-cuve' }); }, panneau: ['Expérience'],
    fleches: [[3, '#sel-experience', 'gauche'], [4, '#sel-solution-cuve', 'gauche'], [5, '#sel-elec-gauche', 'gauche'], [5, '#sel-elec-droite', 'gauche']] },
  { id: 'circuit', preparer() { pileAide({ experience: 'recharge' }); }, panneau: ['Expérience'],
    fleches: [[1, '.cb-dipoles', 'gauche'], [2, '#btn-interrupteur', 'gauche'], [3, '#sl-tension', 'haut', 30], [4, '#btn-polarite', 'droite']] },
  { id: 'voltmetre', ...scene, preparer() { pileAide({ dipole: 'voltmetre' }); },
    fleches: [[5, point(382, 184), 'droite', 60]] },
  { id: 'parametres-p', preparer() { pileAide({}); }, panneau: ['Paramètres'],
    fleches: [[1, '#sl-c-gauche', 'gauche'], [1, '#sl-c-droite', 'gauche']] },
  { id: 'options-p', preparer() { pileAide({}); }, panneau: ['Options'],
    fleches: [[1, '#btn-equations-pile', 'gauche'], [2, '#btn-courant', 'gauche'], [3, '#btn-migration', 'gauche'], [4, '#btn-poles', 'gauche'], [5, '#btn-pont', 'gauche']] },
  { id: 'affichages-p', ...scene, async preparer() { pileAide({ courant: true, migration: true }); toggleOptionPile('btn-poles', 'showPoles'); toggleEquationsPile(); toggleInterrupteur(); await attendre(4000); },
    fleches: [[6, point(469, 122), 'haut', 45], [7, point(178, 379), 'gauche', 75], [8, '#equations', 'haut', 45]] },
  { id: 'mesures', preparer() { pileAide({ vitesse: 3 }); toggleInterrupteur(); }, attente: 3000, panneau: ['Mesures'],
    fleches: [[1, '#ro-duree', 'gauche'], [1, '#ro-intensite', 'gauche'], [2, '#ro-charge', 'gauche']] },
  { id: 'gaz', ...scene, async preparer() { pileAide({ experience: 'eau', iU: 60 }); toggleInterrupteur(); await attendre(6000); },
    fleches: [[3, point(150, 380), 'bas', 45], [3, point(527, 380), 'bas', 45]] }
];

// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

const attendre = ms => new Promise(z => setTimeout(z, ms));
const point = (x, y) => () => ({ x, y });   // point de la fenêtre de 1280 × 760
const scene = { marge: 0, attente: 300 };
const tf1 = (...r) => { setMainTab('transformations'); if (r.length) reglerTransfoAide(...r); };
const base = { tenu: true, paroi: 'cond', vues: ['pv', 'temps'] };
// Attend la fin de l'étape en cours
const fini = async () => { await attendre(300); while (tfEnCours() || tfEtapes.liste[tfEtapes.liste.length - 1].statut === 'en cours') await attendre(80); await attendre(400); };

// Ligne du Bilan qui contient cette grandeur
const ligneBilan = nom => {
  const b = document.getElementById('tf-bilan').getBoundingClientRect();
  const e = [...document.querySelectorAll('#tf-bilan *')].filter(x => x.textContent.trim() === nom).pop().getBoundingClientRect();
  return { x: b.left, y: e.bottom };
};
// Colonne des graphes, avec la place des flèches à droite
const colonne = () => ({ x: 4, y: 4, w: 552, h: 750 });

var CAPTURES_AIDE = [
  { id: 'recipient', ...scene, cadre: '#left-col', preparer() { setMainTab('pression'); },
    fleches: [[1, point(600, 262), 'haut', 60], [2, point(180, 235), 'haut', 45], [3, point(352, 409), 'droite', 45], [4, point(352, 509), 'droite', 50]] },
  { id: 'controle-pression', preparer() { setMainTab('pression'); }, panneau: ['Contrôle'],
    fleches: [[1, '#btn-playpause', 'gauche'], [2, '#section-pression .btn-raz', 'gauche'], [3, '#sl-speed', 'gauche']] },
  { id: 'parametres-pression', preparer() { setMainTab('pression'); }, panneau: ['Paramètres'],
    fleches: [[1, '#sl-T', 'gauche'], [2, '#sl-n', 'gauche'], [3, '#sl-V', 'gauche'], [4, '#sl-gravity', 'gauche']] },

  { id: 'cylindre', cadre: '#tf-sim-area', marge: 0, attente: 300, preparer() { tf1({ ...base, paroi: 'peu' }); },
    fleches: [[1, point(866, 385), 'droite', 60], [2, point(551, 60), 'droite', 50], [3, point(886, 98), 'bas', 50], [4, point(760, 560), 'gauche', 50], [5, point(929, 695), 'droite', 40]] },
  { id: 'controle-tf', coupe: true, preparer() { tf1(); }, panneau: ['#tf-btn-playpause'],
    fleches: [[1, '#tf-btn-playpause', 'gauche'], [2, '#section-transformations .btn-raz', 'droite'], [3, '#tf-sl-vitesse', 'bas', 40], [4, '#tf-btn-auto', 'droite']] },
  { id: 'etat-initial', coupe: true, haut: 1700, preparer() { tf1(); }, panneau: ['#tf-montage-Pair'],
    fleches: [[1, '#tf-montage-Pair', 'gauche'], [2, '#tf-gaz-mono', 'gauche'], [3, '#tf-plus-P0', 'droite']] },
  { id: 'montage', coupe: true, preparer() { tf1(); }, panneau: ['Montage'],
    fleches: [[1, '#tf-piston-libre', 'gauche'], [2, '#tf-fond-1', 'gauche'], [3, '#tf-paroi-isolant', 'gauche']] },
  { id: 'source', coupe: 60, preparer() { tf1(); tfBasculerSource('2'); document.activeElement.blur(); }, panneau: ['Montage'],
    fleches: [[4, '#tf-fleche-2', 'droite']] },
  { id: 'viser', coupe: true, preparer() { tf1({ paroi: 'cond', vise: 200e3, N: 10, vues: ['pv'] }); }, panneau: ['Transformation'],
    fleches: [[1, '#tf-mode-viser', 'gauche'], [2, '#tf-organe-piston', 'gauche'], [3, '#tf-pm-moins', 'gauche'], [4, '#tf-sl-nbpas', 'gauche'], [5, '#tf-btn-appliquer', 'gauche']] },
  { id: 'main', coupe: true, preparer() { tf1({ paroi: 'cond', vues: ['pv'] }); tfOnMode('main'); }, panneau: ['Transformation'],
    fleches: [[6, '#tf-voyant', 'gauche'], [7, '#tf-main-moins-piston', 'gauche'], [8, '#tf-main-sl-piston', 'droite']] },
  { id: 'cycles', coupe: true, haut: 1700, preparer() { tf1({ gamma: 5 / 3, cycle: { cle: 'carnot', v: { Pmin: 50e3, Pmax: 250e3 } }, N: Infinity, vues: ['pv', 'ts'] }); }, panneau: ['Cycles'],
    fleches: [[1, '#tf-cy-allerretour', 'gauche'], [2, '#tf-cy-plus-0', 'droite'], [3, '#tf-cy-liste .courant', 'gauche'], [4, '#tf-cy-sl-nbpas', 'gauche'], [5, '#tf-cy-etape-btn', 'gauche'], [6, '#tf-cy-tout-btn', 'droite']] },
  { id: 'etapes', coupe: true, async preparer() { tf1(base); tfOnFond('2'); await fini(); }, panneau: ['#tf-btn-annuler'],
    fleches: [[1, '#tf-btn-annuler', 'droite'], [2, '#tf-journal .tf-revenir', 'droite'], [3, '#tf-journal [onclick*="tfOnSelEtape"]', 'gauche'], [4, '#tf-journal [onclick*="tfOnSelEtat"]', 'gauche']] },
  { id: 'bilan', coupe: true, async preparer() { tf1(base); tfOnFond('2'); await fini(); }, panneau: ['Bilan'],
    fleches: [[1, '#tf-bil-etape', 'gauche'], [2, () => ligneBilan('ΔU'), 'gauche'], [3, () => ligneBilan('ΔS'), 'gauche'], [4, '#tf-bilan .tf-bil-verdict', 'gauche']] },
  { id: 'options-tf', coupe: true, preparer() { tf1(); }, panneau: ['#tf-ck-molecules'],
    fleches: [[1, '#tf-ck-molecules', 'gauche'], [2, '#tf-ck-sondes', 'gauche'], [3, '#tf-ck-profil', 'gauche']] },
  { id: 'profils', ...scene, cadre: '#tf-sim-area', async preparer() {
      tf1({ V0: 0.9e-3, tenu: true, vise: 0.25, N: 1, aff: ['molecules', 'couleurT', 'sondes', 'profil', 'profilT'], vues: [] });
      const t0 = tf.t; tfLancerPas(); while (tf.t - t0 < 6e-4) await attendre(15); tf.paused = true; },
    fleches: [[4, point(380, 451), 'gauche', 45], [5, point(715, 358), 'haut', 45], [6, point(686, 678), 'gauche', 40]] },
  { id: 'vues', cadre: colonne, marge: 0, async preparer() { tf1({ ...base, courbes: ['tranches', 'isotherme'] }); tfOnPiston(false); tfOnFond('2'); await fini(); },
    fleches: [[1, point(205, 34), 'bas', 28], [2, '#tf-btn-options', 'droite', 45], [3, point(305, 68), 'bas', 40], [4, '#tf-pv-zone .tf-btn-reticule', 'droite', 45], [5, point(369, 214), 'bas', 45], [6, point(120, 452), 'droite', 45]] },
  { id: 'tableau', cadre: colonne, marge: 0, async preparer() { tf1({ ...base, vues: ['bilans', 'tableau'] }); tfOnPiston(false); tfOnFond('2'); await attendre(1500); tf.paused = true; },
    fleches: [[7, '#tf-info', 'droite', 40], [8, '#tf-leg-0', 'droite', 45]] }
];

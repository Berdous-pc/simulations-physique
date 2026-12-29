// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

// Plan neuf : u, v et, si termes, un vecteur calculé (construction terminée)
function pose2(termes) {
  raz();
  const u = ajoute({ nom: 'u', x: 4, y: 1, ox: 0, oy: 0 }), v = ajoute({ nom: 'v', x: 1, y: 3, ox: -4, oy: 1 });
  let w = null;
  if (termes) { w = ajoute({ nom: 'w', ox: 0, oy: 0, termes: [{ k: termes[0], id: u.id }, { k: termes[1], id: v.id }] }); sim.cons = { id: w.id, p: 1 }; }
  quandChange(true);
  return { u: u, v: v, w: w };
}
function choisis(v) { sim.sel = v ? v.id : null; quandSelection(); }
// Point de la fenêtre pour une position du plan
function surPlan(x, y) { const r = canvas.getBoundingClientRect(); return { x: r.left + X(x), y: r.top + Y(y) }; }
const le = nom => sim.vecteurs.find(v => v.nom === nom && !v.copie);
const sur = (nom, f) => { const v = le(nom); return surPlan(v.ox + v.x * f, v.oy + v.y * f); };
// Zone du plan autour des points donnés (coordonnées), bulle comprise
function zone(x1, y1, x2, y2) {
  const a = surPlan(x1, y2), b = surPlan(x2, y1), c = document.getElementById('bulle').getBoundingClientRect();
  const g = Math.min(a.x, c.left - 8), h = Math.min(a.y, c.top - 8);
  return { x: g, y: h, w: Math.max(b.x, c.right + 8) - g, h: Math.max(b.y, c.bottom + 8) - h };
}
function placeBulleEn(x, y) { const p = surPlan(x, y), r = canvas.getBoundingClientRect(); dessine(); bulle.manuel = true; poseBulle(p.x - r.left, p.y - r.top); requestDraw(); }
// Fin du texte d'une case à cocher
function finTexte(id) { const r = document.createRange(); r.selectNodeContents(document.getElementById(id).parentElement); const b = r.getBoundingClientRect(); return { x: b.right + 3, y: b.top + b.height / 2 }; }
// Partie basse d'une zone, à partir de y px : image en largeur, placée au-dessus du texte
function basDe(sel, y) { const b = document.querySelector(sel).getBoundingClientRect(); return { x: b.left, y: b.top + y, w: b.width, h: b.height - y }; }

var CAPTURES_AIDE = [
  { id: 'plan', cadre: () => basDe('#plan', 150), marge: 0, largeur: 700,
    preparer() { pose2([1, 1]); sim.vue.y = 2.6; },
    fleches: [[1, () => sur('v', 1), 'droite', 70], [2, () => sur('u', 0.85), 'bas', 60], [3, () => sur('w', 0.8), 'droite', 80], [4, '#outils-vue', 'droite', 60]] },
  { id: 'bulle-libre', cadre: () => zone(-1, -1, 6, 3), marge: 0,
    preparer() { pose2(); supprime(le('v').id); quandChange(true); choisis(le('u')); placeBulleEn(-0.5, 4); },
    fleches: [[1, '.bulle-nom', 'haut'], [2, '#b-norme', 'haut'], [3, '.bulle-plus', 'haut']] },
  { id: 'bulle-calcule', cadre: () => zone(-1, -1, 7, 5), marge: 0,
    preparer() { const p = pose2([1, 1]); p.v.ox = 0; p.v.oy = 0; choisis(p.w); placeBulleEn(-0.6, 7.6); },
    fleches: [[4, '.bulle-cpts .cpt', 'gauche'], [5, () => surPlan(4.6, 2.8), 'droite', 80], [6, '.bulle-plus', 'haut']] },
  { id: 'vecteurs', panneau: ['Vecteurs'],
    preparer() { pose2([1, 1]); },
    fleches: [[1, () => pointAide('.carte input', 0.2, 0.5), 'gauche'], [2, () => pointAide('.carte:nth-child(2) .croix', 0.6, 0.5), 'droite'],
      [3, '#ck-base', 'gauche'], [4, '#btn-tracer', 'gauche'], [5, () => pointAide('#btn-annuler', 0.5, 0.95), 'bas', 30], [6, '#btn-raz', 'droite']] },
  { id: 'combiner', panneau: ['Combiner'],
    preparer() { pose2(); regleCombi(le('u').id, 2); regleCombi(le('v').id, -1); },
    fleches: [[1, '#combi .cpt', 'gauche'], [2, () => pointAide('#formule', 0.8, 0.5), 'droite'], [3, '#btn-combiner', 'gauche']] },
  { id: 'comparer', panneau: ['Comparer deux vecteurs'],
    preparer() { pose2(); },
    fleches: [[1, () => pointAide('#comparer .pick', 0, 0.5), 'gauche'], [2, () => pointAide('#res-comparer > div:nth-child(1) b', 1, 0.5), 'droite'],
      [3, () => pointAide('#res-comparer .bloc', 0, 0.3), 'gauche'], [4, () => pointAide('#res-comparer .bloc:nth-child(3)', 1, 0.3), 'droite']] },
  { id: 'decomposer', panneau: ['Décomposer'],
    preparer() { pose2(); },
    fleches: [[1, () => pointAide('#decomposer .pick', 0.85, 0), 'haut', 40], [2, () => pointAide([...document.querySelectorAll('#decomposer .pick')].pop(), 1, 0.5), 'droite'],
      [3, () => pointAide('#res-decomposer', 0, 0.5), 'gauche']] },
  { id: 'affichage', panneau: ['Affichage'],
    preparer() { pose2(); },
    fleches: [[1, '#ck-norme', 'gauche'], [2, () => finTexte('ck-comp'), 'droite'], [3, '#ck-cons', 'gauche'], [4, () => finTexte('ck-points'), 'droite'], [5, '#ck-aimant', 'gauche']] },
  { id: 'test-choix', cadre: '.test-modal', marge: 0,
    preparer() { ouvrirChoixTest(); },
    fleches: [[1, () => pointAide('.test-theme', 0, 0.5), 'gauche'], [2, () => pointAide('.test-taille', 1, 0.5), 'droite'], [3, () => pointAide('.test-defs', 0, 0.75), 'gauche']] },
  { id: 'test-question', cadre: () => basDe('#left-col', 110), marge: 0, largeur: 700,
    // Somme de trois forces : F2 puis F3 copiées bout à bout, réponse tracée
    preparer() {
      lancerTest('somme');
      test.questions[0] = Object.assign(Q_SOMME[1][0](), { theme: 'somme', echelle: { k: 10, u: 'N' } });
      [[4, 2], [2, -4], [-3, -1]].forEach(([x, y], i) => Object.assign(test.questions[0].vecteurs[i], { x: x, y: y }));
      chargerQuestion();
      [['F_2', 4, 2], ['F_3', 6, -2]].forEach(([nom, x, y]) => {
        const b = le(nom), c = ajoute({ x: b.x, y: b.y, ox: x, oy: y, coul: b.coul });
        Object.assign(c, { nom: nom, copie: b.id, fixe: true });
      });
      planTest.quandTrace(ajoute({ x: 3, y: -3, ox: 0, oy: 0 }));
      requestDraw();
    },
    fleches: [[4, () => surPlan(5.6, -1.2), 'droite', 80], [5, () => surPlan(2.7, -2.75), 'bas', 34], [6, () => { const p = pointAide('#plan', 0.81, 1); p.y -= taille() * 0.8; return p; }, 'gauche', 60]] }
];

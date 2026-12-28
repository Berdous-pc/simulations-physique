// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  ui.js — Panneau, constructions animées, boucle de rendu
//  Chargé en DERNIER. Dépend de sim.js, plan.js, bulle.js et test.js.
//
//  Deux sortes de mise à jour :
//    construitPanneau() refait le HTML (vecteur ajouté, supprimé, renommé…)
//    majValeurs()       ne change que les nombres (pendant un glisser)
// ══════════════════════════════════════════════════════════════════════

'use strict';

function _el(id) { return document.getElementById(id); }

// ══════════════════════════════════════════════════════════════════════
//  Appelés par plan.js
// ══════════════════════════════════════════════════════════════════════

function quandChange(structure) {
  requestDraw();
  if (planTest) return;
  if (structure) construitPanneau(); else majValeurs();
}
function quandSelection() {
  requestDraw();
  if (planTest) return;
  fermeMenu();
  document.querySelectorAll('.carte').forEach(c => c.classList.toggle('active', +c.dataset.id === sim.sel));
  construitBulle();
}

let _finMessage = null;
function messagePlan(txt) {
  const m = _el('message');
  m.textContent = txt; m.hidden = false;
  clearTimeout(_finMessage);
  _finMessage = setTimeout(() => { m.hidden = true; }, 3200);
}

// ══════════════════════════════════════════════════════════════════════
//  Actions sur les vecteurs
// ══════════════════════════════════════════════════════════════════════

// « + Vecteur » : le prochain glisser dans le plan trace un vecteur
function basculeTrace() {
  sim.trace = !sim.trace;
  if (sim.trace) { sim.sel = null; quandSelection(); }
  majTrace();
}
function majTrace() {
  const b = _el('btn-tracer');
  b.classList.toggle('active', sim.trace); b.setAttribute('aria-pressed', sim.trace);
  _el('invite').hidden = !sim.trace || !!planTest;
  canvas.style.cursor = sim.trace ? 'crosshair' : 'grab';
}

function effaceVecteur(id) { memorise(); supprime(id); quandChange(true); }

function annule() {
  if (!historique.length || planTest) return;
  restaure(historique.pop());
  sim.trace = false;
  quandChange(true);
}

function nettoie() {
  sim.vecteurs = []; sim.sel = null; sim.cons = null; sim.exemple = ''; sim.combi = []; sim.trace = false;
  sim.choix = { a: null, b: null, w: null, u: null, v: null };
}
function vide() { memorise(); nettoie(); quandChange(true); }

// Deux vecteurs d'emblée : tout est utilisable tout de suite
function ouverture() {
  nettoie();
  ajoute({ x: 4, y: 1 });
  ajoute({ x: 1, y: 3 });
  vueOuverture();
}

function raz() {
  memorise();
  ouverture();
  Object.assign(sim.aff, { coord: true, norme: false, angle: false, comp: false, cons: true, points: false, base: false, grille: true, aimant: true });
  sim.methode = 'bout';
  majAffichage();
  quandChange(true);
}

function saisieCoord(id, axe, champ) {
  const v = vec(id), n = lit(champ.value);
  if (v && isFinite(n) && Math.abs(n) <= COORD_MAX && net(n) !== v[axe]) { memorise(); v[axe] = net(n); recalcule(); montreBulle(); }
  majValeurs(true); requestDraw();
}

// Norme ou angle imposé au vecteur sélectionné
function saisiePolaire(quoi, champ) {
  const v = vec(sim.sel), n = lit(champ.value);
  if (v && isFinite(n) && (quoi === 'angle' || (n >= 0 && n <= COORD_MAX))) {
    memorise();
    const r = quoi === 'norme' ? n : norme(v), a = (quoi === 'angle' ? n : angleDeg(v)) * Math.PI / 180;
    v.x = net(r * Math.cos(a)); v.y = net(r * Math.sin(a));
    recalcule(); montreBulle();
  }
  majValeurs(true); requestDraw();
}

// Coefficient i du vecteur calculé sélectionné (compteurs de la bulle)
function regleCoef(i, k) {
  const v = vec(sim.sel);
  if (v && v.termes && isFinite(k) && Math.abs(k) <= K_MAX && net(k) !== v.termes[i].k) {
    memorise();
    v.termes[i].k = net(k);
    recalcule();
    if (sim.cons) sim.cons.p = 1;
    _el('btn-annuler').disabled = false;
  }
  majValeurs(true); requestDraw();
}

// ══════════════════════════════════════════════════════════════════════
//  Constructions animées
// ══════════════════════════════════════════════════════════════════════

const DUREE_ETAPE = 1.1;               // s par terme

function lanceConstruction(id) { sim.cons = { id: id, p: 0 }; requestDraw(); }
function rejoue() { if (sim.cons) lanceConstruction(sim.cons.id); }
// Cocher la case ou changer de méthode rejoue la construction du vecteur sélectionné
function rejoueSelection() { const v = vec(sim.sel); if (sim.aff.cons && v && v.termes) lanceConstruction(v.id); }
function setMethode(m) { sim.methode = m; majAffichage(); rejoueSelection(); requestDraw(); }

// ══════════════════════════════════════════════════════════════════════
//  Construction du panneau
// ══════════════════════════════════════════════════════════════════════

function construitPanneau() {
  fermeMenu();
  // Choix devenus invalides après une suppression
  const dispo = disponibles().map(v => v.id);
  sim.combi = sim.combi.filter(t => dispo.includes(t.id));
  [['a', 'b'], ['u', 'v', 'w']].forEach(groupe => {
    groupe.forEach(n => { if (!dispo.includes(sim.choix[n])) sim.choix[n] = null; });
    groupe.forEach(n => { if (sim.choix[n] === null) sim.choix[n] = dispo.find(id => !groupe.some(m => sim.choix[m] === id)) || null; });
  });
  if (!sim.vecteurs.length) sim.trace = true;               // plan vide : prêt à tracer

  construitListe(); construitCombiner(); construitComparer(); construitDecomposer();
  construitBulle();
  majValeurs(true); majTrace();
  _el('btn-tracer').disabled = sim.vecteurs.length >= NB_MAX;
  _el('btn-annuler').disabled = !historique.length;
  _el('btn-vider').disabled = !sim.vecteurs.length;
  _el('sel-exemple').value = sim.exemple;
}

// ── Cases des vecteurs : coordonnées en colonne ──
function construitListe() {
  _el('liste-vecteurs').innerHTML = sim.vecteurs.map(v => {
    const champ = axe => '<input type="text" inputmode="text" autocomplete="off" class="champ" id="c' + axe + v.id + '" aria-label="' + axe + '" onfocus="this.select()" ' +
      'onchange="saisieCoord(' + v.id + ', \'' + axe + '\', this)" onkeydown="if (event.key === \'Enter\') this.blur()">';
    return '<div class="carte' + (v.termes ? ' calcule' : '') + (v.id === sim.sel ? ' active' : '') + '" data-id="' + v.id + '" style="--coul:' + v.coul + '" onclick="clicCarte(' + v.id + ', event)">' +
      '<div class="carte-tete"><span id="nom' + v.id + '"></span>' +
      '<button type="button" class="croix" title="' + trad('Supprimer') + '" aria-label="' + trad('Supprimer') + '" onclick="event.stopPropagation(); effaceVecteur(' + v.id + ')">✕</button></div>' +
      '<div class="carte-col">' + (v.termes ? '<span id="vx' + v.id + '"></span><span id="vy' + v.id + '"></span>' : champ('x') + champ('y')) + '</div></div>';
  }).join('') || '<div class="vide">' + trad('Aucun vecteur dans le plan.') + '</div>';
}

// Un clic sélectionne ; un second clic sur la case désélectionne
function clicCarte(id, e) {
  if (e.target.closest('input')) { if (sim.sel === id) return; sim.sel = id; }
  else sim.sel = sim.sel === id ? null : id;
  quandSelection();
}

// ══════════════════════════════════════════════════════════════════════
//  Combiner : un compteur par vecteur
// ══════════════════════════════════════════════════════════════════════

function construitCombiner() {
  const l = disponibles(), k = id => { const t = sim.combi.find(x => x.id === id); return t ? t.k : 0; };
  _el('combi').innerHTML = l.map(v => compteurH(v, k(v.id), 'k' + v.id, 'regleCombi', v.id)).join('');
  _el('lien-base').hidden = sim.aff.base;
  majCombiner();
}

function regleCombi(id, k) {
  if (isFinite(k) && Math.abs(k) <= K_MAX) {
    const t = sim.combi.find(x => x.id === id);
    if (!net(k)) sim.combi = sim.combi.filter(x => x !== t);
    else if (t) t.k = net(k);
    else sim.combi.push({ k: net(k), id: id });
  }
  const t = sim.combi.find(x => x.id === id);
  poseChamp('k' + id, fmt(t ? t.k : 0), true);
  majCombiner();
}

// Termes positifs d'abord : « u − v » plutôt que « −v + u »
function combiOrdonnee() { return sim.combi.filter(t => t.k > 0).concat(sim.combi.filter(t => t.k < 0)); }
function nomResultat() { return nomLibre(sim.exemple && EXEMPLES[sim.exemple].resultat); }

function majCombiner() {
  const plein = sim.vecteurs.length >= NB_MAX, w = vecH(nomResultat());
  _el('formule').innerHTML = sim.combi.length ? w + ' = ' + expressionH(termesNommes(combiOrdonnee()))
    : '<span class="vide">' + trad('Combien de chaque vecteur ?') + '</span>';
  _el('btn-combiner').innerHTML = trad('Tracer {w}', { w: w });
  _el('btn-combiner').disabled = plein || !sim.combi.length;
}

function creeResultat() {
  const termes = combiOrdonnee().map(t => ({ k: t.k, id: t.id })), o = vec(termes[0].id);
  memorise();
  const v = ajoute({ nom: nomResultat(), ox: o.ox, oy: o.oy, termes: termes, unite: o.unite });
  if (!v) return;
  sim.combi = [];                      // les compteurs sont libres pour le vecteur suivant
  sim.sel = v.id;
  lanceConstruction(v.id);
  // Résultat hors de la vue : recadrer
  const b = { x: X(v.ox + v.x), y: Y(v.oy + v.y) };
  if (b.x < 0 || b.x > L || b.y < 0 || b.y > H) cadre();
  quandChange(true);
}

// ══════════════════════════════════════════════════════════════════════
//  Comparer, Décomposer
// ══════════════════════════════════════════════════════════════════════

function pickH(n) {
  const v = vec(sim.choix[n]);
  return '<button type="button" class="pick" aria-label="' + trad('Choisir un vecteur') + '" onclick="choisitDans(this, \'' + n + '\')">' + (v ? vecH(v.nom, v.coul) : '?') + '</button>';
}
function choisitDans(bouton, n) {
  ouvreMenu(bouton, disponibles().map(v => ({ html: vecH(v.nom, v.coul), action: () => choisit(n, v.id) })), 'menu-vecteurs');
}
// Un vecteur déjà pris dans le même groupe : les deux choix sont échangés
function choisit(n, id) {
  const groupe = ['a', 'b'].includes(n) ? ['a', 'b'] : ['u', 'v', 'w'], autre = groupe.find(m => m !== n && sim.choix[m] === id);
  if (autre) sim.choix[autre] = sim.choix[n];
  sim.choix[n] = id;
  construitComparer(); construitDecomposer(); majValeurs(); requestDraw();
}

// Pas assez de vecteurs : i et j peuvent compléter
function manqueH(n) {
  return '<div class="vide">' + trad('Il faut au moins {n} vecteurs.', { n: n }) + '</div>' +
    (sim.aff.base ? '' : '<button type="button" class="lien" onclick="setAff(\'base\', true)">' + trad('+ Utiliser {i} et {j}', { i: vecH('i'), j: vecH('j') }) + '</button>');
}
function construitComparer() {
  _el('comparer').innerHTML = disponibles().length < 2 ? manqueH(2)
    : '<div class="phrase">' + pickH('a') + ' ' + trad('et') + ' ' + pickH('b') + '</div><div class="resultat" id="res-comparer"></div>';
}
function construitDecomposer() {
  _el('decomposer').innerHTML = disponibles().length < 3 ? manqueH(3)
    : '<div class="phrase">' + trad('Exprimer {w} en fonction de {u} et de {v}', { w: pickH('w'), u: pickH('u'), v: pickH('v') }) + '</div><div class="resultat" id="res-decomposer"></div>';
}

// Sections : une seule ouverte à la fois, ses tracés sont visibles dans le plan
function plie(n, oui) {
  const t = _el('sec-' + n).querySelector('.section-title');
  if (t.classList.contains('section-repliee') !== oui) t.click();
}
[['comparer', 'decomposer'], ['decomposer', 'comparer']].forEach(([n, autre]) => {
  _el('sec-' + n).addEventListener('sectionrepliee', e => {
    sim[n] = !e.detail.repliee;
    if (sim[n]) plie(autre, true);
    requestDraw();
  });
});

// ══════════════════════════════════════════════════════════════════════
//  Valeurs
// ══════════════════════════════════════════════════════════════════════

function pose(id, s) { const e = _el(id); if (e) e.innerHTML = s; }
// Un champ en cours de saisie n'est pas réécrit, sauf après validation (force)
function poseChamp(id, s, force) { const e = _el(id); if (e && (force || e !== document.activeElement)) e.value = s; }

function majValeurs(force) {
  sim.vecteurs.forEach(v => {
    pose('nom' + v.id, vecH(v.nom, v.coul) + (v.termes ? ' = ' + expressionH(termesNommes(v.termes)) : ''));
    if (v.termes) { pose('vx' + v.id, fmt(v.x)); pose('vy' + v.id, fmt(v.y)); }
    else { poseChamp('cx' + v.id, fmt(v.x), force); poseChamp('cy' + v.id, fmt(v.y), force); }
  });
  majBulle(force);
  majComparer(); majDecomposer();
}

function entreParentheses(x) { return x < 0 ? '(' + fmt(x) + ')' : fmt(x); }

function majComparer() {
  const u = vec(sim.choix.a), v = vec(sim.choix.b), P = entreParentheses;
  if (!_el('res-comparer') || !u || !v) return;
  const nu = vecH(u.nom, u.coul), nv = vecH(v.nom, v.coul), s = scalaire(u, v), oui = sontColineaires(u, v), nul = estNul(u) || estNul(v);
  // Travail d'une force : N·m = J
  const un = u.unite && v.unite ? ([u.unite, v.unite].sort().join() === 'N,m' ? ' J' : ' ' + u.unite + '·' + v.unite) : '';
  let h = '';
  if (!nul) {
    const th = fmt(+(Math.acos(Math.max(-1, Math.min(1, s / norme(u) / norme(v)))) * 180 / Math.PI).toFixed(1));
    h += '<div>' + trad('Angle') + trad(' :') + ' <b>' + th + '°</b></div>';
  }
  h += '<div class="bloc"><span class="grand">' + nu + ' · ' + nv + ' ' + egal(s) + un + '</span><br><span class="calcul">' + fmt(u.x) + ' × ' + P(v.x) + ' + ' + P(u.y) + ' × ' + P(v.y) + '</span>' +
    (!nul && Math.abs(s) < 1e-7 ? '<br><span class="oui">' + trad('Vecteurs orthogonaux') + '</span>' : '') + '</div>';
  h += '<div class="bloc">' + (oui ? '<span class="oui">' + trad('Colinéaires') + '</span>' : '<span class="non">' + trad('Non colinéaires') + '</span>');
  if (oui && !nul) {
    const k = Math.abs(u.x) > Math.abs(u.y) ? v.x / u.x : v.y / u.y;
    h += trad(' :') + ' ' + nv + ' ' + egal(k).slice(0, 2) + expressionH([{ k: +k.toFixed(2), nom: u.nom, coul: u.coul }]);
  }
  h += '<br><span class="calcul">' + trad('Déterminant') + trad(' :') + ' ' + fmt(u.x) + ' × ' + P(v.y) + ' − ' + P(u.y) + ' × ' + P(v.x) + ' ' + egal(determinant(u, v)) + '</span></div>';
  pose('res-comparer', h);
}

function majDecomposer() {
  const u = vec(sim.choix.u), v = vec(sim.choix.v), w = vec(sim.choix.w);
  if (!_el('res-decomposer') || !u || !v || !w) return;
  const d = decompose(w, u, v);
  if (!d) { pose('res-decomposer', '<span class="non">' + trad('Impossible') + '</span><br>' + trad('{u} et {v} sont colinéaires.', { u: vecH(u.nom, u.coul), v: vecH(v.nom, v.coul) })); return; }
  const exact = [d.a, d.b].every(k => Math.abs(k - +k.toFixed(2)) < 1e-7);
  pose('res-decomposer', '<span class="grand">' + vecH(w.nom, w.coul) + (exact ? ' = ' : ' ≈ ') +
    expressionH([{ k: +d.a.toFixed(2), nom: u.nom, coul: u.coul }, { k: +d.b.toFixed(2), nom: v.nom, coul: v.coul }]) + '</span>');
}

// ══════════════════════════════════════════════════════════════════════
//  Affichage, exemples
// ══════════════════════════════════════════════════════════════════════

function setAff(n, coche) {
  sim.aff[n] = coche;
  majAffichage();
  if (n === 'base') construitPanneau();
  if (n === 'cons') rejoueSelection();
  requestDraw();
}
function majAffichage() {
  Object.keys(sim.aff).forEach(n => { _el('ck-' + n).checked = sim.aff[n]; });
  ['bout', 'para'].forEach(m => _el('btn-' + m).classList.toggle('active', sim.methode === m));
  _el('methodes').hidden = !sim.aff.cons;
}

function chargeExemple(id) {
  memorise();
  if (!id) { ouverture(); quandChange(true); return; }
  const ex = EXEMPLES[id];
  nettoie();
  sim.exemple = id;
  ex.vecteurs.forEach(v => ajoute({ unite: ex.unite, ...v }));
  const parNom = n => sim.vecteurs.find(v => v.nom === n).id;
  if (ex.prepare) sim.combi = ex.prepare.map(([k, n]) => ({ k: k, id: parNom(n) }));
  if (ex.comparer) { sim.choix.a = parNom(ex.comparer[0]); sim.choix.b = parNom(ex.comparer[1]); }
  plie('comparer', !ex.comparer);
  plie('decomposer', true);
  cadre();
  quandChange(true);
}

// ══════════════════════════════════════════════════════════════════════
//  Clavier
//  Flèches : modifier le vecteur sélectionné ; avec Maj : le déplacer.
//  Suppr : supprimer. Ctrl + Z : annuler. V : tracer. Espace : rejouer la
//  construction. + et − : zoomer. R : RAZ. Échap : menu, tracé, puis bulle.
// ══════════════════════════════════════════════════════════════════════

// Après un clic à la souris, un bouton ne garde pas le focus : Espace rejoue
// la construction au lieu de l'actionner à nouveau. Avec Tab, rien ne change.
document.addEventListener('click', e => {
  const a = document.activeElement;
  if (e.detail && !planTest && a.matches('button, input[type="checkbox"]') && !a.closest('.menu, #test-overlay')) a.blur();
});

window.addEventListener('keydown', e => {
  const saisie = e.target.closest('input[type="text"], select, .menu'), ctrl = e.ctrlKey || e.metaKey;
  if (_el('test-overlay').classList.contains('visible')) return;
  if (e.key === 'Escape') {
    if (_menu) fermeMenu();
    else if (planTest || saisie) return;
    else if (sim.trace && sim.vecteurs.length) { sim.trace = false; majTrace(); }
    else if (sim.sel !== null) { sim.sel = null; quandSelection(); }
    return;
  }
  if (planTest && e.key === 'Enter' && e.target === document.body) { validerTest(); return; }   // après un tracé
  if (saisie || e.altKey) return;
  if (!ctrl && (e.key === '+' || e.key === '-')) { e.preventDefault(); zoome(e.key === '+' ? 1.25 : 0.8); montreBulle(); return; }
  if (planTest) return;
  const touche = e.key.toLowerCase();
  if (ctrl) { if (touche === 'z' && !e.shiftKey) { e.preventDefault(); annule(); } return; }
  if (touche === 'v') { if (!e.repeat) _el('btn-tracer').click(); return; }
  if (touche === 'r') { if (!e.repeat) raz(); return; }

  const v = vec(sim.sel), f = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
  if (!v) return;
  if (e.key === ' ' && !e.target.closest('button, input')) { e.preventDefault(); if (!e.repeat) rejoueSelection(); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); effaceVecteur(v.id); return; }
  if (f && (e.shiftKey || !v.termes)) {
    e.preventDefault(); memorise();
    const pas = sim.aff.aimant ? 1 : 0.1, x = e.shiftKey ? 'ox' : 'x', y = e.shiftKey ? 'oy' : 'y';
    v[x] = net(v[x] + f[0] * pas); v[y] = net(v[y] + f[1] * pas);
    recalcule(); majValeurs(); montreBulle(); _el('btn-annuler').disabled = false; requestDraw();
  }
});

// ══════════════════════════════════════════════════════════════════════
//  Boucle de rendu
// ══════════════════════════════════════════════════════════════════════

let _avant = null;
function boucle(ts) {
  requestAnimationFrame(boucle);
  const dt = _avant === null ? 0 : Math.min(ts - _avant, 60) / 1000;
  _avant = ts;
  if (sim.cons && sim.cons.p < 1) {
    const v = vec(sim.cons.id);
    if (v && v.termes) { sim.cons.p = Math.min(1, sim.cons.p + dt / (DUREE_ETAPE * (v.termes.length + 1))); requestDraw(); }
  }
  if (!needsDraw) return;
  needsDraw = false;
  dessine();
}

function init() {
  // Suit aussi la hauteur prise par la question du mode test
  new ResizeObserver(() => { dimensionne(); montreBulle(); }).observe(_el('plan'));
  dimensionne();
  ouverture();
  majAffichage();
  construitPanneau();
  requestAnimationFrame(boucle);
}

// Pas l'événement load : il attendrait le script de statistiques
window.addEventListener('DOMContentLoaded', init);

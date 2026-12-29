// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  bulle.js — Bulle du vecteur sélectionné, menus, renommage
//  Dépend de sim.js et plan.js ; utilise les actions de ui.js.
//
//  « Combiner » crée, la bulle modifie. Vecteur libre : norme et angle.
//  Vecteur calculé : sa formule et un compteur par vecteur utilisé.
//  Elle ne bouge jamais pendant qu'on clique sur ses compteurs : sa place
//  n'est recalculée qu'après une sélection, un glisser ou un zoom.
// ══════════════════════════════════════════════════════════════════════

'use strict';

const bulle = {
  el: document.getElementById('bulle'),
  visible: false,
  aPlacer: false,
  manuel: false,                       // déplacée à la souris : garde sa place
  id: null,
  boite: { x: 0, y: 0, l: 0, h: 0 }
};

// ══════════════════════════════════════════════════════════════════════
//  Compteur « u [−] 2 [+] » (bulle et section Combiner)
//  action(cle, k) reçoit la nouvelle valeur ; idChamp : id du champ
// ══════════════════════════════════════════════════════════════════════

const K_MAX = 20;

function compteurH(v, k, idChamp, action, cle) {
  const pas = d => action + '(' + cle + ', lit(document.getElementById(\'' + idChamp + '\').value) + ' + d + ')';
  return '<span class="cpt"><span class="cpt-nom">' + vecH(v.nom, v.coul) + '</span><span class="cpt-cmd">' +
    '<button type="button" onclick="' + pas(-1) + '" title="' + trad('Un de moins') + '" aria-label="' + trad('Un de moins') + '">' + MOINS + '</button>' +
    '<input type="text" inputmode="text" autocomplete="off" id="' + idChamp + '" value="' + fmt(k) + '" aria-label="' + trad('Coefficient') + '" onfocus="this.select()" onchange="' + action + '(' + cle + ', lit(this.value))" onkeydown="if (event.key === \'Enter\') this.blur()">' +
    '<button type="button" onclick="' + pas(1) + '" title="' + trad('Un de plus') + '" aria-label="' + trad('Un de plus') + '">+</button></span></span>';
}

// ══════════════════════════════════════════════════════════════════════
//  Menus déroulants
// ══════════════════════════════════════════════════════════════════════

let _menu = null;
function fermeMenu() { if (_menu) { _menu.remove(); _menu = null; } }

// entrees : [{ html, action }…] ; info : HTML non cliquable, en tête
function ouvreMenu(bouton, entrees, classe, info) {
  const deja = _menu && _menu.bouton === bouton;
  fermeMenu();
  if (deja) return;
  _menu = document.createElement('div');
  _menu.className = 'menu ' + classe;
  _menu.bouton = bouton;
  if (info) _menu.innerHTML = '<div class="menu-info">' + info + '</div>';
  entrees.forEach(e => {
    const b = document.createElement('button');
    b.type = 'button'; b.innerHTML = e.html;
    b.onclick = () => { fermeMenu(); e.action(); };
    _menu.appendChild(b);
  });
  document.body.appendChild(_menu);
  const r = bouton.getBoundingClientRect();
  _menu.style.left = Math.max(6, Math.min(innerWidth - _menu.offsetWidth - 6, r.left)) + 'px';
  _menu.style.top = (r.bottom + _menu.offsetHeight + 6 > innerHeight ? r.top - _menu.offsetHeight - 4 : r.bottom + 4) + 'px';
  _menu.querySelector('button').focus();
}
document.addEventListener('pointerdown', e => { if (_menu && !_menu.contains(e.target) && !_menu.bouton.contains(e.target)) fermeMenu(); }, true);

// ══════════════════════════════════════════════════════════════════════
//  Contenu
// ══════════════════════════════════════════════════════════════════════

function construitBulle() {
  const v = planTest ? null : vec(sim.sel);
  if (!v) { bulle.visible = false; bulle.id = null; bulle.el.hidden = true; return; }
  if (bulle.id !== v.id) bulle.manuel = false;
  bulle.id = v.id;
  const nom = '<button type="button" class="bulle-nom" onclick="renomme()" title="' + trad('Renommer') + '">' + vecH(v.nom, v.coul) + '<i aria-hidden="true">✎</i></button>';
  const plus = '<button type="button" class="bulle-plus" onclick="menuBulle(this)" title="' + trad('Autres actions') + '" aria-label="' + trad('Autres actions') + '">⋯</button>';
  const champ = quoi => '<input type="text" inputmode="text" autocomplete="off" class="champ" id="b-' + quoi + '" aria-label="' + (quoi === 'norme' ? trad('Norme') : trad('Angle avec l\'axe des x')) + '" ' +
    'onfocus="this.select()" onchange="saisiePolaire(\'' + quoi + '\', this)" onkeydown="if (event.key === \'Enter\') this.blur()">';
  bulle.el.style.setProperty('--coul', v.coul);
  bulle.el.innerHTML = v.termes
    ? '<div class="bulle-ligne bulle-poignee">' + nom + '<span class="bulle-formule" id="b-formule"></span>' + plus + '</div>' +
      '<div class="bulle-ligne bulle-cpts">' + v.termes.map((t, i) => compteurH(vec(t.id), t.k, 'b-k' + i, 'regleCoef', i)).join('') + '</div>'
    : '<div class="bulle-ligne bulle-poignee">' + nom +
      '<label title="' + trad('Norme') + '">' + normeH(v.nom) + ' ' + champ('norme') + (v.unite ? ' ' + v.unite : '') + '</label>' +
      '<label title="' + trad('Angle avec l\'axe des x') + '">θ ' + champ('angle') + '°</label>' + plus + '</div>';
  majBulle(true);
  montreBulle();
}

// Nombres seulement
function majBulle(force) {
  const v = vec(sim.sel);
  if (!v || bulle.id !== v.id) return;
  if (v.termes) {
    pose('b-formule', '= ' + expressionH(termesNommes(v.termes), 'terme'));
    v.termes.forEach((t, i) => poseChamp('b-k' + i, fmt(t.k), force));
  } else {
    poseChamp('b-norme', fmt(norme(v)), force);
    poseChamp('b-angle', estNul(v) ? '' : fmt(+angleDeg(v).toFixed(1)), force);
  }
}

// Terme de la formule en cours d'animation (-1 : aucun)
function surligneTerme(i) { bulle.el.querySelectorAll('.terme').forEach((e, j) => e.classList.toggle('en-cours', i === j)); }

function menuBulle(bouton) {
  const v = vec(sim.sel), l = [{ html: trad('Renommer'), action: renomme }];
  if (v.termes) l.unshift({ html: trad('▶ Rejouer la construction'), action: rejoueSelection });
  if (v.ox || v.oy) l.push({ html: trad('Ramener à l\'origine O'), action: () => { memorise(); v.ox = 0; v.oy = 0; quandChange(true); } });
  if (!v.termes && sim.vecteurs.length < NB_MAX) l.push({ html: trad('Dupliquer'), action: () => {
    memorise();
    sim.sel = ajoute({ x: v.x, y: v.y, ox: v.ox + 1, oy: v.oy - 1, unite: v.unite }).id;
    quandChange(true);
  } });
  l.push({ html: trad('Supprimer'), action: () => effaceVecteur(v.id) });
  const n = norme(v), u = v.unite ? ' ' + v.unite : '';
  ouvreMenu(bouton, l, 'menu-actions', v.termes ? normeH(v.nom, v.coul) + ' ' + egal(n) + u + '<br>' + trad('Angle avec l\'axe des x') + trad(' :') + ' ' + (estNul(v) ? '—' : fmt(+angleDeg(v).toFixed(1)) + '°') : '');
}

// ── Renommer : le nom devient un champ ──
function renomme() {
  const v = vec(sim.sel), b = bulle.el.querySelector('.bulle-nom');
  if (!v || !b) return;
  const c = document.createElement('input');
  c.type = 'text'; c.className = 'champ'; c.maxLength = 4; c.autocomplete = 'off';
  c.value = /_\d/.test(v.nom) ? v.nom.replace('_', '') : v.nom;
  c.setAttribute('aria-label', trad('Nom du vecteur'));
  let fini = false;
  const termine = garde => {
    if (fini) return;
    fini = true;
    const n = nomSaisi(c.value, v.id);
    if (garde && n && n !== v.nom) { memorise(); v.nom = n; }
    else if (garde && !n) messagePlan(trad('Nom refusé : trois caractères au plus, sauf i, j et les noms déjà pris.'));
    construitPanneau(); requestDraw();
  };
  c.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') termine(true); if (e.key === 'Escape') termine(false); };
  c.onblur = () => termine(true);
  b.replaceWith(c);
  c.focus(); c.select();
}

// ══════════════════════════════════════════════════════════════════════
//  Position
// ══════════════════════════════════════════════════════════════════════

function cacheBulle() { if (bulle.visible) { bulle.visible = false; bulle.el.hidden = true; fermeMenu(); } }

function montreBulle() {
  if (planTest || !vec(sim.sel)) return;
  bulle.visible = true; bulle.el.hidden = false;
  bulle.aPlacer = !bulle.manuel;
  if (bulle.manuel) poseBulle(bulle.boite.x, bulle.boite.y);
  requestDraw();
}

function poseBulle(x, y) {
  const l = bulle.el.offsetWidth, h = bulle.el.offsetHeight;
  x = Math.max(6, Math.min(L - l - 6, x)); y = Math.max(6, Math.min(H - h - 6, y));
  bulle.boite = { x: x, y: y, l: l, h: h };
  bulle.el.style.left = x + 'px'; bulle.el.style.top = y + 'px';
}

// Appelée à la fin de dessine() : flèches et étiquettes sont connues. Essaie
// une grille de places ; la moins gênante gagne, puis la plus proche du vecteur.
function placeBulle() {
  const v = vec(sim.sel), l = bulle.el.offsetWidth, h = bulle.el.offsetHeight;
  bulle.aPlacer = false;
  boites.push({ x: 0, y: H - 54, l: 200, h: 54 });          // boutons de zoom
  if (v.termes) {      // construction terminée, même si elle est en cours
    let x = v.ox, y = v.oy;
    v.termes.forEach(t => { const u = vec(t.id); obstacles.push([X(x), Y(y), X(x + t.k * u.x), Y(y + t.k * u.y)], [X(u.ox), Y(u.oy), X(u.ox + t.k * u.x), Y(u.oy + t.k * u.y)]); x += t.k * u.x; y += t.k * u.y; });
  }
  const x1 = X(v.ox), y1 = Y(v.oy), x2 = X(v.ox + v.x), y2 = Y(v.oy + v.y);
  let mieux = null;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 14; j++) {
    const b = { x: 8 + (L - l - 16) * i / 12, y: 8 + (H - h - 16) * j / 14, l: l + 8, h: h + 8 };
    const c = cout(b) + distSegment({ x: b.x + l / 2, y: b.y + h / 2 }, x1, y1, x2, y2) * 0.12;
    if (!mieux || c < mieux.c) mieux = { b: b, c: c };
  }
  poseBulle(mieux.b.x, mieux.b.y);
}

// Déplacée par sa première ligne
bulle.el.addEventListener('pointerdown', e => {
  if (!e.target.closest('.bulle-poignee') || e.target.closest('button, input')) return;
  const x = e.clientX - bulle.boite.x, y = e.clientY - bulle.boite.y;
  const suit = m => { bulle.manuel = true; poseBulle(m.clientX - x, m.clientY - y); requestDraw(); };
  const fin = () => { window.removeEventListener('pointermove', suit); window.removeEventListener('pointerup', fin); window.removeEventListener('pointercancel', fin); };
  window.addEventListener('pointermove', suit); window.addEventListener('pointerup', fin); window.addEventListener('pointercancel', fin);
  e.preventDefault();
});

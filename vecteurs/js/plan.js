// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  plan.js — Dessin du plan Oxy et gestes de la souris ou du doigt
//  Dépend de sim.js. Prévient l'interface par quandChange() et
//  quandSelection() (ui.js). Le mode test (test.js) agit par planTest.
// ══════════════════════════════════════════════════════════════════════

'use strict';

const canvas = document.getElementById('canvas-plan');
const ctx = canvas.getContext('2d');
const POLICE = "'Segoe UI', Arial, sans-serif";

// Réglages propres au mode test ; null en dehors
//   points : points nommés à dessiner ; tracer : un tracé à la souris est attendu
//   quandTrace(v) : tracé commencé ; decor ; arcs : angles { x, y, a, d, txt }
//   composantes : projections montrées, ou nom du seul vecteur concerné ; courbe : trajectoire ; droite : [P, Q]
//   echelle { k, u } : légende ; sansAxes, sansNombres : repère allégé
//   libre : tracé hors de la grille, sa longueur s'affiche
let planTest = null;

// ══════════════════════════════════════════════════════════════════════
//  Repère ↔ écran
// ══════════════════════════════════════════════════════════════════════

let L = 0, H = 0;                      // taille du canvas en px CSS
const X = x => L / 2 + (x - sim.vue.x) * sim.vue.e;
const Y = y => H / 2 - (y - sim.vue.y) * sim.vue.e;
const versPlan = p => ({ x: sim.vue.x + (p.x - L / 2) / sim.vue.e, y: sim.vue.y - (p.y - H / 2) / sim.vue.e });

function dimensionne() {
  const l = canvas.clientWidth, h = canvas.clientHeight, dpr = window.devicePixelRatio || 1;
  if (!l || !h) return;
  if (H) sim.vue.e *= Math.min(l / 17, h / 15) / Math.min(L / 17, H / 15);     // garde le même cadrage
  L = l; H = h;
  canvas.width = Math.round(l * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  requestDraw();
}

function borneEchelle(e) { const m = Math.min(L, H); return Math.max(m / 90, Math.min(m / 3, e)); }

function vueOuverture() {
  sim.vue = { x: 0, y: 0, e: Math.min(H / (2 * DEMI_HAUTEUR), L / 17) };
  requestDraw();
}

// Vecteurs calculés dont la construction est visible. Test : celle du corrigé.
// Sinon celle du vecteur sélectionné, ou toutes.
function construits() {
  const l = planTest ? [sim.cons && vec(sim.cons.id)] : sim.aff.cons ? sim.vecteurs.filter(v => v.id !== sim.sel).concat(vec(sim.sel) || []) : [vec(sim.sel)];
  return l.filter(v => v && v.termes);
}
// Bouts des copies de ces constructions, multipliées sur place puis déplacées
function boutsConstruits() {
  const p = [];
  construits().forEach(v => deroule(v).termes.forEach(({ k, u, x, y }) => {
    p.push({ x: x, y: y }, { x: x + k * u.x, y: y + k * u.y }, { x: u.ox + k * u.x, y: u.oy + k * u.y });
  }));
  return p;
}

// Cadre tous les vecteurs, sans jamais zoomer plus que la vue d'ouverture
function cadre() {
  if (planTest && planTest.sansAxes && !planTest.centre) {  // figure sans repère : la montrer en grand
    const p = (planTest.courbe || []).concat(planTest.points, boutsConstruits());
    sim.vecteurs.forEach(v => p.push({ x: v.ox, y: v.oy }, { x: v.ox + v.x, y: v.oy + v.y }));
    const bord = l => [Math.min(...l), Math.max(...l)], [a, b] = bord(p.map(o => o.x)), [c, d] = bord(p.map(o => o.y));
    // Au moins 2 carreaux libres autour, pour tracer
    sim.vue = { x: (a + b) / 2, y: (c + d) / 2, e: borneEchelle(Math.min(L / (b - a + 4), H / (d - c + 4), L / 15)) };
    requestDraw();
    return;
  }
  const pts = [{ x: 0, y: 0 }].concat(boutsConstruits());
  sim.vecteurs.forEach(v => pts.push({ x: v.ox, y: v.oy }, { x: v.ox + v.x, y: v.oy + v.y }));
  if (planTest) pts.push(...(planTest.points || []));
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  vueOuverture();
  const e0 = sim.vue.e;
  // L'origine reste au centre tant que tout tient dans la vue d'ouverture
  const tient = Math.max(-x0, x1) * e0 < L / 2 - 50 && Math.max(-y0, y1) * e0 < H / 2 - 40;
  if (tient) return;
  sim.vue = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, e: borneEchelle(Math.min(e0, (L - 120) / (x1 - x0 || 1), (H - 110) / (y1 - y0 || 1))) };
}

function zoome(facteur, p) {
  p = p || { x: L / 2, y: H / 2 };
  const a = versPlan(p);
  sim.vue.e = borneEchelle(sim.vue.e * facteur);
  const b = versPlan(p);
  sim.vue.x += a.x - b.x; sim.vue.y += a.y - b.y;
  requestDraw();
}

// ══════════════════════════════════════════════════════════════════════
//  Outils de dessin
// ══════════════════════════════════════════════════════════════════════

// Tailles suivant celle du plan : lisible au tableau comme sur un portable
const taille = () => Math.max(18, Math.min(40, Math.min(L * 0.027, H * 0.044)));
const epaisseur = () => Math.max(3, taille() * 0.15);

function alpha(coul, a) {
  const n = parseInt(coul.slice(1), 16);
  return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
}

function ligne(x1, y1, x2, y2, coul, ep, tirets) {
  ctx.save();
  ctx.strokeStyle = coul; ctx.lineWidth = ep; ctx.setLineDash(tirets || []);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.restore();
}

// Flèche entre deux points de l'écran. D'un seul contour : une flèche
// transparente garde la même teinte partout.
function fleche(x1, y1, x2, y2, coul, ep) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d < 1) return;
  const t = Math.min(ep * 4.6, d * 0.6), l = t * 0.42, h = Math.min(ep / 2, l * 0.8), a = t * (0.8 + 0.2 * h / l);
  ctx.save();
  ctx.translate(x2, y2); ctx.rotate(Math.atan2(y1 - y2, x1 - x2));
  ctx.fillStyle = coul;
  ctx.beginPath(); ctx.moveTo(d, h); ctx.lineTo(a, h); ctx.lineTo(t, l); ctx.lineTo(0, 0); ctx.lineTo(t, -l); ctx.lineTo(a, -h); ctx.lineTo(d, -h);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function flecheP(ox, oy, x, y, coul, ep) { fleche(X(ox), Y(oy), X(ox + x), Y(oy + y), coul, ep); }
// Trois styles, un seul sens chacun : flèche franche = vecteur du plan ;
// flèche transparente = copie qui sert à une construction ; pointillés sans
// pointe = projection.
const copie = coul => alpha(coul, 0.42);

// o.evite : les étiquettes et la bulle placées ensuite évitent ce texte
function texte(s, x, y, coul, px, o) {
  o = o || {};
  ctx.font = (o.italique ? 'italic ' : '') + (o.gras === false ? '' : '600 ') + px + 'px ' + POLICE;
  ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'middle';
  if (o.halo !== false) {
    ctx.strokeStyle = 'rgba(253,248,240,0.92)'; ctx.lineWidth = px * 0.3; ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = coul; ctx.fillText(s, x, y);
  if (o.evite) {
    const l = ctx.measureText(s).width;
    boites.push({ x: x - (o.align === 'left' ? 0 : o.align === 'right' ? l : l / 2) - 3, y: y - px * 0.65, l: l + 6, h: px * 1.3 });
  }
}

// Morceaux d'une étiquette posés l'un après l'autre à partir de x ; mesure
// seulement si coul est absent. Rend la largeur.
//   { t } texte, { v } nom de vecteur avec flèche, { c: [a, b] } colonne
function morceaux(liste, x, y, px, coul) {
  const x0 = x;
  liste.forEach(m => {
    if (m.t) {
      ctx.font = '600 ' + px + 'px ' + POLICE;
      const l = ctx.measureText(m.t).width;
      if (coul) texte(m.t, x, y, coul, px, { align: 'left', halo: false });
      x += l;
    } else if (m.v) {
      const [b, i, s] = decoupeNom(m.v);
      if (s) {
        ctx.font = '600 ' + px + 'px ' + POLICE;
        const ls = ctx.measureText(s).width;
        if (coul) texte(s, x, y, coul, px, { align: 'left', halo: false });
        x += ls + px * 0.04;
      }
      ctx.font = 'italic 600 ' + px + 'px ' + POLICE;
      const l = ctx.measureText(b).width;
      if (coul) {
        texte(b, x, y, coul, px, { align: 'left', halo: false, italique: true });
        const yf = y - px * 0.62, a = Math.max(l, px * 0.6), xf = x + (l - a) / 2 + px * 0.06, t = px * 0.14;
        ctx.strokeStyle = coul; ctx.lineWidth = Math.max(1.4, px * 0.075); ctx.lineJoin = 'miter';
        ctx.beginPath(); ctx.moveTo(xf, yf); ctx.lineTo(xf + a, yf);
        ctx.moveTo(xf + a - t, yf - t); ctx.lineTo(xf + a, yf); ctx.lineTo(xf + a - t, yf + t); ctx.stroke();
      }
      x += l + px * 0.08;
      if (i) {
        ctx.font = '600 ' + px * 0.68 + 'px ' + POLICE;
        const li = ctx.measureText(i).width;
        if (coul) texte(i, x, y + px * 0.32, coul, px * 0.68, { align: 'left', halo: false });
        x += li;
      }
    } else if (m.c) {
      const p = px * 0.82, h = px * 0.92, par = px * 0.26;
      ctx.font = '600 ' + p + 'px ' + POLICE;
      const l = Math.max(ctx.measureText(m.c[0]).width, ctx.measureText(m.c[1]).width);
      x += px * 0.16;
      if (coul) {
        ctx.strokeStyle = coul; ctx.lineWidth = Math.max(1.4, px * 0.075);
        ctx.beginPath();
        ctx.moveTo(x + par, y - h); ctx.quadraticCurveTo(x - par * 0.6, y, x + par, y + h);
        ctx.moveTo(x + par + l + px * 0.12, y - h); ctx.quadraticCurveTo(x + par * 2.6 + l + px * 0.12, y, x + par + l + px * 0.12, y + h);
        ctx.stroke();
        texte(m.c[0], x + par + l / 2 + px * 0.06, y - px * 0.44, coul, p, { halo: false });
        texte(m.c[1], x + par + l / 2 + px * 0.06, y + px * 0.48, coul, p, { halo: false });
      }
      x += par * 2 + l + px * 0.2;
    }
  });
  return x - x0;
}

// ── Étiquettes : chacune se place du côté où elle cache le moins ──
let boites = [], obstacles = [];

// Note une position : recouvrement des étiquettes déjà posées, des flèches, bord
function cout(b) {
  let c = 0;
  boites.forEach(o => {
    const w = Math.min(b.x + b.l, o.x + o.l) - Math.max(b.x, o.x), h = Math.min(b.y + b.h, o.y + o.h) - Math.max(b.y, o.y);
    if (w > 0 && h > 0) c += 40 + w * h / 20;
  });
  obstacles.forEach(s => {
    for (let i = 0; i <= 14; i++) {
      const x = s[0] + (s[2] - s[0]) * i / 14, y = s[1] + (s[3] - s[1]) * i / 14;
      if (x > b.x - 2 && x < b.x + b.l + 2 && y > b.y - 2 && y < b.y + b.h + 2) c += 7;
    }
  });
  if (b.x < 4 || b.y < 4 || b.x + b.l > L - 4 || b.y + b.h > H - 4) c += 60;
  return c;
}

// lignes : tableau de listes de morceaux, centrées l'une sous l'autre, le long du segment
function etiquette(lignes, x1, y1, x2, y2, coul, px) {
  const ls = lignes.map(m => morceaux(m, 0, 0, px));
  const hs = lignes.map(m => m.some(o => o.c) ? px * 2.1 : px * 1.5);
  const l = Math.max(...ls) + 8, h = hs.reduce((a, b) => a + b, 0);
  const d = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / d, ny = (x2 - x1) / d;
  const ecart = Math.abs(nx) * l / 2 + Math.abs(ny) * h / 2 + epaisseur() + 5;
  let mieux = null;
  // Le dessus de la flèche d'abord, puis le dessous ; au milieu, puis vers les bouts
  const haut = ny > 0 || (ny === 0 && nx > 0) ? -1 : 1;
  [0.5, 0.68, 0.32, 0.85, 0.15].forEach((t, i) => [haut, -haut].forEach((s, j) => {
    const cx = x1 + (x2 - x1) * t + nx * ecart * s, cy = y1 + (y2 - y1) * t + ny * ecart * s;
    const b = { x: cx - l / 2, y: cy - h / 2, l: l, h: h };
    b.c = cout(b) + i * 1.5 + j;
    if (!mieux || b.c < mieux.c) mieux = b;
  }));
  // Vue zoomée : l'étiquette reste dans le plan
  mieux.x = Math.max(6, Math.min(L - l - 6, mieux.x)); mieux.y = Math.max(6, Math.min(H - h - 6, mieux.y));
  boites.push(mieux);
  ctx.fillStyle = 'rgba(253,248,240,0.86)';
  ctx.beginPath(); ctx.roundRect(mieux.x, mieux.y, l, h, 6); ctx.fill();
  let y = mieux.y;
  lignes.forEach((m, i) => { morceaux(m, mieux.x + l / 2 - ls[i] / 2, y + hs[i] / 2 + (m.some(o => o.v) && !m.some(o => o.c) ? px * 0.12 : 0), px, coul); y += hs[i]; });
}

// ══════════════════════════════════════════════════════════════════════
//  Fond : grille, axes, décors
// ══════════════════════════════════════════════════════════════════════

function dessineRepere() {
  const e = sim.vue.e, pas = [1, 2, 5, 10, 20, 50].find(p => p * e >= 24) || 100;
  const a = versPlan({ x: 0, y: H }), b = versPlan({ x: L, y: 0 }), px = taille() * 0.72;
  ctx.lineWidth = 1;
  if (sim.aff.grille) {
    ctx.strokeStyle = '#ddd5c6';
    ctx.beginPath();
    for (let x = Math.ceil(a.x / pas) * pas; x <= b.x; x += pas) { ctx.moveTo(X(x), 0); ctx.lineTo(X(x), H); }
    for (let y = Math.ceil(a.y / pas) * pas; y <= b.y; y += pas) { ctx.moveTo(0, Y(y)); ctx.lineTo(L, Y(y)); }
    ctx.stroke();
  }
  if (planTest && planTest.sansAxes) return;
  const gris = '#6a7784', x0 = X(0), y0 = Y(0);
  if (y0 > -20 && y0 < H + 20) fleche(0, y0, L - 6, y0, gris, 1.8);
  if (x0 > -20 && x0 < L + 20) fleche(x0, H, x0, 6, gris, 1.8);
  // Graduations : le long des axes, ou au bord du plan quand l'axe est hors de la vue
  const yg = Math.max(2, Math.min(H - px * 1.6, y0)), xg = Math.max(px * 2, Math.min(L - 4, x0)), g = pas * e < px * 2.2 ? pas * 2 : pas;
  const chiffres = !(planTest && planTest.sansNombres);
  const nb = v => (v < 0 ? MOINS : '') + Math.abs(v);
  for (let x = Math.ceil(a.x / g) * g; x <= b.x; x += g) if (chiffres && x && X(x) < L - 34 && X(x) > 14) {
    ligne(X(x), yg - 4, X(x), yg + 4, gris, 1.5); texte(nb(x), X(x), yg + px * 0.95, gris, px, { gras: false });
  }
  for (let y = Math.ceil(a.y / g) * g; y <= b.y; y += g) if (chiffres && y && Y(y) > 26) {
    ligne(xg - 4, Y(y), xg + 4, Y(y), gris, 1.5); texte(nb(y), xg - 8, Y(y), gris, px, { gras: false, align: 'right' });
  }
  texte('O', x0 - px * 0.8, y0 + px * 0.95, gris, px * 1.1);
  texte('x', L - 14, yg - px * 1.1, gris, px * 1.25, { italique: true });
  texte('y', xg + px * 1.2, px * 0.85, gris, px * 1.25, { italique: true });
  BASE.filter(b => baseVisible(b.id)).forEach(({ x, y, nom: n }) => {
    flecheP(0, 0, x, y, '#2c3e50', epaisseur() * 0.85);
    const p = taille() * 0.95;
    morceaux([{ v: n }], X(x / 2) - (y ? p * 0.75 : p * 0.15), Y(y / 2) + (x ? p * 0.95 : 0), p, '#2c3e50');
  });
}

// Dessins de fond des questions du mode test
const DECORS = {
  // Objet du mode test, sur lequel s'exercent des forces
  objet() {
    ctx.fillStyle = '#d8ccb6'; ctx.strokeStyle = '#a89c88'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(X(0), Y(0), sim.vue.e * 0.6, 0, 7); ctx.fill(); ctx.stroke();
  }
};

// Point marqué d'une croix ; (sx, sy) : côté du nom
function pointNomme(nom, x, y, sx, sy, coul) {
  const p = taille() * 0.95, c = 5;
  coul = coul || '#2c3e50';
  ligne(X(x) - c, Y(y) - c, X(x) + c, Y(y) + c, coul, 2.4); ligne(X(x) - c, Y(y) + c, X(x) + c, Y(y) - c, coul, 2.4);
  const align = sx < 0 ? 'right' : 'left';
  texte(nom, X(x) + (sx || 1) * 9, Y(y) - (sy || 1) * p * 0.85, coul, p, { align: align, evite: true });
}

// ══════════════════════════════════════════════════════════════════════
//  Vecteurs
// ══════════════════════════════════════════════════════════════════════

function dessineVecteur(v, fraction) {
  const f = fraction === undefined ? 1 : fraction, ep = epaisseur(), choisi = v.id === sim.sel;
  if (f <= 0) return;
  if (estNul(v)) {                     // vecteur nul : un point
    ctx.fillStyle = v.coul; ctx.beginPath(); ctx.arc(X(v.ox), Y(v.oy), ep * 1.6, 0, 7); ctx.fill();
    return;
  }
  if (choisi) ligne(X(v.ox), Y(v.oy), X(v.ox + v.x * f), Y(v.oy + v.y * f), alpha(v.coul, 0.2), ep * 4.2);
  flecheP(v.ox, v.oy, v.x * f, v.y * f, v.copie ? copie(v.coul) : v.coul, ep);
  if (v.copie) return;
  ctx.fillStyle = v.coul; ctx.beginPath(); ctx.arc(X(v.ox), Y(v.oy), ep * 0.95, 0, 7); ctx.fill();
  // Poignée : la pointe se tire (vecteur libre)
  if (!v.termes && !v.fixe && f === 1) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = v.coul; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(X(v.ox + v.x), Y(v.oy + v.y), ep * (choisi ? 1.2 : 0.9), 0, 7); ctx.fill(); ctx.stroke();
  }
}

function etiquetteVecteur(v) {
  if (!v.nom) return;                  // brouillon sans nom
  const l1 = (v.inverse ? [{ t: MOINS }] : []).concat({ v: v.nom }), a = sim.aff, muet = !!planTest;
  if (a.coord && !muet) l1.push({ c: [fmt(v.x), fmt(v.y)] });
  const lignes = [l1];
  if (muet && v.reponse && planTest.libre && planTest.echelle && planTest.tracer) lignes.push([{ t: trad('{n} carreaux', { n: fmt(+norme(v).toFixed(1)) }) }]);
  if (a.norme && !muet) lignes.push([{ t: '‖' }, { v: v.nom }, { t: '‖ ' + egal(norme(v)) }]);
  etiquette(lignes, X(v.ox), Y(v.oy), X(v.ox + v.x), Y(v.oy + v.y), v.coul, taille());
}

// Composantes : projection du vecteur sur les directions des axes
function dessineComposantes(v) {
  // Test avec une échelle : en newtons, pas en carreaux
  const e = planTest && planTest.echelle, val = n => e ? fmt(n * e.k) + ' ' + e.u : fmt(n);
  const c = alpha(v.coul, 0.85), p = taille() * 0.85;
  const x1 = X(v.ox), y1 = Y(v.oy), x2 = X(v.ox + v.x), y2 = Y(v.oy + v.y);
  if (net(v.x) && net(v.y)) {
    ligne(x1, y1, x2, y1, c, 2, [6, 5]); ligne(x2, y1, x2, y2, c, 2, [6, 5]);
    texte(val(v.x), (x1 + x2) / 2, y1 + (v.y > 0 ? 1 : -1) * p * 0.8, v.coul, p, { evite: true });
    texte(val(v.y), x2 + (v.x > 0 ? 1 : -1) * 7, (y1 + y2) / 2, v.coul, p, { align: v.x > 0 ? 'left' : 'right', evite: true });
  }
}

// Arc de l'angle a1 à l'angle a1 + d (radians, sens trigonométrique)
function arc(x, y, r, a1, d, coul, txt) {
  ctx.save();
  ctx.strokeStyle = coul; ctx.lineWidth = 2.2;
  ctx.fillStyle = alpha(coul, 0.13);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, -a1, -(a1 + d), d > 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, -a1, -(a1 + d), d > 0); ctx.stroke();
  ctx.restore();
  if (txt) {
    const p = taille() * 0.8, m = a1 + d / 2, cx = Math.cos(m);
    texte(txt, x + (r + 8) * cx, y - (r + p * 0.8) * Math.sin(m), coul, p, { align: cx > 0.25 ? 'left' : cx < -0.25 ? 'right' : 'center', evite: true });
  }
}

function dessineAngle(v) {
  if (estNul(v)) return;
  const r = Math.min(taille() * 2.1, norme(v) * sim.vue.e * 0.6), x = X(v.ox), y = Y(v.oy);
  ligne(x, y, x + r * 1.7, y, alpha(v.coul, 0.6), 1.4);
  arc(x, y, r, 0, angleDeg(v) * Math.PI / 180, v.coul, fmt(+angleDeg(v).toFixed(1)) + '°');
}

// ══════════════════════════════════════════════════════════════════════
//  Constructions d'un vecteur calculé
//  Un geste à la fois, dans l'ordre de la formule. Pour chaque terme :
//  1. multiplier, sur place : l'origine est fixe et seule la pointe bouge ;
//     un coefficient négatif la fait passer par zéro, sur la même droite ;
//  2. déplacer, sans tourner ni changer de taille, au bout du précédent.
//  Puis le résultat est tracé. Les gestes inutiles sont sautés.
// ══════════════════════════════════════════════════════════════════════

const lisse = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const DUREE_GESTE = 0.9, PAUSE = 0.4;  // s

// Déroulé : { termes: [{ k, u, x, y, debut, mult, depl }…], resultat, duree }.
// (x, y) : place finale de l'origine ; mult, depl : dates de début, ou null.
function deroule(v) {
  let t = 0, x = v.ox, y = v.oy;
  const geste = utile => { if (!utile) return null; const d = t; t += DUREE_GESTE + PAUSE; return d; };
  const termes = v.termes.filter(o => o.k).map(o => {
    const u = vec(o.id), e = { k: o.k, u: u, x: x, y: y, debut: t };
    e.mult = geste(o.k !== 1);
    e.depl = geste(Math.hypot(x - u.ox, y - u.oy) > 1e-6);
    e.fin = t;
    x += o.k * u.x; y += o.k * u.y;
    return e;
  });
  return { termes: termes, resultat: t, duree: t + DUREE_GESTE };
}
// Rang du terme en cours, -1 pendant le tracé du résultat
function termeEnCours(v, p) { const d = deroule(v); return d.termes.findIndex(e => e.fin > e.debut && p * d.duree < e.fin); }

function dessineConstruction(v, p, nommee) {
  const d = deroule(v), t = p * d.duree, ep = epaisseur();
  const avance = debut => debut === null ? 1 : lisse((t - debut) / DUREE_GESTE);
  d.termes.forEach(e => {
    const u = e.u;
    if (t < e.debut) return;
    // Déjà dessiné à cette place : pas de copie
    if (e.mult === null && e.depl === null && (u.id > 0 || baseVisible(u.id))) return;
    const f = 1 + (e.k - 1) * avance(e.mult), m = avance(e.depl);
    const x = u.ox + (e.x - u.ox) * m, y = u.oy + (e.y - u.oy) * m;
    flecheP(x, y, f * u.x, f * u.y, copie(u.coul), ep);
    const seg = [X(x), Y(y), X(x + f * u.x), Y(y + f * u.y)];
    // Nommée dès que le coefficient se voit ; avant, elle est sur le vecteur lui-même
    const vue = e.mult !== null ? (e.k < 0 ? f < 0 : avance(e.mult) > 0.5) : e.depl === null || m > 0;
    if (nommee && vue) etiquettesDiff.push(() => etiquette([(coefTxt(e.k) ? [{ t: coefTxt(e.k) }] : []).concat({ v: u.nom })], ...seg, u.coul, taille() * 0.9));
    if (t >= e.fin) obstacles.push(seg);
  });
  return lisse((t - d.resultat) / DUREE_GESTE);
}

// ══════════════════════════════════════════════════════════════════════
//  Sections Comparer et Décomposer
// ══════════════════════════════════════════════════════════════════════

let etiquettesDiff = [];               // étiquettes dessinées après toutes les flèches

function dessineDecomposition(w, u, v) {
  const d = decompose(w, u, v);
  if (!d) return;
  const ep = epaisseur(), a = { x: d.a * u.x, y: d.a * u.y }, b = { x: d.b * v.x, y: d.b * v.y };
  if (Math.abs(d.a) > 1e-9 && Math.abs(d.b) > 1e-9) {
    flecheP(w.ox + a.x, w.oy + a.y, b.x, b.y, copie(v.coul), ep);
    flecheP(w.ox + b.x, w.oy + b.y, a.x, a.y, copie(u.coul), ep);
  }
  [[a, d.a, u], [b, d.b, v]].forEach(([p, k, r]) => {
    if (Math.abs(k) < 1e-9 || (k === 1 && r.ox === w.ox && r.oy === w.oy)) return;     // nul, ou déjà dessiné là
    flecheP(w.ox, w.oy, p.x, p.y, copie(r.coul), ep);
    const seg = [X(w.ox), Y(w.oy), X(w.ox + p.x), Y(w.oy + p.y)];
    obstacles.push(seg);
    etiquettesDiff.push(() => etiquette([(coefTxt(k) ? [{ t: coefTxt(k) }] : []).concat({ v: r.nom })], ...seg, r.coul, taille() * 0.9));
  });
}

// v est ramené à l'origine de u, puis projeté sur sa direction
function dessineScalaire(u, v) {
  if (estNul(u) || estNul(v)) return;
  const nu = norme(u), k = scalaire(u, v) / (nu * nu), hx = u.ox + k * u.x, hy = u.oy + k * u.y, e = sim.vue.e;
  const vert = '#2a8a50', rouge = '#c03010', coul = k > 0 ? vert : rouge;
  const m = Math.max(nu, Math.abs(k) * nu, 1) * 1.15 / nu, m0 = Math.min(0, k * 1.1) - 0.15;
  ligne(X(u.ox + m0 * u.x), Y(u.oy + m0 * u.y), X(u.ox + m * u.x), Y(u.oy + m * u.y), alpha(u.coul, 0.45), 1.5);
  if (v.ox !== u.ox || v.oy !== u.oy) flecheP(u.ox, u.oy, v.x, v.y, copie(v.coul), epaisseur());
  if (Math.abs(k) > 1e-9) ligne(X(u.ox), Y(u.oy), X(hx), Y(hy), alpha(coul, 0.4), epaisseur() * 3);
  // Projection de v et angle droit au pied
  ligne(X(u.ox + v.x), Y(u.oy + v.y), X(hx), Y(hy), alpha(v.coul, 0.8), 2, [6, 5]);
  if (!sontColineaires(u, v) && Math.abs(k) > 1e-9) {
    const s = (k > 0 ? -1 : 1) * 10 / e / nu, dx = u.ox + v.x - hx, dy = u.oy + v.y - hy, l = Math.hypot(dx, dy), t = 10 / e / l;
    ctx.strokeStyle = alpha(v.coul, 0.8); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(X(hx + s * u.x), Y(hy + s * u.y)); ctx.lineTo(X(hx + s * u.x + t * dx), Y(hy + s * u.y + t * dy)); ctx.lineTo(X(hx + t * dx), Y(hy + t * dy)); ctx.stroke();
  }
  const a1 = Math.atan2(u.y, u.x);
  let d = Math.atan2(v.y, v.x) - a1;
  if (d > Math.PI) d -= 2 * Math.PI; else if (d <= -Math.PI) d += 2 * Math.PI;
  const r = Math.min(taille() * 1.9, Math.min(nu, norme(v)) * e * 0.6);
  if (Math.abs(d) > 1e-6) arc(X(u.ox), Y(u.oy), r, a1, d, '#5a6a78', fmt(+(Math.abs(d) * 180 / Math.PI).toFixed(1)) + '°');
}

// ══════════════════════════════════════════════════════════════════════
//  Dessin complet
// ══════════════════════════════════════════════════════════════════════

function dessine() {
  ctx.clearRect(0, 0, L, H);
  boites = bulle.visible && !bulle.aPlacer ? [bulle.boite] : []; obstacles = []; etiquettesDiff = [];
  if (planTest && planTest.decor) DECORS[planTest.decor]();
  dessineRepere();
  if (planTest && planTest.courbe) {
    ctx.strokeStyle = '#b3a68f'; ctx.lineWidth = 2.5;
    ctx.beginPath(); planTest.courbe.forEach(p => ctx.lineTo(X(p.x), Y(p.y))); ctx.stroke();
  }
  if (planTest && planTest.droite) {   // droite de la correction, prolongée des deux côtés
    const [a, b] = planTest.droite, x = (b.x - a.x) * 0.35, y = (b.y - a.y) * 0.35;
    ligne(X(a.x - x), Y(a.y - y), X(b.x + x), Y(b.y + y), VERT, 1.6);
  }
  if (planTest && planTest.echelle) texte(textEchelle(planTest.echelle), L - 12, H - taille() * 0.8, '#5a6a78', taille() * 0.85, { align: 'right', evite: true });
  sim.vecteurs.forEach(v => obstacles.push([X(v.ox), Y(v.oy), X(v.ox + v.x), Y(v.oy + v.y)]));

  if (!planTest) {
    const c = Object.fromEntries(Object.entries(sim.choix).map(([n, id]) => [n, vec(id)]));
    if (sim.comparer && c.a && c.b) dessineScalaire(c.a, c.b);
    if (sim.decomposer && c.u && c.v && c.w) dessineDecomposition(c.w, c.u, c.v);
    if (sim.aff.comp) sim.vecteurs.forEach(dessineComposantes);
    if (sim.aff.angle) sim.vecteurs.forEach(dessineAngle);
  }
  if (planTest) {
    if (planTest.composantes) sim.vecteurs.filter(v => typeof planTest.composantes === 'string' ? v.nom === planTest.composantes : !v.reponse || sim.vecteurs.length === 1).forEach(dessineComposantes);
    (planTest.arcs || []).forEach(o => {
      ligne(X(o.x), Y(o.y), X(o.x) + taille() * 3.6 * Math.cos(o.a), Y(o.y) - taille() * 3.6 * Math.sin(o.a), '#5a6a78', 1.4);
      arc(X(o.x), Y(o.y), taille() * 2.1, o.a, o.d, '#5a6a78', o.txt);
    });
  }
  // Constructions : seules les copies du vecteur sélectionné sont nommées
  const fins = {};                     // avancement du tracé de chaque résultat
  construits().forEach(v => {
    fins[v.id] = dessineConstruction(v, sim.cons && sim.cons.id === v.id ? sim.cons.p : 1, !!planTest || v.id === sim.sel);
  });
  const fin = v => v.id in fins ? fins[v.id] : 1;
  sim.vecteurs.forEach(v => { if (v.id !== sim.sel) dessineVecteur(v, fin(v)); });
  const s = vec(sim.sel);
  if (s) dessineVecteur(s, fin(s));

  if (planTest) (planTest.points || []).forEach(p => pointNomme(p.nom, p.x, p.y, p.sx, p.sy));
  if (sim.aff.points && s && !planTest) {
    const dx = s.x >= 0 ? 1 : -1, dy = s.y >= 0 ? 1 : -1;
    pointNomme(pointTxt('A', s.ox, s.oy), s.ox, s.oy, -dx, -dy, s.coul);
    pointNomme(pointTxt('B', s.ox + s.x, s.oy + s.y), s.ox + s.x, s.oy + s.y, dx, dy, s.coul);
  }
  sim.vecteurs.forEach(v => { if (fin(v) === 1) etiquetteVecteur(v); });
  etiquettesDiff.forEach(f => f());

  if (bulle.visible && bulle.aPlacer) placeBulle();
}

// ══════════════════════════════════════════════════════════════════════
//  Gestes
//  Pointe : modifier. Corps : déplacer. Vide : déplacer la vue, ou tracer
//  après « + Vecteur » (et dans les questions de tracé du mode test). Clic
//  droit ou molette enfoncée : toujours la vue. Deux doigts : zoomer.
// ══════════════════════════════════════════════════════════════════════

const pointeurs = new Map();
let geste = null;

function posSouris(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

function distSegment(p, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1, d2 = dx * dx + dy * dy;
  const t = d2 ? Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / d2)) : 0;
  return Math.hypot(p.x - x1 - t * dx, p.y - y1 - t * dy);
}

// Vecteur sous le pointeur : { v, ou: 'pointe' | 'corps' }. Le vecteur
// sélectionné passe devant, puis les plus récents.
function sousPointeur(p, tactile) {
  const rp = tactile ? 26 : 16, rc = tactile ? 20 : 11;
  const liste = sim.vecteurs.filter(v => !v.ancre).reverse().sort((a, b) => (b.id === sim.sel) - (a.id === sim.sel));
  let mieux = null;
  liste.forEach(v => {
    if (v.termes || v.fixe) return;
    const l = norme(v) * sim.vue.e, d = Math.hypot(p.x - X(v.ox + v.x), p.y - Y(v.oy + v.y));
    // Vecteur court : la moitié de sa longueur reste disponible pour le déplacer
    if (d < Math.min(rp, Math.max(8, l / 2)) && (!mieux || d < mieux.d - 3)) mieux = { v: v, ou: 'pointe', d: d };
  });
  if (mieux) return mieux;
  liste.forEach(v => {
    // Tracé attendu : partir du bout d'un vecteur donné trace, au lieu de le déplacer
    if (planTest && planTest.tracer && v.fixe && Math.min(Math.hypot(p.x - X(v.ox), p.y - Y(v.oy)), Math.hypot(p.x - X(v.ox + v.x), p.y - Y(v.oy + v.y))) < rc + 4) return;
    const d = distSegment(p, X(v.ox), Y(v.oy), X(v.ox + v.x), Y(v.oy + v.y));
    if (d < rc && (!mieux || d < mieux.d - 3)) mieux = { v: v, ou: 'corps', d: d };
  });
  return mieux;
}

// Aimantation : bouts des autres vecteurs, puis nœuds de la grille. Sans
// aimantation : au dixième.
function aimante(p, sauf) {
  if (!sim.aff.aimant && !planTest) return { x: net(Math.round(p.x * 10) / 10), y: net(Math.round(p.y * 10) / 10) };
  let mieux = null, dm = 13 / sim.vue.e;
  const essaie = (x, y) => { const d = Math.hypot(p.x - x, p.y - y); if (d < dm) { dm = d; mieux = { x: net(x), y: net(y) }; } };
  sim.vecteurs.forEach(v => { if (v !== sauf) { essaie(v.ox, v.oy); essaie(v.ox + v.x, v.oy + v.y); } });
  if (planTest && planTest.libre) {
    planTest.points.forEach(o => essaie(o.x, o.y));
    return mieux || { x: net(+p.x.toFixed(2)), y: net(+p.y.toFixed(2)) };
  }
  return mieux || { x: Math.round(p.x) || 0, y: Math.round(p.y) || 0 };
}

const peutTracer = () => planTest ? planTest.tracer : sim.trace;

canvas.addEventListener('pointerdown', e => {
  const p = posSouris(e);
  pointeurs.set(e.pointerId, p);
  canvas.setPointerCapture(e.pointerId);
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  if (pointeurs.size === 2) {          // deux doigts : le geste en cours est abandonné
    if (geste && geste.avant && geste.bouge) { restaure(geste.avant); quandChange(true); }
    const [a, b] = [...pointeurs.values()];
    geste = { type: 'pince', d: Math.hypot(a.x - b.x, a.y - b.y), m: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    return;
  }
  if (pointeurs.size > 2) return;
  const avant = photo();
  if (e.button) { geste = { type: 'vue', p: p, x: sim.vue.x, y: sim.vue.y }; majCurseur(p); return; }
  // Après « + Vecteur », on peut partir de n'importe où, même d'un vecteur
  const c = !planTest && sim.trace ? null : sousPointeur(p, e.pointerType === 'touch'), q = versPlan(p);
  if (c) {
    if (sim.sel !== c.v.id) { sim.sel = c.v.id; quandSelection(); }
    // Test : un vecteur donné reste en place, le glisser en donne une copie
    if (planTest && c.v.fixe && !c.v.copie) geste = { type: 'copie', id: c.v.id, p: p, dx: c.v.ox - q.x, dy: c.v.oy - q.y, avant: avant };
    else geste = { type: c.ou, id: c.v.id, p: p, dx: c.v.ox - q.x, dy: c.v.oy - q.y, avant: avant };
  } else {
    geste = peutTracer() ? { type: 'vide', p: p, o: aimante(q), avant: avant } : { type: 'vue', fond: true, p: p, x: sim.vue.x, y: sim.vue.y };
  }
  majCurseur(p); requestDraw();
});

canvas.addEventListener('pointermove', e => {
  const p = posSouris(e);
  if (!pointeurs.has(e.pointerId)) { majCurseur(p, e.pointerType === 'touch'); return; }
  pointeurs.set(e.pointerId, p);
  if (!geste) return;
  if (geste.type === 'pince') {
    if (pointeurs.size < 2) return;    // un doigt levé, l'autre encore posé
    const [a, b] = [...pointeurs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    sim.vue.x -= (m.x - geste.m.x) / sim.vue.e; sim.vue.y += (m.y - geste.m.y) / sim.vue.e;
    zoome(d / (geste.d || 1), m);
    geste.d = d; geste.m = m;
    return;
  }
  if (geste.type === 'vue') {
    if (!geste.bouge && Math.hypot(p.x - geste.p.x, p.y - geste.p.y) < 5) return;
    if (!geste.bouge) { geste.bouge = true; cacheBulle(); }
    sim.vue.x = geste.x - (p.x - geste.p.x) / sim.vue.e; sim.vue.y = geste.y + (p.y - geste.p.y) / sim.vue.e;
    requestDraw(); return;
  }
  if (!geste.bouge && Math.hypot(p.x - geste.p.x, p.y - geste.p.y) < 5) return;
  const q = versPlan(p);
  if (geste.type === 'vide') {
    // Mode test : un nouveau tracé remplace le précédent
    if (planTest) { const r = sim.vecteurs.find(v => v.reponse); if (r) supprime(r.id); }
    const v = ajoute({ ox: geste.o.x, oy: geste.o.y });
    if (!v) { messagePlan(trad('Le plan contient déjà {n} vecteurs. En supprimer un pour continuer.', { n: nbMax() })); geste = null; sim.trace = false; quandChange(true); return; }
    sim.trace = false;
    if (planTest) planTest.quandTrace(v);
    sim.sel = v.id;
    geste = { type: 'pointe', id: v.id, p: geste.p, avant: geste.avant, bouge: true, neuf: true };
    quandChange(true);
  }
  if (geste.type === 'copie') {
    const s = vec(geste.id), vieille = sim.vecteurs.find(v => v.copie === s.id);
    if (vieille) supprime(vieille.id);
    const v = ajoute({ x: s.x, y: s.y, ox: s.ox, oy: s.oy, coul: s.coul });
    if (!v) { geste = null; return; }
    Object.assign(v, { nom: s.nom, copie: s.id, fixe: true });
    sim.sel = v.id;
    geste.type = 'corps'; geste.id = v.id;
  }
  if (!geste.bouge || geste.neuf) cacheBulle();
  geste.bouge = true;
  const v = vec(geste.id);
  if (!v) { geste = null; return; }
  if (geste.type === 'pointe') {
    const a = aimante(q, v), x = net(a.x - v.ox), y = net(a.y - v.oy);
    if (x === v.x && y === v.y) return;
    v.x = x; v.y = y;
  } else {
    const o = aimante({ x: q.x + geste.dx, y: q.y + geste.dy }, v);
    if (o.x === v.ox && o.y === v.oy) return;
    v.ox = o.x; v.oy = o.y;
  }
  recalcule(); quandChange();
});

function finGeste(e) {
  pointeurs.delete(e.pointerId);
  const g = geste;
  if (!g) return;
  if (g.type === 'pince') { if (pointeurs.size === 0) geste = null; return; }
  geste = null;
  // Clic sans glisser dans le vide : plus rien n'est sélectionné
  if (g.fond && !g.bouge && sim.sel !== null) { sim.sel = null; quandSelection(); }
  const v = g.id && vec(g.id);
  if (v && g.neuf && estNul(v)) { supprime(v.id); sim.trace = !planTest; quandChange(true); }     // tracé sans longueur
  else if (v && g.bouge) { if (!planTest) memorise(g.avant); quandChange(true); }
  else if (v && v.termes && !planTest && Math.hypot(g.p.x - X(v.ox + v.x), g.p.y - Y(v.oy + v.y)) < 18) {
    messagePlan(trad('Ce vecteur est calculé : modifier ses coefficients dans sa bulle.'));
  }
  montreBulle();
  majCurseur(posSouris(e)); requestDraw();
}
canvas.addEventListener('pointerup', finGeste);
canvas.addEventListener('pointercancel', finGeste);
// Test : double-clic sur une copie, son sens s'inverse (origine gardée)
canvas.addEventListener('dblclick', e => {
  const c = planTest && planTest.copies && sousPointeur(posSouris(e));
  if (!c || !c.v.copie) return;
  Object.assign(c.v, { x: net(-c.v.x), y: net(-c.v.y), inverse: !c.v.inverse });
  requestDraw();
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const pas = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
  zoome(Math.exp(-Math.max(-150, Math.min(150, pas)) * 0.0015), posSouris(e));
  montreBulle();
}, { passive: false });

function majCurseur(p, tactile) {
  let c = peutTracer() ? 'crosshair' : 'grab';
  if (geste) c = geste.type === 'corps' ? 'move' : geste.type === 'vue' ? 'grabbing' : 'crosshair';
  else if (planTest || !sim.trace) { const s = sousPointeur(p, tactile); if (s) c = s.ou === 'pointe' ? 'pointer' : 'move'; }
  canvas.style.cursor = c;
}

// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  scene.js — Dessin : ciel, Terre, montagne, canon, trajectoires, vecteurs
//  Dépend de sim.js.
// ══════════════════════════════════════════════════════════════════════

'use strict';

var COUL_TIR = '#ffd84a';
// Tirs précédents : teintes claires, lisibles sur l'espace comme sur le ciel
var COUL_ANCIENS = ['#8cd0ff', '#ffa98c', '#a5ecb4', '#e0b8ff', '#ffc0dc', '#d8e890'];
// Vecteurs : mêmes couleurs que les pastilles du panneau (css/style.css)
var COUL_V = '#ff6a5e', COUL_A = '#5fe08c', COUL_F = '#cf9cff';

// Longueurs des vecteurs (px par unité, avant le facteur d'échelle du texte)
var PX_V = 15;            // par km/s
var PX_A = 7500;          // par km/s² : 74 px à la surface
var PX_F = 12500;         // même direction que a : plus longue et plus épaisse

var _terre = new Image();
var _terrePrete = false;
_terre.onload = function () { _terrePrete = true; requestDraw(); };
// Adresse prise sur celle du script : la page anglaise est dans un autre dossier
_terre.src = new URL('../terre.png', document.currentScript.src).href;

// Étoiles : positions fixes, en fraction de la zone
var _etoiles = (function () {
  var g = 7, liste = [];
  function alea() { g = (g * 16807) % 2147483647; return g / 2147483647; }
  for (var i = 0; i < 170; i++) liste.push({ x: alea(), y: alea(), r: 0.5 + 0.9 * alea(), a: 0.3 + 0.6 * alea() });
  return liste;
})();

function echelleTexte(W, H) { return Math.max(0.85, Math.min(1.7, Math.sqrt(W * H) / 700)); }

// km → px
function _px(v, x) { return v.xc + x * v.s; }
function _py(v, y) { return v.yPied - (y - R_TERRE) * v.s; }

// ── Ciel : bleu près du sol, noir au-delà de l'atmosphère ──────────────
function dessineCiel(ctx, v) {
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, v.W, v.H);
  ctx.fillStyle = '#ffffff';
  _etoiles.forEach(function (e) {
    ctx.globalAlpha = e.a;
    ctx.beginPath(); ctx.arc(e.x * v.W, e.y * v.H, e.r, 0, 2 * Math.PI); ctx.fill();
  });
  ctx.globalAlpha = 1;

  var ep = 160, yc = _py(v, 0), g;      // épaisseur du dégradé (km)
  var rs = R_TERRE * v.s;
  // Rayon immense en vue serrée : la courbure ne se voit plus, un dégradé
  // vertical évite les imprécisions du dégradé circulaire
  if (rs > 20000) g = ctx.createLinearGradient(0, v.yPied, 0, v.yPied - ep * v.s);
  else g = ctx.createRadialGradient(v.xc, yc, rs, v.xc, yc, rs + ep * v.s);
  g.addColorStop(0,    'rgba(120,180,232,1)');
  g.addColorStop(0.12, 'rgba(82,146,212,0.95)');
  g.addColorStop(0.45, 'rgba(44,92,166,0.6)');
  g.addColorStop(1,    'rgba(20,40,96,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, v.W, v.H);
}

// Contour visible du sol, de gauche à droite, en ligne brisée : un arc de
// rayon immense serait mal tracé en vue serrée.
function _traceSol(ctx, v, prof) {
  var r = R_TERRE - prof;
  var m = (v.W / 2 + 20) / (r * v.s) * 1.6, n = 240;
  if (m > 1.4) m = Math.PI;                       // Terre assez petite : cercle entier
  ctx.beginPath();
  for (var i = 0; i <= n; i++) {
    var th = -m + 2 * m * i / n;
    ctx.lineTo(_px(v, r * Math.sin(th)), _py(v, r * Math.cos(th)));
  }
  if (m < Math.PI) { ctx.lineTo(v.W + 40, v.H + 40); ctx.lineTo(-40, v.H + 40); }
  ctx.closePath();
}

// ── Terre : carte vue de loin, terrain en coupe vu de près ─────────────
function dessineTerre(ctx, v) {
  _traceSol(ctx, v, 0);
  ctx.fillStyle = '#6fa544';
  ctx.fill();
  var loin = 1 - _lisse((v.d - 1.2) / 3);         // 1 : carte, 0 : terrain
  if (loin < 1) {
    ctx.globalAlpha = 1 - loin;
    [[7, '#8a6a48'], [38, '#75583b'], [90, '#614830']].forEach(function (c) {
      _traceSol(ctx, v, c[0] / v.s); ctx.fillStyle = c[1]; ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  if (loin > 0) {
    var r = R_TERRE * v.s, yc = _py(v, 0);
    ctx.save();
    ctx.globalAlpha = loin;
    ctx.beginPath(); ctx.arc(v.xc, yc, r, 0, 2 * Math.PI);
    if (_terrePrete) {
      ctx.clip();
      var q = 1.045 * r;           // contour noir de l'image hors du disque
      ctx.drawImage(_terre, v.xc - q, yc - q, 2 * q, 2 * q);
    } else { ctx.fillStyle = '#2a7fd0'; ctx.fill(); }
    ctx.restore();
  }
}

// ── Montagne : à la même échelle que la Terre ──────────────────────────
function _traceMontagne(ctx, v, zBas) {
  var H = sim.H, n = 60, i, z, th;
  ctx.beginPath();
  for (i = 0; i <= 2 * n; i++) {
    var cote = i <= n ? -1 : 1;
    var u = i <= n ? i / n : (2 * n - i) / n;
    z = zBas + (H - zBas) * u;
    th = cote * demiLargeur(z, H) / R_TERRE;
    ctx.lineTo(_px(v, (R_TERRE + z) * Math.sin(th)), _py(v, (R_TERRE + z) * Math.cos(th)));
  }
  ctx.closePath();
}

function dessineMontagne(ctx, v) {
  var H = sim.H;
  if (H * v.s < 0.5) return;
  var yS = _py(v, R_TERRE + H), demi = demiBase(H) * v.s;
  var g = ctx.createLinearGradient(v.xc - demi * 0.5, 0, v.xc + demi * 0.5, 0);
  g.addColorStop(0, '#b0a08c'); g.addColorStop(0.5, '#93826e'); g.addColorStop(0.56, '#74655a'); g.addColorStop(1, '#63564e');
  _traceMontagne(ctx, v, 0);
  ctx.fillStyle = g; ctx.fill();
  if (H * v.s > 14) {                              // neige au sommet
    _traceMontagne(ctx, v, H * 0.72);
    g = ctx.createLinearGradient(v.xc - demi * 0.15, 0, v.xc + demi * 0.15, 0);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#f0f4f8'); g.addColorStop(0.6, '#cdd8e4'); g.addColorStop(1, '#bccadb');
    ctx.fillStyle = g; ctx.fill();
  }
  _traceMontagne(ctx, v, 0);
  ctx.strokeStyle = 'rgba(40,32,26,0.55)'; ctx.lineWidth = 1; ctx.stroke();
}

// ── Canon : taille en pixels, il serait invisible à l'échelle ──────────
function tailleCanon(v) { return (11 + 31 * _lisse(Math.log(v.d / 0.5) / Math.log(24))) * echelleTexte(v.W, v.H); }

function dessineCanon(ctx, v) {
  var L = tailleCanon(v), e = L * 0.17;
  ctx.save();
  ctx.translate(v.xc, _py(v, R_TERRE + sim.H));
  ctx.save();
  ctx.rotate(-sim.alpha * Math.PI / 180);
  ctx.beginPath();                                  // fût
  ctx.moveTo(-L * 0.3, -e * 1.25); ctx.lineTo(L * 0.78, -e * 0.85);
  ctx.lineTo(L * 0.78, e * 0.85); ctx.lineTo(-L * 0.3, e * 1.25);
  ctx.arc(-L * 0.3, 0, e * 1.25, Math.PI / 2, 3 * Math.PI / 2);
  ctx.closePath();
  ctx.fillStyle = '#39424d'; ctx.fill();
  ctx.strokeStyle = '#dfe6ec'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#566270';
  ctx.fillRect(L * 0.68, -e * 1.1, L * 0.12, e * 2.2);   // bouche
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, e * 0.9, L * 0.2, 0, 2 * Math.PI);   // roue
  ctx.fillStyle = '#8a5a30'; ctx.fill();
  ctx.strokeStyle = '#3c2512'; ctx.lineWidth = Math.max(1, L * 0.045); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, e * 0.9, L * 0.05, 0, 2 * Math.PI); ctx.fillStyle = '#3c2512'; ctx.fill();
  ctx.restore();
}

// ── Trajectoires ───────────────────────────────────────────────────────
function dessineTrajectoire(ctx, v, tir, t, couleur, ep) {
  if (!(t > 0)) return;
  var i, n = tir.T.length, fin;
  ctx.beginPath();
  if (tir.type === 'orbite' && t >= tir.periode) {
    for (i = 0; i < n; i++) ctx.lineTo(_px(v, tir.X[i]), _py(v, tir.Y[i]));
  } else {
    fin = indiceA(tir, t);
    for (i = 0; i <= fin; i++) ctx.lineTo(_px(v, tir.X[i]), _py(v, tir.Y[i]));
    var e = etatA(tir, t);
    ctx.lineTo(_px(v, e.x), _py(v, e.y));
  }
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(8,14,34,0.45)'; ctx.lineWidth = ep + 2; ctx.stroke();
  ctx.strokeStyle = couleur; ctx.lineWidth = ep; ctx.stroke();
}

// Croix au point de chute
function dessineImpact(ctx, v, tir, t, couleur, k) {
  if (tir.type !== 'sol' || t < tir.tFin) return;
  var n = tir.X.length - 1, x = _px(v, tir.X[n]), y = _py(v, tir.Y[n]), c = 5 * k;
  ctx.beginPath();
  ctx.moveTo(x - c, y - c); ctx.lineTo(x + c, y + c);
  ctx.moveTo(x - c, y + c); ctx.lineTo(x + c, y - c);
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(8,14,34,0.7)'; ctx.lineWidth = 5 * k; ctx.stroke();
  ctx.strokeStyle = couleur; ctx.lineWidth = 2.4 * k; ctx.stroke();
}

function dessineBoulet(ctx, x, y, k) {
  var r = 6 * k, g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#aab4be'); g.addColorStop(1, '#20262d');
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3 * k; ctx.stroke();
}

// ── Vecteurs ───────────────────────────────────────────────────────────
// (dx, dy) en px, y vers le bas. cote : côté du nom par rapport à la flèche.
function dessineVecteur(ctx, x, y, dx, dy, couleur, nom, ep, k, cote) {
  var L = Math.hypot(dx, dy);
  if (L < 3) return;
  var ux = dx / L, uy = dy / L, p = Math.min(L * 0.6, ep * 3.4), xb = x + dx - ux * p, yb = y + dy - uy * p;
  function trace(couleur, plus) {
    ctx.strokeStyle = couleur; ctx.fillStyle = couleur; ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    ctx.lineWidth = ep + plus;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(xb, yb); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(xb - uy * p * 0.55, yb + ux * p * 0.55); ctx.lineTo(xb + uy * p * 0.55, yb - ux * p * 0.55); ctx.closePath();
    ctx.fill();
    if (plus) { ctx.lineWidth = plus; ctx.stroke(); }
  }
  trace('rgba(8,14,34,0.55)', 2.5);
  trace(couleur, 0);
  // Nom, surmonté de sa flèche
  var taille = 20 * k, d = 17 * k;
  var tx = x + dx - uy * d * cote + ux * 4 * k, ty = y + dy + ux * d * cote + uy * 4 * k;
  ctx.font = 'italic 700 ' + taille + 'px Cambria, Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  var l = taille * 0.34, yh = ty - taille * (nom === 'F' ? 0.62 : 0.46);
  function fleche() {
    ctx.beginPath(); ctx.moveTo(tx - l, yh); ctx.lineTo(tx + l, yh);
    ctx.moveTo(tx + l * 0.45, yh - l * 0.38); ctx.lineTo(tx + l, yh); ctx.lineTo(tx + l * 0.45, yh + l * 0.38); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(8,14,34,0.75)'; ctx.lineWidth = 4 * k; ctx.strokeText(nom, tx, ty); fleche();
  ctx.fillStyle = couleur; ctx.fillText(nom, tx, ty);
  ctx.strokeStyle = couleur; ctx.lineWidth = 1.6 * k; fleche();
}

function dessineVecteurs(ctx, x, y, e, k) {
  var g = accel(e.r), ux = -e.x / e.r, uy = e.y / e.r;      // vers le centre de la Terre, à l'écran
  // F et a ont la même direction : F dessous, plus longue et plus épaisse,
  // noms de part et d'autre
  if (sim.vecF) dessineVecteur(ctx, x, y, ux * g * PX_F * k, uy * g * PX_F * k, COUL_F, 'F', 6.5 * k, k, 1);
  if (sim.vecA) dessineVecteur(ctx, x, y, ux * g * PX_A * k, uy * g * PX_A * k, COUL_A, 'a', 3 * k, k, -1);
  if (sim.vecV) dessineVecteur(ctx, x, y, e.vx * PX_V * k, -e.vy * PX_V * k, COUL_V, 'v', 3.4 * k, k, -1);
}

// ══════════════════════════════════════════════════════════════════════
//  Image complète
// ══════════════════════════════════════════════════════════════════════

function drawScene() {
  var cv = document.getElementById('canvas-scene'), ctx = cv.getContext('2d');
  var W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  var v = calculeVue(W, H), k = echelleTexte(W, H), tir = sim.tir;

  dessineCiel(ctx, v);
  dessineTerre(ctx, v);
  dessineMontagne(ctx, v);
  sim.anciens.forEach(function (o) {
    dessineTrajectoire(ctx, v, o.tir, o.t, o.couleur, 2 * k);
    dessineImpact(ctx, v, o.tir, o.t, o.couleur, k * 0.85);
  });
  dessineTrajectoire(ctx, v, tir, sim.t, COUL_TIR, 2.8 * k);
  dessineImpact(ctx, v, tir, sim.t, COUL_TIR, k);

  var e = etatA(tir, sim.t), x = _px(v, e.x), y = _py(v, e.y);
  var auSol = sim.fini && tir.type === 'sol';
  if (sim.t > 0 && !auSol) dessineBoulet(ctx, x, y, k);
  dessineCanon(ctx, v);
  if (!auSol) dessineVecteurs(ctx, x, y, e, k);
}

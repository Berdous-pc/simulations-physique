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

// Point de la scène (km) au centre de l'écran : distance r au centre de la
// Terre et angle phi avec l'axe de la montagne
function _centreVue(v) {
  var x = (v.W / 2 - v.xc) / v.s, y = R_TERRE + (v.yPied - v.H / 2) / v.s;
  return { x: x, y: y, r: Math.hypot(x, y), phi: Math.atan2(x, y) };
}

// ── Ciel : bleu près du sol, noir au-delà de l'atmosphère ──────────────
function dessineCiel(ctx, v) {
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, v.W, v.H);
  ctx.fillStyle = '#ffffff';
  // Vue Boulet : les étoiles défilent un peu, sinon rien ne montrerait le
  // mouvement loin du sol. Bien moins vite que la scène, comme un fond lointain.
  var c = _centreVue(v), f = sim.centre === 'boulet' ? Math.min(v.s * 0.1, 0.03) : 0;
  function boucle(a, n) { return ((a % n) + n) % n; }
  _etoiles.forEach(function (e) {
    ctx.globalAlpha = e.a;
    ctx.beginPath(); ctx.arc(boucle(e.x * v.W - c.x * f, v.W), boucle(e.y * v.H + c.y * f, v.H), e.r, 0, 2 * Math.PI); ctx.fill();
  });
  ctx.globalAlpha = 1;

  var ep = 160, yc = _py(v, 0), g;      // épaisseur du dégradé (km)
  var rs = R_TERRE * v.s;
  // Rayon immense en vue serrée : la courbure ne se voit plus, un dégradé
  // droit, perpendiculaire au sol, évite les imprécisions du dégradé circulaire
  if (rs > 20000) {
    var sx = _px(v, R_TERRE * Math.sin(c.phi)), sy = _py(v, R_TERRE * Math.cos(c.phi));
    g = ctx.createLinearGradient(sx, sy, sx + ep * v.s * Math.sin(c.phi), sy - ep * v.s * Math.cos(c.phi));
  } else g = ctx.createRadialGradient(v.xc, yc, rs, v.xc, yc, rs + ep * v.s);
  g.addColorStop(0,    'rgba(120,180,232,1)');
  g.addColorStop(0.12, 'rgba(82,146,212,0.95)');
  g.addColorStop(0.45, 'rgba(44,92,166,0.6)');
  g.addColorStop(1,    'rgba(20,40,96,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, v.W, v.H);
}

// Contour du sol à la profondeur prof (km), en ligne brisée : un arc de rayon
// immense serait mal tracé en vue serrée. Vu de près, seul le secteur que
// l'écran peut montrer est tracé, autour de la direction du centre de l'écran.
function _traceSol(ctx, v, prof) {
  var r = R_TERRE - prof, c = _centreVue(v), n = 240;
  var k = (Math.hypot(v.W, v.H) / 2 + 5) / (c.r * v.s);
  var entier = k > 0.9, m = entier ? Math.PI : Math.asin(k) + 0.001;
  ctx.beginPath();
  for (var i = 0; i <= n; i++) {
    var th = c.phi - m + 2 * m * i / n;
    ctx.lineTo(_px(v, r * Math.sin(th)), _py(v, r * Math.cos(th)));
  }
  if (!entier) ctx.lineTo(_px(v, 0), _py(v, 0));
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
function tailleCanon(v) { return (11 + 31 * _lisse(Math.log(v.d / 0.5) / Math.log(24))) * Math.max(0.4, Math.min(1, v.d / 0.2)) * echelleTexte(v.W, v.H); }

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

// ── Trajectoires : pointillés ──────────────────────────────────────────
// Seules les portions visibles sont tracées : en vue serrée, une orbite
// entière compterait des dizaines de milliers de tirets.
function dessineTrajectoire(ctx, v, tir, t, couleur, ep) {
  if (!(t > 0)) return;
  var complet = tir.type === 'orbite' && t >= tir.periode;
  var n = complet ? tir.T.length - 1 : indiceA(tir, t);
  var fin = complet ? null : etatA(tir, t);
  var m = 20, tiret = [ep * 2.6, ep * 2.8], ouvert = false;
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt';

  function trace() {
    if (!ouvert) return;
    ctx.strokeStyle = 'rgba(8,14,34,0.45)'; ctx.lineWidth = ep + 2; ctx.stroke();
    ctx.strokeStyle = couleur; ctx.lineWidth = ep; ctx.stroke();
    ouvert = false;
  }

  ctx.setLineDash(tiret);
  var xa = _px(v, tir.X[0]), ya = _py(v, tir.Y[0]);
  for (var i = 1; i <= n + (fin ? 1 : 0); i++) {
    var p = i <= n, xb = _px(v, p ? tir.X[i] : fin.x), yb = _py(v, p ? tir.Y[i] : fin.y);
    var visible = Math.max(xa, xb) > -m && Math.min(xa, xb) < v.W + m &&
                  Math.max(ya, yb) > -m && Math.min(ya, yb) < v.H + m;
    if (visible) {
      if (!ouvert) {
        ctx.beginPath(); ctx.moveTo(xa, ya);
        ctx.lineDashOffset = (tir.L[i - 1] * v.s) % (tiret[0] + tiret[1]);
        ouvert = true;
      }
      ctx.lineTo(xb, yb);
    } else trace();
    xa = xb; ya = yb;
  }
  trace();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

// ── Traînée du boulet : s'affine et s'efface vers l'arrière ────────────
// Longueur fixée à l'écran : visible à tous les zooms et toutes les vitesses.
function dessineTrainee(ctx, v, tir, t, k) {
  var total = 130 * k, pas = 3, e = etatA(tir, t);
  var xs = [_px(v, e.x)], ys = [_py(v, e.y)], fait = 0;
  var tour = tir.type === 'orbite' && t >= tir.periode;
  var i = indiceA(tir, tir.type === 'orbite' ? t % tir.periode : t);
  while (fait < total) {                    // points régulièrement espacés, en remontant le tir
    if (i < 0) { if (!tour) break; tour = false; i = tir.T.length - 1; }
    var x0 = xs[xs.length - 1], y0 = ys[ys.length - 1];
    var dx = _px(v, tir.X[i]) - x0, dy = _py(v, tir.Y[i]) - y0, d = Math.hypot(dx, dy);
    if (d < pas) { i--; continue; }
    xs.push(x0 + dx * pas / d); ys.push(y0 + dy * pas / d);
    fait += pas;
  }
  // Un seul contour par couche, large à l'avant et pointu à l'arrière ; des
  // couches de plus en plus courtes superposées donnent le fondu
  var n = xs.length;
  if (n < 3) return;
  var N = 14;
  ctx.fillStyle = 'rgba(255,206,110,0.13)';
  for (var c = 1; c <= N; c++) {
    var bout = Math.max(2, Math.round(Math.min(n - 1, total / pas) * c / N));
    if (bout > n - 1) bout = n - 1;
    var g = [], dr = [];
    for (var q = 0; q <= bout; q++) {
      var a = Math.max(0, q - 1), b = Math.min(n - 1, q + 1);
      var tx = xs[b] - xs[a], ty = ys[b] - ys[a], l = Math.hypot(tx, ty) || 1;
      var r = 5.4 * k * (1 - q / bout);
      g.push([xs[q] - ty / l * r, ys[q] + tx / l * r]);
      dr.push([xs[q] + ty / l * r, ys[q] - tx / l * r]);
    }
    ctx.beginPath();
    g.concat(dr.reverse()).forEach(function (pt) { ctx.lineTo(pt[0], pt[1]); });
    ctx.closePath(); ctx.fill();
  }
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

// ── Flèche au bord de l'écran vers ce qui est hors de la vue ───────────
// (x, y) : cible, en px. nom, detail : deux lignes de texte.
function dessineRappel(ctx, v, x, y, couleur, nom, detail, k) {
  var cx = v.W / 2, cy = v.H / 2, dx = x - cx, dy = y - cy, L = Math.hypot(dx, dy);
  if (!L) return;
  dx /= L; dy /= L;
  var marge = 16 * k;
  var q = Math.min((cx - marge) / Math.max(Math.abs(dx), 1e-9), (cy - marge) / Math.max(Math.abs(dy), 1e-9));
  var px = cx + dx * q, py = cy + dy * q, c = 17 * k;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px - dx * c - dy * c * 0.6, py - dy * c + dx * c * 0.6);
  ctx.lineTo(px - dx * c * 0.7, py - dy * c * 0.7);
  ctx.lineTo(px - dx * c + dy * c * 0.6, py - dy * c - dx * c * 0.6);
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(8,14,34,0.75)'; ctx.lineWidth = 4 * k; ctx.stroke();
  ctx.fillStyle = couleur; ctx.fill();

  // Texte en retrait de la flèche, toujours entier à l'écran
  var t1 = 16 * k, t2 = 14 * k, h = detail ? t1 + t2 + 5 * k : t1;
  var f1 = '700 ' + t1 + 'px "Segoe UI", Arial, sans-serif', f2 = '600 ' + t2 + 'px "Segoe UI", Arial, sans-serif';
  ctx.font = f1; var l = ctx.measureText(nom).width;
  if (detail) { ctx.font = f2; l = Math.max(l, ctx.measureText(detail).width); }
  var recul = c + 9 * k + Math.min(l / 2 / Math.max(Math.abs(dx), 1e-9), h / 2 / Math.max(Math.abs(dy), 1e-9));
  var tx = Math.max(l / 2 + 10, Math.min(v.W - l / 2 - 10, px - dx * recul));
  var ty = Math.max(h / 2 + 10, Math.min(v.H - h / 2 - 10, py - dy * recul));
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(8,14,34,0.8)'; ctx.lineWidth = 4 * k;
  function ligne(txt, police, yy) { ctx.font = police; ctx.strokeText(txt, tx, yy); ctx.fillStyle = couleur; ctx.fillText(txt, tx, yy); }
  ligne(nom, f1, ty - (h - t1) / 2);
  if (detail) ligne(detail, f2, ty + (h - t2) / 2);
}

function dessineRappels(ctx, v, x, y, e, auSol, k) {
  var d = { d: fmtDistance(e.r) }, b = 6 * k;
  if (x < -b || x > v.W + b || y < -b || y > v.H + b) {
    dessineRappel(ctx, v, x, y, COUL_TIR, auSol ? trad('Point de chute') : trad('Boulet'), auSol ? '' : trad('à {d} km du centre de la Terre', d), k);
  }
  // Terre hors de la vue : son bord le plus proche est au-delà de l'écran
  var xt = _px(v, 0), yt = _py(v, 0);
  var ex = Math.max(-xt, 0, xt - v.W), ey = Math.max(-yt, 0, yt - v.H);
  if (Math.hypot(ex, ey) > R_TERRE * v.s) dessineRappel(ctx, v, xt, yt, '#8cd0ff', trad('Terre'), sim.centre === 'boulet' ? trad('centre à {d} km', d) : '', k);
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
  if (sim.t > 0 && !auSol) { dessineTrainee(ctx, v, tir, sim.t, k); dessineBoulet(ctx, x, y, k); }
  dessineCanon(ctx, v);
  if (!auSol) dessineVecteurs(ctx, x, y, e, k);
  dessineRappels(ctx, v, x, y, e, auSol, k);
}

// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  orbites.js — Rendu canvas des trois zones d'animation
//  Dépend de sim.js. Chaque onglet a son propre <canvas> :
//  - #canvas-loi1 : ellipse et vocabulaire (1ʳᵉ loi) ;
//  - #canvas-loi2 : loi des aires (2ᵉ loi) ;
//  - #canvas-sys3 : systèmes réels (3ᵉ loi).
//
//  Convention de repère : monde héliocentrique (Soleil/attracteur au foyer,
//  périhélie vers +x, y vers le haut) → écran (y vers le bas, donc y inversé).
// ══════════════════════════════════════════════════════════════════════

'use strict';

// ══════════════════════════════════════════════════════════════════════
//  Outils de dessin partagés
// ══════════════════════════════════════════════════════════════════════

// Dimensionne le canvas en pixels physiques (devicePixelRatio) et pose la
// transformation pour continuer à dessiner en pixels CSS.
// Renvoie false si le canvas est masqué (clientWidth nul) : rien à dessiner.
function sizeCanvas(canvas) {
  var dpr = window.devicePixelRatio || 1;
  var w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return false;
  var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  canvas.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
  return true;
}

// Texte avec halo sombre (assorti au fond « espace » de la zone
// d'animation) : reste lisible même posé sur un trait ou une aire.
function texteHalo(ctx, txt, x, y, fill, font, align, baseline) {
  ctx.font = font;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = baseline || 'middle';
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(10,15,26,0.85)';
  ctx.lineJoin = 'round';
  ctx.strokeText(txt, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(txt, x, y);
}

// Nom d'un vecteur (une seule lettre, surmontée d'une flèche),
// posé à côté du trait. Les valeurs n'y figurent pas : elles sont dans
// l'encadré fixe (cf. encadreValeurs), lisible pendant que la planète tourne.
//
// `pos` : position le long de la flèche (0 = origine, 1 = pointe).
// Choix du côté, deux modes :
//  - `cote` = ±1 : côté SOLIDAIRE de la flèche (normale obtenue par rotation
//    constante de sa direction). Le nom suit alors la flèche sans jamais
//    basculer, ce qu'il faut pour les flèches radiales r et a qui tournent avec
//    la planète — et comme a est l'opposée de r, leurs noms se placent
//    automatiquement de part et d'autre de l'axe Soleil–planète.
//  - `cote` = 0 : côté opposé au point (refx, refy). À réserver aux flèches non
//    radiales (v) : sur une flèche pointant vers ce point, le critère serait
//    dégénéré et le nom sauterait d'un côté à l'autre à chaque image.
function nomFleche(ctx, x0, y0, x1, y1, lettre, couleur, fs, W, H, pos, cote, refx, refy) {
  var dx = x1 - x0, dy = y1 - y0;
  var len = Math.hypot(dx, dy);
  if (len < 2) return;
  var mx = x0 + dx * pos, my = y0 + dy * pos;
  var nx = -dy / len, ny = dx / len;
  if (cote) {
    if (cote < 0) { nx = -nx; ny = -ny; }
  } else if (nx * (mx - refx) + ny * (my - refy) < 0) {
    nx = -nx; ny = -ny;
  }
  // Décalage constant : une lettre seule est à peu près aussi haute que large.
  var d = fs * 0.85, marge = fs * 0.7;
  var lx = Math.max(marge, Math.min(mx + nx * d, W - marge));
  var ly = Math.max(marge, Math.min(my + ny * d, H - marge));
  // Flèche au-dessus de la lettre : liseré sombre, puis trait de couleur.
  // Plus haut pour une majuscule (F).
  var haut = lettre === lettre.toUpperCase() ? 0.62 : 0.42;
  var l = fs * 0.32, yf = ly - fs * haut, t = fs * 0.13;
  ctx.beginPath();
  ctx.moveTo(lx - l, yf); ctx.lineTo(lx + l, yf);
  ctx.moveTo(lx + l - t, yf - t); ctx.lineTo(lx + l, yf); ctx.lineTo(lx + l - t, yf + t);
  ctx.lineJoin = 'round';
  ctx.lineWidth = fs * 0.08 + 3.5;
  ctx.strokeStyle = 'rgba(10,15,26,0.85)';
  ctx.stroke();
  ctx.lineWidth = fs * 0.08;
  ctx.strokeStyle = couleur;
  ctx.stroke();
  texteHalo(ctx, lettre, lx, ly, couleur, 'italic 700 ' + fs + 'px "Segoe UI", Arial, sans-serif');
}

// Encadré fixe des valeurs, en haut à gauche : c'est un coin que v fuit (la
// planète y redescend, sens direct). Chaque ligne :
// { nom, val, max, unite, couleur } — `max` est le texte le plus large que la
// valeur prendra sur l'orbite : il fixe la largeur de la colonne, pour que
// l'encadré ne bouge pas quand le nombre de chiffres change.
// `obstacles` : points { x, y, m } (m = marge) que le dessin occupera au cours
// de l'orbite. Le texte rétrécit au besoin pour que l'encadré les évite tous.
function encadreValeurs(ctx, W, H, lignes, obstacles) {
  if (!lignes.length) return;
  var fs = Math.round(Math.max(20, Math.min(40, Math.min(W, H) * 0.045)));
  function police(f) { return '700 ' + f + 'px "Segoe UI", Arial, sans-serif'; }
  function mesure(f) {
    ctx.font = police(f);
    var m = { nom: 0, val: 0, unite: 0 };
    lignes.forEach(function (l) {
      m.nom   = Math.max(m.nom,   ctx.measureText(l.nom + ' = ').width);
      m.val   = Math.max(m.val,   ctx.measureText(l.max).width);
      m.unite = Math.max(m.unite, ctx.measureText(l.unite).width);
    });
    m.total = m.nom + m.val + m.unite + f * 1.3;   // marges 0,5 + 0,5, espace 0,3
    return m;
  }
  function hauteur(f) { return f * (1.35 * lignes.length + 0.4); }
  function recouvre(f, larg) {
    var xd = 12 + larg, yb = 12 + hauteur(f);
    return obstacles.some(function (o) { return o.x - o.m < xd && o.y - o.m < yb; });
  }
  var m = mesure(fs);
  while (fs > 20 && recouvre(fs, m.total)) m = mesure(--fs);
  // Zone étroite (téléphone) : l'encadré ne dépasse pas la moitié de la largeur.
  if (m.total > W * 0.5) {
    fs = Math.max(12, Math.floor(fs * W * 0.5 / m.total));
    m = mesure(fs);
  }
  var hl = fs * 1.35, h = hauteur(fs);
  var x = 12, y = 12;
  ctx.fillStyle = 'rgba(10,15,26,0.82)';
  ctx.fillRect(x, y, m.total, h);
  ctx.strokeStyle = 'rgba(168,184,200,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, m.total, h);
  ctx.font = police(fs);
  ctx.textBaseline = 'middle';
  lignes.forEach(function (l, i) {
    var yl = y + fs * 0.2 + hl * (i + 0.5);
    var xv = x + fs * 0.5 + m.nom + m.val;
    ctx.fillStyle = l.couleur;
    ctx.textAlign = 'left';
    ctx.fillText(l.nom + ' =', x + fs * 0.5, yl);
    ctx.fillText(l.unite, xv + fs * 0.3, yl);
    ctx.textAlign = 'right';
    ctx.fillText(l.val, xv, yl);
  });
}

// Flèche simple (segment + pointe). La pointe est proportionnelle à
// l'épaisseur ; une flèche très courte s'affine pour rester une flèche.
function fleche(ctx, x0, y0, x1, y1, couleur, epaisseur) {
  var dx = x1 - x0, dy = y1 - y0;
  var len = Math.hypot(dx, dy);
  if (len < 2) return;
  var ux = dx / len, uy = dy / len;
  epaisseur = Math.min(epaisseur, len * 0.15);
  var head = epaisseur * 4;
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = epaisseur;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 - ux * head * 0.6, y1 - uy * head * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * head - uy * head * 0.45, y1 - uy * head + ux * head * 0.45);
  ctx.lineTo(x1 - ux * head + uy * head * 0.45, y1 - uy * head - ux * head * 0.45);
  ctx.closePath();
  ctx.fill();
}

// Double flèche (pointe à chaque extrémité) : pour représenter une longueur
// entre deux points précis (a, b, c…), par opposition à un vecteur (r, r′).
function flecheDouble(ctx, x0, y0, x1, y1, couleur, epaisseur) {
  var dx = x1 - x0, dy = y1 - y0;
  var len = Math.hypot(dx, dy);
  if (len < 2) return;
  var ux = dx / len, uy = dy / len;
  var head = Math.min(10, 3 + len * 0.08);
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = epaisseur;
  ctx.beginPath();
  ctx.moveTo(x0 + ux * head * 0.6, y0 + uy * head * 0.6);
  ctx.lineTo(x1 - ux * head * 0.6, y1 - uy * head * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - ux * head - uy * head * 0.45, y1 - uy * head + ux * head * 0.45);
  ctx.lineTo(x1 - ux * head + uy * head * 0.45, y1 - uy * head - ux * head * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x0 + ux * head + uy * head * 0.45, y0 + uy * head - ux * head * 0.45);
  ctx.lineTo(x0 + ux * head - uy * head * 0.45, y0 + uy * head + ux * head * 0.45);
  ctx.closePath();
  ctx.fill();
}

// Soleil : disque orangé avec halo dégradé.
function drawSoleil(ctx, x, y, rayon) {
  var g = ctx.createRadialGradient(x, y, rayon * 0.3, x, y, rayon * 2.6);
  g.addColorStop(0, 'rgba(240,168,40,0.85)');
  g.addColorStop(1, 'rgba(240,168,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, rayon * 2.6, 0, 2 * Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.fillStyle = '#e89020';
  ctx.fill();
  ctx.strokeStyle = '#b06010';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// Jupiter (attracteur des lunes) : disque brun-orangé à bandes.
function drawJupiter(ctx, x, y, rayon) {
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.fillStyle = '#b07040';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(230,200,160,0.55)';
  ctx.fillRect(x - rayon, y - rayon * 0.45, 2 * rayon, rayon * 0.28);
  ctx.fillRect(x - rayon, y + rayon * 0.15, 2 * rayon, rayon * 0.24);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.strokeStyle = '#7a4a20';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// Saturne (attracteur de ses lunes) : disque doré + anneaux inclinés.
// Stylisation assumée : l'anneau est tracé entièrement par-dessus le disque.
function drawSaturne(ctx, x, y, rayon) {
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.fillStyle = '#d8b070';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(240,220,180,0.55)';
  ctx.fillRect(x - rayon, y - rayon * 0.4, 2 * rayon, rayon * 0.25);
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.strokeStyle = '#a07830';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y, rayon * 1.9, rayon * 0.65, -0.30, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(216,192,144,0.9)';
  ctx.lineWidth = Math.max(2, rayon * 0.3);
  ctx.stroke();
}

// Illustration réelle de la Terre (uniquement pour le système « Satellites
// terrestres » — les autres attracteurs restent des disques stylisés
// dessinés au canvas). Chargée une fois ; tant qu'elle ne l'est pas,
// drawTerreImg retombe sur le disque stylisé drawTerre ci-dessous.
var _imgTerre = new Image();
var _imgTerreReady = false;
_imgTerre.onload = function () { _imgTerreReady = true; drawSys3(); };
// Adresse prise sur celle du script : la page anglaise le charge depuis un autre dossier.
_imgTerre.src = new URL('../terre.png', document.currentScript.src).href;

// Rotation propre de la Terre sur elle-même : jour SIDÉRAL (23 h 56 min 04 s
// = 0,99727 j), pas le jour solaire de 24 h — même durée exacte que la
// période du satellite géostationnaire (SYSTEMES[1], cf. sim.js), ce n'est
// pas une coïncidence : c'est cette rotation qui définit son orbite.
var JOUR_SIDERAL = 0.99727;

function drawTerreImg(ctx, x, y, rayon, t) {
  if (!_imgTerreReady) { drawTerre(ctx, x, y, rayon); return; }
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.clip();
  ctx.translate(x, y);
  // Signe négatif : ctx.rotate() tourne dans le sens horaire à l'écran (y
  // inversé), alors que les orbites de la scène (posKepler + sy()) sont
  // dessinées dans le sens antihoraire pour un mouvement direct — la Terre
  // doit tourner dans le même sens que ses satellites (rotation directe,
  // vue du pôle Nord).
  ctx.rotate(-2 * Math.PI * (t / JOUR_SIDERAL));
  ctx.drawImage(_imgTerre, -rayon, -rayon, 2 * rayon, 2 * rayon);
  ctx.restore();
}

// Terre stylisée (repli si l'image ne charge pas) : disque bleu + continents,
// même esprit que drawJupiter/drawSaturne — pas à l'échelle réelle
// (voir commentaire dans drawSys3 : le rayon terrestre est comparable à
// celui de l'orbite de l'ISS, aucune taille fixe ne conviendrait aux deux
// niveaux de zoom).
function drawTerre(ctx, x, y, rayon) {
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.fillStyle = '#2a6aaa';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(58,150,88,0.9)';
  ctx.beginPath(); ctx.arc(x - rayon * 0.3, y - rayon * 0.05, rayon * 0.42, 0, 2 * Math.PI); ctx.fill();
  ctx.beginPath(); ctx.arc(x + rayon * 0.4, y + rayon * 0.35, rayon * 0.3,  0, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.arc(x, y - rayon * 0.95, rayon * 0.32, 0, 2 * Math.PI); ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, rayon, 0, 2 * Math.PI);
  ctx.strokeStyle = '#1a4a80';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

// Planète stylisée (3ᵉ loi) : disque de base + détails « identité » selon
// le type (calotte de Mars, continents de la Terre, bandes de Jupiter,
// anneaux de Saturne…), dans l'esprit de drawJupiter/drawSaturne. Les
// détails ne sont dessinés que si le disque est assez grand (r ≥ 3 px) :
// en dessous — planètes internes vues dézoomées — un disque uni reste
// plus lisible qu'une bouillie de pixels.
function drawCorps(ctx, x, y, r, cps) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = cps.couleurClair;
  ctx.fill();

  if (r >= 3 && cps.type) {
    ctx.save();
    ctx.clip();                                  // les détails restent dans le disque
    switch (cps.type) {
      case 'mercure':                            // gris criblé de cratères
        ctx.fillStyle = 'rgba(70,80,90,0.5)';
        ctx.beginPath(); ctx.arc(x - r * 0.35, y - r * 0.2, r * 0.24, 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(x + r * 0.3,  y + r * 0.35, r * 0.2,  0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(x + r * 0.2,  y - r * 0.45, r * 0.14, 0, 2 * Math.PI); ctx.fill();
        break;
      case 'venus':                              // voiles nuageux crème
        ctx.fillStyle = 'rgba(255,240,205,0.5)';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-0.35);
        ctx.fillRect(-r, -r * 0.45, 2 * r, r * 0.3);
        ctx.fillRect(-r, r * 0.15,  2 * r, r * 0.26);
        ctx.restore();
        break;
      case 'terre':                              // continents + calotte polaire
        ctx.fillStyle = 'rgba(58,150,88,0.9)';
        ctx.beginPath(); ctx.arc(x - r * 0.3,  y - r * 0.05, r * 0.42, 0, 2 * Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(x + r * 0.4,  y + r * 0.35, r * 0.3,  0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath(); ctx.arc(x, y - r * 0.95, r * 0.32, 0, 2 * Math.PI); ctx.fill();
        break;
      case 'mars':                               // calotte polaire + plaine sombre
        ctx.fillStyle = 'rgba(110,45,25,0.55)';
        ctx.beginPath(); ctx.arc(x + r * 0.25, y + r * 0.3, r * 0.4, 0, 2 * Math.PI); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(x, y - r * 0.95, r * 0.3, 0, 2 * Math.PI); ctx.fill();
        break;
      case 'jupiter':                            // bandes + Grande Tache rouge
        ctx.fillStyle = 'rgba(230,200,160,0.55)';
        ctx.fillRect(x - r, y - r * 0.45, 2 * r, r * 0.28);
        ctx.fillRect(x - r, y + r * 0.15, 2 * r, r * 0.24);
        ctx.fillStyle = 'rgba(200,90,60,0.85)';
        ctx.beginPath();
        ctx.ellipse(x + r * 0.35, y + r * 0.27, r * 0.22, r * 0.13, 0, 0, 2 * Math.PI);
        ctx.fill();
        break;
      case 'saturne':                            // bande claire (anneaux après le clip)
        ctx.fillStyle = 'rgba(240,220,180,0.55)';
        ctx.fillRect(x - r, y - r * 0.4, 2 * r, r * 0.25);
        break;
      case 'uranus':                             // bande subtile (axe très incliné)
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(1.35);
        ctx.fillRect(-r, -r * 0.35, 2 * r, r * 0.25);
        ctx.restore();
        break;
      case 'neptune':                            // Grande Tache sombre
        ctx.fillStyle = 'rgba(26,50,120,0.75)';
        ctx.beginPath();
        ctx.ellipse(x - r * 0.25, y - r * 0.2, r * 0.32, r * 0.2, -0.3, 0, 2 * Math.PI);
        ctx.fill();
        break;
    }
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Anneaux hors du disque : Saturne (francs) et Uranus (fins, quasi
  // verticaux — l'axe de la planète est presque couché sur son orbite).
  if (r >= 3) {
    if (cps.type === 'saturne') {
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.9, r * 0.65, -0.30, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(216,192,144,0.9)';
      ctx.lineWidth = Math.max(1.5, r * 0.28);
      ctx.stroke();
    } else if (cps.type === 'uranus') {
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.5, r * 1.6, 0.2, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(200,235,245,0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
}

// Temps simulé, en haut à droite (2ᵉ et 3ᵉ lois) : même place et même taille
// dans les deux onglets. L'encadré des valeurs de la 2ᵉ loi occupe la gauche.
function drawTemps(ctx, W, H, txt) {
  var fs = Math.round(Math.max(22, Math.min(36, Math.min(W, H) * 0.042)));
  // Panneau replié, le coin est pris par la flèche qui le rouvre
  var coin = document.body.classList.contains('sans-panneau') && window.innerWidth > 500 ? 28 : 0;
  texteHalo(ctx, 't = ' + txt, W - 16 - coin, fs * 0.85 + 6, '#a8b8c8',
            '700 ' + fs + 'px monospace', 'right');
}

// Barre d'échelle en bas à gauche : longueur « ronde » choisie pour occuper
// au plus 200 px à l'écran (moins si la zone est étroite), quel que soit le zoom.
function drawEchelle(ctx, W, H, scale, unite) {
  var lMax = Math.min(200, W * 0.35);
  var candidats = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20];
  var lUnite = candidats[0];
  for (var i = 0; i < candidats.length; i++) {
    if (candidats[i] * scale <= lMax) lUnite = candidats[i];
  }
  var lPx = lUnite * scale;
  if (lPx < 30) return;                       // fenêtre vraiment minuscule
  var fs = Math.round(Math.max(15, Math.min(26, Math.min(W, H) * 0.029)));
  var x0 = 16, y0 = H - 20, t = fs * 0.4;     // t : demi-hauteur des butées
  ctx.strokeStyle = '#a8b8c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0, y0); ctx.lineTo(x0 + lPx, y0);
  ctx.moveTo(x0, y0 - t); ctx.lineTo(x0, y0 + t);
  ctx.moveTo(x0 + lPx, y0 - t); ctx.lineTo(x0 + lPx, y0 + t);
  ctx.stroke();
  // Texte centré sur la barre, sans déborder à gauche s'il est plus large.
  var txt = fmtSmart(lUnite) + ' ' + unite, police = '700 ' + fs + 'px monospace';
  ctx.font = police;
  var xt = Math.max(x0 + lPx / 2, x0 + ctx.measureText(txt).width / 2);
  texteHalo(ctx, txt, xt, y0 - fs, '#a8b8c8', police);
}

// ══════════════════════════════════════════════════════════════════════
//  Onglet 1 — Ellipse et vocabulaire
// ══════════════════════════════════════════════════════════════════════

function drawLoi1() {
  var canvas = document.getElementById('canvas-loi1');
  if (!sizeCanvas(canvas)) return;
  var ctx = canvas.getContext('2d');
  var W = canvas.clientWidth, H = canvas.clientHeight;
  ctx.clearRect(0, 0, W, H);

  var a = sim1.a, e = sim1.e;
  var b = demiPetitAxe(a, e), c = a * e;

  // Échelle FIXE (cf. A1_MAX dans sim.js) : la zone loge le plus grand
  // cercle possible (a = A1_MAX, e = 0). Ainsi le slider a change
  // réellement la taille de l'ellipse à l'écran, et le slider e l'aplatit
  // sans toucher au grand axe.
  var padX = Math.max(56, W * 0.08), padY = Math.max(48, H * 0.10);
  var s = 1.2 * Math.min((W - 2 * padX) / (2 * A1_MAX), (H - 2 * padY) / (2 * A1_MAX));

  // Centre O de l'ellipse au centre du canvas ; Soleil au foyer F (droite).
  var ox = W / 2, oy = H / 2;
  var fx = ox + c * s, fy = oy;                 // foyer F (Soleil)
  var f2x = ox - c * s, f2y = oy;               // foyer F′

  // Conversion monde (origine au Soleil) → écran.
  function sx(x) { return fx + x * s; }
  function sy(y) { return fy - y * s; }

  var fsBase = Math.max(17, Math.min(23, Math.min(W, H) * 0.042));
  var fontMath  = 'italic 700 ' + fsBase + 'px "Segoe UI", Arial, sans-serif';
  var fontTexte = 'italic 600 ' + Math.round(fsBase * 0.86) + 'px "Segoe UI", Arial, sans-serif';

  // ── Trajectoire elliptique ──
  ctx.strokeStyle = '#90a8c4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ox, oy, a * s, b * s, 0, 0, 2 * Math.PI);
  ctx.stroke();

  // ── Grand axe ──
  if (sim1.showGrandAxe) {
    ctx.strokeStyle = 'rgba(122,170,232,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox - a * s, oy);
    ctx.lineTo(ox + a * s, oy);
    ctx.stroke();
    // Demi-grand axe a : flèche O → aphélie (côté gauche)
    flecheDouble(ctx, ox, oy, ox - a * s, oy, '#6aa2e0', 2.5);
    texteHalo(ctx, 'a', ox - a * s / 2, oy - fsBase * 0.75, '#6aa2e0', fontMath);
    // Sommets : périhélie / aphélie (sans objet pour un cercle)
    if (e >= 0.05) {
      texteHalo(ctx, trad('périhélie'), ox + a * s, oy + fsBase * 1.15, '#98a8b8', fontTexte);
      texteHalo(ctx, trad('aphélie'),   ox - a * s, oy + fsBase * 1.15, '#98a8b8', fontTexte);
    }
  }

  // ── Petit axe ──
  if (sim1.showPetitAxe) {
    ctx.strokeStyle = 'rgba(88,192,136,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ox, oy - b * s);
    ctx.lineTo(ox, oy + b * s);
    ctx.stroke();
    // Demi-petit axe b : flèche O → sommet haut
    flecheDouble(ctx, ox, oy, ox, oy - b * s, '#58c088', 2.5);
    texteHalo(ctx, 'b', ox - fsBase * 0.7, oy - b * s / 2, '#58c088', fontMath);
  }

  // ── Foyers, centre et distance c ──
  if (sim1.showFoyers) {
    // Distance c = OF (uniquement si elle est visible à l'écran)
    if (c * s > 14) {
      flecheDouble(ctx, ox, oy, fx, fy, '#e87850', 2.5);
      texteHalo(ctx, 'c', ox + c * s / 2, oy + fsBase * 0.8, '#e87850', fontMath);
    }
    // Centre O
    ctx.strokeStyle = '#a8b8c8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox - 5, oy); ctx.lineTo(ox + 5, oy);
    ctx.moveTo(ox, oy - 5); ctx.lineTo(ox, oy + 5);
    ctx.stroke();
    texteHalo(ctx, 'O', ox - fsBase * 0.55, oy - fsBase * 0.6, '#a8b8c8', fontMath);
    // Foyer F′ (croix)
    ctx.strokeStyle = '#e87850';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f2x - 5, f2y - 5); ctx.lineTo(f2x + 5, f2y + 5);
    ctx.moveTo(f2x - 5, f2y + 5); ctx.lineTo(f2x + 5, f2y - 5);
    ctx.stroke();
    texteHalo(ctx, 'F′', f2x - fsBase * 0.7, f2y + fsBase * 1.1, '#e87850', fontMath);
  }

  // ── Position de la planète (mouvement képlérien réel) ──
  var p = posKepler(a, e, sim1.M);
  var px = sx(p.x), py = sy(p.y);

  // ── Distances r et r′ aux deux foyers ──
  // r′ (et sa flèche) sont masqués quand e = 0 : les deux foyers sont alors
  // confondus et les deux tracés se superposeraient exactement.
  if (sim1.showDistances) {
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = '#e08050';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(fx, fy); ctx.stroke();
    if (e >= 0.01) {
      ctx.strokeStyle = '#c088e8';
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(f2x, f2y); ctx.stroke();
    }
    ctx.setLineDash([]);
    texteHalo(ctx, 'r',  (px + fx) / 2,  (py + fy) / 2 - fsBase * 0.6,  '#e08050', fontMath);
    if (e >= 0.01) {
      texteHalo(ctx, 'r′', (px + f2x) / 2, (py + f2y) / 2 - fsBase * 0.6, '#c088e8', fontMath);
    }
  }

  // ── Soleil au foyer F ──
  drawSoleil(ctx, fx, fy, Math.max(8, Math.min(13, s * 0.055)));
  if (sim1.showFoyers) {
    texteHalo(ctx, 'F', fx + fsBase * 0.75, fy + fsBase * 1.1, '#e87850', fontMath);
    texteHalo(ctx, trad('Soleil'), fx, fy - fsBase * 1.9, '#98a8b8', fontTexte);
  }

  // ── Planète ──
  ctx.beginPath();
  ctx.arc(px, py, 7, 0, 2 * Math.PI);
  ctx.fillStyle = '#4a8ad8';
  ctx.fill();
  ctx.strokeStyle = '#a8c8e8';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  texteHalo(ctx, trad('planète'), px, py - fsBase * 1.15, '#a8c8e8', fontTexte);

  drawEchelle(ctx, W, H, s, trad('ua'));
}

// ══════════════════════════════════════════════════════════════════════
//  Onglet 2 — Loi des aires
// ══════════════════════════════════════════════════════════════════════

// Contour d'un secteur balayé : foyer → arc d'ellipse (E0 → E1) → foyer.
// sx/sy : conversion monde → écran (fermetures fournies par drawLoi2).
function traceSecteur(ctx, a, e, E0, E1, sx, sy) {
  var b = demiPetitAxe(a, e);
  var n = Math.max(12, Math.min(400, Math.ceil((E1 - E0) / 0.03)));
  ctx.beginPath();
  ctx.moveTo(sx(0), sy(0));                    // foyer (Soleil)
  for (var i = 0; i <= n; i++) {
    var E = E0 + (E1 - E0) * i / n;
    ctx.lineTo(sx(a * (Math.cos(E) - e)), sy(b * Math.sin(E)));
  }
  ctx.closePath();
}

function drawLoi2() {
  var canvas = document.getElementById('canvas-loi2');
  if (!sizeCanvas(canvas)) return;
  var ctx = canvas.getContext('2d');
  var W = canvas.clientWidth, H = canvas.clientHeight;
  ctx.clearRect(0, 0, W, H);

  var a = sim2.a, e = sim2.e;
  var b = demiPetitAxe(a, e), c = a * e;

  // Échelle fixe ici aussi (calée sur 2a, avec a constant = 1 ua) : quand e
  // augmente, l'ellipse s'aplatit à grand axe constant — une échelle calée
  // sur 2b la ferait au contraire s'élargir à l'écran.
  var padX = Math.max(50, W * 0.07), padY = Math.max(44, H * 0.09);
  var s = 1.1 * Math.min((W - 2 * padX) / (2 * a), (H - 2 * padY) / (2 * a));

  var ox = W / 2, oy = H / 2;
  var fx = ox + c * s, fy = oy;

  function sx(x) { return fx + x * s; }
  function sy(y) { return fy - y * s; }

  // Tailles proportionnelles à la zone d'animation : la page est faite pour
  // être vidéoprojetée et lue du fond de la classe.
  var dim = Math.min(W, H);
  var fsBase = Math.max(14, Math.min(26, dim * 0.035));
  var fsNom = Math.round(Math.max(20, Math.min(38, dim * 0.045)));  // r, v, a
  var epVec = Math.max(3, Math.min(6, dim * 0.0065));               // vecteurs
  var rPlanete = Math.max(7, Math.min(12, dim * 0.013));
  var valeurs = [];                                                 // encadré
  var fontMath = 'italic 700 ' + fsBase + 'px "Segoe UI", Arial, sans-serif';

  // ── Trajectoire ──
  ctx.strokeStyle = '#90a8c4';
  ctx.lineWidth = Math.max(2, epVec * 0.55);
  ctx.beginPath();
  ctx.ellipse(ox, oy, a * s, b * s, 0, 0, 2 * Math.PI);
  ctx.stroke();

  // ── Aires terminées ──
  sim2.aires.forEach(function (aire, i) {
    var coul = AIRE_COULEURS[aire.colorIdx];
    traceSecteur(ctx, a, e, aire.E0, aire.E1, sx, sy);
    ctx.fillStyle = coul.fill;
    ctx.fill();
    ctx.strokeStyle = coul.stroke;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    // Étiquette A₁, A₂… posée vers le milieu du secteur
    var Emid = (aire.E0 + aire.E1) / 2;
    var pm = { x: a * (Math.cos(Emid) - e), y: demiPetitAxe(a, e) * Math.sin(Emid) };
    texteHalo(ctx, 'A' + SUB_CHARS[i], sx(pm.x * 0.55), sy(pm.y * 0.55),
              coul.stroke, fontMath);
  });

  // ── Balayage en cours (secteur partiel, du départ à la position actuelle) ──
  if (sim2.sweep) {
    var sw = sim2.sweep;
    var E0 = solveKepler(sw.Mstart, e);
    var Ecur = solveKepler(Math.min(sim2.M, sw.Mend), e);
    if (Ecur > E0 + 0.005) {
      var coulS = AIRE_COULEURS[sw.colorIdx];
      traceSecteur(ctx, a, e, E0, Ecur, sx, sy);
      ctx.fillStyle = coulS.fill;
      ctx.fill();
      ctx.strokeStyle = coulS.stroke;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  // ── Soleil ──
  drawSoleil(ctx, fx, fy, Math.max(8, Math.min(13, s * 0.055)));

  // ── Planète ──
  var p = posKepler(a, e, sim2.M);
  var px = sx(p.x), py = sy(p.y);
  ctx.beginPath();
  ctx.arc(px, py, rPlanete, 0, 2 * Math.PI);
  ctx.fillStyle = '#4a8ad8';
  ctx.fill();
  ctx.strokeStyle = '#a8c8e8';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // ── Échelles des vecteurs v, a et F (px par unité) ──
  // Constantes sur toute l'orbite, SANS longueur minimale ni maximale : les
  // flèches restent strictement proportionnelles aux valeurs. L'échelle ne
  // dépend que de e : on la réduit si la flèche la plus longue (au périhélie)
  // sortirait du dessin. Près du périhélie, a et F peuvent donc dépasser le Soleil.
  var rMin = a * (1 - e);
  var vMax = V_TERRE_KMS * Math.sqrt(2 / rMin - 1 / a);       // km/s
  var accMax = A_TERRE_MMS2 / (rMin * rMin);                  // mm/s²
  var echV = Math.min(0.36 / V_TERRE_KMS, 0.6 / vMax) * a * s;
  var echA = Math.min(0.25 / A_TERRE_MMS2, 0.8 / accMax) * a * s;
  var echF = 0.75 * echA * A_TERRE_MMS2 / F_TERRE_22N;         // px par 10²² N

  // ── Vecteur position r (Soleil → planète) ──
  // Dessiné en premier : c'est le trait de construction, vitesse et
  // accélération doivent passer au-dessus.
  // Distance planète → nom de F, près de la pointe ; jamais trop près de la
  // planète, où v passerait dessus quand F est très courte.
  var lenF = F_TERRE_22N / (p.r * p.r) * echF;
  var posF = Math.max(0.92 * lenF, fsNom * 1.05);
  if (sim2.showRayon) {
    fleche(ctx, fx, fy, px, py, '#e0a850', epVec * 0.8);
    // Nom à mi-longueur. Celui de F, du même côté, passe par là quand la planète
    // se rapproche ou s'éloigne : celui de r s'écarte alors le long du trait.
    var rPx = p.r * s, posR = rPx / 2;                     // depuis la planète
    if (sim2.showForce) {
      var ecart = fsNom * 1.45;
      if (Math.abs(posR - posF) < ecart) posR = posF + (posR > posF ? ecart : -ecart);
    }
    nomFleche(ctx, fx, fy, px, py, 'r', '#e0a850', fsNom, W, H, 1 - posR / rPx, -1);
    valeurs.push({ nom: 'r', val: fmtFr(p.r, 2), max: fmtFr(a * (1 + e), 2),
                   unite: trad('ua'), couleur: '#e0a850' });
  }

  var dxA = fx - px, dyA = fy - py;                        // direction planète → Soleil
  var distSol = Math.hypot(dxA, dyA) || 1;

  // ── Vecteur accélération (gravitation : dirigé vers le Soleil, en 1/r²) ──
  if (sim2.showAccel) {
    var acc = A_TERRE_MMS2 / (p.r * p.r);                 // mm/s²
    var lenA = acc * echA;
    var ax = px + (dxA / distSol) * lenA;
    var ay = py + (dyA / distSol) * lenA;
    fleche(ctx, px, py, ax, ay, '#58c088', epVec);
    // Même signe que r : a étant l'opposée de r, son nom se place de lui-même
    // de l'autre côté de l'axe Soleil–planète. Signe −1 : a est nommée du côté
    // opposé à v, dont la flèche recouvrirait sinon ce nom.
    nomFleche(ctx, px, py, ax, ay, 'a', '#58c088', fsNom, W, H, 0.8, -1);
  }

  // ── Force de gravitation (Soleil → planète, F = m·a) ──
  // Colinéaire à a : tracée par-dessus et plus courte (0,75 fois), pour que la
  // pointe de a dépasse et que les deux restent visibles ensemble.
  if (sim2.showForce) {
    var force = F_TERRE_22N / (p.r * p.r);                // 10²² N
    var gx = px + (dxA / distSol) * lenF;
    var gy = py + (dyA / distSol) * lenF;
    fleche(ctx, px, py, gx, gy, '#c088e8', epVec);
    nomFleche(ctx, px, py, gx, gy, 'F', '#c088e8', fsNom, W, H, posF / lenF, +1);
  }

  // ── Vecteur vitesse (vis-viva, tangent à la trajectoire) ──
  if (sim2.showVitesse) {
    var v = V_TERRE_KMS * Math.sqrt(Math.max(0, 2 / p.r - 1 / a));
    // Direction : dérivée de la position par rapport à E (sens de parcours)
    var dxE = -a * Math.sin(p.E), dyE = b * Math.cos(p.E);
    var norm = Math.hypot(dxE, dyE);
    var lenPx = v * echV;
    var vx = px + (dxE / norm) * lenPx;
    var vy = py - (dyE / norm) * lenPx;      // y écran inversé
    fleche(ctx, px, py, vx, vy, '#e86060', epVec);
    // v est ~perpendiculaire au rayon : le critère « à l'opposé du Soleil » est
    // ici bien défini, et il éloigne ce nom de ceux de r et a.
    nomFleche(ctx, px, py, vx, vy, 'v', '#e86060', fsNom, W, H, 0.8, 0, fx, fy);
    valeurs.push({ nom: 'v', val: fmtFr(v, 1),
                   max: fmtFr(vMax, 1),
                   unite: 'km/s', couleur: '#e86060' });
  }

  // Accélération et force en dernier : même ordre que les cases à cocher.
  if (sim2.showAccel) {
    valeurs.push({ nom: 'a', val: fmtFr(acc, 2),
                   max: fmtFr(accMax, 2),
                   unite: 'mm/s²', couleur: '#58c088' });
  }
  if (sim2.showForce) {
    // Puissance de dix fixe : seul le nombre change, donc se compare d'un coup d'œil.
    valeurs.push({ nom: 'F', val: fmtFr(force, 2),
                   max: fmtFr(F_TERRE_22N / (rMin * rMin), 2),
                   unite: '× 10²² N', couleur: '#c088e8' });
  }

  // Place occupée sur toute l'orbite : planète, pointe de v et nom de v.
  var obstacles = [];
  for (var k = 0; k < 90; k++) {
    var Ek = 2 * Math.PI * k / 90;
    var xk = sx(a * (Math.cos(Ek) - e)), yk = sy(b * Math.sin(Ek));
    obstacles.push({ x: xk, y: yk, m: rPlanete });
    if (sim2.showVitesse) {
      var tx = -a * Math.sin(Ek), ty = -b * Math.cos(Ek), tn = Math.hypot(tx, ty);
      var lk = V_TERRE_KMS * Math.sqrt(2 / (a * (1 - e * Math.cos(Ek))) - 1 / a) * echV;
      tx /= tn; ty /= tn;
      obstacles.push({ x: xk + tx * lk, y: yk + ty * lk, m: epVec * 2 });
      // Nom : normale extérieure à l'orbite (−ty, tx), cf. nomFleche.
      obstacles.push({ x: xk + tx * lk * 0.8 - ty * fsNom * 0.85,
                       y: yk + ty * lk * 0.8 + tx * fsNom * 0.85, m: fsNom * 0.5 });
    }
  }
  encadreValeurs(ctx, W, H, valeurs, obstacles);

  drawTemps(ctx, W, H, fmtFr(sim2.t, 0) + ' ' + trad('j'));

  drawEchelle(ctx, W, H, s, trad('ua'));
}

// ══════════════════════════════════════════════════════════════════════
//  Onglet 3 — Systèmes réels
// ══════════════════════════════════════════════════════════════════════

// ── Ceinture d'astéroïdes (décor du Système Solaire) ──────────────────
// Champ de points entre Mars et Jupiter (2,1 → 3,3 ua). Orbites circulaires
// (approximation suffisante pour un décor) mais périodes képlériennes
// VRAIES (T = a^1,5) : les astéroïdes internes doublent visiblement les
// externes, la 3ᵉ loi continue de s'appliquer sous les yeux de l'élève.
// Générée une fois avec un petit LCG déterministe : la ceinture est
// identique à chaque chargement.
var _asteroides = null;

function _initAsteroides() {
  _asteroides = [];
  var graine = 42;
  function alea() {                              // LCG (Numerical Recipes)
    graine = (graine * 1664525 + 1013904223) >>> 0;
    return graine / 4294967296;
  }
  for (var i = 0; i < 350; i++) {
    var a = 2.1 + 1.2 * Math.pow(alea(), 0.7);   // densité un peu plus forte côté interne
    _asteroides.push({
      a: a,
      T: Math.pow(a, 1.5),                       // an (3ᵉ loi, attracteur = Soleil)
      phase: alea() * 2 * Math.PI,
      alpha: 0.25 + alea() * 0.5,
      taille: alea() < 0.85 ? 1 : 1.6            // quelques « gros » astéroïdes
    });
  }
}

function drawCeinture(ctx, sx, sy, W, H) {
  if (!_asteroides) _initAsteroides();
  ctx.fillStyle = '#c8d0d8';
  _asteroides.forEach(function (ast) {
    var ang = ast.phase + 2 * Math.PI * sys3.t / ast.T;
    var px = sx(ast.a * Math.cos(ang)), py = sy(ast.a * Math.sin(ang));
    if (px < -4 || px > W + 4 || py < -4 || py > H + 4) return;
    ctx.globalAlpha = ast.alpha;
    ctx.fillRect(px, py, ast.taille, ast.taille);
  });
  ctx.globalAlpha = 1;
}

// Noms des corps de la 3e loi : chacun en haut à droite de son point, sauf
// s'il recouvrait un nom déjà posé ; il prend alors la première place libre
// autour du point. Il la garde tant qu'elle convient et ne revient à sa place
// habituelle qu'une fois celle-ci bien dégagée : pas de clignotement quand
// deux corps se croisent.
var _placeNoms = {};
function poserNoms(ctx, noms, occupe, fs, font) {
  ctx.font = font;
  noms.forEach(function (n) {
    var l = ctx.measureText(n.txt).width, d = n.r + 4, g = n.x + d, q = n.x - d - l;
    // À droite d'abord, sur deux hauteurs : à gauche, le nom semblerait
    // désigner le corps voisin quand ils sont alignés
    var places = [[g, n.y - d], [g, n.y + d], [g, n.y - d - fs * 1.1], [g, n.y + d + fs * 1.1],
                  [q, n.y - d], [q, n.y + d]];
    function libre(p, marge) {
      return occupe.every(function (b) {
        return p[0] - marge > b.x2 || p[0] + l + marge < b.x1 ||
               p[1] - fs / 2 - marge > b.y2 || p[1] + fs / 2 + marge < b.y1;
      });
    }
    var i = _placeNoms[n.txt] || 0;
    if (i && libre(places[0], 10)) i = 0;
    else if (!libre(places[i], 0)) {
      i = 0;
      for (var k = 0; k < places.length; k++) if (libre(places[k], 1)) { i = k; break; }
    }
    _placeNoms[n.txt] = i;
    var p = places[i];
    occupe.push({ x1: p[0], x2: p[0] + l, y1: p[1] - fs / 2, y2: p[1] + fs / 2 });
    texteHalo(ctx, n.txt, p[0], p[1], n.couleur, font, 'left');
  });
}

function drawSys3() {
  var canvas = document.getElementById('canvas-sys3');
  if (!sizeCanvas(canvas)) return;
  var ctx = canvas.getContext('2d');
  var W = canvas.clientWidth, H = canvas.clientHeight;
  ctx.clearRect(0, 0, W, H);

  var sys = SYSTEMES[sys3.sysIdx];

  // Échelle : l'orbite la plus externe (aphélie) tient dans la zone.
  var rMax = 0;
  sys.corps.forEach(function (cps) { rMax = Math.max(rMax, cps.a * (1 + cps.e)); });
  var pad = Math.max(34, Math.min(W, H) * 0.07);
  // Zoom (systèmes avec zoomMax uniquement, sinon sys3.zoom vaut 1) :
  // à zoom = 1 l'orbite la plus externe tient dans la zone, zoomer
  // agrandit l'échelle autour de l'attracteur, resté au centre.
  var s = (Math.min(W, H) / 2 - pad) / rMax * sys3.zoom;

  var fx = W / 2, fy = H / 2;                  // attracteur au foyer
  function sx(x) { return fx + x * s; }
  function sy(y) { return fy - y * s; }

  var fsNom = Math.max(14, Math.min(19, Math.min(W, H) * 0.034));
  var fontNom = '700 ' + fsNom + 'px "Segoe UI", Arial, sans-serif';

  // ── Orbites ──
  if (sys3.showOrbites) {
    ctx.strokeStyle = 'rgba(160,176,192,0.45)';
    ctx.lineWidth = 1.5;
    sys.corps.forEach(function (cps) {
      var bC = demiPetitAxe(cps.a, cps.e), cC = cps.a * cps.e;
      ctx.beginPath();
      ctx.ellipse(fx - cC * s, fy, cps.a * s, bC * s, 0, 0, 2 * Math.PI);
      ctx.stroke();
    });
  }

  // ── Ceinture d'astéroïdes (Système Solaire uniquement) ──
  if (sys.ceinture) drawCeinture(ctx, sx, sy, W, H);

  // ── Attracteur ──
  // Rayon symbolique par défaut (clamp indépendant de l'échelle réelle,
  // cf. commentaire de drawTerre) — sauf si `attracteur.rayonReel` est
  // fourni (en unité uniteA) : test demandé pour la Terre, dessinée alors à
  // sa vraie taille relative à l'échelle du canvas.
  var rAttracteur = sys.attracteur.rayonReel
    ? Math.max(1.5, sys.attracteur.rayonReel * s)
    : Math.max(8, Math.min(13, s * rMax * 0.035));
  if (sys.attracteur.type === 'soleil') {
    drawSoleil(ctx, fx, fy, rAttracteur);
  } else if (sys.attracteur.type === 'saturne') {
    drawSaturne(ctx, fx, fy, rAttracteur);
  } else if (sys.attracteur.type === 'terre') {
    drawTerreImg(ctx, fx, fy, rAttracteur, sys3.t);
  } else {
    drawJupiter(ctx, fx, fy, rAttracteur);
  }
  if (sys3.showNoms) {
    texteHalo(ctx, sys.attracteur.nom, fx, fy + fsNom * 1.9, '#98a8b8',
              'italic ' + fsNom + 'px "Segoe UI", Arial, sans-serif');
  }

  // ── Pointillés Terre → satellite géostationnaire ──
  // Segment du CENTRE de la Terre jusqu'au satellite (même direction radiale
  // que le point survolé, à la distance rAttracteur — le rayon RÉELLEMENT
  // dessiné pour la Terre, symbolique ou à l'échelle) ; le repère au sol
  // reste posé exactement sur ce point survolé.
  if (sys3.showGeoLigne && sys.geoNom) {
    var geoCps = sys.corps.filter(function (c) { return c.nom === sys.geoNom; })[0];
    if (geoCps) {
      var Mg = (geoCps.M0 || 0) + 2 * Math.PI * sys3.t / geoCps.T;
      var pg = posKepler(geoCps.a, geoCps.e, Mg);
      var pgx = sx(pg.x), pgy = sy(pg.y);
      var dxg = pgx - fx, dyg = pgy - fy;
      var distg = Math.hypot(dxg, dyg) || 1;
      var sxg = fx + (dxg / distg) * rAttracteur;
      var syg = fy + (dyg / distg) * rAttracteur;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = geoCps.couleurClair;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(pgx, pgy);
      ctx.stroke();
      ctx.restore();
      // Repère au sol (point survolé)
      ctx.beginPath();
      ctx.arc(sxg, syg, 3, 0, 2 * Math.PI);
      ctx.fillStyle = geoCps.couleurClair;
      ctx.fill();
    }
  }

  // ── Corps en orbite (teintes couleurClair : fond sombre) ──
  var noms = [];
  sys.corps.forEach(function (cps) {
    // Tous alignés à t = 0, sauf phase M0 explicite (ex. ISS/Hubble : sans
    // décalage, deux orbites aussi proches se superposeraient exactement au
    // démarrage — impossible à distinguer visuellement).
    var M = (cps.M0 || 0) + 2 * Math.PI * sys3.t / cps.T;
    var p = posKepler(cps.a, cps.e, M);
    var px = sx(p.x), py = sy(p.y);
    // Orbite devenue minuscule à l'écran (dézoom du Système Solaire) : le
    // point rétrécit avec elle et son nom disparaît — c'est le message,
    // les planètes internes se réduisent à des poussières près du Soleil.
    var rDot = Math.min(cps.rayon, Math.max(1.5, cps.a * s * 0.25));
    drawCorps(ctx, px, py, rDot, cps);
    if (sys3.showNoms && cps.a * s > 26) {
      noms.push({ txt: cps.nom, x: px, y: py, r: rDot, couleur: cps.couleurClair });
    }
  });
  if (sys3.showNoms) {
    ctx.font = fontNom;
    var demi = ctx.measureText(sys.attracteur.nom).width / 2, yNom = fy + fsNom * 1.9;
    poserNoms(ctx, noms, [{ x1: fx - demi, x2: fx + demi, y1: yNom - fsNom / 2, y2: yNom + fsNom / 2 }], fsNom, fontNom);
  }

  var dec = (sys.uniteT === trad('an') && sys3.t < 10) ? 2 : 1;
  drawTemps(ctx, W, H, fmtFr(sys3.t, dec) + ' ' + sys.uniteT);

  drawEchelle(ctx, W, H, s, sys.uniteA);
}

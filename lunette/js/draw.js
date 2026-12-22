'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════
   draw.js — Rendu canvas de la simulation Lunette astronomique
   ─────────────────────────────────────────────────
   Dépend de : sim.js (sim, RAY_COLORS, xToPx, hToPx, getLensDistCm…)
   Expose : cv, ctx, resize, draw, computeRays,
            drawRaysInstant, drawRaysAnim,
            drawSegment, drawSegmentToX, drawArrowHead,
            segLength, resetView, clientToCanvas

   Le canvas n'est jamais transformé : le zoom agit sur la conversion
   cm → px (sim.scale), le panoramique sur l'origine (sim.originXpx).
   Les traits, les textes et la hauteur des lentilles restent donc en
   pixels réels, sans division correctrice.
════════════════════════════════════════════════════ */

const cv  = document.getElementById('cv');
const ctx = cv.getContext('2d');

/* ═══════════════════════════════════════════════════
   ÉCHELLE DE L'INTERFACE
   ─────────────────────────────────────────────────
   Polices, épaisseurs de trait et géométries décoratives sont posées
   pour un canvas de référence 1200 × 700 px, puis remises à l'échelle.
   L'homothétie est bornée : sous FS_MIN le texte devient illisible,
   au-dessus de FS_MAX il écrase le schéma.

   À ne pas confondre avec sim.scale, qui convertit les centimètres en
   pixels : ce qui passe par fs() ne dépend ni du zoom ni de la physique.
════════════════════════════════════════════════════ */
const FS_REF_W = 1200, FS_REF_H = 700;
const FS_MIN   = 0.55, FS_MAX   = 1.25;

function uiScale() {
  const k = Math.min(sim.W / FS_REF_W, sim.H / FS_REF_H);
  return Math.max(FS_MIN, Math.min(FS_MAX, k));
}
function fs(base) { return base * uiScale(); }

/* ═══════════════════════════════════════════════════
   POLICE DES ÉTIQUETTES DU SCHÉMA
   ─────────────────────────────────────────────────
   Proportionnelle, et non monospace : en chasse fixe, chaque glyphe est
   logé dans une cellule de même largeur, y compris ₁, ₂ et le prime, dont
   le dessin n'en occupe qu'une fraction. F'₁ s'étalait ainsi sur trois
   cellules, l'indice paraissant détaché de sa lettre.

   En proportionnelle, ces caractères Unicode portent les métriques
   voulues par le typographe — corps, graisse et position sur la ligne —
   qu'aucun placement calculé à la main n'égale.
════════════════════════════════════════════════════ */
const LABEL_FONT = '"Segoe UI", Arial, sans-serif';

/* ═══════════════════════════════════════════════════
   GESTIONNAIRE D'ÉTIQUETTES
   ─────────────────────────────────────────────────
   Chaque fonction de dessin plaçait son texte avec des décalages en dur,
   sans rien savoir des autres : dans le réglage afocal, F'₁, F₂ et A₁
   tombent au même endroit, O₁ et O₂ se font rattraper par les foyers dès
   que les focales sont courtes, et le tout se comprime encore au dézoom
   puisque le texte garde une taille en pixels.

   Les fonctions ne dessinent donc plus leurs étiquettes : elles les
   DÉCLARENT (pushLabel), avec un point d'ancrage, une priorité et une
   liste de positions candidates par ordre de préférence. flushLabels(),
   appelé en fin de draw(), les place ensuite en une passe :

     1. premier candidat dont la boîte englobante est libre ;
     2. à défaut, on s'éloigne en couronne autour de l'ancre et on relie
        l'étiquette à son point par un trait de rappel ;
     3. en dernier recours, le candidat préféré, quitte à empiéter.

   Le rendu ajoute systématiquement un halo à la couleur du fond : même
   bien placée, une étiquette passe sur un rayon, sur l'axe ou
   sur une flèche de lentille.

   La priorité est un simple ordre de service — plus petit = servi en
   premier, donc plus de chances d'obtenir sa position idéale.
════════════════════════════════════════════════════ */
const HALO_COLOR   = '#fdf8f0';   // couleur du fond du canvas
const LABEL_PAD    = 2;           // marge de sécurité entre deux boîtes, en px de référence
const LEADER_RADII = [34, 52, 72, 96];
const LEADER_DIRS  = [
  { cx:  1, cy: -1, align: 'left'   },
  { cx: -1, cy: -1, align: 'right'  },
  { cx:  1, cy:  1, align: 'left'   },
  { cx: -1, cy:  1, align: 'right'  },
  { cx:  0, cy: -1, align: 'center' },
  { cx:  0, cy:  1, align: 'center' },
  { cx:  1, cy:  0, align: 'left'   },
  { cx: -1, cy:  0, align: 'right'  },
];

const labelQueue = [];   // étiquettes déclarées pendant la passe de dessin
const occupied   = [];   // boîtes déjà attribuées, plus les zones réservées

function resetLabels() { labelQueue.length = 0; occupied.length = 0; }

/* Interdit une zone au placement (barre d'échelle, futurs encarts…). */
function reserveBox(l, t, r, b) { occupied.push({ l, t, r, b }); }

/* Déclare une étiquette. Champs : text, x, y (ancre), color, fontPx,
   placements (liste de {dx, dy, align, baseline}), priority, et
   optionnellement family, weight, leader:false pour interdire le rappel. */
function pushLabel(o) { labelQueue.push(o); }

function labelFont(lb) {
  return `${lb.weight ?? 'bold'} ${lb.fontPx.toFixed(1)}px ${lb.family ?? LABEL_FONT}`;
}

/* Boîte englobante d'une étiquette pour un décalage donné.
   La hauteur est prise au corps de la police : measureText ne renvoie de
   métriques verticales fiables que sur les navigateurs récents, et
   l'approximation suffit puisqu'elle sert de gabarit, pas de mesure. */
function labelBox(lb, dx, dy, align, baseline) {
  ctx.font = labelFont(lb);
  const w = ctx.measureText(lb.text).width;
  const h = lb.fontPx * 0.98;
  const cx = lb.x + dx, cy = lb.y + dy;

  let l = cx;
  if (align === 'right')  l = cx - w;
  if (align === 'center') l = cx - w / 2;

  let t = cy;
  if (baseline === 'bottom')     t = cy - h;
  if (baseline === 'middle')     t = cy - h / 2;
  if (baseline === 'alphabetic') t = cy - h * 0.78;

  return { l, t, r: l + w, b: t + h };
}

function boxIsFree(b) {
  // Une étiquette rognée par le bord est aussi illisible qu'une étiquette
  // superposée : le candidat est rejeté et le placement cherche ailleurs.
  if (b.l < 1 || b.r > sim.W - 1 || b.t < 1 || b.b > sim.H - 1) return false;
  const p = fs(LABEL_PAD);
  return !occupied.some(o => b.l < o.r + p && b.r > o.l - p &&
                             b.t < o.b + p && b.b > o.t - p);
}

function flushLabels() {
  labelQueue.sort((a, b) => (a.priority ?? 50) - (b.priority ?? 50));

  for (const lb of labelQueue) {
    // Ancre hors cadre : sans ce garde-fou, la recherche en couronne
    // ramènerait l'étiquette dans le canvas au bout d'un trait de rappel
    // pointant vers un point que l'on ne voit pas.
    if (lb.x < 0 || lb.x > sim.W || lb.y < 0 || lb.y > sim.H) continue;

    let box = null, leader = false;

    for (const p of lb.placements) {
      const b = labelBox(lb, p.dx, p.dy, p.align, p.baseline);
      if (boxIsFree(b)) { box = b; break; }
    }

    if (!box && lb.leader !== false) {
      for (const r of LEADER_RADII) {
        for (const d of LEADER_DIRS) {
          const k = (d.cx && d.cy) ? Math.SQRT1_2 : 1;   // diagonales à la même distance
          const b = labelBox(lb, fs(r) * d.cx * k, fs(r) * d.cy * k, d.align, 'middle');
          if (boxIsFree(b)) { box = b; leader = true; break; }
        }
        if (box) break;
      }
    }

    if (!box) {
      const p = lb.placements[0];
      box = labelBox(lb, p.dx, p.dy, p.align, p.baseline);
    }

    occupied.push(box);
    renderLabel(lb, box, leader);
  }

  labelQueue.length = 0;
}

function renderLabel(lb, box, leader) {
  ctx.save();

  if (leader) {
    // Le trait rejoint le point de la boîte le plus proche de l'ancre :
    // il reste court et n'entre jamais sous le texte.
    const ax = Math.max(box.l, Math.min(lb.x, box.r));
    const ay = Math.max(box.t, Math.min(lb.y, box.b));
    ctx.strokeStyle = lb.color;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth   = fs(1.1);
    ctx.beginPath(); ctx.moveTo(lb.x, lb.y); ctx.lineTo(ax, ay); ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.font = labelFont(lb);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.strokeStyle = HALO_COLOR;
  ctx.lineWidth   = Math.max(fs(2.5), lb.fontPx * 0.14);
  ctx.strokeText(lb.text, box.l, box.t);
  ctx.fillStyle = lb.color;
  ctx.fillText(lb.text, box.l, box.t);

  ctx.restore();
}

/* Jeu de quatre positions en coin autour d'une ancre, du coin préféré
   (prefX, prefY : +1 droite / bas, -1 gauche / haut) aux trois autres. */
function cornerPlacements(gapX, gapY, prefX = 1, prefY = -1) {
  const out = [];
  for (const sy of [prefY, -prefY]) {
    for (const sx of [prefX, -prefX]) {
      out.push({ dx: sx * gapX, dy: sy * gapY,
                 align: sx < 0 ? 'right' : 'left',
                 baseline: sy < 0 ? 'bottom' : 'top' });
    }
  }
  return out;
}

/* ─────────────────────────────────────────────────
   resize() — Adapte le canvas à la taille de la fenêtre.
   Ne détruit plus l'état : les positions sont en cm. Seul le cadrage
   est recalculé, en gardant immobile le point de scène qui occupait
   le centre du canvas.
───────────────────────────────────────────────────── */
function resize() {
  const area = document.getElementById('canvas-wrap');
  const W = area.clientWidth;
  const H = area.clientHeight;
  cv.width  = W * devicePixelRatio;
  cv.height = H * devicePixelRatio;
  cv.style.width  = W + 'px';
  cv.style.height = H + 'px';
  // setTransform et non scale : ctx.scale() se compose avec la transformation
  // déjà en place, et se multipliait donc à chaque redimensionnement.
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

  const first       = sim.W === 0;
  const cmAtCenter  = first ? 0 : pxToX(sim.W / 2);

  sim.W = W;
  sim.H = H;
  sim.axisY = H / 2;

  // Largeur de scène visible au zoom 1 : VIEW_SPAN_CM sur un canvas large,
  // resserrée sur les canvas étroits pour conserver au moins MIN_PX_PER_CM.
  const spanCm = Math.min(VIEW_SPAN_CM,
                          Math.max(MIN_SPAN_CM, W / MIN_PX_PER_CM));
  sim.baseScale = W / spanCm;

  // Demi-hauteur des lentilles, en PIXELS : fixe une fois la fenêtre
  // dimensionnée. La borne sur H évite que leurs pointes ou le faisceau de
  // rayons soient rognés en écran bas. applyScale() en déduit l'ouverture
  // en cm selon le zoom.
  sim.lensHpx = Math.min(LENS_RADIUS_MAX_CM * sim.baseScale, H * 0.42);
  applyScale();

  if (first) {
    sim.x1 = spanCm * 0.30;
    if (sim.systemMode === 'libre') sim.x2 = sim.x1 + sim.f1 + sim.f2 + 10;
    sim.xOeil = sim.x2 + 30;
    enforceLensDistance();
    centerScene();
  } else {
    sim.originXpx = W / 2 - cmAtCenter * sim.scale;
    clampPan();
  }

  compute();
  sim.rayMode === 'instant' ? draw() : restartAnim();
}

/* ═══════════════════════════════════════════════════
   DESSIN PRINCIPAL
════════════════════════════════════════════════════ */
function draw() {
  const { W, H } = sim;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = HALO_COLOR;
  ctx.fillRect(0, 0, W, H);

  resetLabels();

  drawGrid();
  drawAxis();
  drawFocalPoints();

  const rays = computeRays();
  sim._lastRays = rays;

  const construction = sim.rayMode === 'construction';
  if (construction) {
    drawConstruction(rays);   // construction.js : rayons, image, droite (B₁O₂) et α'
  } else {
    if (sim.rayMode === 'instant') {
      drawRaysInstant(rays);
    } else {
      drawRaysAnim(rays, sim.animT);
    }

    drawIntermediateImage();
    drawFinalImage();
    drawDirectionLine();
    drawOutputAngle();
  }

  drawLens(sim.x1, 'L₁', true);
  drawLens(sim.x2, 'L₂', false);
  drawAlphaArrows();
  if (!construction) drawOutputArrows();

  if (sim.oeilActif && sim.systemMode === 'lunette') {
    drawEye();
  }

  drawScaleBar();

  // Dernière étape : toutes les étiquettes déclarées ci-dessus sont placées
  // et tracées d'un coup, donc par-dessus rayons, lentilles et quadrillage.
  flushLabels();
}

/* ═══════════════════════════════════════════════════
   BARRE D'ÉCHELLE
   ─────────────────────────────────────────────────
   Puisque la molette change l'échelle, le schéma n'est plus lisible sans
   repère métrique explicite. On choisit dans la série 1-2-5 la plus grande
   longueur ronde qui tient sous BAR_MAX_PX, et on la dessine graduée en
   cinq intervalles, en bas à gauche du canvas.
════════════════════════════════════════════════════ */
const BAR_MAX_PX = 170;
const BAR_STEPS  = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000];

function drawScaleBar() {
  const { H, scale } = sim;

  // Plus grande graduation ronde dont la longueur reste sous le plafond.
  let stepCm = BAR_STEPS[0];
  for (const s of BAR_STEPS) {
    if (s * scale <= fs(BAR_MAX_PX)) stepCm = s; else break;
  }
  const lenPx = stepCm * scale;

  const x0    = fs(16);
  const y     = H - fs(20);
  const tickH = fs(6);

  const label = (stepCm < 1 ? stepCm.toFixed(1).replace('.', ',') : String(stepCm)) + ' cm';

  ctx.save();
  ctx.strokeStyle = '#7a6a52';
  ctx.fillStyle   = '#7a6a52';
  ctx.lineWidth   = fs(1.6);
  ctx.lineCap     = 'butt';
  ctx.textBaseline = 'alphabetic';

  // Trait principal + montants d'extrémité
  ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x0 + lenPx, y);
  ctx.moveTo(x0, y - tickH); ctx.lineTo(x0, y + tickH);
  ctx.moveTo(x0 + lenPx, y - tickH); ctx.lineTo(x0 + lenPx, y + tickH);
  ctx.stroke();

  // Graduations intermédiaires (cinquièmes), plus courtes
  ctx.lineWidth = fs(1);
  ctx.beginPath();
  for (let k = 1; k < 5; k++) {
    const xk = x0 + lenPx * k / 5;
    ctx.moveTo(xk, y); ctx.lineTo(xk, y - tickH * 0.6);
  }
  ctx.stroke();

  ctx.font = `${fs(12).toFixed(1)}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x0, y - tickH - fs(4));

  // Facteur de zoom, en retrait, seulement s'il diffère de 1.
  if (Math.abs(sim.zoom - 1) > 0.02) {
    ctx.fillStyle = 'rgba(122,106,82,0.65)';
    ctx.font = `${fs(11).toFixed(1)}px "Segoe UI", Arial, sans-serif`;
    ctx.fillText('×' + sim.zoom.toFixed(2).replace('.', ','), x0, y + tickH + fs(12));
  }
  ctx.restore();

  // La barre n'est pas une étiquette gérée, mais elle occupe le coin :
  // on l'interdit au placement pour qu'aucun texte ne vienne s'y poser.
  reserveBox(0, y - tickH - fs(20), x0 + lenPx + fs(8), H);
}

/* ── Retour au cadrage nominal : zoom 1, système centré ── */
function resetView() {
  centerScene();
  sim.rayMode === 'instant' ? draw() : restartAnim();
}

/* ─────────────────────────────────────────────────
   clientToCanvas() — Coordonnées écran → pixels canvas.
───────────────────────────────────────────────────── */
function clientToCanvas(clientX, clientY) {
  const rect = cv.getBoundingClientRect();
  return { x: clientX - rect.left, y: clientY - rect.top };
}

/* ── Quadrillage à pas adaptatif (série 1-2-5) ──
   Un pas fixe de 5 cm produit des lignes à 8 px d'écart sur un canvas
   étroit — le quadrillage vire au moiré — et des cases immenses en zoom
   avant. On monte donc dans la série jusqu'à obtenir au moins GRID_MIN_PX
   entre deux lignes, et on renforce une ligne sur cinq pour garder un
   repère de lecture. */
const GRID_MIN_PX = 9;
const GRID_STEPS  = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

function drawGrid() {
  const { W, H, scale, axisY, originXpx } = sim;

  let stepCm = GRID_STEPS[GRID_STEPS.length - 1];
  for (const s of GRID_STEPS) {
    if (s * scale >= GRID_MIN_PX) { stepCm = s; break; }
  }
  const minor = stepCm * scale;

  ctx.save();
  ctx.lineWidth = 0.5;
  for (const [period, color] of [[minor,     'rgba(180, 160, 130, 0.22)'],
                                 [minor * 5, 'rgba(180, 160, 130, 0.45)']]) {
    ctx.strokeStyle = color;
    ctx.beginPath();
    // Le quadrillage est calé sur le zéro de l'axe des cm et sur l'axe optique.
    const x0 = ((originXpx % period) + period) % period;
    for (let x = x0; x <= W; x += period) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    const y0 = ((axisY % period) + period) % period;
    for (let y = y0; y <= H; y += period) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
  }
  ctx.restore();
}

/* ── Axe optique ── */
function drawAxis() {
  const { W, axisY } = sim;
  ctx.save();
  ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = fs(1.5);
  ctx.beginPath(); ctx.moveTo(0, axisY); ctx.lineTo(W, axisY);
  ctx.stroke();
  ctx.restore();
}

/* ── Foyers F1, F'1, F2, F'2 ──
   Les quatre foyers se resserrent dès que les focales sont courtes ou les
   lentilles proches, et F'₁ se confond avec F₂ dans le réglage afocal —
   c'est-à-dire précisément dans la configuration étudiée. Aucun placement
   ne sépare deux points géométriquement confondus : on fusionne alors les
   étiquettes en une seule, « F'₁ = F₂ », qui énonce la condition étudiée
   au lieu de la masquer sous deux textes empilés.

   Le critère de fusion porte sur les CENTIMÈTRES, et l'égalité doit être
   rigoureuse : écrire « F'₁ = F₂ » pour deux foyers seulement voisins
   énoncerait une égalité fausse, ce qui est bien pire qu'un chevauchement.
   Deux écueils à éviter, donc :

     — un critère en pixels laisserait le dézoom fabriquer l'égalité, deux
       foyers distants de plusieurs centimètres pouvant tomber sous le seuil ;
     — la tolérance de sim.isAfocal (0,5 cm) sert à décider du tracé des
       rayons, pas à affirmer une égalité de points : en mode libre, un
       écart de 0,3 cm passe pour afocal alors que F'₁ et F₂ sont distincts.

   FOCUS_SAME_CM ne couvre donc que le bruit de l'arithmétique flottante.
   En mode lunette, enforceLensDistance() pose x₂ = x₁ + f₁ + f₂ et
   l'égalité est exacte ; en mode libre, elle ne l'est qu'exceptionnellement,
   et les deux étiquettes restent alors séparées — c'est le gestionnaire
   d'étiquettes qui les écarte, au besoin par un trait de rappel. */
const FOCUS_SAME_CM = 1e-6;

function drawFocalPoints() {
  const { f1, f2, x1, x2, axisY } = sim;

  const arm = fs(9);
  const gap = fs(8);

  const marks = [
    { cm: -f1, xLens: x1, text: 'F₁'  },
    { cm:  f1, xLens: x1, text: "F'₁" },
    { cm: -f2, xLens: x2, text: 'F₂'  },
    { cm:  f2, xLens: x2, text: "F'₂" },
  ]
    .map(m => ({ ...m, atCm: m.xLens + m.cm, x: xToPx(m.xLens + m.cm) }))
    .filter(m => m.x > -fs(20) && m.x < sim.W + fs(20))
    .sort((a, b) => a.atCm - b.atCm);

  // Regroupement des foyers rigoureusement confondus, dans l'ordre naturel
  // F₁, F'₁, F₂, F'₂.
  const groups = [];
  for (const m of marks) {
    const g = groups[groups.length - 1];
    if (g && Math.abs(m.atCm - g.atCm) <= FOCUS_SAME_CM) {
      g.parts.push(m);
    } else {
      groups.push({ atCm: m.atCm, x: m.x, parts: [m] });
    }
  }

  for (const g of groups) {
    ctx.save();
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = fs(2.5);
    ctx.beginPath();
    ctx.moveTo(g.x - arm, axisY); ctx.lineTo(g.x + arm, axisY);
    ctx.moveTo(g.x, axisY - arm); ctx.lineTo(g.x, axisY + arm);
    ctx.stroke();
    ctx.restore();

    // Un foyer objet s'écarte vers la gauche, un foyer image vers la droite :
    // l'étiquette reste ainsi du côté opposé à sa lentille.
    const ordered = g.parts.slice().sort((a, b) =>
      (a.xLens - b.xLens) || (a.cm - b.cm));
    const side = ordered[0].cm < 0 ? -1 : 1;

    const placements = [];
    for (const dy of [-gap, gap]) {
      for (const s of [side, -side]) {
        placements.push({ dx: s * gap, dy,
                          align: s < 0 ? 'right' : 'left',
                          baseline: dy < 0 ? 'bottom' : 'top' });
      }
    }

    pushLabel({
      text: ordered.map(m => m.text).join(' = '),
      x: g.x, y: axisY,
      color: '#1a1a1a',
      fontPx: fs(31),
      placements,
      priority: 40,
    });
  }
}

/* ── Lentille (double flèche verticale) ── */
function drawLens(xCm, label, isFirst) {
  const { axisY, lensHpx } = sim;
  const lensX = xToPx(xCm);
  const top = axisY - lensHpx;
  const bot = axisY + lensHpx;
  const aw  = fs(9);
  const ah  = fs(12);
  const col = isFirst ? '#8b2800' : '#1a4a8a';

  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = fs(2.5);

  ctx.beginPath(); ctx.moveTo(lensX, top); ctx.lineTo(lensX, bot); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lensX - aw, top + ah); ctx.lineTo(lensX, top); ctx.lineTo(lensX + aw, top + ah);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lensX - aw, bot - ah); ctx.lineTo(lensX, bot); ctx.lineTo(lensX + aw, bot - ah);
  ctx.stroke();

  ctx.restore();

  // L₁ / L₂, au-dessus de la pointe : de la place, donc servies en premier.
  pushLabel({
    text: label, x: lensX, y: top - fs(4),
    color: col, fontPx: fs(31),
    placements: [
      { dx: 0,        dy: 0, align: 'center', baseline: 'bottom' },
      { dx:  fs(12),  dy: 0, align: 'left',   baseline: 'bottom' },
      { dx: -fs(12),  dy: 0, align: 'right',  baseline: 'bottom' },
    ],
    priority: 5,
  });

  // O₁ / O₂ : de préférence vers l'extérieur du système, au-dessus de l'axe.
  const s0 = isFirst ? 1 : -1;
  pushLabel({
    text: isFirst ? 'O₁' : 'O₂', x: lensX, y: axisY,
    color: col, fontPx: fs(31),
    placements: cornerPlacements(fs(10), fs(6), s0, -1),
    priority: 30,
  });

  if (sim.legendeActif && sim.systemMode === 'lunette') {
    pushLabel({
      text: isFirst ? 'Objectif' : 'Oculaire', x: lensX, y: bot + fs(6),
      color: col, fontPx: fs(20), family: '"Segoe UI", Arial',
      placements: [
        { dx: 0,       dy: 0, align: 'center', baseline: 'top' },
        { dx:  fs(14), dy: 0, align: 'left',   baseline: 'top' },
        { dx: -fs(14), dy: 0, align: 'right',  baseline: 'top' },
      ],
      priority: 50,
    });
  }
}

/* ── Flèches A∞ et B∞ côté entrée ── */
function drawAlphaArrows() {
  const { alpha, axisY } = sim;
  const lensX1     = xToPx(sim.x1);
  const alphaRad   = alpha * Math.PI / 180;
  const arrowLen   = fs(36);
  const margin     = fs(18);
  const col        = '#7a8a96';

  const aY   = axisY - fs(28);
  const aX1  = margin + arrowLen;
  const aX2  = margin;

  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = fs(1.8); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(aX1, aY); ctx.lineTo(aX2, aY); ctx.stroke();
  drawArrowHead({ x: aX1, y: aY }, { x: aX2, y: aY }, col, true);
  ctx.restore();

  pushLabel({
    text: 'A∞', x: (aX1 + aX2) / 2, y: aY + fs(4),
    color: col, fontPx: fs(22), family: 'serif',
    placements: [
      { dx: 0, dy: 0,        align: 'center', baseline: 'top' },
      { dx: 0, dy: -fs(8),   align: 'center', baseline: 'bottom' },
    ],
    priority: 10,
  });

  const cos_a  = Math.cos(alphaRad);
  const sin_a  = Math.sin(alphaRad);
  const bX2    = margin;
  const bY2    = axisY - fs(80);
  const bX1    = bX2 + arrowLen * cos_a;
  const bY1    = bY2 + arrowLen * sin_a;

  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = fs(1.8); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bX1, bY1); ctx.lineTo(bX2, bY2); ctx.stroke();
  drawArrowHead({ x: bX1, y: bY1 }, { x: bX2, y: bY2 }, col, true);
  ctx.restore();

  const bLx = (bX1 + bX2) / 2;
  const bLy = Math.max(bY1, bY2) + fs(8);
  pushLabel({
    text: 'B∞', x: bLx, y: bLy,
    color: col, fontPx: fs(22), family: 'serif',
    placements: [
      { dx: 0, dy: 0, align: 'center', baseline: 'top' },
      { dx: fs(10), dy: 0, align: 'left', baseline: 'top' },
    ],
    priority: 10,
  });

  if (alpha !== 0) {
    if (sim.rayMode === 'anim' && sim.animT < (sim._fracL1 ?? 1.0)) return;
    if (sim.rayMode === 'construction' && sim.consT < 1) return;
    const arcR      = fs(30);
    const angleAxis = Math.PI;
    const angleRay  = Math.PI + alphaRad;
    const aStart    = alphaRad >= 0 ? angleAxis : angleRay;
    const aEnd      = alphaRad >= 0 ? angleRay  : angleAxis;
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = fs(1.5);
    ctx.beginPath(); ctx.arc(lensX1, axisY, arcR, aStart, aEnd); ctx.stroke();
    ctx.restore();

    const aMid = (aStart + aEnd) / 2;
    const lx = lensX1 + (arcR + fs(12)) * Math.cos(aMid);
    const ly = axisY  + (arcR + fs(12)) * Math.sin(aMid);
    pushLabel({
      text: 'α', x: lx, y: ly,
      color: col, fontPx: fs(25), family: 'serif',
      placements: [
        { dx: 0, dy: 0, align: 'center', baseline: 'middle' },
        { dx: (arcR + fs(12)) * Math.cos(aMid) * 0.4,
          dy: (arcR + fs(12)) * Math.sin(aMid) * 0.4,
          align: 'center', baseline: 'middle' },
      ],
      priority: 10,
    });
  }
}

/* ── Flèches A'∞ et B'∞ côté sortie (mode afocal) ── */
function drawOutputArrows() {
  if (!sim.isAfocal) return;
  if (sim.rayMode === 'anim' && sim.animT < 1.0) return;

  const { alpha, axisY, H, f1, f2 } = sim;
  const lensX2    = xToPx(sim.x2);
  const alphaRad  = alpha * Math.PI / 180;
  const alpha2Rad = Math.atan(-f1 / f2 * Math.tan(alphaRad));
  const arrowLen  = fs(36);
  const margin    = fs(18);
  const col       = '#7a8a96';

  const aY  = axisY + fs(28);
  const aX1 = margin + arrowLen;
  const aX2 = margin;

  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = fs(1.8); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(aX1, aY); ctx.lineTo(aX2, aY); ctx.stroke();
  drawArrowHead({ x: aX1, y: aY }, { x: aX2, y: aY }, col, true);
  ctx.restore();

  pushLabel({
    text: "A'∞", x: (aX1 + aX2) / 2, y: aY + fs(4),
    color: col, fontPx: fs(22), family: 'serif',
    placements: [
      { dx: 0, dy: 0,      align: 'center', baseline: 'top' },
      { dx: 0, dy: -fs(8), align: 'center', baseline: 'bottom' },
    ],
    priority: 10,
  });

  // Abscisse où l'on échantillonne le rayon virtuel pour poser B'∞ : à un
  // quart du canvas, mais toujours en amont de l'oculaire et jamais collée
  // au bord — l'ancienne valeur de 300 px tombait derrière L₂ sur un canvas
  // étroit, et contre le bord gauche sur un canvas large.
  const bTargetX = Math.max(fs(70), Math.min(sim.W * 0.25, lensX2 - fs(70)));
  let bRefY = axisY - fs(80);
  if (sim._lastRays) {
    const mainRay = sim._lastRays.find(r => r.isMain);
    if (mainRay) {
      const vSeg = mainRay.segs.find(s => s.virtual && s.pts[1] && s.pts[1].x < lensX2);
      if (vSeg) {
        const p0 = vSeg.pts[0], p1 = vSeg.pts[1];
        const t  = (bTargetX - p0.x) / (p1.x - p0.x);
        bRefY    = p0.y + t * (p1.y - p0.y);
      }
    }
  }
  bRefY = Math.max(fs(30), Math.min(H - fs(30), bRefY));

  const cos_a2 = Math.cos(alpha2Rad);
  const sin_a2 = Math.sin(alpha2Rad);
  const bX2 = bTargetX;
  const bY2 = bRefY;
  const bX1 = bX2 + arrowLen * cos_a2;
  const bY1 = bY2 + arrowLen * sin_a2;

  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = fs(1.8); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(bX1, bY1); ctx.lineTo(bX2, bY2); ctx.stroke();
  drawArrowHead({ x: bX1, y: bY1 }, { x: bX2, y: bY2 }, col, true);
  ctx.restore();

  const bLx = (bX1 + bX2) / 2;
  const bLy = Math.min(bY1, bY2) - fs(8);
  pushLabel({
    text: "B'∞", x: bLx, y: bLy,
    color: col, fontPx: fs(22), family: 'serif',
    placements: [
      { dx: 0, dy: 0, align: 'center', baseline: 'bottom' },
      { dx: fs(10), dy: 0, align: 'left', baseline: 'bottom' },
    ],
    priority: 10,
  });
}

/* ── Image intermédiaire A1B1 ── */
function drawIntermediateImage() {
  const { O1A1, h1, x1, axisY, rayMode, animT } = sim;
  if (!isFinite(O1A1) || Math.abs(O1A1) > FAR_CM) return;
  if (rayMode === 'anim' && animT < (sim._fracA1 ?? 1.0)) return;

  const x  = xToPx(x1 + O1A1);
  const yA = axisY;
  const yB = hToPx(h1);

  const isReal  = O1A1 > 0;
  const col     = isReal ? '#2a8060' : '#b04020';
  const dash    = isReal ? [] : [5, 4];
  const arrowDir = h1 >= 0 ? 1 : -1;

  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = fs(4); ctx.setLineDash(dash.map(fs));
  ctx.beginPath(); ctx.moveTo(x, yA); ctx.lineTo(x, yB); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - fs(7), yB + arrowDir * fs(12));
  ctx.lineTo(x, yB);
  ctx.lineTo(x + fs(7), yB + arrowDir * fs(12));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // A₁ se pose du côté opposé à la flèche, B₁ dans son prolongement.
  pushLabel({
    text: 'A₁', x, y: yA, color: col, fontPx: fs(31),
    placements: cornerPlacements(fs(6), fs(6), 1, h1 >= 0 ? 1 : -1),
    priority: 20,
  });
  pushLabel({
    text: 'B₁', x, y: yB, color: col, fontPx: fs(31),
    placements: cornerPlacements(fs(6), fs(8), 1, h1 >= 0 ? -1 : 1),
    priority: 20,
  });
}

/* ── Image finale A2B2 (mode non afocal) ── */
function drawFinalImage() {
  const { O2A2, h2, x2, isAfocal, rayMode, animT } = sim;
  if (isAfocal) return;
  if (!isFinite(O2A2) || Math.abs(O2A2) > FAR_CM) return;
  if (rayMode === 'anim' && animT < (sim._fracA2 ?? 1.0)) return;

  const x  = xToPx(x2 + O2A2);
  const yA = sim.axisY;
  const yB = hToPx(h2);

  const isReal = O2A2 > 0;
  const col    = isReal ? '#2a6aaa' : '#b04020';
  const dash   = isReal ? [] : [5, 4];
  const arrowDir = h2 >= 0 ? 1 : -1;

  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = fs(4); ctx.setLineDash(dash.map(fs));
  ctx.beginPath(); ctx.moveTo(x, yA); ctx.lineTo(x, yB); ctx.stroke();
  ctx.setLineDash([]);   // pointe toujours en trait plein
  ctx.beginPath();
  ctx.moveTo(x - fs(7), yB + arrowDir * fs(12));
  ctx.lineTo(x, yB);
  ctx.lineTo(x + fs(7), yB + arrowDir * fs(12));
  ctx.stroke();
  ctx.restore();

  pushLabel({
    text: 'A₂', x, y: yA, color: col, fontPx: fs(31),
    placements: cornerPlacements(fs(6), fs(6), 1, h2 >= 0 ? 1 : -1),
    priority: 20,
  });
  pushLabel({
    text: 'B₂', x, y: yB, color: col, fontPx: fs(31),
    placements: cornerPlacements(fs(6), fs(8), 1, h2 >= 0 ? -1 : 1),
    priority: 20,
  });
}

/* ── Trait de direction B1 → O2 ── */
function drawDirectionLine() {
  const { O1A1, h1, x1, x2, axisY, W, rayMode, animT } = sim;
  if (!isFinite(O1A1) || Math.abs(O1A1) > FAR_CM) return;
  if (Math.abs(h1) < 0.05) return;
  if (rayMode === 'anim' && animT < (sim._fracA1 ?? 1.0)) return;

  const xB1 = xToPx(x1 + O1A1);
  const yB1 = hToPx(h1);
  const xO2 = xToPx(x2);
  const yO2 = axisY;

  const dx = xO2 - xB1;
  const dy = yO2 - yB1;
  if (Math.abs(dx) < 0.1) return;

  // Le trait part du plus à gauche de B₁ et O₂ et file jusqu'au bord droit :
  // en démarrant systématiquement de B₁, la portion B₁O₂ n'était pas tracée
  // quand A₁ se formait au-delà de L₂ — soit justement quand ce repère sert.
  const xStart = Math.min(xB1, xO2);
  const yStart = yB1 + dy * (xStart - xB1) / dx;
  const yEnd   = yB1 + dy * (W - xB1) / dx;

  ctx.save();
  ctx.strokeStyle = 'rgba(160,160,160,0.55)';
  ctx.lineWidth = fs(1.2);
  ctx.setLineDash([fs(5), fs(5)]);
  ctx.beginPath();
  ctx.moveTo(xStart, yStart);
  ctx.lineTo(W, yEnd);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/* ── Arc d'angle de sortie (mode afocal) ── */
function drawOutputAngle() {
  if (!sim.isAfocal) return;
  if (sim.rayMode === 'anim' && sim.animT < (sim._fracA1 ?? 1.0)) return;

  const { f1, f2, alpha, axisY } = sim;
  const lensX2         = xToPx(sim.x2);
  const alphaRad       = alpha * Math.PI / 180;
  const alphaSortie    = -f1/f2 * Math.tan(alphaRad);
  const alphaSortieRad = Math.atan(alphaSortie);

  if (Math.abs(alphaSortieRad) > 0.005) {
    const arcR   = fs(sim.rayMode === 'construction' ? 64 : 32);
    const aStart = 0;
    const aEnd   = alphaSortieRad;

    ctx.save();
    ctx.strokeStyle = '#2a6aaa'; ctx.lineWidth = fs(1.5);
    ctx.beginPath(); ctx.arc(lensX2, axisY, arcR, aStart, aEnd, alphaSortieRad < 0); ctx.stroke();
    ctx.restore();

    const aMid = (aStart + aEnd) / 2;
    const lx = lensX2 + (arcR + fs(12)) * Math.cos(aMid);
    const ly = axisY  + (arcR + fs(12)) * Math.sin(aMid);
    pushLabel({
      text: "α'", x: lx, y: ly,
      color: '#2a6aaa', fontPx: fs(25), family: 'serif',
      placements: [
        { dx: 0, dy: 0, align: 'center', baseline: 'middle' },
        { dx: (arcR + fs(12)) * Math.cos(aMid) * 0.4,
          dy: (arcR + fs(12)) * Math.sin(aMid) * 0.4,
          align: 'center', baseline: 'middle' },
      ],
      priority: 10,
    });
  }
}

/* ── Œil : cristallin, rétine et image sur rétine ── */
function drawEye() {
  const { xOeil, axisY, EYE_IRIS_TO_LENS, EYE_FLENS, lensHpx } = sim;
  const crystalX = xToPx(xOeil + EYE_IRIS_TO_LENS);
  const retinaX  = xToPx(xOeil + EYE_IRIS_TO_LENS + EYE_FLENS);
  const eyeR     = lensHpx;

  ctx.save();

  // ── Cristallin ──
  const lensH = eyeR;
  const aw = fs(10), ah = fs(14);
  ctx.strokeStyle = '#5a3a8a'; ctx.lineWidth = fs(2.5);
  ctx.beginPath(); ctx.moveTo(crystalX, axisY - lensH); ctx.lineTo(crystalX, axisY + lensH); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(crystalX - aw, axisY - lensH + ah); ctx.lineTo(crystalX, axisY - lensH); ctx.lineTo(crystalX + aw, axisY - lensH + ah);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(crystalX - aw, axisY + lensH - ah); ctx.lineTo(crystalX, axisY + lensH); ctx.lineTo(crystalX + aw, axisY + lensH - ah);
  ctx.stroke();
  pushLabel({
    text: 'Cristallin', x: crystalX, y: axisY - lensH - fs(5),
    color: '#5a3a8a', fontPx: fs(20), family: '"Segoe UI", Arial',
    placements: cornerPlacements(fs(6), 0, -1, -1),
    priority: 50,
  });

  ctx.strokeStyle = '#888'; ctx.lineWidth = fs(1.2);
  ctx.beginPath();
  ctx.moveTo(retinaX - fs(5), axisY); ctx.lineTo(retinaX + fs(5), axisY);
  ctx.moveTo(retinaX, axisY - fs(5)); ctx.lineTo(retinaX, axisY + fs(5));
  ctx.stroke();

  // ── Rétine ──
  ctx.strokeStyle = '#c05020'; ctx.lineWidth = fs(4);
  ctx.beginPath();
  ctx.moveTo(retinaX, axisY - eyeR); ctx.lineTo(retinaX, axisY + eyeR);
  ctx.stroke();
  pushLabel({
    text: 'Rétine', x: retinaX, y: axisY - eyeR - fs(5),
    color: '#c05020', fontPx: fs(20), family: '"Segoe UI", Arial',
    placements: cornerPlacements(fs(6), 0, 1, -1),
    priority: 50,
  });

  // ── Image A₃B₃ sur la rétine ──
  const { OeyeA3, h3, rayMode, animT } = sim;
  if (isFinite(OeyeA3) && Math.abs(OeyeA3) < FAR_CM && isFinite(h3) && Math.abs(h3) > 0.001) {
    const showImg = (rayMode === 'instant') || (animT >= (sim._fracA3 ?? 1.0));
    if (showImg) {
      const imgX      = xToPx(xOeil + EYE_IRIS_TO_LENS + OeyeA3);
      const imgYA     = axisY;
      const imgYB     = hToPx(h3);
      const arrowDir  = h3 >= 0 ? 1 : -1;
      const imgIsReal = OeyeA3 > 0;
      const imgCol    = imgIsReal ? '#2a6aaa' : '#b04020';
      const imgDash   = imgIsReal ? [] : [4, 3];

      ctx.save();
      ctx.strokeStyle = imgCol; ctx.lineWidth = fs(2); ctx.setLineDash(imgDash.map(fs));
      ctx.beginPath(); ctx.moveTo(imgX, imgYA); ctx.lineTo(imgX, imgYB); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(imgX - fs(6), imgYB + arrowDir * fs(10));
      ctx.lineTo(imgX, imgYB);
      ctx.lineTo(imgX + fs(6), imgYB + arrowDir * fs(10));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      pushLabel({
        text: "A'", x: imgX, y: imgYA, color: imgCol, fontPx: fs(26),
        placements: cornerPlacements(fs(5), fs(5), 1, h3 >= 0 ? 1 : -1),
        priority: 20,
      });
      pushLabel({
        text: "B'", x: imgX, y: imgYB, color: imgCol, fontPx: fs(26),
        placements: cornerPlacements(fs(5), fs(6), 1, h3 >= 0 ? -1 : 1),
        priority: 20,
      });
    }
  }

  ctx.restore();
}

/* ═══════════════════════════════════════════════════
   CALCUL DES RAYONS
   ─────────────────────────────────────────────────
   Toute la géométrie est menée en centimètres (abscisse le long de
   l'axe, hauteur, pente sans dimension), et n'est convertie en pixels
   qu'au moment de fabriquer les points des segments.

   La marge MARGIN_PX suffit désormais de part et d'autre du canvas :
   la scène n'étant plus mise à l'échelle par une transformation, ce
   qui sort du cadre n'a aucune raison d'être tracé.
════════════════════════════════════════════════════ */
const MARGIN_PX = 80;

function computeRays() {
  const { f1, f2, alpha, nRays, x1, x2, W,
          oeilActif, systemMode, xOeil, EYE_IRIS_TO_LENS, EYE_FLENS } = sim;
  const alphaRad = alpha * Math.PI / 180;
  const tanAlpha = Math.tan(alphaRad);
  const d = getLensDistCm();

  const withEye   = oeilActif && systemMode === 'lunette';
  const crystalCm = xOeil + EYE_IRIS_TO_LENS;
  const retinaCm  = crystalCm + EYE_FLENS;
  const fEye      = EYE_FLENS;

  const xLeftPx  = -MARGIN_PX;
  const xRightPx = W + MARGIN_PX;
  const xLeftCm  = pxToX(xLeftPx);
  const xRightCm = pxToX(xRightPx);

  // Point (cm, cm) → point (px, px)
  const P = (xCm, hCm) => ({ x: xToPx(xCm), y: hToPx(hCm) });

  // ── Hauteurs yi des rayons sur L1, en cm ──
  // R suit le zoom : les lentilles gardent une hauteur fixe en pixels,
  // donc leur ouverture exprimée en centimètres varie.
  const R  = sim.lensRadiusCm;
  const Rc = R / 2;
  let yiList = [], colorList = [], isMainList = [];

  if (nRays === 3) {
    yiList    = [Rc, 0, -Rc];
    colorList = [...RAY_COLORS];
    isMainList = [true, true, true];
  } else {
    const positions = [];
    for (let k = 0; k < nRays; k++) {
      positions.push(-R + k * (2 * R) / (nRays - 1));
    }
    const canonical = [Rc, 0, -Rc];
    for (const c of canonical) {
      let bestIdx = 0, bestDist = Infinity;
      for (let i = 0; i < positions.length; i++) {
        const dd = Math.abs(positions[i] - c);
        if (dd < bestDist) { bestDist = dd; bestIdx = i; }
      }
      positions[bestIdx] = c;
    }
    positions.sort((a, b) => b - a);
    yiList = []; colorList = []; isMainList = [];
    for (const y of positions) {
      const idx = canonical.indexOf(y);
      if (idx >= 0) {
        yiList.push(y); colorList.push(RAY_COLORS[idx]); isMainList.push(true);
      } else {
        yiList.push(y); colorList.push('#7a8a96'); isMainList.push(false);
      }
    }
  }

  const O2A1 = sim.O1A1 - d;

  const rays = [];
  for (let ri = 0; ri < yiList.length; ri++) {
    const yi1    = yiList[ri];
    const color  = colorList[ri];
    const isMain = isMainList[ri];

    const slopeIn   = -tanAlpha;
    const slopeOut1 = slopeIn - yi1 / f1;
    const yi2       = yi1 + slopeOut1 * d;
    const slopeOut2 = slopeOut1 - yi2 / f2;

    const segs = [];

    // Rayon incident, venant de l'infini
    segs.push({ pts: [
      P(xLeftCm, yi1 + slopeIn * (xLeftCm - x1)),
      P(x1,      yi1)
    ], virtual: false });

    // L1 → L2
    segs.push({ pts: [ P(x1, yi1), P(x2, yi2) ], virtual: false });

    // Prolongement vers A1 quand l'image intermédiaire est au-delà de L2
    if (O2A1 > 0 && !sim.isAfocal && isFinite(O2A1) && Math.abs(O2A1) < FAR_CM) {
      segs.push({ pts: [
        P(x2,        yi2),
        P(x2 + O2A1, yi2 + slopeOut1 * O2A1)
      ], virtual: true });
    }

    if (withEye) {
      const O2toCrystalCm = crystalCm - x2;
      const yCrystal      = yi2 + slopeOut2 * O2toCrystalCm;
      const slopeEyeOut   = slopeOut2 - yCrystal / fEye;
      const yRetina       = yCrystal + slopeEyeOut * fEye;

      segs.push({ pts: [ P(x2, yi2), P(crystalCm, yCrystal) ], virtual: false });
      segs.push({ pts: [ P(crystalCm, yCrystal), P(retinaCm, yRetina) ], virtual: false });

      if (sim.isAfocal) {
        segs.push({ pts: [
          P(x2,      yi2),
          P(xLeftCm, yi2 + slopeOut2 * (xLeftCm - x2))
        ], virtual: true });
      }

    } else if (sim.isAfocal || !isFinite(sim.O2A2) || Math.abs(sim.O2A2) > FAR_CM) {
      segs.push({ pts: [
        P(x2,       yi2),
        P(xRightCm, yi2 + slopeOut2 * (xRightCm - x2))
      ], virtual: false });
      segs.push({ pts: [
        P(x2,      yi2),
        P(xLeftCm, yi2 + slopeOut2 * (xLeftCm - x2))
      ], virtual: true });
    } else if (sim.O2A2 > 0) {
      segs.push({ pts: [
        P(x2,            yi2),
        P(x2 + sim.O2A2, yi2 + slopeOut2 * sim.O2A2)
      ], virtual: false });
      segs.push({ pts: [
        P(x2 + sim.O2A2, yi2 + slopeOut2 * sim.O2A2),
        P(xRightCm,      yi2 + slopeOut2 * (xRightCm - x2))
      ], virtual: false });
    } else {
      segs.push({ pts: [
        P(x2,       yi2),
        P(xRightCm, yi2 + slopeOut2 * (xRightCm - x2))
      ], virtual: false });
      segs.push({ pts: [
        P(x2,            yi2),
        P(x2 + sim.O2A2, yi2 + slopeOut2 * sim.O2A2)
      ], virtual: true });
    }

    rays.push({ color, segs, isMain });
  }

  // L'animation avance par un front vertical (drawRaysAnim travaille en X) :
  // la longueur cumulée des rayons qui était calculée ici à chaque frame
  // n'était lue nulle part.
  sim._animXLeft  = xLeftPx;
  sim._animXRight = xRightPx;

  function fracAtX(targetXpx) {
    const range = xRightPx - xLeftPx;
    return Math.min(1.0, Math.max(0, (targetXpx - xLeftPx) / range));
  }

  sim._fracL1 = fracAtX(xToPx(x1));
  sim._fracA1 = fracAtX(xToPx(x1 + sim.O1A1));

  if (!sim.isAfocal && isFinite(sim.O2A2) && Math.abs(sim.O2A2) < FAR_CM) {
    sim._fracA2 = fracAtX(xToPx(x2 + sim.O2A2));
  } else {
    sim._fracA2 = 1.0;
  }

  if (withEye) {
    sim._fracA3 = fracAtX(xToPx(crystalCm + sim.OeyeA3));
  } else {
    sim._fracA3 = 1.0;
  }

  return rays;
}

/* ── Tracé instantané ── */
function drawRaysInstant(rays) {
  for (const ray of rays) {
    for (const seg of ray.segs) {
      drawSegment(seg.pts, ray.color, seg.virtual, 1.0, ray.isMain);
    }
  }
}

/* ── Tracé animé — front d'onde horizontal ── */
function drawRaysAnim(rays, t) {
  const xLeft  = sim._animXLeft  ?? -MARGIN_PX;
  const xRight = sim._animXRight ?? (sim.W + MARGIN_PX);
  const currentX = xLeft + t * (xRight - xLeft);

  for (const ray of rays) {
    const realSegs = ray.segs.filter(s => !s.virtual);
    for (const seg of realSegs) {
      const x0 = seg.pts[0].x;
      const x1 = seg.pts[seg.pts.length - 1].x;
      if (currentX <= x0) continue;
      if (currentX >= x1) {
        drawSegment(seg.pts, ray.color, false, 1.0, ray.isMain);
      } else {
        drawSegmentToX(seg.pts, ray.color, ray.isMain, currentX);
      }
    }
    if (t >= 1.0) {
      for (const seg of ray.segs.filter(s => s.virtual)) {
        drawSegment(seg.pts, ray.color, true, 1.0, ray.isMain);
      }
    }
  }
}

/* ── Longueur d'une polyligne ── */
function segLength(pts) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i-1].x, dy = pts[i].y - pts[i-1].y;
    l += Math.sqrt(dx*dx + dy*dy);
  }
  return l;
}

/* ── Dessine un segment avec progression frac ── */
function drawSegment(pts, color, virtual, frac, isMain = true) {
  if (pts.length < 2) return;
  const targetLen = frac * segLength(pts);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth   = fs(virtual ? 1.4 : (isMain ? 2.0 : 1.3));
  ctx.globalAlpha = virtual ? 0.5 : (isMain ? 1.0 : 0.65);
  ctx.lineCap = 'round';
  if (virtual) ctx.setLineDash([fs(6), fs(5)]);

  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  let covered = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i-1].x, dy = pts[i].y - pts[i-1].y;
    const sLen = Math.sqrt(dx*dx + dy*dy);
    const rem  = targetLen - covered;
    if (rem >= sLen) { ctx.lineTo(pts[i].x, pts[i].y); covered += sLen; }
    else { const t = rem / sLen; ctx.lineTo(pts[i-1].x + dx*t, pts[i-1].y + dy*t); break; }
  }
  ctx.stroke();

  if (frac >= 1.0 && !virtual) drawArrowHead(pts[pts.length-2], pts[pts.length-1], color, isMain);
  ctx.restore();
}

/* ── Tracé d'un segment jusqu'à un X donné ── */
function drawSegmentToX(pts, color, isMain, targetX) {
  if (pts.length < 2) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth   = fs(isMain ? 2.0 : 1.3);
  ctx.globalAlpha = isMain ? 1.0 : 0.65;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const x0 = pts[i-1].x, y0 = pts[i-1].y;
    const x1 = pts[i].x,   y1 = pts[i].y;
    if (targetX >= x1) {
      ctx.lineTo(x1, y1);
    } else {
      const t = (targetX - x0) / (x1 - x0);
      ctx.lineTo(x0 + t * (x1 - x0), y0 + t * (y1 - y0));
      break;
    }
  }
  ctx.stroke();
  ctx.restore();
}

/* ── Petite flèche directionnelle ── */
function drawArrowHead(from, to, color, isMain = true) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.sqrt(dx*dx + dy*dy);
  if (len < 2) return;
  const ux = dx/len, uy = dy/len;
  const mx = (from.x + to.x)/2, my = (from.y + to.y)/2;
  const aLen = fs(isMain ? 9 : 7), aHalf = fs(isMain ? 5 : 3.5);
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha = isMain ? 1.0 : 0.65;
  ctx.beginPath();
  ctx.moveTo(mx + ux*aLen/2, my + uy*aLen/2);
  ctx.lineTo(mx - ux*aLen/2 - uy*aHalf, my - uy*aLen/2 + ux*aHalf);
  ctx.lineTo(mx - ux*aLen/2 + uy*aHalf, my - uy*aLen/2 - ux*aHalf);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

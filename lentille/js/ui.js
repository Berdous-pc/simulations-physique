'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════
   ui.js — Interactions utilisateur de la simulation Lentille mince
   ─────────────────────────────────────────────────
   Dépend de : sim.js  (sim, compute, updatePanel, updateConjugaison, updateTableHeight, xToCm, cmToX, cmToY)
               draw.js (cv, draw, resize)
   Expose : restartAnim (appelé depuis draw.js via scope global)
════════════════════════════════════════════════════ */

/* ═══════════════════════════════════════════════════
   BOUCLE D'ANIMATION (mode Propagation)
════════════════════════════════════════════════════ */
function animLoop(ts) {
  if (!sim.animRunning) return;
  if (sim.lastTs === 0) sim.lastTs = ts;
  const dt = (ts - sim.lastTs) / 1000;
  sim.lastTs = ts;

  if (sim.animRewind) {
    // Le rembobinage utilise le même multiplicateur que la marche avant :
    // la vitesse de recul suit donc le curseur Vitesse.
    sim.animT = Math.max(0, sim.animT - dt * sim.animSpeed * sim.animSpeedMult);
    draw();
    if (sim.animT > 0) requestAnimationFrame(animLoop);
    else { sim.animRunning = false; draw(); }
    return;
  }

  if (sim.animPaused) {
    sim.animRunning = false;
    draw();
    return;
  }

  sim.animT = Math.min(sim.animT + dt * sim.animSpeed * sim.animSpeedMult, 1.0);
  draw();
  if (sim.animT < 1.0) {
    requestAnimationFrame(animLoop);
  } else {
    sim.animRunning = false;
    sim.animPaused  = true;
    const btn = document.getElementById('btn-pause-play');
    if (btn) { btn.textContent = trad('▶ Lancer'); btn.classList.remove('active'); }
    draw();
  }
}

/* ── Démarre l'animation depuis t=0 (respecte l'état pause) ── */
function startAnim() {
  sim.animT = 0; sim.lastTs = 0;
  if (!sim.animPaused) {
    sim.animRunning = true;
    requestAnimationFrame(animLoop);
  } else {
    sim.animRunning = false;
    draw();
  }
}

/* ── Redémarre l'animation depuis le début (changement de paramètre) ── */
function restartAnim() {
  if (sim.mode === 'anim') { sim.animRunning = false; startAnim(); }
  // Construction : on garde l'étape atteinte, seul le schéma est refait.
  else if (sim.mode === 'construction') draw();
}

/* ═══════════════════════════════════════════════════
   DRAG & DROP
════════════════════════════════════════════════════ */
let drag = null;
const DRAG_RADIUS = 18;

function hitTest(mx, my) {
  const { OA, OE, lensX, axisY } = sim;

  // Objet masqué : on ne saisit pas à la souris une flèche invisible.
  if (!sim.infini && !sim.hideObject) {
    const objX = cmToX(OA);
    const yA   = sim.axisY;
    const yB   = cmToY(sim.h);
    const yMin = Math.min(yA, yB) - DRAG_RADIUS;
    const yMax = Math.max(yA, yB) + DRAG_RADIUS;
    if (Math.abs(mx - objX) < DRAG_RADIUS && my >= yMin && my <= yMax) return 'obj';
  }

  // Lentille et écran partagent la même demi-hauteur, fixe en pixels.
  const lensHpx = sim.lensHpx;
  if (Math.abs(mx - lensX) < DRAG_RADIUS + 5 &&
      my >= axisY - lensHpx - DRAG_RADIUS &&
      my <= axisY + lensHpx + DRAG_RADIUS) return 'lens';

  if (sim.mode === 'construction') return null;   // écran non dessiné
  const scrX = cmToX(OE);
  if (Math.abs(mx - scrX) < DRAG_RADIUS &&
      my >= sim.axisY - lensHpx - DRAG_RADIUS &&
      my <= sim.axisY + lensHpx + DRAG_RADIUS) return 'screen';

  return null;
}

/* ═══════════════════════════════════════════════════
   AIMANTATION DE L'OBJET SUR LE FOYER OBJET
   ─────────────────────────────────────────────────
   Placer l'objet en F est l'une des configurations à retenir du cours :
   l'image part à l'infini, et A se confond avec F. Mais OA varie
   continûment sous la souris et ne tombe jamais sur l'égalité exacte — le
   réglage serait donc inatteignable, et il faudrait tolérer une égalité
   approchée pour afficher « F = A ».

   On aimante donc le glissement : au voisinage du foyer objet, OA y
   bascule exactement. L'égalité devient vraie dans le modèle et non
   seulement à l'écran, et draw.js peut fusionner les étiquettes sans rien
   approximer.

   Le seuil est en pixels, et c'est ici légitime : il déclenche un geste,
   il n'affirme aucune égalité. Le zoom change la facilité de l'accrochage,
   jamais la véracité de ce qui est affiché ensuite.
════════════════════════════════════════════════════ */
const FOCUS_SNAP_PX = 7;

function snapObjectAtFocus(oaCm) {
  // Position calée au millimètre : c'est la précision affichée (panneau et
  // tableau de conjugaison). Sans ce calage, un objet affiché à −4,0 cm
  // pouvait valoir −4,04 cm, et 1/OA ressortait à 0,248 au lieu de 0,250.
  oaCm = Math.round(oaCm * 10) / 10;
  const fEff   = sim.lensType === 'div' ? -sim.f : sim.f;
  const target = -fEff;
  // Pour une lentille divergente, le foyer objet est APRÈS la lentille :
  // l'objet, borné du côté des abscisses négatives, ne peut pas l'atteindre.
  if (target >= -0.5) return oaCm;
  return Math.abs(oaCm - target) < FOCUS_SNAP_PX / sim.scale ? target : oaCm;
}

cv.addEventListener('mousedown', e => {
  const rect = cv.getBoundingClientRect();
  const mx = e.clientX - rect.left, my = e.clientY - rect.top;

  const target = hitTest(mx, my);
  if (!target) return;
  if (target === 'screen' && sim.autoScreen) sim.autoScreen = false;
  drag = { target, startX: mx, startOA: sim.OA, startLens: sim.lensX, startOE: sim.OE };
  cv.style.cursor = 'grabbing';
  document.getElementById('drag-hint').classList.add('hidden');
});

cv.addEventListener('mousemove', e => {
  const rect = cv.getBoundingClientRect();
  const mx = e.clientX - rect.left, my = e.clientY - rect.top;

  if (!drag) {
    cv.style.cursor = hitTest(mx, my) ? 'ew-resize' : 'default';

    if (sim.multiPoints && sim._lastRays) {
      const HIT_DIST = 6;
      let found = -1;
      outer: for (const ray of sim._lastRays) {
        if (ray.groupId === -1) continue;
        for (const seg of ray.segs) {
          const pts = seg.pts;
          for (let i = 1; i < pts.length; i++) {
            const ax = pts[i-1].x, ay = pts[i-1].y;
            const bx = pts[i].x,   by = pts[i].y;
            const dx = bx - ax, dy = by - ay;
            const lenSq = dx*dx + dy*dy;
            let t = lenSq > 0 ? ((mx-ax)*dx + (my-ay)*dy) / lenSq : 0;
            t = Math.max(0, Math.min(1, t));
            const px = ax + t*dx, py = ay + t*dy;
            if (Math.sqrt((mx-px)**2 + (my-py)**2) < HIT_DIST) {
              found = ray.groupId; break outer;
            }
          }
        }
      }
      if (found !== sim.hoveredGroup) { sim.hoveredGroup = found; draw(); }
    }
    return;
  }

  const dx = mx - drag.startX;
  if (drag.target === 'obj') {
    sim.OA = Math.min(drag.startOA + dx / sim.scale, -0.5);
    sim.OA = Math.max(sim.OA, xToCm(10));
    sim.OA = snapObjectAtFocus(sim.OA);
  } else if (drag.target === 'lens') {
    sim.lensX = Math.max(sim.W * 0.1, Math.min(sim.W * 0.9, drag.startLens + dx));
  } else if (drag.target === 'screen') {
    sim.OE = Math.max(0.5, drag.startOE + dx / sim.scale);
  }

  compute();
  if (sim.mode === 'instant') draw();
  else if (drag.target === 'screen') draw();
  else { sim.animT = 0; draw(); }
});

cv.addEventListener('mouseup',    () => { drag = null; cv.style.cursor = 'default'; });
cv.addEventListener('mouseleave', () => {
  if (drag) { drag = null; cv.style.cursor = 'default'; }
  if (sim.hoveredGroup !== -1) { sim.hoveredGroup = -1; draw(); }
});

cv.addEventListener('touchstart', e => {
  e.preventDefault();
  const t = e.touches[0], rect = cv.getBoundingClientRect();
  const mx = t.clientX - rect.left, my = t.clientY - rect.top;
  const target = hitTest(mx, my);
  if (!target) return;
  drag = { target, startX: mx, startOA: sim.OA, startLens: sim.lensX, startOE: sim.OE };
  document.getElementById('drag-hint').classList.add('hidden');
}, { passive: false });

cv.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!drag) return;
  const t = e.touches[0], rect = cv.getBoundingClientRect();
  const dx = t.clientX - rect.left - drag.startX;
  if (drag.target === 'obj')    { sim.OA = snapObjectAtFocus(Math.max(Math.min(drag.startOA + dx/sim.scale, -0.5), xToCm(10))); }
  else if (drag.target === 'lens')   { sim.lensX = Math.max(sim.W*0.1, Math.min(sim.W*0.9, drag.startLens+dx)); }
  else if (drag.target === 'screen') { sim.OE = Math.max(0.5, drag.startOE + dx/sim.scale); }
  compute(); draw();
}, { passive: false });

cv.addEventListener('touchend', () => { drag = null; pinch = null; });

/* ═══════════════════════════════════════════════════
   ZOOM DE LA SCÈNE
   ─────────────────────────────────────────────────
   Molette (ou pincement à deux doigts) : change l'échelle cm → px
   autour du centre optique O. La lentille et l'écran gardant une
   taille fixe, c'est la portion de scène couverte qui varie — d'où
   un cadrage utilisable aussi bien pour f' = 3 cm que f' = 200 cm.
════════════════════════════════════════════════════ */
function applyZoom(factor) {
  if (!setZoom(sim.zoom * factor)) return;
  compute();
  draw();
}

cv.addEventListener('wheel', e => {
  e.preventDefault();
  if (drag) return;
  applyZoom(e.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP);
}, { passive: false });

// Double-clic hors élément draggable : retour à l'échelle nominale.
cv.addEventListener('dblclick', e => {
  const rect = cv.getBoundingClientRect();
  if (hitTest(e.clientX - rect.left, e.clientY - rect.top)) return;
  applyZoom(1 / sim.zoom);
});

let pinch = null;

function pinchDist(e) {
  const dx = e.touches[0].clientX - e.touches[1].clientX;
  const dy = e.touches[0].clientY - e.touches[1].clientY;
  return Math.hypot(dx, dy);
}

cv.addEventListener('touchstart', e => {
  if (e.touches.length !== 2) return;
  e.preventDefault();
  drag  = null;
  pinch = { dist: pinchDist(e), zoom: sim.zoom };
}, { passive: false });

cv.addEventListener('touchmove', e => {
  if (!pinch || e.touches.length !== 2) return;
  e.preventDefault();
  const d = pinchDist(e);
  if (pinch.dist < 1) return;
  if (setZoom(pinch.zoom * d / pinch.dist)) { compute(); draw(); }
}, { passive: false });

/* ═══════════════════════════════════════════════════
   BOUTONS SUPERPOSÉS AU CANVAS
   (repli des cadres Objet / Image, écran automatique)
════════════════════════════════════════════════════ */
document.getElementById('btn-obj-collapse').addEventListener('click', () => {
  sim.objCollapsed = !sim.objCollapsed;
  draw();
});

document.getElementById('btn-img-collapse').addEventListener('click', () => {
  sim.imgCollapsed = !sim.imgCollapsed;
  draw();
});

document.getElementById('btn-auto-screen').addEventListener('click', () => {
  sim.autoScreen = !sim.autoScreen;
  compute();
  draw();
});

/* ═══════════════════════════════════════════════════
   CONTRÔLES DU PANNEAU
════════════════════════════════════════════════════ */

function setMode(mode) {
  const avant = sim.mode;
  if (mode === 'construction' && avant === mode) return;
  if (mode === 'construction') consEntrer();
  sim.mode = mode;
  if (avant === 'construction') consQuitter();
  document.getElementById('btn-instant').classList.toggle('active', mode === 'instant');
  document.getElementById('btn-anim').classList.toggle('active',    mode === 'anim');
  const cons = mode === 'construction';
  document.getElementById('btn-construction').classList.toggle('active', cons);
  document.getElementById('row-speed').style.display = mode === 'instant' ? 'none' : '';
  document.getElementById('cmd-propagation').style.display  = cons ? 'none' : '';
  document.getElementById('cmd-construction').style.display = cons ? '' : 'none';
  document.getElementById('cons-bandeau').style.display     = cons ? '' : 'none';

  // Tant que l'animation vers l'infini tourne, ses deux boutons restent
  // actifs : les griser enfermerait l'utilisateur (les curseurs f', AB et
  // nb de rayons sont verrouillés pendant toute la durée de l'animation).
  const inPropag = (mode !== 'instant');
  document.getElementById('btn-infini-anim').disabled =
    sim.infiniAnim ? false : (inPropag || sim.infini);
  document.getElementById('btn-infini-play').disabled = !sim.infiniAnim;

  if (cons || avant === 'construction') {
    // Le bandeau prend de la hauteur au canvas. resize() recentre la lentille :
    // on lui rend la position choisie.
    const lensX = sim.lensX;
    resize();
    sim.lensX = lensX;
  }
  if (cons) { draw(); return; }

  if (mode === 'instant') {
    sim.animRunning = false;
    draw();
  } else {
    sim.animPaused = true;
    const btn = document.getElementById('btn-pause-play');
    if (btn) { btn.textContent = trad('▶ Lancer'); btn.classList.remove('active'); }
    startAnim();
  }
}

function setLensType(type) {
  sim.lensType = type;
  document.getElementById('btn-conv').classList.toggle('active', type === 'conv');
  document.getElementById('btn-div').classList.toggle('active',  type === 'div');
  // Vestige de l'ancien bandeau <header> (supprimé, cf. charte) : l'élément
  // peut ne pas exister, on protège pour ne pas interrompre la fonction.
  const headerTitle = document.getElementById('header-title');
  if (headerTitle) headerTitle.textContent =
    type === 'conv' ? trad('Lentille mince convergente') : trad('Lentille mince divergente');
  Saisie.maj();
  compute();
  sim.mode === 'instant' ? draw() : restartAnim();
}

function onSliderF(val) {
  sim.f = parseFloat(val);
  Saisie.maj();
  compute();
  sim.mode === 'instant' ? draw() : restartAnim();
}

// Dernière valeur brute retenue, pour savoir dans quel sens on franchit 0.
let lastABRaw = 30;

function onSliderAB(rawVal) {
  let raw = parseFloat(rawVal);
  // Un objet de taille nulle n'a pas de sens : on franchit 0 dans le sens du
  // déplacement au lieu de sauter systématiquement vers +1 cm, et on recale le
  // curseur — sinon le thumb restait sur 0 pendant que l'étiquette affichait +1,0.
  if (raw === 0) {
    raw = lastABRaw > 0 ? -2 : 2;
    document.getElementById('sl-h').value = raw;
  }
  lastABRaw = raw;
  sim.h = raw / 2;
  Saisie.maj();
  compute();
  sim.mode === 'instant' ? draw() : restartAnim();
}

function onSliderNRays(val) {
  sim.nRays = parseInt(val);
  document.getElementById('lbl-nrays').textContent = sim.nRays;
  sim.mode === 'instant' ? draw() : restartAnim();
}

function onSliderAlpha(val) {
  // Le champ montre la valeur absolue ; sim.alpha garde le sens d'inclinaison.
  sim.alpha = -parseFloat(val);
  Saisie.maj();
  compute();
  sim.mode === 'instant' ? draw() : restartAnim();
}

function togglePausePlay() {
  sim.animPaused = !sim.animPaused;
  const btn = document.getElementById('btn-pause-play');
  if (sim.animPaused) {
    btn.textContent = trad('▶ Lancer'); btn.classList.remove('active');
    sim.animRunning = false;
  } else {
    btn.textContent = trad('⏸ Pause'); btn.classList.add('active');
    // L'animation terminée reste à animT = 1 : sans remise à zéro, Play
    // n'aurait plus aucun effet une fois la propagation arrivée au bout.
    if (sim.animT >= 1.0) sim.animT = 0;
    if (sim.mode === 'anim' && !sim.animRunning) {
      sim.animRunning = true; sim.lastTs = 0;
      requestAnimationFrame(animLoop);
    }
  }
}

function resetAnim() {
  sim.animRewind = false;
  sim.animT      = 0;
  sim.animRunning = false;
  document.getElementById('speed-rewind').classList.remove('active');
  if (!sim.animPaused && sim.mode === 'anim') {
    sim.animRunning = true; sim.lastTs = 0;
    requestAnimationFrame(animLoop);
  } else {
    draw();
  }
}

function setHideObject(hidden) {
  sim.hideObject = hidden;
  draw();
}

function toggleMultiPoints() {
  sim.multiPoints = !sim.multiPoints;
  const btn = document.getElementById('btn-multipoints');
  btn.textContent = sim.multiPoints ? trad('Points sources sur tout l\'objet : OUI') : trad('Points sources sur tout l\'objet : NON');
  if (sim.multiPoints) btn.classList.add('active'); else btn.classList.remove('active');
  sim.mode === 'instant' ? draw() : restartAnim();
}

function toggleConjugaison() {
  sim.conjugaison = !sim.conjugaison;
  const btn = document.getElementById('btn-conjugaison');
  btn.textContent = sim.conjugaison ? trad('Relation de conjugaison : OUI') : trad('Relation de conjugaison : NON');
  if (sim.conjugaison) btn.classList.add('active'); else btn.classList.remove('active');
  const tbl = document.getElementById('conjugaison-table');
  if (sim.conjugaison) {
    tbl.classList.add('visible');
    updateConjugaison();
    updateTableHeight();
  } else {
    tbl.classList.remove('visible');
  }
}

/* ═══════════════════════════════════════════════════
   ANIMATION "OBJET VERS L'INFINI"
════════════════════════════════════════════════════ */

function infiniAnimSetControls(animRunning) {
  const disabled = animRunning;
  document.getElementById('sl-h').disabled     = disabled;
  document.getElementById('sl-f').disabled     = disabled;
  document.getElementById('sl-nrays').disabled = disabled;
  document.getElementById('btn-conv').disabled = disabled;
  document.getElementById('btn-div').disabled  = disabled;

  const btnAnim = document.getElementById('btn-infini-anim');
  btnAnim.textContent = animRunning ? trad('⏹ Arrêter') : trad('▶ Animation');
  if (animRunning) btnAnim.classList.add('active'); else btnAnim.classList.remove('active');

  const btnPlay = document.getElementById('btn-infini-play');
  btnPlay.disabled    = !animRunning;
  btnPlay.textContent = trad('⏸ Pause');
  btnPlay.classList.remove('active');
}

function animerVersInfini() {
  const btnInfini = document.getElementById('btn-infini');
  const rowH      = document.getElementById('row-h');
  const rowAlpha  = document.getElementById('row-alpha');
  const slAlpha   = document.getElementById('sl-alpha');

  const OA_INFINI = -2000;
  const T_HOLD    = 0.5;
  const T_MOVE    = 10.0;
  const T_TOTAL   = T_HOLD + T_MOVE;

  const OA_START = sim.OA;
  btnInfini.textContent = trad('Objet à l\'infini : OUI');
  btnInfini.classList.add('active');
  btnInfini.disabled    = true;
  rowH.classList.add('disabled');
  sim.infiniAnim        = true;
  sim.infiniAnimPaused  = false;
  infiniAnimSetControls(true);
  compute(); draw();

  const invStart = 1 / OA_START;
  const invEnd   = 1 / OA_INFINI;
  let elapsed = 0, lastTs = 0;

  function step(ts) {
    if (!sim.infiniAnim) return;
    if (sim.infiniAnimPaused) { lastTs = 0; requestAnimationFrame(step); return; }
    if (lastTs === 0) lastTs = ts;
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    elapsed = Math.min(elapsed + dt, T_TOTAL);

    if (elapsed > T_HOLD) {
      const u = (elapsed - T_HOLD) / T_MOVE;
      sim.OA  = 1 / (invStart + (invEnd - invStart) * Math.min(u, 1));
    }
    compute(); draw();

    if (elapsed < T_TOTAL) {
      requestAnimationFrame(step);
    } else {
      sim.infiniAnim       = false;
      sim.infiniAnimPaused = false;
      sim.infini           = true;
      sim.alpha            = 0;
      // Le curseur α conservait sinon sa valeur précédente alors que les
      // rayons repartent à 0° : l'affichage mentait sur l'état réel.
      slAlpha.value = 0;
      Saisie.maj();

      btnInfini.textContent = trad('Objet à l\'infini : OUI');
      btnInfini.classList.add('active');
      btnInfini.disabled    = false;
      rowAlpha.classList.remove('disabled');
      slAlpha.disabled = false;

      infiniAnimSetControls(false);
      document.getElementById('btn-infini-play').disabled = true;
      document.getElementById('btn-infini-anim').disabled = (sim.mode === 'anim') || sim.infini;

      compute();
      sim.mode === 'instant' ? draw() : restartAnim();
    }
  }
  requestAnimationFrame(step);
}

function toggleInfiniAnim() {
  if (sim.infiniAnim) {
    sim.infiniAnim       = false;
    sim.infiniAnimPaused = false;
    sim.infini           = false;
    sim.OA               = sim.OA_DEFAULT;

    const btnInfini = document.getElementById('btn-infini');
    btnInfini.textContent = trad('Objet à l\'infini : NON');
    btnInfini.classList.remove('active');
    btnInfini.disabled    = false;
    document.getElementById('row-h').classList.remove('disabled');
    document.getElementById('sl-h').disabled = false;
    document.getElementById('row-alpha').classList.add('disabled');
    document.getElementById('sl-alpha').disabled = true;

    infiniAnimSetControls(false);
    document.getElementById('btn-infini-play').disabled = true;

    compute();
    sim.mode === 'instant' ? draw() : restartAnim();
  } else {
    if (sim.infini) return;
    animerVersInfini();
  }
}

function toggleInfiniPlay() {
  if (!sim.infiniAnim) return;
  sim.infiniAnimPaused = !sim.infiniAnimPaused;
  const btn = document.getElementById('btn-infini-play');
  btn.textContent = sim.infiniAnimPaused ? trad('▶ Reprendre') : trad('⏸ Pause');
  if (sim.infiniAnimPaused) btn.classList.add('active'); else btn.classList.remove('active');
}

function toggleInfini() {
  const btn      = document.getElementById('btn-infini');
  const rowH     = document.getElementById('row-h');
  const rowAlpha = document.getElementById('row-alpha');
  const slAlpha  = document.getElementById('sl-alpha');

  if (!sim.infini) {
    sim.infini = true;
    btn.textContent = trad('Objet à l\'infini : OUI');
    btn.classList.add('active');
    rowH.classList.add('disabled');
    document.getElementById('sl-h').disabled = false;
    rowAlpha.classList.remove('disabled');
    slAlpha.disabled = false;
  } else {
    sim.infini = false;
    btn.textContent = trad('Objet à l\'infini : NON');
    btn.classList.remove('active');
    rowH.classList.remove('disabled');
    document.getElementById('sl-h').disabled = false;
    rowAlpha.classList.add('disabled');
    slAlpha.disabled = true;
    sim.OA = sim.OA_DEFAULT;
  }

  document.getElementById('btn-infini-anim').disabled = sim.infini;
  compute();
  sim.mode === 'instant' ? draw() : restartAnim();
}

/* ═══════════════════════════════════════════════════
   SLIDER VITESSE CUSTOM
════════════════════════════════════════════════════ */
/* Les valeurs collent aux étiquettes : « ×1 » doit vraiment valoir 1, sinon
   le simple fait de toucher le curseur ralentit l'animation. */
const SPEED_VALS   = [0.1, 0.25, 0.5, 0.75, 1.0];
const SPEED_LABELS = SPEED_VALS.map(v => '×' + I18n.decimal(v));

(function () {
  let isDragging = false;
  let isRewind   = false;
  let speedIdx   = SPEED_VALS.length - 1;   // le curseur démarre à fond à droite

  function setSpeedIdx(idx) {
    speedIdx = idx;
    sim.animSpeedMult = SPEED_VALS[idx];
    document.getElementById('lbl-speed').textContent = SPEED_LABELS[idx];
    updateThumb(idx / (SPEED_VALS.length - 1) * 100);
    if (sim.mode === 'anim' && !sim.animRunning && !sim.animPaused) {
      sim.animRunning = true; sim.lastTs = 0;
      requestAnimationFrame(animLoop);
    }
  }

  // Utilisé par l'aide pour repartir à la vitesse ×1 (js/aide-contenu.js)
  window.reglerVitesse = setSpeedIdx;

  function updateThumb(pct) {
    const track = document.getElementById('speed-track');
    const thumb = document.getElementById('speed-thumb');
    const fill  = document.getElementById('speed-fill');
    if (!track) return;
    thumb.style.left = pct + '%';
    fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function pctFromEvent(e, track) {
    const rect = track.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    return (clientX - rect.left) / rect.width * 100;
  }

  function pctToIdx(pct) {
    const idx = Math.round(pct / 100 * (SPEED_VALS.length - 1));
    return Math.max(0, Math.min(SPEED_VALS.length - 1, idx));
  }

  function startRewind() {
    if (isRewind) return;
    isRewind = true;
    sim.animRewind = true;
    document.getElementById('lbl-speed').textContent = '⏪';
    document.getElementById('speed-rewind').classList.add('active');
    if (sim.mode === 'anim' && !sim.animRunning) {
      sim.animRunning = true; sim.lastTs = 0;
      requestAnimationFrame(animLoop);
    }
  }

  function stopRewind() {
    if (!isRewind) return;
    isRewind = false;
    sim.animRewind = false;
    document.getElementById('speed-rewind').classList.remove('active');
    // On restitue l'étiquette de la graduation choisie : l'ancienne version
    // retombait silencieusement sur la plus lente.
    document.getElementById('lbl-speed').textContent = SPEED_LABELS[speedIdx];
    // Le rembobinage a pu vider la boucle en atteignant t = 0 : on la relance
    // si la lecture était en cours.
    if (sim.mode === 'anim' && !sim.animPaused && !sim.animRunning && sim.animT < 1.0) {
      sim.animRunning = true; sim.lastTs = 0;
      requestAnimationFrame(animLoop);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const track = document.getElementById('speed-track');
    const thumb = document.getElementById('speed-thumb');
    if (!track) return;

    function onDown(e) {
      isDragging = true;
      thumb.style.cursor = 'grabbing';
      setSpeedIdx(pctToIdx(pctFromEvent(e, track)));
      if (e.cancelable) e.preventDefault();
    }

    function onMove(e) {
      if (!isDragging) return;
      setSpeedIdx(pctToIdx(pctFromEvent(e, track)));
      if (e.cancelable) e.preventDefault();
    }

    function onUp() {
      stopRewind();
      if (!isDragging) return;
      isDragging = false;
      thumb.style.cursor = 'grab';
    }

    track.addEventListener('mousedown', onDown);
    thumb.addEventListener('mousedown', onDown);
    track.addEventListener('touchstart', onDown, { passive: false });
    thumb.addEventListener('touchstart', onDown, { passive: false });

    // Rembobinage : bouton à maintenir. L'ancienne version imposait de tirer
    // le thumb hors de la piste jusque sur l'icône — indécouvrable.
    const rew = document.getElementById('speed-rewind');
    rew.addEventListener('mousedown',  e => { e.preventDefault(); startRewind(); });
    rew.addEventListener('touchstart', e => { e.preventDefault(); startRewind(); },
                         { passive: false });

    document.addEventListener('mousemove',   onMove);
    document.addEventListener('mouseup',     onUp);
    document.addEventListener('touchmove',   onMove, { passive: false });
    document.addEventListener('touchend',    onUp);
    document.addEventListener('touchcancel', onUp);
  });
})();

/* ═══════════════════════════════════════════════════
   SAISIE AU CLAVIER (champs à côté des curseurs, saisie/saisie.js)
   ─────────────────────────────────────────────────
   Le champ appelle la même fonction que le curseur, avec la valeur exacte.
════════════════════════════════════════════════════ */
Saisie.lier({
  champ: 'num-f', curseur: 'sl-f', min: -200, max: 200,
  // Le signe est celui du type de lentille : on ne règle que la valeur absolue
  lire: () => fmtSigne(sim.lensType === 'div' ? -sim.f : sim.f, 1),
  regler: v => {
    const f = Math.max(1, Math.abs(v));
    document.getElementById('sl-f').value = f;
    onSliderF(f);
  },
});
Saisie.lier({
  champ: 'num-h', curseur: 'sl-h', min: -50, max: 50, sansZero: () => true,
  lire: () => fmtSigne(sim.h, 1),
  regler: v => {
    if (v === 0) return;                 // un objet de taille nulle n'a pas de sens
    document.getElementById('sl-h').value = 2 * v;   // le curseur compte en demi-centimètres
    onSliderAB(2 * v);
  },
});
Saisie.lier({
  champ: 'num-alpha', curseur: 'sl-alpha', min: -45, max: 45,
  lire: () => String(Math.abs(sim.alpha)).replace('.', I18n.virgule),
  regler: (v, txt) => {
    // Sans signe écrit, le sens d'inclinaison ne change pas
    const a = /^[+−–-]/.test(txt) ? v : (sim.alpha > 0 ? -v : v);
    document.getElementById('sl-alpha').value = a;
    onSliderAlpha(a);
  },
});

/* ═══════════════════════════════════════════════════
   RESIZE
════════════════════════════════════════════════════ */
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(resize, 60);
});

/* ═══════════════════════════════════════════════════
   INITIALISATION
════════════════════════════════════════════════════ */
resize();
document.getElementById('row-speed').style.display = 'none';
document.addEventListener('DOMContentLoaded', () => {
  const thumb = document.getElementById('speed-thumb');
  if (thumb) thumb.style.left = '100%';
});
setTimeout(() => { document.getElementById('drag-hint').classList.add('hidden'); }, 5000);

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  marche.js — Différence de marche en un point M de l'écran (vue Écran,
//  lumière monochromatique)
//
//  Un point M se déplace sur la figure et un encart schématique montre les
//  deux trajets S₁M et S₂M, et leur différence δ. L'encart n'est PAS à
//  l'échelle, et ne peut pas l'être : b ≈ 0,2 mm pour D ≈ 3 m. Ses angles et
//  la longueur du segment δ sont donc exagérés ; les valeurs, elles, sont
//  exactes et ne s'affichent que dans la section Valeurs, repliable (le prof
//  choisit de les montrer ou non).
//
//  Dépend de : sim.js, scene.js (fracXVueEcran, canvasEl), graph.js
//  (drawIntensityGraph). Chargé après graph.js, avant ui.js.
// ═══════════════════════════════════════════════════════════════════════

const MARCHE_SNAP_PX = 6;        // aimantation de M sur les franges (Alt pour l'éviter)
const MARCHE_TOL_RATIO = 0.03;   // tolérance sur δ/λ pour conclure (comme en 1D)
const MARCHE_COL_S1 = '#ff9a4d', MARCHE_COL_S2 = '#ff6fa6'; // teintes de S₁/S₂ en ondes de surface, éclaircies pour le fond sombre
const MARCHE_COL_DELTA = '#5ff0c8';
const MARCHE_COL_AXE = '#cfe0ec';
const MARCHE_POLICE = '"Segoe UI", Arial, sans-serif';

let marcheActive = false;
let marcheX = 0;                 // abscisse de M sur l'écran (m), 0 au centre de la figure
let marcheGlisse = false;
let marcheEncart = null;         // cadre de l'encart (px), pour ne pas y déplacer M
let marcheOverlayVide = true;

// δ (m) = b·sin θ ≈ b·x / D, algébrique (positive si M est du côté de S₂). sin θ exact, comme
// la figure (cf. sim.js → facteurInterference), pour que les deux coïncident jusqu'aux bords.
function differenceDeMarche(x_m) {
  return sim.b * 1e-6 * x_m / Math.hypot(x_m, sim.D);
}

// Abscisse (m) de la frange brillante ou sombre (δ multiple de λ/2) la plus proche de x
function frangeLaPlusProche(x_m) {
  const demiLambda = sim.lambda * 1e-9 / 2;
  const s = Math.round(differenceDeMarche(x_m) / demiLambda) * demiLambda / (sim.b * 1e-6);
  return sim.D * s / Math.sqrt(1 - s * s);
}

function toggleMarche() {
  marcheActive = !marcheActive;
  syncMarcheUI();
}

// Coupe l'option (RAZ, changement de vue, lumière blanche) et ramène M au centre
function annulerMarche() {
  marcheActive = false;
  marcheX = 0;
  marcheGlisse = false;
  syncMarcheUI();
}

// Bouton visible seulement en vue Écran et en monochromatique : il occupe la place du bouton
// « Décomposer », réservé à la lumière blanche. L'option se coupe avec le bouton.
function syncBoutonMarche() {
  const dispo = sim.view === 'screen' && sim.lightSource === 'mono';
  document.getElementById('marche-buttons').classList.toggle('visible', dispo);
  if (!dispo && marcheActive) annulerMarche();
}

function syncMarcheUI() {
  document.getElementById('btn-marche').classList.toggle('active', marcheActive);
  const zone = document.getElementById('scene-area'), avant = canvasEl.clientHeight;
  zone.classList.toggle('avec-marche', marcheActive);     // téléphone droit : schéma sous la figure
  if (canvasEl.clientHeight !== avant) resizeScene();
  document.getElementById('readout-marche').style.display = marcheActive ? '' : 'none';
  if (!marcheActive) canvasEl.style.cursor = '';
  updateReadoutMarche();
  drawIntensityGraph();
}

// ─────────────────────────────────────────────────────────────────────
//  Encart de la section Valeurs. Appelé aussi par ui.js → updateReadouts().
// ─────────────────────────────────────────────────────────────────────
function updateReadoutMarche() {
  if (!marcheActive) return;
  const delta = Math.abs(differenceDeMarche(marcheX));
  const ratio = delta / (sim.lambda * 1e-9);
  const ecartEntier = Math.abs(ratio - Math.round(ratio));
  let texte = trad('Cas intermédiaire'), couleur = '#5a6a78';
  if (ecartEntier < MARCHE_TOL_RATIO) {
    texte = trad('δ ≈ k·λ → interférence constructive'); couleur = PRIN_COL_CONSTR;
  } else if (0.5 - ecartEntier < MARCHE_TOL_RATIO) {
    texte = trad('δ ≈ (k + ½)·λ → interférence destructive'); couleur = PRIN_COL_DESTR;
  }
  document.getElementById('ro-marche-x').textContent = formatFr(Math.abs(marcheX) < 5e-5 ? 0 : marcheX * 1000, 1).replace('-', '−');
  document.getElementById('ro-marche-delta').textContent = Math.round(delta * 1e9).toLocaleString(I18n.langue);
  document.getElementById('ro-marche-ratio').textContent = formatFr(ratio, 2);
  const nature = document.getElementById('ro-marche-nature');
  nature.textContent = texte;
  nature.style.color = couleur;
}

// ─────────────────────────────────────────────────────────────────────
//  Déplacement de M : cliquer ou faire glisser sur la figure
// ─────────────────────────────────────────────────────────────────────
function pxParMetreVueEcran() {
  return canvasEl.clientWidth * (fracXVueEcran(1) - fracXVueEcran(0));
}

function placerMarche(clientX, sansAimant) {
  const rect = canvasEl.getBoundingClientRect();
  const echelle = pxParMetreVueEcran();
  let x = (clientX - rect.left - fracXVueEcran(0) * rect.width) / echelle;
  // Franges brillantes et sombres : tous les demi-interfranges. L'aimantation reste une
  // fraction de l'écart entre elles, sinon M ne pourrait plus s'arrêter ailleurs.
  const pas = interfrangeI(sim.lambda, sim.b, sim.D) / 2;
  const proche = frangeLaPlusProche(x);
  if (!sansAimant && Math.abs(x - proche) * echelle < Math.min(MARCHE_SNAP_PX, 0.2 * pas * echelle)) x = proche;
  marcheX = Math.max(-sim.screenHalfWidth, Math.min(sim.screenHalfWidth, x));
  updateReadoutMarche();
  drawIntensityGraph();
}

function dansEncartMarche(e) {
  const rect = canvasEl.getBoundingClientRect(), c = marcheEncart;
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  return !!c && x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h;
}

function initMarche() {
  canvasEl.addEventListener('pointerdown', e => {
    if (!marcheActive || e.button !== 0 || dansEncartMarche(e)) return;
    marcheGlisse = true;
    canvasEl.setPointerCapture(e.pointerId);
    placerMarche(e.clientX, e.altKey);
    e.preventDefault();
  });
  canvasEl.addEventListener('pointermove', e => {
    if (!marcheActive) return;
    if (marcheGlisse) placerMarche(e.clientX, e.altKey);
    canvasEl.style.cursor = marcheGlisse ? 'grabbing' : (dansEncartMarche(e) ? '' : 'ew-resize');
  });
  ['pointerup', 'pointercancel'].forEach(t => canvasEl.addEventListener(t, () => { marcheGlisse = false; }));
}

// ─────────────────────────────────────────────────────────────────────
//  Tracé. Appelé à chaque frame par ui.js → loop(), comme dessinerLienFigure() :
//  la taille et le zoom de la vue peuvent changer à tout moment.
// ─────────────────────────────────────────────────────────────────────
function marcheTexte(gc, txt, x, y, couleur, police, align = 'center') {
  gc.font = police;
  gc.textAlign = align;
  gc.textBaseline = 'middle';
  gc.lineJoin = 'round';
  gc.lineWidth = 4;
  gc.strokeStyle = 'rgba(10,14,20,0.9)';
  gc.strokeText(txt, x, y);
  gc.fillStyle = couleur;
  gc.fillText(txt, x, y);
}

// Flèche d'axe, de (x1, y1) à la pointe (x2, y2), sur liseré sombre
function marcheAxe(gc, x1, y1, x2, y2) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, t = 11;
  const chemin = () => {
    gc.beginPath();
    gc.moveTo(x1, y1); gc.lineTo(x2, y2);
    gc.moveTo(x2 - t * ux - t * 0.5 * uy, y2 - t * uy + t * 0.5 * ux);
    gc.lineTo(x2, y2);
    gc.lineTo(x2 - t * ux + t * 0.5 * uy, y2 - t * uy - t * 0.5 * ux);
    gc.stroke();
  };
  gc.lineCap = gc.lineJoin = 'round';
  gc.strokeStyle = 'rgba(10,14,20,0.8)'; gc.lineWidth = 5; chemin();
  gc.strokeStyle = MARCHE_COL_AXE; gc.lineWidth = 2; chemin();
  gc.lineCap = 'butt';
}

function dessinerMarche() {
  const cv = document.getElementById('marche-overlay');
  if (!marcheActive && marcheOverlayVide) return;
  const W = cv.clientWidth, H = cv.clientHeight;
  if (!W || !H) return;
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  const gc = cv.getContext('2d');
  gc.setTransform(dpr, 0, 0, dpr, 0, 0);
  gc.clearRect(0, 0, W, H);
  marcheOverlayVide = !marcheActive;
  if (!marcheActive) return;

  // ── Axe x de l'écran, sous la figure pour ne pas la masquer ; O au centre ──
  const xM = fracXVueEcran(marcheX) * W, yM = canvasEl.clientHeight / 2, yAxe = yM + 40;
  const xO = fracXVueEcran(0) * W;
  const bord = Math.min(W - 34, fracXVueEcran(sim.screenHalfWidth) * W);  // zoom : reste dans le cadre
  const debut = Math.max(10, fracXVueEcran(-sim.screenHalfWidth) * W);
  marcheAxe(gc, debut, yAxe, bord, yAxe);
  marcheTexte(gc, 'x', bord - 6, yAxe + 20, MARCHE_COL_AXE, 'italic bold 19px ' + MARCHE_POLICE);
  gc.strokeStyle = MARCHE_COL_AXE;
  gc.lineWidth = 2;
  gc.beginPath(); gc.moveTo(xO, yAxe - 6); gc.lineTo(xO, yAxe + 6); gc.stroke();
  marcheTexte(gc, 'O', xO, yAxe + 20, MARCHE_COL_AXE, 'bold 17px ' + MARCHE_POLICE);
  gc.lineWidth = 1.5;
  gc.setLineDash([4, 4]);
  gc.beginPath(); gc.moveTo(xM, yM + 14); gc.lineTo(xM, yAxe); gc.stroke();
  gc.setLineDash([]);

  // ── M sur la figure : anneau évidé, pour voir la frange qu'il désigne ──
  gc.strokeStyle = 'rgba(10,14,20,0.8)';
  gc.lineWidth = 6;
  gc.beginPath(); gc.arc(xM, yM, 12, 0, 2 * Math.PI); gc.stroke();
  gc.strokeStyle = '#ffffff';
  gc.lineWidth = 3;
  gc.beginPath(); gc.arc(xM, yM, 12, 0, 2 * Math.PI); gc.stroke();
  marcheTexte(gc, 'M', xM, yM - 28, '#ffffff', 'bold 20px ' + MARCHE_POLICE);

  dessinerEncartMarche(gc, W, H);
}

// ── Encart : S₁, S₂, l'écran, les deux trajets et δ ───────────────────
function dessinerEncartMarche(gc, W, H) {
  const marge = 10, libre = H - canvasEl.clientHeight;   // place sous la figure (téléphone droit)
  const h = libre > 120 ? libre - 2 * marge : Math.max(120, Math.min(400, H * 0.42));
  const w = Math.min(h * (libre > 120 ? 1.8 : 1.25), W - 2 * marge);
  const x0 = libre > 120 ? (W - w) / 2 : marge, y0 = H - marge - h;
  marcheEncart = { x: x0, y: y0, w, h };
  const fs = Math.max(11, Math.min(17, h * 0.058));

  gc.save();
  gc.fillStyle = 'rgba(16,22,30,0.94)';
  gc.strokeStyle = '#4a5560';
  gc.lineWidth = 1;
  gc.beginPath(); gc.rect(x0, y0, w, h); gc.fill(); gc.stroke();
  gc.clip();
  marcheTexte(gc, trad('Schéma, échelle non respectée'), x0 + fs * 0.7, y0 + fs * 1.1, '#9fb0bd', (fs * 0.85) + 'px ' + MARCHE_POLICE, 'left');

  const yc = y0 + h / 2 + fs * 0.6;
  const xF = x0 + fs * 3.4, xE = x0 + w - fs * 5.2;     // plan des ouvertures, écran
  const demi = h / 2 - fs * 2.1;                         // demi-hauteur utile
  const demiB = demi * 0.8;                            // S₁ et S₂ bien écartées, pour voir δ
  // Portion d'écran représentée : la tache centrale de diffraction, agrandie si M en sort
  const R = Math.max(Math.min(xPremierMinimum(sim.lambda, sim.a, sim.D), sim.screenHalfWidth), Math.abs(marcheX));
  const y1 = yc - demiB, y2 = yc + demiB, yM = yc + marcheX / R * demi;

  // Plaque percée de deux ouvertures
  const trou = fs * 0.35;
  gc.strokeStyle = '#8494a2';
  gc.lineWidth = 5;
  gc.beginPath();
  [[yc - demi, y1 - trou], [y1 + trou, y2 - trou], [y2 + trou, yc + demi]].forEach(s => {
    gc.moveTo(xF, s[0]); gc.lineTo(xF, s[1]);
  });
  gc.stroke();

  // Écran, éclairé comme la figure
  const { r, g, b } = longueurOndeVersRGB(sim.lambda);
  const e = 8, pas_m = R / demi;
  gc.fillStyle = '#0a0d12';
  gc.fillRect(xE, yc - demi, e, 2 * demi);
  for (let y = -demi; y < demi; y++) {
    const I = intensiteInterference(y * pas_m, sim.lambda, sim.a, sim.b, sim.D, sim.maskShape, pas_m);
    gc.fillStyle = `rgba(${r},${g},${b},${Math.min(1, Math.sqrt(I))})`;
    gc.fillRect(xE, yc + y, e, 1.2);
  }
  gc.strokeStyle = '#8494a2';
  gc.lineWidth = 1;
  gc.strokeRect(xE, yc - demi, e, 2 * demi);

  // Axe x, le long de l'écran, vers le BAS (côté S₂). L'encart est une vue de dessus, lumière
  // allant vers la droite ; la vue Écran regarde dans le sens de la lumière : sa droite est
  // donc le bas de l'encart (même disposition que la vue Dessus). Le nom M tient entre l'écran et l'axe.
  const xA = xE + e + fs * 2.3;
  marcheAxe(gc, xA, yc - demi, xA, yc + demi + fs * 1.1);
  marcheTexte(gc, 'x', xA + fs, yc + demi + fs * 0.6, MARCHE_COL_AXE, 'italic bold ' + fs * 1.1 + 'px ' + MARCHE_POLICE);
  gc.strokeStyle = MARCHE_COL_AXE;
  gc.lineWidth = 2;
  gc.beginPath(); gc.moveTo(xA - 5, yc); gc.lineTo(xA + 5, yc); gc.stroke();
  marcheTexte(gc, 'O', xA + fs * 1.1, yc, MARCHE_COL_AXE, 'bold ' + fs + 'px ' + MARCHE_POLICE);

  // Trajets. H, sur le plus long, est à la même distance de M que l'autre source : ce qui
  // reste entre la source et H est δ.
  const d1 = Math.hypot(xE - xF, yM - y1), d2 = Math.hypot(xE - xF, yM - y2);
  const trajet = (y, couleur) => {
    gc.strokeStyle = couleur;
    gc.lineWidth = 2;
    gc.beginPath(); gc.moveTo(xF, y); gc.lineTo(xE, yM); gc.stroke();
  };
  trajet(y1, MARCHE_COL_S1);
  trajet(y2, MARCHE_COL_S2);
  // Sources avant δ, qui part de l'une d'elles : un δ court resterait caché sous le point
  [[y1, MARCHE_COL_S1], [y2, MARCHE_COL_S2]].forEach(s => {
    gc.fillStyle = s[1];
    gc.beginPath(); gc.arc(xF, s[0], fs * 0.32, 0, 2 * Math.PI); gc.fill();
  });
  const ecart = Math.abs(d1 - d2);
  if (ecart > 0.5) {
    const loin = d1 > d2 ? { y: y1, d: d1 } : { y: y2, d: d2 };
    const pres = d1 > d2 ? { y: y2, d: d2 } : { y: y1, d: d1 };
    const ux = (xE - xF) / loin.d, uy = (yM - loin.y) / loin.d;
    const xH = xF + ux * ecart, yH = loin.y + uy * ecart;
    // Arc de centre M, de la source la plus proche jusqu'à H
    gc.strokeStyle = 'rgba(230,238,245,0.75)';
    gc.lineWidth = 1.3;
    gc.setLineDash([4, 4]);
    gc.beginPath();
    gc.arc(xE, yM, pres.d, Math.atan2(pres.y - yM, xF - xE), Math.atan2(yH - yM, xH - xE), pres.y < loin.y);
    gc.stroke();
    gc.setLineDash([]);
    gc.strokeStyle = MARCHE_COL_DELTA;
    gc.lineWidth = 6;
    gc.beginPath(); gc.moveTo(xF, loin.y); gc.lineTo(xH, yH); gc.stroke();
    const dehors = loin.y > yc ? 1 : -1;
    marcheTexte(gc, 'δ', (xF + xH) / 2 + fs * 0.5, (loin.y + yH) / 2 + dehors * fs * 1.15, MARCHE_COL_DELTA, 'bold ' + fs * 1.25 + 'px ' + MARCHE_POLICE);
  }

  // Noms des sources et des trajets, point M
  [[y1, 'S₁', MARCHE_COL_S1], [y2, 'S₂', MARCHE_COL_S2]].forEach(s => {
    marcheTexte(gc, s[1], xF - fs * 1.5, s[0], s[2], 'bold ' + fs * 1.1 + 'px ' + MARCHE_POLICE);
  });
  gc.fillStyle = '#ffffff';
  gc.beginPath(); gc.arc(xE, yM, fs * 0.35, 0, 2 * Math.PI); gc.fill();
  marcheTexte(gc, 'M', (xE + e + xA) / 2, yM, '#ffffff', 'bold ' + fs * 1.1 + 'px ' + MARCHE_POLICE);
  const nom = (y, txt, couleur, cote) => {
    const f = 0.42;
    marcheTexte(gc, txt, xF + (xE - xF) * f, y + (yM - y) * f + cote * fs, couleur, 'bold ' + fs + 'px ' + MARCHE_POLICE);
  };
  nom(y1, 'S₁M', MARCHE_COL_S1, -1);
  nom(y2, 'S₂M', MARCHE_COL_S2, 1);
  gc.restore();
}

// ─────────────────────────────────────────────────────────────────────
//  Repère de M sur le graphe I(x). Appelé par graph.js → drawIntensityGraph().
// ─────────────────────────────────────────────────────────────────────
function dessinerMarcheSurGraphe(gc, layout) {
  if (!marcheActive) return;
  const { pad, gw, gh, toX, toY } = layout;
  const px = toX(marcheX);
  if (px < pad.l || px > pad.l + gw) return;
  gc.save();
  gc.strokeStyle = '#2c3e50';
  gc.lineWidth = 1.5;
  gc.setLineDash([5, 4]);
  gc.beginPath(); gc.moveTo(px, pad.t); gc.lineTo(px, pad.t + gh); gc.stroke();
  gc.setLineDash([]);
  gc.fillStyle = '#2c3e50';
  const I = intensiteInterference(marcheX, sim.lambda, sim.a, sim.b, sim.D);
  gc.beginPath(); gc.arc(px, toY(I), 5, 0, 2 * Math.PI); gc.fill();
  gc.font = 'bold 15px ' + MARCHE_POLICE;
  gc.textAlign = 'left';
  gc.textBaseline = 'top';
  gc.fillText('M', px + 6, pad.t + 3);
  gc.restore();
}

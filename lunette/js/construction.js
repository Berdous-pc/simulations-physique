'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════
   construction.js — Mode Construction : tracé en étapes
   ─────────────────────────────────────────────────
   Dépend de : sim.js, draw.js ; appelé par draw() et par ui.js.

   Les rayons sont tracés dans l'ordre où l'élève les construit, et non
   dans celui où la lumière les parcourt (mode Propagation).

   sim.consT est l'avancement, de 0 à CONS_ETAPES.length : la partie
   entière compte les étapes terminées, la partie décimale mesure la
   progression de l'étape en cours. Il ne dépend d'aucun paramètre : on
   peut donc changer α, f'₁ ou f'₂ en restant à la même étape.

   Mode réservé à la lunette réglée (afocale), avec trois rayons et sans
   œil : ces réglages sont imposés à l'entrée, et rendus à la sortie.
════════════════════════════════════════════════════ */
const CONS_ETAPES = [
  { duree: 1.6, texte: trad("Tracer le rayon passant par O₁ : il n'est pas dévié.") },
  { duree: 2.0, texte: trad("Le prolonger jusqu'au plan focal image de L₁ : placer B₁, puis tracer A₁B₁.") },
  { duree: 2.6, texte: trad("Tracer deux autres rayons incidents parallèles : ils convergent en B₁.") },
  { duree: 1.4, texte: trad("Prolonger les trois rayons jusqu'à l'oculaire.") },
  { duree: 1.6, texte: trad("Tracer la droite (B₁O₂) : un rayon passant par O₂ n'est pas dévié.") },
  { duree: 0.6, texte: trad("Repérer l'angle α' entre cette droite et l'axe optique : c'est le diamètre apparent de l'image.") },
  { duree: 1.8, texte: trad("Prolonger les trois rayons : ils ressortent parallèles à (B₁O₂).") },
  { duree: 2.0, texte: consTexteImage },
];

/* Dernière étape : la taille apparente de l'image dépend des focales. */
function consTexteImage() {
  const taille = sim.f1 > sim.f2 ? trad("plus grand que celui de l'objet (α' > α)")
               : sim.f1 < sim.f2 ? trad("plus petit que celui de l'objet (α' < α)")
               :                   trad("égal à celui de l'objet (α' = α)");
  return `${trad('Placer A\'∞ et B\'∞ : l\'image finale est à l\'infini, renversée, et son diamètre apparent est {a}.', { a: taille })}`;
}

const CONS_ACCUEIL     = trad('Appuyer sur « Étape ▶ » pour commencer la construction.');
const CONS_PAUSE       = 1.5;   // s, temps de lecture entre deux étapes (bouton Lecture)
const CONS_EPS         = 1e-6;
const CONS_COL_DROITE  = '#6a2a8a';
const CONS_COL_PLAN    = '#b8005c';

/* ═══════════════════════════════════════════════════
   TRACÉ
════════════════════════════════════════════════════ */
/* Progression (0 à 1) de l'étape n (à partir de 1). */
function consProgres(n) {
  return Math.max(0, Math.min(1, sim.consT - (n - 1)));
}

/* Trace la partie réelle d'un rayon jusqu'à l'abscisse X (px). */
function consRayonJusqua(ray, X) {
  for (const seg of ray.segs) {
    if (seg.virtual || X <= seg.pts[0].x) continue;
    if (X >= seg.pts[1].x) drawSegment(seg.pts, ray.color, false, 1.0, true);
    else                   drawSegmentToX(seg.pts, ray.color, true, X);
  }
}

function drawConstruction(rays) {
  const { x1, x2, f1, h1, axisY, lensHpx, W } = sim;
  const xG = sim._animXLeft, xD = sim._animXRight;
  const X1 = xToPx(x1), X2 = xToPx(x2), XB = xToPx(x1 + f1), YB = hToPx(h1);
  const mix = (a, b, p) => a + (b - a) * p;

  // Étape 2 : le rayon atteint B₁ (1re partie), puis l'image se trace.
  const p2 = consProgres(2);
  const p2Rayon = Math.min(1, p2 / 0.6), p2Image = Math.max(0, (p2 - 0.6) / 0.4);

  // ── Plan focal image de L₁ : mis en avant à l'étape 2, discret ensuite ──
  if (p2 > 0) {
    const enAvant = sim.consT <= 2 + CONS_EPS;
    ctx.save();
    ctx.strokeStyle = enAvant ? CONS_COL_PLAN : '#7a8a96';
    ctx.lineWidth   = fs(enAvant ? 3 : 1.4);
    ctx.setLineDash(enAvant ? [fs(10), fs(6)] : [fs(5), fs(5)]);
    ctx.beginPath(); ctx.moveTo(XB, axisY - lensHpx); ctx.lineTo(XB, axisY + lensHpx); ctx.stroke();
    ctx.restore();
    if (enAvant) pushLabel({
      text: trad('Plan focal image de L₁'), x: XB, y: axisY + lensHpx + fs(6),
      color: CONS_COL_PLAN, fontPx: fs(20), family: '"Segoe UI", Arial',
      placements: [{ dx: 0, dy: 0, align: 'center', baseline: 'top' }],
      priority: 40,
    });
  }

  // ── Rayons : jusqu'où chacun est-il tracé ? ──
  const p4 = consProgres(4), p7 = consProgres(7);
  rays.forEach((ray, i) => {
    let X;
    if (p7 > 0)      X = mix(X2, xD, p7);
    else if (p4 > 0) X = mix(XB, X2, p4);
    else if (i === 1) X = p2 > 0 ? mix(X1, XB, p2Rayon) : mix(xG, X1, consProgres(1));
    else             X = mix(xG, XB, consProgres(3));
    consRayonJusqua(ray, X);
  });

  // ── Droite (B₁O₂), prolongée jusqu'au bord droit ──
  const p5 = consProgres(5);
  if (p5 > 0) {
    const X = mix(XB, Math.max(W, X2), p5);
    ctx.save();
    ctx.strokeStyle = CONS_COL_DROITE; ctx.lineWidth = fs(2.4); ctx.setLineDash([fs(10), fs(6)]);
    ctx.beginPath(); ctx.moveTo(XB, YB);
    ctx.lineTo(X, YB + (axisY - YB) * (X - XB) / (X2 - XB));
    ctx.stroke();
    ctx.restore();
  }

  // ── Image A₁B₁ : point B₁, flèche qui monte, puis image complète ──
  if (p2 >= 1) {
    drawIntermediateImage();
  } else if (p2Image > 0) {
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = '#2a8060'; ctx.lineWidth = fs(4);
    ctx.beginPath(); ctx.arc(XB, YB, fs(5), 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.moveTo(XB, axisY); ctx.lineTo(XB, mix(axisY, YB, p2Image)); ctx.stroke();
    ctx.restore();
  }

  if (consProgres(6) > 0) drawOutputAngle();

  // ── Prolongements des rayons émergents, puis A'∞ et B'∞ ──
  const p8 = consProgres(8);
  if (p8 > 0) {
    for (const ray of rays) {
      for (const seg of ray.segs) {
        if (seg.virtual) drawSegment(seg.pts, ray.color, true, p8, true);
      }
    }
  }
  if (p8 >= 1) drawOutputArrows();
}

/* ═══════════════════════════════════════════════════
   DÉROULEMENT
   ─────────────────────────────────────────────────
   consCible : avancement où s'arrêter (étape demandée, ou fin en
   lecture continue). consGen périme les frames déjà programmées, comme
   animGen dans ui.js.
════════════════════════════════════════════════════ */
let consCible   = 0;
let consEnCours = false;
let consLecture = false;   // lecture continue, avec une pause entre les étapes
let consAttente = 0;
let consGen     = 0;

function consAvancer(dt) {
  if (consAttente > 0) { consAttente -= dt; return; }
  const n   = Math.min(CONS_ETAPES.length - 1, Math.floor(sim.consT + CONS_EPS));
  const fin = n + 1;
  sim.consT = Math.min(fin, sim.consT + dt / CONS_ETAPES[n].duree);
  if (sim.consT < fin - CONS_EPS) return;   // arrondis : 1,9999999 vaut 2
  sim.consT = fin;
  if (fin >= consCible) consArreter();
  else if (consLecture) consAttente = CONS_PAUSE;
}

function consDemarrer(cible, lecture) {
  consCible = cible; consLecture = lecture; consAttente = 0; consEnCours = true;
  const gen = ++consGen;
  let last = 0;
  requestAnimationFrame(function pas(ts) {
    if (gen !== consGen) return;
    // dt borné : pas de saut quand l'onglet revient de l'arrière-plan.
    if (last) consAvancer(Math.min((ts - last) / 1000, 0.05) * sim.animSpeedMult);
    last = ts;
    majConstruction();
    if (consEnCours) requestAnimationFrame(pas);
  });
  majConstruction();
}

function consArreter() { consEnCours = false; consLecture = false; consGen++; }

function consAllerA(t) {
  consArreter();
  sim.consT = Math.max(0, Math.min(CONS_ETAPES.length, t));
  majConstruction();
}

/* Un appui pendant le tracé d'une étape la termine et lance la suivante. */
function consEtapeSuivante() {
  if (consEnCours) sim.consT = Math.ceil(sim.consT - CONS_EPS);
  const cible = Math.floor(sim.consT + CONS_EPS) + 1;
  if (cible > CONS_ETAPES.length) { consAllerA(CONS_ETAPES.length); return; }
  consDemarrer(cible, false);
}

function consEtapePrecedente() { consAllerA(Math.ceil(sim.consT - CONS_EPS) - 1); }
function consRaz()             { consAllerA(0); }

function consBasculerLecture() {
  if (consEnCours) { consArreter(); majConstruction(); return; }
  if (sim.consT >= CONS_ETAPES.length) sim.consT = 0;
  consDemarrer(CONS_ETAPES.length, true);
}

/* Bandeau, boutons et schéma. */
function majConstruction() {
  const n   = Math.ceil(sim.consT - CONS_EPS);   // étape en cours ou terminée, 0 au départ
  const num = document.getElementById('cons-num');
  num.textContent   = n + '/' + CONS_ETAPES.length;
  num.style.display = n > 0 ? '' : 'none';
  const texte = n > 0 ? CONS_ETAPES[n - 1].texte : CONS_ACCUEIL;
  document.getElementById('cons-texte').textContent = typeof texte === 'function' ? texte() : texte;

  document.getElementById('cons-prec').disabled = sim.consT <= 0;
  document.getElementById('cons-suiv').disabled = sim.consT >= CONS_ETAPES.length;
  const btn = document.getElementById('cons-lecture');
  btn.textContent = consEnCours ? trad('⏸ Pause') : trad('▶ Lecture');
  btn.classList.toggle('active', consEnCours);
  draw();
}

/* ═══════════════════════════════════════════════════
   ENTRÉE ET SORTIE DU MODE (appelées par setRayMode)
════════════════════════════════════════════════════ */
let consMemoire = null;   // réglages à rendre en quittant le mode

function consVerrouiller(oui) {
  const titre = oui ? trad('Indisponible en mode Construction') : '';
  for (const id of ['btn-libre', 'btn-oeil', 'sl-nrays']) {
    const el = document.getElementById(id);
    el.disabled = oui; el.title = titre;
  }
  document.getElementById('sl-nrays').closest('.param-row').classList.toggle('disabled', oui);
}

function consReglerNRays(n) {
  sim.nRays = n;
  document.getElementById('sl-nrays').value = n;
  document.getElementById('lbl-nrays').textContent = n;
}

function consEntrer() {
  consMemoire = { oeil: sim.oeilActif, nRays: sim.nRays };
  if (sim.oeilActif) toggleOeil();
  if (sim.systemMode !== 'lunette') setSystemMode('lunette');
  consReglerNRays(3);
  // α = 0 : B₁ serait confondu avec A₁, il n'y aurait rien à construire.
  if (sim.alpha === 0) {
    document.getElementById('sl-alpha').value = 15;
    onSliderAlpha(15);
  }
  stopAnimLoop();
  sim.consT = 0;
  consVerrouiller(true);
}

function consQuitter() {
  consArreter();
  consVerrouiller(false);
  consReglerNRays(consMemoire.nRays);
  if (consMemoire.oeil) toggleOeil();
  consMemoire = null;
}

'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════
   construction.js — Mode Construction : tracé de l'image en étapes
   ─────────────────────────────────────────────────
   Dépend de : sim.js, draw.js ; appelé par draw() et par ui.js.

   Les rayons sont tracés dans l'ordre où l'élève les construit, et non
   dans celui où la lumière les parcourt (mode Propagation).

   Les étapes dépendent du cas (consCas) : image réelle, image virtuelle
   d'une lentille convergente (loupe), lentille divergente, image à l'infini.
   sim.consT est l'avancement : sa partie entière compte les étapes
   terminées, sa partie décimale mesure la progression de l'étape en cours.
   On peut donc déplacer l'objet ou changer f' en restant à la même étape.

   Mode réservé à l'objet à distance finie, avec trois rayons issus de B et
   sans écran : ces réglages sont imposés à l'entrée, et rendus à la sortie.
════════════════════════════════════════════════════ */
const CONS_ACCUEIL = trad('Appuyer sur « Étape ▶ » pour commencer la construction.');
const CONS_PAUSE   = 1.5;   // s, temps de lecture entre deux étapes (bouton Lecture)
const CONS_EPS     = 1e-6;

function consCas() {
  if (!isFinite(sim.OA2) || Math.abs(sim.OA2) > FAR_CM) return 'infini';
  if (sim.OA2 > 0) return 'reelle';
  return sim.lensType === 'div' ? 'divergente' : 'loupe';
}

/* Étapes du cas en cours : durée du tracé (s) et texte du bandeau. */
function consEtapes() {
  const cas = consCas();
  const etapes = [
    { duree: 1.6, texte: trad("Tracer le rayon issu de B passant par O : il n'est pas dévié.") },
    { duree: 2.0, texte: cas === 'divergente'
        ? trad("Tracer le rayon issu de B parallèle à l'axe optique : il ressort en semblant provenir de F'.")
        : trad("Tracer le rayon issu de B parallèle à l'axe optique : il ressort en passant par F'.") },
  ];
  if (cas === 'infini') {
    etapes.push({ duree: 0.3, texte: trad("Comparer les rayons émergents : ils sont parallèles et ne se coupent pas. L'image est à l'infini.") });
    return etapes;
  }
  etapes.push(
    { duree: 2.0, texte: cas === 'reelle'
        ? trad("Tracer le rayon issu de B passant par F : il ressort parallèle à l'axe optique.")
        : trad("Tracer le rayon issu de B dont le prolongement passe par F : il ressort parallèle à l'axe optique.") },
    { duree: cas === 'reelle' ? 0.5 : 1.8, texte: {
        reelle:     trad("Placer B' à l'intersection des trois rayons."),
        loupe:      trad("Les rayons ressortent sans se croiser : les prolonger en pointillés et placer B' à l'intersection."),
        divergente: trad("Placer B' à l'intersection du rayon passant par O et des prolongements en pointillés."),
      }[cas] + (consImageHorsCadre() ? ' ' + trad("B' est hors du cadre : dézoomer avec la molette.") : '') },
    { duree: 1.0, texte: trad("Tracer l'image A'B', perpendiculaire à l'axe optique.") },
    { duree: 0.3, texte: trad("Caractériser l'image A'B' : {nature}.", { nature: consNature() }) },
  );
  return etapes;
}

function consImageHorsCadre() {
  const x = cmToX(sim.OA2), y = cmToY(sim.h2);
  return x < 0 || x > sim.W || y < 0 || y > sim.H;
}

/* Même nature que dans la section Valeurs, écrite par updatePanel(). */
function consNature() {
  const nature = document.getElementById('res-nature').textContent
    .toLowerCase().replace('même taille', 'de même taille');
  const g = (sim.gamma >= 0 ? '+' : '−') + Math.abs(sim.gamma).toFixed(2).replace('.', I18n.virgule);
  return `${nature} (γ = ${g})`;
}

/* Avancement ramené au nombre d'étapes du cas : sim.consT n'est pas écrêté,
   pour retrouver l'étape atteinte quand l'objet ne fait que passer par F. */
function consAvancement() { return Math.min(sim.consT, consEtapes().length); }

/* ═══════════════════════════════════════════════════
   TRACÉ
════════════════════════════════════════════════════ */
/* Progression (0 à 1) de l'étape n (à partir de 1). */
function consProgres(n) {
  return Math.max(0, Math.min(1, consAvancement() - (n - 1)));
}

/* A'B' est-elle entièrement tracée ? (lu par draw()) */
function consImageFaite() { return consProgres(5) >= 1; }

/* Part d'une étape comprise entre les fractions a et b, ramenée à 0…1. */
function consPart(pr, a, b) { return Math.max(0, Math.min(1, (pr - a) / (b - a))); }

/* Trace la partie réelle d'un rayon, de B jusqu'à la fraction pr du cadre. */
function consRayon(ray, pr) {
  if (pr <= 0) return;
  const X = sim._animXLeft + pr * (sim._animXRight - sim._animXLeft);
  for (const seg of ray.segs) {
    if (seg.virtual || X <= seg.pts[0].x) continue;
    if (X >= seg.pts[1].x) drawSegment(seg.pts, ray.color, false, 1.0, true);
    else                   drawSegmentToX(seg.pts, ray.color, true, false, X);
  }
}

/* Prolongement en pointillés de a vers b, tracé à la fraction pr. */
function consPointilles(a, b, color, pr) {
  if (pr <= 0) return;
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = fs(2); ctx.globalAlpha = 0.8;
  ctx.setLineDash([fs(7), fs(6)]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y);
  ctx.lineTo(a.x + (b.x - a.x) * pr, a.y + (b.y - a.y) * pr);
  ctx.stroke();
  ctx.restore();
}

function drawConstruction(rays) {
  const { OA, OA2, h, h2, f, lensType } = sim;
  const cas  = consCas();
  const fEff = lensType === 'div' ? -f : f;
  const [parallele, centre, foyer] = rays;
  const Bp = p(OA2, h2);

  // ── Étape 1 : rayon passant par O ──
  consRayon(centre, consProgres(1));

  // ── Étape 2 : rayon parallèle à l'axe ──
  const p2 = consProgres(2);
  if (cas === 'divergente') {
    consRayon(parallele, consPart(p2, 0, 0.7));
    consPointilles(p(0, h), p(fEff, 0), parallele.color, consPart(p2, 0.7, 1));
  } else {
    consRayon(parallele, p2);
  }
  if (cas === 'infini') return;

  // ── Étape 3 : rayon passant par F (lui, ou son prolongement) ──
  const p3 = consProgres(3);
  const L  = foyer.segs[0].pts[1];                   // point d'impact sur la lentille
  if (cas === 'reelle') {
    consRayon(foyer, p3);
  } else {
    consRayon(foyer, consPart(p3, 0, 0.7));
    consPointilles(cas === 'loupe' ? p(OA, h) : L, p(-fEff, 0), foyer.color, consPart(p3, 0.7, 1));
  }

  // ── Étape 4 : prolongements jusqu'à B' (image virtuelle), puis point B' ──
  const p4 = consProgres(4), q = consPart(p4, 0, 0.8);
  if (cas !== 'reelle') consPointilles(L, Bp, foyer.color, q);
  if (cas === 'loupe') {
    consPointilles(p(0, h), Bp, parallele.color, q);
    consPointilles(p(OA, h), Bp, centre.color, q);   // au-delà de B seulement
  }

  // ── Étape 5 : A'B', abaissée de B' jusqu'à l'axe (image finie : drawImage) ──
  if (p4 >= 1 && !consImageFaite()) {
    const col = '#2a6aaa';
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = fs(4);
    ctx.beginPath(); ctx.arc(Bp.x, Bp.y, fs(5), 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.moveTo(Bp.x, Bp.y);
    ctx.lineTo(Bp.x, Bp.y + (sim.axisY - Bp.y) * consProgres(5)); ctx.stroke();
    ctx.restore();
    if (!surAxe(Bp.y)) pushLabel({
      text: "B'", x: Bp.x, y: Bp.y, color: col, fontPx: fs(30),
      placements: cornerPlacements(fs(8), fs(8), 1, h2 >= 0 ? -1 : 1),
      priority: 20,
    });
  }
}

/* ═══════════════════════════════════════════════════
   DÉROULEMENT
   ─────────────────────────────────────────────────
   consCible : avancement où s'arrêter (étape demandée, ou fin en
   lecture continue). consGen périme les frames déjà programmées.
════════════════════════════════════════════════════ */
let consCible   = 0;
let consEnCours = false;
let consLecture = false;   // lecture continue, avec une pause entre les étapes
let consAttente = 0;
let consGen     = 0;

function consAvancer(dt) {
  sim.consT = consAvancement();
  if (consAttente > 0) { consAttente -= dt; return; }
  const n   = Math.min(consEtapes().length - 1, Math.floor(sim.consT + CONS_EPS));
  const fin = n + 1;
  sim.consT = Math.min(fin, sim.consT + dt / consEtapes()[n].duree);
  if (sim.consT < fin - CONS_EPS) return;   // arrondis : 1,9999999 vaut 2
  sim.consT = fin;
  if (fin >= Math.min(consCible, consEtapes().length)) consArreter();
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
    draw();
    if (consEnCours) requestAnimationFrame(pas);
  });
  draw();
}

function consArreter() { consEnCours = false; consLecture = false; consGen++; }

function consAllerA(t) {
  consArreter();
  sim.consT = Math.max(0, Math.min(consEtapes().length, t));
  draw();
}

/* Un appui pendant le tracé d'une étape la termine et lance la suivante. */
function consEtapeSuivante() {
  sim.consT = consAvancement();
  if (consEnCours) sim.consT = Math.ceil(sim.consT - CONS_EPS);
  const cible = Math.floor(sim.consT + CONS_EPS) + 1;
  if (cible > consEtapes().length) { consAllerA(consEtapes().length); return; }
  consDemarrer(cible, false);
}

function consEtapePrecedente() { consAllerA(Math.ceil(consAvancement() - CONS_EPS) - 1); }
function consRaz()             { consAllerA(0); }

function consBasculerLecture() {
  if (consEnCours) { consArreter(); draw(); return; }
  if (consAvancement() >= consEtapes().length) sim.consT = 0;
  consDemarrer(consEtapes().length, true);
}

/* Bandeau et boutons : appelé par draw(), car le texte dépend du cas, donc
   de la position de l'objet, de f' et du zoom. */
function consMajPanneau() {
  const etapes = consEtapes(), t = consAvancement();
  const n   = Math.ceil(t - CONS_EPS);   // étape en cours ou terminée, 0 au départ
  const num = document.getElementById('cons-num');
  num.textContent   = n + '/' + etapes.length;
  num.style.display = n > 0 ? '' : 'none';
  // Écrit seulement s'il change : le bandeau est annoncé aux lecteurs d'écran.
  const el = document.getElementById('cons-texte'), texte = n > 0 ? etapes[n - 1].texte : CONS_ACCUEIL;
  if (el.textContent !== texte) el.textContent = texte;

  document.getElementById('cons-prec').disabled = t <= 0;
  document.getElementById('cons-suiv').disabled = t >= etapes.length;
  const btn = document.getElementById('cons-lecture');
  btn.textContent = consEnCours ? trad('⏸ Pause') : trad('▶ Lecture');
  btn.classList.toggle('active', consEnCours);
}

/* ═══════════════════════════════════════════════════
   ENTRÉE ET SORTIE DU MODE (appelées par setMode)
════════════════════════════════════════════════════ */
let consMemoire = null;   // réglages à rendre en quittant le mode

function consVerrouiller(oui) {
  const titre = oui ? trad('Indisponible en mode Construction') : '';
  for (const id of ['btn-infini', 'btn-multipoints', 'chk-hide-object', 'sl-nrays']) {
    const el = document.getElementById(id);
    el.disabled = oui; el.title = titre;
  }
  document.getElementById('sl-nrays').closest('.param-row').classList.toggle('disabled', oui);
  // Écran et cadres Objet / Image ne sont pas dessinés : leurs boutons non plus.
  document.getElementById('canvas-wrap').classList.toggle('sans-ecran', oui);
}

function consReglerNRays(n) {
  sim.nRays = n;
  document.getElementById('sl-nrays').value = n;
  document.getElementById('lbl-nrays').textContent = n;
}

function consEntrer() {
  if (sim.infiniAnim) toggleInfiniAnim();   // arrête l'animation vers l'infini
  consMemoire = { infini: sim.infini, multiPoints: sim.multiPoints,
                  hideObject: sim.hideObject, nRays: sim.nRays };
  if (sim.infini) toggleInfini();
  if (sim.multiPoints) toggleMultiPoints();
  sim.hideObject = false;
  sim.hoveredGroup = -1;
  consReglerNRays(3);
  sim.animRunning = false;
  sim.consT = 0;
  consVerrouiller(true);
}

function consQuitter() {
  consArreter();
  consVerrouiller(false);
  consReglerNRays(consMemoire.nRays);
  sim.hideObject = consMemoire.hideObject;
  if (consMemoire.multiPoints) toggleMultiPoints();
  if (consMemoire.infini) toggleInfini();
  consMemoire = null;
}

// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  ui.js — Panneau, animation, zoom, boucle de rendu
//  Chargé en DERNIER (avant l'aide). Dépend de sim.js et scene.js.
// ══════════════════════════════════════════════════════════════════════

'use strict';

function _el(id) { return document.getElementById(id); }

// ══════════════════════════════════════════════════════════════════════
//  Tirs
// ══════════════════════════════════════════════════════════════════════

// Garde à l'écran la trajectoire du tir en cours.
function archiveTir() {
  if (!(sim.t > 0)) return;
  var t = sim.tir;
  // Même tir relancé : une seule trajectoire, la plus longue
  var double = sim.anciens.find(function (o) { return o.tir.H === t.H && o.tir.alpha === t.alpha && o.tir.v0 === t.v0; });
  if (double) { double.t = Math.max(double.t, sim.t); return; }
  sim.anciens.push({ tir: t, t: sim.t, couleur: COUL_ANCIENS[sim.nbArchives++ % COUL_ANCIENS.length] });
  if (sim.anciens.length > NB_ANCIENS_MAX) sim.anciens.shift();
}

// Boulet dans le canon, prêt à partir.
function chargeCanon() {
  sim.tir = calculeTir(sim.H, sim.alpha, sim.v0);
  sim.t = 0; sim.play = false; sim.fini = false;
  majReperes();
  majBoutons();
}

function togglePlay() {
  if (!sim.play && sim.fini) { archiveTir(); chargeCanon(); }
  sim.play = !sim.play;
  majBoutons();
}

// Ramène le boulet dans le canon ; les tirs précédents restent.
function razTir() { chargeCanon(); }

function effaceAnciens() {
  sim.anciens = []; sim.nbArchives = 0;
  if (sim.fini) chargeCanon();
  majBoutons();
}

function majBoutons() {
  var b = _el('btn-play');
  b.textContent = sim.play ? trad('❚❚ Pause') : (sim.t > 0 && !sim.fini ? trad('▶ Reprendre') : trad('▶ Lancer'));
  // Tir plus rapide que la libération, arrivé au bout du suivi (R_LIBRE)
  _el('message').hidden = !(sim.fini && sim.tir.type === 'libre');
  b.classList.toggle('btn-pause', sim.play);
  b.classList.toggle('btn-play', !sim.play);
  _el('btn-effacer').disabled = !sim.anciens.length && !sim.fini;
  requestDraw();
}

// ══════════════════════════════════════════════════════════════════════
//  Réglages du tir : curseur et saisie au clavier
// ══════════════════════════════════════════════════════════════════════

function regle(nom, x) {
  var b = REGLAGES[nom];
  if (isFinite(x)) {
    x = +Math.max(b.min, Math.min(b.max, x)).toFixed(3);
    if (x !== sim[nom]) {
      // Un réglage changé pendant un tir : sa trajectoire reste affichée,
      // et le canon est rechargé
      archiveTir();
      sim[nom] = x;
      chargeCanon();
    }
  }
  majChamp(nom);
}

function majChamp(nom) {
  _el('sl-' + nom).value = sim[nom];
  _el('num-' + nom).value = fmtNombre(sim[nom]);
}

// Repères sous le curseur de v0 : vitesse minimale d'orbite, vitesse de
// libération. Un clic règle v0 sur la valeur du repère.
function majReperes() {
  _el('reperes').style.display = sim.reperes ? '' : 'none';
  if (!sim.reperes) return;
  var v = vitessesReperes(sim.H, sim.alpha);
  ['orbite', 'liberation'].forEach(function (n) {
    var x = v[n], trait = _el('trait-' + n), bouton = _el('rep-' + n);
    trait.style.display = bouton.style.display = x === null ? 'none' : '';
    if (x === null) return;
    trait.style.setProperty('--frac', x / REGLAGES.v0.max);
    trait.onclick = bouton.onclick = function () { regle('v0', x); };
    _el('val-' + n).textContent = I18n.decimal(x.toFixed(2));
  });
  _el('sans-orbite').style.display = v.orbite === null ? '' : 'none';
}

function onReperes(coche) {
  sim.reperes = coche;
  _el('ck-reperes').checked = coche;
  majReperes();
}

function onCurseur(nom, val) { regle(nom, parseFloat(val)); }
function onSaisie(nom, txt) { regle(nom, parseSaisie(txt)); }

// ══════════════════════════════════════════════════════════════════════
//  Vitesse d'animation, vecteurs, zoom
// ══════════════════════════════════════════════════════════════════════

function onSpeed(i) {
  sim.speedIdx = parseInt(i, 10);
  _el('sl-speed').value = sim.speedIdx;
  _el('lbl-speed').textContent = VITESSES[sim.speedIdx].label;
}

function onVecteur(nom, coche) {
  sim[nom] = coche;
  _el('ck-' + nom).checked = coche;
  requestDraw();
}

// La vue suit le canon ou le boulet.
function setCentre(c) {
  sim.centre = c;
  ['canon', 'boulet'].forEach(function (n) { _el('btn-centre-' + n).classList.toggle('active', n === c); });
  requestDraw();
}

function setZoom(z) {
  sim.zoom = Math.max(0, Math.min(1, z));
  _el('sl-zoom').value = sim.zoom;
  requestDraw();
}

// ══════════════════════════════════════════════════════════════════════
//  Boucle de rendu
// ══════════════════════════════════════════════════════════════════════

function avance(dt) {
  sim.t += dt * VITESSES[sim.speedIdx].v;
  if (sim.t >= sim.tir.tFin) {
    sim.t = sim.tir.tFin; sim.play = false; sim.fini = true;
    majBoutons();
  }
  requestDraw();
}

var _lastTs = null;
function loop(ts) {
  requestAnimationFrame(loop);
  var dt = _lastTs === null ? 0 : Math.min(ts - _lastTs, 60) / 1000;
  _lastTs = ts;
  if (sim.play) avance(dt);
  if (!needsDraw) return;
  needsDraw = false;
  drawScene();
}

function resizeAll() { sizeCanvas(_el('canvas-scene')); requestDraw(); }

var _resizePending = false;
window.addEventListener('resize', function () {
  if (_resizePending) return;
  _resizePending = true;
  requestAnimationFrame(function () { _resizePending = false; resizeAll(); });
});

// Réglages d'ouverture
function reinitialise() {
  sim.anciens = []; sim.nbArchives = 0; sim.t = 0;
  Object.keys(REGLAGES).forEach(function (n) { sim[n] = REGLAGES[n].defaut; majChamp(n); });
  ['vecV', 'vecA', 'vecF'].forEach(function (n) { onVecteur(n, false); });
  onReperes(false);
  setCentre('canon');
  onSpeed(1);
  setZoom(ZOOM_OUVERTURE);
  chargeCanon();
}

function init() {
  reinitialise();
  _el('canvas-scene').addEventListener('wheel', function (e) {
    e.preventDefault();
    var pas = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
    setZoom(sim.zoom - Math.max(-150, Math.min(150, pas)) * 0.0004);
  }, { passive: false });
  _el('canvas-scene').addEventListener('dblclick', function () { setZoom(ZOOM_OUVERTURE); });
  resizeAll();
  requestAnimationFrame(loop);
}

// Pas l'événement load : il attendrait le script de statistiques
window.addEventListener('DOMContentLoaded', init);

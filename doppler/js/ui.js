// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  ui.js — Onglets, commandes du panneau, boucle d'animation,
//  démonstration écrite, redimensionnement.
//  Chargé en DERNIER. Dépend de sim.js, profil.js et dessus.js.
// ══════════════════════════════════════════════════════════════════════

'use strict';

var VALID_TABS = ['demonstration', 'vue-de-dessus'];
var activeTab = 'demonstration';

function _setText(id, txt) {
  var el = document.getElementById(id);
  if (el) el.textContent = txt;
}

// ══════════════════════════════════════════════════════════════════════
//  Onglets principaux + deep-linking (#demonstration / #vue-de-dessus)
// ══════════════════════════════════════════════════════════════════════

function setMainTab(tab) {
  activeTab = tab;
  VALID_TABS.forEach(function (t) {
    var actif = (t === tab);
    var view = document.getElementById('view-' + t);
    var sec  = document.getElementById('section-' + t);
    var btn  = document.getElementById('tab-' + t);
    if (view) view.style.display = actif ? '' : 'none';
    if (sec)  sec.style.display  = actif ? '' : 'none';
    if (btn)  btn.classList.toggle('active', actif);
  });

  // Les animations ne tournent que pour l'onglet visible
  if (tab !== 'demonstration') arreterLecture();
  if (tab !== 'vue-de-dessus') vdArreter();

  // Le canvas qui était en display:none avait une taille nulle :
  // le redimensionner maintenant qu'il est visible.
  resizeAll();

  // Mise à jour de l'URL sans empiler d'entrée d'historique.
  history.replaceState(null, '', location.pathname + '#' + tab);
}

// ══════════════════════════════════════════════════════════════════════
//  Temps : lecture, étapes, curseur
// ══════════════════════════════════════════════════════════════════════

var _raf = null;
var _dernierTs = 0;

function _boucle(ts) {
  _raf = null;
  if (!simD.lecture) return;
  var dt = Math.min((ts - _dernierTs) / 1000, 0.05);   // onglet resté en arrière-plan : pas de saut
  _dernierTs = ts;
  avancerTemps(dt);
  if (simD.lecture) _raf = requestAnimationFrame(_boucle);
}

// Avance la date de dt secondes réelles ; s'arrête sur l'instant visé.
function avancerTemps(dt) {
  var arret = simD.cible >= 0 ? dopCles()[simD.cible] : dopTFin();
  simD.t += dt * simD.vitesse;
  if (simD.mode === 'libre') {
    // Émetteur arrivé au récepteur ou sorti de l'écran : retour au départ avec les
    // mêmes réglages, à l'arrêt. Immobile, l'animation n'a pas de fin.
    if (simD.t >= arret && dopVEs() !== 0) { razDemo(); return; }
  } else if (simD.t >= arret) {
    simD.t = arret;
    arreterLecture();
  }
  majTemps();
}

function demarrerLecture(cible) {
  simD.cible = cible;
  simD.lecture = true;
  _majBoutonLecture();
  if (_raf === null) {
    _dernierTs = performance.now();
    _raf = requestAnimationFrame(_boucle);
  }
}

function arreterLecture() {
  simD.lecture = false;
  _majBoutonLecture();
}

function _majBoutonLecture() {
  var b = document.getElementById('btn-lecture');
  b.textContent = simD.lecture ? '⏸ Pause' : trad('▶ Lecture');
  b.classList.toggle('btn-pause', simD.lecture);
  b.classList.toggle('btn-play', !simD.lecture);
}

// Bouton Lecture / Pause : déroule l'animation jusqu'au bout (repart de 0 si elle est finie)
function basculerLecture() {
  if (simD.lecture) { arreterLecture(); return; }
  if (simD.t >= dopTFin() - 1e-6) razDemo();
  demarrerLecture(-1);
}

function razDemo() {
  if (simD.mode === 'libre') libreDepart();   // oublie le trajet joué, garde les réglages
  allerA(0);
}

// Place la date à la main (curseur, frise, étape précédente) : met en pause.
function allerA(t) {
  arreterLecture();
  simD.t = borner(t, 0, dopTFin());
  majTemps();
}

// Étape ▶ : joue l'animation jusqu'à l'instant clé suivant
function etapeSuivante() {
  var c = dopCles();
  for (var i = 0; i < c.length; i++) {
    if (c[i] > simD.t + 1e-6) { demarrerLecture(i); return; }
  }
}

// ◀ Étape : revient directement à l'instant clé précédent
function etapePrecedente() {
  var c = dopCles();
  for (var i = c.length - 1; i >= 0; i--) {
    if (c[i] < simD.t - 1e-6) { allerA(c[i]); return; }
  }
  allerA(0);
}

function onSliderTemps(v) { allerA(parseFloat(v) / 1000 * dopTFin()); }

function onSliderVitesse(v) {
  simD.vitesse = parseFloat(v);
  _setText('lbl-vitesse', '×' + fmtFR(simD.vitesse, 2));
}

// Met à jour tout ce qui dépend de la date : curseur, démonstration, scène
function majTemps() {
  if (simD.mode === 'libre') _suivreTrajet();
  var tFin = dopTFin(), c = dopCles();
  document.getElementById('sl-temps').value = Math.round(simD.t / tFin * 1000);
  _setText('lbl-temps', fmtFR(simD.t, 2) + ' s');
  document.getElementById('btn-etape-prec').disabled = simD.t <= 1e-6;
  document.getElementById('btn-etape-suiv').disabled = simD.t >= c[c.length - 1] - 1e-6;
  _majDemo();
  dessinerProfil();
}

// ══════════════════════════════════════════════════════════════════════
//  Démonstration écrite : lignes allumées selon la date
// ══════════════════════════════════════════════════════════════════════

function _majDemo() {
  var t = simD.t, c = dopCles(), e = 1e-6;
  // [atteinte, active] pour chacune des 5 lignes
  var etats = [
    [true,            t < c[1] - e],
    [t > e,           t > e && t < c[1] - e],
    [t >= c[1] - e,   t >= c[1] - e && t < c[2] - e],
    [t >= c[2] - e,   t >= c[2] - e && t < c[3] - e],
    [t >= c[3] - e,   t >= c[3] - e]
  ];
  for (var i = 0; i < 5; i++) {
    var el = document.getElementById('demo-l' + (i + 1));
    el.classList.toggle('atteinte', etats[i][0]);
    el.classList.toggle('active', etats[i][1]);
  }
}

// Textes de la démonstration qui dépendent du sens de déplacement
function _majTextesSens() {
  var rapproche = simD.sens > 0;
  var poser = function (cls, txt) {
    var els = document.querySelectorAll('.' + cls);
    for (var i = 0; i < els.length; i++) els[i].textContent = txt;
  };
  poser('dp-signe', rapproche ? '−' : '+');
  poser('dp-comp',  rapproche ? '>' : '<');
  poser('dp-verbe', rapproche ? trad('avance') : trad('recule'));
  poser('dp-intro', rapproche ? trad('se rapproche') : trad('s\'éloigne'));
}

// ══════════════════════════════════════════════════════════════════════
//  Paramètres de l'émetteur
// ══════════════════════════════════════════════════════════════════════

// Applique un changement de paramètre en restant sur la même étape : si la
// date était exactement un instant clé (qui dépend des paramètres), elle le reste.
function _changerParam(appliquer) {
  if (simD.mode === 'libre') {          // seule l'onde émise ensuite change
    appliquer();
    libreNouveauTroncon();
    _majValeurs();
    majTemps();
    return;
  }
  var ancre = dopIndiceCle(simD.t);
  appliquer();
  simD.t = ancre >= 0 ? dopCles()[ancre] : Math.min(simD.t, dopTFin());
  _majValeurs();
  majTemps();
}

// Changer de sens repart de t = 0 : la scène de départ n'est plus la même
function setSens(sens) {
  if (sens === simD.sens) return;
  simD.sens = sens;
  _majValeurs();
  razDemo();
  _majCommandes();
}

// Boutons et curseurs de l'émetteur, d'après simD
function _majCommandes() {
  document.getElementById('sens-rapproche').classList.toggle('active', simD.sens > 0);
  document.getElementById('sens-eloigne').classList.toggle('active', simD.sens < 0);
  document.getElementById('sl-ve').value = simD.vE;
  document.getElementById('sl-fe').value = simD.fE;
  _setText('lbl-ve', fmtFR(simD.vE, 0) + ' cm/s');
  _setText('lbl-fe', fmtFR(simD.fE, 1) + ' Hz');
  _majTextesSens();
}

// Mode Libre : en parcourant le temps, les commandes reprennent les réglages qui
// étaient en vigueur à la date affichée.
function _suivreTrajet() {
  var s = trajSeg(simD.trajet, simD.t);
  if (s.v === dopVEs() && s.f === simD.fE) return;
  simD.vE = Math.abs(s.v);
  if (s.v !== 0) simD.sens = s.v > 0 ? 1 : -1;
  simD.fE = s.f;
  _majCommandes();
  _majValeurs();
}

// ══════════════════════════════════════════════════════════════════════
//  Modes Démonstration / Libre
// ══════════════════════════════════════════════════════════════════════

// Réglages propres à chaque mode, retrouvés quand on y revient (ceux du mode
// Libre, ouvert par défaut, sont dans simD)
var CLES_MODE = ['sens', 'vE', 'fE', 'showCotes', 'showFrise', 'showLiens', 'showDemo'];
var _reglages = {
  demo: { sens: 1, vE: 8, fE: 1, showCotes: true, showFrise: true, showLiens: false, showDemo: false }
};

function setModeD(mode) {
  if (mode === simD.mode) return;
  arreterLecture();
  var garde = {};
  CLES_MODE.forEach(function (c) { garde[c] = simD[c]; });
  _reglages[simD.mode] = garde;
  CLES_MODE.forEach(function (c) { simD[c] = _reglages[mode][c]; });
  simD.mode = mode;
  simD.t = 0;
  _majMode();
  majTemps();
  resizeAll();
}

// Panneau et trajet de départ, d'après simD.mode
function _majMode() {
  var libre = simD.mode === 'libre';
  if (libre) libreDepart();
  document.getElementById('mode-demo').classList.toggle('active', !libre);
  document.getElementById('mode-libre').classList.toggle('active', libre);
  document.getElementById('row-etapes').style.display = libre ? 'none' : '';
  document.getElementById('row-showCotes').style.display = libre ? 'none' : '';
  document.getElementById('row-showDemo').style.display = libre ? 'none' : '';
  _majCases();
  _majCommandes();
  _majAffichageDemo();
  _majValeurs();
}

// Cases de la section Affichage, d'après simD
function _majCases() {
  ['showCotes', 'showFrise', 'showLiens', 'showDemo'].forEach(function (cle) {
    document.getElementById('cb-' + cle).checked = simD[cle];
  });
}

// Représentation de l'onde : 'vague' ou 'son'. Seul le dessin change, la date
// et la lecture en cours sont conservées.
function setRendu(rendu) {
  simD.rendu = rendu;
  document.getElementById('rendu-vague').classList.toggle('active', rendu === 'vague');
  document.getElementById('rendu-son').classList.toggle('active', rendu === 'son');
  document.getElementById('hint-son').style.display = rendu === 'son' ? '' : 'none';
  dessinerProfil();
}

function onSliderVE(v) {
  _changerParam(function () { simD.vE = parseFloat(v); });
  _setText('lbl-ve', fmtFR(simD.vE, 0) + ' cm/s');
}

function onSliderFE(v) {
  _changerParam(function () { simD.fE = parseFloat(v); });
  _setText('lbl-fe', fmtFR(simD.fE, 1) + ' Hz');
}

function toggleAffichage(cle, coche) {
  simD[cle] = coche;
  _majAffichageDemo();
  resizeAll();          // masquer la démonstration change la hauteur de la scène
}

function _majAffichageDemo() {
  document.getElementById('demo-bloc').style.display = simD.showDemo ? '' : 'none';
}

function _majValeurs() {
  _setText('ro-te',      fmtFR(dopTE(), 2) + ' s');
  _setText('ro-lambda',  fmtFR(dopLambda(), 1) + ' cm');
  _setText('ro-vete',    fmtFR(simD.vE * dopTE(), 1) + ' cm');
  _setText('ro-lambdap', fmtFR(dopLambdaP(), 1) + ' cm');
  _setText('ro-tr',      fmtFR(dopTR(), 2) + ' s');
  _setText('ro-fr',      fmtFR(dopFR(), 2) + ' Hz');
}

// ══════════════════════════════════════════════════════════════════════
//  Redimensionnement (anti-rebond requestAnimationFrame)
// ══════════════════════════════════════════════════════════════════════

function resizeAll() {
  if (sizeCanvas(cvProfil)) dessinerProfil();
  resizeDessus();                     // dessus.js (sans effet si l'onglet est masqué)
}

var _resizePending = false;
function _prevoirResize() {
  if (_resizePending) return;
  _resizePending = true;
  requestAnimationFrame(function () {
    _resizePending = false;
    resizeAll();
  });
}
window.addEventListener('resize', _prevoirResize);

// ══════════════════════════════════════════════════════════════════════
//  Initialisation
// ══════════════════════════════════════════════════════════════════════

function init() {
  cvProfil = document.getElementById('canvas-profil');
  ctxProfil = cvProfil.getContext('2d');
  initInteractionsProfil();
  initDessus();                       // dessus.js

  // Les curseurs reprennent l'état (un rechargement peut restaurer d'anciennes valeurs)
  document.getElementById('sl-vitesse').value = simD.vitesse;
  _majMode();

  var hash = window.location.hash.replace('#', '');
  if (VALID_TABS.indexOf(hash) !== -1) activeTab = hash;

  setMainTab(activeTab);
  majTemps();
  // Téléphone tourné : Safari prévient avant d'avoir fini de changer la taille de la page
  if (window.ResizeObserver) new ResizeObserver(_prevoirResize).observe(document.getElementById('left-col'));
}

// Pas l'événement load : il attendrait le script de statistiques
window.addEventListener('DOMContentLoaded', init);

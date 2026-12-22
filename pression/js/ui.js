// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  ui.js — Contrôles UI et boucle d'animation
//  Chargé en DERNIER. Dépend de sim.js et recipient.js.
//  Orchestre la boucle RAF, les événements des sliders/boutons,
//  la mise à jour des readouts, et l'initialisation générale.
// ══════════════════════════════════════════════════════════════════════

'use strict';

// ── Horodatage de la frame précédente ─────────────────────────────────
var _lastTs = null;

// ── Compteur pour les mises à jour à 10 Hz ────────────────────────────
var _readoutTimer  = 0;   // ms cumulés depuis la dernière mise à jour readout
var _rateTimer     = 0;   // ms cumulés depuis la dernière mise à jour wallRate
var READOUT_PERIOD = 100; // ms (10 Hz)
var RATE_PERIOD    = 100; // ms (10 Hz)

// ── Constante de temps du lissage du piston (ms) ───────────────────────
// 110 ms reproduit le facteur 0,15 par image d'un écran 60 Hz, mais sans
// dépendre du taux de rafraîchissement (cf. loop()).
var PISTON_TAU = 110;

// ══════════════════════════════════════════════════════════════════════
//  Boucle d'animation (RAF)
// ══════════════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  Onglets principaux (deep-linking #pression / #transformations)
// ══════════════════════════════════════════════════════════════════════

var ONGLETS = ['pression', 'transformations'];
var ongletPrincipal = 'pression';

function setMainTab(tab) {
  if (ONGLETS.indexOf(tab) === -1) tab = 'pression';
  ongletPrincipal = tab;
  ONGLETS.forEach(function (t) {
    var actif = (t === tab);
    document.getElementById('section-' + t).style.display    = actif ? '' : 'none';
    document.getElementById('panel-hint-' + t).style.display = actif ? '' : 'none';
    document.getElementById('tab-' + t).classList.toggle('active', actif);
  });
  document.getElementById('left-col').style.display    = tab === 'pression' ? '' : 'none';
  document.getElementById('tf-left-col').style.display = tab === 'transformations' ? '' : 'none';

  // La zone de dessin de l'onglet affiché vient de reprendre sa taille
  if (tab === 'pression') {
    if (_initPressionEnAttente) _initPression();
    else _doResize();
  } else {
    _tfDoResize();
  }
  // replaceState : un rechargement reste sur l'onglet affiché, sans empiler
  // d'entrées d'historique (cf. CONTEXTE_PROJET.md §9)
  history.replaceState(null, '', location.pathname + '#' + tab);
}

// ── Bandeau Informations (celui de l'onglet affiché) ───────────────────
function toggleHint() {
  var hint = document.getElementById('panel-hint-' + ongletPrincipal);
  if (hint) hint.classList.toggle('collapsed');
}

function loop(ts) {
  requestAnimationFrame(loop);

  // Onglet masqué : rien à calculer ni à dessiner. L'état reste figé et
  // reprend tel quel au retour (dtReal est plafonné à la reprise).
  if (ongletPrincipal !== 'pression') { _lastTs = null; return; }

  if (_lastTs === null) { _lastTs = ts; return; }

  var dtReal = Math.min(ts - _lastTs, 50);  // plafonné à 50 ms
  _lastTs = ts;

  // Le facteur de vitesse ne s'applique qu'au temps SIMULÉ : les compteurs
  // de chocs restent exprimés par seconde simulée (donc physiquement justes
  // au ralenti), et le rafraîchissement de l'affichage reste en temps réel.
  var dt = sim.paused ? 0 : dtReal * sim.speedFactor;

  // ── Intégration physique ──
  if (dt > 0) {
    stepPhysics(dt);
  }

  // ── Lissage du piston ──
  // Constante de temps exprimée en ms, et non en « 0,15 par image » : sans
  // cela le piston se déplace ~2,4 fois plus vite sur un écran 144 Hz que
  // sur un 60 Hz. exp(-dt/TAU) donne le même mouvement à tout framerate.
  var prevPistonY = sim.pistonY;
  sim.pistonY += (sim.pistonTargetY - sim.pistonY) * (1 - Math.exp(-dtReal / PISTON_TAU));
  // Si le piston a bougé, repousser les molécules en dehors
  if (Math.abs(sim.pistonY - prevPistonY) > 0.1) {
    pushMoleculesDownFromPiston();
  }

  // ── Taux de chocs et readouts (10 Hz) ──
  if (dt > 0) {
    _rateTimer    += dtReal;
    _readoutTimer += dtReal;

    if (_rateTimer >= RATE_PERIOD) {
      updateWallRates();
      _rateTimer = 0;
    }

    if (_readoutTimer >= READOUT_PERIOD) {
      updateReadouts();
      _readoutTimer = 0;
    }
  }

  // ── Rendu ──
  // En pause, l'image est identique d'une fois sur l'autre : on ne redessine
  // que si quelque chose l'a effectivement modifiée (curseur déplacé, piston
  // encore en mouvement, redimensionnement…). Évite de faire tourner le GPU
  // et la batterie pour rien sur le poste de l'élève.
  if (dt > 0 || sim.needsRedraw) {
    drawScene();
    sim.needsRedraw = false;
  }
}

// ══════════════════════════════════════════════════════════════════════
//  Cache des éléments du DOM
//  updateReadouts() tourne à 10 Hz et faisait huit getElementById() à
//  chaque passage ; les curseurs en font autant à chaque cran.
// ══════════════════════════════════════════════════════════════════════

var _el = {};

var _EL_IDS = [
  'it-T', 'it-n', 'it-V', 'it-top', 'it-bot', 'it-lft', 'it-rgt', 'it-mean',
  'sl-T', 'sl-n', 'sl-V', 'sl-gravity', 'sl-speed',
  'lbl-T', 'lbl-n', 'lbl-V', 'lbl-gravity', 'lbl-speed', 'lbl-n-molecules',
  'btn-playpause'
];

function _cacheElements() {
  for (var i = 0; i < _EL_IDS.length; i++) {
    _el[_EL_IDS[i]] = document.getElementById(_EL_IDS[i]);
  }
}

// ══════════════════════════════════════════════════════════════════════
//  Mise à jour des readouts
// ══════════════════════════════════════════════════════════════════════

function updateReadouts() {
  updatePressure();

  _el['it-T'].textContent  = sim.T_K + ' K';
  _el['it-n'].textContent  = sim.n_mol.toFixed(2).replace('.', ',') + ' mol';
  _el['it-V'].textContent  = _fmtVolume(sim.V_L);

  var top  = Math.round(sim.wallRate.top);
  var bot  = Math.round(sim.wallRate.bottom);
  var lft  = Math.round(sim.wallRate.left);
  var rgt  = Math.round(sim.wallRate.right);
  var mean = ((sim.wallRate.top + sim.wallRate.bottom + sim.wallRate.left + sim.wallRate.right) / 4).toFixed(1).replace('.', ',');

  _el['it-top'].textContent  = top  + ' /s';
  _el['it-bot'].textContent  = bot  + ' /s';
  _el['it-lft'].textContent  = lft  + ' /s';
  _el['it-rgt'].textContent  = rgt  + ' /s';
  _el['it-mean'].textContent = mean + ' /s';
}

// ── Formatage du volume en litres ──────────────────────────────────────
// Le curseur avance par pas de 0,5 L : une décimale suffit.
function _fmtVolume(V_L) {
  return V_L.toFixed(1).replace('.', ',') + ' L';
}

// ══════════════════════════════════════════════════════════════════════
//  Synchronisation UI → état sim (utilisé à l'init et au reset)
// ══════════════════════════════════════════════════════════════════════

function syncUIToSim() {
  // Sliders
  _el['sl-T'].value = sim.T_K;
  _el['sl-n'].value = sim.Nmol;
  _el['sl-V'].value = Math.round(sim.V_L * 10);

  // Labels
  _el['lbl-T'].textContent = sim.T_K;
  _updateLabelN(sim.Nmol);
  _updateLabelV(Math.round(sim.V_L * 10));

  // Slider pesanteur
  _el['sl-gravity'].value = 0;
  _el['lbl-gravity'].textContent = '0 g';

  // Curseur vitesse (dernier cran = ×1)
  _el['sl-speed'].value = SPEED_STEPS.length - 1;
  _el['lbl-speed'].textContent = SPEED_STEPS[SPEED_STEPS.length - 1].toFixed(2).replace('.', ',');

  // Bouton Play/Pause
  _updatePlayPauseBtn();

  // Afficheurs : en pause, la boucle ne les rafraîchit pas
  updateReadouts();
}

function _updateLabelN(Nmol) {
  var n_mol = Nmol / N_SCALE;
  _el['lbl-n'].textContent = n_mol.toFixed(2).replace('.', ',');
  _el['lbl-n-molecules'].innerHTML =
    '\u2248 ' + Nmol + ' mol\u00e9cules \u00e0 l\u2019\u00e9cran'
    + ' <span class="input-hint-sub">(100 mol\u00e9cules dessin\u00e9es pour 0,10&nbsp;mol)</span>';
}

function _updateLabelV(sliderVal) {
  var V_L = sliderVal / 10;
  _el['lbl-V'].textContent = V_L.toFixed(1).replace('.', ',');
}

function _updatePlayPauseBtn() {
  var btn = _el['btn-playpause'];
  if (sim.paused) {
    btn.textContent = '▶ Reprendre';
    btn.className   = 'btn btn-play';
  } else {
    btn.textContent = '⏸ Pause';
    btn.className   = 'btn btn-pause';
  }
}

// ══════════════════════════════════════════════════════════════════════
//  Gestionnaires des contrôles (appelés depuis index.html)
// ══════════════════════════════════════════════════════════════════════

// ── Play / Pause ──
function togglePause() {
  sim.paused = !sim.paused;
  _updatePlayPauseBtn();
}

// ── Slider Température ──
function onSliderT(val) {
  var T_new = parseInt(val, 10);
  _el['lbl-T'].textContent = T_new;
  setTemperature(T_new);
  updatePressure();
  updateReadouts();
}

// ── Slider Quantité de matière ──
function onSliderN(val) {
  var Nmol = parseInt(val, 10);
  _updateLabelN(Nmol);
  sim.n_mol = Nmol / N_SCALE;
  setMoleculeCount(Nmol);
  updatePressure();
  updateReadouts();
}

// ── Slider Volume ──
// Le slider va de 10 (= 1,0 L) à 100 (= 10,0 L), pas 5
function onSliderV(val) {
  var sliderVal = parseInt(val, 10);
  _updateLabelV(sliderVal);
  var V_L = sliderVal / 10;
  setVolume(V_L);
  updatePressure();
  updateReadouts();
}


// ── Toggle pesanteur ──
var GRAVITY_STEPS = [0, 0.5, 1, 2, 3];
var GRAVITY_LABELS = ['0', '0,5', '1', '2', '3'];

function onSliderGravity(val) {
  var idx = parseInt(val);
  sim.gravityFactor = GRAVITY_STEPS[idx];
  _el['lbl-gravity'].textContent = GRAVITY_LABELS[idx] + ' g';
}

// ── Vitesse d'animation ──
// Le ralenti permet de suivre un choc individuel, impossible à l'œil nu à
// vitesse réelle. Il n'agit que sur le pas de temps de la physique.
// Crans, étiquette (deux décimales) et nom d'état repris de ondes/, qui
// porte déjà ce curseur.
var SPEED_STEPS = [0.10, 0.25, 0.50, 1.00];

function onSliderSpeed(val) {
  var idx = parseInt(val, 10);
  sim.speedFactor = SPEED_STEPS[idx];
  _el['lbl-speed'].textContent = sim.speedFactor.toFixed(2).replace('.', ',');
}

// ══════════════════════════════════════════════════════════════════════
//  Glisser-déposer du piston
//  Faire varier V en tirant le piston est le geste naturel ; le curseur du
//  panneau reste synchronisé, et réciproquement.
// ══════════════════════════════════════════════════════════════════════

var _dragging = false;

// Coordonnées du pointeur dans le repère du canvas (px CSS, comme le dessin)
function _canvasPos(e) {
  var r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

// Applique une position verticale de piston : conversion en volume, calage
// sur le pas du curseur, puis synchronisation de tout le reste.
function _setPistonFromY(y) {
  var range = sim.boxTopMax - sim.boxTopMin;
  if (range === 0) return;

  var frac = (y - sim.boxTopMin) / range;
  if (frac < 0) frac = 0; else if (frac > 1) frac = 1;

  // Calage sur le pas de 0,5 L du curseur : sans lui, le curseur et
  // l'étiquette afficheraient une valeur arrondie différente de la position
  // réelle du piston.
  var V_L = Math.round((1.0 + frac * 9.0) * 2) / 2;

  setVolume(V_L);
  // Suivi immédiat du pointeur : passer par le lissage donnerait un piston
  // qui traîne derrière la souris.
  sim.pistonY = sim.pistonTargetY;
  // Le déplacement a lieu ENTRE deux images : la détection de mouvement de
  // loop() compare deux valeurs déjà à jour et ne verrait rien. Sans cet
  // appel, les molécules resteraient au-dessus du piston qui descend — de
  // façon durable en pause, où la physique ne tourne pas pour les rattraper.
  pushMoleculesDownFromPiston();
  sim.needsRedraw = true;

  _el['sl-V'].value = Math.round(V_L * 10);
  _updateLabelV(Math.round(V_L * 10));
  updateReadouts();
}

canvas.addEventListener('pointerdown', function (e) {
  var p = _canvasPos(e);
  if (!isOnPiston(p.x, p.y)) return;

  _dragging = true;
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = 'grabbing';
  e.preventDefault();
  _setPistonFromY(p.y);
});

canvas.addEventListener('pointermove', function (e) {
  var p = _canvasPos(e);

  if (_dragging) {
    _setPistonFromY(p.y);
    return;
  }
  // Hors glissement : signaler que le piston est saisissable
  canvas.style.cursor = isOnPiston(p.x, p.y) ? 'grab' : 'default';
});

function _endDrag(e) {
  if (!_dragging) return;
  _dragging = false;
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  canvas.style.cursor = isOnPiston(_canvasPos(e).x, _canvasPos(e).y) ? 'grab' : 'default';
}

canvas.addEventListener('pointerup', _endDrag);
canvas.addEventListener('pointercancel', _endDrag);
canvas.addEventListener('pointerleave', function () {
  if (!_dragging) canvas.style.cursor = 'default';
});

// ══════════════════════════════════════════════════════════════════════
//  Initialisation
// ══════════════════════════════════════════════════════════════════════

function init() {
  // Références du DOM (une fois pour toutes)
  _cacheElements();

  // Onglet demandé par l'URL. setMainTab() démarre aussi l'onglet Pression
  // s'il est affiché ; sinon son démarrage attend la première bascule.
  var hash = window.location.hash.replace('#', '');
  tfInit();
  setMainTab(ONGLETS.indexOf(hash) !== -1 ? hash : 'pression');
}

// ── Démarrage de l'onglet Pression ─────────────────────────────────────
// Il lui faut la taille de son canvas, nulle tant que l'onglet est masqué :
// on attend alors la bascule (cf. setMainTab), plutôt que de réessayer à
// chaque image.
var _initPressionEnAttente = true;

function _initPression() {
  // Une seule fois, même si une bascule d'onglet relance pendant qu'un
  // nouvel essai est déjà programmé
  if (!_initPressionEnAttente) return;

  // 1. Dimensionner le canvas et calculer la géométrie.
  //    On appelle directement _doResize() (variante synchrone de resize(),
  //    qui elle diffère d'une image) : la géométrie doit être connue AVANT
  //    initMolecules(). L'ancienne version recopiait ici les ~50 lignes de
  //    calcul de recipient.js, avec ses propres constantes de marge — les
  //    deux blocs avaient fini par diverger.
  _doResize();

  // Mise en page pas encore effectuée (conteneur de largeur nulle) :
  // réessayer à l'image suivante plutôt que de démarrer sur une boîte vide,
  // sauf si l'onglet est masqué (setMainTab relancera).
  if (_cw === 0 || _ch === 0) {
    if (ongletPrincipal === 'pression') requestAnimationFrame(_initPression);
    return;
  }
  _initPressionEnAttente = false;

  // 2. Initialiser les molécules (le piston est placé par _doResize())
  initMolecules();

  // 3. Calculer la pression initiale
  updatePressure();

  // 4. Synchroniser l'UI
  syncUIToSim();

  // 5. Lancer la boucle RAF
  requestAnimationFrame(loop);
}

// ── Raccourcis clavier ─────────────────────────────────────────────────
// Espace met en pause / reprend, R réinitialise — utile en projection, où
// viser un bouton du panneau à la souris depuis le fond de la classe n'est
// pas praticable.
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  // Ne pas doubler l'activation d'un curseur ou d'un bouton qui a le focus :
  // Espace et Entrée les actionnent déjà, et les flèches déplacent les sliders.
  var tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;

  var tfActif = (ongletPrincipal === 'transformations');
  if (e.key === ' ' || e.key === 'Spacebar') {
    e.preventDefault();   // sinon le navigateur tente de faire défiler
    if (tfActif) tfBasculerPause(); else togglePause();
  } else if (e.key === 'r' || e.key === 'R') {
    if (tfActif) tfReinitialiser(); else resetSim();
  }
});

// ── Démarrage ──────────────────────────────────────────────────────────
// DOMContentLoaded et non load : `load` attend TOUTES les ressources, y
// compris le script de statistiques distant. Hors ligne (usage en classe),
// la simulation restait figée jusqu'au timeout réseau.
document.addEventListener('DOMContentLoaded', init);

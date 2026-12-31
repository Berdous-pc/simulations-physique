/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* ui.js — boucle principale + bindings UI */

var activeTab = 'champ-pesanteur';
var validTabs = ['champ-pesanteur', 'champ-electrique'];

/* ─────────────────────────────────────────────────
   Boucle d'animation
───────────────────────────────────────────────── */
var _lastTs = null;

function loop(ts) {
    requestAnimationFrame(loop);

    if (_lastTs === null) { _lastTs = ts; return; }
    var dtReal = Math.min((ts - _lastTs) / 1000, 0.05);  // plafond 50 ms
    _lastTs = ts;

    if (activeTab === 'champ-pesanteur') {
        var _wasEnded = sim.ended;
        if (_rewindHeld) {
            /* Le rembobinage remplace l'avance : les deux dans la même image
               se battraient pour le même instant. Le rejeu recule avec lui —
               c'est la même horloge, vue de deux côtés. */
            rewindSim(dtReal);
            if (_replaySessionActive) {
                _replayT = Math.max(0, _replayT - dtReal * sim.speedFactor);
            }
            /* Rembobiner une course finie la remet en pause : on est revenu
               sur cet instant pour le regarder, pas pour repartir dès que le
               doigt se lève. */
            if (_wasEnded && !sim.ended) { sim.paused = true; _updatePlayBtn(); }
        } else {
            advanceSim(dtReal);
            if (!_wasEnded && sim.ended) _updatePlayBtn();
        }

        /* À la fin, le rejeu reste affiché sur son dernier instant : on peut le
           rembobiner. Lancer ou RAZ le quitte. */
        if (!_rewindHeld && _replayPlaying) {
            _replayT += dtReal * sim.speedFactor;
            if (_replayT >= _replayMaxT) {
                _replayT = _replayMaxT;
                _replayPlaying = false;
                _updatePlayBtn();
            }
        }

        avancerVue(sim, dtReal);
        drawAnim();
        drawGraph();
        _updateChrono(_replaySessionActive ? _replayT : sim.t, false);

    } else if (activeTab === 'champ-electrique') {
        var _wasEndedE = simE.ended;
        if (_rewindHeldE) {
            rewindSimE(dtReal);
            if (_replaySessionActiveE) {
                _replayTE = Math.max(0, _replayTE - dtReal * vitesseAnimE());
            }
            if (_wasEndedE && !simE.ended) { simE.paused = true; _updatePlayBtnE(); }
        } else {
            advanceSimE(dtReal);
            if (!_wasEndedE && simE.ended) _updatePlayBtnE();
        }

        if (!_rewindHeldE && _replayPlayingE) {
            _replayTE += dtReal * vitesseAnimE();
            if (_replayTE >= _replayMaxTE) {
                _replayTE = _replayMaxTE;
                _replayPlayingE = false;
                _updatePlayBtnE();
            }
        }

        avancerVue(simE, dtReal);
        drawAnimE();
        drawGraphE();
        _updateChrono(_replaySessionActiveE ? _replayTE : simE.t, true);
    }
    placerBulle();
}

/* ─────────────────────────────────────────────────
   Chronomètre overlay — affiche l'instant courant.
   En champ électrique les durées se comptent en nanosecondes, comme
   l'axe des graphes : la même horloge, la même unité.
───────────────────────────────────────────────── */
var _chronoEl   = null;
var _chronoLast = null;
var _chronoFs   = 0;

function _updateChrono(t, isNs) {
    if (_chronoEl === null) _chronoEl = document.getElementById('anim-chrono');
    if (!_chronoEl) return;

    /* Mêmes paramètres que les étiquettes d'axes de la zone d'animation
       (draw.js) : le chrono grandit et rétrécit avec elles. */
    var fs = isNs ? _animFontSize(13, 18, 0.038) : _animFontSize(14, 20, 0.041);
    if (Math.abs(fs - _chronoFs) > 0.25) {
        _chronoEl.style.fontSize = fs.toFixed(1) + 'px';
        _chronoFs = fs;
    }

    var txt = 't = ' + fmt(isNs ? t * 1e9 : t, 2) + (isNs ? ' ns' : ' s');
    if (txt !== _chronoLast) { _chronoEl.textContent = txt; _chronoLast = txt; }
}

/* ─────────────────────────────────────────────────
   Initialisation
───────────────────────────────────────────────── */
function init() {
    /* Deep-linking hash */
    var hash = window.location.hash.replace('#', '');
    if (validTabs.indexOf(hash) !== -1) activeTab = hash;

    setMainTab(activeTab);
    _lierSaisies();
    initAnimCanvas();
    initGraphCanvas();
    resetSim();
    expandBoundsGlobal();
    commitGraphBounds();
    _syncAllUI();
    renderSavedRuns();
    resetSimE();
    expandBoundsGlobalE();
    _updateCurrentRunColorE();
    commitGraphBoundsE();
    _syncAllUIE();
    requestAnimationFrame(loop);

    _initRewindBtn('btn-rewind',   false);
    _initRewindBtn('btn-e-rewind', true);
}

window.addEventListener('DOMContentLoaded', init);

/* ── Représentation des vecteurs : liste présente dans les deux onglets ── */
function setVecDisplayMode(mode) {
    vecDisplayMode = mode;
    document.querySelectorAll('.sel-vec-mode').forEach(function(sel) { sel.value = mode; });
}

function toggleSplitPhase() {
    sim.splitPhase = !sim.splitPhase;
    var btn = document.getElementById('btn-split-phase');
    btn.classList.toggle('active', sim.splitPhase);
    btn.setAttribute('aria-pressed', String(sim.splitPhase));
}

function setViewMode(mode) {
    var fromMode = sim.viewTrans ? sim.viewTrans.toMode : sim.viewMode;
    if (mode !== fromMode) {
        sim.viewTrans = { startT: Date.now() / 1000, fromMode: fromMode, toMode: mode };
    }
    _setSl('sel-vue', mode);
}

/* ─────────────────────────────────────────────────
   Raccourcis clavier
   Espace lance ou met en pause, R remet à zéro, Échap referme ce qui est
   ouvert. Espace agit même si un bouton ou un curseur vient d'être cliqué ; il
   ne garde son rôle habituel que dans un champ de saisie, une liste, ou sur
   une commande atteinte au clavier avec Tab.
───────────────────────────────────────────────── */
var _focusParTab = false;
document.addEventListener('pointerdown', function() { _focusParTab = false; }, true);

function _espacePris(el) {
    if (!el || !el.tagName) return false;
    if (_enSaisie(el) || el.tagName === 'SELECT') return true;
    return _focusParTab && (el.tagName === 'BUTTON' || el.tagName === 'A' || el.type === 'checkbox');
}

function _enSaisie(el) {
    return el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type !== 'range' && el.type !== 'checkbox');
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Tab') { _focusParTab = true; return; }
    if (e.key === 'Escape') {
        if (e.target && e.target.tagName && _enSaisie(e.target)) return;   /* annule la saisie, rien d'autre */
        if (fermerMenuCourse() || fermerMenuScene() || fermerMenuOutils() || fermerEpingle()) return;
        if (_pinModeActive) togglePinMode(); else quitterOutilGraphe();
        return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    if (e.key === ' ' || e.key === 'Spacebar') {
        if (_espacePris(e.target)) return;
        e.preventDefault();   /* sinon le navigateur fait défiler, ou reclique le bouton */
        if (e.repeat) return;
        if (activeTab === 'champ-electrique') togglePauseE(); else togglePause();
    } else if (e.key === 'r' || e.key === 'R') {
        if (e.target && e.target.tagName && (_enSaisie(e.target) || e.target.tagName === 'SELECT')) return;
        remettreAZero();
    }
});
/* Un bouton s'active au relâchement de la barre d'espace */
document.addEventListener('keyup', function(e) {
    if (e.key === ' ' && !_espacePris(e.target)) e.preventDefault();
});
/* Une liste garde le focus après le choix : Espace la rouvrirait */
document.addEventListener('change', function(e) {
    if (e.target.tagName === 'SELECT' && !_focusParTab) e.target.blur();
});

/* Le redimensionnement des canvas force un calcul de mise en page : une fois par
   image, et non à chaque événement resize. */
var _resizeRaf = null;

function _onResize() {
    _resizeRaf = null;
    fermerMenuOutils();
    fermerMenuScene();
    /* La proportion choisie au splitter est portée par des flex-grow
       (cf. initSplitter) : le navigateur la conserve tout seul au
       redimensionnement ; on ne fait que recalculer les canvas. */
    resizeAnimCanvas();
    resizeGraphCanvas();
}

window.addEventListener('resize', function () {
    if (_resizeRaf === null) _resizeRaf = requestAnimationFrame(_onResize);
});

/* ─────────────────────────────────────────────────
   Affichage de la zone graphes (masquée par défaut :
   l'animation occupe alors toute la colonne gauche).
   Le bouton, dans les commandes de la scène, sert aux deux onglets.
───────────────────────────────────────────────── */
var graphVisible = false;

function toggleGraphVisible() {
    graphVisible = !graphVisible;
    document.getElementById('left-col').classList.toggle('graph-off', !graphVisible);
    var btn = document.getElementById('btn-graphe');
    btn.classList.toggle('active', graphVisible);
    btn.setAttribute('aria-pressed', String(graphVisible));
    fermerMenuScene();
    oublierSurvol();      /* un point survolé sur le graphe masqué resterait affiché */
    _onResize();
}

/* ─────────────────────────────────────────────────
   Changement de tab principal
───────────────────────────────────────────────── */
function setMainTab(tab) {
    /* Un rejeu en cours sur l'onglet quitté garderait le bouton partagé
       "Tout rejouer" surligné sur le nouvel onglet. */
    _stopReplay();
    fermerMenuCourse();
    fermerEpingle();
    if (_pinModeActive) togglePinMode();
    oublierSurvol();
    activeTab = tab;
    validTabs.forEach(function (t) {
        var sec = document.getElementById('section-' + t);
        var btn = document.getElementById('tab-' + t);
        if (sec) sec.style.display = (t === tab) ? '' : 'none';
        if (btn) btn.classList.toggle('active', t === tab);
    });
    majLegende();
    _buildGraphCtrl();
    /* Une commande sans objet dans un onglet est absente : pas de projection
       entre des armatures, ni d'armatures en pesanteur. */
    var elec = (tab === 'champ-electrique');
    _majRepere();
    _majBoutonsVue();
    document.getElementById('sel-vue').style.display = elec ? 'none' : '';
    document.getElementById('btn-zoom-armatures').style.display = elec ? '' : 'none';

    /* Le rejeu vient d'être interrompu : les deux boutons Lancer/Pause doivent
       repasser sur le libellé correspondant à leur simulation. */
    _updatePlayBtn();
    _updatePlayBtnE();

    history.replaceState(null, '', location.pathname + '#' + tab);
}

/* ─────────────────────────────────────────────────
   Contrôles play / pause / reset
───────────────────────────────────────────────── */
/* Un départ impossible (trajet de durée nulle) s'explique à l'écran plutôt que
   de finir aussitôt sans un mot. */
function _departImpossible() {
    if (sim._trajet.T > 0) return false;
    showAnimToast(trad('Le ballon est posé au sol : lui donner de la hauteur, ou une vitesse vers le haut'));
    return true;
}

function togglePause() {
    if (_replaySessionActive) {
        /* Le bouton pilote le rejeu ; une fois fini, il lance la simulation */
        if (_replayT < _replayMaxT) {
            _replayPlaying = !_replayPlaying;
            _updatePlayBtn();
            return;
        }
        _stopReplay();
    }
    if (sim.t === 0 && sim.paused && _departImpossible()) return;
    if (sim.ended) {
        /* Remise à zéro automatique : rien n'a changé, les épingles restent */
        resetSimAnim(true);
        commitGraphBounds();
        sim.paused = false;
    } else {
        /* Lancement (t=0) : on fige la vue (animation + graphe) sur cette run.
           Reprise après pause en cours de vol (t>0) : rien ne change. */
        if (sim.paused && sim.t === 0) { expandBoundsGlobal(); commitGraphBounds(); }
        sim.paused = !sim.paused;
    }
    _updatePlayBtn();
}

/* Bornes de l'animation (xMin/xMax/yMax/maxT) : elles suivent les réglages en
   direct, comme en champ électrique. On s'adapte à la run la plus grande (courante + runs sauvegardées
   visibles), comme pour commitGraphBounds ci-dessous. */
function expandBoundsGlobal() {
    sim.xMin        = sim._ownXMin;
    sim.xMax        = sim._ownXMax || sim.xMax;
    sim.yMax        = sim._ownYMax || sim.yMax;
    sim.maxT        = sim._ownMaxT || sim.maxT;
    for (var i = 0; i < savedRuns.length; i++) {
        var r = savedRuns[i];
        if (r.hidden) continue;
        if (r.xMin < sim.xMin) sim.xMin = r.xMin;
        if (r.xMax > sim.xMax) sim.xMax = r.xMax;
        if (r.yMax > sim.yMax) sim.yMax = r.yMax;
        if (r.maxT > sim.maxT) sim.maxT = r.maxT;
    }
    _elargirAuFantome(sim);
    cadrerVue(sim);
}

/* Bornes du graphe : ne se mettent à jour qu'au lancement d'une run (bouton "Lancer"),
   pas à chaque changement de paramètre — voir togglePause. On s'adapte à la run la
   plus grande (courante + runs sauvegardées visibles), pour que tout soit visible. */
function commitGraphBounds() {
    var gb = JSON.parse(JSON.stringify(sim._ownGraphBounds || sim.graphBounds || {}));
    /* Copie figée, propre à la run courante seule (ni fusionnée avec les autres
       runs, ni modifiable par "Adapter" sur une autre run) : utilisée par le
       graphe "Energies" quand "Simulation actuelle" est sélectionnée. */
    sim.committedOwnGraphBounds = JSON.parse(JSON.stringify(gb));
    for (var i = 0; i < savedRuns.length; i++) {
        var r = savedRuns[i];
        if (r.hidden) continue;
        if (r.graphBounds && gb) {
            var keys = Object.keys(gb);
            for (var k = 0; k < keys.length; k++) {
                var key = keys[k];
                if (r.graphBounds[key]) {
                    if (r.graphBounds[key].min < gb[key].min) gb[key].min = r.graphBounds[key].min;
                    if (r.graphBounds[key].max > gb[key].max) gb[key].max = r.graphBounds[key].max;
                }
            }
        }
    }
    sim.graphBounds = gb;
    sim.bornesRun   = null;
}

/* Vue d'ensemble de la scène et des graphes, toutes simulations visibles */
function adapterVue() {
    expandBoundsGlobal();
    recadrer(sim);
    oublierVuesGraphe(sim);
    commitGraphBounds();
}

/* « Adapter », au-dessus des graphes */
function adapterGraphes() {
    oublierVuesGraphe(_simActive());
    if (activeTab === 'champ-electrique') commitGraphBoundsE(); else commitGraphBounds();
}

/* La simulation id vient d'être masquée, affichée ou supprimée : les graphes se
   recalent, sauf s'ils sont adaptés à une autre. Une vue choisie par
   l'utilisateur est conservée. */
function _majBornesGraphes(s, id) {
    if (s.bornesRun !== null && s.bornesRun !== id) return;
    if (s === simE) commitGraphBoundsE(); else commitGraphBounds();
}

/* Appelée à chaque changement de réglage : les épingles de la simulation en
   cours disparaissent avec elle, sauf si l'on relance sans rien changer. */
function resetSimAnim(garderEpingles) {
    var epingles = sim.analysisPoints;
    if (garderEpingles !== true) { garderFantome(sim); oublierTangentes(sim, null); }
    _stopReplay();
    sim.paused = true;
    resetSim();
    if (garderEpingles === true) sim.analysisPoints = epingles;
    majValeurs(sim);
    expandBoundsGlobal();
    _updateCurrentRunColor();
    _updatePlayBtn();
    Saisie.maj();
}

/* Bouton RAZ et touche R : la trajectoire reste en pâle ; un second RAZ, mobile
   déjà au départ, l'efface. Pendant un rejeu, RAZ ne fait que le quitter. */
function remettreAZero() {
    var s = _simActive();
    if (s.t === 0 && !(s === simE ? _replaySessionActiveE : _replaySessionActive)) s.fantome = null;
    if (activeTab === 'champ-electrique') resetSimAnimE(); else resetSimAnim();
}

/* État et libellé d'un bouton Lancer / Pause */
function _majLecture(id, idSave, enCours, reprise, nbSaved, fini) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.textContent = enCours ? trad('⏸ Pause') : reprise ? trad('▶ Reprendre') : trad('▶ Lancer');
    btn.className   = 'btn ' + (enCours ? 'btn-pause' : 'btn-play');
    _updateSaveBtn(document.getElementById(idSave), nbSaved, fini);
    _majToutRejouer();
}

function _updatePlayBtn() {
    var rejeu = _replaySessionActive;
    _majLecture('btn-playpause', 'btn-save',
        rejeu ? _replayPlaying : !(sim.paused || sim.ended),
        rejeu ? _replayT < _replayMaxT : sim.t > 0 && !sim.ended,
        savedRuns.length, sim.ended);
}

/* ─────────────────────────────────────────────────
   Bouton "Sauvegarder" — libellé et raison de l'inactivité
   Le compteur (n/5) tient dans le bouton et explique de lui-même le grisé à
   5/5. L'ancien libellé "Nombre max de sauvegardes atteint." passait sur
   trois lignes dans un panneau à 200 px et décalait toute la colonne.
───────────────────────────────────────────────── */
function _updateSaveBtn(btn, nbSaved, ended) {
    btn.textContent = trad('✦ Sauvegarder ({a}/{b})', { a: nbSaved, b: MAX_SAVED_RUNS });
    btn.disabled = (nbSaved >= MAX_SAVED_RUNS) || !ended;
    if (nbSaved >= MAX_SAVED_RUNS) {
        btn.title = trad('Maximum de {a} simulations sauvegardées atteint — supprimez-en une (✕ dans la légende) pour en enregistrer une nouvelle.', { a: MAX_SAVED_RUNS });
    } else if (!ended) {
        btn.title = trad('Disponible une fois la simulation terminée.');
    } else {
        btn.title = trad('Conserver cette simulation pour la comparer aux suivantes.');
    }
}

/* ─────────────────────────────────────────────────
   Slider vitesse (crans 0-3 → ×0.1 / ×0.25 / ×0.5 / ×1)
───────────────────────────────────────────────── */
/* ─────────────────────────────────────────────────
   Rembobinage — un bouton qu'on maintient

   Le geste est celui des pages Lentille et Lunette : tant que le doigt
   appuie, le temps recule ; dès qu'il lâche, l'animation retrouve l'état
   qu'elle avait — en lecture elle repart, en pause elle reste où le
   rembobinage l'a laissée. C'est ce qui en fait un outil de classe : on
   revient sur l'instant qu'on veut commenter sans relancer la course
   depuis le début, et sans avoir à viser une position sur une réglette.

   La vitesse du recul est celle du curseur Vitesse, dont l'étiquette
   affiche ⏪ le temps de l'appui : le même curseur pour les deux sens, et
   rien de plus à régler.

   Le pointeur est capturé : relâcher hors du bouton — voire hors de la
   fenêtre — arrête bien le rembobinage, là où un simple mouseup sur le
   bouton l'aurait laissé filer.
───────────────────────────────────────────────── */
var _rewindHeld  = false;
var _rewindHeldE = false;

function _initRewindBtn(id, isE) {
    var btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (btn.setPointerCapture) btn.setPointerCapture(e.pointerId);
        _rewindStart(isE);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) {
        btn.addEventListener(ev, function () { _rewindStop(isE); });
    });
}

function _rewindStart(isE) {
    if (isE ? _rewindHeldE : _rewindHeld) return;
    if (isE) _rewindHeldE = true; else _rewindHeld = true;
    var btn = document.getElementById(isE ? 'btn-e-rewind' : 'btn-rewind');
    if (btn) btn.classList.add('active');
    _setTxt(isE ? 'lbl-e-speed' : 'lbl-speed', '⏪');
}

function _rewindStop(isE) {
    if (!(isE ? _rewindHeldE : _rewindHeld)) return;
    if (isE) _rewindHeldE = false; else _rewindHeld = false;
    var btn = document.getElementById(isE ? 'btn-e-rewind' : 'btn-rewind');
    if (btn) btn.classList.remove('active');
    /* L'étiquette revient à la graduation choisie : la relire sur le curseur
       lui-même évite de tenir un second exemplaire de la vitesse courante. */
    var sl = document.getElementById(isE ? 'sl-e-speed' : 'sl-speed');
    if (sl) { if (isE) onSliderSpeedE(sl.value); else onSliderSpeed(sl.value); }
    if (isE) _updatePlayBtnE(); else _updatePlayBtn();
}

function onSliderSpeed(v) {
    sim.speedFactor = SPEED_VALUES[parseInt(v)];
    document.getElementById('lbl-speed').textContent =
        '×' + sim.speedFactor.toFixed(2).replace('.', I18n.virgule);
}

/* ─────────────────────────────────────────────────
   Mode affichage trajectoire
───────────────────────────────────────────────── */
function setDisplayMode(mode) {
    sim.displayMode = mode;
    ['trajectory', 'chrono', 'both'].forEach(function (m) {
        var btn = document.getElementById('btn-disp-' + m);
        if (btn) btn.classList.toggle('active', m === mode);
    });
    var dtRow = document.getElementById('deltat-row');
    if (dtRow) dtRow.style.display = (mode === 'chrono' || mode === 'both') ? '' : 'none';
    if (mode === 'chrono' || mode === 'both') {
        _regenererChrono(sim);
    }
}

/* ─────────────────────────────────────────────────
   Vecteurs
───────────────────────────────────────────────── */
function toggleFieldG(val) {
    sim.showFieldG = val;
}

function toggleVecPos() {
    sim.showVecPos = !sim.showVecPos;
    document.getElementById('btn-vec-pos').classList.toggle('active', sim.showVecPos);
}
function toggleVecVit() {
    sim.showVecVit = !sim.showVecVit;
    document.getElementById('btn-vec-vit').classList.toggle('active', sim.showVecVit);
}
function toggleVecAcc() {
    sim.showVecAcc = !sim.showVecAcc;
    document.getElementById('btn-vec-acc').classList.toggle('active', sim.showVecAcc);
}
function toggleVecForces() {
    sim.showVecForces = !sim.showVecForces;
    document.getElementById('btn-vec-forces').classList.toggle('active', sim.showVecForces);
}
function toggleVecSumF() {
    sim.showVecSumF = !sim.showVecSumF;
    document.getElementById('btn-vec-sumf').classList.toggle('active', sim.showVecSumF);
}


/* ─────────────────────────────────────────────────
   Conditions initiales
───────────────────────────────────────────────── */
/* Appelées par le curseur et par le champ de saisie, avec la valeur exacte */
function _regler(cle, curseur, v) {
    sim[cle] = parseFloat(v);
    _setSl(curseur, sim[cle]);
    resetSimAnim();
}
function onSliderMass(v)  { _regler('mass',  'sl-mass',  v); }
function onSliderX0(v)    { _regler('x0',    'sl-x0',    v); }
function onSliderV0(v)    { _regler('v0',    'sl-v0',    v); }
function onSliderAlpha(v) { sim.alphaHaut = null; _regler('alpha', 'sl-alpha', v); }

/* Un lancer vers le bas n'a de sens qu'au-dessus du sol : au sol, un angle négatif
   passe à 0°, et revient si l'on remonte le ballon sans avoir touché à l'angle. */
function onSliderH(v) {
    sim.h = parseFloat(v);
    if (sim.h === 0 && sim.alpha < 0) {
        sim.alphaHaut = sim.alpha;
        sim.alpha = 0;
    } else if (sim.h > 0 && sim.alphaHaut !== null) {
        sim.alpha = sim.alphaHaut;
        sim.alphaHaut = null;
    }
    _majBornesAlpha();
    _regler('h', 'sl-h', v);
}

var _saisieAlpha = null;

function alphaMin() { return sim.h > 0 ? -90 : 0; }

function _majBornesAlpha() {
    var min = alphaMin();
    document.getElementById('sl-alpha').min = min;
    document.getElementById('num-alpha').title = min ? trad('Entre −90 et 90°') : trad('Entre 0 et 90° (dès −90° si h > 0)');
    if (_saisieAlpha) _saisieAlpha.min = min;
    _setSl('sl-alpha', sim.alpha);
}

/* Ballon déplacé dans la scène : les deux à la fois */
function reglerPosition(x0, h) {
    if (x0 === sim.x0 && h === sim.h) return;
    sim.x0 = x0;
    _setSl('sl-x0', x0);
    onSliderH(h);
}

/* 9,81 est la seule valeur usuelle à ne pas tomber sur un cran du curseur : le
   cran 9,8 la vaut donc. Au clavier, 9,8 reste 9,8. */
function onSliderG(v) {
    _regler('g', 'sl-g', Math.abs(parseFloat(v) - 9.8) < 0.05 ? 9.81 : v);
}

/* ─────────────────────────────────────────────────
   Frottements
───────────────────────────────────────────────── */
function toggleFriction() {
    sim.useFriction = !sim.useFriction;
    var btn = document.getElementById('btn-friction');
    if (btn) btn.classList.toggle('active', sim.useFriction);
    resetSimAnim();
}

/* ─────────────────────────────────────────────────
   Vent
───────────────────────────────────────────────── */
function onSliderWind(v) {
    _updateWindTrack(parseFloat(v));
    _regler('windForce', 'sl-wind', v);
}

function _updateWindTrack(v) {
    var sl = document.getElementById('sl-wind');
    if (!sl) return;
    var min = parseFloat(sl.min);
    var max = parseFloat(sl.max);
    var pct = (v - min) / (max - min) * 100;
    var center = (-min) / (max - min) * 100;
    var left  = Math.min(pct, center);
    var right = 100 - Math.max(pct, center);
    sl.style.background =
        'linear-gradient(to right,' +
        ' #e0dcd8 0%, #e0dcd8 ' + left + '%,' +
        ' #4a7aaa ' + left + '%, #4a7aaa ' + (100 - right) + '%,' +
        ' #e0dcd8 ' + (100 - right) + '%, #e0dcd8 100%)';
}

/* ─────────────────────────────────────────────────
   Slider Δt
───────────────────────────────────────────────── */
function onSliderDeltaT(v) {
    sim.deltaT = parseFloat(v);
    Saisie.maj();
    if (sim.displayMode === 'chrono' || sim.displayMode === 'both') {
        _regenererChrono(sim);
    }
}

/* ─────────────────────────────────────────────────
   Synchronisation complète de l'UI sur sim.*
───────────────────────────────────────────────── */
function _syncAllUI() {
    /* Vitesse */
    var speedIdx = SPEED_VALUES.indexOf(sim.speedFactor);
    if (speedIdx === -1) speedIdx = 3;
    var slSpeed = document.getElementById('sl-speed');
    if (slSpeed) slSpeed.value = speedIdx;
    document.getElementById('lbl-speed').textContent =
        '×' + sim.speedFactor.toFixed(2).replace('.', I18n.virgule);

    /* Conditions initiales */
    oublierTrajet(sim);
    _setSl('sl-mass',  sim.mass);
    _setSl('sl-x0',    sim.x0);
    _setSl('sl-h',     sim.h);
    _setSl('sl-v0',    sim.v0);
    sim.alphaHaut = null;
    _majBornesAlpha();
    _setSl('sl-g',     sim.g);
    onSliderWind(sim.windForce);     /* remet aussi la simulation au départ */
    _setSl('sl-deltat', sim.deltaT);

    /* Modes */
    setDisplayMode(sim.displayMode);
    document.getElementById('btn-vec-pos').classList.toggle('active', sim.showVecPos);
    document.getElementById('btn-vec-vit').classList.toggle('active', sim.showVecVit);
    document.getElementById('btn-vec-acc').classList.toggle('active', sim.showVecAcc);
    document.getElementById('btn-vec-forces').classList.toggle('active', sim.showVecForces);
    document.getElementById('btn-vec-sumf').classList.toggle('active', sim.showVecSumF);

    /* Cases à cocher */
    _setChk('chk-field-g',      sim.showFieldG);
    _setChk('chk-hover-coords', sim.hoverShowCoords);

    _updatePlayBtn();
}

function _setTxt(id, v) {
    var el = document.getElementById(id);
    if (el) el.textContent = v;
}

function _setSl(id, val) {
    var el = document.getElementById(id);
    if (el) el.value = val;
}

function _setChk(id, val) {
    var el = document.getElementById(id);
    if (el) el.checked = !!val;
}

/* ═════════════════════════════════════════════════
   Saisie au clavier (js/saisie.js)
   ─────────────────────────────────────────────────
   Le champ appelle la même fonction que le curseur, avec la valeur exacte, qui
   peut tomber entre deux crans.
═════════════════════════════════════════════════ */
/* min décimales au moins, max au plus si la valeur en demande davantage */
function fmtSaisie(v, min, max) {
    var d = min;
    while (d < max && Math.abs(v - parseFloat(v.toFixed(d))) > 1e-9 * Math.max(1, Math.abs(v))) d++;
    if (parseFloat(v.toFixed(d)) === 0) v = 0;
    return fmt(v, d).replace('-', '−');
}

function _lierSaisies() {
    function lier(cle, min, max, dMin, dMax, lire, regler) {
        return Saisie.lier({
            champ: 'num-' + cle, curseur: 'sl-' + cle, min: min, max: max, decimales: dMax,
            lire: function() { return fmtSaisie(lire(), dMin, dMax); },
            /* Une valeur retapée à l'identique n'efface pas la simulation */
            regler: function(v) { if (Math.abs(v - lire()) > 1e-9) regler(v); }
        });
    }
    /* Le curseur porte la valeur, puis la fonction la lit avec son exposant */
    function parCurseur(id, f) { return function(v) { _setSl(id, v); f(); }; }

    lier('v0',    0,   40, 0, 2, function() { return sim.v0; },        onSliderV0);
    _saisieAlpha = lier('alpha', 0, 90, 0, 1, function() { return sim.alpha; }, onSliderAlpha);
    _majBornesAlpha();
    lier('x0',    -20, 20, 0, 2, function() { return sim.x0; },        onSliderX0);
    lier('h',     0,   20, 0, 2, function() { return sim.h; },         onSliderH);
    lier('g',     1,   20, 2, 2, function() { return sim.g; },         function(v) { _regler('g', 'sl-g', v); });
    lier('mass',  0.1, 2,  2, 2, function() { return sim.mass; },      onSliderMass);
    lier('wind',  -5,  5,  1, 1, function() { return sim.windForce; }, onSliderWind);
    lier('deltat', 0.05, 1, 2, 2, function() { return sim.deltaT; },
         function(v) { _setSl('sl-deltat', v); onSliderDeltaT(v); });

    lier('e-v0',    0,    9.99, 2, 2, function() { return simE.v0 / Math.pow(10, simE.expV0); },
         parCurseur('sl-e-v0', onChangeEV0));
    lier('e-alpha', -45,  45,   0, 1, function() { return simE.alpha; },   onSliderEAlpha);
    lier('e-E',     -9.9, 9.9,  1, 1, function() { return simE.E / Math.pow(10, simE.expE); },
         parCurseur('sl-e-E', onChangeEE));
    lier('e-L',     5,    50,   1, 1, function() { return simE.L * 100; }, onSliderEL);
    lier('e-gap',   2,    20,   0, 1, function() { return simE.e * 100; }, onSliderEGap);
    _saisieDeltaTE = lier('e-deltat', 0.1, 3, 0, 1, function() { return simE.deltaT / 1e-9; },
         function(v) { onSliderDeltaTE(v / simE.temps); });
    _majTempsE();
}

/* ─────────────────────────────────────────────────
   Repère (orthonormé / adapté), propre à chaque onglet
───────────────────────────────────────────────── */
function _majRepere() {
    var ortho = (_simActive().axisMode === 'ortho');
    [['btn-axis-ortho', ortho], ['btn-axis-adapt', !ortho]].forEach(function(b) {
        var el = document.getElementById(b[0]);
        el.classList.toggle('active', b[1]);
        el.setAttribute('aria-pressed', String(b[1]));
    });
}

function choisirRepere(mode) {
    if (_simActive().axisMode !== mode) toggleAxisMode();
}

/* s : simulation dont on change le repère, celle de l'onglet ouvert par défaut */
function toggleAxisMode(s) {
    s = s || _simActive();
    var avant = _avantRedim();
    s.axisMode = (s.axisMode === 'ortho') ? 'adapted' : 'ortho';
    cadrerVue(s);
    if (!s.vueAuto) _redimVue(s, avant, false);
    _majRepere();
}

/* ─────────────────────────────────────────────────
   Replay & adapter
───────────────────────────────────────────────── */
var _replayPlaying       = false;
var _replaySessionActive = false;
var _replayT       = 0;
var _replayMaxT    = 0;

/* Quitte le rejeu, dans les deux onglets */
function _stopReplay() {
    _replayPlaying        = false;
    _replaySessionActive  = false;
    _replayT              = 0;
    _replayPlayingE       = false;
    _replaySessionActiveE = false;
    _replayTE             = 0;
    _majToutRejouer();
    _majTempsE();   /* l'échelle de temps redevient celle de la course en cours */
}

/* Durée du plus long des mouvements affichés, 0 s'il n'y en a aucun */
function _dureeRejeu(runs) {
    return runs.reduce(function(m, r) {
        return r.hidden ? m : Math.max(m, r.graphData[r.graphData.length - 1].t);
    }, 0);
}

/* Rejoue ensemble les simulations visibles. Chronomètre, pause, rembobinage et
   graphes suivent alors l'horloge du rejeu. */
function toutRejouer() {
    if (activeTab === 'champ-electrique') { toutRejouerE(); return; }
    var T = _dureeRejeu(savedRuns), epingles = sim.analysisPoints;
    if (!T) return;
    _replayMaxT = T;
    _replayT = 0;
    _replayPlaying = true;
    _replaySessionActive = true;
    sim.paused = true;
    resetSim();
    sim.analysisPoints = epingles;
    commitGraphBounds();
    _updatePlayBtn();
}

function toutRejouerE() {
    var T = _dureeRejeu(_visibleSavedRunsE()), epingles = simE.analysisPoints;
    if (!T) return;
    _replayMaxTE = T;
    _replayTE = 0;
    _replayPlayingE = true;
    _replaySessionActiveE = true;
    simE.paused = true;
    resetSimE();
    simE.analysisPoints = epingles;
    commitGraphBoundsE();
    _majTempsE();
    _updatePlayBtnE();
}

/* Une simulation vient d'être masquée, affichée ou supprimée pendant le rejeu */
function _majDureeRejeu() {
    if (_replaySessionActive) {
        _replayMaxT = _dureeRejeu(savedRuns);
        _replayT = Math.min(_replayT, _replayMaxT);
        if (!_replayMaxT) _stopReplay();
        _updatePlayBtn();
    }
    if (_replaySessionActiveE) {
        _replayMaxTE = _dureeRejeu(_visibleSavedRunsE());
        _replayTE = Math.min(_replayTE, _replayMaxTE);
        if (!_replayMaxTE) _stopReplay(); else _majTempsE();
        _updatePlayBtnE();
    }
}

/* Adapte la scène et les graphes à une seule simulation. Comme après un zoom,
   la vue reste ainsi jusqu'à « Recadrer » (« Adapter » pour les graphes). */
function adapterVueRun(id) {
    var s   = _simActive();
    var run = _courses().find(function(r) { return r.id === id; });
    if (!run) return;
    if (run.hidden) masquerCourse(id);
    voirCadre(s, (s === simE) ? cadreE(run.xMax, run.yMax, run.yTraj) : cadreP(run.xMin, run.xMax, run.yMax));
    oublierVuesGraphe(s);
    s.graphBounds = JSON.parse(JSON.stringify(run.graphBounds));
    s.bornesRun   = id;
}

/* ─────────────────────────────────────────────────
   Sauvegarde de runs
───────────────────────────────────────────────── */
var _currentRunColor = SAVE_COLORS[0];
/* Le numéro d'une simulation est le rang de sa couleur : il ne change pas quand
   on en supprime une autre. La simulation en cours garde sa couleur tant
   qu'elle est libre. */
function _couleurLibre(runs, actuelle) {
    var used = runs.map(function(r) { return r.color; });
    if (SAVE_COLORS.indexOf(actuelle) !== -1 && used.indexOf(actuelle) === -1) return actuelle;
    return SAVE_COLORS.find(function(c) { return used.indexOf(c) === -1; }) || COL_SANS_NUMERO;
}
function numeroCourse(run) { return SAVE_COLORS.indexOf(run.color) + 1; }

function _updateCurrentRunColor() {
    _currentRunColor = _couleurLibre(savedRuns, _currentRunColor);
}

/* Les panneaux des deux onglets ont chacun leur case : l'état est porté par la
   simulation, sim ou simE. */
function setHoverShowCoords(val) {
    _simActive().hoverShowCoords = val;
}

function sauvegarderRun() {
    if (!sim.ended || savedRuns.length >= MAX_SAVED_RUNS) return;
    var color = _currentRunColor;
    savedRuns.push({
        id: _nextSaveId++,
        color: color,
        mass: sim.mass,
        x0: sim.x0,
        h: sim.h,
        v0: sim.v0,
        alpha: sim.alpha,
        g: sim.g,
        useFriction: sim.useFriction,
        windForce: sim.windForce,
        displayMode: sim.displayMode,
        trajPoints:     sim.trajPoints.slice(),
        chronoSnaps:    sim.chronoSnaps.map(function(s) { return Object.assign({}, s); }),
        graphData:      sim.graphData.map(function(d) { return Object.assign({}, d); }),
        analysisPoints: sim.analysisPoints.map(function(p) { return Object.assign({}, p); }),
        xMin:         sim._ownXMin,
        xMax:         sim._ownXMax,
        yMax:         sim._ownYMax,
        maxT:         sim._ownMaxT,
        graphBounds:  JSON.parse(JSON.stringify(sim._ownGraphBounds || sim.graphBounds)),
        /* Sans vecteurs au départ, pour ne pas charger la scène (⋯ les active) */
        showVecPos: false, showVecVit: false, showVecAcc: false,
        showVecForces: false, showVecSumF: false,
        hidden: false
    });
    renderSavedRuns();
    _buildGraphCtrl();
    confierTangentes(sim, _nextSaveId - 1);
    oublierTrajet(sim);
    resetSimAnim();   /* efface la run courante — elle est désormais affichée via la couche sauvegardée */
}

function supprimerSauvegardeRun(id) {
    savedRuns = savedRuns.filter(function(r) { return r.id !== id; });
    _updateCurrentRunColor();
    if (sim.energyCfg1.runId === id) sim.energyCfg1.runId = null;
    if (sim.energyCfg2.runId === id) sim.energyCfg2.runId = null;
    oublierTangentes(sim, id);
    expandBoundsGlobal();
    _majBornesGraphes(sim, id);
    renderSavedRuns();
    _buildGraphCtrl();
    _majDureeRejeu();
    _updatePlayBtn();
}

function masquerSauvegardeRun(id) {
    var run = savedRuns.find(function(r) { return r.id === id; });
    if (run) run.hidden = !run.hidden;
    expandBoundsGlobal();
    _majBornesGraphes(sim, id);
    _majDureeRejeu();
    renderSavedRuns();
}

/* ══════════════════════════════════════════════════
   CHAMP ÉLECTRIQUE — handlers UI
══════════════════════════════════════════════════ */

function _departImpossibleE() {
    if (simE._trajet.T > 0) return false;
    showAnimToast(simE._trajet.fin === 'retour'
        ? trad('La force électrique pousse la particule vers l\'arrière : inverser le sens du champ')
        : trad('Ni vitesse initiale, ni force électrique : la particule reste immobile'));
    return true;
}

function togglePauseE() {
    if (_replaySessionActiveE) {
        if (_replayTE < _replayMaxTE) {
            _replayPlayingE = !_replayPlayingE;
            _updatePlayBtnE();
            return;
        }
        _stopReplay();
    }
    if (simE.t === 0 && simE.paused && _departImpossibleE()) return;
    if (simE.ended) {
        resetSimAnimE(true);
        commitGraphBoundsE();
        simE.paused = false;
    } else {
        /* Lancement (t=0) : on fige les bornes du graphe sur cette run.
           Reprise après pause en cours de vol (t>0) : le graphe reste inchangé. */
        if (simE.paused && simE.t === 0) commitGraphBoundsE();
        simE.paused = !simE.paused;
    }
    _updatePlayBtnE();
}

function _updatePlayBtnE() {
    var rejeu = _replaySessionActiveE;
    _majLecture('btn-e-playpause', 'btn-e-save',
        rejeu ? _replayPlayingE : !(simE.paused || simE.ended),
        rejeu ? _replayTE < _replayMaxTE : simE.t > 0 && !simE.ended,
        _visibleSavedRunsE().length, simE.ended);
}

function resetSimAnimE(garderEpingles) {
    var epingles = simE.analysisPoints;
    if (garderEpingles !== true) { garderFantome(simE); oublierTangentes(simE, null); }
    _stopReplay();
    simE.paused = true;
    resetSimE();
    if (garderEpingles === true) simE.analysisPoints = epingles;
    majValeurs(simE);
    expandBoundsGlobalE();
    _majTempsE();
    _updateCurrentRunColorE();
    _updatePlayBtnE();
    Saisie.maj();
}

function setDisplayModeE(mode) {
    simE.displayMode = mode;
    ['chrono','both','trajectory'].forEach(function(m) {
        var btn = document.getElementById('btn-e-disp-' + m);
        if (btn) btn.classList.toggle('active', m === mode);
    });
    var row = document.getElementById('e-deltat-row');
    if (row) row.style.display = (mode === 'trajectory') ? 'none' : '';
    if (mode === 'chrono' || mode === 'both') {
        _regenererChrono(simE);
    }
}

var _saisieDeltaTE = null;   // champ Δt, dont les bornes suivent l'échelle de temps

/* Vitesses d'animation et Δt affichés : ils suivent l'échelle de temps du
   mouvement (cf. _facteurTempsE). */
function _speedLabelE(idx) {
    var v = SPEED_VALUES_E[idx] * tempsE() / 1e-9;
    return fmt(v, v < 2 ? 1 : 0) + ' ns/s';
}

function _majTempsE() {
    var idx = SPEED_VALUES_E.indexOf(simE.speedFactor);
    _setTxt('lbl-e-speed', _speedLabelE(idx === -1 ? 3 : idx));
    _setSl('sl-e-deltat', simE._modeParams[simE.armatureMode].deltaT / 1e-9);
    if (_saisieDeltaTE) {
        _saisieDeltaTE.min = 0.1 * simE.temps;
        _saisieDeltaTE.max = 3 * simE.temps;
        _saisieDeltaTE.p   = simE.temps === 1 ? 10 : 1;
    }
}

function onSliderSpeedE(v) {
    simE.speedFactor = SPEED_VALUES_E[parseInt(v)] || SPEED_VALUES_E[0];
    _majTempsE();
}

function onSliderDeltaTE(v) {
    simE._modeParams[simE.armatureMode].deltaT = parseFloat(v) * 1e-9;
    simE.deltaT = parseFloat(v) * 1e-9 * simE.temps;
    _majTempsE();
    Saisie.maj();
    if (simE.displayMode === 'chrono' || simE.displayMode === 'both') {
        _regenererChrono(simE);
    }
}

/* ── v₀ : une valeur et un exposant, les mêmes pour toutes les particules ── */

function _exposantV0(v0) {
    if (!(v0 > 0)) return 7;
    return Math.max(5, Math.min(7, Math.floor(Math.log(v0) / Math.LN10 + 1e-9)));
}

/* Même écriture pour E, de 10³ à 10⁵ V/m */
function _exposantE(E) {
    if (E === 0) return 4;
    return Math.max(3, Math.min(5, Math.floor(Math.log(Math.abs(E)) / Math.LN10 + 1e-9)));
}

function _majV0E() {
    _setSl('sl-e-v0', simE.v0 / Math.pow(10, simE.expV0));
    _setSl('e-v0-exp', simE.expV0);
    /* Le repère du curseur marque la vitesse par défaut, 2,27 × 10⁷ m/s */
    var tick = document.querySelector('.tick-e-v0');
    if (tick) tick.style.display = (simE.expV0 === 7) ? '' : 'none';
}

/* Réglage borné par la validité du calcul (cf. limiterReglageE), avec un
   message quand la valeur demandée n'a pas pu être appliquée. */
function _reglerLimiteE(cle, voulu, pas) {
    var v = limiterReglageE(cle, voulu, pas);
    if (v !== voulu) {
        showAnimToast(trad('Réglage limité : la particule dépasserait 10⁸ m/s, et le calcul ne serait plus valable'));
    }
    simE[cle] = v;
    if (simE._modeParams[simE.armatureMode][cle] !== undefined) {
        simE._modeParams[simE.armatureMode][cle] = v;
    }
    return v === voulu;
}


function setArmatureModeE(mode) {
    oublierTrajet(simE);
    simE.armatureMode = mode;
    document.getElementById('btn-e-arm-parallel').classList.toggle('active', mode === 'parallel-x');
    document.getElementById('btn-e-arm-perp').classList.toggle('active',     mode === 'perp-x');
    document.getElementById('e-row-L').style.display   = (mode === 'parallel-x') ? '' : 'none';
    document.getElementById('e-row-gap').style.display = (mode === 'perp-x')     ? '' : 'none';
    var p = simE._modeParams[mode];
    simE.particleIdx = p.particleIdx;
    simE.v0     = p.v0;
    simE.alpha  = p.alpha;
    simE.E      = p.E;
    simE.e      = p.e;
    _syncModeParamWidgetsE();
    resetSimAnimE();
    renderSavedRunsE();   /* les runs sauvegardées sont propres à chaque mode d'armatures */
    recadrer(simE, true);
}

/* Changer de particule conserve tous les réglages, v₀ compris : c'est à vitesse
   initiale égale que l'effet de la masse et de la charge se voit. */
function onSelectParticleE(v) {
    simE.particleIdx = parseInt(v);
    simE._modeParams[simE.armatureMode].particleIdx = simE.particleIdx;
    simE.q    = PARTICLES[simE.particleIdx].q;
    simE.mass = PARTICLES[simE.particleIdx].m;
    if (!_reglerLimiteE('E', simE.E)) simE.expE = _exposantE(simE.E);
    _majEE();
    resetSimAnimE();
}

function onChangeEV0() {
    var exp   = parseInt(document.getElementById('e-v0-exp').value);
    var mant  = Math.round(parseFloat(document.getElementById('sl-e-v0').value) * 100);
    var unite = Math.pow(10, exp - 2);
    simE.expV0 = exp;
    _reglerLimiteE('v0', mant * unite, unite);
    _majV0E();
    resetSimAnimE();
}

function onSliderEAlpha(v) {
    _reglerLimiteE('alpha', parseFloat(v), 1);
    _setSl('sl-e-alpha', simE.alpha);
    resetSimAnimE();
}

/* ── E : une valeur, positive ou négative, et un exposant ── */
function _majEE() {
    _setSl('sl-e-E', simE.E / Math.pow(10, simE.expE));
    _setSl('e-field-exp', simE.expE);
}

function onChangeEE() {
    var exp   = parseInt(document.getElementById('e-field-exp').value);
    var mant  = Math.round(parseFloat(document.getElementById('sl-e-E').value) * 10);
    simE.expE = exp;
    /* Valeur limitée : on l'écrit avec l'exposant qui lui convient */
    if (!_reglerLimiteE('E', mant * Math.pow(10, exp - 1))) simE.expE = _exposantE(simE.E);
    _majEE();
    resetSimAnimE();
}

function onSliderEL(v) {
    _reglerLimiteE('L', parseFloat(v) / 100, 0.005);
    _setSl('sl-e-L', simE.L * 100);
    resetSimAnimE();
}

function onSliderEGap(v) {
    _reglerLimiteE('e', parseFloat(v) / 100, 0.01);
    _setSl('sl-e-gap', simE.e * 100);
    resetSimAnimE();
}

function toggleFieldECb(val) {
    simE.showFieldE = val;
}

function toggleVecPosE()    { simE.showVecPos    = !simE.showVecPos;    document.getElementById('btn-e-vec-pos').classList.toggle('active',    simE.showVecPos); }
function toggleVecVitE()    { simE.showVecVit    = !simE.showVecVit;    document.getElementById('btn-e-vec-vit').classList.toggle('active',    simE.showVecVit); }
function toggleVecAccE()    { simE.showVecAcc    = !simE.showVecAcc;    document.getElementById('btn-e-vec-acc').classList.toggle('active',    simE.showVecAcc); }
function toggleVecForcesE() { simE.showVecForces = !simE.showVecForces; document.getElementById('btn-e-vec-forces').classList.toggle('active', simE.showVecForces); }
function toggleVecSumFE()   { simE.showVecSumF   = !simE.showVecSumF;   document.getElementById('btn-e-vec-sumf').classList.toggle('active',   simE.showVecSumF); }

function sauvegarderRunE() {
    if (!simE.ended || _visibleSavedRunsE().length >= MAX_SAVED_RUNS) return;
    var color = _currentRunColorE;
    savedRunsE.push({
        id: _nextSaveIdE++,
        color: color,
        particleIdx: simE.particleIdx,
        q: simE.q, mass: simE.mass,
        v0: simE.v0, alpha: simE.alpha,
        E: simE.E,
        armatureMode: simE.armatureMode,
        L: simE.L, e: simE.e,
        displayMode: simE.displayMode,
        trajPoints:     simE.trajPoints.slice(),
        chronoSnaps:    simE.chronoSnaps.map(function(s) { return Object.assign({}, s); }),
        graphData:      simE.graphData.map(function(d) { return Object.assign({}, d); }),
        analysisPoints: simE.analysisPoints.map(function(p) { return Object.assign({}, p); }),
        xMax:         simE._ownXMax,
        yMax:         simE._ownYMax,
        yTraj:        simE._ownYTraj,
        maxT:         simE._ownMaxT,
        graphBounds:  JSON.parse(JSON.stringify(simE._ownGraphBounds || simE.graphBounds)),
        vecScaleVit:   simE.vecScaleVit,
        vecScaleAcc:   simE.vecScaleAcc,
        vecScaleForce: simE.vecScaleForce,
        showVecPos: false, showVecVit: false, showVecAcc: false,
        showVecForces: false, showVecSumF: false,
        /* Compatibilité draw.js chrono snaps */
        g: 0, windForce: 0, useFriction: false, k: 0,
        hidden: false
    });
    _updateCurrentRunColorE();
    renderSavedRunsE();
    confierTangentes(simE, _nextSaveIdE - 1);
    oublierTrajet(simE);
    resetSimAnimE();
}

function supprimerSauvegardeRunE(id) {
    savedRunsE = savedRunsE.filter(function(r) { return r.id !== id; });
    _updateCurrentRunColorE();
    oublierTangentes(simE, id);
    expandBoundsGlobalE();
    _majBornesGraphes(simE, id);
    renderSavedRunsE();
    _majDureeRejeu();
    _updatePlayBtnE();
}

function masquerSauvegardeRunE(id) {
    var run = savedRunsE.find(function(r) { return r.id === id; });
    if (run) run.hidden = !run.hidden;
    expandBoundsGlobalE();
    _majBornesGraphes(simE, id);
    _majDureeRejeu();
    renderSavedRunsE();
}

/* Bornes de l'animation (xMax/yMax/maxT) : suivent les paramètres en temps réel,
   indépendamment du graphe (voir commitGraphBoundsE ci-dessous). */
function expandBoundsGlobalE() {
    simE.xMax = simE._ownXMax || simE.xMax;
    simE.yMax = simE._ownYMax || simE.yMax;
    simE.maxT = simE._ownMaxT || simE.maxT;
    simE.yTraj = simE._ownYTraj;
    var visibleAB = _visibleSavedRunsE();
    for (var i = 0; i < visibleAB.length; i++) {
        var r = visibleAB[i];
        if (r.hidden) continue;
        if (r.xMax > simE.xMax) simE.xMax = r.xMax;
        if (r.yMax > simE.yMax) simE.yMax = r.yMax;
        if (r.yTraj > simE.yTraj) simE.yTraj = r.yTraj;
        if (r.maxT > simE.maxT) simE.maxT = r.maxT;
    }
    _elargirAuFantome(simE);
    cadrerVue(simE);
}

/* Bornes du graphe : ne se mettent à jour qu'au lancement d'une run (bouton "Lancer"),
   pas à chaque changement de paramètre — voir togglePauseE. On s'adapte à la run la
   plus grande (courante + runs sauvegardées visibles), pour que tout soit visible. */
function commitGraphBoundsE() {
    var gb = JSON.parse(JSON.stringify(simE._ownGraphBounds || simE.graphBounds || {}));
    var visibleGB = _visibleSavedRunsE();
    for (var i = 0; i < visibleGB.length; i++) {
        var r = visibleGB[i];
        if (r.hidden) continue;
        if (r.graphBounds && gb && Object.keys(gb).length > 0) {
            Object.keys(gb).forEach(function(key) {
                if (r.graphBounds[key]) {
                    if (r.graphBounds[key].min < gb[key].min) gb[key].min = r.graphBounds[key].min;
                    if (r.graphBounds[key].max > gb[key].max) gb[key].max = r.graphBounds[key].max;
                }
            });
        }
    }
    simE.graphBounds = gb;
    simE.bornesRun   = null;
}

/* Synchronise les widgets des paramètres communs aux deux modes d'armatures
   (particule, v0, alpha, E, écartement, deltaT) sur l'état courant de simE. */
function _syncModeParamWidgetsE() {
    _setSl('sel-e-particle', simE.particleIdx);
    simE.expV0 = _exposantV0(simE.v0);
    _majV0E();
    _setSl('sl-e-alpha', simE.alpha);
    simE.expE = _exposantE(simE.E);
    _majEE();
    _setSl('sl-e-gap', simE.e * 100);
}

function _syncAllUIE() {
    /* Vitesse */
    var spIdx = SPEED_VALUES_E.indexOf(simE.speedFactor);
    if (spIdx === -1) spIdx = 0;
    _setSl('sl-e-speed', spIdx);

    /* Conditions initiales */
    _syncModeParamWidgetsE();
    _setSl('sl-e-L', simE.L * 100);

    /* Armatures */
    setArmatureModeE(simE.armatureMode);

    /* Mode affichage */
    setDisplayModeE(simE.displayMode);

    /* Vecteurs */
    var vecMap = {pos: simE.showVecPos, vit: simE.showVecVit, acc: simE.showVecAcc,
                  forces: simE.showVecForces, sumf: simE.showVecSumF};
    Object.keys(vecMap).forEach(function(k) {
        var btn = document.getElementById('btn-e-vec-' + k);
        if (btn) btn.classList.toggle('active', vecMap[k]);
    });

    /* Cases à cocher */
    _setChk('chk-e-field',        simE.showFieldE);
    _setChk('chk-e-hover-coords', simE.hoverShowCoords);

    _updatePlayBtnE();
}

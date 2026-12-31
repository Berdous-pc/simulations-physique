/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* ui.js — boucle principale + bindings UI */

var activeTab = 'champ-pesanteur';
var validTabs = ['champ-pesanteur', 'champ-electrique'];

/* Mémorise sim.axisMode d'avant le passage forcé en "Adapté" sur l'onglet
   champ électrique, pour le restaurer au retour sur champ de pesanteur. */
var _savedAxisModeBeforeE = null;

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

        if (!_rewindHeld && _replayPlaying) {
            _replayT += dtReal * sim.speedFactor;
            if (_replayT >= _replayMaxT) {
                _replayT = _replayMaxT;
                _replayPlaying = false;
                _replaySessionActive = false;
                var btnR = document.getElementById('btn-tout-rejouer');
                if (btnR) btnR.classList.remove('active');
                _updatePlayBtn();
            }
        }

        drawAnim();
        drawGraph();
        _updateChrono(sim.t, false);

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
                _replaySessionActiveE = false;
                var btnRE = document.getElementById('btn-tout-rejouer');
                if (btnRE) btnRE.classList.remove('active');
                _updatePlayBtnE();
            }
        }

        drawAnimE();
        drawGraphE();
        _updateChrono(simE.t, true);
    }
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
    initAnimCanvas();
    initGraphCanvas();
    resetSim();
    expandBoundsGlobal();
    commitGraphBounds();
    _syncAllUI();
    renderSavedRuns();
    resetSimE();
    _updateCurrentRunColorE();
    commitGraphBoundsE();
    _syncAllUIE();
    requestAnimationFrame(loop);

    var tabsEl = document.getElementById('saved-runs-tabs');
    if (tabsEl) tabsEl.addEventListener('scroll', _updateTabsScrollBtns);
    _initRewindBtn('btn-rewind',   false);
    _initRewindBtn('btn-e-rewind', true);
    _updateToolbarDensity();   /* pose les libellés + fige la largeur du bouton Repère */
}

window.addEventListener('DOMContentLoaded', init);

/* ─────────────────────────────────────────────────
   Dropdowns toolbar (Vue, Vecteurs…)
───────────────────────────────────────────────── */
var _openToolbarDropdown = null;

function toggleToolbarDropdown(name) {
    var opening = _openToolbarDropdown !== name;
    _closeAllToolbarDropdowns();
    if (opening) {
        var dd = document.getElementById('toolbar-drop-' + name);
        var btn = dd && dd.previousElementSibling;
        if (dd) dd.classList.add('open');
        if (btn) btn.classList.add('active');
        _openToolbarDropdown = name;
    }
}

function _closeAllToolbarDropdowns() {
    document.querySelectorAll('.toolbar-dropdown.open').forEach(function(d) { d.classList.remove('open'); });
    document.querySelectorAll('.toolbar-dropdown-btn.active').forEach(function(b) { b.classList.remove('active'); });
    _openToolbarDropdown = null;
}

function setVecDisplayMode(mode) {
    vecDisplayMode = mode;
    document.querySelectorAll('#toolbar-drop-vecteurs .toolbar-drop-item').forEach(function(btn) {
        btn.classList.toggle('selected', btn.dataset.mode === mode);
    });
    _closeAllToolbarDropdowns();
}
function toggleSplitPhase() {
    sim.splitPhase = !sim.splitPhase;
    var btn = document.getElementById('btn-split-phase');
    if (btn) btn.classList.toggle('active', sim.splitPhase);
}

function setViewMode(mode) {
    var fromMode = sim.viewTrans ? sim.viewTrans.toMode : sim.viewMode;
    if (mode !== fromMode) {
        sim.viewTrans = { startT: Date.now() / 1000, fromMode: fromMode, toMode: mode };
    }
    document.querySelectorAll('#toolbar-drop-vue .toolbar-drop-item').forEach(function(btn) {
        btn.classList.toggle('selected', btn.dataset.mode === mode);
    });
    _closeAllToolbarDropdowns();
}

/* Ferme les dropdowns toolbar si on clique en dehors */
document.addEventListener('click', function(e) {
    if (_openToolbarDropdown && !e.target.closest('.toolbar-dropdown-wrap')) {
        _closeAllToolbarDropdowns();
    }
    /* Ferme le dropdown de détails d'une run si on clique en dehors — dans les
       deux onglets (l'onglet électrique a son propre identifiant d'ouverture). */
    if (_openDropdownId === null && _openDropdownIdE === null) return;
    if (!e.target.closest('#run-tab-dropdown') && !e.target.closest('#saved-runs-tabs')) {
        if (_openDropdownId  !== null) closeRunDropdown();
        if (_openDropdownIdE !== null) closeRunDropdownE();
    }
});

/* ─────────────────────────────────────────────────
   Raccourcis clavier
   Échap ferme les menus ; Espace lance/met en pause et R remet à zéro
   l'onglet courant — utile en projection, où viser un bouton de 30 px depuis
   le tableau n'est pas praticable.
───────────────────────────────────────────────── */
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        if (_openToolbarDropdown) _closeAllToolbarDropdowns();
        if (_openDropdownId  !== null) closeRunDropdown();
        if (_openDropdownIdE !== null) closeRunDropdownE();
        return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    /* Ne pas détourner la frappe d'un champ de saisie, ni doubler l'activation
       d'un bouton ou d'un curseur qui a le focus : Espace et Entrée les
       actionnent déjà, et les flèches déplacent les sliders. */
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;

    if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();   /* sinon le navigateur tente de faire défiler */
        if (activeTab === 'champ-electrique') togglePauseE(); else togglePause();
    } else if (e.key === 'r' || e.key === 'R') {
        if (activeTab === 'champ-electrique') resetSimAnimE(); else resetSimAnim();
    }
});

/* Anti-rebond requestAnimationFrame : le recalcul de densité de la barre
   d'outils mesure le DOM (donc force un reflow), on ne le fait qu'une fois
   par frame et non à chaque événement resize. */
var _resizeRaf = null;

function _onResize() {
    _resizeRaf = null;
    /* La proportion choisie au splitter est portée par des flex-grow
       (cf. initSplitter) : le navigateur la conserve tout seul au
       redimensionnement ; on ne fait que recalculer les canvas. */
    resizeAnimCanvas();
    resizeGraphCanvas();
    _updateToolbarDensity();
    _updateTabsScrollBtns();
    computeScale(_animW, _animH);
    computeScaleE(_animW, _animH);
}

window.addEventListener('resize', function () {
    if (_resizeRaf === null) _resizeRaf = requestAnimationFrame(_onResize);
});

/* ─────────────────────────────────────────────────
   Affichage de la zone graphes (masquée par défaut :
   l'animation occupe alors toute la colonne gauche).
   L'état est partagé par les boutons des deux onglets.
───────────────────────────────────────────────── */
var graphVisible = false;

function toggleGraphVisible() {
    graphVisible = !graphVisible;
    document.getElementById('left-col').classList.toggle('graph-off', !graphVisible);
    document.querySelectorAll('.btn-toggle-graph').forEach(function (btn) {
        btn.classList.toggle('active', graphVisible);
        btn.setAttribute('aria-pressed', String(graphVisible));
    });
    _onResize();
}

/* ─────────────────────────────────────────────────
   Changement de tab principal
───────────────────────────────────────────────── */
function setMainTab(tab) {
    /* Un rejeu en cours sur l'onglet quitté garderait le bouton partagé
       "Tout rejouer" surligné sur le nouvel onglet. */
    _stopReplay();
    /* Idem pour les menus ouverts : la barre d'onglets de runs est partagée,
       un dropdown resté ouvert y ferait re-rendre la liste de l'autre onglet. */
    _closeAllToolbarDropdowns();
    if (_openDropdownId  !== null) closeRunDropdown();
    if (_openDropdownIdE !== null) closeRunDropdownE();
    activeTab = tab;
    validTabs.forEach(function (t) {
        var sec = document.getElementById('section-' + t);
        var btn = document.getElementById('tab-' + t);
        if (sec) sec.style.display = (t === tab) ? '' : 'none';
        if (btn) btn.classList.toggle('active', t === tab);
    });
    /* Runs sauvegardées */
    if (tab === 'champ-electrique') {
        renderSavedRunsE();
        _buildGraphCtrl();
    } else {
        renderSavedRuns();
        _buildGraphCtrl();
    }
    _updateZoomButtonsE();

    /* Repère / Vue : sans objet en champ électrique (armatures fixes, pas de projection).
       On force le mode "Adapté" en entrant sur cet onglet, et on restaure l'état
       précédent (Orthonormé/Adapté) au retour sur champ de pesanteur. */
    var disableViewToolbar = (tab === 'champ-electrique');
    if (disableViewToolbar) {
        if (_savedAxisModeBeforeE === null) _savedAxisModeBeforeE = sim.axisMode;
        sim.axisMode = 'adapted';
        computeScale(_animW, _animH);
        _updateAxisModeBtn();
        _closeAllToolbarDropdowns();
    } else if (_savedAxisModeBeforeE !== null) {
        sim.axisMode = _savedAxisModeBeforeE;
        _savedAxisModeBeforeE = null;
        computeScale(_animW, _animH);
        _updateAxisModeBtn();
    }
    var btnAxisMode = document.getElementById('btn-axis-mode');
    var btnVueDrop  = document.getElementById('btn-vue-dropdown');
    if (btnAxisMode) btnAxisMode.disabled = disableViewToolbar;
    if (btnVueDrop)  btnVueDrop.disabled  = disableViewToolbar;

    /* "Adapter" : champ de pesanteur uniquement. Zoom : champ électrique uniquement. */
    var btnAdapter  = document.getElementById('btn-adapter');
    var zoomGroup   = document.getElementById('toolbar-zoom-group');
    if (btnAdapter) btnAdapter.style.display = disableViewToolbar ? 'none' : '';
    if (zoomGroup)  zoomGroup.style.display  = disableViewToolbar ? '' : 'none';

    /* Le rejeu vient d'être interrompu : les deux boutons Lancer/Pause doivent
       repasser sur le libellé correspondant à leur simulation. */
    _updatePlayBtn();
    _updatePlayBtnE();

    /* Le groupe de gauche vient de changer de contenu (Zoom ↔ rien) : sa largeur
       n'est plus la même, la densité doit être réévaluée. */
    _updateToolbarDensity();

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
        /* L'animation "tout rejouer" est en cours : le bouton pilote sa pause/reprise */
        _replayPlaying = !_replayPlaying;
        var btnR = document.getElementById('btn-tout-rejouer');
        if (btnR) btnR.classList.toggle('active', _replayPlaying);
        _updatePlayBtn();
        return;
    }
    if (sim.t === 0 && sim.paused && _departImpossible()) return;
    if (sim.ended) {
        /* Remettre à zéro automatiquement si la simulation est terminée */
        resetSimAnim();
        expandBoundsGlobal();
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

/* Bornes de l'animation (xMin/xMax/yMax/maxT) : ne se mettent à jour qu'au lancement
   d'une run (bouton "Lancer"), pas à chaque changement de paramètre — voir
   togglePause. On s'adapte à la run la plus grande (courante + runs sauvegardées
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
    cadrerVue(_animW, _animH);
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
}

/* Bouton "Adapter" (champ de pesanteur uniquement) : recadre la vue et le graphe
   sur la run la plus grande (courante + runs sauvegardées visibles) — utile après
   avoir adapté le graphe à une seule run sauvegardée (bouton "Adapter" d'un onglet
   de run), pour revenir au cadrage combiné par défaut. */
function adapterVue() {
    expandBoundsGlobal();
    commitGraphBounds();
}

function resetSimAnim() {
    _stopReplay();
    sim.paused = true;
    resetSim();
    _updateCurrentRunColor();
    _updatePlayBtn();
}

function _updatePlayBtn() {
    var btn = document.getElementById('btn-playpause');
    if (!btn) return;
    if (_replaySessionActive) {
        if (_replayPlaying) {
            btn.textContent = trad('⏸ Pause');
            btn.className = 'btn btn-pause';
        } else {
            btn.textContent = trad('▶ Reprendre');
            btn.className = 'btn btn-play';
        }
        return;
    }
    if (sim.paused || sim.ended) {
        btn.textContent = trad('▶ Lancer');
        btn.className = 'btn btn-play';
    } else {
        btn.textContent = trad('⏸ Pause');
        btn.className = 'btn btn-pause';
    }
    var btnSave = document.getElementById('btn-save');
    if (btnSave) {
        _updateSaveBtn(btnSave, savedRuns.length, sim.ended);
    }
    _updateToutRejouerBtn();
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
        btn.title = trad('Maximum de {a} simulations sauvegardées atteint — supprimez-en une (✕ sur son onglet) pour en enregistrer une nouvelle.', { a: MAX_SAVED_RUNS });
    } else if (!ended) {
        btn.title = trad('Disponible une fois la simulation terminée.');
    } else {
        btn.title = trad('Conserver cette simulation pour la comparer aux suivantes.');
    }
}

/* ─────────────────────────────────────────────────
   Bouton "Tout rejouer" — grisé quand il n'a rien à rejouer
   Il retournait silencieusement sans rien faire s'il n'y avait aucune
   simulation sauvegardée sur l'onglet courant.
───────────────────────────────────────────────── */
function _updateToutRejouerBtn() {
    var btn = document.getElementById('btn-tout-rejouer');
    if (!btn) return;
    /* Même décompte que la garde de toutRejouer / toutRejouerE */
    var n = (activeTab === 'champ-electrique')
        ? _visibleSavedRunsE().length
        : savedRuns.length;
    btn.disabled = (n === 0);
    btn.title = (n === 0)
        ? trad('Sauvegardez au moins une simulation (✦) pour pouvoir les rejouer ensemble.')
        : trad('Rejouer simultanément les simulations sauvegardées.');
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
function onSliderMass(v) {
    sim.mass = parseFloat(v);
    document.getElementById('lbl-mass').textContent = fmt(sim.mass, 2);
    resetSimAnim();
}
/* Comme la hauteur ci-dessous, l'abscisse de départ recadre la scène tout de
   suite : le ballon doit rester visible pendant qu'on le place. */
function onSliderX0(v) {
    sim.x0 = parseFloat(v);
    _setTxt('lbl-x0', fmt(sim.x0, 0));
    resetSimAnim();
    expandBoundsGlobal();
}
function onSliderH(v) {
    sim.h = parseFloat(v);
    document.getElementById('lbl-h').textContent = fmt(sim.h, 0);
    resetSimAnim();
    /* Exception : la hauteur redimensionne la zone d'animation (sol/échelle)
       immédiatement, sans attendre "Lancer" — contrairement aux autres
       paramètres. Le graphe, lui, reste figé (pas de commitGraphBounds). */
    expandBoundsGlobal();
}
function onSliderV0(v) {
    sim.v0 = parseFloat(v);
    document.getElementById('lbl-v0').textContent = fmt(sim.v0, 0);
    resetSimAnim();
}
function onSliderAlpha(v) {
    sim.alpha = parseFloat(v);
    document.getElementById('lbl-alpha').textContent = fmt(sim.alpha, 0);
    resetSimAnim();
}

/* ─────────────────────────────────────────────────
   Pesanteur
───────────────────────────────────────────────── */
function onSliderG(v) {
    var val = parseFloat(v);
    /* 9,81 est la seule valeur à ne pas tomber sur un cran (min 1, pas 0,1) :
       le cran 9,8 la vaut donc exactement. Aimant volontairement étroit — à
       ±0,2 il avalait aussi 9,7, 9,9 et 10,0. */
    if (Math.abs(val - 9.8) < 0.05) val = 9.81;
    sim.g = val;
    document.getElementById('lbl-g').textContent = fmt(sim.g, 2);
    resetSimAnim();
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
    var val = parseFloat(v);
    /* Pas d'aimantation : 0 tombe exactement sur un cran (min -5, pas 0,1).
       L'ancien aimant à ±0,15 rendait ±0,1 N inaccessible pour rien. */
    sim.windForce = val;
    var lbl = document.getElementById('lbl-wind');
    if (lbl) {
        var sign = val > 0 ? '+' : '';
        lbl.textContent = sign + fmt(val, 1);
    }
    _updateWindTrack(val);
    resetSimAnim();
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
    document.getElementById('lbl-deltat').textContent = fmt(sim.deltaT, 2);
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
    _setSl('sl-mass',  sim.mass);    _setTxt('lbl-mass',  fmt(sim.mass, 2));
    _setSl('sl-x0',    sim.x0);      _setTxt('lbl-x0',    fmt(sim.x0, 0));
    _setSl('sl-h',     sim.h);       _setTxt('lbl-h',     fmt(sim.h, 0));
    _setSl('sl-v0',    sim.v0);      _setTxt('lbl-v0',    fmt(sim.v0, 0));
    _setSl('sl-alpha', sim.alpha);   _setTxt('lbl-alpha', fmt(sim.alpha, 0));
    _setSl('sl-g',     sim.g);       _setTxt('lbl-g',     fmt(sim.g, 2));
    _setSl('sl-wind',  sim.windForce);
    onSliderWind(sim.windForce);     /* met à jour label + track */
    _setSl('sl-deltat', sim.deltaT); _setTxt('lbl-deltat', fmt(sim.deltaT, 2));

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
    _setChk('chk-pin-coords',   pinShowCoords);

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
   Densité de la barre d'outils
   ─────────────────────────────────────────────────
   Le groupe de gauche (Repère, Vue, Vecteurs, Épingler, Zoom) ne se
   comprime pas : sur fenêtre étroite il écrasait donc entièrement le
   groupe de droite (onglets de simulations sauvegardées, Adapter, Tout
   rejouer), qui disparaissait sous son overflow:hidden sans aucun signe.

   Plutôt qu'un point de rupture en px — les largeurs dépendent des polices
   en clamp(), donc du viewport — on mesure la place réellement occupée et
   on resserre les libellés d'un cran tant que le groupe de droite n'a pas
   son minimum vital. Chaque bouton raccourci conserve son intitulé complet
   en title, donc rien n'est perdu.
═════════════════════════════════════════════════ */

/* Libellés par niveau de densité ('' = complet, puis de plus en plus court) */
var _TOOLBAR_DENSITY_LEVELS = ['', 'tb-compact', 'tb-mini'];
var _TOOLBAR_LABELS = {
    '': {
        axisOrtho: trad('Repère : Orthonormé'), axisAdapt: trad('Repère : Adapté'),
        vecteurs: trad('Vecteurs ▾'), pin: trad('Épingler 📍'), zoomDefault: trad('Défaut')
    },
    'tb-compact': {
        axisOrtho: trad('Orthonormé'), axisAdapt: trad('Adapté'),
        vecteurs: trad('Vecteurs ▾'), pin: trad('Épingler 📍'), zoomDefault: trad('Défaut')
    },
    'tb-mini': {
        axisOrtho: trad('Ortho'), axisAdapt: trad('Adapté'),
        vecteurs: trad('Vect. ▾'), pin: '📍', zoomDefault: '⟲'
    }
};

/* Place minimale à laisser au groupe de droite avant de resserrer le groupe
   de gauche d'un cran. Elle dépend du niveau : au niveau complet, la droite
   comprend encore le libellé "SIMULATIONS SAUVEGARDÉES :" (~130 px) en plus
   des deux boutons d'action et d'au moins un onglet de run. */
var _TOOLBAR_RIGHT_MIN = { '': 330, 'tb-compact': 210, 'tb-mini': 190 };

var _toolbarDensity = '';

/* Applique les libellés d'un niveau (sans mesurer) */
function _applyToolbarDensity(level) {
    _toolbarDensity = level;
    var tb = document.getElementById('anim-toolbar');
    if (tb) {
        tb.classList.remove('tb-compact', 'tb-mini');
        if (level) tb.classList.add(level);
    }
    var L = _TOOLBAR_LABELS[level];
    _setBtnLabel('btn-vecteurs-dropdown', L.vecteurs,    trad('Affichage des vecteurs'));
    _setBtnLabel('btn-pin-mode',          L.pin,         trad('Épingler un point de la trajectoire'));
    _setBtnLabel('btn-zoom-default',      L.zoomDefault, trad("Revenir à l'affichage par défaut"));
    _updateAxisModeBtn();   /* pioche les libellés dans le niveau courant */
    _lockAxisBtnWidth();
}

function _setBtnLabel(id, txt, title) {
    var el = document.getElementById(id);
    if (!el) return;
    el.textContent = txt;
    el.title = title;
}

/* Choisit le niveau le plus généreux qui laisse sa place au groupe de droite */
function _updateToolbarDensity() {
    var tb   = document.getElementById('anim-toolbar');
    var left = document.querySelector('.toolbar-left');
    if (!tb || !left) return;
    for (var i = 0; i < _TOOLBAR_DENSITY_LEVELS.length; i++) {
        var level = _TOOLBAR_DENSITY_LEVELS[i];
        _applyToolbarDensity(level);
        /* scrollWidth : largeur réellement occupée par le groupe de gauche,
           qui ne peut pas se comprimer (flex-shrink: 0). */
        if (tb.clientWidth - left.scrollWidth >= _TOOLBAR_RIGHT_MIN[level]) break;
        /* Dernier niveau atteint : on s'y tient, c'est le plancher. */
    }
}

/* ─────────────────────────────────────────────────
   Mode repère (orthonormé / adapté)
───────────────────────────────────────────────── */
function _updateAxisModeBtn() {
    var btn = document.getElementById('btn-axis-mode');
    if (!btn) return;
    var L      = _TOOLBAR_LABELS[_toolbarDensity];
    var isOrtho = (sim.axisMode === 'ortho');
    btn.textContent = isOrtho ? L.axisOrtho : L.axisAdapt;
    btn.title = isOrtho ? trad('Repère : Orthonormé — cliquer pour changer')
                        : trad('Repère : Adapté — cliquer pour changer');
    btn.classList.toggle('active', !isOrtho);
}

function toggleAxisMode() {
    sim.axisMode = (sim.axisMode === 'ortho') ? 'adapted' : 'ortho';
    computeScale(_animW, _animH);
    _updateAxisModeBtn();
}

/* Fige la largeur du bouton Repère sur le plus long de ses deux états, pour
   qu'il ne saute pas d'une largeur à l'autre au clic. Remesuré à chaque
   changement de densité ET à chaque resize : la police du bouton étant en
   clamp(), une largeur figée une fois pour toutes au chargement finissait
   par tronquer le libellé ou laisser un blanc. */
function _lockAxisBtnWidth() {
    var btn = document.getElementById('btn-axis-mode');
    if (!btn) return;
    var L = _TOOLBAR_LABELS[_toolbarDensity];
    var current = btn.textContent;
    btn.style.width = '';
    btn.textContent = L.axisOrtho;
    var w = btn.offsetWidth;
    btn.textContent = L.axisAdapt;
    if (btn.offsetWidth > w) w = btn.offsetWidth;
    btn.textContent = current;
    btn.style.width = w + 'px';
}

function togglePinMode() {
    _pinModeActive = !_pinModeActive;
    var btn = document.getElementById('btn-pin-mode');
    if (btn) btn.classList.toggle('active', _pinModeActive);
    if (_animCanvas) _animCanvas.style.cursor = _pinModeActive ? 'crosshair' : '';
}

/* ─────────────────────────────────────────────────
   Replay & adapter
───────────────────────────────────────────────── */
var _replayPlaying       = false;
var _replaySessionActive = false;
var _replayT       = 0;
var _replayMaxT    = 0;

/* Interrompt le rejeu "Tout rejouer" dans les DEUX onglets et éteint le bouton.
   Le bouton #btn-tout-rejouer étant partagé, une session de rejeu laissée active
   sur un onglet le gardait surligné (et continuait d'avancer) après un
   "Remettre à zéro", un déplacement de slider ou un changement d'onglet. */
function _stopReplay() {
    _replayPlaying        = false;
    _replaySessionActive  = false;
    _replayT              = 0;
    _replayPlayingE       = false;
    _replaySessionActiveE = false;
    _replayTE             = 0;
    var btn = document.getElementById('btn-tout-rejouer');
    if (btn) btn.classList.remove('active');
    _majTempsE();   /* l'échelle de temps redevient celle de la course en cours */
}

function toutRejouer() {
    if (activeTab === 'champ-electrique') { toutRejouerE(); return; }
    if (savedRuns.length === 0) return;
    _replayMaxT = 0;
    for (var i = 0; i < savedRuns.length; i++) {
        var data = savedRuns[i].graphData;
        if (data.length > 0) {
            var last = data[data.length - 1].t;
            if (last > _replayMaxT) _replayMaxT = last;
        }
    }
    _replayT = 0;
    _replayPlaying = true;
    _replaySessionActive = true;
    sim.paused = true;
    resetSim();
    _updatePlayBtn();
    var btn = document.getElementById('btn-tout-rejouer');
    if (btn) btn.classList.add('active');
}

function toutRejouerE() {
    var visible = _visibleSavedRunsE();
    if (visible.length === 0) return;
    _replayMaxTE = 0;
    for (var i = 0; i < visible.length; i++) {
        var data = visible[i].graphData;
        if (data.length > 0) {
            var last = data[data.length - 1].t;
            if (last > _replayMaxTE) _replayMaxTE = last;
        }
    }
    _replayTE = 0;
    _replayPlayingE = true;
    _replaySessionActiveE = true;
    simE.paused = true;
    resetSimE();
    _majTempsE();
    _updatePlayBtnE();
    var btn = document.getElementById('btn-tout-rejouer');
    if (btn) btn.classList.add('active');
}

function adapterVueRun(id) {
    var run = savedRuns.find(function(r) { return r.id === id; });
    if (!run) return;

    /* ── Animation ── */
    var xMin = 0, xMax = 1, yMax = 1;
    for (var j = 0; j < run.trajPoints.length; j++) {
        if (run.trajPoints[j].x < xMin) xMin = run.trajPoints[j].x;
        if (run.trajPoints[j].x > xMax) xMax = run.trajPoints[j].x;
        if (run.trajPoints[j].y > yMax) yMax = run.trajPoints[j].y;
    }
    sim.xMin = xMin;
    sim.xMax = xMin < 0 ? Math.max(xMax, -0.15 * xMin) : Math.max(xMax, 2);
    sim.yMax = Math.max(yMax, run.h + 1, 1);
    cadrerVue(_animW, _animH);

    /* ── Graphes : recalcul des bornes depuis les données de cette run ── */
    var data = run.graphData;
    if (data.length === 0) return;
    var d0 = data[0];
    var gb = {
        t:  { min: 0, max: 0 },
        x:  { min: Math.min(d0.x, 0), max: Math.max(d0.x, 0.01) },
        y:  { min: 0, max: Math.max(d0.y, 0.01) },
        vx: { min: d0.vx, max: d0.vx },
        vy: { min: d0.vy, max: d0.vy },
        ax: { min: d0.ax, max: d0.ax },
        ay: { min: d0.ay, max: d0.ay }
    };
    for (var j = 1; j < data.length; j++) {
        var d = data[j];
        if (d.t  > gb.t.max)  gb.t.max  = d.t;
        if (d.x  < gb.x.min)  gb.x.min  = d.x;
        if (d.x  > gb.x.max)  gb.x.max  = d.x;
        if (d.vx > gb.vx.max) gb.vx.max = d.vx;
        if (d.vx < gb.vx.min) gb.vx.min = d.vx;
        if (d.vy > gb.vy.max) gb.vy.max = d.vy;
        if (d.vy < gb.vy.min) gb.vy.min = d.vy;
        if (d.ax > gb.ax.max) gb.ax.max = d.ax;
        if (d.ax < gb.ax.min) gb.ax.min = d.ax;
        if (d.ay > gb.ay.max) gb.ay.max = d.ay;
        if (d.ay < gb.ay.min) gb.ay.min = d.ay;
        if (d.y  > gb.y.max)  gb.y.max  = d.y;
    }
    if (gb.x.min === 0) gb.x.max = Math.max(gb.x.max, 1);
    gb.y.max = Math.max(gb.y.max, run.h + 1, 1);
    gb.y.min = 0;
    sim.graphBounds = gb;
}

/* ─────────────────────────────────────────────────
   Sauvegarde de runs
───────────────────────────────────────────────── */
var _currentRunColor = SAVE_COLORS[0];
var _pinModeActive   = false;
var _openDropdownId  = null;

/* ── Options d'affichage des points épinglés ── */
var pinShowVecPos    = false;
var pinShowVecVit    = true;
var pinShowVecAcc    = false;
var pinShowVecForces = false;
var pinShowVecSumF   = false;
var pinShowCoords    = true;

function togglePinVec(key) {
    switch(key) {
        case 'pos':    pinShowVecPos    = !pinShowVecPos;    break;
        case 'vit':    pinShowVecVit    = !pinShowVecVit;    break;
        case 'acc':    pinShowVecAcc    = !pinShowVecAcc;    break;
        case 'forces': pinShowVecForces = !pinShowVecForces; break;
        case 'sumf':   pinShowVecSumF   = !pinShowVecSumF;  break;
    }
    document.getElementById('pin-vec-btn-' + key).classList.toggle('active',
        key === 'pos'    ? pinShowVecPos    :
        key === 'vit'    ? pinShowVecVit    :
        key === 'acc'    ? pinShowVecAcc    :
        key === 'forces' ? pinShowVecForces : pinShowVecSumF);
}

function setPinShowCoords(val) {
    pinShowCoords = val;
}

/* Les deux onglets ont chacun leur case "Afficher les coordonnées" : l'état est
   donc porté par sim / simE (et non par un global unique, qui rendait les deux
   cases désynchronisées et obligeait à cliquer deux fois après un changement
   d'onglet). draw.js le lit via sim.hoverShowCoords, sim étant permuté sur simE
   pendant le rendu du champ électrique. */
function setHoverShowCoords(val) {
    var s = (activeTab === 'champ-electrique') ? simE : sim;
    s.hoverShowCoords = val;
}

function _updateCurrentRunColor() {
    var used = savedRuns.map(function(r) { return r.color; });
    /* Ne change la couleur de la run en cours que si elle n'est plus disponible
       (ex: vient d'être sauvegardée) — supprimer une autre run sauvegardée ne
       doit jamais réattribuer une couleur déjà en cours d'utilisation. */
    if (_currentRunColor && used.indexOf(_currentRunColor) === -1) return;
    _currentRunColor = SAVE_COLORS.find(function(c) { return used.indexOf(c) === -1; }) || null;
}

function sauvegarderRun() {
    if (!sim.ended || savedRuns.length >= MAX_SAVED_RUNS) return;
    var color = _currentRunColor || SAVE_COLORS[0];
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
        showVecPos:    sim.showVecPos,
        showVecVit:    sim.showVecVit,
        showVecAcc:    sim.showVecAcc,
        showVecForces: sim.showVecForces,
        showVecSumF:   sim.showVecSumF,
        hidden: false
    });
    renderSavedRuns();
    _buildGraphCtrl();
    resetSimAnim();   /* efface la run courante — elle est désormais affichée via la couche sauvegardée */
}

function supprimerSauvegardeRun(id) {
    if (_openDropdownId === id) closeRunDropdown();
    savedRuns = savedRuns.filter(function(r) { return r.id !== id; });
    _updateCurrentRunColor();
    if (sim.energyCfg1.runId === id) sim.energyCfg1.runId = null;
    if (sim.energyCfg2.runId === id) sim.energyCfg2.runId = null;
    expandBoundsGlobal();
    renderSavedRuns();
    _buildGraphCtrl();
    _updatePlayBtn();
}

function masquerSauvegardeRun(id) {
    var run = savedRuns.find(function(r) { return r.id === id; });
    if (run) run.hidden = !run.hidden;
    expandBoundsGlobal();
    renderSavedRuns();
}

/* ─────────────────────────────────────────────────
   Onglets runs sauvegardées dans la toolbar
───────────────────────────────────────────────── */
function renderSavedRuns() {
    var tabs = document.getElementById('saved-runs-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';

    if (savedRuns.length === 0) {
        var empty = document.createElement('span');
        empty.className = 'toolbar-empty';
        empty.textContent = trad('Appuyer sur Sauvegarder à la fin d\'une simulation pour la conserver.');
        empty.title = empty.textContent;   /* abrégé en … sur barre étroite */
        tabs.appendChild(empty);
        return;
    }

    for (var i = 0; i < savedRuns.length; i++) {
        (function(run, idx) {
            var tab = document.createElement('div');
            tab.className = 'run-tab' + (run.hidden ? ' masque' : '') + (_openDropdownId === run.id ? ' expanded' : '');
            tab.dataset.id = run.id;

            var swatch = document.createElement('span');
            swatch.className = 'run-tab-swatch';
            swatch.style.background = run.color;
            tab.appendChild(swatch);

            var num = document.createElement('span');
            num.className = 'run-tab-num';
            num.textContent = trad('n°{n}', { n: idx + 1 });
            tab.appendChild(num);

            var btnHide = document.createElement('button');
            btnHide.className = 'run-tab-btn';
            btnHide.title = run.hidden ? trad('Afficher') : trad('Masquer');
            btnHide.textContent = '👁';
            btnHide.onclick = function(e) { e.stopPropagation(); masquerSauvegardeRun(run.id); };
            tab.appendChild(btnHide);

            var btnAdapt = document.createElement('button');
            btnAdapt.className = 'run-tab-btn';
            btnAdapt.title = trad('Adapter la vue à cette simulation');
            btnAdapt.textContent = '🔍';
            btnAdapt.onclick = function(e) { e.stopPropagation(); adapterVueRun(run.id); };
            tab.appendChild(btnAdapt);

            var btnExp = document.createElement('button');
            btnExp.className = 'run-tab-btn';
            btnExp.title = trad('Détails');
            btnExp.textContent = _openDropdownId === run.id ? '▴' : '▾';
            btnExp.onclick = function(e) { e.stopPropagation(); toggleRunDropdown(run.id); };
            tab.appendChild(btnExp);

            var btnDel = document.createElement('button');
            btnDel.className = 'run-tab-btn run-tab-del';
            btnDel.title = trad('Supprimer');
            btnDel.textContent = '✕';
            btnDel.onclick = function(e) { e.stopPropagation(); supprimerSauvegardeRun(run.id); };
            tab.appendChild(btnDel);

            tabs.appendChild(tab);
        })(savedRuns[i], i);
    }

    if (_openDropdownId !== null) {
        var openRun = savedRuns.find(function(r) { return r.id === _openDropdownId; });
        if (openRun) _renderDropdown(openRun);
        else closeRunDropdown();
    }

    /* Flèches de défilement — après que le DOM soit rendu */
    setTimeout(_updateTabsScrollBtns, 0);
}

function _updateTabsScrollBtns() {
    var el   = document.getElementById('saved-runs-tabs');
    var btnL = document.getElementById('tabs-scroll-left');
    var btnR = document.getElementById('tabs-scroll-right');
    if (!el || !btnL || !btnR) return;
    var overflows = el.scrollWidth > el.clientWidth + 2;
    var atLeft    = el.scrollLeft <= 2;
    var atRight   = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
    btnL.classList.toggle('visible', overflows && !atLeft);
    btnR.classList.toggle('visible', overflows && !atRight);
}

function scrollRunTabs(dir) {
    var el = document.getElementById('saved-runs-tabs');
    if (!el) return;
    el.scrollLeft += dir * 120;
    setTimeout(_updateTabsScrollBtns, 200);
}

function toggleRunDropdown(id) {
    if (_openDropdownId === id) {
        closeRunDropdown();
    } else {
        _openDropdownId = id;
        var run = savedRuns.find(function(r) { return r.id === id; });
        if (!run) return;
        _renderDropdown(run);
        renderSavedRuns();
    }
}

function closeRunDropdown() {
    _openDropdownId = null;
    var dd = document.getElementById('run-tab-dropdown');
    if (dd) dd.style.display = 'none';
    renderSavedRuns();
}

function _renderDropdown(run) {
    var dd = document.getElementById('run-tab-dropdown');
    if (!dd) return;

    dd.style.display = 'block';
    dd.innerHTML = '';

    var paramsDiv = document.createElement('div');
    paramsDiv.className = 'run-drop-params';
    var l1 = document.createElement('div'); l1.className = 'run-drop-line';
    var l2 = document.createElement('div'); l2.className = 'run-drop-line';
    ['m = ' + fmt(run.mass, 2) + ' kg',
     'x₀ = ' + fmt(run.x0, 0) + ' m',
     'h = ' + fmt(run.h, 0) + ' m',
     'v₀ = ' + fmt(run.v0, 0) + ' m/s',
     'α = ' + fmt(run.alpha, 0) + '°'
    ].forEach(function(txt) {
        var s = document.createElement('span'); s.className = 'run-drop-item';
        s.textContent = txt; l1.appendChild(s);
    });
    ['g = ' + fmt(run.g, 2) + ' m/s²',
     run.useFriction ? trad('Frottements') : trad('Sans frott.'),
     trad('Vent : {a} N', { a: fmt(run.windForce, 1) })
    ].forEach(function(txt) {
        var s = document.createElement('span'); s.className = 'run-drop-item';
        s.textContent = txt; l2.appendChild(s);
    });
    paramsDiv.appendChild(l1);
    paramsDiv.appendChild(l2);
    dd.appendChild(paramsDiv);

    var vecsDiv = document.createElement('div');
    vecsDiv.className = 'run-drop-vecs';

    [
        { key: 'showVecPos',    html: '<math><mover><mi>OM</mi><mo>&#x2192;</mo></mover></math>',                                                        color: '#2a6aaa' },
        { key: 'showVecVit',    html: '<math><mover><mi>v</mi><mo>&#x2192;</mo></mover></math>',                                                          color: '#c03030' },
        { key: 'showVecAcc',    html: '<math><mover><mi>a</mi><mo>&#x2192;</mo></mover></math>',                                                          color: '#2a8a50' },
        { key: 'showVecForces', html: '<math><mover><mi>F</mi><mo>&#x2192;</mo></mover></math>',                                                          color: '#8e44ad' },
        { key: 'showVecSumF',   html: '<math><mover><mrow><mi mathvariant="normal">&#x3A3;</mi><mi>F</mi></mrow><mo>&#x2192;</mo></mover></math>',        color: '#8d4e20' }
    ].forEach(function(def) {
        var b = document.createElement('button');
        b.className = 'run-drop-vec-btn' + (run[def.key] ? ' active' : '');
        b.style.color = def.color;
        b.innerHTML = def.html;
        b.onclick = function(e) { e.stopPropagation(); toggleSavedVec(run.id, def.key); };
        vecsDiv.appendChild(b);
    });
    dd.appendChild(vecsDiv);
    _positionRunDropdown(run.id);
}

/* Positionne le dropdown de détails sous son onglet, sans déborder de la barre.
   Appelé APRÈS le remplissage : la largeur réelle du panneau dépend de son
   contenu (min-width 200px, max-width 320px en CSS). L'ancien calcul, fait
   avant remplissage, supposait 220px en dur et laissait donc déborder d'une
   centaine de pixels sur le bord droit. */
function _positionRunDropdown(runId) {
    var dd = document.getElementById('run-tab-dropdown');
    var tab = document.querySelector('.run-tab[data-id="' + runId + '"]');
    var toolbar = document.getElementById('anim-toolbar');
    if (!dd || !tab || !toolbar) return;
    var tabRect = tab.getBoundingClientRect();
    var tbRect  = toolbar.getBoundingClientRect();
    var ddW     = dd.offsetWidth || 220;
    var left    = tabRect.left - tbRect.left;
    left = Math.max(0, Math.min(left, tbRect.width - ddW));
    dd.style.left = left + 'px';
}

function toggleSavedVec(id, key) {
    var run = savedRuns.find(function(r) { return r.id === id; });
    if (!run) return;
    run[key] = !run[key];
    _renderDropdown(run);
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
        /* L'animation "tout rejouer" est en cours : le bouton pilote sa pause/reprise */
        _replayPlayingE = !_replayPlayingE;
        var btnRE = document.getElementById('btn-tout-rejouer');
        if (btnRE) btnRE.classList.toggle('active', _replayPlayingE);
        _updatePlayBtnE();
        return;
    }
    if (simE.t === 0 && simE.paused && _departImpossibleE()) return;
    if (simE.ended) {
        resetSimAnimE();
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
    var btn = document.getElementById('btn-e-playpause');
    if (!btn) return;
    if (_replaySessionActiveE) {
        if (_replayPlayingE) {
            btn.textContent = trad('⏸ Pause');
            btn.className   = 'btn btn-pause';
        } else {
            btn.textContent = trad('▶ Reprendre');
            btn.className   = 'btn btn-play';
        }
        return;
    }
    if (simE.paused || simE.ended) {
        btn.textContent = trad('▶ Lancer');
        btn.className   = 'btn btn-play';
    } else {
        btn.textContent = trad('⏸ Pause');
        btn.className   = 'btn btn-pause';
    }
    var btnSave = document.getElementById('btn-e-save');
    if (btnSave) {
        _updateSaveBtn(btnSave, _visibleSavedRunsE().length, simE.ended);
    }
    _updateToutRejouerBtn();
}

function resetSimAnimE() {
    _stopReplay();
    simE.paused = true;
    resetSimE();
    expandBoundsGlobalE();
    _majTempsE();
    _updateCurrentRunColorE();
    _updatePlayBtnE();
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

/* Vitesses d'animation et Δt affichés : ils suivent l'échelle de temps du
   mouvement (cf. _facteurTempsE). */
function _speedLabelE(idx) {
    var v = SPEED_VALUES_E[idx] * tempsE() / 1e-9;
    return fmt(v, v < 2 ? 1 : 0) + ' ns/s';
}

function _majTempsE() {
    var idx = SPEED_VALUES_E.indexOf(simE.speedFactor);
    _setTxt('lbl-e-speed', _speedLabelE(idx === -1 ? 3 : idx));
    document.querySelectorAll('#section-champ-electrique .speed-ticks span').forEach(function(el, i) {
        el.textContent = _speedLabelE(i);
    });
    _setSl('sl-e-deltat', simE._modeParams[simE.armatureMode].deltaT / 1e-9);
    _setTxt('lbl-e-deltat', fmt(simE.deltaT / 1e-9, simE.temps === 1 ? 1 : 0));
}

function onSliderSpeedE(v) {
    simE.speedFactor = SPEED_VALUES_E[parseInt(v)] || SPEED_VALUES_E[0];
    _majTempsE();
}

function onSliderDeltaTE(v) {
    simE._modeParams[simE.armatureMode].deltaT = parseFloat(v) * 1e-9;
    simE.deltaT = parseFloat(v) * 1e-9 * simE.temps;
    _majTempsE();
    if (simE.displayMode === 'chrono' || simE.displayMode === 'both') {
        _regenererChrono(simE);
    }
}

/* ── v₀ : une valeur et un exposant, les mêmes pour toutes les particules ── */
var _EXPOSANTS_E = { 5: '⁵', 6: '⁶', 7: '⁷' };

function _exposantV0(v0) {
    if (!(v0 > 0)) return 7;
    return Math.max(5, Math.min(7, Math.floor(Math.log(v0) / Math.LN10 + 1e-9)));
}

function _majV0E() {
    var mant = simE.v0 / Math.pow(10, simE.expV0);
    _setSl('sl-e-v0', mant);
    _setTxt('lbl-e-v0', fmt(mant, 2));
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
    simE.armatureMode = mode;
    simE.zoomLevel = 0;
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
    _updateZoomButtonsE();
}

/* ─────────────────────────────────────────────────
   Zoom (champ électrique, parallel-x et perp-x)
   En perp-x : pas de dézoom sous l'affichage par défaut
   (seul l'axe x est resserré sur le condensateur, l'axe y
   n'est jamais modifié — voir _effYMaxE).
───────────────────────────────────────────────── */
function _zoomEnabledE() {
    return activeTab === 'champ-electrique';
}

function _zoomMinLevelE() {
    return simE.armatureMode === 'parallel-x' ? ZOOM_MIN_LEVEL : 0;
}

function _updateZoomButtonsE() {
    var btnOut = document.getElementById('btn-zoom-out');
    var btnIn  = document.getElementById('btn-zoom-in');
    var btnDef = document.getElementById('btn-zoom-default');
    if (!btnOut || !btnIn || !btnDef) return;
    var enabled = _zoomEnabledE();
    btnOut.disabled = !enabled || simE.zoomLevel <= _zoomMinLevelE();
    btnIn.disabled  = !enabled || simE.zoomLevel >= ZOOM_MAX_LEVEL;
    btnDef.disabled = !enabled || simE.zoomLevel === 0;
}

function zoomOutE() {
    if (!_zoomEnabledE() || simE.zoomLevel <= _zoomMinLevelE()) return;
    simE.zoomLevel--;
    computeScaleE(_animW, _animH);
    _updateZoomButtonsE();
}

function zoomInE() {
    if (!_zoomEnabledE() || simE.zoomLevel >= ZOOM_MAX_LEVEL) return;
    simE.zoomLevel++;
    computeScaleE(_animW, _animH);
    _updateZoomButtonsE();
}

function zoomDefaultE() {
    if (!_zoomEnabledE() || simE.zoomLevel === 0) return;
    simE.zoomLevel = 0;
    computeScaleE(_animW, _animH);
    _updateZoomButtonsE();
}

/* Changer de particule conserve tous les réglages, v₀ compris : c'est à vitesse
   initiale égale que l'effet de la masse et de la charge se voit. */
function onSelectParticleE(v) {
    simE.particleIdx = parseInt(v);
    simE._modeParams[simE.armatureMode].particleIdx = simE.particleIdx;
    simE.q    = PARTICLES[simE.particleIdx].q;
    simE.mass = PARTICLES[simE.particleIdx].m;
    if (!_reglerLimiteE('E', simE.E)) _restoreEFieldWidget(simE.E);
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
    _setTxt('lbl-e-alpha', simE.alpha);
    resetSimAnimE();
}

/* Bornes de la mantisse, identiques aux min/max de l'input — que le navigateur
   n'applique PAS à la frappe : sans ce garde-fou, taper 50 donnait E = 5×10⁵
   affiché « 50 × 10⁴ », une écriture scientifique fausse sous les yeux de la
   classe. */
var E_MANT_MIN = -9.9;
var E_MANT_MAX =  9.9;

function onEFieldChange() {
    var mant = parseFloat(document.getElementById('e-field-mantisse').value);
    var exp  = parseInt(document.getElementById('e-field-exp').value);
    /* Champ vide ou saisie en cours ("-", "1."). On garde la dernière valeur
       valide sans réécrire le widget : le réécrire déplacerait le curseur de
       saisie à chaque frappe. La remise en forme a lieu à la validation
       (onEFieldCommit, sur change/blur). */
    if (isNaN(mant)) return;
    mant = Math.round(mant * 10) / 10;
    if (mant < E_MANT_MIN) mant = E_MANT_MIN;
    if (mant > E_MANT_MAX) mant = E_MANT_MAX;
    simE.expE = exp;
    if (!_reglerLimiteE('E', mant * Math.pow(10, exp))) _restoreEFieldWidget(simE.E);
    resetSimAnimE();
}

/* Fin de saisie : le widget est remis en cohérence avec la valeur réellement
   utilisée (bornée et arrondie au dixième). */
function onEFieldCommit() {
    _restoreEFieldWidget(simE.E);
    _echellesVecteursE();   /* l'exposant affiché a pu changer */
}

function _restoreEFieldWidget(E) {
    var absE = Math.abs(E);
    var exp  = absE > 0 ? Math.floor(Math.log10(absE)) : 4;
    exp = Math.max(3, Math.min(5, exp));
    var mant = E / Math.pow(10, exp);   // conserve le signe
    mant = Math.round(mant * 10) / 10;
    var mantEl = document.getElementById('e-field-mantisse');
    var expEl  = document.getElementById('e-field-exp');
    if (mantEl) mantEl.value = mant.toFixed(1);
    if (expEl)  expEl.value  = exp;
    simE.expE = exp;
}

function onSliderEL(v) {
    _reglerLimiteE('L', parseFloat(v) / 100, 0.005);
    _setSl('sl-e-L', simE.L * 100);
    _setTxt('lbl-e-L', fmt(simE.L * 100, 1));
    resetSimAnimE();
}

function onSliderEGap(v) {
    _reglerLimiteE('e', parseFloat(v), 0.01);
    _setSl('sl-e-gap', simE.e);
    _setTxt('lbl-e-gap', fmt(simE.e, 2));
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
    if (!simE.ended || _visibleSavedRunsE().length >= MAX_SAVED_RUNS || !_currentRunColorE) return;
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
        maxT:         simE._ownMaxT,
        graphBounds:  JSON.parse(JSON.stringify(simE._ownGraphBounds || simE.graphBounds)),
        vecScaleVit:   simE.vecScaleVit,
        vecScaleAcc:   simE.vecScaleAcc,
        vecScaleForce: simE.vecScaleForce,
        showVecPos:    simE.showVecPos,
        showVecVit:    simE.showVecVit,
        showVecAcc:    simE.showVecAcc,
        showVecForces: simE.showVecForces,
        showVecSumF:   simE.showVecSumF,
        /* Compatibilité draw.js chrono snaps */
        g: 0, windForce: 0, useFriction: false, k: 0,
        hidden: false
    });
    _updateCurrentRunColorE();
    renderSavedRunsE();
    resetSimAnimE();
}

var _openDropdownIdE = null;

function supprimerSauvegardeRunE(id) {
    if (_openDropdownIdE === id) closeRunDropdownE();
    savedRunsE = savedRunsE.filter(function(r) { return r.id !== id; });
    _updateCurrentRunColorE();
    expandBoundsGlobalE();
    renderSavedRunsE();
    _updatePlayBtnE();
}

function masquerSauvegardeRunE(id) {
    var run = savedRunsE.find(function(r) { return r.id === id; });
    if (run) run.hidden = !run.hidden;
    expandBoundsGlobalE();
    renderSavedRunsE();
}

/* Bornes de l'animation (xMax/yMax/maxT) : suivent les paramètres en temps réel,
   indépendamment du graphe (voir commitGraphBoundsE ci-dessous). */
function expandBoundsGlobalE() {
    simE.xMax = simE._ownXMax || simE.xMax;
    simE.yMax = simE._ownYMax || simE.yMax;
    simE.maxT = simE._ownMaxT || simE.maxT;
    var visibleAB = _visibleSavedRunsE();
    for (var i = 0; i < visibleAB.length; i++) {
        var r = visibleAB[i];
        if (r.hidden) continue;
        if (r.xMax > simE.xMax) simE.xMax = r.xMax;
        if (r.yMax > simE.yMax) simE.yMax = r.yMax;
        if (r.maxT > simE.maxT) simE.maxT = r.maxT;
    }
    computeScaleE(_animW, _animH);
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
}

function renderSavedRunsE() {
    var tabs = document.getElementById('saved-runs-tabs');
    if (!tabs) return;
    tabs.innerHTML = '';

    var visible = _visibleSavedRunsE();
    if (visible.length === 0) {
        var empty = document.createElement('span');
        empty.className = 'toolbar-empty';
        empty.textContent = trad('Appuyer sur Sauvegarder à la fin d\'une simulation pour la conserver.');
        empty.title = empty.textContent;   /* abrégé en … sur barre étroite */
        tabs.appendChild(empty);
        return;
    }

    for (var i = 0; i < visible.length; i++) {
        (function(run, idx) {
            var tab = document.createElement('div');
            tab.className = 'run-tab' + (run.hidden ? ' masque' : '') + (_openDropdownIdE === run.id ? ' expanded' : '');
            tab.dataset.id = run.id;

            var swatch = document.createElement('span');
            swatch.className = 'run-tab-swatch';
            swatch.style.background = run.color;
            tab.appendChild(swatch);

            var num = document.createElement('span');
            num.className = 'run-tab-num';
            num.textContent = trad('n°{n}', { n: idx + 1 });
            tab.appendChild(num);

            var btnHide = document.createElement('button');
            btnHide.className = 'run-tab-btn';
            btnHide.title = run.hidden ? trad('Afficher') : trad('Masquer');
            btnHide.textContent = '👁';
            btnHide.onclick = function(e) { e.stopPropagation(); masquerSauvegardeRunE(run.id); };
            tab.appendChild(btnHide);

            var btnExp = document.createElement('button');
            btnExp.className = 'run-tab-btn';
            btnExp.title = trad('Détails');
            btnExp.textContent = _openDropdownIdE === run.id ? '▴' : '▾';
            btnExp.onclick = function(e) { e.stopPropagation(); toggleRunDropdownE(run.id); };
            tab.appendChild(btnExp);

            var btnDel = document.createElement('button');
            btnDel.className = 'run-tab-btn run-tab-del';
            btnDel.title = trad('Supprimer');
            btnDel.textContent = '✕';
            btnDel.onclick = function(e) { e.stopPropagation(); supprimerSauvegardeRunE(run.id); };
            tab.appendChild(btnDel);

            tabs.appendChild(tab);
        })(visible[i], i);
    }

    if (_openDropdownIdE !== null) {
        var openRun = visible.find(function(r) { return r.id === _openDropdownIdE; });
        if (openRun) _renderDropdownE(openRun);
        else closeRunDropdownE();
    }
    setTimeout(_updateTabsScrollBtns, 0);
}

function toggleRunDropdownE(id) {
    if (_openDropdownIdE === id) {
        closeRunDropdownE();
    } else {
        _openDropdownIdE = id;
        var run = savedRunsE.find(function(r) { return r.id === id; });
        if (!run) return;
        _renderDropdownE(run);
        renderSavedRunsE();
    }
}

function closeRunDropdownE() {
    _openDropdownIdE = null;
    var dd = document.getElementById('run-tab-dropdown');
    if (dd) dd.style.display = 'none';
    renderSavedRunsE();
}

function _renderDropdownE(run) {
    var dd = document.getElementById('run-tab-dropdown');
    if (!dd) return;
    dd.style.display = 'block';
    dd.innerHTML = '';

    var pName = PARTICLES[run.particleIdx] ? PARTICLES[run.particleIdx].name : trad('Particule');
    var paramsDiv = document.createElement('div');
    paramsDiv.className = 'run-drop-params';
    var l1 = document.createElement('div'); l1.className = 'run-drop-line';
    var l2 = document.createElement('div'); l2.className = 'run-drop-line';
    [pName,
     'v₀ = ' + (run.v0 > 0 ? fmt(run.v0 / Math.pow(10, _exposantV0(run.v0)), 2) + '×10' + _EXPOSANTS_E[_exposantV0(run.v0)] : '0') + ' m/s',
     'α = ' + run.alpha + '°',
     'E = ' + run.E + ' V/m'
    ].forEach(function(txt) {
        var s = document.createElement('span'); s.className = 'run-drop-item';
        s.textContent = txt; l1.appendChild(s);
    });
    var modeLabel = run.armatureMode === 'parallel-x' ? trad('Parallèles x') : trad('Perp. x');
    var dimLabel  = run.armatureMode === 'parallel-x' ? 'L = ' + fmt(run.L, 2) + ' m' : 'e = ' + fmt(run.e, 2) + ' m';
    [modeLabel, dimLabel].forEach(function(txt) {
        var s = document.createElement('span'); s.className = 'run-drop-item';
        s.textContent = txt; l2.appendChild(s);
    });
    paramsDiv.appendChild(l1);
    paramsDiv.appendChild(l2);
    dd.appendChild(paramsDiv);

    var vecsDiv = document.createElement('div');
    vecsDiv.className = 'run-drop-vecs';
    [
        { key: 'showVecPos',    html: '<math><mover><mi>OM</mi><mo>&#x2192;</mo></mover></math>',                                                       color: '#2a6aaa' },
        { key: 'showVecVit',    html: '<math><mover><mi>v</mi><mo>&#x2192;</mo></mover></math>',                                                         color: '#c03030' },
        { key: 'showVecAcc',    html: '<math><mover><mi>a</mi><mo>&#x2192;</mo></mover></math>',                                                         color: '#2a8a50' },
        { key: 'showVecForces', html: '<math><mover><msub><mi>F</mi><mi>E</mi></msub><mo>&#x2192;</mo></mover></math>',                                  color: '#8e44ad' },
        { key: 'showVecSumF',   html: '<math><mover><mrow><mi mathvariant="normal">&#x3A3;</mi><mi>F</mi></mrow><mo>&#x2192;</mo></mover></math>',       color: '#8d4e20' }
    ].forEach(function(def) {
        var b = document.createElement('button');
        b.className = 'run-drop-vec-btn' + (run[def.key] ? ' active' : '');
        b.style.color = def.color;
        b.innerHTML = def.html;
        b.onclick = function(e) { e.stopPropagation(); toggleSavedVecE(run.id, def.key); };
        vecsDiv.appendChild(b);
    });
    dd.appendChild(vecsDiv);
    _positionRunDropdown(run.id);
}

function toggleSavedVecE(id, key) {
    var run = savedRunsE.find(function(r) { return r.id === id; });
    if (!run) return;
    run[key] = !run[key];
    _renderDropdownE(run);
}

/* Synchronise les widgets des paramètres communs aux deux modes d'armatures
   (particule, v0, alpha, E, écartement, deltaT) sur l'état courant de simE. */
function _syncModeParamWidgetsE() {
    _setSl('sel-e-particle', simE.particleIdx);
    simE.expV0 = _exposantV0(simE.v0);
    _majV0E();
    _setSl('sl-e-alpha', simE.alpha);
    _setTxt('lbl-e-alpha', simE.alpha);
    _restoreEFieldWidget(simE.E);
    _setSl('sl-e-gap', simE.e);
    _setTxt('lbl-e-gap', simE.e.toFixed(2).replace('.', I18n.virgule));
}

function _syncAllUIE() {
    /* Vitesse */
    var spIdx = SPEED_VALUES_E.indexOf(simE.speedFactor);
    if (spIdx === -1) spIdx = 0;
    _setSl('sl-e-speed', spIdx);

    /* Conditions initiales */
    _syncModeParamWidgetsE();
    _setSl('sl-e-L', simE.L * 100);
    _setTxt('lbl-e-L', (simE.L * 100).toFixed(1).replace('.', I18n.virgule));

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

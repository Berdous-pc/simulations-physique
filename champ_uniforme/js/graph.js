/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* graph.js — rendu canvas graphes */

var _gCanvas   = null;
var _gCtx      = null;
var _gW = 0, _gH = 0;

/* Quand true, l'axe du temps est affiché en nanosecondes (mode champ électrique) */
var _graphTimeNs = false;

/* Marge intérieure des graphes — calculée dynamiquement dans _cadreGraphe */

/* Informations par onglet : clé → {label, unit, accessor} */
var GRAPH_TABS = [
    {key: 'x(t)',   xlabel: 't (s)', ylabel: 'x (m)',    yFn: function(d){return d.y_key==='x(t)';},  col: function(d){return d.x;},  xFn: function(d){return d.t;}},
    {key: 'y(t)',   xlabel: 't (s)', ylabel: 'y (m)',    col: function(d){return d.y;},  xFn: function(d){return d.t;}},
    {key: 'vx(t)',  xlabel: 't (s)', ylabel: 'v_x (m/s)', col: function(d){return d.vx;}, xFn: function(d){return d.t;}},
    {key: 'vy(t)',  xlabel: 't (s)', ylabel: 'v_y (m/s)', col: function(d){return d.vy;}, xFn: function(d){return d.t;}},
    {key: 'v(t)',   xlabel: 't (s)', ylabel: 'v (m/s)',  col: function(d){return Math.hypot(d.vx, d.vy);}, xFn: function(d){return d.t;}},
    {key: 'ax(t)',  xlabel: 't (s)', ylabel: 'a_x (m/s²)',col: function(d){return d.ax;}, xFn: function(d){return d.t;}},
    {key: 'ay(t)',  xlabel: 't (s)', ylabel: 'a_y (m/s²)',col: function(d){return d.ay;}, xFn: function(d){return d.t;}},
    {key: 'y(x)',   xlabel: 'x (m)', ylabel: 'y (m)',    col: function(d){return d.y;},  xFn: function(d){return d.x;}},
    /* Champ de pesanteur uniquement : rendu entièrement spécifique (voir _grapheEnergies) */
    {key: 'energies', label: trad('Énergies'), xlabel: 't (s)', ylabel: 'E (J)', modes: ['pesanteur']},
    /* Champ électrique uniquement : Ec = 1/2 m v² (Epp électrique hors programme) */
    {key: 'ec(t)', label: 'Ec(t)', xlabel: 't (s)', ylabel: 'E_c (J)',
     col: function(d){ return 0.5 * d.mass * (d.vx * d.vx + d.vy * d.vy); },
     xFn: function(d){ return d.t; }, modes: ['electrique']}
];

function _tabInfo(key) {
    for (var i = 0; i < GRAPH_TABS.length; i++) {
        if (GRAPH_TABS[i].key === key) return GRAPH_TABS[i];
    }
    return GRAPH_TABS[0];
}

/* Options de graphe disponibles pour le mode courant (pesanteur ou électrique) */
function _availableGraphTabs() {
    var mode = (typeof activeTab !== 'undefined' && activeTab === 'champ-electrique') ? 'electrique' : 'pesanteur';
    return GRAPH_TABS.filter(function(t) { return !t.modes || t.modes.indexOf(mode) !== -1; });
}

/* ─────────────────────────────────────────────────
   initGraphCanvas
───────────────────────────────────────────────── */
function initGraphCanvas() {
    _gCanvas = document.getElementById('graph-canvas');
    _gCtx    = _gCanvas.getContext('2d');
    resizeGraphCanvas();
    _buildGraphCtrl();

    initOutilsGraphe(_gCanvas);

    /* La barre passe à la ligne selon la largeur et les graphes choisis : la zone
       de tracé change alors de hauteur sans que la fenêtre ait bougé. */
    new ResizeObserver(function() {
        if (_resizeRaf === null) _resizeRaf = requestAnimationFrame(_onResize);
    }).observe(_gCanvas.parentElement);
}

function resizeGraphCanvas() {
    if (!_gCanvas) return;
    var wrap = _gCanvas.parentElement;
    _gW = wrap.clientWidth  || 600;
    _gH = wrap.clientHeight || 200;
    var dpr = window.devicePixelRatio || 1;
    _gCanvas.width  = Math.round(_gW * dpr);
    _gCanvas.height = Math.round(_gH * dpr);
    _gCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* ─────────────────────────────────────────────────
   _buildGraphCtrl — construit la barre d'onglets
───────────────────────────────────────────────── */
function _buildGraphCtrl() {
    var ctrl = document.getElementById('graph-ctrl');
    var sep  = document.getElementById('graph-dual-sep');
    if (!ctrl) return;
    fermerMenuOutils();
    ctrl.innerHTML = '';
    var _s = (typeof activeTab !== 'undefined' && activeTab === 'champ-electrique') ? simE : sim;
    document.getElementById('left-col').classList.toggle('graphes-2', _s.graphMode === 'dual');

    if (_s.graphMode === 'single') {
        if (sep) sep.style.display = 'none';

        ctrl.appendChild(_makeCommuns(_s));
        ctrl.appendChild(_makeSelect('sel-tab1', _s.graphTab1, function(key) {
            _s.graphTab1 = key;
            _buildGraphCtrl();
        }));
        if (_s.graphTab1 === 'energies') ctrl.appendChild(_makeEnergyControls(1));

    } else {
        /* Mode dual : le séparateur DOM (#graph-dual-sep) couvre toute la hauteur.
           Les deux moitiés du ctrl s'alignent sur 50% sans border CSS. */
        if (sep) sep.style.display = 'block';

        var leftHalf = document.createElement('div');
        leftHalf.className = 'graph-moitie';
        leftHalf.appendChild(_makeCommuns(_s));
        leftHalf.appendChild(_makeSelect('sel-tab1', _s.graphTab1, function(key) {
            _s.graphTab1 = key;
            _buildGraphCtrl();
        }));
        if (_s.graphTab1 === 'energies') leftHalf.appendChild(_makeEnergyControls(1));
        ctrl.appendChild(leftHalf);

        var rightHalf = document.createElement('div');
        rightHalf.className = 'graph-moitie droite';
        rightHalf.appendChild(_makeSelect('sel-tab2', _s.graphTab2, function(key) {
            _s.graphTab2 = key;
            _buildGraphCtrl();
        }));
        if (_s.graphTab2 === 'energies') rightHalf.appendChild(_makeEnergyControls(2));
        ctrl.appendChild(rightHalf);
    }
    majOutilsGraphe();
}

/* Commandes qui valent pour tous les graphes affichés */
function _makeCommuns(_s) {
    var grp = document.createElement('span');
    grp.className = 'graph-communs';
    grp.appendChild(_makeDualBtn(_s));
    grp.appendChild(_makeAdaptBtn());
    grp.appendChild(_makeOutils());
    return grp;
}

/* Sélecteur de run + checkboxes Ec/Epp/Em pour le graphe "Energies" (pesanteur) */
function _makeEnergyControls(slot) {
    var cfg = (slot === 2) ? sim.energyCfg2 : sim.energyCfg1;
    var grp = document.createElement('span'), wrap = document.createElement('span'), plus = document.createElement('button');
    grp.className  = 'graph-energies-grp';
    wrap.className = 'graph-energies';
    /* Petit écran : les réglages s'ouvrent en menu sous ce bouton (cf. style.css) */
    plus.type = 'button';
    plus.className = 'graph-mode-btn graph-energies-plus';
    plus.textContent = '⋯';
    plus.title = trad('Simulation et énergies tracées');
    plus.setAttribute('aria-label', plus.title);
    plus.setAttribute('aria-expanded', 'false');
    plus.onclick = function() {
        if (fermerMenuOutils()) return;
        wrap.classList.add('ouvert');
        _placerMenu(wrap, plus);
    };
    grp.appendChild(plus);
    grp.appendChild(wrap);

    var runSel = document.createElement('select');
    runSel.className = 'graph-select';
    var optCur = document.createElement('option');
    optCur.value = 'current';
    optCur.textContent = trad('Simulation actuelle');
    if (cfg.runId === null) optCur.selected = true;
    runSel.appendChild(optCur);
    savedRuns.slice().sort(_parNumero).forEach(function(r) {
        var opt = document.createElement('option');
        opt.value = String(r.id);
        opt.textContent = trad('Simulation n°{a}', { a: numeroCourse(r) });
        if (cfg.runId === r.id) opt.selected = true;
        runSel.appendChild(opt);
    });
    runSel.onchange = function() {
        cfg.runId = (runSel.value === 'current') ? null : parseInt(runSel.value);
    };
    wrap.appendChild(runSel);

    function makeCheckbox(label, sub, color, key) {
        var lab = document.createElement('label');
        lab.style.cssText = 'display:flex;align-items:center;gap:3px;' +
            'font-size:clamp(10px,0.95vw,12px);color:' + color + ';font-weight:700;white-space:nowrap;';
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = cfg[key];
        cb.onchange = function() { cfg[key] = cb.checked; };
        lab.appendChild(cb);
        /* Nom en deux morceaux : la grandeur, puis son indice en <sub> */
        var txt = document.createElement('span');
        txt.appendChild(document.createTextNode(label));
        var sb = document.createElement('sub');
        sb.textContent = sub;
        txt.appendChild(sb);
        lab.appendChild(txt);
        return lab;
    }
    wrap.appendChild(makeCheckbox('E', 'c',  COL_ENERGY_EC,  'ec'));
    wrap.appendChild(makeCheckbox('E', 'pp', COL_ENERGY_EPP, 'epp'));
    wrap.appendChild(makeCheckbox('E', 'm',  COL_ENERGY_EM,  'em'));

    return grp;
}

/* Bouton dont le mot laisse la place à un signe sur petit écran */
function _libelle(btn, signe, mot) {
    btn.textContent = '';
    [['signe', signe], ['mot', mot]].forEach(function(p) {
        var s = document.createElement('span');
        s.className = p[0];
        s.textContent = p[1];
        btn.appendChild(s);
    });
    btn.setAttribute('aria-label', mot);
}

function _makeDualBtn(_s) {
    if (!_s) _s = sim;
    var btn = document.createElement('button');
    btn.className = 'graph-mode-btn' + (_s.graphMode === 'dual' ? ' active' : '');
    btn.id = 'btn-graph-dual';
    _libelle(btn, _s.graphMode === 'dual' ? '◫' : '▭', _s.graphMode === 'dual' ? trad('2 graphes') : trad('1 graphe'));
    btn.title = _s.graphMode === 'dual' ? trad('Afficher un seul graphe') : trad('Afficher deux graphes');
    btn.style.cssText = 'flex-shrink:0';
    btn.onclick = function () { toggleDualGraph(); };
    return btn;
}

function _makeAdaptBtn() {
    var btn = document.createElement('button');
    btn.className = 'graph-mode-btn';
    _libelle(btn, '⤢', trad('Adapter'));
    btn.title = trad('Adapter les axes à toutes les simulations affichées');
    btn.style.cssText = 'flex-shrink:0';
    btn.onclick = adapterGraphes;
    return btn;
}

function _makeSelect(id, activeKey, onChange) {
    var sel = document.createElement('select');
    sel.id = id;
    sel.className = 'graph-select';
    _availableGraphTabs().forEach(function(tab) {
        var opt = document.createElement('option');
        opt.value = tab.key;
        opt.textContent = tab.label || tab.key;
        if (tab.key === activeKey) opt.selected = true;
        sel.appendChild(opt);
    });
    sel.onchange = function() { onChange(sel.value); };
    return sel;
}

function toggleDualGraph() {
    var _s = (typeof activeTab !== 'undefined' && activeTab === 'champ-electrique') ? simE : sim;
    _s.graphMode = (_s.graphMode === 'dual') ? 'single' : 'dual';
    _buildGraphCtrl();
}

/* ─────────────────────────────────────────────────
   drawGraph — point d'entrée
───────────────────────────────────────────────── */
/* Graphes de la dernière image, pour les gestes (js/outils-graphe.js) */
var _gPanneaux = [];

function drawGraph() {
    if (!_gCtx || !graphVisible) return;
    var ctx = _gCtx;
    ctx.clearRect(0, 0, _gW, _gH);
    _gPanneaux = [];
    _gSurvol   = null;

    /* Fond */
    ctx.fillStyle = '#faf9f6';
    ctx.fillRect(0, 0, _gW, _gH);

    if (sim.graphMode === 'dual') {
        var halfW = Math.floor(_gW / 2);
        _drawPanneau(ctx, 0, halfW - 1, sim.graphTab1, 1);
        _drawPanneau(ctx, halfW + 1, _gW - halfW - 1, sim.graphTab2, 2);
    } else {
        _drawPanneau(ctx, 0, _gW, sim.graphTab1, 1);
    }
    _porterSurvol();
}

/* Un graphe, de largeur W à partir de l'abscisse ox du canvas */
function _drawPanneau(ctx, ox, W, tabKey, slot) {
    ctx.save();
    ctx.translate(ox, 0);
    ctx.beginPath(); ctx.rect(0, 0, W, _gH); ctx.clip();
    var g = (tabKey === 'energies') ? _grapheEnergies(ctx, W, _gH, slot)
                                    : _grapheGrandeur(ctx, W, _gH, tabKey, slot);
    if (g) {
        g.ox = ox;
        _gPanneaux.push(g);
        g.series.forEach(function(s) { _tracerSerie(ctx, g, s); });
        if (tabKey === 'energies') _nommerCourbes(ctx, g);
        _tracerEpingles(ctx, g);
        _tracerSurvolScene(ctx, g);
        _tracerCurseurTemps(ctx, g);
        _tracerOutils(ctx, g);
    }
    ctx.restore();
}

/* ─────────────────────────────────────────────────
   Helpers ticks / formatage
───────────────────────────────────────────────── */

/* Pas "joli" pour les graduations */
function _niceStep(range, targetTicks) {
    var rough = range / targetTicks;
    var mag   = Math.pow(10, Math.floor(Math.log10(rough)));
    var mant  = rough / mag;
    if (mant < 1.5) return mag;
    if (mant < 3.5) return 2 * mag;
    if (mant < 7.5) return 5 * mag;
    return 10 * mag;
}

/* ── Graduations ── autant de décimales qu'en demande le pas, les mêmes sur
   tout l'axe : 0, 5, 10 ou 0, 0,5, 1,0 */
function _fmtGrad(v, step) {
    if (v === 0) return '0';
    var dec = Math.min(12, Math.max(0, -Math.floor(Math.log10(step) + 1e-9)));
    return v.toFixed(dec).replace('.', I18n.virgule).replace('-', '−');
}

/* Puissance de 10 écrite une seule fois, dans le nom de l'axe ; 0 : aucune */
function _exposantAxe(min, max, step) {
    var m = Math.floor(Math.max(Math.abs(min), Math.abs(max)) / step + 1e-9) * step;
    var e = Math.floor(Math.log10(m) + 1e-9);
    if (m / Math.pow(10, e) < 2 && step < 0.99 * Math.pow(10, e)) e--;      /* 2, 4… 10 plutôt que 0,2… 1,0 */
    return e > 3 || e < -2 ? e : 0;
}

/* ── Valeurs lues sur une courbe ──
   Le nombre de chiffres suit le pas demandé, la précision habituelle restant le
   minimum. Séparateur décimal français, comme fmt() et fmtSci() côté animation. */
function _fmtTick(v, step) {
    if (v === 0) return '0';
    var av  = Math.abs(v);
    var dec = av >= 100 ? 0 : av >= 10 ? 1 : 2;
    dec = Math.min(12, Math.max(dec, -Math.floor(Math.log10(step) + 1e-9)));
    return v.toFixed(dec).replace('.', I18n.virgule).replace('-', '−');
}

/* Même règle en écriture scientifique (3 chiffres significatifs au moins) */
function _fmtTickSci(v, step) {
    if (v === 0) return '0';
    var sig = Math.floor(Math.log10(Math.abs(v)) + 1e-9) - Math.floor(Math.log10(step) + 1e-9) + 1;
    return fmtSci(v, Math.min(12, Math.max(3, sig))).replace('-', '−');
}

/* Grandeur constante, ou presque (moins d'un millième de sa valeur) : l'axe
   s'ouvre de 10 % de part et d'autre, pour des graduations lisibles et une
   courbe plate au milieu. plancher : demi-étendue minimale, dans l'unité de
   l'axe ; 0 pour une grandeur sans échelle naturelle (énergies en joules). */
function _ouvrirBornes(min, max, plancher) {
    var milieu = (min + max) / 2;
    if (max - min > Math.max(Math.abs(milieu) * 1e-3, plancher * 1e-9)) {
        return { min: min, max: max };
    }
    var demi = Math.max(Math.abs(milieu) * 0.1, plancher) || 1;
    return { min: milieu - demi, max: milieu + demi };
}

/* Pas de l'axe horizontal, élargi tant que deux étiquettes voisines se
   toucheraient (la police des graduations doit être posée sur ctx) */
function _pasAxeX(ctx, xMin, xMax, plotW) {
    var range = xMax - xMin;
    var n     = Math.max(3, Math.floor(plotW / 80));
    var step  = _niceStep(range, n);
    while (n > 1) {
        var large = Math.max(ctx.measureText(_fmtGrad(xMin + step, step)).width,
                             ctx.measureText(_fmtGrad(xMax, step)).width);
        if (step / range * plotW >= large + 6) break;
        n--;
        step = _niceStep(range, n);
    }
    return step;
}

/* Nombre de graduations visé selon la hauteur de tracé */
function _nbTicksY(h) { return Math.max(3, Math.floor(h / 55)); }

/* Tailles de police dynamiques (recalculées par frame), lisibles du fond de la classe */
var _gFontTick  = 12;
var _gFontTitle = 13;

function _updateGraphFontSizes(H) {
    _gFontTick  = Math.max(11, Math.min(22, Math.round(H * 0.05)));
    _gFontTitle = Math.max(12, Math.min(25, Math.round(H * 0.058)));
}

/* Marge gauche minimale mesurée depuis la largeur réelle des labels Y */
function _calcGraphLeftMarginRaw(ctx, yMin, yMax, fmtFn, plotH) {
    ctx.font = _gAxisFont(_gFontTick);
    var step  = _niceStep(yMax - yMin, _nbTicksY(plotH));   // le pas réellement tracé
    var start = Math.ceil(yMin / step) * step;
    var wMax  = 0;
    for (var v = start; v <= yMax + step * 0.01; v += step) {
        var w = ctx.measureText(fmtFn(Math.round(v / step) * step, step)).width;
        if (w > wMax) wMax = w;
    }
    return Math.round(wMax + 14);
}

/* Police des labels d'axes et de l'infobulle, au format attendu par
   _drawSubText (draw.js) : une fonction taille → ctx.font. */
function _gAxisFont(sz)    { return sz + 'px "Segoe UI", Arial, sans-serif'; }
function _gNomFont(sz)     { return 'bold ' + _gAxisFont(sz); }
function _gTooltipFont(sz) { return sz + 'px monospace'; }

/* Extrait nom et unité depuis un label d'axe du type "v_x (m/s)" */
function _parseAxisLabel(label) {
    var m = label.match(/^(\S+)\s*\(([^)]+)\)/);
    if (m) return { name: m[1], unit: m[2] };
    return { name: label, unit: '' };
}

/* Ni les couleurs des vecteurs, ni celles des simulations (SAVE_COLORS) */
var COL_ENERGY_EC  = '#b86e00';
var COL_ENERGY_EPP = '#1f86dd';
var COL_ENERGY_EM  = '#39434e';

/* Pendant un rejeu, les courbes des simulations s'arrêtent à son horloge */
function _jusquAuRejeu(pts) {
    return _replaySessionActive ? pts.filter(function(d) { return d.t <= _replayT; }) : pts;
}

/* ─────────────────────────────────────────────────
   _cadreGraphe — fond, grille, graduations et noms des axes
   plein : bornes de la vue d'ensemble { xMin, xMax, yMin, yMax }, remplacées par
   la vue de l'utilisateur s'il a zoomé ou déplacé ce graphe.
   fmtY : écriture d'une ordonnée lue sur une courbe ; sci : sur l'axe, la
   puissance de 10 passe dans le nom. noms : noms écrits à droite des courbes.
   Renvoie la géométrie du graphe, ou null s'il n'a pas la place.
───────────────────────────────────────────────── */
function _cadreGraphe(ctx, W, H, slot, cle, plein, fmtY, xlabel, ylabel, sci, noms) {
    var vue  = _vueGraphe(sim, slot, cle) || plein;
    var xMin = vue.xMin, xMax = vue.xMax, yMin = vue.yMin, yMax = vue.yMax;

    /* ── Polices et marges dynamiques ── */
    _updateGraphFontSizes(H);
    var mt    = Math.max(10, Math.round(_gFontTick * 0.8));
    var mb    = Math.max(28, Math.round(_gFontTick * 1.6 + _gFontTitle * 1.5 + 4));
    var stepY = _niceStep(yMax - yMin, _nbTicksY(H - mt - mb));
    var expY  = sci ? _exposantAxe(yMin, yMax, stepY) : 0, ech = Math.pow(10, -expY);
    function gradY(v, pas) { return _fmtGrad(v * ech, pas * ech); }
    var titreY = expY ? ylabel.replace('(', '(×10' + _toSup(expY) + ' ') : ylabel;
    var mlRaw = _calcGraphLeftMarginRaw(ctx, yMin, yMax, gradY, H - mt - mb);
    var ml    = mlRaw + _gFontTitle + 8;
    var mr    = Math.max(10, Math.min(20, W * 0.04));
    (noms || []).forEach(function(n) {
        mr = Math.max(mr, _measureSubText(ctx, n, _gFontTitle, _gNomFont) + 10);
    });
    var plotW = W - ml - mr, plotH = H - mt - mb;
    if (plotW < 20 || plotH < 20) return null;

    function toGX(v) { return ml + (v - xMin) / (xMax - xMin) * plotW; }
    function toGY(v) { return mt + plotH - (v - yMin) / (yMax - yMin) * plotH; }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ml, mt, plotW, plotH);

    /* ── Grille Y ── */
    var startY = Math.ceil(yMin / stepY) * stepY;
    ctx.font         = _gAxisFont(_gFontTick);
    ctx.fillStyle    = '#5a6a78';
    ctx.textAlign    = 'right';
    ctx.textBaseline = 'middle';
    for (var vy = startY; vy <= yMax + stepY * 0.01; vy += stepY) {
        var vyr = Math.round(vy / stepY) * stepY;
        var gy  = toGY(vyr);
        if (gy < mt - 2 || gy > mt + plotH + 2) continue;
        ctx.strokeStyle = (vyr === 0) ? 'rgba(44,62,80,0.20)' : 'rgba(200,192,180,0.55)';
        ctx.lineWidth   = (vyr === 0) ? 1.2 : 0.8;
        ctx.beginPath(); ctx.moveTo(ml, gy); ctx.lineTo(ml + plotW, gy); ctx.stroke();
        ctx.fillText(gradY(vyr, stepY), ml - 6, gy);
    }

    /* ── Grille X ── */
    var stepX  = _pasAxeX(ctx, xMin, xMax, plotW);
    var startX = Math.ceil(xMin / stepX) * stepX;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'top';
    for (var vx = startX; vx <= xMax + stepX * 0.01; vx += stepX) {
        var vxr = Math.round(vx / stepX) * stepX;
        var gx  = toGX(vxr);
        if (gx < ml - 2 || gx > ml + plotW + 2) continue;
        ctx.strokeStyle = 'rgba(200,192,180,0.55)';
        ctx.lineWidth   = 0.8;
        ctx.beginPath(); ctx.moveTo(gx, mt); ctx.lineTo(gx, mt + plotH); ctx.stroke();
        ctx.fillText(_fmtGrad(vxr, stepX), gx, mt + plotH + 4);
    }

    /* ── Ligne zéro Y ── */
    if (yMin < 0 && yMax > 0) {
        var zy = toGY(0);
        ctx.strokeStyle = 'rgba(44,62,80,0.30)';
        ctx.lineWidth   = 1.2;
        ctx.beginPath(); ctx.moveTo(ml, zy); ctx.lineTo(ml + plotW, zy); ctx.stroke();
    }

    ctx.strokeStyle = '#c8c0b4';
    ctx.lineWidth   = 1;
    ctx.strokeRect(ml, mt, plotW, plotH);

    /* ── Noms des axes ──
       Tracés via _drawSubText (draw.js) : les composantes portent un souligné
       dans GRAPH_TABS ('v_x (m/s)') et sortent avec un vrai indice. Comme ce
       rendu ne connaît que l'alignement à gauche, on centre à la main à partir
       de la largeur mesurée. */
    ctx.fillStyle    = '#5a6a78';
    ctx.textBaseline = 'bottom';
    var xlw = _measureSubText(ctx, xlabel, _gFontTitle, _gAxisFont);
    _drawSubText(ctx, xlabel, ml + plotW / 2 - xlw / 2, H - 2, _gFontTitle, _gAxisFont);
    ctx.save();
    ctx.translate(Math.max(4, ml - mlRaw - _gFontTitle - 4), mt + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top';
    var ylw = _measureSubText(ctx, titreY, _gFontTitle, _gAxisFont);
    _drawSubText(ctx, titreY, -ylw / 2, 0, _gFontTitle, _gAxisFont);
    ctx.restore();

    return { slot: slot, cle: cle, W: W, H: H, plein: plein,
             ml: ml, mt: mt, w: plotW, h: plotH,
             xMin: xMin, xMax: xMax, yMin: yMin, yMax: yMax,
             toGX: toGX, toGY: toGY, stepX: stepX, stepY: stepY, fmtY: fmtY,
             xl: _parseAxisLabel(xlabel), yl: _parseAxisLabel(ylabel), series: [] };
}

function _couperAuCadre(ctx, g) {
    ctx.beginPath();
    ctx.rect(g.ml, g.mt, g.w, g.h);
    ctx.clip();
}

function _dansTrace(g, x, y) {
    return x >= g.ml - 1 && x <= g.ml + g.w + 1 && y >= g.mt - 1 && y <= g.mt + g.h + 1;
}

/* ─────────────────────────────────────────────────
   Séries — une courbe du graphe
     { run, couleur, courbe, croix, x(p), y(p), nom, unite, pente }
     run    : simulation sauvegardée, null pour celle en cours
     courbe : points reliés, ou null ; croix : points de la chronophotographie, ou null
     nom    : ordonnée, telle que l'infobulle l'écrit
───────────────────────────────────────────────── */
function _tracerSerie(ctx, g, s) {
    var i;
    ctx.save();
    _couperAuCadre(ctx, g);
    ctx.strokeStyle = s.couleur;
    ctx.globalAlpha = (s.run && g.cle !== 'energies') ? 0.85 : 1;
    ctx.lineWidth   = 2;
    ctx.lineJoin    = 'round';
    if (s.courbe && s.courbe.length >= 2) {
        ctx.beginPath();
        for (i = 0; i < s.courbe.length; i++) {
            var p = s.courbe[i];
            /* Accélération discontinue : pas de trait vertical */
            if (i === 0 || p.saut) ctx.moveTo(g.toGX(s.x(p)), g.toGY(s.y(p)));
            else                   ctx.lineTo(g.toGX(s.x(p)), g.toGY(s.y(p)));
        }
        ctx.stroke();
    }
    ctx.restore();
    if (s.croix) {
        /* Sans découpe : au bord du cadre, une croix reste entière */
        ctx.save();
        ctx.strokeStyle = s.couleur;
        ctx.lineWidth   = 2;
        var S = 5;   /* demi-taille d'une croix */
        for (i = 0; i < s.croix.length; i++) {
            var cx = g.toGX(s.x(s.croix[i])), cy = g.toGY(s.y(s.croix[i]));
            if (!_dansTrace(g, cx, cy)) continue;
            ctx.beginPath();
            ctx.moveTo(cx - S, cy - S); ctx.lineTo(cx + S, cy + S);
            ctx.moveTo(cx + S, cy - S); ctx.lineTo(cx - S, cy + S);
            ctx.stroke();
        }
        ctx.restore();
    }
}

/* Nom de chaque courbe à droite de son dernier point visible, écarté des autres
   quand elles finissent au même endroit */
function _nommerCourbes(ctx, g) {
    var sz = _gFontTitle, h = sz * 1.1, noms = [];
    g.series.forEach(function(s) {
        var pts = s.courbe || s.croix || [];
        for (var i = pts.length - 1; i >= 0; i--) {
            var x = g.toGX(s.x(pts[i])), y = g.toGY(s.y(pts[i]));
            if (_dansTrace(g, x, y)) { noms.push({ s: s, x: x + 8, y: y }); return; }
        }
    });
    noms.sort(function(a, b) { return a.y - b.y; });
    noms.forEach(function(n, i) { n.y = Math.max(n.y, i ? noms[i - 1].y + h : g.mt + h / 2); });
    for (var i = noms.length - 1, bas = g.mt + g.h - h / 2; i >= 0; i--, bas -= h) noms[i].y = Math.min(noms[i].y, bas);
    ctx.save();
    ctx.textBaseline = 'middle';
    noms.forEach(function(n) {
        ctx.fillStyle = n.s.couleur;
        /* Le liseré d'abord : celui d'un indice mordrait sur la lettre d'avant */
        _drawSubText(ctx, n.s.nom, n.x, n.y, sz, _gNomFont, 4);
        _drawSubText(ctx, n.s.nom, n.x, n.y, sz, _gNomFont);
    });
    ctx.restore();
}

/* ─────────────────────────────────────────────────
   Graphe d'une grandeur, toutes simulations visibles
───────────────────────────────────────────────── */
function _grapheGrandeur(ctx, W, H, tabKey, slot) {
    var info  = _tabInfo(tabKey);
    var elec  = _graphTimeNs;
    var temps = (tabKey !== 'y(x)');

    /* Temps en nanosecondes en champ électrique */
    var ech    = (elec && temps) ? 1e9 : 1;
    var xFn    = ech === 1 ? info.xFn : function(d) { return info.xFn(d) * 1e9; };
    var xlabel = ech === 1 ? info.xlabel : info.xlabel.replace('(s)', '(ns)');

    /* ── Bornes relevées sur le trajet, au dernier lancement ── */
    var gb    = sim.graphBounds;
    var nomsY = { 'x(t)': 'x', 'y(t)': 'y', 'vx(t)': 'vx', 'vy(t)': 'vy', 'v(t)': 'v',
                  'ax(t)': 'ax', 'ay(t)': 'ay', 'y(x)': 'y', 'ec(t)': 'ec' };
    var xb = gb && (temps ? gb.t : gb.x), yb = gb && gb[nomsY[tabKey]];
    var plein = { xMin: 0, xMax: 10, yMin: -1, yMax: 10 };
    if (xb && yb) {
        var xMin = xb.min * ech, xMax = xb.max * ech;
        if (xMin === xMax) { xMin -= 0.5; xMax += 0.5; }
        var bY  = _ouvrirBornes(yb.min, yb.max, tabKey === 'ec(t)' ? 0 : 1);
        var pad = (bY.max - bY.min) * 0.12;
        plein = { xMin: xMin, xMax: xMax + (xMax - xMin) * 0.04, yMin: bY.min - pad, yMax: bY.max + pad };
    }

    /* Vitesses, accélérations et énergie en champ électrique : écriture scientifique */
    var sci = elec && ['vx(t)', 'vy(t)', 'v(t)', 'ax(t)', 'ay(t)', 'ec(t)'].indexOf(tabKey) !== -1;
    var g = _cadreGraphe(ctx, W, H, slot, tabKey, plein, sci ? _fmtTickSci : _fmtTick, xlabel, info.ylabel, sci);
    if (!g) return null;

    var chrono = (sim.displayMode === 'chrono'), croix = chrono || sim.displayMode === 'both';
    function serie(run, couleur, data, snaps) {
        var src = run || sim;
        g.series.push({ run: run, couleur: couleur, courbe: chrono ? null : data, croix: croix ? snaps : null,
                        x: xFn, y: info.col, nom: g.yl.name, unite: g.yl.unit,
                        pente: function(p) { return _penteDe(tabKey, p, src); } });
    }
    savedRuns.forEach(function(r) {
        if (!r.hidden) serie(r, r.color, _jusquAuRejeu(r.graphData), _jusquAuRejeu(r.chronoSnaps));
    });
    serie(null, _currentRunColor, sim.graphData, _replaySessionActive ? [] : sim.chronoSnaps);
    return g;
}

/* ─────────────────────────────────────────────────
   Graphe des énergies (champ de pesanteur) : une seule simulation, choisie dans
   la liste, et Ec, Epp, Em au choix. Les bornes sont celles de cette simulation.
───────────────────────────────────────────────── */
function _energies(p, r) {
    var ec = 0.5 * r.mass * (p.vx * p.vx + p.vy * p.vy), epp = r.mass * r.g * p.y;
    return { ec: ec, epp: epp, em: ec + epp };
}

function _grapheEnergies(ctx, W, H, slot) {
    var cfg = (slot === 2) ? sim.energyCfg2 : sim.energyCfg1;
    var run = savedRuns.find(function(r) { return r.id === cfg.runId; }) || null;
    var src = run || sim;
    var gb  = run ? run.graphBounds : sim.committedOwnGraphBounds;
    var plein = { xMin: 0, xMax: 10, yMin: -1, yMax: 10 };
    if (gb && gb.t && gb.energy) {
        var pad = (gb.energy.max - gb.energy.min) * 0.12;
        plein = { xMin: 0, xMax: gb.t.max, yMin: gb.energy.min - pad, yMax: gb.energy.max + pad };
    }
    var traces = [['ec', 'E_c', COL_ENERGY_EC], ['epp', 'E_p_p', COL_ENERGY_EPP], ['em', 'E_m', COL_ENERGY_EM]]
        .filter(function(e) { return cfg[e[0]]; });
    var g = _cadreGraphe(ctx, W, H, slot, 'energies', plein, _fmtTick, 't (s)', 'E (J)', false,
                         traces.map(function(e) { return e[1]; }));
    if (!g) return null;

    var chrono = (src.displayMode === 'chrono'), croix = chrono || src.displayMode === 'both';
    var data   = run ? _jusquAuRejeu(run.graphData)   : sim.graphData;
    var snaps  = run ? _jusquAuRejeu(run.chronoSnaps) : sim.chronoSnaps;
    traces.forEach(function(e) {
        g.series.push({ run: run, couleur: e[2], courbe: chrono ? null : data, croix: croix ? snaps : null,
                        x: function(p) { return p.t; }, y: function(p) { return _energies(p, src)[e[0]]; },
                        nom: e[1], unite: 'J',
                        pente: function(p) { return _penteDe(e[0], p, src); } });
    });
    return g;
}

/* ─────────────────────────────────────────────────
   Repères venus de la scène
───────────────────────────────────────────────── */
/* Point p d'une simulation (null : celle en cours), sur chaque courbe qui la montre */
function _marquerPoint(ctx, g, p, run, rayon, projeter) {
    var q = Object.assign({}, p, { mass: (run || sim).mass });
    g.series.forEach(function(s) {
        if (s.run !== run) return;
        var x = g.toGX(s.x(q)), y = g.toGY(s.y(q));
        if (!_dansTrace(g, x, y)) return;
        if (projeter) _projeterPoint(ctx, g, x, y, 0.35);
        ctx.save();
        ctx.fillStyle   = s.couleur;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth   = 2;
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur  = 3;
        ctx.beginPath(); ctx.arc(x, y, rayon, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.restore();
    });
}

/* Points épinglés dans la scène, une fois leur instant atteint */
function _tracerEpingles(ctx, g) {
    function tracer(pts, run, fin) {
        pts.forEach(function(p) { if (p.t <= fin + 1e-15) _marquerPoint(ctx, g, p, run, 6.5); });
    }
    if (!_replaySessionActive) tracer(sim.analysisPoints, null, sim.t);
    savedRuns.forEach(function(r) {
        if (!r.hidden) tracer(r.analysisPoints, r, _replaySessionActive ? _replayT : Infinity);
    });
}

/* Point survolé, dans la scène ou sur l'autre graphe */
function _tracerSurvolScene(ctx, g) {
    var h = _animHoverSnap;
    if (!h || (_gHoverPos && _dansTrace(g, _gHoverPos.x - g.ox, _gHoverPos.y))) return;
    var run = (h.runId === null) ? null : savedRuns.find(function(r) { return r.id === h.runId; });
    if (run !== undefined) _marquerPoint(ctx, g, h, run, 5, true);
}

/* Point survolé sur un graphe : la scène et l'autre graphe le montrent comme si
   on l'avait survolé sur la trajectoire. Relevé par _tracerOutils. */
var _gSurvol = null, _gSurvolPose = false;

function _porterSurvol() {
    if (!_gSurvol && !_gSurvolPose) return;      /* le survol de la scène ne nous regarde pas */
    if (_graphTimeNs) _animHoverSnapE = _gSurvol; else _animHoverSnap = _gSurvol;
    _gSurvolPose = !!_gSurvol;
}

/* Pointillés d'un point jusqu'aux deux axes */
function _projeterPoint(ctx, g, x, y, opacite) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(60,60,60,' + opacite + ')';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x, g.mt + g.h);
    ctx.moveTo(x, y); ctx.lineTo(g.ml, y);
    ctx.stroke();
    ctx.restore();
}

/* Instant courant, en pause comme en lecture */
function _tracerCurseurTemps(ctx, g) {
    if (g.cle === 'y(x)') return;
    var t = null;
    if (_replaySessionActive) t = _replayT;
    else if (sim.t > 0 && !sim.ended && !(g.series[0] && g.cle === 'energies' && g.series[0].run)) t = sim.t;
    if (t === null) return;
    var x = g.toGX(_graphTimeNs ? t * 1e9 : t);
    if (x < g.ml || x > g.ml + g.w) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(180,80,20,0.6)';
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(x, g.mt); ctx.lineTo(x, g.mt + g.h); ctx.stroke();
    ctx.restore();
}

/* ══════════════════════════════════════════════════
   CHAMP ÉLECTRIQUE — graphe (sim-swap)
══════════════════════════════════════════════════ */
function drawGraphE() {
    if (!_gCtx || !graphVisible) return;
    var _simOrig   = sim;
    var _runsOrig  = savedRuns;
    var _colOrig   = _currentRunColor;
    var _hOrig     = _animHoverSnap;
    var _repOrig   = _replaySessionActive;
    var _repTOrig  = _replayT;
    sim              = simE;
    savedRuns        = _visibleSavedRunsE();
    _currentRunColor = _currentRunColorE;
    _animHoverSnap   = _animHoverSnapE;
    _replaySessionActive = _replaySessionActiveE;
    _replayT         = _replayTE;
    _graphTimeNs     = true;

    /* try/finally : une exception pendant le tracé laisserait sinon "sim"
       pointé sur simE définitivement, rendant l'onglet champ de pesanteur
       inutilisable jusqu'au rechargement, sans message. */
    try {
        drawGraph();
    } finally {
        _graphTimeNs     = false;
        sim              = _simOrig;
        savedRuns        = _runsOrig;
        _currentRunColor = _colOrig;
        _animHoverSnap   = _hOrig;
        _replaySessionActive = _repOrig;
        _replayT         = _repTOrig;
    }
}

/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* vue.js — ce qu'on voit de la scène : cadrage, zoom, déplacement

   Un seul système pour les deux onglets. Chaque onglet (s = sim ou simE) garde
   sa propre vue :
     originX, originY   position de O en px : depuis la gauche, depuis le BAS
     scaleX, scaleY     px par mètre
     cadre              bornes de la scène entière { x0, x1, y0, y1 }, en m
     vueAuto            vrai tant que l'utilisateur n'a ni zoomé ni déplacé la
                        vue : elle suit alors la scène entière. Ensuite, la vue
                        choisie est conservée jusqu'à « Recadrer ».
     vueCible           vue vers laquelle on glisse, ou null */

var ZOOM_MIN    = 0.4;    // par rapport à la scène entière
var ZOOM_MAX    = 25;
var ZOOM_BOUTON = 1.35;   // facteur d'un clic sur + ou −
var VUE_RESTE   = 60;     // px : part de la scène toujours visible

function _simActive() {
    return activeTab === 'champ-electrique' ? simE : sim;
}

function _borner(v, min, max) { return Math.max(min, Math.min(max, v)); }

/* ── Éléments posés sur la scène (chronomètre, commandes, légende) ──
   Leur place, en px du canvas : le cadrage laisse libre la bande du haut, les
   axes s'arrêtent en dessous et les étiquettes les évitent. Relevée seulement
   quand l'un d'eux change de taille. */
var _zones       = [];
var _zonesSales  = true;

function _releverZones() {
    if (!_zonesSales || !_animCanvas) return;
    _zonesSales = false;
    var outils  = document.getElementById('scene-outils');
    var legende = document.getElementById('legende');
    var c = _animCanvas.getBoundingClientRect();
    legende.style.top = (outils.getBoundingClientRect().bottom - c.top + 8) + 'px';

    var els = [document.getElementById('anim-chrono'), document.getElementById('vue-nom'),
               document.getElementById('btn-split-phase'), legende];
    /* Scène étroite : seul le bouton compte, pas le menu ouvert par-dessus */
    var bouton = document.getElementById('scene-outils-bouton');
    els = els.concat(bouton.offsetWidth ? [bouton]
        : Array.prototype.slice.call(document.getElementById('scene-commandes').children));
    _zones = [];
    els.forEach(function(el) {
        var r = el.getBoundingClientRect();
        if (r.width) _zones.push({ x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height,
                                   legende: el === legende });
    });
}

function _surveillerZones() {
    if (!window.ResizeObserver) return;
    var ro = new ResizeObserver(function() { _zonesSales = true; });
    ['scene-outils', 'anim-chrono', 'vue-nom', 'btn-split-phase', 'legende'].forEach(function(id) {
        ro.observe(document.getElementById(id));
    });
}

/* ── Scène étroite : commandes rangées dans le menu du bouton « Outils » ──
   Il reste ouvert pour les réglages de vue ; épingler le ferme, puisqu'il faut
   ensuite viser la trajectoire, et le graphe aussi, pour qu'on le voie. Vrai s'il y avait un menu à fermer. */
function fermerMenuScene() {
    var m = document.getElementById('scene-commandes');
    if (!m.classList.contains('ouvert')) return false;
    m.classList.remove('ouvert');
    document.getElementById('btn-scene-outils').setAttribute('aria-expanded', 'false');
    return true;
}

function basculerMenuScene() {
    if (fermerMenuScene()) return;
    document.getElementById('scene-commandes').classList.add('ouvert');
    document.getElementById('btn-scene-outils').setAttribute('aria-expanded', 'true');
}

document.addEventListener('pointerdown', function(e) {
    if (!e.target.closest || !e.target.closest('#scene-outils')) fermerMenuScene();
}, true);

/* Ordonnée la plus haute où un axe vertical d'abscisse cx, et son nom écrit à
   sa gauche, ne passent sous aucun élément */
function _hautLibre(cx) {
    return _zones.reduce(function(y, z) {
        return (!z.legende && z.x < cx + 12 && z.x + z.w > cx - 48) ? Math.max(y, z.y + z.h + 6) : y;
    }, 0);
}

/* ── Vue qui fait tenir les bornes b dans le canvas ── */
function _ajusterVue(s, b, ortho) {
    var mg = s.margeX, md = 20, mh = Math.max(30, Math.min(54, _animH * 0.16)), mb = (s === simE) ? 30 : s.margeY;
    var w  = Math.max(40, _animW - mg - md), h = Math.max(40, _animH - mh - mb);
    var kx = w / (b.x1 - b.x0), ky = h / (b.y1 - b.y0);
    if (ortho) {
        kx = ky = Math.min(kx, ky);
        /* En pesanteur, la scène reste posée en bas à gauche ; le condensateur,
           lui, est centré dans la place qui reste. */
        if (s === simE) {
            mg += (w - kx * (b.x1 - b.x0)) / 2;
            mb += (h - ky * (b.y1 - b.y0)) / 2;
        }
    }
    return { ox: mg - b.x0 * kx, oy: mb - b.y0 * ky, kx: kx, ky: ky };
}

function _vueEntiere(s) {
    return _ajusterVue(s, s.cadre, s.axisMode === 'ortho');
}

function _lireVue(s) {
    return { ox: s.originX, oy: s.originY, kx: s.scaleX, ky: s.scaleY };
}

function _poserVue(s, v) {
    s.originX = v.ox;  s.originY = v.oy;
    s.scaleX  = v.kx;  s.scaleY  = v.ky;
}

var _mouvementReduit = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

function _viserVue(s, v, immediat) {
    if (immediat || _mouvementReduit.matches) { s.vueCible = null; _poserVue(s, v); }
    else s.vueCible = v;
}

/* Rapproche la vue de sa cible ; appelée à chaque image */
function avancerVue(s, dt) {
    var c = s.vueCible;
    if (!c) return;
    var v = _lireVue(s), f = 1 - Math.exp(-dt * 11), fini = true;
    ['ox', 'oy', 'kx', 'ky'].forEach(function(k) {
        var d = c[k] - v[k];
        if (Math.abs(d) > Math.abs(c[k]) * 0.001 + 0.05) { fini = false; v[k] += d * f; }
        else v[k] = c[k];
    });
    _poserVue(s, v);
    if (fini) s.vueCible = null;
}

/* ── Bornes à montrer, en m, d'après celles d'une ou plusieurs trajectoires ── */
function cadreP(xMin, xMax, yMax) {
    return { x0: xMin, x1: xMin + (xMax - xMin) * 1.05, y0: 0, y1: yMax * 1.05 };
}

function cadreE(xMax, yMax, yTraj) {
    /* En orthonormé, l'échelle verticale commande tout : on serre l'axe y au
       plus près. */
    var perp = simE.armatureMode === 'perp-x';
    var y = simE.axisMode === 'ortho'
        ? Math.max((perp ? PLATE_HALF_HEIGHT_PERP : simE.e / 2) + 0.03, yTraj + 0.01)
        : yMax * 1.15;
    return { x0: 0, x1: xMax * 1.05, y0: -y, y1: y };
}

/* ── Scène entière : toutes les simulations affichées ──
   Appelée dès que les bornes changent : la vue ne suit que si elle est
   automatique. */
function cadrerVue(s) {
    s.cadre = (s === simE) ? cadreE(s.xMax, s.yMax, s.yTraj) : cadreP(s.xMin, s.xMax, s.yMax);
    if (_animW && s.vueAuto && !(_prise && _prise.actif)) {
        _viserVue(s, _vueEntiere(s), !s.vuePosee);
        s.vuePosee = true;
    }
    _majBoutonsVue();
}

/* Montre les bornes b, puis garde cette vue jusqu'à « Recadrer » */
function voirCadre(s, b) {
    s.vueAuto = false;
    _viserVue(s, _ajusterVue(s, b, s.axisMode === 'ortho'));
    _majBoutonsVue();
}

/* Retour à la scène entière */
function recadrer(s, immediat) {
    s = s || _simActive();
    s.vueAuto = true;
    if (s.cadre && _animW) _viserVue(s, _vueEntiere(s), immediat);
    _majBoutonsVue();
}

/* Gros plan sur le condensateur */
function voirArmatures() {
    var perp = simE.armatureMode === 'perp-x';
    var l = perp ? simE.e : simE.L;
    var y = (perp ? PLATE_HALF_HEIGHT_PERP : simE.e / 2) + 0.015;
    voirCadre(simE, { x0: -0.06 * l, x1: 1.1 * l, y0: -y, y1: y });
}

/* ── Limites ──
   Zoom borné, et toujours un morceau de scène à l'écran. En pesanteur, il n'y a
   rien à voir sous le sol : sa bande ne dépasse pas celle de la vue d'ensemble. */
function _limiterVue(s, v) {
    var c = s.cadre, reste = Math.min(VUE_RESTE, _animW / 3, _animH / 3);
    v.ox = _borner(v.ox, reste + 20 - c.x1 * v.kx, _animW - reste - c.x0 * v.kx);
    var haut = (s === simE) ? _animH - reste - c.y0 * v.ky : s.margeY;
    v.oy = _borner(v.oy, Math.min(haut, reste - c.y1 * v.ky), haut);
    return v;
}

function _niveauZoom(s, v) { return v.kx / _vueEntiere(s).kx; }

/* Vue v agrandie f fois, le point (px, py) du canvas restant en place. En vue
   projetée, l'axe écrasé n'a pas de position à conserver : on prend le milieu. */
function _vueZoomee(s, v, f, px, py) {
    var niv  = _niveauZoom(s, v);
    var n    = _borner(niv * f, ZOOM_MIN, ZOOM_MAX) / niv;
    var mode = s.viewTrans ? s.viewTrans.toMode : s.viewMode;
    if (mode === 'proj-y') px = _animW / 2;
    if (mode === 'proj-x') py = _animH / 2;
    var bas = _animH - py;
    return _limiterVue(s, {
        ox: px  - (px  - v.ox) * n,
        oy: bas - (bas - v.oy) * n,
        kx: v.kx * n, ky: v.ky * n
    });
}

function zoomer(f, px, py) {
    var s = _simActive();
    if (!s.cadre) return;
    s.vueAuto = false;
    _viserVue(s, _vueZoomee(s, _lireVue(s), f, px, py), true);
    _majBoutonsVue();
}

/* Boutons + et − : autour du centre, avec une transition. On part de la cible,
   pour que plusieurs clics rapprochés s'ajoutent. */
function zoomBouton(sens) {
    var s = _simActive();
    if (!s.cadre) return;
    s.vueAuto = false;
    _viserVue(s, _vueZoomee(s, s.vueCible || _lireVue(s), Math.pow(ZOOM_BOUTON, sens),
                            _animW / 2, _animH / 2));
    _majBoutonsVue();
}

function deplacerVue(dx, dy) {
    var s = _simActive(), v = _lireVue(s);
    if (!s.cadre) return;
    var mode = s.viewTrans ? s.viewTrans.toMode : s.viewMode;
    if (mode !== 'proj-y') v.ox += dx;
    if (mode !== 'proj-x') v.oy -= dy;
    s.vueAuto = false;
    _viserVue(s, _limiterVue(s, v), true);
    _majBoutonsVue();
}

/* ── Changement de taille du canvas, ou de repère ──
   Une vue choisie par l'utilisateur garde son centre et son agrandissement :
   _avantRedim les relève avant le changement, _redimVue les rétablit après. */
function _avantRedim() {
    var a = { w: _animW, h: _animH };
    [sim, simE].forEach(function(s) {
        if (!a.w || !s.cadre) return;
        var v = s.vueCible || _lireVue(s), r = _vueEntiere(s);
        s.niveaux = { x: v.kx / r.kx, y: v.ky / r.ky };
    });
    return a;
}

function _redimVue(s, avant, immediat) {
    if (!s.cadre) return;
    var r = _vueEntiere(s);
    if (s.vueAuto || !avant.w) { _viserVue(s, r, immediat); s.vuePosee = true; return; }
    var v  = s.vueCible || _lireVue(s);
    var xc = (avant.w / 2 - v.ox) / v.kx, yc = (avant.h / 2 - v.oy) / v.ky;
    var kx = r.kx * s.niveaux.x;
    var ky = (s.axisMode === 'ortho') ? kx : r.ky * s.niveaux.y;
    _viserVue(s, _limiterVue(s, { ox: _animW / 2 - xc * kx, oy: _animH / 2 - yc * ky, kx: kx, ky: ky }),
              immediat);
}

function _majBoutonsVue() {
    var s = _simActive();
    var moins = document.getElementById('btn-zoom-out');
    var plus  = document.getElementById('btn-zoom-in');
    var tout  = document.getElementById('btn-zoom-default');
    if (!moins || !plus || !tout || !s.cadre || !_animW) return;
    var niv = _niveauZoom(s, s.vueCible || _lireVue(s));
    moins.disabled = niv <= ZOOM_MIN * 1.001;
    plus.disabled  = niv >= ZOOM_MAX * 0.999;
    tout.disabled  = s.vueAuto;
}

/* ─────────────────────────────────────────────────
   Gestes : molette ou deux doigts pour zoomer, glisser pour déplacer
───────────────────────────────────────────────── */
var _gestePts    = {};      // pointeurs posés : id → { x, y }
var _gesteActif  = false;   // la vue bouge : ce n'est plus un clic
var _gesteDepart = null;
var SEUIL_GLISSER = 4;      // px avant qu'un appui devienne un déplacement

function _posCanvas(e) {
    var r = _animCanvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (_animW / r.width),
             y: (e.clientY - r.top)  * (_animH / r.height) };
}

/* Au-dessus de la scène ou d'une fiche posée dessus */
function moletteVue(e) {
    e.preventDefault();
    if (_prise) return;
    var p = _posCanvas(e);
    /* deltaMode 1 : défilement compté en lignes (Firefox). ctrlKey : geste
       de pincement d'un pavé tactile, aux deltas bien plus petits. */
    var d = _borner(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120);
    zoomer(Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0016)), p.x, p.y);
}

function _initGestesVue() {
    var c = _animCanvas;

    c.addEventListener('wheel', moletteVue, { passive: false });

    c.addEventListener('pointerdown', function(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (_prise) return;                       /* un second doigt n'interrompt pas un réglage */
        /* Une saisie en cours est validée avant que la scène ne serve */
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        if (Object.keys(_gestePts).length === 0) _gesteActif = false;
        _gestePts[e.pointerId] = _posCanvas(e);
        _gesteDepart = _gestePts[e.pointerId];
        c.setPointerCapture(e.pointerId);
        if (Object.keys(_gestePts).length === 1 && saisirPrise(_gesteDepart, e.pointerType === 'touch')) {
            c.classList.add('deplacement');
        }
    });

    c.addEventListener('pointermove', function(e) {
        var avant = _gestePts[e.pointerId], p = _posCanvas(e);
        if (!avant) {
            if (_prise) return;
            _updateAnimHover(p.x, p.y);
            survolerPrise(p.x, p.y);
            return;
        }
        if (_prise) {
            bougerPrise(p);
            if (!_prise || _prise.actif) _gesteActif = true;   /* ce n'est plus un clic */
            return;
        }
        var ids = Object.keys(_gestePts);
        if (ids.length === 1) {
            if (!_gesteActif && Math.hypot(p.x - _gesteDepart.x, p.y - _gesteDepart.y) < SEUIL_GLISSER) return;
            deplacerVue(p.x - avant.x, p.y - avant.y);
        } else if (ids.length === 2) {
            var autre = _gestePts[ids[0] === String(e.pointerId) ? ids[1] : ids[0]];
            var d0 = Math.hypot(avant.x - autre.x, avant.y - autre.y);
            var d1 = Math.hypot(p.x - autre.x, p.y - autre.y);
            var mx = (p.x + autre.x) / 2, my = (p.y + autre.y) / 2;
            deplacerVue((p.x - avant.x) / 2, (p.y - avant.y) / 2);
            if (d0 > 10 && d1 > 10) zoomer(d1 / d0, mx, my);
        }
        _gestePts[e.pointerId] = p;
        if (!_gesteActif) {
            _gesteActif = true;
            c.classList.add('deplacement');
            oublierSurvol();
        }
    });

    function fin(e) {
        if (!_gestePts[e.pointerId]) return;
        delete _gestePts[e.pointerId];
        if (_prise) lacherPrise();
        if (Object.keys(_gestePts).length === 0) c.classList.remove('deplacement');
    }
    c.addEventListener('pointerup', fin);
    c.addEventListener('pointercancel', fin);

    /* Au doigt, le point touché reste désigné : il n'y a pas de survol */
    c.addEventListener('pointerleave', function(e) {
        if (e.pointerType === 'mouse') { oublierSurvol(); _epingleVisee = null; }
    });

    c.addEventListener('click', function(e) {
        if (_gesteActif) { _gesteActif = false; return; }
        var p = _posCanvas(e);
        _updateAnimHover(p.x, p.y);
        clicScene(p.x, p.y, e.pointerType === 'touch');
    });
}

/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* prises.js — conditions initiales réglées dans la scène, dans les deux onglets

   Avant le lancement et une fois la simulation finie, en vue Oxy :
     'v0'      pointe de la flèche : norme de la vitesse, à angle constant
     'alpha'   poignée ronde sur l'arc : angle, à norme constante
     'pos'     ballon : x₀ et h (la particule, elle, part toujours de O)
   Les gestes passent par les mêmes fonctions que les curseurs du panneau : tirer
   sur une prise en fin de simulation ramène donc le mobile au départ.

   Contient aussi la trajectoire fantôme (fin du fichier). */

var AIMANT_AXE_Y = 12;     // px : le ballon se colle à l'axe y

var _prises     = null;    // géométrie dessinée à la dernière image, en px
var _prise      = null;    // geste en cours : { type, s, depart, g, … }
var _priseVisee = null;    // type de la prise sous le curseur

/* s : sim ou simE. Rien pendant le vol, un rejeu ou une vue projetée. */
function _prisesVisibles(s) {
    return (s.ended || (s.t === 0 && s.paused)) && s.viewMode === 'oxy' && !s.viewTrans &&
           !(s === simE ? _replaySessionActiveE : _replaySessionActive);
}

/* Un point trop près du bord, ou sous un élément posé sur la scène, ne peut pas
   être saisi */
function _horsPortee(x, y) {
    return x < 12 || x > _animW - 12 || y < 12 || y > _animH - 12 ||
        _zones.some(function(z) {
            return x > z.x - 12 && x < z.x + z.w + 12 && y > z.y - 12 && y < z.y + z.h + 12;
        });
}

/* Distance d ramenée à la dernière position accessible le long de la flèche */
function _aPortee(g, d) {
    while (d > 0 && _horsPortee(g.x + g.ux * d, g.y + g.uy * d)) d -= 4;
    return Math.max(0, d);
}

/* ─────────────────────────────────────────────────
   Dessin — appelé avec sim = simulation affichée (cf. drawAnimE)
───────────────────────────────────────────────── */
function _drawPrises(ctx) {
    _prises = null;
    if (!_prisesVisibles(sim)) return;

    var dep = sim._trajet.etat(0);
    var f   = _txtScale(), p = toCanvas(dep.x, dep.y);
    var ech = _vecScaleVitOverride !== null ? _vecScaleVitOverride : VEC_SCALE_VIT;
    var g   = { x: p.cx, y: p.cy, ech: ech, l: 0, tete: 0, poignee: 0 };
    _prises = g;
    if (sim.ended && sim !== simE) _drawBallonDepart(ctx, p);
    if (!(sim.v0 > 0)) { _drawValeurPrise(ctx, g); return; }

    var d = _vecCanvasDelta(dep.vx, dep.vy, ech);
    g.l  = Math.hypot(d.dx, d.dy);
    g.ux = d.dx / g.l;
    g.uy = d.dy / g.l;
    /* Poignée au-delà d'une flèche courte, sur une flèche longue : jamais sur
       la pointe */
    var rayon = g.l < 96 * f ? g.l + 36 * f : 62 * f;
    g.poignee = _aPortee(g, rayon);
    g.tete    = g.l > 4 ? _aPortee(g, g.l) : 0;
    if (g.poignee < 28 * f || (g.tete && Math.abs(g.tete - g.poignee) < 20 * f)) g.poignee = 0;

    ctx.save();
    ctx.strokeStyle = COL_VEC_VIT;

    /* Horizontale et arc de l'angle ; si la flèche s'arrête avant l'arc, un
       pointillé la prolonge jusqu'un peu après la poignée */
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = _axisLW(1.5);
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x + rayon + 14 * f, g.y);
    if (g.l < rayon && Math.abs(g.uy) > 0.02) {
        ctx.moveTo(g.x + g.ux * (g.l + 3 * f), g.y + g.uy * (g.l + 3 * f));
        ctx.lineTo(g.x + g.ux * (rayon + 22 * f), g.y + g.uy * (rayon + 22 * f));
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.lineWidth = _axisLW(2);
    ctx.beginPath();
    ctx.arc(g.x, g.y, rayon, 0, Math.atan2(g.uy, g.ux), g.uy < 0);
    ctx.stroke();

    /* La flèche v₀ : avant le lancement, c'est le vecteur vitesse du mobile, déjà
       dessiné quand il est affiché */
    if (sim.ended || !sim.showVecVit || vecDisplayMode === 'composantes') {
        _drawVecArrow(ctx, g.x, g.y, d.dx, d.dy, COL_VEC_VIT, '', 1);
        _reserveArrow(g.x, g.y, d.dx, d.dy, 1);
    }

    var actif = _prise ? _prise.type : _priseVisee;
    if (g.tete) {
        ctx.fillStyle = COL_VEC_VIT;
        ctx.globalAlpha = actif === 'v0' ? 0.32 : 0.16;
        ctx.beginPath();
        ctx.arc(g.x + g.ux * g.tete, g.y + g.uy * g.tete, 15 * f, 0, 2 * Math.PI);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
    if (g.poignee) {
        var hx = g.x + g.ux * g.poignee, hy = g.y + g.uy * g.poignee;
        ctx.fillStyle = '#fff';
        ctx.lineWidth = _axisLW(3);
        ctx.beginPath();
        ctx.arc(hx, hy, (actif === 'alpha' ? 9.5 : 7.5) * f, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
        _reserveScenery(hx - 10 * f, hy - 10 * f, 20 * f, 20 * f, INK_ARROW);
    }
    ctx.restore();

    if (!_prise || _prise.type !== 'v0') {
        _labelSrc = 'prises';
        _queueForceName(ctx, g.x + d.dx * 0.75, g.y + d.dy * 0.75, 'v0', COL_VEC_VIT, 1,
            ['upper-left', 'above', 'left', 'right', 'lower-right', 'below', 'upper-right', 'lower-left']);
    }
    _drawAlpha(ctx, g, rayon, f);
    _drawValeurPrise(ctx, g);
}

/* Le ballon est à l'arrivée : un ballon pâle marque le départ, et se saisit */
function _drawBallonDepart(ctx, p) {
    var r = _ballRadius();
    ctx.save();
    ctx.globalAlpha = (_prise ? _prise.type : _priseVisee) === 'pos' ? 0.8 : 0.5;
    if (_ballonImg.complete && _ballonImg.naturalWidth > 0) ctx.drawImage(_ballonImg, p.cx - r, p.cy - r, 2 * r, 2 * r);
    ctx.beginPath();
    ctx.arc(p.cx, p.cy, r, 0, 2 * Math.PI);
    ctx.strokeStyle = _currentRunColor;
    ctx.lineWidth   = _axisLW(1.8);
    ctx.stroke();
    ctx.restore();
}

function _texteScene(ctx, txt, x, y, taille, police, couleur) {
    ctx.font        = 'bold ' + taille + 'px ' + police;
    ctx.lineJoin    = 'round';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = _axisLW(4);
    ctx.strokeText(txt, x, y);
    ctx.fillStyle   = couleur;
    ctx.fillText(txt, x, y);
    return ctx.measureText(txt).width;
}

/* « α » près de l'arc ; « α = 45° » pendant qu'on le règle */
function _drawAlpha(ctx, g, rayon, f) {
    var regle = _prise && _prise.type === 'alpha';
    var angle = Math.atan2(g.uy, g.ux), petit = Math.abs(angle) < 0.35;
    if (!regle && Math.abs(angle) < 0.25) return;      /* pas la place dans l'arc */
    var taille = _animFontSize(15, 20, 0.04), r = rayon + 15 * f;
    var x = g.x + r * Math.cos(angle / 2) - 5 * f;
    var y = (regle && petit) ? g.y + (angle > 0 ? -12 : 22) * f : g.y + r * Math.sin(angle / 2) + 6 * f;
    ctx.save();
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'alphabetic';
    var w = _texteScene(ctx, _mathItalicAvailable(ctx) ? '𝛼' : 'α', x, y, taille, VEC_MATH_FONT, COL_VEC_VIT);
    if (regle) {
        w += _texteScene(ctx, ' = ' + fmtSaisie(sim.alpha, 0, 1) + '°', x + w, y, taille * 0.85,
                         '"Segoe UI", Arial, sans-serif', COL_VEC_VIT);
    }
    _reserveScenery(x, y - taille, w, taille * 1.2, INK_ARROW);
    ctx.restore();
}

/* Valeur de v₀, ou de x₀ et h, pendant leur réglage */
function _drawValeurPrise(ctx, g) {
    if (!_prise || !_prise.actif || _prise.type === 'alpha') return;
    var txt, x, y, f = _txtScale(), taille = _animFontSize(14, 17, 0.036);
    if (_prise.type === 'v0') {
        txt = 'v₀ = ' + (sim === simE
            ? fmtSaisie(sim.v0 / Math.pow(10, sim.expV0), 2, 2) + '×10' + _toSup(sim.expV0)
            : fmtSaisie(sim.v0, 0, 2)) + ' m/s';
        var bout = Math.max(g.tete, 0) + 30 * f, u = _prise.g;
        x = g.x + u.ux * bout;
        y = g.y + u.uy * bout - 10 * f;
    } else {
        txt = 'x₀ = ' + fmtSaisie(sim.x0, 1, 2) + ' m' + trad(' ;') + ' h = ' + fmtSaisie(sim.h, 1, 2) + ' m';
        x = g.x;
        y = g.y - 26 * f;
    }
    ctx.save();
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold ' + taille + 'px "Segoe UI", Arial, sans-serif';
    var w = ctx.measureText(txt).width;
    x = _borner(x, w / 2 + 8, Math.max(w / 2 + 8, _animW - w / 2 - 8));
    /* Sous le chronomètre et les commandes si le texte passe dessous */
    y = _borner(y, taille + 8, _animH - 8);
    _zones.forEach(function(z) {
        if (x + w / 2 > z.x && x - w / 2 < z.x + z.w && y > z.y && y - taille < z.y + z.h) y = z.y + z.h + taille + 6;
    });
    _texteScene(ctx, txt, x, y, taille, '"Segoe UI", Arial, sans-serif',
                _prise.type === 'v0' ? COL_VEC_VIT : '#1c2a38');
    _reserveScenery(x - w / 2, y - taille, w, taille * 1.2, INK_ARROW);
    ctx.restore();
}

/* ─────────────────────────────────────────────────
   Gestes — appelés par js/vue.js
───────────────────────────────────────────────── */
/* Type de la prise la plus proche du point (px, py), ou null */
function _priseSous(px, py, auDoigt) {
    var g = _prises, s = _simActive(), f = _txtScale(), mieux = null, rapport = 1;
    if (!g || !_prisesVisibles(s)) return null;
    function essai(type, x, y, r) {
        var q = Math.hypot(px - x, py - y) / (auDoigt ? Math.max(24, r * 1.4) : r);
        if (q < rapport) { rapport = q; mieux = type; }
    }
    if (g.poignee) essai('alpha', g.x + g.ux * g.poignee, g.y + g.uy * g.poignee, 14 * f);
    if (g.tete)    essai('v0',    g.x + g.ux * g.tete,    g.y + g.uy * g.tete,    17 * f);
    if (s === sim) essai('pos', g.x, g.y, _ballRadius() + 3);
    return mieux;
}

/* Survol sans appui : curseur, et prise mise en valeur. Le survol des points de
   la trajectoire cède la place avant le lancement, sauf pour lire ou épingler le
   point de départ ; une fois la simulation finie, ses points restent lisibles. */
function survolerPrise(px, py) {
    _priseVisee = _priseSous(px, py);
    _animCanvas.classList.toggle('prise', _priseVisee !== null);
    _epingleVisee = _epingleSous(px, py);
    _animCanvas.classList.toggle('sur-epingle', _epingleVisee !== null && !_priseVisee);
    if (_epingleVisee) oublierSurvol();   /* sa fiche dit déjà tout */
    if (_priseVisee && !_simActive().ended && !_pinModeActive && !(_priseVisee === 'pos' && _simActive().hoverShowCoords)) oublierSurvol();
}

/* Vrai si l'appui saisit une prise : la vue ne bougera pas */
function saisirPrise(p, auDoigt) {
    var type = _priseSous(p.x, p.y, auDoigt);
    if (!type) return false;
    _prise = { type: type, s: _simActive(), depart: p, actif: false };
    return true;
}

function bougerPrise(p) {
    var d = _prise, s = d.s, g;
    /* Lancée, ou onglet changé, pendant le geste : il s'arrête là */
    if (s !== _simActive() || !_prisesVisibles(s)) { lacherPrise(); return; }
    if (!d.actif) {
        if (Math.hypot(p.x - d.depart.x, p.y - d.depart.y) < SEUIL_GLISSER || !_prises) return;
        d.actif = true;
        g = d.g = _prises;
        s.vueCible = null;      /* le cadrage attend le relâchement */
        fermerEpingle();
        oublierSurvol();
        /* Écart entre le doigt et ce qu'il tient, conservé pendant le geste */
        if (d.type === 'v0') d.ecart = (p.x - g.x) * g.ux + (p.y - g.y) * g.uy - g.l;
        else {
            d.dx = p.x - g.x - (d.type === 'alpha' ? g.ux * g.poignee : 0);
            d.dy = p.y - g.y - (d.type === 'alpha' ? g.uy * g.poignee : 0);
        }
    }
    g = d.g;
    var elec = (s === simE), v;

    if (d.type === 'v0') {
        v = ((p.x - g.x) * g.ux + (p.y - g.y) * g.uy - d.ecart) / g.ech;
        if (elec) {
            v = _borner(Math.round(v / Math.pow(10, s.expV0) * 20) / 20, 0, 9.99);
            if (Math.abs(v * Math.pow(10, s.expV0) - s.v0) < 1) return;
            _setSl('sl-e-v0', v);
            onChangeEV0();
        } else {
            v = _borner(Math.round(v), 0, 40);
            if (v !== s.v0) onSliderV0(v);
        }

    } else if (d.type === 'alpha') {
        /* Direction à l'écran → direction réelle : les axes du repère adapté
           n'ont pas la même échelle */
        var x = (p.x - d.dx - g.x) / s.scaleX, y = -(p.y - d.dy - g.y) / s.scaleY;
        if (Math.hypot(p.x - d.dx - g.x, p.y - d.dy - g.y) < 6) return;
        v = Math.round(Math.atan2(y, x) * 180 / Math.PI);
        if (elec) v = _borner(v, -45, 45);
        /* Côté gauche : la verticale la plus proche, si elle est permise */
        else v = (v < -90 && alphaMin() === 0) ? 90 : _borner(v, alphaMin(), 90);
        if (v !== s.alpha) { if (elec) onSliderEAlpha(v); else onSliderAlpha(v); }

    } else {
        var px = p.x - d.dx, bas = _animH - (p.y - d.dy);
        if (Math.abs(px - s.originX) < AIMANT_AXE_Y) px = s.originX;
        reglerPosition(_borner(Math.round((px - s.originX) / s.scaleX * 10) / 10, -20, 20),
                       _borner(Math.round((bas - s.originY) / s.scaleY * 10) / 10, 0, 20));
    }
}

function lacherPrise() {
    var d = _prise;
    _prise = null;
    if (!d || !d.actif) return;
    if (d.s === simE) _echellesVecteursE();
    cadrerVue(d.s);
}

/* ══════════════════════════════════════════════════
   TRAJECTOIRE FANTÔME
   ──────────────────────────────────────────────────
   Changer un réglage, ou RAZ, après un lancement laisse en pâle la trajectoire
   parcourue. Elle reste, même pendant et après le lancement suivant, jusqu'à ce
   qu'une autre prenne sa place. s.fantome : { pts, couleur }, ou null.
══════════════════════════════════════════════════ */
/* À appeler avant la remise à zéro du trajet */
function garderFantome(s) {
    if (s.t > 0 && s.trajPoints.length > 1) {
        s.fantome = { pts:     s.trajPoints.concat({ x: s.x, y: s.y, t: s.t }),
                      couleur: s === simE ? _currentRunColorE : _currentRunColor };
    }
}

/* À appeler avant une remise à zéro qui ne doit pas laisser de fantôme */
function oublierTrajet(s) {
    s.fantome = null;
    s.t = 0;
}

/* Le fantôme reste dans le cadre, pour pouvoir comparer */
function _elargirAuFantome(s) {
    if (!s.fantome) return;
    s.fantome.pts.forEach(function(p) {
        if (s === simE) {
            s.yMax  = Math.max(s.yMax,  Math.abs(p.y));
            s.yTraj = Math.max(s.yTraj, Math.abs(p.y));
        } else {
            s.xMin = Math.min(s.xMin, p.x);
            s.yMax = Math.max(s.yMax, p.y);
        }
        s.xMax = Math.max(s.xMax, p.x);
    });
}

function _drawFantome(ctx) {
    if (!sim.fantome || _replaySessionActive) return;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = sim.fantome.couleur;
    ctx.lineWidth   = _axisLW(2.5);
    ctx.lineJoin    = 'round';
    ctx.setLineDash([_axisLW(7), _axisLW(6)]);
    _tracerTrajet(ctx, sim.fantome.pts);
    ctx.restore();
}

/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* outils-graphe.js — vue, réticule et tangentes des graphes, dans les deux onglets

   Gestes : glisser déplace la vue, la molette et deux doigts zooment.
   Outils, un seul à la fois (_outilGraphe) :
     'zoom'      encadrer une zone
     'reticule'  coordonnées sous le curseur
     'tangente'  un clic sur une courbe fixe sa tangente, avec sa pente
   Sans outil, le survol lit le point de courbe le plus proche.

   Portés par la simulation (s = sim ou simE) :
     s.vuesGraphe[slot] = { cle, xMin, xMax, yMin, yMax }, absent pour la vue d'ensemble
     s.histGraphe       = vues d'avant chaque zoom, pour revenir en arrière
     s.tangentes        = [{ cle, nom, run, p }], run : id, null pour la course en cours */

var _outilGraphe    = null;
var _gHoverPos      = null;   // pointeur, en px du canvas des graphes
var _gZone          = null;   // rectangle de zoom en cours : { slot, x0, y0, x1, y1 }
var _croixTangentes = [];     // croix de fermeture dessinées : { tg, x, y, r }

/* ─────────────────────────────────────────────────
   Vue
───────────────────────────────────────────────── */
/* Vue choisie par l'utilisateur ; elle ne vaut que pour la grandeur affichée */
function _vueGraphe(s, slot, cle) {
    var v = s.vuesGraphe[slot];
    return v && v.cle === cle ? v : null;
}

function _bornesDe(g) { return { cle: g.cle, xMin: g.xMin, xMax: g.xMax, yMin: g.yMin, yMax: g.yMax }; }

/* Étendue : de 1/500 à 4 fois la vue d'ensemble, dont le centre ne sort pas */
function _poserVueGraphe(g, v) {
    function axe(min, max, pMin, pMax) {
        var l = _borner(max - min, (pMax - pMin) / 500, (pMax - pMin) * 4) / 2;
        var c = _borner((min + max) / 2, pMin, pMax);
        return [c - l, c + l];
    }
    var x = axe(v.xMin, v.xMax, g.plein.xMin, g.plein.xMax);
    var y = axe(v.yMin, v.yMax, g.plein.yMin, g.plein.yMax);
    _simActive().vuesGraphe[g.slot] = { cle: g.cle, xMin: x[0], xMax: x[1], yMin: y[0], yMax: y[1] };
}

/* Zoome la vue v du graphe g d'un facteur k, autour du point (px, py) */
function _zoomerGraphe(g, v, k, px, py) {
    function facteurMax(l, L)  { return l / (L / 500); }
    function facteurMin(l, L)  { return l / (L * 4); }
    var lx = v.xMax - v.xMin, ly = v.yMax - v.yMin;
    var Lx = g.plein.xMax - g.plein.xMin, Ly = g.plein.yMax - g.plein.yMin;
    k = _borner(k, Math.max(facteurMin(lx, Lx), facteurMin(ly, Ly)), Math.min(facteurMax(lx, Lx), facteurMax(ly, Ly)));
    var x = v.xMin + (px - g.ml) / g.w * lx, y = v.yMax - (py - g.mt) / g.h * ly;
    _poserVueGraphe(g, { xMin: x + (v.xMin - x) / k, xMax: x + (v.xMax - x) / k,
                         yMin: y + (v.yMin - y) / k, yMax: y + (v.yMax - y) / k });
}

function _memoriserVue(g) {
    var s = _simActive();
    s.histGraphe.push({ slot: g.slot, cle: g.cle, vue: _vueGraphe(s, g.slot, g.cle) });
    majOutilsGraphe();
}

/* Retour à la vue d'avant le dernier zoom, parmi les graphes encore affichés */
function vuePrecedenteGraphe() {
    var s = _simActive(), h;
    while ((h = s.histGraphe.pop())) {
        if (_gPanneaux.some(function(g) { return g.slot === h.slot && g.cle === h.cle; })) {
            s.vuesGraphe[h.slot] = h.vue;
            break;
        }
    }
    majOutilsGraphe();
}

function oublierVuesGraphe(s) {
    s.vuesGraphe = {};
    s.histGraphe = [];
    majOutilsGraphe();
}

/* ─────────────────────────────────────────────────
   Bouton « Outils », commun aux graphes affichés : un outil agit sur le graphe où
   l'on clique. Le bouton porte le nom de l'outil actif, et une croix pour le quitter.
───────────────────────────────────────────────── */
var _OUTILS_GRAPHE = {
    tangente: { signe: '╱', nom: trad('Tangente'),  aide: trad('Cliquer sur une courbe') },
    reticule: { signe: '+', nom: trad('Réticule'),  aide: trad('Lire des coordonnées') },
    zoom:     { signe: '🔍', nom: trad('Zoom'),     aide: trad('Encadrer une zone') }
};

function _makeOutils() {
    var grp = document.createElement('span'), b = document.createElement('button'), x = document.createElement('button');
    grp.id = 'graph-outils';
    b.type = x.type = 'button';
    b.id = 'btn-graphe-outils';
    b.className = x.className = 'graph-mode-btn';
    b.setAttribute('aria-expanded', 'false');
    b.onclick = function() { if (!fermerMenuOutils()) _ouvrirMenuOutils(); };
    x.id = 'btn-graphe-quitter';
    x.textContent = '✕';
    x.title = trad("Quitter l'outil (Échap)");
    x.setAttribute('aria-label', x.title);
    x.onclick = quitterOutilGraphe;
    grp.appendChild(b);
    grp.appendChild(x);
    return grp;
}

/* Le menu est posé sur la page : la zone des graphes, trop basse, le couperait */
function _ouvrirMenuOutils() {
    var bouton = document.getElementById('btn-graphe-outils'), m = document.createElement('div');
    m.id = 'menu-outils';
    function ligne(id, signe, nom, aide, action) {
        var b = document.createElement('button'), s = document.createElement('span'), t = document.createElement('span');
        b.type = 'button';
        b.id = id;
        s.className = 'signe';
        s.textContent = signe;
        t.textContent = nom;
        b.appendChild(s);
        b.appendChild(t);
        if (aide) {
            var a = document.createElement('small');
            a.textContent = aide;
            t.appendChild(a);
        }
        b.onclick = action;
        m.appendChild(b);
    }
    Object.keys(_OUTILS_GRAPHE).forEach(function(o) {
        var d = _OUTILS_GRAPHE[o];
        ligne('btn-graphe-' + o, d.signe, d.nom, d.aide, function() {
            fermerMenuOutils();
            choisirOutilGraphe(o);
        });
    });
    /* Reste ouvert : on peut revenir de plusieurs zooms de suite */
    ligne('btn-graphe-prec', '←', trad('Vue précédente'), '', vuePrecedenteGraphe);
    document.body.appendChild(m);

    _placerMenu(m, bouton);
    majOutilsGraphe();
}

/* Sous le bouton, ou au-dessus s'il n'y a pas la place */
function _placerMenu(m, bouton) {
    var r = bouton.getBoundingClientRect(), h = m.offsetHeight;
    m.style.left = Math.max(4, Math.min(r.left, window.innerWidth - m.offsetWidth - 4)) + 'px';
    m.style.top  = (r.bottom + 4 + h <= window.innerHeight ? r.bottom + 4 : Math.max(4, r.top - 4 - h)) + 'px';
    bouton.setAttribute('aria-expanded', 'true');
}

/* Menu des outils, ou réglages des énergies sur petit écran. Vrai s'il y en avait
   un à fermer. */
function fermerMenuOutils() {
    var m = document.getElementById('menu-outils') || document.querySelector('.graph-energies.ouvert');
    if (!m) return false;
    if (m.id) m.remove(); else m.classList.remove('ouvert');
    document.querySelectorAll('#graph-ctrl [aria-expanded="true"]').forEach(function(b) {
        b.setAttribute('aria-expanded', 'false');
    });
    return true;
}

document.addEventListener('pointerdown', function(e) {
    if (!e.target.closest || !e.target.closest('#menu-outils, #btn-graphe-outils, .graph-energies-grp')) fermerMenuOutils();
}, true);

/* Choisir à nouveau l'outil actif le quitte */
function choisirOutilGraphe(outil) {
    _outilGraphe = (_outilGraphe === outil) ? null : outil;
    _gZone = null;
    majOutilsGraphe();
}

/* Vrai si un outil était actif */
function quitterOutilGraphe() {
    if (!_outilGraphe) return false;
    choisirOutilGraphe(_outilGraphe);
    return true;
}

function majOutilsGraphe() {
    var b = document.getElementById('btn-graphe-outils');
    if (b) {
        var o = _OUTILS_GRAPHE[_outilGraphe] || { signe: '🛠', nom: trad('Outils') };
        _libelle(b, o.signe, o.nom);
        b.appendChild(document.createTextNode(' ▾'));
        b.title = o.nom;
        b.classList.toggle('active', !!_outilGraphe);
        document.getElementById('btn-graphe-quitter').hidden = !_outilGraphe;
    }
    Object.keys(_OUTILS_GRAPHE).forEach(function(o) {
        var l = document.getElementById('btn-graphe-' + o);
        if (l) { l.classList.toggle('active', _outilGraphe === o); l.setAttribute('aria-pressed', String(_outilGraphe === o)); }
    });
    var prec = document.getElementById('btn-graphe-prec');
    if (prec) prec.disabled = _simActive().histGraphe.length === 0;
    if (_gCanvas) _curseurGraphe();
}

/* ─────────────────────────────────────────────────
   Points des courbes
───────────────────────────────────────────────── */
/* État à l'instant t, peu après le point enregistré p : l'accélération n'a pas
   le temps de changer entre deux points. */
function _etatApres(p, t) {
    var d = t - p.t;
    return { t: t, mass: p.mass, ax: p.ax, ay: p.ay,
             x: p.x + p.vx * d + p.ax * d * d / 2, y: p.y + p.vy * d + p.ay * d * d / 2,
             vx: p.vx + p.ax * d, vy: p.vy + p.ay * d };
}

/* Point visible le plus proche de (mx, my), à moins de dMax px : { serie, p, x, y } */
function _pointProche(g, mx, my, dMax) {
    var best = null;
    function essai(s, p) {
        var x = g.toGX(s.x(p)), y = g.toGY(s.y(p)), d = Math.hypot(x - mx, y - my);
        if (d < dMax && _dansTrace(g, x, y)) { dMax = d; best = { serie: s, p: p, x: x, y: y }; }
    }
    g.series.forEach(function(s) {
        if (!s.courbe) { (s.croix || []).forEach(function(p) { essai(s, p); }); return; }
        var pts = s.courbe, x0, y0;
        for (var i = 0; i < pts.length; i++) {
            var x1 = g.toGX(s.x(pts[i])), y1 = g.toGY(s.y(pts[i]));
            if (i > 0 && !pts[i].saut) {
                /* Projection du pointeur sur le segment tracé */
                var dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
                var u  = l2 ? _borner(((mx - x0) * dx + (my - y0) * dy) / l2, 0, 1) : 0;
                if (Math.hypot(x0 + u * dx - mx, y0 + u * dy - my) < dMax + 2) {
                    essai(s, _etatApres(pts[i - 1], pts[i - 1].t + u * (pts[i].t - pts[i - 1].t)));
                }
            }
            x0 = x1; y0 = y1;
        }
    });
    return best;
}

/* ─────────────────────────────────────────────────
   Pentes — dérivées exactes, lues sur l'état du mobile
   r : réglages de la simulation (masse, frottements…)
   Renvoie { dx, dy } : la direction de la tangente, en unités SI.
───────────────────────────────────────────────── */
function _penteDe(grandeur, p, r) {
    var k = r.useFriction ? sim.k : 0, m = r.mass;
    var pEc = m * (p.vx * p.ax + p.vy * p.ay);                          /* dEc/dt = m v·a */
    switch (grandeur) {
        case 'x(t)':  return { dx: 1, dy: p.vx };
        case 'y(t)':  return { dx: 1, dy: p.vy };
        case 'vx(t)': return { dx: 1, dy: p.ax };
        case 'vy(t)': return { dx: 1, dy: p.ay };
        case 'v(t)':                                                    /* dv/dt = v·a / v */
            var v = Math.hypot(p.vx, p.vy);
            return { dx: 1, dy: v ? pEc / m / v : Math.hypot(p.ax, p.ay) };
        case 'ax(t)': return { dx: 1, dy: k ? -k / m * p.ax : 0 };      /* ma = F − kv */
        case 'ay(t)': return { dx: 1, dy: k ? -k / m * p.ay : 0 };
        case 'ec(t)':
        case 'ec':    return { dx: 1, dy: pEc };
        case 'epp':   return { dx: 1, dy: m * r.g * p.vy };
        case 'em':    return { dx: 1, dy: r.windForce * p.vx - k * (p.vx * p.vx + p.vy * p.vy) };
    }
    /* y(x) : le long de la vitesse, ou de l'accélération au départ sans vitesse */
    return (p.vx || p.vy) ? { dx: p.vx, dy: p.vy } : { dx: p.ax, dy: p.ay };
}

var _UNITES_PENTE = { 'm': 'm/s', 'm/s': 'm/s²', 'm/s²': 'm/s³', 'J': 'J/s' };

function _textePente(g, s, d) {
    if (g.cle === 'y(x)' && Math.abs(d.dx) <= 1e-9 * Math.abs(d.dy)) return trad('Tangente verticale');
    var v = d.dy / d.dx, unite = g.cle === 'y(x)' ? '' : ' ' + _UNITES_PENTE[s.unite];
    return trad('Pente : {a}', { a: _signe(v, _ecrireCS(v)) + unite });
}

/* ─────────────────────────────────────────────────
   Dessin — appelé par graph.js, sim étant la simulation affichée
───────────────────────────────────────────────── */
function _tracerOutils(ctx, g) {
    if (g.slot === 1) _croixTangentes = [];
    var boites = [], fixes = [];

    sim.tangentes.forEach(function(tg) {
        if (tg.cle !== g.cle) return;
        var s = g.series.find(function(e) { return e.nom === tg.nom && (e.run ? e.run.id : null) === tg.run; });
        var fin = _replaySessionActive ? _replayT : tg.run === null ? sim.t : Infinity;
        if (!s || tg.p.t > fin + 1e-15) return;      /* masquée, ou pas encore vécue */
        var pt = { serie: s, p: tg.p, x: g.toGX(s.x(tg.p)), y: g.toGY(s.y(tg.p)) };
        fixes.push(pt);
        _tracerTangente(ctx, g, pt);
        if (_dansTrace(g, pt.x, pt.y)) _etiquettePoint(ctx, g, pt, true, boites, tg);
    });

    var h = _gHoverPos && { x: _gHoverPos.x - g.ox, y: _gHoverPos.y };
    if (_gZone && _gZone.slot === g.slot) _tracerZone(ctx);
    if (!h || _gesteGraphe || !_dansTrace(g, h.x, h.y) || _croixSous(_gHoverPos)) return;

    if (_outilGraphe === 'reticule') {
        _tracerReticule(ctx, g, h, boites);
    } else if (_outilGraphe !== 'zoom') {
        var tan = (_outilGraphe === 'tangente'), pr = _pointProche(g, h.x, h.y, tan ? 45 : Infinity);
        if (!pr) return;
        var q = pr.p, run = pr.serie.run;
        _gSurvol = { x: q.x, y: q.y, vx: q.vx, vy: q.vy, ax: q.ax, ay: q.ay, t: q.t,
                     color: run ? run.color : _currentRunColor, runId: run ? run.id : null };
        /* Déjà fixée ici : pas d'aperçu par-dessus */
        if (tan && fixes.some(function(f) { return f.serie === pr.serie && Math.hypot(f.x - pr.x, f.y - pr.y) < 10; })) return;
        if (tan) _tracerTangente(ctx, g, pr); else _projeterPoint(ctx, g, pr.x, pr.y, 0.45);
        _etiquettePoint(ctx, g, pr, tan, boites, null);
    }
}

function _tracerTangente(ctx, g, pt) {
    var d  = pt.serie.pente(pt.p);
    /* Direction à l'écran, puis longueur fixe : une forte pente reste lisible */
    var dx = d.dx * (_graphTimeNs && g.cle !== 'y(x)' ? 1e9 : 1) * g.w / (g.xMax - g.xMin);
    var dy = -d.dy * g.h / (g.yMax - g.yMin);
    var l  = Math.max(50, Math.min(g.w, g.h) * 0.35) / (Math.hypot(dx, dy) || 1);
    ctx.save();
    _couperAuCadre(ctx, g);
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth   = 2.2;
    ctx.setLineDash([9, 5]);
    ctx.beginPath();
    ctx.moveTo(pt.x - dx * l, pt.y - dy * l);
    ctx.lineTo(pt.x + dx * l, pt.y + dy * l);
    ctx.stroke();
    ctx.restore();
}

/* Coordonnées du point, et pente de la tangente. tg : tangente fixée, dont
   l'étiquette porte une croix de fermeture. */
function _etiquettePoint(ctx, g, pt, pente, boites, tg) {
    var s = pt.serie;
    var lignes = [g.xl.name + ' = ' + _fmtTick(s.x(pt.p), g.stepX / 10) + ' ' + g.xl.unit +
                  trad(' ;') + ' ' + s.nom + ' = ' + g.fmtY(s.y(pt.p), g.stepY / 10) + ' ' + s.unite];
    if (pente) lignes.push(_textePente(g, s, s.pente(pt.p)));
    ctx.save();
    ctx.fillStyle   = s.couleur;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth   = 1.5;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.restore();
    _etiquette(ctx, g, lignes, pt.x, pt.y, s.couleur, boites, tg);
}

/* Boîte de texte près de (px, py), là où elle recouvre le moins de courbe */
function _etiquette(ctx, g, lignes, px, py, couleur, boites, tg) {
    var fs = _gFontTick, PAD = 5, lh = Math.round(fs * 1.35), croix = tg ? fs * 1.2 : 0;
    function largeur() {
        return Math.max.apply(null, lignes.map(function(l) {
            return _measureSubText(ctx, l, fs, _gTooltipFont);
        })) + 2 * PAD + croix;
    }
    var w = largeur();
    /* Graphe étroit : une coordonnée par ligne */
    if (w > g.w - 4) {
        lignes = lignes.join('\n').split(trad(' ;') + ' ').join('\n').split('\n');
        w = largeur();
    }
    var h = lignes.length * lh + 2 * PAD - 2;

    var best = null;
    [12, 36, 70].forEach(function(d) {
        [[1, -1], [-1, -1], [1, 1], [-1, 1]].forEach(function(c) {
            var x = _borner(c[0] > 0 ? px + d : px - d - w, g.ml + 2, Math.max(g.ml + 2, g.ml + g.w - w - 2));
            var y = _borner(c[1] < 0 ? py - d - h : py + d, g.mt + 2, Math.max(g.mt + 2, g.mt + g.h - h - 2));
            var gene = d / 10 + _courbesSous(g, x, y, w, h);
            if (px > x - 4 && px < x + w + 4 && py > y - 4 && py < y + h + 4) gene += 500;
            boites.forEach(function(b) {
                if (x < b.x + b.w + 4 && x + w + 4 > b.x && y < b.y + b.h + 4 && y + h + 4 > b.y) gene += 1000;
            });
            if (!best || gene < best.gene) best = { x: x, y: y, w: w, h: h, gene: gene };
        });
    });
    boites.push(best);

    ctx.save();
    ctx.fillStyle   = 'rgba(44,62,80,0.9)';
    ctx.strokeStyle = couleur;
    ctx.lineWidth   = 2;
    ctx.beginPath(); ctx.rect(best.x, best.y, w, h); ctx.fill(); ctx.stroke();
    ctx.fillStyle    = '#fff';
    ctx.textBaseline = 'top';
    lignes.forEach(function(l, i) {
        _drawSubText(ctx, l, best.x + PAD, best.y + PAD + i * lh, fs, _gTooltipFont);
    });
    if (tg) {
        var z = { tg: tg, x: best.x + w - croix / 2 - 2, y: best.y + PAD + fs / 2, r: Math.max(11, fs * 0.8) };
        var c = { tg: tg, x: z.x + g.ox, y: z.y, r: z.r };
        _croixTangentes.push(c);
        if (_croixSous(_gHoverPos) === tg) {
            ctx.fillStyle = 'rgba(220,60,60,0.9)';
            ctx.beginPath(); ctx.arc(z.x, z.y, fs * 0.6, 0, 2 * Math.PI); ctx.fill();
        }
        ctx.fillStyle    = '#fff';
        ctx.font         = 'bold ' + Math.round(fs * 0.85) + 'px sans-serif';
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✕', z.x, z.y);
    }
    ctx.restore();
}

/* Nombre de points de courbe dans une boîte */
function _courbesSous(g, x, y, w, h) {
    var n = 0;
    g.series.forEach(function(s) {
        var pts = s.courbe || s.croix || [], pas = Math.max(1, Math.floor(pts.length / 120));
        for (var i = 0; i < pts.length; i += pas) {
            var px = g.toGX(s.x(pts[i])), py = g.toGY(s.y(pts[i]));
            if (px > x - 4 && px < x + w + 4 && py > y - 4 && py < y + h + 4) n++;
        }
    });
    return n;
}

function _tracerReticule(ctx, g, h, boites) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(44,62,80,0.55)';
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(h.x, g.mt); ctx.lineTo(h.x, g.mt + g.h);
    ctx.moveTo(g.ml, h.y); ctx.lineTo(g.ml + g.w, h.y);
    ctx.stroke();
    ctx.restore();
    var x = g.xMin + (h.x - g.ml) / g.w * (g.xMax - g.xMin);
    var y = g.yMax - (h.y - g.mt) / g.h * (g.yMax - g.yMin);
    _etiquette(ctx, g, [g.xl.name + ' = ' + _fmtTick(x, g.stepX / 10) + ' ' + g.xl.unit,
                        g.yl.name + ' = ' + g.fmtY(y, g.stepY / 10) + ' ' + g.yl.unit],
               h.x, h.y, '#2c3e50', boites, null);
}

function _tracerZone(ctx) {
    var x = Math.min(_gZone.x0, _gZone.x1), y = Math.min(_gZone.y0, _gZone.y1);
    var w = Math.abs(_gZone.x1 - _gZone.x0), h = Math.abs(_gZone.y1 - _gZone.y0);
    ctx.save();
    ctx.strokeStyle = '#2a6aaa';
    ctx.lineWidth   = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.fillStyle = 'rgba(42,106,170,0.08)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
}

/* ─────────────────────────────────────────────────
   Tangentes fixées : elles suivent leur simulation
───────────────────────────────────────────────── */
function _croixSous(p) {
    var c = p && _croixTangentes.find(function(z) { return Math.hypot(p.x - z.x, p.y - z.y) < z.r; });
    return c ? c.tg : null;
}

/* run : id d'une simulation, null pour celle en cours */
function oublierTangentes(s, run) {
    s.tangentes = s.tangentes.filter(function(t) { return t.run !== run; });
}

/* La simulation en cours vient d'être sauvegardée */
function confierTangentes(s, run) {
    s.tangentes.forEach(function(t) { if (t.run === null) t.run = run; });
}

/* ─────────────────────────────────────────────────
   Gestes
───────────────────────────────────────────────── */
var _gesteGraphe = null;   // { type: 'vue' | 'zone' | 'pince', g, vue, … } une fois commencé

function _panneauSous(p) {
    return _gPanneaux.find(function(g) { return _dansTrace(g, p.x - g.ox, p.y); }) || null;
}

function _curseurGraphe() {
    var c = 'default';
    if (_gesteGraphe) c = _gesteGraphe.type === 'zone' ? 'crosshair' : 'grabbing';
    else if (_croixSous(_gHoverPos)) c = 'pointer';
    else if (_gHoverPos && _panneauSous(_gHoverPos)) c = _outilGraphe ? 'crosshair' : 'grab';
    _gCanvas.style.cursor = c;
}

function initOutilsGraphe(c) {
    var pts = {}, appui = null, glisse = false;

    function pos(e) {
        var r = c.getBoundingClientRect();
        return { x: (e.clientX - r.left) * (c.clientWidth / r.width), y: (e.clientY - r.top) * (c.clientHeight / r.height) };
    }
    function doigts() {
        var p = Object.keys(pts).map(function(k) { return pts[k]; });
        return { d: Math.max(20, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)),
                 x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 };
    }

    c.addEventListener('pointerdown', function(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        var p = pos(e), n;
        _gHoverPos = p;
        pts[e.pointerId] = p;
        c.setPointerCapture(e.pointerId);
        n = Object.keys(pts).length;
        if (n === 1) {
            var g = _panneauSous(p);
            appui  = g && { type: _outilGraphe === 'zoom' ? 'zone' : 'vue', g: g, vue: _bornesDe(g), x: p.x, y: p.y };
            glisse = false;
        } else if (n === 2 && appui) {
            var m = doigts();
            _gZone = null;
            _gesteGraphe = { type: 'pince', g: appui.g, vue: _bornesDe(_panneauDe(appui.g)), d: m.d, x: m.x, y: m.y };
            glisse = true;
        }
    });

    /* Le même graphe, tel qu'il est dessiné maintenant */
    function _panneauDe(g) {
        return _gPanneaux.find(function(q) { return q.slot === g.slot; }) || g;
    }

    c.addEventListener('pointermove', function(e) {
        var p = _gHoverPos = pos(e), q = _gesteGraphe, m;
        if (!pts[e.pointerId]) { _curseurGraphe(); return; }
        pts[e.pointerId] = p;
        if (!q && appui && Math.hypot(p.x - appui.x, p.y - appui.y) >= SEUIL_GLISSER) {
            q = _gesteGraphe = appui;
            glisse = true;
        }
        if (!q) return;
        var g = q.g, v = q.vue;
        if (q.type === 'zone') {
            _gZone = { slot: g.slot,
                       x0: _borner(q.x - g.ox, g.ml, g.ml + g.w), y0: _borner(q.y, g.mt, g.mt + g.h),
                       x1: _borner(p.x - g.ox, g.ml, g.ml + g.w), y1: _borner(p.y, g.mt, g.mt + g.h) };
        } else {
            /* Déplacement depuis le début du geste, puis écartement des doigts */
            if (q.type === 'pince') {
                if (Object.keys(pts).length < 2) return;
                m = doigts();
            } else m = p;
            var dx = (m.x - q.x) / g.w * (v.xMax - v.xMin), dy = (m.y - q.y) / g.h * (v.yMax - v.yMin);
            var vue = { xMin: v.xMin - dx, xMax: v.xMax - dx, yMin: v.yMin + dy, yMax: v.yMax + dy };
            if (q.type === 'pince') _zoomerGraphe(g, vue, m.d / q.d, m.x - g.ox, m.y);
            else _poserVueGraphe(g, vue);
        }
        _curseurGraphe();
    });

    function fin(e) {
        if (!pts[e.pointerId]) return;
        delete pts[e.pointerId];
        var z = _gZone, q = _gesteGraphe;
        if (z && q && e.type === 'pointerup' && Math.abs(z.x1 - z.x0) > 8 && Math.abs(z.y1 - z.y0) > 8) {
            var g = q.g, v = q.vue;
            _memoriserVue(g);
            _poserVueGraphe(g, {
                xMin: v.xMin + (Math.min(z.x0, z.x1) - g.ml) / g.w * (v.xMax - v.xMin),
                xMax: v.xMin + (Math.max(z.x0, z.x1) - g.ml) / g.w * (v.xMax - v.xMin),
                yMin: v.yMax - (Math.max(z.y0, z.y1) - g.mt) / g.h * (v.yMax - v.yMin),
                yMax: v.yMax - (Math.min(z.y0, z.y1) - g.mt) / g.h * (v.yMax - v.yMin)
            });
        }
        _gZone = null;
        _gesteGraphe = null;
        appui = null;
        _curseurGraphe();
    }
    c.addEventListener('pointerup', fin);
    c.addEventListener('pointercancel', fin);
    c.addEventListener('pointerleave', function() { _gHoverPos = null; });

    c.addEventListener('click', function(e) {
        if (glisse) { glisse = false; return; }
        var p = _gHoverPos = pos(e), s = _simActive(), tg = _croixSous(p), g = _panneauSous(p);
        if (tg) {
            s.tangentes = s.tangentes.filter(function(t) { return t !== tg; });
        } else if (_outilGraphe === 'tangente' && g) {
            var pt = _pointProche(g, p.x - g.ox, p.y, 45);
            if (pt) s.tangentes.push({ cle: g.cle, nom: pt.serie.nom, run: pt.serie.run ? pt.serie.run.id : null, p: pt.p });
        }
    });

    c.addEventListener('wheel', function(e) {
        e.preventDefault();
        var p = pos(e), g = _panneauSous(p);
        if (!g || _gesteGraphe) return;
        var pas = _borner(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120);
        /* Vue la plus récente : plusieurs crans peuvent arriver entre deux images */
        _zoomerGraphe(g, _vueGraphe(_simActive(), g.slot, g.cle) || _bornesDe(g), Math.exp(-pas * 0.0016), p.x - g.ox, p.y);
    }, { passive: false });
}

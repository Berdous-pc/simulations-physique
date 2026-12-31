/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* fiches.js — coordonnées des vecteurs, une petite fiche par point

   Trois sortes de fiches, posées sur la scène en HTML :
     • épingle : date, coordonnées, puis réduire, ⋯ (réglages) et ✕ (retirer).
       Déplaçable ; sa place se compte depuis le point : p.fiche = { dx, dy, libre }.
       p.ficheReduite : il ne reste que la date.
     • mobile en vol ou en rejeu, et point survolé : la fiche les accompagne avec
       un écart constant, choisi d'après toute la trajectoire. Celle du mobile se
       déplace à la main, et l'écart choisi vaut alors pour les deux.

   Tirer le coin d'une fiche l'agrandit, texte compris (p.ficheEchelle) ; les
   fiches suivantes prennent la même taille.

   _drawSnapVectors (draw.js) demande les fiches pendant l'image ; placerFiches
   les pose à la fin, quand le décor est connu, et avant les noms des vecteurs,
   qui les évitent. Une fiche d'épingle ne change de place que si la vue, la taille de la
   scène ou les épingles changent, et jamais si on l'a déplacée à la main. */

var _fichesDemandees = [];
var _fiches          = {};      // clé → { el, w, h, … }
var _ecartsChoisis   = {};      // onglet → { dx, dy } choisi à la main, en vol et au survol
var _ecartsTrajet    = new WeakMap();   // trajectoire → { dx, dy, forme }
var _ficheEchelle    = 1;       // dernière taille choisie, en tirant un coin
var _ficheId         = 0;
var _fichesSig = '', _fichesFait = '', _fichesStable = 0;

var _FICHE_NOMS = { OM: '<mi>OM</mi>', v: '<mi>v</mi>', a: '<mi>a</mi>' };

/* d : { epingle, survol, course (simulation sauvegardée, sinon celle en cours),
         p (px), t, couleur, proj (0, 1 ou 2), lignes } */
function demanderFiche(d) {
    if (d.epingle) {
        if (!d.epingle.idFiche) d.epingle.idFiche = ++_ficheId;
        d.cle = 'e' + d.epingle.idFiche;
    } else d.cle = d.survol ? 'survol' : 'mobile';
    _fichesDemandees.push(d);
}

/* ─────────────────────────────────────────────────
   Contenu
───────────────────────────────────────────────── */
function _ficheHTML(d) {
    var h = '<div class="fiche-tete"><i></i><span class="fiche-val"></span></div>';
    if (d.lignes.length) h += '<div class="fiche-corps">';
    d.lignes.forEach(function(l) {
        if (d.proj) {
            /* Vue projetée : la seule composante qui ait un sens */
            var nom = d.proj === 1 ? l.compX : l.compY;
            h += '<div class="fiche-vec" style="color:' + l.color + '"><b>' +
                 nom.replace(/_(.)/, '<sub>$1</sub>') + ' =</b><span class="fiche-val"></span><span>' + l.unite + '</span></div>';
        } else {
            h += '<div class="fiche-vec" style="color:' + l.color + '"><math><mover>' + _FICHE_NOMS[l.vecName] +
                 '<mo>&#x2192;</mo></mover></math><span class="fiche-col"><span class="fiche-val"></span>' +
                 '<span class="fiche-val"></span></span><span>' + l.unite + '</span></div>';
        }
    });
    if (d.lignes.length) h += '</div>';
    return d.survol ? h : h + '<span class="fiche-coin" title="' + trad('Tirer pour agrandir ou réduire') + '"></span>';
}

/* Lisible du fond de la classe : la taille suit la hauteur de la scène */
function _policeFiche(echelle) { return _animFontSize(16, 30, 0.045) * echelle; }

function _echelleDe(d) { return (d.epingle && d.epingle.ficheEchelle) || _ficheEchelle; }

function _boutonFiche(signe, titre, action) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-icone';
    b.textContent = signe;
    b.title = titre;
    b.setAttribute('aria-label', titre);
    b.onclick = action;
    return b;
}

/* Crée ou met à jour l'élément ; ne remesure que si le contenu a changé */
function _majFiche(d) {
    var f = _fiches[d.cle], taille = Math.round(_policeFiche(_echelleDe(d)) * 10) / 10;
    if (d.epingle && !d.epingle.ficheEchelle) d.epingle.ficheEchelle = _ficheEchelle;
    var forme = [d.proj].concat(d.lignes.map(function(l) { return l.vecName; })).join();
    if (!f) {
        f = _fiches[d.cle] = { el: document.createElement('div') };
        f.el.className = 'fiche' + (d.survol ? ' fiche-survol' : '');
        document.getElementById('fiches').appendChild(f.el);
        if (!d.survol) _rendreDeplacable(f);
    }
    f.d = d;
    if (f.forme !== forme) {
        f.forme = forme;
        f.textes = null;
        f.el.innerHTML = _ficheHTML(d);
        f.vals = f.el.querySelectorAll('.fiche-val');
        if (d.epingle) {
            var tete = f.el.querySelector('.fiche-tete');
            tete.appendChild(f.plier = _boutonFiche('', '', function() {
                f.d.epingle.ficheReduite = !f.d.epingle.ficheReduite;
            }));
            f.plier.classList.add('fiche-plier');
            tete.appendChild(_boutonFiche('⋯', trad('Réglages de l\'épingle'), function() {
                if (_epingleOuverte === f.d.epingle) fermerEpingle(); else ouvrirEpingle(f.d.epingle);
            }));
            tete.appendChild(_boutonFiche('✕', trad('Retirer l\'épingle'), function() { retirerEpingle(f.d.epingle); }));
        }
    }
    var reduite = !!(d.epingle && d.epingle.ficheReduite);
    if (f.taille !== taille || f.reduite !== reduite || !f.textes) {
        f.taille  = taille;
        f.reduite = reduite;
        f.textes  = null;      /* à remesurer */
        f.wMax    = 0;
        f.el.style.minWidth = '';
        f.el.style.fontSize = taille + 'px';
        f.el.classList.toggle('reduite', reduite);
        if (f.plier) {
            f.plier.title = reduite ? trad('Afficher les coordonnées') : trad('Réduire');
            f.plier.setAttribute('aria-label', f.plier.title);
            f.plier.setAttribute('aria-expanded', String(!reduite));
        }
    }
    f.el.querySelector('.fiche-tete i').style.background = d.couleur;

    var elec = (activeTab === 'champ-electrique');
    var textes = ['t = ' + fmt(elec ? d.t * 1e9 : d.t, 2) + (elec ? ' ns' : ' s')];
    d.lignes.forEach(function(l) {
        if (d.proj !== 2) textes.push(l.valX);
        if (d.proj !== 1) textes.push(l.valY);
    });
    if (f.textes && f.textes.join() === textes.join()) return f;
    f.textes = textes;
    textes.forEach(function(t, i) { f.vals[i].textContent = t.replace('-', '−'); });
    f.w = f.el.offsetWidth;
    f.h = f.el.offsetHeight;
    /* Un chiffre de moins ne doit pas faire trembler la fiche */
    if (!d.epingle && f.w !== f.wMax) {
        if (f.w > f.wMax) f.wMax = f.w;
        f.el.style.minWidth = f.wMax + 'px';
        f.w = f.wMax;
    }
    return f;
}

/* ─────────────────────────────────────────────────
   Déplacement à la main, et taille en tirant le coin
───────────────────────────────────────────────── */
function _rendreDeplacable(f) {
    var depart = null, bouge = false;
    f.el.addEventListener('pointerdown', function(e) {
        if (e.button || e.target.closest('button')) return;
        depart = { x: e.clientX - f.x, y: e.clientY - f.y, cx: e.clientX, cy: e.clientY,
                   coin: !!e.target.closest('.fiche-coin'), w: f.w, h: f.h, echelle: _echelleDe(f.d) };
        bouge = false;
        f.tenue = { x: f.x, y: f.y };     /* elle attend, même si le mobile avance */
        f.el.setPointerCapture(e.pointerId);
    });
    f.el.addEventListener('pointermove', function(e) {
        if (!depart) return;
        if (!bouge && Math.hypot(e.clientX - depart.cx, e.clientY - depart.cy) < SEUIL_GLISSER) return;
        bouge = true;
        if (depart.coin) { _etirer(f, depart, e.clientX - depart.cx, e.clientY - depart.cy); return; }
        f.tenue = _dansCadre(e.clientX - depart.x, e.clientY - depart.y, f.w, f.h);
        _fixerEcart(f);
    });
    function fin() {
        if (depart && bouge) _fixerEcart(f);
        depart = f.tenue = null;
    }
    f.el.addEventListener('pointerup', fin);
    f.el.addEventListener('pointercancel', fin);
    f.el.addEventListener('wheel', moletteVue, { passive: false });
    f.el.addEventListener('pointerenter', function() { _epingleVisee = f.d.epingle || null; });
    f.el.addEventListener('pointerleave', function() { _epingleVisee = null; });
}

/* Écart choisi à la main */
function _fixerEcart(f) {
    var e = { dx: f.tenue.x - f.d.p.cx, dy: f.tenue.y - f.d.p.cy, libre: true };
    if (f.d.epingle) f.d.epingle.fiche = e; else _ecartsChoisis[activeTab] = e;
}

/* Le coin opposé reste en place ; la fiche doit tenir dans la scène */
function _etirer(f, depart, dx, dy) {
    var k = ((depart.w + dx) * depart.w + (depart.h + dy) * depart.h) / (depart.w * depart.w + depart.h * depart.h);
    k = Math.min(k, (_animW - f.x - 6) / depart.w, (_animH - f.y - 6) / depart.h);
    var e = _ficheEchelle = _borner(depart.echelle * k, 0.6, 3);
    if (f.d.epingle) f.d.epingle.ficheEchelle = e;
    _fixerEcart(f);
}

/* ─────────────────────────────────────────────────
   Place d'une fiche
───────────────────────────────────────────────── */
function _dansCadre(x, y, w, h) {
    return { x: _borner(x, 6, Math.max(6, _animW - w - 6)), y: _borner(y, 6, Math.max(6, _animH - h - 6)), w: w, h: h };
}

/* Part de l'aire de r cachée par la boîte b */
function _partCachee(b, x, y, w, h) {
    var l = Math.min(b.x + b.w, x + w) - Math.max(b.x, x), m = Math.min(b.y + b.h, y + h) - Math.max(b.y, y);
    return (l > 0 && m > 0) ? l * m / (w * h) : 0;
}

/* Ce que coûte la boîte b à la fiche du point p : ce qu'elle cache, puis son
   éloignement. posees : fiches déjà placées. */
function _coutFiche(b, p, posees) {
    var cout = 0, src = {};
    var ex = _borner(p.cx, b.x, b.x + b.w) - p.cx, ey = _borner(p.cy, b.y, b.y + b.h) - p.cy;
    var loin = Math.hypot(ex, ey);
    if (loin < 12) cout += 600;
    cout += loin * 0.6;
    posees.concat(_zones).forEach(function(z) {
        var c = _partCachee(b, z.x - 4, z.y - 4, z.w + 8, z.h + 8);
        if (c) cout += 400 + 1500 * c;
    });
    _labelScenery.forEach(function(s) { cout += 90 * s.weight * _partCachee(b, s.lx, s.ly, s.w, s.h); });
    /* Un trait traversé compte, mais pas plus de quelques points par trait */
    _labelInk.forEach(function(q) {
        if (q.x < b.x - 3 || q.x > b.x + b.w + 3 || q.y < b.y - 3 || q.y > b.y + b.h + 3) return;
        src[q.src] = (src[q.src] || 0) + 1;
        if (src[q.src] <= 5) cout += 16 * q.weight;
    });
    return cout;
}

/* Meilleure place autour de p. actuelle, si elle existe, n'est quittée que pour
   une place nettement meilleure. */
function _chercherPlace(f, p, posees, actuelle, remise) {
    var mieux = null, min = Infinity;
    [20, 42, 70, 105, 150].forEach(function(r) {
        for (var k = 0; k < 12; k++) {
            var a = k * Math.PI / 6, ux = Math.cos(a), uy = -Math.sin(a);
            var b = _dansCadre(p.cx + ux * (r + f.w / 2) - f.w / 2, p.cy + uy * (r + f.h / 2) - f.h / 2, f.w, f.h);
            var c = _coutFiche(b, p, posees);
            if (c < min) { min = c; mieux = b; }
        }
    });
    if (actuelle) {
        var b0 = _dansCadre(p.cx + actuelle.dx, p.cy + actuelle.dy, f.w, f.h);
        if (_coutFiche(b0, p, posees) <= min + remise) mieux = b0;
    }
    return { dx: mieux.x - p.cx, dy: mieux.y - p.cy };
}

/* Écart qui gêne le moins sur toute la trajectoire, passée et à venir */
function _ecartTrajet(d, f, ranger, posees) {
    if (_ecartsChoisis[activeTab]) return _ecartsChoisis[activeTab];
    var tr = _simActive()._trajet, cle = d.course || tr, e = _ecartsTrajet.get(cle);
    var forme = f.forme + '|' + f.taille;
    if (e && e.forme === forme && !ranger) return e;

    var pts = [], i, N = 30, k = _txtScale(), gd = d.course && d.course.graphData;
    for (i = 0; i <= N; i++) {
        var s = gd ? gd[Math.round((gd.length - 1) * i / N)] : tr.etat(tr.T * i / N);
        var q = _toCanvasSplit(s.x, s.y, s.vy);
        if (!_horsCadre(q)) pts.push({ cx: q.cx, cy: q.cy, s: s });
    }
    if (!pts.length) pts.push(d.p);
    var O = toCanvas(0, 0), vus = d.lignes.map(function(l) { return l.vecName; });

    /* Les flèches d'un point, en quelques points d'encre */
    function fleches(p) {
        var l = [], j, m;
        function trait(dx, dy, long) {
            m = Math.hypot(dx, dy);
            if (m) for (j = 1; j <= 4; j++) l.push([p.cx + dx / m * long * j / 4, p.cy + dy / m * long * j / 4]);
        }
        if (p.s && vus.indexOf('v') >= 0) trait(p.s.vx * sim.scaleX, -p.s.vy * sim.scaleY, 70 * k);
        if (p.s && vus.indexOf('a') >= 0) trait(p.s.ax * sim.scaleX, -p.s.ay * sim.scaleY, 80 * k);
        if (vus.indexOf('OM') >= 0) trait(O.cx - p.cx, O.cy - p.cy, Math.hypot(O.cx - p.cx, O.cy - p.cy));
        return l;
    }
    var encre = pts.map(fleches);

    function cout(dx, dy) {
        var c = 0;
        pts.forEach(function(p, n) {
            var b = _dansCadre(p.cx + dx, p.cy + dy, f.w, f.h);
            function dedans(x, y) { return x > b.x - 4 && x < b.x + b.w + 4 && y > b.y - 4 && y < b.y + b.h + 4; }
            var loin = Math.hypot(_borner(p.cx, b.x, b.x + b.w) - p.cx, _borner(p.cy, b.y, b.y + b.h) - p.cy);
            c += loin * 0.6 + (loin < 14 * k ? 500 : 0);
            encre[n].forEach(function(q) { if (dedans(q[0], q[1])) c += 30; });
            pts.forEach(function(q) { if (dedans(q.cx, q.cy)) c += 6; });
            posees.concat(_zones).forEach(function(z) { if (_partCachee(b, z.x, z.y, z.w, z.h)) c += 120; });
        });
        return c;
    }
    var min = Infinity, mieux = null;
    [26, 45, 70, 105].forEach(function(r) {
        r *= k;
        for (i = 0; i < 12; i++) {
            var a = i * Math.PI / 6;
            var dx = Math.cos(a) * (r + f.w / 2) - f.w / 2, dy = -Math.sin(a) * (r + f.h / 2) - f.h / 2, c = cout(dx, dy);
            if (c < min) { min = c; mieux = { dx: dx, dy: dy, forme: forme }; }
        }
    });
    if (e && cout(e.dx, e.dy) <= min * 1.15) mieux = { dx: e.dx, dy: e.dy, forme: forme };
    _ecartsTrajet.set(cle, mieux);
    return mieux;
}

/* Vrai quand tout est immobile depuis quelques images et a changé depuis le
   dernier rangement : pendant un geste, les fiches suivent leur point. */
function _aRanger() {
    var s = _simActive();
    var sig = [s.originX, s.originY, s.scaleX, s.scaleY, _viewAngles.tx, _viewAngles.ty, _animW, _animH]
        .map(function(v) { return Math.round(v * 100); })
        .concat(activeTab, s.ended, _zones.map(function(z) { return Math.round(z.x) + ':' + Math.round(z.h); }),
                _fichesDemandees.map(function(d) {
                    return d.epingle ? d.cle + JSON.stringify(d.epingle.vec) : '';
                })).join();
    _fichesStable = (sig === _fichesSig) ? _fichesStable + 1 : 0;
    _fichesSig = sig;
    if (_fichesStable < 8 || sig === _fichesFait || Object.keys(_gestePts).length || _prise) return false;
    _fichesFait = sig;
    return true;
}

/* Appelée par _flushLabels */
function placerFiches(ctx) {
    var ranger = _aRanger(), vues = {}, h = 20 * _txtScale();
    /* Points épinglés, et prises de v₀ et α : aucune fiche ne doit les cacher */
    var cartes = [], posees = _fichesDemandees.filter(function(d) { return d.epingle; }).map(function(d) {
        return { x: d.p.cx - h / 2, y: d.p.cy - h / 2, w: h, h: h };
    });
    if (_prises && _prisesVisibles(_simActive())) {
        [_prises.tete, _prises.poignee].forEach(function(l) {
            if (l) posees.push({ x: _prises.x + _prises.ux * l - h * 0.7, y: _prises.y + _prises.uy * l - h * 0.7, w: h * 1.4, h: h * 1.4 });
        });
    }
    function rang(d) { return !d.epingle ? (d.survol ? 3 : 0) : (d.epingle.fiche && d.epingle.fiche.libre) ? 1 : 2; }

    _fichesDemandees.sort(function(a, b) { return rang(a) - rang(b); }).forEach(function(d) {
        var f = _majFiche(d), e = d.epingle, b;
        vues[d.cle] = true;
        if (f.tenue) b = _dansCadre(f.tenue.x, f.tenue.y, f.w, f.h);
        else if (e) {
            /* Épingler garde la place de la fiche du survol, si elle convient */
            var s = _fiches.survol;
            if (!e.fiche) e.fiche = _chercherPlace(f, d.p, posees, s && { dx: s.x - s.d.p.cx, dy: s.y - s.d.p.cy }, 250);
            else if (ranger && !e.fiche.libre) e.fiche = _chercherPlace(f, d.p, posees, e.fiche, 150);
            b = _dansCadre(d.p.cx + e.fiche.dx, d.p.cy + e.fiche.dy, f.w, f.h);
        } else {
            var ec = _ecartTrajet(d, f, ranger, posees);
            b = _dansCadre(d.p.cx + ec.dx, d.p.cy + ec.dy, f.w, f.h);
            /* Le point survolé cède la place aux fiches déjà posées */
            if (d.survol && cartes.some(function(c) { return _partCachee(b, c.x, c.y, c.w, c.h) > 0; })) {
                f.place = _chercherPlace(f, d.p, posees, f.place, 90);
                b = _dansCadre(d.p.cx + f.place.dx, d.p.cy + f.place.dy, f.w, f.h);
            }
        }
        if (f.x !== b.x || f.y !== b.y) {
            f.x = b.x;
            f.y = b.y;
            f.el.style.transform = 'translate(' + Math.round(b.x) + 'px,' + Math.round(b.y) + 'px)';
        }
        posees.push(b);
        cartes.push(b);
        _labelRects.push({ lx: b.x, ly: b.y, w: b.w, h: b.h });
        _traitFiche(ctx, d.p, b, d.couleur, (e || d.survol ? _hoverRadius() : activeTab === 'champ-electrique' ? _particleRadius() : _ballRadius()) + 1);
    });

    Object.keys(_fiches).forEach(function(k) {
        if (!vues[k]) { _fiches[k].el.remove(); delete _fiches[k]; }
    });
    _fichesDemandees = [];
}

/* Trait qui relie la fiche à son point */
function _traitFiche(ctx, p, b, couleur, r) {
    var x = _borner(p.cx, b.x + 6, b.x + b.w - 6), y = _borner(p.cy, b.y + 6, b.y + b.h - 6);
    /* Du bord du point, et non de son centre, d'où partent les flèches */
    var d = Math.hypot(x - p.cx, y - p.cy);
    if (d <= r) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.cx + (x - p.cx) * r / d, p.cy + (y - p.cy) * r / d);
    ctx.lineTo(x, y);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth   = _axisLW(3.4);
    ctx.stroke();
    ctx.strokeStyle = couleur;
    ctx.lineWidth   = _axisLW(1.4);
    ctx.stroke();
    ctx.restore();
}

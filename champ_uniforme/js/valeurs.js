/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* valeurs.js — sections « Valeurs » et « Équations » du panneau

   Elles décrivent le mouvement que donnent les réglages en cours, avant même
   son lancement. Tout est lu sur le trajet exact (s._trajet, js/sim.js), comme
   l'animation et les graphes : ils donnent donc les mêmes nombres.
   majValeurs(s) est appelée à chaque remise au départ. */

function majValeurs(s) {
    var elec = (s === simE), suffixe = elec ? '-e' : '';
    var lignes = elec ? _valeursE(s) : _valeursP(s);
    document.getElementById('valeurs' + suffixe).innerHTML = lignes.map(function(l) {
        return l.length === 1
            ? '<div class="ro-note">' + l[0] + '</div>'
            : '<div class="ro-ligne"><span>' + l[0] + '</span> <b>' + l[1] + '</b></div>';
    }).join('');
    document.getElementById('equations' + suffixe).innerHTML = elec ? _equationsE(s) : _equationsP(s);
}

/* ─────────────────────────────────────────────────
   Écriture des nombres
───────────────────────────────────────────────── */
function _signe(v, txt) { return (v < 0 ? '−' : '') + txt; }

function _dec(v, dec) {
    var a = Math.abs(v);
    return _signe(parseFloat(a.toFixed(dec)) === 0 ? 0 : v, fmt(a, dec));
}

/* |v| avec cs chiffres significatifs, 3 par défaut */
function _ecrireCS(v, cs) {
    cs = cs || 3;
    var a = parseFloat(Math.abs(v).toPrecision(cs));
    if (a === 0) return '0';
    if (a >= 1e4 || a < 1e-3) return fmtSci(a, cs);
    return fmt(a, Math.max(0, cs - 1 - Math.floor(Math.log(a) / Math.LN10 + 1e-9)));
}

function _vitesseSci(v) { return fmtSci(v, 3) + ' m/s'; }

/* Longueur entre les armatures : en cm, ou en mm si elle est très petite */
function _longueurE(d) {
    if (Math.abs(d) < 1e-6) return '0 cm';
    return Math.abs(d) < 1e-3 ? _signe(d, _ecrireCS(d * 1000)) + ' mm' : _dec(d * 100, 2) + ' cm';
}

/* ─────────────────────────────────────────────────
   Valeurs — lignes [nom, valeur], ou [remarque]
───────────────────────────────────────────────── */
function _valeursP(s) {
    var tr = s._trajet;
    if (!(tr.T > 0)) return [[trad('Le ballon reste posé au sol.')]];
    var f = tr.etat(tr.T);
    var haut = (tr.tSommet > 0 && tr.tSommet < tr.T) ? tr.etat(tr.tSommet).y : s.h;
    return [
        [s.x0 ? trad('Portée, depuis x₀') : trad('Portée'), _dec(Math.abs(f.x - s.x0), 2) + ' m'],
        [trad('Flèche (hauteur maximale)'), _dec(haut, 2) + ' m'],
        [trad('Durée du vol'),              _dec(tr.T, 2) + ' s'],
        [trad('Vitesse d\'impact'),         _dec(Math.hypot(f.vx, f.vy), 2) + ' m/s']
    ];
}

function _valeursE(s) {
    var tr = s._trajet, perp = s.armatureMode === 'perp-x';
    if (!(tr.T > 0)) return [[trad('La particule ne part pas.')]];
    var f = tr.etat(tr.T), v = _vitesseSci(Math.hypot(f.vx, f.vy));

    if (tr.fin === 'armature') return [
        [trad('La particule touche une armature.')],
        perp ? [trad('Ordonnée de l\'impact'), _longueurE(f.y)]
             : [trad('Abscisse de l\'impact'), _longueurE(f.x)],
        [trad('Vitesse d\'impact'), v]
    ];
    if (tr.fin === 'retour') return [
        [trad('La particule fait demi-tour et ressort par où elle est entrée.')],
        [trad('Abscisse maximale'), _longueurE(tr.etat(tr.T / 2).x)],
        [trad('Vitesse au retour'), v]
    ];
    var so = tr.etat(tr.ruptures[0]);
    return [
        [trad('Déviation en sortie'),     _longueurE(so.y)],
        [trad('Déviation sur l\'écran'),  _longueurE(f.y)],
        [trad('Vitesse de sortie'),       v]
    ];
}

/* ─────────────────────────────────────────────────
   Équations
───────────────────────────────────────────────── */
/* nom = somme des termes [coefficient, variable, écriture de |coefficient|].
   Un terme nul n'est pas écrit ; la ligne ne se coupe qu'entre deux termes. */
function _equation(nom, termes) {
    var ecrits = termes.filter(function(t) { return t[0] !== 0; }).map(function(t, i) {
        var n = t[2] || _ecrireCS(t[0]);
        return '<span>' + (t[0] < 0 ? '−' : i ? '+' : '') + (i ? '&nbsp;' : '') + n +
               (t[1] ? '&nbsp;' + t[1] : '') + '</span>';
    });
    return '<div>' + nom + '&nbsp;= ' + (ecrits.join(' ') || '0') + '</div>';
}

var _VAR_T = '<i>t</i>', _VAR_X = '<i>x</i>', _VAR_Y = '<i>y</i>';

function _nomEq(f, v) { return '<i>' + f + '</i>(<i>' + v + '</i>)'; }
function _noteEq(txt) { return '<small>' + txt + '</small>'; }

/* Composantes de v₀, sans le reste d'arrondi de cos 90° */
function _v0xy(s) {
    var a = s.alpha * Math.PI / 180;
    return { x: s.alpha === 90 ? 0 : s.v0 * Math.cos(a), y: s.v0 * Math.sin(a) };
}

function _equationsP(s) {
    if (!(s._trajet.T > 0)) return _noteEq(trad('Le ballon reste posé au sol.'));
    var v = _v0xy(s), ax = s.windForce / s.mass;
    var x0 = [s.x0, '', fmtSaisie(Math.abs(s.x0), 0, 2)], h = [s.h, '', fmtSaisie(s.h, 0, 2)];
    /* x − x₀ */
    var X = s.x0 ? '(' + _VAR_X + (s.x0 < 0 ? ' + ' : ' − ') + x0[2] + ')' : _VAR_X;
    if (s.useFriction) return _equationsFrottements(s, v, x0, h, X);
    var txt = _equation(_nomEq('x', 't'), [[ax / 2, _VAR_T + '²'], [v.x, _VAR_T], x0]) +
              _equation(_nomEq('y', 't'), [[-s.g / 2, _VAR_T + '²'], [v.y, _VAR_T], h]);
    if (ax !== 0) {
        txt += _noteEq(trad('Avec le vent, y ne s\'écrit pas simplement en fonction de x.'));
    } else if (v.x === 0) {
        txt += _noteEq(trad('Trajectoire verticale'));
    } else {
        /* t = (x − x₀) / v₀x */
        txt += _equation(_nomEq('y', 'x'), [[-s.g / 2 / (v.x * v.x), X + '²'], [v.y / v.x, X], h]);
    }
    return txt + _noteEq(trad('x et y en m, t en s'));
}

/* Frottements f = −kv : la vitesse tend vers (F/k ; −mg/k) avec la durée
   caractéristique τ = m/k. Sans vent, t = −τ ln(1 − (x − x₀)/(v₀x τ)) donne
   aussi la trajectoire.
   Les termes se compensent presque : il faut 4 chiffres significatifs. */
function _equationsFrottements(s, v, x0, h, X) {
    var tau = s.mass / s.k, vlx = s.windForce / s.k, vly = -s.g * tau;
    var amorti = '(1 − e<sup>−' + _VAR_T + '/τ</sup>)';
    function terme(c, variable) { return [c, variable, _ecrireCS(c, 4)]; }

    var txt = _equation(_nomEq('x', 't'), [terme(vlx, _VAR_T), terme((v.x - vlx) * tau, amorti), x0]) +
              _equation(_nomEq('y', 't'), [terme(vly, _VAR_T), terme((v.y - vly) * tau, amorti), h]);
    if (vlx !== 0) {
        txt += _noteEq(trad('Avec le vent, y ne s\'écrit pas simplement en fonction de x.'));
    } else if (v.x === 0) {
        txt += _noteEq(trad('Trajectoire verticale'));
    } else {
        txt += _equation(_nomEq('y', 'x'), [
            terme(s.g * tau * tau, 'ln(1 − ' + X + '/' + _ecrireCS(v.x * tau, 4) + ')'),
            terme((v.y - vly) / v.x, X), h]);
    }
    return txt + _noteEq('τ = m/k = ' + _ecrireCS(tau, 4) + ' s') + _noteEq(trad('x et y en m, t en s'));
}

function _equationsE(s) {
    if (!(s._trajet.T > 0)) return _noteEq(trad('La particule ne part pas.'));
    var v = _v0xy(s), a = s.q * s.E / s.mass, perp = s.armatureMode === 'perp-x';
    var acc = [a / 2, _VAR_T + '²'], vx = [v.x, _VAR_T], vy = [v.y, _VAR_T];
    var txt = _equation(_nomEq('x', 't'), perp ? [acc, vx] : [vx]) +
              _equation(_nomEq('y', 't'), perp ? [vy] : [acc, vy]);
    if (v.y === 0 && (perp || a === 0)) {
        txt += _noteEq(trad('Trajectoire horizontale'));
    } else if (v.x === 0) {
        txt += _noteEq(trad('Trajectoire verticale'));
    } else if (perp && a !== 0) {
        /* Parabole couchée : c'est x qui s'exprime en fonction de y */
        txt += _equation(_nomEq('x', 'y'), [[a / 2 / (v.y * v.y), _VAR_Y + '²'], [v.x / v.y, _VAR_Y]]);
    } else {
        txt += _equation(_nomEq('y', 'x'), [[a / 2 / (v.x * v.x), _VAR_X + '²'], [v.y / v.x, _VAR_X]]);
    }
    return txt + _noteEq(trad('Entre les armatures ; x et y en m, t en s'));
}

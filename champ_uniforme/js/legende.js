/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* legende.js — simulations sauvegardées, posées sur la scène

   Une ligne par simulation de l'onglet ouvert : pastille numérotée (masque ou
   affiche), réglages, ⋯ (menu) et ✕. En électrique, une liste par orientation
   du condensateur. */

var _menuCourse     = null;    // id de la simulation dont le menu est ouvert
var _legendeRepliee = window.matchMedia ? window.matchMedia('(max-width: 700px)').matches : false;

function _parNumero(a, b) { return numeroCourse(a) - numeroCourse(b); }

/* ── Réglages d'une simulation ──
   txt : écriture complète ; court : écriture dans la légende ; val : pour
   savoir ce qui change d'une simulation à l'autre. */
function _reglagesCourse(r) {
    function sci(v, exp, d) { return fmtSaisie(v / Math.pow(10, exp), d, 2) + '×10' + _toSup(exp); }
    var alpha = { cle: 'alpha', val: r.alpha, court: fmtSaisie(r.alpha, 0, 1) + '°' };
    alpha.txt = 'α = ' + alpha.court;
    if (r.armatureMode) {
        var v = r.v0 > 0 ? sci(r.v0, _exposantV0(r.v0), 2) + ' m/s' : '0 m/s';
        var d = r.armatureMode === 'parallel-x'
            ? { cle: 'L', val: r.L, txt: 'L = ' + fmtSaisie(r.L * 100, 1, 1) + ' cm' }
            : { cle: 'e', val: r.e, txt: 'e = ' + fmtSaisie(r.e * 100, 0, 1) + ' cm' };
        return [
            { cle: 'v0', val: r.v0, txt: 'v₀ = ' + v, court: v },
            alpha,
            { cle: 'particule', val: r.particleIdx, txt: PARTICLES[r.particleIdx].name },
            { cle: 'E', val: r.E, txt: 'E = ' + (r.E === 0 ? '0' : sci(r.E, _exposantE(r.E), 1)) + ' V/m' },
            d
        ];
    }
    var v0 = fmtSaisie(r.v0, 0, 2) + ' m/s';
    return [
        { cle: 'v0', val: r.v0, txt: 'v₀ = ' + v0, court: v0 },
        alpha,
        { cle: 'x0', val: r.x0, txt: 'x₀ = ' + fmtSaisie(r.x0, 0, 2) + ' m' },
        { cle: 'h',  val: r.h,  txt: 'h = ' + fmtSaisie(r.h, 0, 2) + ' m' },
        { cle: 'g',  val: r.g,  txt: 'g = ' + fmtSaisie(r.g, 2, 2) + ' m/s²' },
        { cle: 'm',  val: r.mass, txt: 'm = ' + fmtSaisie(r.mass, 2, 2) + ' kg' },
        { cle: 'frottements', val: r.useFriction, txt: r.useFriction ? trad('Frottements') : trad('Sans frott.') },
        { cle: 'vent', val: r.windForce, txt: trad('Vent : {a} N', { a: fmtSaisie(r.windForce, 1, 1) }) }
    ];
}

/* v₀ et α, puis ce qui distingue les simulations entre elles */
function _resumeCourse(r, runs) {
    return _reglagesCourse(r).filter(function(p, i) {
        return i < 2 || runs.some(function(a) { return _reglagesCourse(a)[i].val !== p.val; });
    }).map(function(p) { return p.court || p.txt; }).join(', ');
}

/* ─────────────────────────────────────────────────
   Affichage
───────────────────────────────────────────────── */
function _bouton(classe, texte, titre, action) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = classe;
    b.textContent = texte;
    if (titre) { b.title = titre; b.setAttribute('aria-label', titre); }
    b.onclick = action;
    return b;
}

function majLegende() {
    var div = document.getElementById('legende');
    if (!div) return;
    var runs = _courses().slice().sort(_parNumero);
    /* L'affichage est refait en entier : on rend le focus au même bouton */
    var actif = div.contains(document.activeElement)
        ? Array.prototype.indexOf.call(div.querySelectorAll('button'), document.activeElement) : -1;

    if (!runs.some(function(r) { return r.id === _menuCourse; })) _menuCourse = null;
    div.innerHTML = '';
    div.hidden = (runs.length === 0);
    div.classList.toggle('repliee', _legendeRepliee);
    if (div.hidden) return;

    var tete = _bouton('legende-tete', trad('Simulations ({n})', { n: runs.length }), '', function() {
        _legendeRepliee = !_legendeRepliee;
        _menuCourse = null;
        majLegende();
    });
    tete.title = _legendeRepliee ? trad('Afficher la liste') : trad('Replier la liste');
    tete.setAttribute('aria-expanded', String(!_legendeRepliee));
    div.appendChild(tete);

    if (!_legendeRepliee) {
        runs.forEach(function(r) { div.appendChild(_ligneCourse(r, runs)); });
        var rejouer = _bouton('btn-scene', trad('Tout rejouer'), '', toutRejouer);
        rejouer.id = 'btn-tout-rejouer';
        div.appendChild(rejouer);
        _majToutRejouer();
        var ouverte = runs.find(function(r) { return r.id === _menuCourse; });
        if (ouverte) div.appendChild(_menuDe(ouverte));
    }
    if (actif >= 0) {
        var btns = div.querySelectorAll('button');
        if (btns.length) btns[Math.min(actif, btns.length - 1)].focus();
    }
}

function _ligneCourse(r, runs) {
    var n = numeroCourse(r), l = document.createElement('div');
    l.className = 'legende-ligne' + (r.hidden ? ' masquee' : '');

    var num = _bouton('legende-num', String(n),
        r.hidden ? trad('Afficher la simulation {n}', { n: n }) : trad('Masquer la simulation {n}', { n: n }),
        function() { masquerCourse(r.id); });
    num.style.background = r.color;
    num.setAttribute('aria-pressed', String(!r.hidden));
    l.appendChild(num);

    var txt = document.createElement('span');
    txt.className = 'legende-txt';
    txt.textContent = txt.title = _resumeCourse(r, runs);
    l.appendChild(txt);

    var plus = _bouton('btn-icone legende-plus' + (_menuCourse === r.id ? ' ouvert' : ''), '⋯',
        trad('Options de la simulation {n}', { n: n }), function() {
            _menuCourse = (_menuCourse === r.id) ? null : r.id;
            majLegende();
        });
    plus.setAttribute('aria-expanded', String(_menuCourse === r.id));
    l.appendChild(plus);

    l.appendChild(_bouton('btn-icone', '✕', trad('Supprimer la simulation {n}', { n: n }), function() {
        if (activeTab === 'champ-electrique') supprimerSauvegardeRunE(r.id); else supprimerSauvegardeRun(r.id);
    }));
    return l;
}

/* Menu flottant, à côté de la légende. Une action faite dedans ne le ferme pas. */
function _menuDe(r) {
    var m = document.createElement('div');
    m.className = 'legende-menu';

    var actions = document.createElement('div');
    actions.className = 'legende-actions';
    actions.appendChild(_bouton('btn-scene', '👁 ' + (r.hidden ? trad('Afficher') : trad('Masquer')), '',
        function() { masquerCourse(r.id); }));
    var adapter = _bouton('btn-scene', '🔍 ' + trad('Adapter'), '', function() { adapterVueRun(r.id); });
    adapter.title = trad('Adapter la vue à cette simulation');
    actions.appendChild(adapter);
    m.appendChild(actions);

    var p = document.createElement('div');
    p.className = 'legende-reglages';
    _reglagesCourse(r).forEach(function(x) {
        var s = document.createElement('span');
        s.textContent = x.txt;
        p.appendChild(s);
    });
    m.appendChild(p);

    function champ(k) { return 'showVec' + k.charAt(0).toUpperCase() + k.slice(1); }
    m.appendChild(_boutonsVecteurs(function(k) { return !!r[champ(k)]; },
                                   function(k) { r[champ(k)] = !r[champ(k)]; }));
    return m;
}

/* « Tout rejouer » : allumé pendant le rejeu, grisé si tout est masqué */
function _majToutRejouer() {
    var btn = document.getElementById('btn-tout-rejouer');
    if (!btn) return;
    var aucune = _courses().every(function(r) { return r.hidden; });
    btn.disabled = aucune;
    btn.title = aucune ? trad('Toutes les simulations sont masquées')
                       : trad('Rejouer ensemble les simulations affichées');
    btn.classList.toggle('active', _replayPlaying || _replayPlayingE);
}

/* ─────────────────────────────────────────────────
   Actions
───────────────────────────────────────────────── */
function masquerCourse(id) {
    if (activeTab === 'champ-electrique') masquerSauvegardeRunE(id); else masquerSauvegardeRun(id);
}

/* Vrai s'il y avait un menu à fermer */
function fermerMenuCourse() {
    if (_menuCourse === null) return false;
    _menuCourse = null;
    var m = document.querySelector('.legende-menu'), b = document.querySelector('.legende-plus.ouvert');
    if (m) m.remove();
    if (b) { b.classList.remove('ouvert'); b.setAttribute('aria-expanded', 'false'); }
    return true;
}

document.addEventListener('click', function(e) {
    if (_menuCourse !== null && !e.target.closest('.legende-menu, .legende-plus')) fermerMenuCourse();
}, true);

/* Noms appelés par ui.js et par l'aide */
function renderSavedRuns()  { majLegende(); }
function renderSavedRunsE() { majLegende(); }

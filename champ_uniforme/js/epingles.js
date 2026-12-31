/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* epingles.js — points épinglés sur les trajectoires, dans les deux onglets

   Une épingle est rangée avec sa simulation (analysisPoints) et porte ses
   propres réglages :
     vec      { pos, vit, acc, forces, sumF } : vecteurs affichés
     coords   coordonnées affichées ou non
     fiche    place de sa fiche de coordonnées (cf. fiches.js)
   Bouton « Épingler », puis clic sur un point : pose une épingle. Clic sur une
   épingle, à tout moment, ou sur le ⋯ de sa fiche : ouvre sa bulle de réglages. */

var _pinModeActive  = false;
var _epingleOuverte = null;
var _epingleVisee   = null;    // sous le pointeur : dessinée plus grande
var _zoneBulle      = null;    // sa bulle, en px du canvas : les étiquettes l'évitent
/* Dernier choix fait dans une bulle, repris par l'épingle suivante */
var _vecEpingle     = { pos: false, vit: true, acc: false, forces: false, sumF: false };
var _coordsEpingle  = true;

/* Simulations sauvegardées de l'onglet ouvert */
function _courses() {
    return activeTab === 'champ-electrique' ? _visibleSavedRunsE() : savedRuns;
}

/* Les conversions en px de draw.js lisent la variable globale sim */
function _avecSim(s, f) {
    var avant = sim;
    sim = s;
    try { return f(); } finally { sim = avant; }
}

/* ─────────────────────────────────────────────────
   Boutons des cinq vecteurs, les mêmes que dans le panneau
   lire(cle) : vecteur affiché ou non ; basculer(cle) : au clic
───────────────────────────────────────────────── */
function _boutonsVecteurs(lire, basculer) {
    var elec = (activeTab === 'champ-electrique');
    var F    = elec ? '<msub><mi>F</mi><mi>E</mi></msub>' : '<mi>F</mi>';
    var div  = document.createElement('div');
    div.className = 'vec-btn-row';
    [
        ['pos',    'vec-pos',    '<mi>OM</mi>', trad('Vecteur position')],
        ['vit',    'vec-vit',    '<mi>v</mi>',  trad('Vecteur vitesse')],
        ['acc',    'vec-acc',    '<mi>a</mi>',  trad('Vecteur accélération')],
        ['forces', 'vec-forces', F, elec ? trad('Force électrique') : trad('Vecteurs des forces')],
        ['sumF',   'vec-sumf',   '<mrow><mi mathvariant="normal">&#x3A3;</mi><mi>F</mi></mrow>', trad('Somme des forces')]
    ].forEach(function(d) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn-vec-compact ' + d[1];
        b.title = d[3];
        b.innerHTML = '<span class="btn-vec-compact-dot"></span><span class="vec-label"><math><mover>' +
                      d[2] + '<mo>&#x2192;</mo></mover></math></span>';
        function etat() {
            b.classList.toggle('active', lire(d[0]));
            b.setAttribute('aria-pressed', String(lire(d[0])));
        }
        b.onclick = function() { basculer(d[0]); etat(); };
        etat();
        div.appendChild(b);
    });
    return div;
}

/* ─────────────────────────────────────────────────
   Épingles affichées, et celle qui se trouve sous un point du canvas
───────────────────────────────────────────────── */
function _epinglesVisibles() {
    var l = [], rejeu = (activeTab === 'champ-electrique') ? _replaySessionActiveE : _replaySessionActive;
    function ajouter(liste) {
        liste.forEach(function(p) { l.push({ p: p, liste: liste }); });
    }
    if (!rejeu) ajouter(_simActive().analysisPoints);
    _courses().forEach(function(r) { if (!r.hidden) ajouter(r.analysisPoints); });
    return l;
}

function _posEpingle(p) {
    return _avecSim(_simActive(), function() { return _toCanvasSplit(p.x, p.y, p.vy); });
}

function _epingleSous(px, py, auDoigt) {
    var mieux = null, d2 = Math.max(auDoigt ? 24 : 13, _hoverRadius() + 4);
    _epinglesVisibles().forEach(function(e) {
        var q = _posEpingle(e.p), d = Math.hypot(q.cx - px, q.cy - py);
        if (d < d2) { d2 = d; mieux = e.p; }
    });
    return mieux;
}

/* ─────────────────────────────────────────────────
   Mode Épingler, et clic sur la scène
───────────────────────────────────────────────── */
function togglePinMode() {
    _pinModeActive = !_pinModeActive;
    var btn = document.getElementById('btn-pin-mode');
    btn.classList.toggle('active', _pinModeActive);
    btn.setAttribute('aria-pressed', String(_pinModeActive));
    /* Scène étroite : le bouton « Outils » prend le nom de l'outil, avec une croix */
    fermerMenuScene();
    var outils = document.getElementById('btn-scene-outils');
    outils.textContent = (_pinModeActive ? '📍 ' + trad('Épingler') : '🛠 ' + trad('Outils')) + ' ▾';
    outils.classList.toggle('active', _pinModeActive);
    document.getElementById('btn-scene-quitter').hidden = !_pinModeActive;
    if (_animCanvas) _animCanvas.classList.toggle('epingler', _pinModeActive);
    if (_pinModeActive) showAnimToast(trad('Cliquer sur un point d\'une trajectoire'));
}

function clicScene(px, py, auDoigt) {
    var vise = _epingleSous(px, py, auDoigt);
    if (vise) {
        if (vise === _epingleOuverte) fermerEpingle(); else ouvrirEpingle(vise);
        return;
    }
    fermerEpingle();
    if (!_pinModeActive) return;

    var elec = (activeTab === 'champ-electrique');
    var snap = elec ? _animHoverSnapE : _animHoverSnap;
    if (!snap) return;
    var course = (snap.runId === null) ? _simActive()
               : _courses().find(function(r) { return r.id === snap.runId; });
    if (!course) return;
    if (course.analysisPoints.length >= MAX_ANALYSIS_POINTS) { showAnimToast(MSG_MAX_PINS); return; }
    course.analysisPoints.push({
        x: snap.x, y: snap.y, vx: snap.vx, vy: snap.vy, ax: snap.ax, ay: snap.ay,
        t: snap.t, color: snap.color,
        phys: elec ? _fieldForceAt(course, snap.x, snap.y)
                   : { mass: course.mass, g: course.g, windForce: course.windForce,
                       useFriction: course.useFriction, k: 0.15 },
        vec: Object.assign({}, _vecEpingle), coords: _coordsEpingle
    });
    oublierSurvol();      /* la fiche de l'épingle remplace celle du survol */
}

/* ─────────────────────────────────────────────────
   Bulle de réglages d'une épingle
───────────────────────────────────────────────── */
function ouvrirEpingle(p) {
    var b = document.getElementById('bulle-epingle'), elec = (activeTab === 'champ-electrique');
    _epingleOuverte = p;
    b.innerHTML = '';

    var tete = document.createElement('div');
    tete.className = 'bulle-tete';
    tete.textContent = 't = ' + fmt(elec ? p.t * 1e9 : p.t, 2) + (elec ? ' ns' : ' s');
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'btn-icone';
    x.title = trad('Fermer');
    x.setAttribute('aria-label', trad('Fermer'));
    x.textContent = '✕';
    x.onclick = fermerEpingle;
    tete.appendChild(x);
    b.appendChild(tete);

    b.appendChild(_boutonsVecteurs(function(k) { return p.vec[k]; }, function(k) {
        p.vec[k] = !p.vec[k];
        _vecEpingle = Object.assign({}, p.vec);
    }));

    var lab = document.createElement('label'), chk = document.createElement('input');
    lab.className = 'pin-coords-label';
    chk.type = 'checkbox';
    chk.checked = p.coords;
    chk.onchange = function() { p.coords = _coordsEpingle = chk.checked; };
    lab.appendChild(chk);
    lab.appendChild(document.createTextNode(trad('Afficher les coordonnées')));
    b.appendChild(lab);

    var oter = document.createElement('button');
    oter.type = 'button';
    oter.className = 'btn-scene';
    oter.textContent = trad('Retirer l\'épingle');
    oter.onclick = function() { retirerEpingle(p); };
    b.appendChild(oter);

    b.hidden = false;
    placerBulle();
}

function retirerEpingle(p) {
    _epinglesVisibles().forEach(function(e) {
        if (e.p === p) e.liste.splice(e.liste.indexOf(p), 1);
    });
    if (_epingleOuverte === p) fermerEpingle();
    _epingleVisee = null;
}

/* Vrai s'il y avait une bulle à fermer */
function fermerEpingle() {
    if (!_epingleOuverte) return false;
    _epingleOuverte = null;
    _zoneBulle = null;
    document.getElementById('bulle-epingle').hidden = true;
    return true;
}

/* Appelée à chaque image : la bulle suit son point quand la vue bouge, et
   disparaît avec lui. */
function placerBulle() {
    var p = _epingleOuverte;
    if (!p) return;
    if (!_epinglesVisibles().some(function(e) { return e.p === p; })) { fermerEpingle(); return; }
    var b = document.getElementById('bulle-epingle'), q = _posEpingle(p);
    var w = b.offsetWidth, h = b.offsetHeight, ecart = 20;
    /* En haut, à l'opposé de la vitesse : v, a et les forces restent visibles */
    var avant = p.vx < 0 ? q.cx + ecart : q.cx - ecart - w;
    var gauche = (avant < 6 || avant + w > _animW - 6) ? 2 * q.cx - avant - w : avant;
    var haut = q.cy - h + 12;
    if (gauche < 6 || gauche + w > _animW - 6)   /* scène étroite : dessous, ou dessus */
        haut = (q.cy + ecart + h < _animH) ? q.cy + ecart : q.cy - ecart - h;
    /* Contre la fiche du point s'il en a une : dessous, dessus, à droite, à gauche,
       sinon dans le coin de la scène où elle en cache le moins */
    var f = _fiches['e' + p.idFiche];
    if (f && f.w) {
        var min = Infinity, droite = _animW, bas = _animH;
        [[f.x, f.y + f.h + 6], [f.x, f.y - h - 6], [f.x + f.w + 6, f.y], [f.x - w - 6, f.y],
         [0, 0], [droite, 0], [0, bas], [droite, bas]].forEach(function(c, i) {
            var b = _dansCadre(c[0], c[1], w, h);
            var cout = 100 * _partCachee(b, f.x, f.y, f.w, f.h) + i * 0.01 +
                       (q.cx > b.x - 10 && q.cx < b.x + w + 10 && q.cy > b.y - 10 && q.cy < b.y + h + 10 ? 20 : 0);
            if (cout < min) { min = cout; gauche = b.x; haut = b.y; }
        });
    }
    gauche = _borner(gauche, 6, Math.max(6, _animW - w - 6));
    haut   = _borner(haut, 6, Math.max(6, _animH - h - 6));
    _zoneBulle = { x: gauche, y: haut, w: w, h: h };
    b.style.left = Math.round(gauche) + 'px';
    b.style.top  = Math.round(haut) + 'px';
}

/* Un clic ailleurs referme la bulle ; ceux de la scène sont traités par
   clicScene. Phase de capture : avant qu'une action ne redessine la légende. */
document.addEventListener('click', function(e) {
    if (_epingleOuverte && !e.target.closest('#bulle-epingle, #anim-canvas, .fiche')) fermerEpingle();
}, true);

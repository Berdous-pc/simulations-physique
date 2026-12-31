/* ══════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════ */

/* sim.js — état global + physique (champ de pesanteur) */

var sim = {
    /* ── Paramètres physiques ── */
    x0:          0,      // abscisse initiale (m), négative à gauche de l'axe y
    h:           0,      // hauteur initiale (m)
    v0:          15,     // norme vitesse initiale (m/s)
    alpha:       45,     // angle avec l'horizontal (degrés)
    g:           9.81,   // pesanteur (m/s²)
    mass:        0.43,   // masse balle de foot (kg, fixe)
    useFriction: false,
    k:           0.15,   // coeff frottement linéaire (N·s/m)
    windForce:   0,      // force vent horizontale (N, + = droite)

    /* ── État courant ── */
    t:  0, x: 0, y: 0,
    vx: 0, vy: 0,
    ax: 0, ay: 0,
    paused: true,
    ended:  false,
    speedFactor: 1.0,

    /* ── Options d'affichage ── */
    displayMode: 'chrono',  // 'trajectory' | 'chrono' | 'both'
    showFieldG:    false,
    showVecPos:    false,
    showVecVit:    true,
    showVecAcc:    false,
    showVecForces: false,
    showVecSumF:   false,
    /* Coordonnées des vecteurs au survol : propre à cet onglet (la case du
       panneau électrique pilote simE.hoverShowCoords, pas celle-ci). */
    hoverShowCoords: false,
    deltaT:      0.3,           // pas chronophotographie (s)

    /* ── Données run courant ── */
    trajPoints:      [],  // [{x,y,t}]  (t : pour le rembobinage)
    chronoSnaps:     [],  // [{x,y,vx,vy,ax,ay,t}]
    graphData:       [],  // [{t,x,y,vx,vy,ax,ay}]
    analysisPoints:  [],  // [{x,y,vx,vy,ax,ay,t,color}]
    nextChronoTime: 0,

    /* ── Durée totale pré-calculée ── */
    maxT: 0,
    xMin: 0,      // négatif si la scène comprend des abscisses négatives
    xMax: 0,
    yMax: 0,

    /* ── Bornes pré-calculées pour les graphes ── */
    graphBounds: null,

    /* ── Graphe ── */
    graphMode: 'single',  // 'single' | 'dual'
    graphTab1: 'x(t)',
    graphTab2: 'y(t)',
    /* Graphe "Energies" : run affichée (null = courante, sinon id d'une run
       sauvegardée) + quelles courbes tracer, par emplacement de graphe (1/2) */
    energyCfg1: { runId: null, ec: true, epp: true, em: true },
    energyCfg2: { runId: null, ec: true, epp: true, em: true },

    /* ── Vue canvas animation ── */
    scale:   20,   // px/m (recalculé par computeScale, = scaleX en mode ortho)
    scaleX:  20,   // px/m axe horizontal
    scaleY:  20,   // px/m axe vertical
    axisMode: 'ortho',  // 'ortho' | 'adapted'
    margeX:  65,   // marge gauche (px), place des graduations de l'axe y
    originX: 65,   // position de l'origine O (px), calculée par computeScale
    originY: 50,   // marge basse  (px)

    /* ── Vue projection ── */
    viewMode:   'oxy',   // 'oxy' | 'proj-x' | 'proj-y'
    viewTrans:  null,    // null | { startT, fromMode, toMode }
    splitPhase: false,   // séparer montée/descente (proj-y)
};

/* ── Facteurs de vitesse selon le cran du slider ── */
var SPEED_VALUES = [0.10, 0.25, 0.50, 1.00];

/* ── Pas d'échantillonnage des données de graphe ──
   Les courbes n'ont pas besoin de plus d'un point tous les 0,01 s, et un tir
   long (g = 1 m/s², v0 = 40, α = 90° → 80 s) en ferait déjà 8 000, relus à
   chaque déplacement de souris. Le pas s'allonge donc avec la durée du vol, et
   se resserre sur un vol très court, dont la courbe n'aurait que deux points.
   Il ne règle que la finesse du tracé : l'état du mobile, lui, est exact à
   tout instant. */
function _pasEnregistrement(T) {
    return Math.max(Math.min(0.01, T / 150), T / 1500) || 0.01;
}

/* ══════════════════════════════════════════════════
   TRAJET — l'état du mobile, fonction exacte du temps
   ──────────────────────────────────────────────────
   Un trajet est calculé une fois pour toutes à partir des réglages :
     T          durée du mouvement (0 si le mobile ne peut pas partir)
     etat(t)    { t, x, y, vx, vy, ax, ay } à l'instant t
     ruptures   instants où l'accélération saute (sortie du condensateur)
   L'animation, les bornes, la chronophotographie et le rembobinage lisent
   tous cette même fonction : ils donnent donc les mêmes nombres, quelles que
   soient la vitesse d'animation et la fréquence de l'écran.
══════════════════════════════════════════════════ */

/* ── Champ de pesanteur ──
   Sans frottements, l'accélération est constante : x = x₀ + v₀t + at²/2.
   Avec f = −kv, l'équation reste linéaire et a aussi une solution exacte :
   la vitesse rejoint sa valeur limite F/k avec la durée caractéristique
   τ = m/k. */
function trajetPesanteur(p) {
    var alphaRad = p.alpha * Math.PI / 180;
    var x0  = p.x0 || 0;
    var vx0 = p.v0 * Math.cos(alphaRad);
    var vy0 = p.v0 * Math.sin(alphaRad);
    var ax0 = p.windForce / p.mass;
    var tau = p.useFriction ? p.mass / p.k : 0;
    var vlx = ax0 * tau, vly = -p.g * tau;      /* vitesses limites */
    var T   = 0;

    function etat(t) {
        var s = { t: t };
        if (tau > 0) {
            var e = Math.exp(-t / tau);
            s.vx = vlx + (vx0 - vlx) * e;
            s.vy = vly + (vy0 - vly) * e;
            s.x  = x0  + vlx * t + (vx0 - vlx) * tau * (1 - e);
            s.y  = p.h + vly * t + (vy0 - vly) * tau * (1 - e);
            s.ax = (vlx - s.vx) / tau;
            s.ay = (vly - s.vy) / tau;
        } else {
            s.vx = vx0 + ax0 * t;
            s.vy = vy0 - p.g * t;
            s.x  = x0  + vx0 * t + ax0 * t * t / 2;
            s.y  = p.h + vy0 * t - p.g * t * t / 2;
            s.ax = ax0;
            s.ay = -p.g;
        }
        /* À l'impact, y vaut 0 exactement ; la vitesse est celle que le ballon
           a en touchant le sol. */
        if (T > 0 && t >= T) s.y = 0;
        return s;
    }

    /* Instant de l'impact. Posé au sol sans vitesse vers le haut, le ballon ne
       décolle pas : T reste nul. */
    var tSommet = tau > 0 ? tau * Math.log((vy0 - vly) / -vly) : vy0 / p.g;
    if (p.h > 0 || vy0 > 1e-9) {
        var tSol = (vy0 + Math.sqrt(vy0 * vy0 + 2 * p.g * p.h)) / p.g;
        if (tau > 0) {
            /* Après le sommet, y ne fait que décroître : une seule solution,
               encadrée puis resserrée par dichotomie. */
            var lo = tSommet, hi = tSol;
            while (etat(hi).y > 0) hi *= 2;
            for (var i = 0; i < 60; i++) {
                var mid = (lo + hi) / 2;
                if (etat(mid).y > 0) lo = mid; else hi = mid;
            }
            tSol = hi;
        }
        T = tSol;
    }
    return { T: T, etat: etat, ruptures: [], tSommet: tSommet };
}

/* ══════════════════════════════════════════════════
   DÉROULEMENT — commun aux deux onglets (s = sim ou simE)
══════════════════════════════════════════════════ */

function _point(s) {
    return { t: s.t, x: s.x, y: s.y, vx: s.vx, vy: s.vy, ax: s.ax, ay: s.ay, mass: s.mass };
}

function _poser(s, e) {
    s.t = e.t; s.x = e.x; s.y = e.y;
    s.vx = e.vx; s.vy = e.vy;
    s.ax = e.ax; s.ay = e.ay;
}

/* Ramène s au départ du trajet tr.
   pas : pas d'enregistrement des graphes ; ecartMin : distance entre deux
   points de la trajectoire tracée. */
function _initTrajet(s, tr, pas, ecartMin) {
    s._trajet   = tr;
    s._pas      = pas;
    s._ecartMin = ecartMin;
    _poser(s, tr.etat(0));
    s.trajPoints     = [{ x: s.x, y: s.y, t: 0 }];
    s.graphData      = [_point(s)];
    s.analysisPoints = [];
    s._prochainPoint = pas;
    s.ended = false;
    _regenererChrono(s);
}

/* Chronophotographie : un instantané à chaque multiple de Δt déjà passé */
function _regenererChrono(s) {
    s.chronoSnaps = [];
    if (s.displayMode === 'chrono' || s.displayMode === 'both') {
        for (var n = 0; n * s.deltaT <= s.t; n++) {
            var e = s._trajet.etat(n * s.deltaT);
            e.mass = s.mass;
            s.chronoSnaps.push(e);
        }
    }
    s.nextChronoTime = s.chronoSnaps.length * s.deltaT;
}

/* Avance s de dt secondes simulées, en s'arrêtant à chaque instant à
   enregistrer : point de graphe, instantané, rupture, impact. */
function _avancer(s, dt) {
    var tr     = s._trajet;
    var fin    = Math.min(s.t + dt, tr.T);
    var chrono = (s.displayMode === 'chrono' || s.displayMode === 'both');
    var tn, i, rupture;

    do {
        tn = Math.min(fin, s._prochainPoint);
        if (chrono) tn = Math.min(tn, s.nextChronoTime);
        rupture = false;
        for (i = 0; i < tr.ruptures.length; i++) {
            if (tr.ruptures[i] > s.t && tr.ruptures[i] <= tn) {
                tn = tr.ruptures[i];
                rupture = true;
                break;
            }
        }

        if (rupture) {
            /* Deux points au même instant, juste avant et juste après : la
               courbe de l'accélération s'interrompt là où elle saute. */
            _poser(s, tr.etat(tn, true));
            s.graphData.push(_point(s));
        }
        _poser(s, tr.etat(tn));
        if (rupture || tn >= s._prochainPoint) {
            var pt = _point(s);
            if (rupture) pt.saut = true;
            s.graphData.push(pt);
            s._prochainPoint = tn + s._pas;
        }

        var der = s.trajPoints[s.trajPoints.length - 1];
        if (rupture || Math.hypot(s.x - der.x, s.y - der.y) > s._ecartMin) {
            s.trajPoints.push({ x: s.x, y: s.y, t: s.t });
        }

        if (chrono && tn >= s.nextChronoTime) {
            s.chronoSnaps.push(_point(s));
            s.nextChronoTime = s.chronoSnaps.length * s.deltaT;
        }
    } while (tn < fin);

    if (s.t >= tr.T) {
        s.ended = true;
        s.trajPoints.push({ x: s.x, y: s.y, t: s.t });
        if (s.graphData[s.graphData.length - 1].t < s.t) s.graphData.push(_point(s));
    }
}

/* ─────────────────────────────────────────────────
   Rembobinage — la course se rejoue à l'envers

   L'état à l'instant visé se relit sur le trajet. Reste à défaire ce que la
   course a produit : la trajectoire tracée, la chronophotographie et les
   courbes des graphes en sont l'histoire, et les laisser derrière une balle
   qui recule montrerait un futur qu'elle n'a plus vécu. On les tronque au même
   instant, et la course redevient exactement ce qu'elle était en passant là la
   première fois — reprendre la lecture la poursuit sans couture.

   s.ended tombe au passage : une course rembobinée n'est plus finie, et le
   ballon resté au sol repartirait sinon pour toujours.
───────────────────────────────────────────────── */
function _reculer(s, dt) {
    var t = Math.max(0, s.t - dt);

    function tronquer(liste, garder) {
        while (liste.length > garder && liste[liste.length - 1].t > t) liste.pop();
    }
    /* Le premier point est le départ : il ne se retire pas. */
    tronquer(s.trajPoints, 1);
    tronquer(s.graphData, 1);
    tronquer(s.chronoSnaps, 0);
    s.nextChronoTime = s.chronoSnaps.length * s.deltaT;

    _poser(s, s._trajet.etat(t));
    /* La courbe se termine là où est le mobile */
    if (s.graphData[s.graphData.length - 1].t < t) s.graphData.push(_point(s));
    s._prochainPoint = t + s._pas;
    s.ended = false;
}

/* ─────────────────────────────────────────────────
   Champ de pesanteur : départ, avance, recul
───────────────────────────────────────────────── */
function resetSim() {
    var tr = trajetPesanteur(sim);
    _initTrajet(sim, tr, _pasEnregistrement(tr.T), 0.05);
    computeBounds();
}

/* Avance la simulation de dtReal secondes réelles */
function advanceSim(dtReal) {
    if (sim.paused || sim.ended) return;
    _avancer(sim, dtReal * sim.speedFactor);
}

/* Recule de dtReal secondes réelles, à la vitesse d'animation courante —
   le curseur Vitesse règle donc la marche arrière comme la marche avant. */
function rewindSim(dtReal) {
    _reculer(sim, dtReal * sim.speedFactor);
}

/* ── Bornes d'une grandeur, élargies au fil des valeurs lues ── */
function _elargir(b, v) {
    if (v < b.min) b.min = v;
    if (v > b.max) b.max = v;
}

/* ─────────────────────────────────────────────────
   computeBounds — parcourt le trajet complet et relève les extrêmes :
   ceux de la scène (xMin, xMax, yMax) et ceux des graphes.
   xMin est négatif quand le ballon part ou passe à gauche de l'axe y.
───────────────────────────────────────────────── */
function computeBounds() {
    var tr = sim._trajet, T = tr.T;
    var b = {
        t:  { min: 0, max: T || 1 },
        x:  { min: 0, max: 0.01 },
        y:  { min: 0, max: 0.01 },
        vx: { min: Infinity, max: -Infinity },
        vy: { min: Infinity, max: -Infinity },
        ax: { min: Infinity, max: -Infinity },
        ay: { min: Infinity, max: -Infinity },
        energy: { min: 0, max: 0 }
    };

    function lire(e) {
        _elargir(b.x,  e.x);  _elargir(b.y,  e.y);
        _elargir(b.vx, e.vx); _elargir(b.vy, e.vy);
        _elargir(b.ax, e.ax); _elargir(b.ay, e.ay);
        var ec  = 0.5 * sim.mass * (e.vx * e.vx + e.vy * e.vy);
        var epp = sim.mass * sim.g * e.y;
        _elargir(b.energy, ec);
        _elargir(b.energy, epp);
        _elargir(b.energy, ec + epp);
    }

    var N = 400;
    for (var i = 0; i <= N; i++) lire(tr.etat(T * i / N));
    if (tr.tSommet > 0 && tr.tSommet < T) lire(tr.etat(tr.tSommet));

    /* ── Scène ── */
    sim.maxT = T;
    sim.xMin = b.x.min;
    sim.xMax = b.x.min < 0 ? Math.max(b.x.max, 0.5, -0.15 * b.x.min) : Math.max(b.x.max, 2);
    sim.yMax = Math.max(b.y.max, sim.h + 1, 1);
    /* Bornes propres à ce run (avant fusion avec les runs sauvegardées) */
    sim._ownMaxT = sim.maxT;
    sim._ownXMin = sim.xMin;
    sim._ownXMax = sim.xMax;
    sim._ownYMax = sim.yMax;

    /* ── Graphes ── garanties minimales */
    if (b.x.min === 0) b.x.max = Math.max(b.x.max, 1);
    b.y.max = Math.max(b.y.max, sim.h + 1, 1);
    if (b.energy.min === b.energy.max) { b.energy.max += 1; }

    /* Ces bornes ne sont "en attente" que jusqu'au prochain Lancer : le graphe affiché
       (sim.graphBounds) n'est mis à jour qu'au lancement d'une run (voir commitGraphBounds). */
    sim._ownGraphBounds = b;
}

/* ─────────────────────────────────────────────────
   computeScale
   Appelée après computeBounds, quand on connaît la taille du canvas.
   margeX est la marge gauche réservée aux graduations. L'origine du repère s'y
   trouve tant que x reste positif, et se décale vers la droite dès que la
   scène comprend des abscisses négatives.
───────────────────────────────────────────────── */
function computeScale(canvasW, canvasH) {
    var availW = canvasW - sim.margeX - 20;
    var availH = canvasH - sim.originY - 30;
    var v  = sim.vue || sim;
    var sx = availW / ((v.xMax - v.xMin) * 1.05);
    var sy = availH / (v.yMax * 1.05);
    if (sim.axisMode === 'adapted') {
        sim.scaleX = Math.max(2, sx);
        sim.scaleY = Math.max(2, sy);
    } else {
        sim.scaleX = sim.scaleY = Math.max(2, Math.min(sx, sy));
    }
    sim.scale   = sim.scaleX;
    sim.originX = sim.margeX - v.xMin * sim.scaleX;
}

/* Cadre la scène sur les bornes courantes. Elles sont mémorisées à part :
   sim.xMin, xMax et yMax changent avec les réglages du prochain tir, alors
   qu'un redimensionnement de la fenêtre doit conserver la vue affichée. */
function cadrerVue(canvasW, canvasH) {
    sim.vue = { xMin: sim.xMin, xMax: sim.xMax, yMax: sim.yMax };
    computeScale(canvasW, canvasH);
}

/* ── Formatage nombre français ── */
function fmt(v, dec) {
    return v.toFixed(dec).replace('.', I18n.virgule);
}

/* ── Écriture scientifique française, sig chiffres significatifs (défaut 3) ── */
var _SUP_DIGITS = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','-':'⁻'};
function _toSup(n) {
    return String(n).split('').map(function(ch) { return _SUP_DIGITS[ch] || ch; }).join('');
}
function fmtSci(v, sig) {
    sig = sig || 3;
    if (v === 0) return '0';
    var sign = v < 0 ? '-' : '';
    var av   = Math.abs(v);
    var exp  = Math.floor(Math.log10(av));
    var dec  = sig - 1;
    var mant = av / Math.pow(10, exp);
    mant = parseFloat(mant.toFixed(dec));
    if (mant >= 10) { mant /= 10; exp += 1; }
    return sign + mant.toFixed(dec).replace('.', I18n.virgule) + '×10' + _toSup(exp);
}

/* ── Runs sauvegardées ── */
var savedRuns     = [];
var _nextSaveId   = 1;
var MAX_SAVED_RUNS = 5;
var SAVE_COLORS   = ['#e67e22', '#c0392b', '#27ae60', '#8e44ad', '#16a085'];

/* ══════════════════════════════════════════════════
   CHAMP ÉLECTRIQUE — particules + état + physique
══════════════════════════════════════════════════ */

/* Demi-hauteur fixe des armatures en mode perpendiculaire à l'axe x (m),
   indépendante de l'écartement "e" : axe y toujours affiché entre -15 et +15 cm. */
var PLATE_HALF_HEIGHT_PERP = 0.15;

/* Demi-hauteur physique du trou de passage dans les armatures perpendiculaires
   (même proportion que le trou dessiné dans draw.js, holeSz = platH2 * 0.18) */
var HOLE_HALF_HEIGHT_PERP = PLATE_HALF_HEIGHT_PERP * 0.18;

/* Champ E, écartement et pas de chronophotographie par défaut, propres à chaque
   mode d'armatures */
var E_DEFAULT_PARALLEL      = 1.5e4;
var E_DEFAULT_PERP          = -5.0e4;
var GAP_DEFAULT_PARALLEL    = 0.20;
var GAP_DEFAULT_PERP        = 0.10;
var DELTAT_DEFAULT_PARALLEL = 1e-9;
var DELTAT_DEFAULT_PERP     = 0.6e-9;

var PARTICLES = [
    { name: trad('Électron'),    q: -1.602e-19, m: 9.109e-31  },
    { name: trad('Positon'),     q:  1.602e-19, m: 9.109e-31  },
    { name: trad('Proton'),      q:  1.602e-19, m: 1.673e-27  },
    { name: trad('Noyau He²⁺'), q:  3.204e-19, m: 6.644e-27  },
    { name: trad('Ion H⁻'),     q: -1.602e-19, m: 1.674e-27  },
];

/* speedFactor = secondes simulées par seconde réelle (ex: 6e-9 = "6 ns/s").
   Cran par défaut (6 ns/s) calibré pour qu'un mouvement de ~12,6 ns (paramètres
   par défaut) se déroule en ~2 s réelles. */
var SPEED_VALUES_E = [6e-10, 1.5e-9, 3e-9, 6e-9];

/* ── Échelle de temps ──
   Selon v₀, E et la particule, le mouvement dure de quelques nanosecondes à
   plusieurs microsecondes. La vitesse d'animation et Δt sont multipliés par la
   puissance de 10 qui le garde observable : 1 jusqu'à 40 ns, 10 jusqu'à 400 ns,
   etc. Pendant « Tout rejouer », c'est le plus long des mouvements qui compte. */
function _facteurTempsE(T) {
    return T > 0 ? Math.pow(10, Math.max(0, Math.ceil(Math.log(T / 4e-8) / Math.LN10))) : 1;
}

function tempsE() {
    return _replaySessionActiveE ? _facteurTempsE(_replayMaxTE) : simE.temps;
}

function vitesseAnimE() {
    return simE.speedFactor * tempsE();
}

/* Vitesse au-delà de laquelle le calcul, non relativiste, n'est plus acceptable
   (écart de 6 % sur la quantité de mouvement à 10⁸ m/s) */
var V_MAX_E = 1e8;

var simE = {
    /* ── Paramètres physiques ── */
    particleIdx: 0,
    q:    -1.602e-19,
    mass:  9.109e-31,
    v0:    22.7e6,        // norme vitesse initiale (m/s)
    expV0: 7,             // exposant affiché pour v0 (5 à 7)
    alpha: 0,             // angle (degrés)
    E:     1.5e4,         // champ électrique (V/m)
    expE:  4,             // exposant affiché pour E (3 à 5)
    armatureMode: 'parallel-x',
    L:    0.085,          // longueur armatures parallèles (m)
    e:    0.20,           // écartement / distance entre plaques (m)
    /* ── Compatibilité draw.js (forces pesanteur = 0) ── */
    g: 0, windForce: 0, useFriction: false, k: 0,
    /* ── État courant ── */
    t: 0, x: 0, y: 0,
    vx: 0, vy: 0,
    ax: 0, ay: 0,
    paused: true, ended: false,
    speedFactor: 6e-9,
    temps: 1,             // échelle de temps (cf. _facteurTempsE)
    /* ── Options d'affichage ── */
    displayMode:   'chrono',
    showFieldE:    false,
    showFieldG:    false,
    showVecPos:    false,
    showVecVit:    true,
    showVecAcc:    false,
    showVecForces: false,
    showVecSumF:   false,
    hoverShowCoords: false,
    deltaT: 1e-9,
    /* ── Données run courant ── */
    trajPoints: [], chronoSnaps: [], graphData: [], analysisPoints: [],
    nextChronoTime: 0,
    /* ── Bornes ── */
    maxT: 0, xMax: 0, yMax: 0,
    graphBounds: null,
    _ownMaxT: 0, _ownXMax: 0, _ownYMax: 0, _ownGraphBounds: null,
    /* ── Graphe ── */
    graphMode: 'single', graphTab1: 'x(t)', graphTab2: 'y(t)',
    /* ── Vue canvas ── */
    scale: 1000, scaleX: 1000, scaleY: 5000,
    axisMode: 'adapted',
    originX: 65, originY: 200,
    viewMode: 'oxy', viewTrans: null, splitPhase: false,
    /* ── Échelles vecteurs (calculées par _echellesVecteursE) ── */
    vecScaleVit: 6e-6, vecScaleAcc: 1e-14, vecScaleForce: 2e17,
    /* ── Zoom (mode parallel-x uniquement) ── */
    zoomLevel: 0,     // 0 = affichage par défaut, <0 = dézoom, >0 = zoom sur les armatures
    /* ── Mémorise les paramètres communs propres à chaque mode d'armatures
       (particule, v0, alpha, E, écartement, deltaT), restaurés dans setArmatureModeE.
       deltaT y est donné pour une échelle de temps de 1 ── */
    _modeParams: {
        'parallel-x': { particleIdx: 0, v0: 22.7e6, alpha: 0, E: E_DEFAULT_PARALLEL,
                         e: GAP_DEFAULT_PARALLEL, deltaT: DELTAT_DEFAULT_PARALLEL },
        'perp-x':     { particleIdx: 0, v0: 22.7e6, alpha: 0, E: E_DEFAULT_PERP,
                         e: GAP_DEFAULT_PERP, deltaT: DELTAT_DEFAULT_PERP }
    },
};

/* ── Constantes de zoom (mode parallel-x) ── */
var ZOOM_STEP      = 0.05;  // 5 cm par cran (dézoom, sur l'axe y)
var ZOOM_MIN_LEVEL = -6;    // dézoom max : +30 cm de chaque côté sur y
var ZOOM_MAX_LEVEL =  3;    // zoom max (3 crans depuis le mode par défaut) : yMax = 0.10, xMax = L
var ZOOM_IN_MIN_YMAX = 0.10; // yMax au zoom maximal (inchangé quel que soit ZOOM_MAX_LEVEL)

/* ── yMax / xMax effectifs, en tenant compte du zoom ──
   (s = simE, ou l'alias "sim" pointant vers simE pendant le rendu) ── */
function _effYMaxE(s) {
    s = s || simE;
    if (s.armatureMode !== 'parallel-x') return s.yMax;
    if (s.zoomLevel <= 0) return s.yMax - s.zoomLevel * ZOOM_STEP;
    var frac = s.zoomLevel / ZOOM_MAX_LEVEL;
    return s.yMax - (s.yMax - ZOOM_IN_MIN_YMAX) * frac;
}

function _effXMaxE(s) {
    s = s || simE;
    if (s.zoomLevel <= 0) return s.xMax;
    /* Au zoom max (ZOOM_MAX_LEVEL), l'affichage se resserre sur les armatures
       (marge de 0,20 m retirée), en parallel-x comme en perp-x. */
    var frac = s.zoomLevel / ZOOM_MAX_LEVEL;
    return s.xMax - 0.20 * frac;
}

var savedRunsE       = [];
var _nextSaveIdE     = 1;
var _currentRunColorE = SAVE_COLORS[0];

/* Runs sauvegardées propres au mode d'armatures courant : les runs sauvegardées
   en parallel-x et en perp-x sont indépendantes, ne s'affichent/ne comptent
   jamais l'une pour l'autre. */
function _visibleSavedRunsE() {
    return savedRunsE.filter(function(r) { return r.armatureMode === simE.armatureMode; });
}

function _updateCurrentRunColorE() {
    var used = _visibleSavedRunsE().map(function(r) { return r.color; });
    /* Ne change la couleur de la run en cours que si elle n'est plus disponible
       (ex: vient d'être sauvegardée) — supprimer une autre run sauvegardée ne
       doit jamais réattribuer une couleur déjà en cours d'utilisation. */
    if (_currentRunColorE && used.indexOf(_currentRunColorE) === -1) return;
    _currentRunColorE = SAVE_COLORS.find(function(c) { return used.indexOf(c) === -1; }) || null;
}

function computeScaleE(canvasW, canvasH) {
    simE.originY = Math.round(canvasH / 2);
    var availW = canvasW - simE.originX - 20;
    var availH = canvasH - 60;
    /* xMax/yMax effectifs : prennent en compte le zoom (mode parallel-x uniquement) */
    var effXMax = _effXMaxE(simE);
    var effYMax = _effYMaxE(simE);
    var sx = effXMax > 0 ? availW / (effXMax * 1.05) : 1000;
    /* Marge de 3 cm au-dessus/en-dessous de la dernière graduation (±20 cm → ±23 cm affichés) */
    var sy = effYMax > 0 ? availH / (effYMax * 2 * 1.15) : 5000;
    simE.scaleX = Math.max(1, sx);
    simE.scaleY = Math.max(1, sy);
    simE.scale  = simE.scaleX;
}

/* ── Longueur des flèches ──
   Échelles fixes, pour qu'une flèche deux fois plus longue veuille dire une
   grandeur deux fois plus grande :
   • vitesse : une échelle par puissance de 10 de v₀, ou de la vitesse maximale
     si la particule est accélérée bien au-delà de v₀ ;
   • accélération et force : une échelle par particule et par puissance de 10
     de E, car E varie d'un facteur 1 000 d'un bout à l'autre du réglage.
   La force reste plus courte que l'accélération pour que les deux flèches,
   superposées, ne se confondent pas.
   Longueurs en px, pour une valeur de 1 devant la puissance de 10. */
var PX_VIT_PAR  = 18;   // vitesse, armatures parallèles
var PX_VIT_PERP = 24;   // vitesse, armatures perpendiculaires
var PX_ACC_E    = 28;   // accélération
var RAPPORT_F_A = 0.6;

function _echellesVecteursE() {
    var pxV  = simE.armatureMode === 'parallel-x' ? PX_VIT_PAR : PX_VIT_PERP;
    var vMax = _vitesseMaxE(simE);
    var expV = vMax > 0 ? Math.max(simE.expV0, Math.floor(Math.log(vMax) / Math.LN10)) : simE.expV0;
    var FRef = Math.abs(simE.q) * Math.pow(10, simE.expE);     /* force pour une mantisse de 1 */
    simE.vecScaleVit   = pxV / Math.pow(10, expV);
    simE.vecScaleAcc   = PX_ACC_E * simE.mass / FRef;
    simE.vecScaleForce = PX_ACC_E * RAPPORT_F_A / FRef;
}

function resetSimE() {
    var p = PARTICLES[simE.particleIdx];
    simE.q    = p.q;
    simE.mass = p.m;
    _echellesVecteursE();
    var tr = trajetElectrique(simE);
    simE.temps  = _facteurTempsE(tr.T);
    simE.deltaT = simE._modeParams[simE.armatureMode].deltaT * simE.temps;
    _initTrajet(simE, tr, tr.T / 300 || 1e-11, 2e-4);
    computeBoundsE();
}

/* ── Force électrique en un point (x,y) donné : nulle hors du condensateur ──
   cfg = {armatureMode, q, E, mass, L, e}. La tolérance fait que la force existe
   encore au point d'impact, sur l'armature même. */
function _fieldForceAt(cfg, x, y) {
    var inField = cfg.armatureMode === 'perp-x'
        ? (x >= 0 && x <= cfg.e)
        : (x >= 0 && x <= cfg.L && Math.abs(y) <= cfg.e / 2 * (1 + 1e-9));
    return {
        FEx:  (cfg.armatureMode === 'perp-x'     && inField) ? cfg.q * cfg.E : 0,
        FEy:  (cfg.armatureMode === 'parallel-x' && inField) ? cfg.q * cfg.E : 0,
        mass: cfg.mass
    };
}

/* Écran de détection : toujours à 20 cm de la sortie du condensateur */
var DISTANCE_ECRAN = 0.20;

/* Plus petit t > 0 tel que v·t + a·t²/2 = d (d ≠ 0) ; Infinity s'il n'existe pas */
function _dureePour(d, v, a) {
    var delta = v * v + 2 * a * d;
    if (delta < 0) return Infinity;
    var r = Math.sqrt(delta), best = Infinity, dens = [v + r, v - r];
    for (var i = 0; i < 2; i++) {
        var t = dens[i] !== 0 ? 2 * d / dens[i] : Infinity;
        if (t > 0 && t < best) best = t;
    }
    return best;
}

/* ── Trajet dans le condensateur, puis en ligne droite jusqu'à l'écran ──
   Deux phases à accélération constante : le mouvement se calcule exactement.
   fin : 'ecran', 'armature', 'retour' (ressort par où elle est entrée) ou
   'immobile' (ni vitesse, ni force). T vaut 0 si la particule ne part pas. */
function trajetElectrique(p) {
    var alphaRad = p.alpha * Math.PI / 180;
    var vx0 = p.v0 * Math.cos(alphaRad), vy0 = p.v0 * Math.sin(alphaRad);
    var a   = p.q * p.E / p.mass;
    var perp = p.armatureMode === 'perp-x';
    var phases = [{ t: 0, x: 0, y: 0, vx: vx0, vy: vy0, ax: perp ? a : 0, ay: perp ? 0 : a }];
    var T = 0, fin, t1, sortie;

    function dansPhase(ph, t) {
        var d = t - ph.t;
        return { t: t,
                 x: ph.x + ph.vx * d + ph.ax * d * d / 2,
                 y: ph.y + ph.vy * d + ph.ay * d * d / 2,
                 vx: ph.vx + ph.ax * d, vy: ph.vy + ph.ay * d,
                 ax: ph.ax, ay: ph.ay };
    }
    /* avant = true : à l'instant d'une rupture, état juste avant celle-ci */
    function etat(t, avant) {
        var ph = phases[0];
        if (phases.length > 1 && (avant ? t > phases[1].t : t >= phases[1].t)) ph = phases[1];
        return dansPhase(ph, t);
    }

    if (perp) {
        sortie = p.e;
        t1 = _dureePour(p.e, vx0, a);
        if (t1 === Infinity) {
            /* Freinée puis ramenée en arrière, ou incapable de partir */
            fin = (vx0 > 0 || a < 0) ? 'retour' : 'immobile';
            T   = vx0 > 0 ? -2 * vx0 / a : 0;
        }
    } else {
        sortie = p.L;
        t1 = vx0 > 0 ? p.L / vx0 : Infinity;
        var tPlaque = Math.min(_dureePour(p.e / 2, vy0, a), _dureePour(-p.e / 2, vy0, a));
        if (tPlaque <= t1 && tPlaque < Infinity) { fin = 'armature'; T = tPlaque; }
        else if (t1 === Infinity) fin = 'immobile';
    }

    if (!fin) {
        var s = etat(t1);
        s.x = sortie;
        if (perp && Math.abs(s.y) >= HOLE_HALF_HEIGHT_PERP) {
            fin = 'armature';
            T   = t1;
        } else {
            s.ax = 0; s.ay = 0;
            phases.push(s);
            fin = 'ecran';
            T   = t1 + DISTANCE_ECRAN / s.vx;
        }
    }
    return { T: T, etat: etat, fin: fin, ruptures: phases.length > 1 ? [phases[1].t] : [] };
}

/* ── Limite de validité du calcul ──
   Plus grande vitesse atteinte avec les réglages p : elle l'est au départ, à la
   sortie du champ ou à la fin. */
function _vitesseMaxE(p) {
    var tr = trajetElectrique(p), ts = [0, tr.T].concat(tr.ruptures), v = 0;
    for (var i = 0; i < ts.length; i++) {
        var e = tr.etat(ts[i]);
        v = Math.max(v, Math.hypot(e.vx, e.vy));
    }
    return v;
}

/* Valeur la plus proche de « voulu » qui laisse la particule sous V_MAX_E, les
   autres réglages étant conservés. pas : arrondi, du côté permis. */
function limiterReglageE(cle, voulu, pas) {
    var p = { armatureMode: simE.armatureMode, q: simE.q, mass: simE.mass,
              v0: simE.v0, alpha: simE.alpha, E: simE.E, L: simE.L, e: simE.e };
    function permis(v) { p[cle] = v; return _vitesseMaxE(p) <= V_MAX_E; }
    if (permis(voulu)) return voulu;

    var bon = (cle === 'E' || cle === 'v0') ? 0 : simE[cle], depart = bon, mauvais = voulu;
    if (!permis(bon)) return voulu;
    for (var i = 0; i < 50; i++) {
        var mid = (bon + mauvais) / 2;
        if (permis(mid)) bon = mid; else mauvais = mid;
    }
    if (cle === 'E') {
        if (bon === 0) return 0;
        pas = Math.pow(10, Math.floor(Math.log(Math.abs(bon)) / Math.LN10) - 1);
    }
    var n = Math.floor(Math.abs(bon - depart) / pas + 1e-9);
    return depart + (bon < depart ? -n : n) * pas;
}

/* ── Avance et recul ── */
function advanceSimE(dtReal) {
    if (simE.paused || simE.ended) return;
    _avancer(simE, dtReal * vitesseAnimE());
}

function rewindSimE(dtReal) {
    _reculer(simE, dtReal * vitesseAnimE());
}

/* ─────────────────────────────────────────────────
   computeBoundsE — bornes de la scène et des graphes, relevées sur le trajet
───────────────────────────────────────────────── */
function computeBoundsE() {
    var tr = simE._trajet, T = tr.T;
    var b = {
        t:  { min: 0, max: T || 1e-9 },
        x:  { min: 0, max: 0.001 },
        y:  { min: 0, max: 0.001 },
        vx: { min: Infinity, max: -Infinity },
        vy: { min: Infinity, max: -Infinity },
        ax: { min: Infinity, max: -Infinity },
        ay: { min: Infinity, max: -Infinity },
        ec: { min: Infinity, max: -Infinity }
    };

    function lire(e) {
        _elargir(b.x,  e.x);  _elargir(b.y,  e.y);
        _elargir(b.vx, e.vx); _elargir(b.vy, e.vy);
        _elargir(b.ax, e.ax); _elargir(b.ay, e.ay);
        _elargir(b.ec, 0.5 * simE.mass * (e.vx * e.vx + e.vy * e.vy));
    }

    var N = 400;
    for (var i = 0; i <= N; i++) lire(tr.etat(T * i / N));
    for (var j = 0; j < tr.ruptures.length; j++) lire(tr.etat(tr.ruptures[j]));

    /* ── Scène ── l'axe y va au moins jusqu'à ±20 cm (±15 cm entre armatures
       perpendiculaires), et plus loin si la particule s'en écarte davantage. */
    var perp = simE.armatureMode === 'perp-x';
    simE.xMax = (perp ? simE.e : simE.L) + DISTANCE_ECRAN;
    simE.yMax = Math.max(perp ? PLATE_HALF_HEIGHT_PERP : 0.20, b.y.max, -b.y.min);
    simE.maxT = T;
    simE._ownMaxT = simE.maxT;
    simE._ownXMax = simE.xMax;
    simE._ownYMax = simE.yMax;

    /* ── Graphes ── */
    if (b.ax.min === b.ax.max) { b.ax.min -= 1e12; b.ax.max += 1e12; }
    if (b.ay.min === b.ay.max) { b.ay.min -= 1e12; b.ay.max += 1e12; }
    if (b.ec.min === b.ec.max) { b.ec.max += Math.max(b.ec.max * 0.1, 1e-25); }
    /* Ces bornes ne sont "en attente" que jusqu'au prochain Lancer : le graphe affiché
       (simE.graphBounds) n'est mis à jour qu'au lancement d'une run (voir commitGraphBoundsE). */
    simE._ownGraphBounds = b;
}

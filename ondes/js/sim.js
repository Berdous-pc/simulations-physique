// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  sim.js — État global et physique de la simulation d'onde sonore
//  Chargé en PREMIER. Expose l'objet `sim` et toutes les fonctions
//  physiques utilisées par tube.js, graph.js et ui.js.
// ══════════════════════════════════════════════════════════════════════

'use strict';

// ── Formatage numérique ───────────────────────────────────────────────
// Convention française : séparateur décimal = virgule. À utiliser pour TOUT
// nombre affiché à l'élève (graduations d'axes, étiquettes de survol, readouts),
// aussi bien dans le DOM que dans les canvas.
function fmtFR(v, decimals) {
    var s = (decimals === undefined) ? String(v) : Number(v).toFixed(decimals);
    return s.replace('.', I18n.virgule);
}

// Comme fmtFR, mais avec un arrondi « logique » (moitié vers le haut) au lieu
// du toFixed brut : toFixed hérite des imprécisions binaires du flottant
// (ex. (1.235).toFixed(2) === "1.23" alors qu'on attend "1,24"). On corrige
// en ajoutant une épsilon avant l'arrondi, ce qui recale les valeurs qui
// tombent tout juste sous la moitié à cause de la représentation binaire.
function fmtFRRound(v, decimals) {
    if (!isFinite(v)) v = 0;
    var factor  = Math.pow(10, decimals);
    var rounded = Math.sign(v) * Math.round(Math.abs(v) * factor + 1e-9) / factor;
    return rounded.toFixed(decimals).replace('.', I18n.virgule);
}

// ── Tampon circulaire générique (séries y(t) / ΔP(t) des 3 onglets) ────
// Remplace push()+shift() sur un tableau d'objets : shift() décale tout le
// contenu en O(n) à chaque échantillon (300/s), pesant lourd sur la durée.
// Écriture ici en O(1) sur des Float32Array pré-allouées.
function _cbufMake(cap) {
    return { cap: cap, t: new Float32Array(cap), y: new Float32Array(cap), head: 0, n: 0 };
}
function _cbufPush(buf, t, y) {
    var i = (buf.head + buf.n) % buf.cap;
    buf.t[i] = t;
    buf.y[i] = y;
    if (buf.n < buf.cap) buf.n++;
    else                 buf.head = (buf.head + 1) % buf.cap;
}
function _cbufClear(buf) {
    buf.head = 0;
    buf.n    = 0;
}
// Index physique du i-ème point, du plus ancien au plus récent.
function _cbufIdx(buf, i) {
    var j = buf.head + i;
    return (j < buf.cap) ? j : j - buf.cap;
}
// Recalcule toutes les ordonnées du tampon à dates INCHANGÉES.
// Sert au déplacement des balises : plutôt que d'effacer la trace temporelle,
// on redemande « qu'aurait enregistré la balise si elle avait toujours été
// là ? » pour chaque instant déjà mémorisé. Le motif reste donc à l'écran et
// se décale simplement du nouveau retard de propagation — il « glisse » dans
// la fenêtre — avec l'atténuation de la nouvelle distance correctement
// appliquée (un simple décalage des dates ne le ferait pas).
function _cbufRebuild(buf, fn) {
    for (var i = 0; i < buf.n; i++) {
        var j = _cbufIdx(buf, i);
        buf.y[j] = fn(buf.t[j]);
    }
}

// ══════════════════════════════════════════════════════════════════════
//  Historique de la source — mécanique partagée par les onglets Son et Corde
//
//  Ces onglets ne recalculent PAS le champ à partir des réglages courants :
//  ils enregistrent ce que la source a réellement émis, échantillon par
//  échantillon, puis relisent cet historique en retard. C'est ce qui garantit
//  qu'une onde déjà partie ne peut plus être ni modifiée ni effacée par un
//  changement de réglage ou par une relance de la source.
//
//  Deux tampons circulaires parallèles :
//    • srcD — déplacement émis par la source, unité propre à l'onglet
//    • srcS — abscisse curviligne cumulée S(t) = ∫ c dt, soit la distance
//             totale parcourue depuis t = 0 par un front parti à t = 0
//
//  Un point situé à la distance x lit l'échantillon dont le S vaut S(t) − x :
//  inverser S revient à remonter au temps d'émission, ce qui reste exact même
//  si c a changé entre-temps.
//
//    • pas : 1/600 s de temps simulé → 240 points par période à la fréquence
//      max du tube (2,5 Hz), tracé lisse en toutes circonstances
//    • capacité : 40 s, soit largement le temps de trajet le plus long
//      (Corde : c_min ≈ 0,35 m/s sur 5 m ≈ 14 s ; Son : c_min ≈ 4,9 cm/s
//      sur 40 cm ≈ 8 s depuis le recalibrage ×½ de la célérité)
// ══════════════════════════════════════════════════════════════════════

var SRC_DT  = 1 / 600;
var SRC_CAP = Math.round(40 / SRC_DT);

function _srcAlloc(s) {
    if (!s.srcD) {
        s.srcD = new Float32Array(SRC_CAP);
        s.srcS = new Float64Array(SRC_CAP);
        s.srcA = new Float32Array(SRC_CAP);
        s.srcB = new Float32Array(SRC_CAP);
    }
}

// Index physique de l'échantillon n° k (k = 0 → le plus ancien)
function _srcIdx(s, k) {
    return (s.srcHead - s.srcN + k + SRC_CAP) % SRC_CAP;
}

// Index physique de l'échantillon n° 0. Les boucles de recherche s'en servent
// pour convertir un rang logique en index physique SANS modulo : la base est
// dans [0, SRC_CAP[ et le rang dans [0, SRC_CAP], donc leur somme déborde d'au
// plus un tour et une soustraction conditionnelle suffit. Le `%` de _srcIdx
// coûtait une division entière à chaque tour de dichotomie, soit une quinzaine
// par appel et quelques dizaines de milliers par frame (cf. _drawParticles).
function _srcBase(s) {
    var b = s.srcHead - s.srcN;
    return (b < 0) ? b + SRC_CAP : b;
}

// Plus grand rang logique lo tel que S(lo) ≤ sT, avec hi = lo + 1 en sortie.
// Dichotomie inchangée : même intervalle trouvé, mêmes valeurs interpolées —
// seul le calcul d'index change.
//
// Les deux appelants ont déjà écarté les bords (sT ≤ S(0) et sT ≥ S(n−1)), ce
// qui garantit n ≥ 2 ici : à n = 1 les deux tests portent sur le MÊME
// échantillon et l'un des deux a forcément rendu la main. C'est ce qui autorise
// les appelants à prendre iB = iA + 1 sans revalider.
function _srcFindLo(s, sT, n, base) {
    var lo = 0, hi = n - 1;
    while (hi - lo > 1) {
        var mid = (lo + hi) >> 1;
        var i   = base + mid;
        if (i >= SRC_CAP) i -= SRC_CAP;
        if (s.srcS[i] <= sT) lo = mid;
        else                 hi = mid;
    }
    return lo;
}

function _srcClear(s) {
    s.srcN      = 0;
    s.srcHead   = 0;
    s.srcTNew   = 0;
    s.srcSCur   = 0;
    s.lastEmitT = -1e9;
    s.srcKSmooth = 0;
    s.srcKHi     = 0;
    s.srcSeq++;
}

// Écrit un échantillon : d = déplacement émis, cAdvance = célérité courante
// dans l'unité de longueur de l'onglet (m/s pour la Corde, cm/s pour le Son).
// aux / aux2 = grandeurs auxiliaires figées à l'émission, propres à l'onglet.
// Le Son range le nombre d'onde dans aux et l'amplitude de référence de ΔP dans
// aux2 (cf. stepSourceSon) ; les Vagues y
// rangent la quadrature de la source et, dans aux2, l'amplitude du curseur au
// moment de l'émission (cf. stepSourceVagues). La Corde n'en a pas l'usage.
function _srcPush(s, t, d, cAdvance, aux, aux2) {
    _srcAlloc(s);
    if (d !== 0) s.lastEmitT = t;
    s.srcSCur += cAdvance * SRC_DT;
    s.srcD[s.srcHead] = d;
    s.srcS[s.srcHead] = s.srcSCur;
    s.srcA[s.srcHead] = aux  || 0;
    s.srcB[s.srcHead] = aux2 || 0;
    s.srcHead = (s.srcHead + 1) % SRC_CAP;
    if (s.srcN < SRC_CAP) s.srcN++;
    s.srcTNew = t;
    s.srcSeq++;
}

// S(t) : distance cumulée à l'instant t. Au-delà du dernier échantillon,
// extrapolation linéaire à la célérité courante (le point « vivant » des
// graphes est demandé à simTime, entre deux échantillons).
function _srcSAtTime(s, t, cNow) {
    var n = s.srcN;
    if (n === 0) return 0;
    if (t >= s.srcTNew) return s.srcSCur + cNow * (t - s.srcTNew);

    var tOld = s.srcTNew - (n - 1) * SRC_DT;
    if (t <= tOld) return s.srcS[_srcIdx(s, 0)];

    var f = (t - tOld) / SRC_DT;
    var k = Math.floor(f);
    if (k >= n - 1) return s.srcS[_srcIdx(s, n - 1)];
    var sA = s.srcS[_srcIdx(s, k)];
    var sB = s.srcS[_srcIdx(s, k + 1)];
    return sA + (sB - sA) * (f - k);
}

// Échantillon émis quand le front avait parcouru la distance sT : renvoie à la
// fois le déplacement (.d) et la grandeur auxiliaire (.a). S étant croissante
// (c > 0), on inverse par dichotomie. Un sT antérieur au plus ancien
// échantillon signifie que l'onde n'est pas encore arrivée : .d = 0.
//
// Objet de sortie réutilisé d'un appel à l'autre : la fonction est appelée
// quelques milliers de fois par frame, allouer y serait coûteux. La valeur
// renvoyée doit donc être consommée immédiatement.
var _srcOut = { d: 0, a: 0, b: 0 };

// Lecture brute du déplacement, sans extrapolation et sans toucher à _srcOut :
// c'est le point miroir dont _srcSampleAtS a besoin pour prolonger au-delà du
// dernier échantillon. sT y est toujours à l'intérieur de l'historique.
function _srcDLookup(s, sT) {
    var n = s.srcN;
    if (n === 0) return 0;
    if (sT <= s.srcS[_srcIdx(s, 0)]) return 0;

    var iLast = _srcIdx(s, n - 1);
    if (sT >= s.srcS[iLast]) return s.srcD[iLast];

    var base = _srcBase(s);
    var lo   = _srcFindLo(s, sT, n, base);
    var iA   = base + lo;      if (iA >= SRC_CAP) iA -= SRC_CAP;
    var iB   = iA + 1;         if (iB >= SRC_CAP) iB -= SRC_CAP;
    var span = s.srcS[iB] - s.srcS[iA];
    var f    = (span > 0) ? (sT - s.srcS[iA]) / span : 0;
    return s.srcD[iA] + (s.srcD[iB] - s.srcD[iA]) * f;
}

function _srcSampleAtS(s, sT) {
    _srcOut.d = 0;
    _srcOut.a = 0;
    _srcOut.b = 0;

    var n = s.srcN;
    if (n === 0) return _srcOut;

    if (sT <= s.srcS[_srcIdx(s, 0)]) return _srcOut;

    var iLast = _srcIdx(s, n - 1);
    if (sT >= s.srcS[iLast]) {
        // Au-delà du dernier échantillon émis : PROLONGEMENT LINÉAIRE, et non
        // gel de la dernière valeur. Ce cas n'est pas marginal — waveDeltaP y
        // tombe pour tout x < h, puisque sa différence centrée lit u(x − h).
        // Geler d y rendait u(x − h) identique pour tous ces x : ΔP devenait
        // constant sur les h premiers pixels, d'où le petit trait horizontal
        // collé à la membrane, et la marche à x = h. On extrapole en miroir
        // autour du dernier échantillon — d(S+e) ≈ 2·d(S) − d(S−e) — exact
        // pour une pente constante et d'erreur O(e²) comme la DFC elle-même
        // (e ≤ h ≈ λ/40, donc ~1 %).
        var e = sT - s.srcS[iLast];
        _srcOut.d = 2 * s.srcD[iLast] - _srcDLookup(s, s.srcS[iLast] - e);
        _srcOut.a = s.srcA[iLast];
        _srcOut.b = s.srcB[iLast];
        return _srcOut;
    }

    // Plus grand k tel que S(k) ≤ sT
    var base = _srcBase(s);
    var lo   = _srcFindLo(s, sT, n, base);
    var iA   = base + lo;      if (iA >= SRC_CAP) iA -= SRC_CAP;
    var iB   = iA + 1;         if (iB >= SRC_CAP) iB -= SRC_CAP;
    var span = s.srcS[iB] - s.srcS[iA];
    var f    = (span > 0) ? (sT - s.srcS[iA]) / span : 0;

    _srcOut.d = s.srcD[iA] + (s.srcD[iB] - s.srcD[iA]) * f;
    _srcOut.a = s.srcA[iA] + (s.srcA[iB] - s.srcA[iA]) * f;
    _srcOut.b = s.srcB[iA] + (s.srcB[iB] - s.srcB[iA]) * f;
    return _srcOut;
}

function _srcDAtS(s, sT) {
    return _srcSampleAtS(s, sT).d;
}

// « Au repos » = plus rien n'est émis, et la dernière perturbation émise a eu
// le temps de traverser toute la longueur affichée. Sert à décider si l'on
// peut réinitialiser la fenêtre du graphe temporel sans couper une courbe.
function _srcIsQuiet(s, length, c) {
    if (s.sinusoidalActive || s.periodicActive || s.impulses.length > 0) return false;
    if (c <= 0) return true;
    return (s.simTime - s.lastEmitT) > length / c;
}

// ══════════════════════════════════════════════════════════════════════
//  Rigidité κ → module de compressibilité K
//
//  Le curseur du panneau n'affiche plus K directement mais une RIGIDITÉ
//  κ ∈ [0, 1], dont K est dérivé. Trois raisons.
//
//  ── 1. L'ancien curseur était numériquement muet ─────────────────────
//  Il allait de K = 5 à K = 10 : à ρ fixé, c = √(K/ρ) variait donc de ×1,41
//  sur toute sa course, quand le curseur ρ en donnait ×2,45. Le paramètre
//  le plus important physiquement était le plus timide à l'écran, et on ne
//  voyait pratiquement rien bouger en le manipulant.
//
//  ── 2. κ dit ce que K est, microscopiquement ─────────────────────────
//  K est la manifestation macroscopique des interactions intermoléculaires.
//  Dans un gaz il vaut γP — faible, dominé par l'agitation thermique ; dans
//  un liquide ou un solide il est énorme, dominé par la branche répulsive
//  du potentiel de paire. L'axe « souple → rigide » est donc le bon axe, et
//  c'est celui que le nuage de particules pourra illustrer (cf. bloc 3 :
//  agitation et ordre positionnel pilotés par κ).
//
//  ── 3. Mais κ = 0 n'est PAS K = 0 ────────────────────────────────────
//  Un gaz parfait n'a pas un module de compressibilité nul : il vaut γP, et
//  le son s'y propage très bien — c'est le cas d'école à 340 m/s. À K = 0 il
//  n'y aurait plus d'onde du tout. La correspondance est donc affine en
//  log, entre deux bornes toutes deux non nulles :
//
//      K(κ) = K_GAZ × (K_SOLIDE / K_GAZ)^κ
//
//  Géométrique et non linéaire, pour que le curseur soit régulier en log c
//  — donc perceptivement régulier, puisque c ∝ √K.
//
//  ── Pourquoi un rapport de 9 et non de 400 ───────────────────────────
//  Gaz → acier, c'est ×20 sur c dans la réalité. Le prendre au pied de la
//  lettre casserait l'affichage : monter c monte λ, et le contraste des
//  bandes de compression se lit sur ak = A·k = 2πA/λ. À κ = 1 il ne
//  resterait qu'une fraction de longueur d'onde dans le tube et le gain
//  d'affichage (cf. _sonDisplayGain) travaillerait à fond, donc de façon
//  entièrement artificielle. Le rapport 9 sur K donne ×3 sur c : le double
//  de l'ancien curseur, dans le domaine où le rendu tient encore. Le
//  curseur est qualitatif, et c'est assumé.
//
//  Budget de longueurs d'onde, en λ/L (L = longueur du tube) :
//
//                                         avant (K 5→10)   après (κ 0→1)
//    défaut ρ=1, f au défaut                   0,41            0,41
//    curseur au mini, reste par défaut         0,37            0,28
//    curseur au maxi, reste par défaut         0,53            0,84
//    beaucoup de λ    (ρ=3, f maxi)            0,06            0,05
//    une seule onde   (ρ=1, f mini)            1,58            2,53
//    coin extrême     (ρ=0,5, f mini)          2,24            3,58
//
//  (Table écrite à l'époque où f allait de 0,5 à 5 Hz avec un défaut à
//  1,5 Hz. Le recalibrage ×½ de la célérité, plus bas, a divisé par 2 à la
//  fois c et la plage de f : λ = c/f est donc inchangée, et la table reste
//  valable telle quelle.)
//
//  Le défaut est conservé au centième, et les deux régimes qui comptent —
//  « plein de λ à l'écran » et « à peine une onde » — restent atteignables.
//  Ce qui se dégrade est le COIN où l'on empile κ maxi, ρ mini et f mini :
//  il n'y montre plus qu'un peu plus du quart d'une onde, contre presque la
//  moitié avant. Ce coin était déjà dégénéré ; il l'est un peu plus. C'est
//  le prix du rapport 9, et le seul moyen de le réduire serait de resserrer
//  ce rapport — au détriment de la course du curseur, qui est justement ce
//  qu'on cherchait à récupérer.
// ══════════════════════════════════════════════════════════════════════

//  ── Recalibrage ×½ de la célérité ────────────────────────────────────
//  Les deux bornes ont été divisées par 4 (2,85 → 0,7125 et 25,6 → 6,4) :
//  c = √(K/ρ) est donc divisée par 2 sur TOUTE la plage, et l'onde traverse
//  le tube en ~3,2 s au lieu de ~1,6 s. Le rapport 9 est conservé, donc la
//  course du curseur κ vaut toujours ×3 sur c.
//
//  À fréquence inchangée, λ = c/f aurait été divisée par 2 partout : au
//  réglage par défaut la bande serait tombée de 16 à 8 espacements de
//  particules, sous DENS_LAM_COMFY_SP, et tout le haut du curseur f serait
//  passé sous DENS_LAM_TIGHT_SP — du voile bleu sans structure lisible dans
//  le nuage. La plage de f a donc été divisée par 2 elle aussi (index.html :
//  0,25–2,5 Hz, défaut 0,75) : λ retrouve exactement son budget d'avant,
//  borne pour borne, et seul le TEMPS de propagation est ralenti. Ce qui est
//  perdu, ce sont les fréquences au-delà de 2,5 Hz, qui étaient déjà dans le
//  régime où les particules ne montraient plus rien.
var K_GAZ         = 0.7125; // κ = 0 — gaz : K = γP, faible mais NON NUL
var K_SOLIDE      = 6.4;    // κ = 1 — matière condensée (rapport 9 → c ×3)
var KAPPA_DEFAULT = 0.35;   // → K ≈ 1,54, soit le quart de l'ancien 6,15

function kappaToK(kappa) {
    var k = Math.max(0, Math.min(1, kappa));
    return K_GAZ * Math.pow(K_SOLIDE / K_GAZ, k);
}

// ── Constantes de calibration ─────────────────────────────────────────
// Valeurs par défaut des paramètres (pour calibrer C_BASE à la resize)
var K_DEFAULT        = kappaToK(KAPPA_DEFAULT);   // ≈ 1,54
var RHO_DEFAULT      = 1.0;   // masse volumique par défaut
// C_DISPLAY_FACTOR : c_norm * C_DISPLAY_FACTOR = célérité affichée en cm/s
// sqrt(K_DEFAULT/RHO_DEFAULT) * 10 = sqrt(1,54) * 10 ≈ 12,4 cm/s par défaut
var C_DISPLAY_FACTOR = 10.0;
// Longueur physique du tube représentée par tubeLength pixels
var TUBE_LENGTH_CM   = 40.0;
// C_BASE : px/s par unité de c_norm — recalibré dans tube.js resize()
// Cible : onde traverse le tube (~700px) en ~8s avec c_norm=2 → C_BASE ≈ 700/(8*2) ≈ 43
var C_BASE           = 43.0;
// Durée de l'impulsion = 1 période complète (aller-retour membrane)
// Valeur réduite (0.6 s) pour un paquet d'onde compact et bien visible
var T_IMPULSE        = 0.6;   // secondes de temps simulé

// ── Durée d'impulsion propre au tube (son) ────────────────────────────
//  Le paquet d'impulsion n'a pas de fréquence : son étendue spatiale vaut
//  c × T, et c'est elle qui joue le rôle de λ pour tout le rendu — nombre
//  d'onde figé à l'émission, gain d'affichage, finesse du dégradé.
//
//  Le contraste réellement affiché vaut ak_disp = min(clamp(A·k), maxPx·k)
//  (cf. _sonDisplayGain) : aux étendues larges c'est le plafond absolu
//  maxPx·k qui mord, donc ak_disp y est INVERSEMENT proportionnel à c × T.
//  Avec l'ancien couple (c pleine vitesse, T = 0,6 s) le paquet faisait
//  ≈ 0,37 L et n'affichait qu'ak ≈ 0,49 — soit à peine au-dessus d'AK_MIN :
//  des zones de compression et de dilatation molles.
//
//  Depuis que c est divisée par 2, garder T = 0,6 s rétrécirait le paquet de
//  moitié (0,19 L) ; le doubler à 1,2 s le laisserait à sa largeur d'avant,
//  mais aussi à son contraste mou. On prend le point intermédiaire qui
//  SATURE le plafond de contraste : T tel que c × T ≈ 0,20 L, ce qui amène
//  ak_disp sur AK_CAP = 0,90, sa valeur maximale. Le paquet fait alors
//  ≈ 0,20 L, soit environ huit espacements de particules : encore résolu par
//  le nuage, et juste sous DENS_LAM_COMFY_SP, si bien que le voile de
//  densité apporte en prime un peu de teinte là où la compression est la
//  plus forte. Descendre plus bas ne gagnerait plus rien sur l'intensité
//  (l'écrêtage par AK_CAP a déjà pris la main) et ne ferait que rétrécir le
//  paquet.
//
//  Constante distincte de T_IMPULSE, qui reste celle de la corde et des
//  vagues : leur calibrage n'a aucune raison de suivre celui du tube.
var T_IMPULSE_SON    = 0.65;  // secondes de temps simulé
// Nombre max de points enregistrés pour ΔP(t)
var DP_MAX_POINTS    = 1600;  // 300 pts/s × 5 s + marge → courbes lisses sur la fenêtre entière
// Aire disponible par particule à la hauteur de référence H_ref, en px² : fixe
// le nombre de particules (cf. particleCount) et, par là, le grain du nuage.
// Ne dépend plus de ρ, qui pilote désormais le rayon (cf. particleRadius).
//
// ── Pourquoi 32 et non 113 ────────────────────────────────────────────
// À 113, le nuage comptait 2,84 espacements par longueur d'onde au coin le
// plus serré du domaine (κ = 0, ρ = 3, f = 5 Hz, λ ≈ 34 px) : moins d'une
// colonne et demie par demi-onde. Il n'y avait tout simplement pas assez de
// colonnes pour DESSINER une bande de compression, et le diamètre des points
// atteignait le quart de λ. Le seuil déclaré ailleurs dans le code est de
// 4,2 espacements par λ (DENS_LAM_TIGHT_SP, tube.js) : on était dessous.
// 32 le ramène à 3,90 espacements, tout près du seuil ; 24 l'y amènerait
// exactement (4,19), mais au prix d'un effectif ×2,2 et d'un rayon qui touche
// le plancher de 1,6 px sur un tube écrasé. Arbitrage tranché à l'œil.
//
// Les deux symptômes ont le même remède, et c'est celui-ci : à φ constant
// (φ = FILL_REF × s(ρ)², l'effectif s'y simplifie exactement), densifier
// rétrécit les points ET resserre le grain. 32 porte le coin serré à 3,90
// espacements par λ et ramène le diamètre à λ/5, sans toucher d'un pouce à
// l'encre — donc sans rien rendre du contraste gagné par s(ρ).
//
// Effet de bord heureux : à ρ = 1 le rayon revient à 2,6 px, exactement la
// taille d'avant le relèvement de φ. Le nuage a doublé d'encre sans
// que les points aient grossi.
//
// Limite basse atteinte ici : sur un tube très écrasé (H ≈ 120 px) et à
// ρ = 0,5, r tombe à 1,68 px et frôle le plancher de lisibilité de 1,6 px. On
// ne peut donc plus guère densifier sans revoir ce plancher : à slot = 24 il
// prend déjà la main, et φ y dépasse alors la loi s(ρ).
//
// Pourquoi ρ = 3 était le coin fautif : ρ fait grossir les points ET
// raccourcir la longueur d'onde, puisque c = √(K/ρ) donne λ ∝ 1/√ρ. Les
// deux effets conspirent, et c'est pour ça que la limite se voit là.
var COL_SLOT_PX2     = 32;    // → espacement ≈ 8,7 px à H = 245 ; c'est le levier
                              //   à bouger pour densifier le nuage sans
                              //   regrossir les points (cf. particleRadius)

// ── État global de la simulation ──────────────────────────────────────
var sim = {

    // ── Contrôle de l'animation ─────────────────────────────────────
    paused      : false,   // démarre en marche (agitation thermique visible)
    simTime     : 0,       // temps simulé cumulé (s)

    // ── Mode source : null | 'impulse' | 'sinus' ────────────────────
    sourceMode        : null,   // aucun mode actif au chargement
    impulsePropagating: false,  // true = une impulsion est en cours de propagation
    sourceActiveUntil : 0,      // fin du mouvement de la membrane (mode Impulsion)

    // ── Source — composante sinusoïdale ─────────────────────────────
    //  sinPhase : phase accumulée (rad), jamais recalculée depuis un instant
    //  de départ — changer f n'introduit donc aucun saut de phase.
    sinusoidalActive : false,    // oscillation en cours
    sinPhase         : 0,

    // ── Enveloppe de démarrage / d'arrêt de la source continue ──────────
    //  sonEmitMode : signal RÉELLEMENT émis, extinction comprise. Il survit
    //  donc à sinusoidalActive le temps de la descente.
    //  sonEnv : progression de l'enveloppe dans [0, 1] (cf. stepSourceSon).
    sonEmitMode : null,
    sonEnv      : 0,

    // ── Source — impulsions (superposables) ─────────────────────────
    // Chaque entrée : { startTime }  (1 période de sinus = T_IMPULSE_SON)
    impulses : [],

    // ── Historique de la source (cf. _srcPush / _srcDAtS) ────────────
    //  srcD est enregistré NORMALISÉ (sans dimension, dans [−1, 1]) et non
    //  en pixels : memAmplitude est recalibrée à chaque resize, et une
    //  amplitude figée en pixels ne suivrait pas le redimensionnement.
    //  srcS progresse en centimètres, l'unité physique du tube.
    srcD    : null,
    srcS    : null,
    srcN    : 0,
    srcHead : 0,
    srcTNew : 0,
    srcSCur : 0,
    srcA    : null,   // nombre d'onde figé à l'émission (rad/cm)
    srcSeq  : 0,
    lastEmitT : -1e9,
    srcKHi     : 0,   // plus grand k encore présent dans le tube (cf. sonFinestFeaturePx)
    srcKSmooth : 0,   // k émis, relaxé (cf. stepSourceSon) ; 0 = à recaler
    srcEmitting      : false,  // la source son émettait au pas précédent

    // ── Paramètres physiques du milieu ───────────────────────────────
    freq        : 0.75,           // fréquence de la sinusoïdale (Hz)
    rho         : RHO_DEFAULT,    // masse volumique (u.s.)
    kappa       : KAPPA_DEFAULT,  // rigidité du milieu ∈ [0,1] — CE QUE PORTE
                                  //   le curseur ; K en est dérivé
    K           : K_DEFAULT,      // module de compressibilité (u.s.), = kappaToK(kappa)
    attenuation : 0.0,            // coefficient d'atténuation (0 = aucun, 1 = fort)

    // ── Propriétés dérivées (recalculées par updateCelerite) ─────────
    c_sim : 0,    // célérité en px/s (pour l'animation)
    c_cms : 0,    // célérité en cm/s (affichée à l'utilisateur)

    // ── Amplitude de la membrane (recalibrée dans tube.js resize) ────
    memAmplitude : 10,    // px

    // ── Particules — modèle lagrangien continu ───────────────────────
    // Chaque particule : { x0 (position de repos en px depuis tubeLeft),
    //                      selected, ry (position y en [0,1], gelée en pause) }
    // N indépendant de ρ (ρ pilote le rayon). Domaine [0, tubeLength + 2×memAmplitude].
    // Position affichée : tubeLeft + x0 + waveDisplacementDisplay(x0, t)
    cols              : [],
    colsSig           : null,    // géométrie pour laquelle cols a été construit
    colsL             : 0,       // tubeLength correspondante (transposition sélection)
    selectionMode     : false,   // mode sélection par proximité actif
    selectionRadius   : 25,      // px, rayon de sélection (recalculé dans initCols)

    // ── Balises (lignes verticales draggables dans le tube) ──────────
    // frac = position relative (0–1) le long du tube — utilisée pour
    // recalculer x au resize et garder la balise à distance constante
    // de la membrane, indépendamment de la largeur du canvas.
    beacon1 : { active: false, x: 0, frac: 0.30 },   // balise 1 (orange)
    beacon2 : { active: false, x: 0, frac: 0.65 },   // balise 2 (vert)

    // Trace ΔP(t) à recalculer au prochain rendu (balise déplacée) —
    // cf. rebuildDptData
    dptDirty1 : false,
    dptDirty2 : false,

    // ── Flèche de longueur d'onde (draggable horizontalement) ─────────
    // lambdaX = abscisse écran de l'extrémité gauche de la flèche ;
    // lambdaFrac = même position en relatif (0–1) le long du tube, utilisée
    // pour recalculer lambdaX au resize (comme les balises). La largeur,
    // elle, n'est jamais stockée : recalculée à chaque frame depuis c_sim
    // et freq, pour suivre en direct tout changement de λ.
    lambdaVisible : false,
    lambdaX       : 0,
    lambdaFrac    : 0.08,

    // ── Géométrie du tube (renseignée par tube.js resize) ────────────
    tubeLeft   : 0,
    tubeRight  : 0,
    tubeTop    : 0,
    tubeBottom : 0,
    tubeLength : 0,    // = tubeRight − tubeLeft (px)

    // ── Mode coloriage par pression ─────────────────────────────────
    pressureColorMode : false,   // true = particules et fond colorés selon ΔP

    // ── Données graphes ──────────────────────────────────────────────
    //  dpxX/dpxY (Float32Array) : snapshot ΔP(x) courant, partagé par le
    //  tracé et le hover snappé — dpxSig évite de le recalculer quand rien
    //  n'a changé (typiquement en pause).
    graphMode : 'dpx',   // 'dpx' (spatial) | 'dpt' (temporel)
    dpxX      : null,
    dpxY      : null,
    dpxN      : 0,
    dpxSig    : null,
    dptBuf1   : null,    // tampon circulaire — série temporelle balise 1
    dptBuf2   : null,    // tampon circulaire — série temporelle balise 2
    // Horloge du graphe ΔP(t) : null tant qu'aucune source n'a été activée
    // depuis le dernier changement de mode/RAZ (graphe en attente) ; sinon
    // simTime au moment de la 1ère activation (origine de la fenêtre glissante).
    dptTimeOrigin : null,
    dptArmedMode  : null,   // mode ('impulse' | 'sinus') pour lequel dptTimeOrigin est valide

    // ── Vue graphe ΔP(t) ─────────────────────────────────────────────
    graphView        : { xMin: 0, xMax: 5, yMin: -1, yMax: 1 },
    graphCursorMode  : false,

    // ── Vue graphe ΔP(x) ─────────────────────────────────────────────
    graphDpxYMin : -1,
    graphDpxYMax :  1,

    // ── Options : zone graphe affichée ou non (désactivé par défaut) ──
    graphVisible     : false,
};

// ══════════════════════════════════════════════════════════════════════
//  Calcul de la célérité
// ══════════════════════════════════════════════════════════════════════

function updateCelerite() {
    if (sim.rho <= 0) return;
    var c_norm = Math.sqrt(sim.K / sim.rho);   // vitesse normalisée (u.s./s)
    sim.c_sim  = c_norm * C_BASE;              // px/s
    sim.c_cms  = c_norm * C_DISPLAY_FACTOR;    // cm/s (affiché)
}

// Le tube est « au repos » : cf. _srcIsQuiet.
function sonIsQuiet() {
    return _srcIsQuiet(sim, TUBE_LENGTH_CM, sim.c_cms);
}

// ══════════════════════════════════════════════════════════════════════
//  Avancement de la source son (membrane) d'un pas SRC_DT
//
//  Appelé à pas fixe par la boucle d'animation (ui.js). C'est le SEUL
//  endroit où l'on consulte freq / c : une fois l'échantillon écrit, il est
//  figé. Bouger un curseur n'affecte donc que la suite de l'émission, jamais
//  l'onde déjà présente dans le tube.
//
//  Le déplacement est enregistré NORMALISÉ (sans dimension) ; il est remis à
//  l'échelle par memAmplitude au moment de la lecture, ce qui laisse le
//  redimensionnement de la fenêtre agir correctement sur toute l'onde.
// ══════════════════════════════════════════════════════════════════════

function stepSourceSon(t) {
    var d = 0;

    // ── Enveloppe de démarrage / d'arrêt de la source continue ────────
    // Une sinusoïde démarrée brutalement est continue en u, mais PAS en
    // ∂u/∂x — or c'est ∂u/∂x que l'élève voit (densité des particules) et
    // que trace le graphe ΔP. Le tout premier lobe de compression arrivait
    // donc avec un bord franc et ne mesurait qu'un QUART de longueur d'onde
    // au lieu d'une demie ; l'arrêt produisait la même coupure nette à
    // l'arrière du train d'ondes.
    // On module donc l'amplitude par une enveloppe demi-cosinus étalée sur
    // exactement UNE période : la source démarre et s'arrête comme un vrai
    // haut-parleur, dont la membrane ne peut pas accélérer instantanément.
    // Passé cette période, le signal est une sinusoïde pure — la longueur
    // d'onde reste donc mesurable partout ailleurs.
    var wantMode = sim.sinusoidalActive ? 'sinus' : null;

    // Changer de type de source pendant l'extinction : on repart de zéro
    // plutôt que de faire hériter la nouvelle forme de l'enveloppe en cours.
    if (wantMode && wantMode !== sim.sonEmitMode) {
        sim.sonEmitMode = wantMode;
        sim.sonEnv      = 0;
    }

    var envStep = Math.max(0.2, sim.freq) * SRC_DT;   // 1 période pour 0 → 1
    if (wantMode) {
        sim.sonEnv = Math.min(1, sim.sonEnv + envStep);
    } else if (sim.sonEmitMode) {
        sim.sonEnv = Math.max(0, sim.sonEnv - envStep);
        if (sim.sonEnv === 0) sim.sonEmitMode = null;
    }
    var env = (1 - Math.cos(Math.PI * sim.sonEnv)) / 2;

    // ── Composante sinusoïdale : phase accumulée ──────────────────────
    if (sim.sonEmitMode === 'sinus') {
        sim.sinPhase += 2 * Math.PI * sim.freq * SRC_DT;
        if (sim.sinPhase > 2 * Math.PI) sim.sinPhase -= 2 * Math.PI;
        d += env * Math.sin(sim.sinPhase);
    }

    // ── Composantes impulsions (superposables) ────────────────────────
    // Forme du déplacement membranaire : (1 − cos(2π × τ/T)) / 2
    // → démarre à 0, monte doucement, revient à 0 en T (enveloppe demi-cosinus).
    // Sa dérivée spatiale (= ΔP dans le graphe) est un sinus pur sur [0, 2π] :
    // compression (+) puis détente (−), exactement 1 période propre.
    var impulsion = false;
    for (var i = 0; i < sim.impulses.length; i++) {
        var tau = t - sim.impulses[i].startTime;
        if (tau >= 0 && tau <= T_IMPULSE_SON) {
            impulsion = true;
            d += (1 - Math.cos(2 * Math.PI * tau / T_IMPULSE_SON)) / 2;
        }
    }

    // ── Nombre d'onde figé à l'émission (rad/cm) ──────────────────────
    // C'est lui qui, à la lecture, fixera le gain d'affichage des colonnes
    // (cf. _sonDisplayGain). L'enregistrer par échantillon est indispensable :
    // un gain global recalculé à partir de la fréquence COURANTE redimensionnait
    // d'un coup les zones de compression dans tout le tube dès qu'on touchait
    // au curseur f. En cm⁻¹ pour survivre aux redimensionnements de fenêtre.
    var freqEff = (sim.sourceMode === 'impulse') ? 1.0 / T_IMPULSE_SON : sim.freq;
    var kTarget = (sim.c_cms > 0) ? 2 * Math.PI * freqEff / sim.c_cms : 0;

    // ── Pourquoi k est RELAXÉ et non pris à sa valeur instantanée ──────
    // Aux réglages courants, A·k dépasse largement AK_CAP : le gain vaut donc
    // AK_CAP/(A·k) et l'amplitude AFFICHÉE est proportionnelle à λ, c'est-à-dire
    // à 1/k (cf. _sonDisplayGain). Écrire le k instantané faisait qu'un cran de
    // curseur — f, κ ou ρ, tous trois passent par k — changeait cette amplitude
    // d'un échantillon au suivant, soit sur c×SRC_DT ≈ 0,1 cm : une MARCHE dans
    // u(x). Or ce que l'élève voit est ∂u/∂x (densité des points) : une marche y
    // produit une dérivée quasi infinie, donc une fausse bande de compression,
    // qui partait ensuite se promener le long du tube. Un glissement de curseur
    // en écrivait une par frame. La même marche déchirait le voile de densité
    // (sonDisplayAkAt) et l'échelle du graphe ΔP (waveDeltaP), qui lisent tous
    // deux ce même k.
    //
    // On relaxe donc k vers sa cible avec une constante de temps de l'ordre de
    // la période : la marche devient une rampe étalée sur ≈ λ, sous le seuil de
    // visibilité de la dérivée. Ce qui est lissé n'est QUE le gain de
    // lisibilité — la phase, la forme du signal et la longueur d'onde réellement
    // mesurable à l'écran sont inchangées, puisqu'elles viennent de srcD et de
    // l'odomètre srcS. L'écart au k vrai ne dure qu'une période.
    var SRC_K_TAU = 0.30;   // s
    if (!(sim.srcKSmooth > 0)) sim.srcKSmooth = kTarget;
    // Silence : on RECALE au lieu de relaxer. Sans ça, une émission reprise
    // après une pause héritait du k de la précédente et démarrait avec un gain
    // faux le temps de la relaxation. Le premier pas d'une émission recale
    // aussi : au repos, la cible suit le curseur f, pas la durée d'une
    // impulsion, et le pic de celle-ci dépassait 1 sur le graphe ΔP. Le
    // déplacement part de 0 : ce saut de k ne fait aucune marche dans u(x).
    var emitting = (sim.sonEmitMode !== null) || (d !== 0);
    if (!emitting || !sim.srcEmitting) {
        sim.srcKSmooth = kTarget;
    } else if (kTarget > 0) {
        sim.srcKSmooth += (kTarget - sim.srcKSmooth) *
                          (1 - Math.exp(-SRC_DT / SRC_K_TAU));
    }
    sim.srcEmitting = emitting;
    var k_cm = sim.srcKSmooth;

    // ── Enveloppe « attaque immédiate, relâchement lent » sur k ────────
    // Dimensionne l'échantillonnage du dégradé de fond (cf.
    // sonFinestFeaturePx). Le relâchement suit une traversée du tube, L/c :
    // c'est le temps que met la structure la plus fine à quitter l'écran.
    if (k_cm > sim.srcKHi) {
        sim.srcKHi = k_cm;
    } else if (sim.srcKHi > 0) {
        var cross = (sim.c_cms > 0) ? sim.c_cms / TUBE_LENGTH_CM : 0;   // 1/s
        sim.srcKHi += (k_cm - sim.srcKHi) * (1 - Math.exp(-SRC_DT * cross));
    }

    // ── Amplitude de référence de ΔP, figée elle aussi à l'émission ────
    // Le déplacement d'une impulsion va de 0 à 1 : son amplitude vaut 1/2, et
    // celle d'une sinusoïde 1. La lire dans le mode courant doublait sur le
    // graphe une sinusoïde encore dans le tube quand on lançait une impulsion
    // derrière elle. env assure le passage si la sinusoïde finit de s'éteindre.
    var aRef = impulsion ? (1 + env) / 2 : 1;

    _srcPush(sim, t, d, sim.c_cms, k_cm, aRef);
}

// ══════════════════════════════════════════════════════════════════════
//  Gain d'affichage des colonnes
//
//  Le déplacement physique des particules est bien trop petit ou bien trop
//  grand selon les réglages : A·k (la modulation de densité) couvre trois
//  décades sur les plages de curseurs. On le ramène dans [AK_MIN, AK_CAP] :
//    • en dessous : on amplifie, sinon la compression est invisible
//    • au-dessus  : on plafonne, sinon les colonnes se chevauchent
//  Le calcul se fait à partir du k FIGÉ À L'ÉMISSION, donc chaque portion de
//  l'onde garde son propre gain : changer f n'affecte plus l'affichage de ce
//  qui est déjà parti.
// ══════════════════════════════════════════════════════════════════════

// Le fond du tube n'est colorié que sur demande : la lisibilité de la
// compression repose donc bien sur la seule position des particules, et les
// bornes doivent rester franches. Elles sont malgré tout en retrait des
// valeurs d'origine (0,55 / 0,90), le plafond absolu ci-dessous ayant pris
// en charge le cas qui les rendait disgracieuses — les grandes longueurs
// d'onde, où l'amplitude devenait énorme.
//
// AK_CAP est revenu à sa valeur d'origine, 0,90 : à 0,75 le paquet
// d'impulsion — qui est précisément le cas où l'écrêtage par le haut mord —
// affichait une surpression et une dépression trop molles. Ce qui avait
// motivé la descente à 0,75 était le chevauchement des colonnes aux grandes
// amplitudes, mais c'est le plafond ABSOLU ci-dessous qui prend désormais
// ce cas en charge, et 0,90 reste franchement sous le seuil de croisement
// des trajectoires (A·k = 1, où la densité devient singulière).
//
// Le relèvement ne touche QUE les portions d'onde écrêtées par le haut,
// c'est-à-dire les petites étendues spatiales : en sinusoïdale aux réglages
// par défaut c'est le plafond absolu qui décide, et l'affichage y est
// inchangé au pixel près.
// ââ AK_MIN est le POINT DE FONCTIONNEMENT, pas un plancher de secours ââ
//
// RelevÃ© de 0,45 Ã  0,60. Le nom trompe : AÂ·k brut reste sous ce seuil sur
// presque toute la plage de f, si bien qu'ak_disp vaut EXACTEMENT AK_MIN
// partout sauf aux deux extrÃ©mitÃ©s. Aux rÃ©glages par dÃ©faut (Îº = 0,35,
// Ï = 1, H/L â 0,37) :
//
//      f (Hz)            0,25   0,5   0,75   1,0    1,5    2,5
//      AÂ·k brut          0,06  0,11   0,17  0,22   0,34   0,56
//      plafond 0,817H/Î»  0,24  0,49   0,73  0,97   1,46   2,44
//      ak_disp           0,24  0,49   0,60  0,60   0,60   0,60
//
// Ce n'est donc pas AK_CAP qui dÃ©cide de ce qu'on voit â il ne mord qu'en
// impulsion â mais bien cette borne-ci.
//
// Ce que Ã§a rapporte : le contraste perÃ§u suit ÎC(Ï) = e^(âÏ/(1+ak)) â
// e^(âÏ/(1âak)) (cf. PARTICLE_FILL_MAX). Ã Ï = 0,50, il passe de 0,305 Ã 
// 0,445, soit +46 %. Pour mÃ©moire, jouer sur Ï ne pouvait rapporter que
// +12 % au mieux : les deux leviers ne sont pas du mÃªme ordre.
//
// Ce que Ã§a ne casse pas :
//   â¢ la membrane ne pompe pas davantage que ce que le plafond ABSOLU
//     autorisait dÃ©jÃ  â gMax borne AÂ·g quoi qu'il arrive (cf.
//     _sonDisplayGain). Le garde-fou qui avait motivÃ© SON_A_MAX_FRAC reste
//     entiÃ¨rement en charge ;
//   â¢ on reste loin du croisement des trajectoires (AÂ·k = 1, oÃ¹ la densitÃ©
//     devient singuliÃ¨re), et sous AK_CAP ;
//   â¢ le domaine de particules ne dÃ©pend que de sonMaxDisplayPx, pas d'ici :
//     pas de reconstruction d'initCols, donc la sÃ©lection de l'Ã©lÃ¨ve survit.
//
// Ce que Ã§a coÃ»te : le plafond gÃ©omÃ©trique prend la main plus tÃ´t. Sous
// ~0,62 Hz, ak_disp ne suit plus le relÃ¨vement (f = 0,5 Hz plafonne Ã  0,49).
// Le bas du curseur f progresse donc moins que le reste. Si ce dÃ©crochage
// devait se voir, le levier serait SON_A_MAX_FRAC, pas celui-ci.
var AK_MIN = 0.60;
var AK_CAP = 0.90;

// ── Plafond absolu d'amplitude affichée ───────────────────────────────
// A·k doit rester dans [AK_MIN, AK_CAP], donc l'amplitude affichée est
// nécessairement PROPORTIONNELLE à λ : aux grandes longueurs d'onde
// (f = 0,5 Hz, λ = tube entier) elle atteignait le tiers de la hauteur du
// tube, et la membrane pompait de façon disgracieuse. On la borne donc en
// dur à une fraction de la hauteur du tube. Le contraste de densité passe
// alors sous AK_MIN : c'est le prix à payer, mais il ne se paie qu'aux très
// basses fréquences, où la compression s'étale sur tout le tube et reste
// lisible malgré un contraste plus doux.
//
// Le plafond ne dépend QUE de la géométrie du tube : il est donc aussi ce
// qui dimensionne les zones virtuelles de particules (cf. initCols), qui
// n'ont ainsi plus à être reconstruites quand f ou K changent.
var SON_A_MAX_FRAC = 0.13;

// ── Pourquoi une hauteur PLANCHER dans ce plafond ─────────────────────
// Adossé à la seule hauteur, ce plafond fait dépendre le contraste affiché
// de l'écrasement du volet : ak_disp = min(clamp(A·k), 0,13·H·k), et k ne
// dépend, lui, que de la LARGEUR (λ_px ∝ tubeLength). Réduire H à hauteur
// constante de λ_px, c'est donc réduire ak_disp dans le même rapport —
// aux réglages par défaut, il tombe de 0,73 à 0,20 quand le graphe s'ouvre.
// Les compressions ne s'effaçaient pas « un peu » : elles passaient très en
// dessous d'AK_MIN, le seuil sous lequel on a jugé qu'elles n'étaient plus
// lisibles. Un réglage de mise en page ne doit pas décider de la physique
// visible.
//
// Le mouvement de la membrane étant HORIZONTAL, ce qui doit le borner est
// la longueur du tube, pas sa hauteur. On garde malgré tout la hauteur tant
// qu'elle est confortable — c'est sur elle qu'a été calibré SON_A_MAX_FRAC
// — et on l'empêche seulement de tomber sous la hauteur qu'aurait un volet
// non écrasé, prise comme fraction de la longueur (rapport d'aspect ≈ 0,35
// en plein écran sans graphe).
//
// Conséquence : au-dessus de ce rapport d'aspect, comportement inchangé au
// pixel près ; en dessous, l'amplitude se fige à 0,13 × 0,35 × L ≈ 4,5 % de
// la longueur, et le contraste cesse de se dégrader. Le plafond reste
// purement géométrique — insensible à f, K et ρ — donc la garde de
// non-reconstruction d'initCols tient toujours.
var SON_H_REF_FRAC = 0.35;   // hauteur de tube « non écrasée », en fraction de L

function sonMaxDisplayPx() {
    var H = sim.tubeBottom - sim.tubeTop;
    if (H <= 0) return sim.memAmplitude;
    return Math.max(H, sim.tubeLength * SON_H_REF_FRAC) * SON_A_MAX_FRAC;
}

function _sonDisplayGain(k_cm) {
    if (k_cm <= 0 || sim.tubeLength <= 0) return 1.0;
    var k_px = k_cm * TUBE_LENGTH_CM / sim.tubeLength;   // rad/px
    var ak   = sim.memAmplitude * k_px;
    if (ak <= 0) return 1.0;
    var g    = Math.max(AK_MIN, Math.min(AK_CAP, ak)) / ak;
    // Plafond absolu : A × g ≤ sonMaxDisplayPx()
    var gMax = (sim.memAmplitude > 0) ? sonMaxDisplayPx() / sim.memAmplitude : 1.0;
    return Math.min(g, gMax);
}

// ══════════════════════════════════════════════════════════════════════
//  Contraste de densité RÉELLEMENT AFFICHÉ à l'abscisse x_px
//
//  C'est le A·k du champ d'AFFICHAGE, gain de lisibilité compris — donc la
//  mesure de ce que les particules peuvent montrer à cet endroit. En
//  dépliant le gain, il vaut
//
//      ak_disp = min( clamp(A·k, AK_MIN, AK_CAP) , sonMaxDisplayPx()·k )
//
//  et l'amplitude de la membrane en disparaît : seul compte le rapport
//  entre la hauteur retenue par sonMaxDisplayPx et la longueur d'onde. C'est
//  pourquoi le contraste s'effondre aux grandes λ — le plafond absolu prend
//  la main et neutralise le relèvement par AK_MIN. En revanche écraser le
//  volet d'animation ne le dégrade plus : le plancher d'aspect de
//  sonMaxDisplayPx tient la hauteur de référence, et le rapport reste celui
//  d'un volet non écrasé.
//
//  À ne PAS confondre avec waveDeltaP, qui est normalisée sur l'amplitude
//  PHYSIQUE et atteint donc ±1 quels que soient les réglages : ΔP dit où
//  sont les compressions, ak_disp dit si elles sont visibles.
//
//  Comme le gain, la valeur est lue dans l'HISTORIQUE : c'est le nombre
//  d'onde figé à l'émission qui compte, pas la fréquence courante, sinon
//  bouger f requalifierait d'un coup toute l'onde déjà propagée.
//
//  L'atténuation n'entre volontairement pas dans le calcul : elle réduit
//  déjà ΔP dans les mêmes proportions (waveDeltaP normalise par une
//  amplitude non atténuée), et la compter deux fois surdoserait tout ce
//  qui s'appuie là-dessus. Renvoie 0 là où l'onde n'est pas encore arrivée.
// ══════════════════════════════════════════════════════════════════════

// ── S(t) partagé ──────────────────────────────────────────────────────
//  Les quatre fonctions de champ ci-dessous commencent toutes par la MÊME
//  quantité, S(t) : elle ne dépend que du temps, jamais de x. Les boucles de
//  rendu qui les appellent des milliers de fois à t constant (cf.
//  _drawParticles, les dégradés de fond) peuvent donc la calculer une fois et
//  la passer en paramètre sNow. Omis, il est recalculé — le comportement est
//  identique, c'est une pure factorisation.
function sonSNow(t_sim) {
    return _srcSAtTime(sim, t_sim, sim.c_cms);
}

// ── k lu au dernier appel de sonDisplayAkAt (rad/cm) ──────────────────
//  Le voile de densité a besoin des DEUX grandeurs au même color-stop : le
//  contraste affiché ak, et la longueur d'onde LOCALE qui dit si le nuage a
//  encore assez de points pour la dessiner. Elles sortent de la même remontée
//  dans l'historique ; la publier ici évite une seconde dichotomie par stop,
//  sur le même principe que _srcOut. Valable jusqu'au prochain appel.
var sonDisplayAkK = 0;

function sonDisplayAkAt(x_px, t_sim, sNow) {
    sonDisplayAkK = 0;
    if (sim.tubeLength <= 0) return 0;

    var S       = (sNow !== undefined) ? sNow : sonSNow(t_sim);
    var cmPerPx = TUBE_LENGTH_CM / sim.tubeLength;
    var smp  = _srcSampleAtS(sim, S - x_px * cmPerPx);
    // Copie immédiate : _srcOut est réutilisé d'un appel à l'autre.
    var k_cm = smp.a;
    if (k_cm <= 0) return 0;

    sonDisplayAkK = k_cm;
    var ak = sim.memAmplitude * (k_cm * cmPerPx);
    return ak * _sonDisplayGain(k_cm);
}

// Étendue spatiale, en px, du morceau d'onde émis avec le nombre d'onde k_cm.
// Renvoie 0 si rien n'a été émis à cet endroit — l'appelant retombe alors sur
// ce que la source émet en ce moment (cf. _sonFeaturePx, tube.js).
function sonFeaturePxFromK(k_cm) {
    if (!(k_cm > 0) || sim.tubeLength <= 0) return 0;
    var k_px = k_cm * TUBE_LENGTH_CM / sim.tubeLength;   // rad/px
    var lam  = 2 * Math.PI / k_px;
    return Math.min(lam, sim.tubeLength);
}

// ══════════════════════════════════════════════════════════════════════
//  Plus PETITE étendue spatiale encore présente dans le tube
//
//  Sert à dimensionner l'échantillonnage du dégradé de fond : le nombre de
//  color-stops doit suivre la plus fine structure à rendre, faute de quoi
//  elle rend un moiré. Le calculer sur la fréquence COURANTE ne marche pas :
//  après un passage à f élevée, le tube contient encore des bandes serrées
//  alors que la source, elle, est déjà revenue au calme — et le dégradé les
//  sous-échantillonnait. Le lire stop par stop ne marche pas non plus : c'est
//  précisément le nombre de stops que l'on cherche.
//
//  On tient donc un maximum de k à attaque immédiate et à relâchement lent :
//  il monte d'un coup dès qu'une structure plus fine est émise, et redescend
//  avec la constante de temps d'une traversée du tube (L/c) — c'est-à-dire
//  exactement le temps qu'il faut à cette structure pour en sortir.
// ══════════════════════════════════════════════════════════════════════
function sonFinestFeaturePx() {
    return sonFeaturePxFromK(sim.srcKHi);
}

// ══════════════════════════════════════════════════════════════════════
//  Déplacement d'onde au point x_px (distance depuis bord gauche du
//  tube, en px) au temps t_sim.
//
//  Modèle : onde progressive amortie, pas de réflexion à l'extrémité. Le
//  point situé à la distance x lit ce que la membrane a émis quand le front
//  avait parcouru S(t) − x :
//      u(x, t) = d_émis(S(t) − x) × memAmplitude × exp(−α·x/L)
//
//  Retourne des pixels (échelle d'affichage des colonnes). x_px est converti
//  en centimètres : la propagation est ainsi indépendante de la taille du
//  canvas.
// ══════════════════════════════════════════════════════════════════════

function waveDisplacement(x_px, t_sim, sNow) {
    if (sim.tubeLength <= 0) return 0;

    var S    = (sNow !== undefined) ? sNow : sonSNow(t_sim);
    var x_cm = x_px * TUBE_LENGTH_CM / sim.tubeLength;
    var d    = _srcDAtS(sim, S - x_cm);
    if (d === 0) return 0;

    // α = 0 est le réglage par défaut et le plus courant : exp(0) vaut 1, et
    // l'exponentielle est alors une opération transcendante par particule pour
    // un facteur neutre. Le court-circuit donne le MÊME résultat.
    var alpha = sim.attenuation * 5;     // amortissement (×5 pour visibilité sur L)
    if (alpha === 0) return d * sim.memAmplitude;
    return d * sim.memAmplitude * Math.exp(-alpha * x_cm / TUBE_LENGTH_CM);
}

// ══════════════════════════════════════════════════════════════════════
//  Déplacement D'AFFICHAGE : idem, mais pondéré par le gain de lisibilité
//  propre à l'échantillon lu (cf. _sonDisplayGain). Réservé au rendu des
//  colonnes et de la membrane — la physique (waveDeltaP, graphes) utilise
//  waveDisplacement, qui n'est pas pondérée.
// ══════════════════════════════════════════════════════════════════════

function waveDisplacementDisplay(x_px, t_sim, sNow) {
    if (sim.tubeLength <= 0) return 0;

    var S    = (sNow !== undefined) ? sNow : sonSNow(t_sim);
    var x_cm = x_px * TUBE_LENGTH_CM / sim.tubeLength;
    var smp  = _srcSampleAtS(sim, S - x_cm);
    if (smp.d === 0) return 0;

    // Court-circuit à α = 0 — cf. waveDisplacement.
    var u     = smp.d * sim.memAmplitude * _sonDisplayGain(smp.a);
    var alpha = sim.attenuation * 5;
    if (alpha === 0) return u;
    return u * Math.exp(-alpha * x_cm / TUBE_LENGTH_CM);
}

// ══════════════════════════════════════════════════════════════════════
//  Surpression ΔP au point x_px au temps t_sim
//  ΔP = −K × ∂u/∂x  → approximation par différences finies centrées
// ══════════════════════════════════════════════════════════════════════

function waveDeltaP(x_px, t_sim, sNow) {
    if (sim.tubeLength <= 0) return 0;

    var S = (sNow !== undefined) ? sNow : sonSNow(t_sim);

    // Nombre d'onde LOCAL, lu dans l'historique : comme le gain d'affichage,
    // la normalisation doit être calée sur ce qui a été émis à cet endroit et
    // non sur la fréquence courante — sinon bouger f redimensionne d'un coup
    // toute la courbe, y compris la partie déjà propagée.
    // (On copie la valeur : _srcOut est réutilisé par les appels suivants.)
    var cmPerPx = TUBE_LENGTH_CM / sim.tubeLength;
    var smp  = _srcSampleAtS(sim, S - x_px * cmPerPx);
    var k_cm = smp.a;
    if (k_cm <= 0) return 0;

    var aEff = sim.memAmplitude * smp.b;   // amplitude de référence, figée elle aussi
    var kEff = k_cm * cmPerPx;   // rad/px

    // ── Pas h adaptatif ───────────────────────────────────────────────
    // h doit être petit devant λ = 2π/k pour que la DFC soit précise.
    // On cible h = λ/20 = π/(10k), borné par un minimum de 0.5 px
    // et un maximum de L/100 (pour ne pas être trop grand sur le domaine).
    var hIdeal = (kEff > 0) ? Math.PI / (10 * kEff) : sim.tubeLength / 100;
    var h      = Math.max(0.5, Math.min(sim.tubeLength / 100, hIdeal));

    // Le stencil déborde en x < 0 sur les h premiers pixels. C'est correct :
    // l'historique y répond par prolongement linéaire (cf. _srcSampleAtS), ce
    // qui garde la différence centrée valable jusqu'à la membrane. Rétrécir ou
    // décaler le stencil au bord, au contraire, y aplatissait ΔP et laissait
    // une marche visible en x = h.
    var u_m = waveDisplacement(x_px - h, t_sim, S);
    var u_p = waveDisplacement(x_px + h, t_sim, S);
    // ΔP = −K × ∂u/∂x  ≈  K × (u_m − u_p) / (2h)
    var dp  = sim.K * (u_m - u_p) / (2 * h);

    // Normalisation : ΔP_max théorique = K × A_eff × k_eff
    // Correction du biais DFC : la DFC sous-estime ∂u/∂x d'un facteur sinc(k·h).
    // On compense en divisant dpMax par sinc(k·h) = sin(k·h)/(k·h).
    var dpMax = sim.K * aEff * kEff;
    if (dpMax > 1e-9) {
        var kh     = kEff * h;
        var sincKH = (kh > 1e-6) ? Math.sin(kh) / kh : 1.0;
        return dp / (dpMax * sincKH);
    }
    return 0;
}

// ══════════════════════════════════════════════════════════════════════
//  Effectif, grain et rayon des points
//
//  ── Le partage des rôles a changé ────────────────────────────────────
//  Historiquement, ρ pilotait le NOMBRE de particules (N ∝ ρ) et le rayon
//  était tenu à l'écart de ρ. Ce partage avait deux défauts, l'un de
//  lecture et l'autre de rendu :
//
//    • sur une grande fenêtre, N butait sur son plafond dès ρ = 1 : bouger
//      le curseur ne changeait alors plus rien du tout à l'écran. Le
//      curseur le plus utilisé de la section était muet là où la page est
//      le plus souvent projetée.
//    • le grain du nuage suivait ρ : à ρ = 0,5 les bandes de compression
//      étaient dessinées par deux fois moins de points qu'à ρ = 1, donc
//      deux fois moins bien résolues. La densité faible était punie deux
//      fois — moins d'encre ET moins de résolution.
//
//  ρ pilote désormais la TAILLE des points, à effectif constant. C'est un
//  choix de représentation, pas un abus : ρ = n·m, et on choisit ici de
//  faire varier m à n fixé — des molécules plus LOURDES, pas plus
//  nombreuses. C'est d'ailleurs la lecture la plus directe du ρ de
//  c = √(K/ρ) : ce qui ralentit l'onde, c'est l'inertie.
//
//  Réserve à garder en tête : la taille d'un atome vient de son cortège
//  électronique, pas de sa masse (Li est plus gros que Ne tout en étant
//  plus léger). Le rayon est donc ici un SYMBOLE de masse, et le libellé
//  du curseur doit le dire — cf. index.html.
//
//  ── Ce qui est conservé ──────────────────────────────────────────────
//  Le grain devient indépendant de ρ : les bandes de compression sont
//  aussi bien résolues à ρ = 0,5 qu'à ρ = 3. Et comme N ne dépend plus de
//  ρ, la signature d'initCols non plus : bouger ρ ne reconstruit plus les
//  particules et n'efface donc plus la sélection de l'élève.
//
//  ── Ce qui est perdu ─────────────────────────────────────────────────
//  L'encre totale valait exactement ∝ ρ (N ∝ ρ × aire constante). La
//  conserver demanderait des points énormes à ρ = 3 (φ → 1), qui ne se
//  lisent plus comme une texture : les disques fusionnent en pâtés. La loi
//  retenue (cf. PARTICLE_S_AT_RHO_MIN/MAX plus bas) est nettement plus
//  plate — φ va de 0,24 à 0,50. Le maximum de contraste ΔC(φ) étant vers
//  φ ≈ 0,9, toute la plage reste sur le flanc montant : le contraste croît
//  encore avec ρ de bout en bout, mais plus bas sur la courbe qu'avant.
//  C'est l'arbitrage assumé au profit de la taille des marques.
//
//  ── Où placer PARTICLE_FILL_MAX ? ────────────────────────────────────
//  « Ne pas saturer » ne dit pas où se placer. Dans un semis aléatoire de
//  taux de remplissage φ, la couverture perçue vaut C = 1 − e^(−φ). Une
//  compression de taux ak porte localement φ à φ/(1−ak), une détente à
//  φ/(1+ak), et ce qui se VOIT est l'écart
//
//      ΔC(φ) = e^(−φ/(1+ak)) − e^(−φ/(1−ak))
//
//  nul aux deux bouts — nuage vide, nuage saturé — et maximal vers φ ≈ 0,74
//  à ak = 0,60 (le régime courant, cf. AK_MIN ; c'était φ ≈ 0,9 du temps où
//  AK_MIN valait 0,45 — l'optimum se déplace vers la gauche quand le
//  contraste monte). La plage 0,235–0,50 reste sur le flanc MONTANT dans
//  les deux cas, et φ = 0,50 capte 94 % du maximum atteignable.
//  PARTICLE_FILL_MAX = 1,00
//  fixe ici l'ÉCHELLE du rayon (φ_ref = 1/3, cf. PARTICLE_FILL_REF), le
//  remplissage réellement obtenu étant celui de la loi s(ρ).
// ══════════════════════════════════════════════════════════════════════

var PARTICLE_FILL_MAX = 1.00;   // part de l'aire disponible qu'un point peut couvrir
var RHO_MIN_UI        = 0.5;    // doivent suivre les bornes du curseur ρ
var RHO_MAX_UI        = 3.0;    //   (index.html)
// Plafond de performance. Relevé en même temps que COL_SLOT_PX2 descendait à
// 32, sans quoi la densification n'aurait pas lieu sur les grandes fenêtres.
// Il reste sans danger pour le rendu : particleSpacingPx lit l'effectif APRÈS
// écrêtage, donc φ = FILL_REF × s(ρ)² tient même quand le plafond joue — le
// grain se contente de grossir. Et il joue là où il coûte le moins : sur un
// grand écran λ croît comme la longueur du tube alors que l'espacement ne
// croît que comme √H, donc le nombre d'espacements par λ y est déjà meilleur.
var PARTICLE_N_MAX    = 12000;

// Taux de remplissage de RÉFÉRENCE : celui qui définit le rayon géométrique
// r_geom = espacement × √(φ_ref/π), lequel vaut exactement le rSat historique
// à la hauteur de référence. C'est une unité de mesure du rayon, PAS le
// remplissage réellement obtenu — celui-ci dépend de s(ρ) ci-dessous.
var PARTICLE_FILL_REF = PARTICLE_FILL_MAX / RHO_MAX_UI;   // = 1/3

// ── Loi rayon ↔ masse volumique ───────────────────────────────────────
//
//  r(ρ) = r_geom × s(ρ),  s interpolé LINÉAIREMENT entre les deux bornes
//  du curseur.
//
//  ── Pourquoi linéaire et non en puissance ────────────────────────────
//  La première version suivait r ∝ ρ^0,35. Une loi concave grossit vite au
//  début de la course puis s'aplatit : à l'usage, le point devenait « trop
//  vite trop gros » dans le premier tiers du curseur, puis ne répondait
//  presque plus dans le dernier. L'interpolation linéaire répartit la
//  variation à taux constant sur toute la course — ce qu'on attend d'un
//  curseur qu'on manipule devant une classe.
//
//  ── Calage des deux bornes ───────────────────────────────────────────
//  Premier calage, jugé à l'écran : à ρ = 3 le point valait ce que la loi
//  en puissance donnait à ρ = 1,2, soit 1,066 × r_geom, et le minimum
//  descendait à 0,57 pour conserver le rapport max/min ≈ 1,87 de la loi
//  précédente. Les deux bornes ont depuis été relevées — cf. ci-dessous.
//
//  ── Relèvement du remplissage (contraste des bandes) ─────────────────
//  Ce calage laissait φ à 0,15 seulement au réglage par défaut (ρ = 1).
//  Dans un semis à φ = 0,15, les disques ne se touchent jamais : une zone
//  comprimée reste un semis un peu plus serré, jamais une bande. Or ce qui
//  fait sauter le contraste aux yeux, c'est la FUSION des disques, et elle
//  s'amorce vers φ ≈ 0,5 — un seuil qu'il faut atteindre LOCALEMENT, dans
//  la compression, pas en moyenne. Une compression de taux ak porte φ à
//  φ/(1−ak) ; à ak = 0,45, le régime courant à l'époque de ce calage, le
//  facteur valait 1,8, donc viser 0,5 en compression demandait φ ≈ 0,28 en
//  moyenne — d'où les valeurs ci-dessous.
//
//  Depuis, AK_MIN est passé à 0,60 et le facteur vaut 2,5 : le seuil de
//  fusion serait atteint dès φ ≈ 0,20. Le calage n'a pas été refait à la
//  baisse pour autant, et délibérément — φ plus grand reste meilleur tant
//  qu'on est sur le flanc montant de ΔC, et on y est. La ligne
//  « φ en compression » ci-dessous est donc à lire comme historique : au
//  facteur 2,5, elle vaut 0,59 / 0,70 / 0,96 / 1,25.
//
//  D'où le relèvement des deux bornes à 0,84 / 1,225 :
//
//      ρ      0,5     1,0     2,0     3,0
//      φ     0,235   0,280   0,382   0,500
//      φ en compression
//            0,43    0,51    0,70    0,91
//
//  Le haut de plage est borné par l'autre bout de la courbe ΔC : à φ = 0,5
//  le diamètre vaut 0,80 espacement, les points se touchent presque au
//  repos, et au-delà le nuage tournerait à l'aplat. C'est la borne dure de
//  ce levier-ci.
//
//  ── Contrepartie assumée ─────────────────────────────────────────────
//  Le haut de la course ne pouvant pas suivre, la course de ρ se comprime :
//  le rapport de rayon max/min passe de 1,87 à 1,46. ρ se lit toujours
//  comme un curseur de taille, mais moins franchement qu'avant. C'est
//  contraste des bandes CONTRE expressivité de ρ : les deux tirent sur le
//  même bouton, et on a tranché pour le contraste, qui sert toute la classe
//  là où ρ ne sert qu'un point du cours.
//
//  Si le haut de plage devait redevenir plus expressif sans virer à
//  l'aplat, le levier n'est pas cette loi-ci mais COL_SLOT_PX2 : plus de
//  particules à φ constant, donc des points plus petits en pixels absolus,
//  ce qui rend de la marge pour remonter s_max.
var PARTICLE_S_AT_RHO_MIN = 0.84;
var PARTICLE_S_AT_RHO_MAX = 1.225;   // φ = 0,50 à ρ = 3 — cf. relèvement ci-dessus

// Hauteur de tube de référence : celle où l'ancienne loi linéaire H × 0,018
// atteignait le rayon de saturation rSat = √(FILL_MAX·COL_SLOT_PX2/(π·ρ_max)).
// ≈ 102 px depuis que COL_SLOT_PX2 vaut 32 (H_ref ∝ √slot ; c'était 192 px à
// slot = 113). Ce n'est plus qu'une unité d'échelle interne : le calage au
// pixel près sur le rendu historique a été délibérément abandonné en montant
// le remplissage puis en densifiant.
function _particleHRef() {
    return Math.sqrt(PARTICLE_FILL_MAX * COL_SLOT_PX2 /
                     (Math.PI * RHO_MAX_UI)) / 0.018;
}

// ══════════════════════════════════════════════════════════════════════
//  Domaine des particules, en px
//
//  Le nuage déborde du tube des deux côtés pour que le milieu reste
//  continu : lors d'une raréfaction au bord droit, les particules
//  « extérieures » entrent naturellement dans le tube. Le débordement est
//  dimensionné par sonMaxDisplayPx(), purement géométrique — c'est ce qui
//  rend le domaine insensible à f, K et ρ, et donc ce qui permet la garde
//  de non-reconstruction d'initCols.
// ══════════════════════════════════════════════════════════════════════

function _colsExtraLeftPx()  { return sonMaxDisplayPx() + 4; }
// La zone droite doit rester peuplée même quand une raréfaction tire les
// particules vers la gauche sur toute l'amplitude : d'où le facteur 2.
function _colsExtraRightPx() { return sonMaxDisplayPx() * 2 + 4; }

function _colsDomainPx() {
    return sim.tubeLength + _colsExtraLeftPx() + _colsExtraRightPx();
}

// ══════════════════════════════════════════════════════════════════════
//  Nombre de particules — indépendant de ρ
//
//  La case allouée à une particule suit πr², donc la hauteur du tube :
//  slot = COL_SLOT_PX2 × H/H_ref. Le facteur H de l'aire du domaine se
//  simplifie et il reste
//
//      N = domaine × H_ref / COL_SLOT_PX2
//
//  N ne dépend donc NI de ρ NI de la hauteur du tube : un tube écrasé
//  montre le même nombre de molécules, simplement dessinées plus petites
//  et plus serrées — exactement une vue dézoomée.
//
//  ── Pourquoi le min(1, H/H_ref) a disparu ────────────────────────────
//  L'ancien rayon saturait au-delà de H_ref (r = rSat, constant). La case
//  cessait alors de suivre H, le facteur H ne se simplifiait plus et
//  N ∝ domaine × H repartait à la hausse — d'où le plafond atteint sur les
//  grandes fenêtres, précisément le cas où la page est projetée. En
//  laissant r croître comme √H au-delà aussi, N redevient ∝ domaine seul :
//  il faudrait un tube de plus de 4 500 px de large pour toucher le
//  plafond. Contrepartie assumée : sur un grand écran les points sont plus
//  GROS qu'avant (r ∝ √H sans borne) — ce qui est exactement ce qu'on veut
//  au vidéoprojecteur.
// ══════════════════════════════════════════════════════════════════════

// Trame du milieu : nX colonnes × nY rangées. C'est le réseau sur lequel les
// particules sont construites — à κ = 1 elles s'y rangent exactement, en deçà
// elles s'en écartent d'un désordre figé (cf. _latDisorderPx). L'effectif est
// arrondi à nX × nY pour qu'aucune colonne ne soit incomplète.
function particleGrid() {
    var H = sim.tubeBottom - sim.tubeTop;
    var domain = _colsDomainPx();
    if (H <= 0 || domain <= 0) return { nX: 0, nY: 0, n: 0 };
    var slotGeom = COL_SLOT_PX2 * H / _particleHRef();
    var nRaw = Math.min(PARTICLE_N_MAX,
                        Math.max(50, Math.round(domain * H / slotGeom)));
    // Maille aussi carrée que possible : nY² × (domaine/H) ≈ N.
    var nY = Math.max(1, Math.round(Math.sqrt(nRaw * H / domain)));
    var nX = Math.max(1, Math.round(nRaw / nY));
    return { nX: nX, nY: nY, n: nX * nY };
}

function particleCount() {
    return particleGrid().n;
}

// Espacement moyen entre particules, en px : la racine de l'aire réellement
// disponible par particule. Passe par N plutôt que par la formule théorique,
// de sorte que le plafond PARTICLE_N_MAX — s'il venait à jouer — soit pris en
// compte au lieu d'être ignoré.
function particleSpacingPx() {
    var H = sim.tubeBottom - sim.tubeTop;
    var N = particleCount();
    if (H <= 0 || N <= 0) return Math.sqrt(COL_SLOT_PX2);
    return Math.sqrt(_colsDomainPx() * H / N);
}

// Facteur de taille porté par la masse volumique : 1 = rayon géométrique de
// référence. Linéaire entre les deux bornes du curseur, et constant au-delà si
// ρ venait à en sortir.
function _particleSizeFactor() {
    var span = RHO_MAX_UI - RHO_MIN_UI;
    if (span <= 0) return PARTICLE_S_AT_RHO_MAX;
    var t = (sim.rho - RHO_MIN_UI) / span;
    t = Math.max(0, Math.min(1, t));
    return PARTICLE_S_AT_RHO_MIN +
           (PARTICLE_S_AT_RHO_MAX - PARTICLE_S_AT_RHO_MIN) * t;
}

// Rayon du point, en px.
//
//   r = espacement × √(φ_ref/π) × s(ρ)
//
// Le premier facteur est le rayon géométrique de référence : il vaut
// exactement rSat × √(H/H_ref) tant que le plafond d'effectif ne joue pas,
// donc l'échelle historique. Le second porte la masse volumique.
function particleRadius() {
    var sp = particleSpacingPx();
    var r  = sp * Math.sqrt(PARTICLE_FILL_REF / Math.PI) * _particleSizeFactor();

    // Garde-fou : un diamètre supérieur à l'espacement moyen ferait un aplat
    // au repos, dans lequel une compression ne se lit plus. La plage actuelle
    // du curseur s'en approche (d/espacement ≈ 0,80 à ρ = 3) ; la borne est là
    // pour qu'un futur relèvement de PARTICLE_S_AT_RHO_MAX ne puisse pas
    // casser le rendu en silence.
    r = Math.min(r, 0.5 * sp);

    // Plancher de lisibilité pur : en deçà, un point deviendrait invisible.
    return Math.max(1.6, r);
}

// ══════════════════════════════════════════════════════════════════════
//  Initialisation des particules — modèle lagrangien continu
//
//  Chaque particule représente une parcelle de fluide. Elle possède une
//  position de repos x0 (en px depuis tubeLeft). À chaque frame, sa
//  position affichée est : tubeLeft + x0 + waveDisplacementDisplay(x0, t).
//
//  Le domaine s'étend au-delà de tubeRight de extraRight = 2 × sonMaxDisplayPx()
//  pour que le milieu soit continu : lors d'une raréfaction à l'extrémité
//  droite, les particules "extérieures" entrent naturellement dans le tube.
//  Ce plafond ne dépendant que de la géométrie du tube (hauteur et longueur),
//  le domaine est insensible à f et K — cf. la garde de non-reconstruction
//  plus bas.
//
//  N ne dépend PAS de ρ : c'est la TAILLE des points qui porte la masse
//  volumique (cf. particleRadius). N = domaine × H_ref / COL_SLOT_PX2.
// ══════════════════════════════════════════════════════════════════════

// Relevé de la sélection courante, sous forme d'intervalles de x0 exprimés
// en FRACTION de la longueur du tube — donc transposables à un tube d'une
// autre largeur. sim.cols est rempli par x0 croissant, un simple balayage
// suffit à regrouper les particules voisines en paquets.
function _colsSelectionSnapshot() {
    // La longueur de RÉFÉRENCE est celle pour laquelle les x0 ont été
    // construits, pas la longueur courante : au resize, sim.tubeLength vaut
    // déjà la nouvelle valeur quand initCols est appelée, et rapporter les
    // anciens x0 à la nouvelle longueur décalerait la sélection.
    var out = [], L = sim.colsL || sim.tubeLength;
    if (L <= 0) return out;
    var run = null;
    for (var i = 0; i < sim.cols.length; i++) {
        if (!sim.cols[i].selected) continue;
        var f = sim.cols[i].x0 / L;
        if (run && (f - run.b) < 0.02) run.b = f;   // même paquet
        else { run = { a: f, b: f }; out.push(run); }
    }
    return out;
}

function _colsSelectionRestore(runs) {
    if (!runs || runs.length === 0) return;
    var L = sim.tubeLength;
    if (L <= 0) return;
    for (var i = 0; i < sim.cols.length; i++) {
        var f = sim.cols[i].x0 / L;
        for (var r = 0; r < runs.length; r++) {
            if (f >= runs[r].a && f <= runs[r].b) { sim.cols[i].selected = true; break; }
        }
    }
}

function initCols() {
    var L = sim.tubeLength;
    var H = sim.tubeBottom - sim.tubeTop;
    if (L <= 0 || H <= 0) { sim.cols = []; return; }

    // Zone virtuelle gauche et droite : doivent couvrir le déplacement max
    // d'une particule. Celui-ci est désormais borné en dur par
    // sonMaxDisplayPx(), qui ne dépend QUE de la géométrie du tube — le
    // domaine est donc insensible à f, K et ρ, et l'effectif ne dépend ni de
    // ρ ni de κ. C'est ce qui permet la garde ci-dessous : bouger le curseur
    // Fréquence, Rigidité OU Masse volumique ne reconstruit plus les
    // particules, et n'efface donc plus la sélection.
    var extraLeft  = _colsExtraLeftPx();
    var domain     = _colsDomainPx();
    var grid       = particleGrid();
    var N          = grid.n;

    // ── Rayon de sélection ────────────────────────────────────────────
    // Un peu plus d'une largeur de colonne : le clic prend le paquet de
    // colonnes voisines, et le geste reste le même à toute résolution.
    var colW = domain / Math.max(1, grid.nX);
    sim.selectionRadius = Math.max(20, Math.min(40, 1.6 * colW));

    // ── Garde : rien de géométrique n'a changé, on ne reconstruit pas ──
    // Reconstruire, c'est retirer aux particules leur position de repos et
    // donc effacer la sélection de l'élève : à ne faire que si le nombre de
    // particules ou la géométrie du tube l'imposent réellement.
    var sig = L + '|' + H + '|' + N;
    if (sig === sim.colsSig && sim.cols.length === N) return;

    var keep = _colsSelectionSnapshot();
    sim.colsSig = sig;
    sim.colsL   = L;
    sim.cols    = [];

    // ── Construction : réseau + décalage figé ─────────────────────────
    // x0 et ry sont le SITE ; offX et offY le décalage, tiré une fois pour
    // toutes et normalisé (écart-type 1). La position de repos affichée vaut
    // site + d(κ)·décalage — cf. colRestX/colRestRy.
    //
    // Les colonnes sont poussées de gauche à droite : sim.cols reste donc
    // rempli par x0 croissant, ce dont dépend _colsSelectionSnapshot.
    for (var ci = 0; ci < grid.nX; ci++) {
        var xl = (ci + 0.5) * colW - extraLeft;
        for (var k = 0; k < grid.nY; k++) {
            sim.cols.push({
                x0      : xl,                       // site : abscisse de colonne
                ry      : (k + 0.5) / grid.nY,      // site : rangée, en [0,1]
                offX    : _latGauss(),              // décalage figé, σ = 1
                offY    : _latGauss(),
                selected: false,
                wx      : 0,                        // errance thermique (cf. _wander)
                wy      : 0
            });
        }
    }

    _colsSelectionRestore(keep);
}

// ══════════════════════════════════════════════════════════════════════
//  Désordre : une AMPLITUDE, pas un morph
//
//  ── Ce qui n'a pas marché ────────────────────────────────────────────
//  Les deux premières versions interpolaient les positions entre deux
//  CONFIGURATIONS : un nuage aléatoire d'un côté, un réseau de l'autre.
//  Tout intermédiaire était alors une chimère — un réseau à moitié
//  effondré, qui ne correspond à aucun matériau. Échelonner les particules
//  n'y changeait rien : ça remplaçait « tout le monde à mi-chemin » par
//  « certains arrivés, d'autres pas », soit un réseau à défauts et à
//  traînards. Toujours pas un matériau.
//
//  ── Le bon paramètre ─────────────────────────────────────────────────
//  La position de repos est TOUJOURS un site de réseau, plus un décalage
//  aléatoire figé dont seule l'AMPLITUDE d varie :
//
//      repos = site + d(κ) × décalage,   d : 0,70 a (gaz) → 0 (solide)
//
//  Il n'y a donc plus deux configurations à relier, mais une seule famille
//  continue. Chaque valeur de κ est une structure légitime — « réseau +
//  désordre d'amplitude d » — jamais un réseau à moitié formé. À d grand
//  c'est statistiquement un nuage aléatoire ; à d = 0 c'est le réseau
//  parfait ; entre les deux, c'est la description standard d'un liquide
//  dense : ordre à courte distance, pas d'ordre à grande distance.
//
//  Bénéfice secondaire, gratuit : plus aucun mouvement d'ensemble. Les
//  décalages pointent dans toutes les directions et se contractent vers
//  zéro — chaque atome rentre vers SON site, isotropiquement. C'est ce qui
//  faisait coulisser le nuage verticalement dans les versions précédentes.
//
//  ── Où placer l'apparition du réseau ─────────────────────────────────
//  La visibilité d'un ordre périodique brouillé par un désordre d'amplitude
//  d suit le facteur de Debye-Waller, exp(−2π²(d/a)²) :
//
//      d/a   0,70   0,50   0,40   0,35   0,25   0,15   0,04
//      ordre  0,006%  0,7%    4%     9%    29%    64%    97%
//
//  L'ordre devient perceptible vers d/a ≈ 0,3 et domine sous 0,2. Pour que
//  le milieu de course ne montre pas de pseudo-ordre, il FAUT donc que d y
//  reste au-dessus de ~0,35 a. D'où l'exposant :
//
//      d(κ) = LAT_D0 × a × (1 − κ)^LAT_Q,   LAT_Q = 0,4
//
//      κ      0     0,5    0,8    0,9    0,95   1
//      d/a   0,70   0,53   0,37   0,28   0,21   0
//      ordre 0,006%  0,4%   6%    21%    42%   97%
//
//  Le réseau n'apparaît donc que dans le dernier dixième de la course, ce
//  qui est le comportement demandé. Le curseur n'est pas muet pour autant
//  sur le reste : il y agit visiblement sur c, sur λ et sur l'agitation.
// ══════════════════════════════════════════════════════════════════════

var LAT_D0 = 0.70;   // amplitude du désordre à κ = 0, en espacements
var LAT_Q  = 0.40;   // exposant : plus il est petit, plus le réseau tarde

// Tirage normalisé (écart-type 1) et BORNÉ à ±3 : somme de trois uniformes,
// de variance 3/12. Le bornage est voulu — une gaussienne vraie produirait
// quelques particules très loin de leur site, lues comme des intrus.
function _latGauss() {
    return (Math.random() + Math.random() + Math.random() - 1.5) * 2;
}

// ── Deux courbes, et pourquoi elles doivent différer ──────────────────
//
//  L'ORDRE (désordre statique d) suit (1−κ)^LAT_Q : tardif, pour que le
//  réseau n'apparaisse qu'en fin de course.
//
//  L'AGITATION, elle, se resserre GÉOMÉTRIQUEMENT en κ : la cage se
//  referme d'un facteur 7 sur la course, à vitesse constante (modèle de
//  caging, cf. _wanderCage, tube.js). Ce qui se voit varier de bout en
//  bout est la FRÉQUENCE DE REBOND v/R, pas l'énergie.
//  Les avoir d'abord fait suivre la même courbe tardive était une erreur :
//  rien ne bougeait à l'œil sur les trois premiers quarts du curseur, qui
//  paraissait mort. Or le désordre statique ne PEUT PAS porter ce signal —
//  au-dessus de d/a ≈ 0,4, l'ordre perçu est nul quelle que soit la valeur
//  exacte (cf. le tableau de Debye-Waller ci-dessus), donc faire varier d
//  dans cette plage ne se voit par construction pas.
//
//  C'est donc l'agitation qui porte le continu : le nuage passe d'une
//  ébullition lente et ample à un frémissement rapide et minuscule, de bout
//  en bout de la course. C'est d'ailleurs la bonne lecture physique de la
//  suite gaz → liquide → solide, à densité constante : ce qui distingue ces
//  états, c'est l'excursion des atomes rapportée à leur espacement.
//
//  Le réseau reste caché pendant ce temps : ce qui le brouille est le
//  déplacement quadratique TOTAL, √(d² + rms²), et d y domine tant qu'il
//  vaut plusieurs dixièmes d'espacement. Resserrer la cage seule ne le
//  révèle donc pas — vérifié dans le tableau de _wanderCage.
//
//  Et ce n'est pas un verre : à κ = 0,5, rms vaut encore 39 % de d. Les
//  atomes continuent de visiter le voisinage de leur site, ce qui est bien
//  le régime liquide. Le verre serait σ ≈ 0 avec d grand, qu'on n'atteint
//  qu'au tout dernier centième — où d s'annule aussi.

// Facteur d'ordre : 1 = gaz (désordre plein), 0 = réseau parfait.
function latDisorderFactor() {
    var k = Math.max(0, Math.min(1, sim.kappa));
    return Math.pow(1 - k, LAT_Q);
}

// Amplitude du désordre statique, en px.
function _latDisorderPx() {
    return LAT_D0 * particleSpacingPx() * latDisorderFactor();
}

// Position de repos EFFECTIVE. C'est elle qu'il faut passer à
// waveDisplacementDisplay et waveDeltaP : à κ = 1 toutes les particules d'une
// colonne partagent la même abscisse, donc le même déplacement, et la colonne
// reste une droite franche.
function colRestX(c) {
    return c.x0 + _latDisorderPx() * c.offX;
}

// La hauteur est ramenée dans [0,1] : à fort désordre, un décalage de 3σ
// sortirait de la bande.
function colRestRy(c) {
    var H = sim.tubeBottom - sim.tubeTop;
    if (H <= 0) return c.ry;
    var v = c.ry + _latDisorderPx() * c.offY / H;
    return v < 0 ? 0 : (v > 1 ? 1 : v);
}

// Alias pour compatibilité ascendante
function initParticles() { initCols(); }

// ══════════════════════════════════════════════════════════════════════
//  ██████╗ ██████╗ ██████╗ ██████╗ ███████╗
//  ██╔════╝██╔═══██╗██╔══██╗██╔══██╗██╔════╝
//  ██║     ██║   ██║██████╔╝██║  ██║█████╗
//  ██║     ██║   ██║██╔══██╗██║  ██║██╔══╝
//  ╚██████╗╚██████╔╝██║  ██║██████╔╝███████╗
//   ╚═════╝ ╚═════╝ ╚═╝  ╚═╝╚═════╝ ╚══════╝
//  Simulation — onde transversale sur une corde
// ══════════════════════════════════════════════════════════════════════

// ── Constantes de calibration corde ───────────────────────────────────
// Grandeurs physiques réelles : μ en kg/m, T en N, corde de longueur
// CORDE_LENGTH_M, célérité c = √(T/μ) en m/s (sans facteur d'échelle).
var CORDE_LENGTH_M    = 5.0;    // longueur physique de la corde (m)
// Espacement des points matériels en aspect « Discret » (m) : un point
// tous les 10 cm, soit 51 points sur les 5 m — assez pour lire la forme de
// l'onde, assez peu pour distinguer chaque point à l'œil.
//
//  Densifier ce chapelet a été essayé (6,25 cm, 81 points, sphères affinées
//  d'un facteur 1,5 pour faire la place) et abandonné : les sphères ne
//  bougeant que verticalement, plus le pas est serré, plus l'œil apparie une
//  sphère avec la mauvaise voisine — l'onde semble alors reculer (effet
//  stroboscopique perceptif, aucun pixel n'est faux). Le pas de 10 cm est la
//  densité au-delà de laquelle l'illusion s'installe.
var CORDE_BEAD_STEP_M = 0.10;
// Pas plancher (m) : garde-fou contre l'illusion stroboscopique ci-dessus
// quand l'ajustement à λ (cf. _cordeBeadStepM dans tube.js) resserrerait le
// chapelet au-delà de la densité jugée sûre.
var CORDE_BEAD_STEP_MIN = 0.08;
var MU_DEFAULT        = 1.0;    // masse linéique par défaut (kg/m)
var T_DEFAULT         = 4.0;    // tension par défaut (N)
// C_BASE_CORDE : px/s par unité de célérité (m/s) — recalibré dans tube.js resize
var C_BASE_CORDE      = 43.0;
// Borne haute du slider Amplitude (cm) — sert de référence à l'échelle
// verticale, à l'écran comme sur les graphes (cf. _recalcMemAmplitudeCorde).
var CORDE_AMPL_CM_MAX = 5.0;
// Demi-étendue de l'axe y des graphes (cm). FIXE, et non calée sur
// l'amplitude courante : sinon l'axe se redimensionnait exactement comme la
// courbe et le curseur Amplitude semblait sans effet sur le graphe.
var CORDE_Y_AXIS_CM   = 1.12 * CORDE_AMPL_CM_MAX;

// Signal « Périodique » : sin(x) + 0,6·sin(3x) + 0,35·sin(2x) — l'harmonique 3
// crée 6 extrema nets par période (3 maxima, 3 minima), et l'harmonique 2
// (paire) casse la symétrie : les lobes positifs et négatifs ne se
// ressemblent plus. Normalise le pic (trouvé numériquement, ≈ 1,507097)
// pour que l'amplitude affichée corresponde au déplacement maximal réel.
var PERIODIC_NORM = 1 / 1.507097;

// ── État global de la simulation corde ────────────────────────────────
var simCorde = {

    // ── Contrôle de l'animation ─────────────────────────────────────
    paused      : false,
    simTime     : 0,

    // ── Mode source : null | 'impulse' | 'sinus' ────────────────────
    sourceMode        : null,
    impulsePropagating: false,
    // simTime en dessous duquel le pot vibrant est encore en train de
    // bouger (fin de la dernière impulsion lancée) — sert uniquement au
    // bouton Activer/Désactiver, qui doit s'éteindre dès que LA SOURCE est
    // au repos, sans attendre que l'onde ait fini de traverser la corde.
    sourceActiveUntil : 0,

    // ── Source — composante sinusoïdale ─────────────────────────────
    //  sinPhase : phase accumulée (rad). Elle n'est JAMAIS recalculée à
    //  partir de (t − t_départ) : on l'incrémente de 2π·f·dt à chaque pas.
    //  Changer f en cours de route infléchit donc la suite du signal sans
    //  créer de saut de phase, et sans toucher à ce qui est déjà émis.
    sinusoidalActive : false,
    sinPhase         : 0,

    // ── Source — composante périodique non sinusoïdale ───────────────
    //  Même principe de phase accumulée que sinPhase (cf. ci-dessus) :
    //  somme fondamentale + harmonique 2, normalisée pour que le pic
    //  atteigne exactement amplitudeCm (cf. PERIODIC_NORM).
    periodicActive : false,
    periodicPhase  : 0,

    // ── Source — mode Libre (pilotée à la souris) ────────────────────
    //  Le pot vibrant est débrayé : c'est l'utilisateur qui tient le bout
    //  de la corde et impose lui-même le déplacement. Lâcher la boule ne la
    //  ramène pas au repos : elle reste où on l'a laissée, comme une main
    //  qui tient la corde.
    //
    //  DEUX hauteurs, et non une seule : la souris n'émet qu'un événement
    //  par frame (~60 Hz) alors que la source est échantillonnée à 1/SRC_DT
    //  (600 Hz). Réutiliser directement la position du curseur reviendrait à
    //  écrire dix échantillons identiques d'affilée, soit un escalier de
    //  paliers gravé sur la corde. freeTargetY reçoit donc le curseur, et
    //  freeY — la valeur réellement émise — l'y rejoint par interpolation
    //  linéaire, un pas à la fois (cf. boucle d'animation dans ui.js).
    freeActive   : false,
    freeY        : 0,
    freeTargetY  : 0,
    freeDragging : false,

    //  Deux derniers échantillons BRUTS de la souris (valeur + horodatage
    //  performance.now()), pour reconstituer par interpolation le mouvement
    //  réel de la souris ENTRE deux pointermove — eux n'arrivent qu'à
    //  ~60 Hz. freeTargetY est ensuite recalculé à chaque frame à partir de
    //  ces deux points plutôt que de sauter directement à la valeur brute
    //  (cf. boucle d'animation dans ui.js), ce qui évite les plateaux qui
    //  se gravaient en escalier une fois filtrés par freeY.
    freeRawT0 : 0, freeRawY0 : 0,
    freeRawT1 : 0, freeRawY1 : 0,

    // ── Source — impulsions (superposables) ─────────────────────────
    impulses : [],

    // ── Historique de la source (tampon circulaire) ──────────────────
    //  srcD : déplacement émis par le pot vibrant (cm, valeur physique)
    //  srcS : abscisse curviligne cumulée S(t) = ∫ c dt (m) — distance
    //         totale parcourue depuis t = 0 par un front émis à t = 0.
    //  Un point situé à la distance x lit l'échantillon dont le S vaut
    //  S(t) − x : inverser S revient à remonter au temps d'émission, ce
    //  qui reste exact même si c a changé entre-temps.
    srcD    : null,
    srcS    : null,
    srcN    : 0,     // nombre d'échantillons valides
    srcHead : 0,     // index de la prochaine écriture
    srcTNew : 0,     // simTime du dernier échantillon
    srcSCur : 0,     // dernière valeur de S (m)
    srcSeq  : 0,     // compteur d'écritures — invalidation du cache y(x)
    lastEmitT : -1e9, // dernier instant où la source a émis autre chose que 0

    // ── Paramètres physiques de la corde ────────────────────────────
    freq        : 1.5,          // fréquence de la sinusoïdale (Hz)
    amplitudeCm : 2.0,          // amplitude CIBLE, réglée par le curseur (cm, affiché)
    amplitudeCmEff : 2.0,       // amplitude RÉELLEMENT émise (cf. stepSourceCorde) —
                                 // rattrape amplitudeCm à vitesse bornée pour éviter
                                 // qu'un coup de curseur en cours d'oscillation ne
                                 // grave un saut brutal dans le signal émis
    mu          : MU_DEFAULT,   // masse linéique (kg/m)
    T_tension   : T_DEFAULT,    // tension (N)
    attenuation : 0.0,          // coefficient d'atténuation

    // ── Propriétés dérivées ──────────────────────────────────────────
    c_sim : 0,    // célérité en px/s
    c_cms : 0,    // célérité en m/s (affichée)

    // ── Échelle verticale (recalibrée dans resize) ───────────────────
    pxPerCmAmpl  : 1,    // px par cm — conversion valeur physique → écran
                          // (les déplacements circulent en cm dans tout le
                          //  code, la conversion n'a lieu qu'au tracé)

    // ── Géométrie de la zone corde (renseignée par tube.js resize) ────
    cordeLeft   : 0,
    cordeRight  : 0,
    cordeMiddleY: 0,    // y de la corde au repos (centre vertical)
    cordeTop    : 0,
    cordeBottom : 0,
    cordeLength : 0,    // = cordeRight − cordeLeft (px)

    // ── Aspect de la corde : 'continu' | 'discret' ───────────────────
    //  Purement visuel : la physique et les graphes sont identiques dans
    //  les deux cas. En 'discret' la corde est dessinée comme un chapelet
    //  de points matériels reliés (cf. _drawCordeBeads dans tube.js), ce
    //  qui rend visible le fait que chaque point ne fait qu'osciller
    //  verticalement en reproduisant, avec retard, le mouvement du
    //  précédent. Les balises se calent alors sur ces points.
    aspect : 'continu',

    // ── Balises (lignes verticales draggables) ───────────────────────
    // frac = position relative (0–1) le long de la corde — utilisée pour
    // recalculer x au resize et garder la balise à distance constante
    // du vibreur, indépendamment de la largeur du canvas.
    beacon1 : { active: false, x: 0, frac: 0.30 },
    beacon2 : { active: false, x: 0, frac: 0.65 },

    // Trace y(t) à recalculer au prochain rendu (balise déplacée) —
    // cf. rebuildYtDataCorde
    ytDirty1 : false,
    ytDirty2 : false,

    // ── Flèche de longueur d'onde (draggable horizontalement) ─────────
    // lambdaX = abscisse écran de l'extrémité gauche de la flèche ;
    // lambdaFrac = même position en relatif (0–1) le long de la corde,
    // utilisée pour recalculer lambdaX au resize (comme les balises).
    // La largeur, elle, n'est jamais stockée : recalculée à chaque frame
    // depuis c_sim et freq, pour suivre en direct tout changement de λ.
    lambdaVisible : false,
    lambdaX       : 0,
    lambdaFrac    : 0.08,

    // ── Données graphes ──────────────────────────────────────────────
    //  yxX/yxY (Float32Array) : snapshot y(x) courant, partagé par le tracé
    //  et le hover snappé — yxSig évite de le recalculer quand rien n'a
    //  changé (typiquement en pause).
    graphMode : 'dpx',   // 'dpx' (spatial) | 'dpt' (temporel)
    yxX       : null,
    yxY       : null,
    yxN       : 0,
    yxSig     : null,
    ytBuf1    : null,    // tampon circulaire — série temporelle balise 1
    ytBuf2    : null,    // tampon circulaire — série temporelle balise 2
    // Horloge du graphe y(t) : null tant que la source n'a pas été activée
    // pour la 1ère fois depuis le dernier changement de mode/RAZ (graphe en
    // attente) ; sinon simTime au moment de cette 1ère activation (origine
    // de la fenêtre glissante). Un changement de mode (sélecteur Corde)
    // remet toujours à null, quel que soit le nouveau mode choisi.
    ytTimeOrigin : null,

    // ── Vue graphe y(t) ──────────────────────────────────────────────
    graphView        : { xMin: 0, xMax: 5, yMin: -1, yMax: 1 },
    graphCursorMode  : false,

    // ── Vue graphe y(x) ──────────────────────────────────────────────
    graphYxYMin : -1,
    graphYxYMax :  1,

    // ── Propriétés de l'onde (readout étendu) ─────────────────────────
    wavePropsVisible : false,
    speedFactor      : 1.0,

    // ── Options : zone graphe affichée ou non (désactivé par défaut) ──
    graphVisible     : false,
};

// ══════════════════════════════════════════════════════════════════════
//  Calcul de la célérité de la corde
//  c = √(T / μ)  analogue à c = √(K / ρ)
// ══════════════════════════════════════════════════════════════════════

function updateCeleriteCorde() {
    if (simCorde.mu <= 0) return;
    var c_ms       = Math.sqrt(simCorde.T_tension / simCorde.mu);   // m/s, formule réelle
    simCorde.c_cms = c_ms;                  // m/s — c'est CETTE valeur qui régit
                                            // la propagation (cf. stepSourceCorde)
    simCorde.c_sim = c_ms * C_BASE_CORDE;   // px/s — seulement pour calibrer la
                                            // finesse d'échantillonnage du tracé
}

// La corde est « au repos » : cf. _srcIsQuiet.
function cordeIsQuiet() {
    return _srcIsQuiet(simCorde, CORDE_LENGTH_M, simCorde.c_cms);
}

// ══════════════════════════════════════════════════════════════════════
//  Avancement de la source corde d'un pas SRC_DT
//
//  Appelé à pas fixe par la boucle d'animation (ui.js). C'est le SEUL
//  endroit où l'on consulte freq / amplitudeCm / c : une fois l'échantillon
//  écrit, il est figé. Bouger un curseur n'affecte donc que la suite de
//  l'émission, jamais l'onde déjà présente sur la corde.
//
//  Le déplacement est enregistré en centimètres (valeur physique) et S
//  progresse en mètres.
// ══════════════════════════════════════════════════════════════════════

// Vitesse maximale de rattrapage de amplitudeCmEff vers amplitudeCm, en cm par
// seconde SIMULÉE. Un déplacement de curseur à mi-oscillation ne grave donc
// plus un saut brutal dans le signal émis (visible en corde épaisse + ralenti) :
// la nouvelle amplitude s'installe progressivement sur quelques pas SRC_DT au
// lieu de s'appliquer d'un coup au prochain échantillon.
var CORDE_AMPL_SLEW_CMPS = 60;

function stepSourceCorde(t) {
    var d = 0;

    // ── Rattrapage borné de l'amplitude réellement émise vers la cible ──
    var amplDiff = simCorde.amplitudeCm - simCorde.amplitudeCmEff;
    var amplStep = CORDE_AMPL_SLEW_CMPS * SRC_DT;
    if (Math.abs(amplDiff) <= amplStep) simCorde.amplitudeCmEff = simCorde.amplitudeCm;
    else                                simCorde.amplitudeCmEff += Math.sign(amplDiff) * amplStep;
    var ampl = simCorde.amplitudeCmEff;

    // ── Composante sinusoïdale : phase accumulée ──────────────────────
    // Jamais recalculée depuis (t − t_départ) : changer f infléchit la suite
    // du signal sans créer de saut de phase.
    if (simCorde.sinusoidalActive) {
        simCorde.sinPhase += 2 * Math.PI * simCorde.freq * SRC_DT;
        if (simCorde.sinPhase > 2 * Math.PI) simCorde.sinPhase -= 2 * Math.PI;
        d += ampl * Math.sin(simCorde.sinPhase);
    }

    // ── Composante périodique non sinusoïdale (multi-lobes, asymétrique) ──
    if (simCorde.periodicActive) {
        simCorde.periodicPhase += 2 * Math.PI * simCorde.freq * SRC_DT;
        if (simCorde.periodicPhase > 2 * Math.PI) simCorde.periodicPhase -= 2 * Math.PI;
        var p = simCorde.periodicPhase;
        d += ampl * PERIODIC_NORM * (Math.sin(p) + 0.6 * Math.sin(3 * p) + 0.35 * Math.sin(2 * p));
    }

    // ── Mode Libre : la hauteur imposée à la souris EST le signal ─────
    if (simCorde.freeActive) d += simCorde.freeY;

    // ── Composantes impulsions (superposables) ────────────────────────
    for (var i = 0; i < simCorde.impulses.length; i++) {
        var tau = t - simCorde.impulses[i].startTime;
        if (tau >= 0 && tau <= T_IMPULSE) {
            d += ampl * (1 - Math.cos(2 * Math.PI * tau / T_IMPULSE)) / 2;
        }
    }

    _srcPush(simCorde, t, d, simCorde.c_cms);
}

// ══════════════════════════════════════════════════════════════════════
//  Déplacement transversal de la corde au point x_px au temps t_sim
//
//  Modèle : onde progressive amortie, corde infinie à droite (pas de
//  réflexion). Le point situé à la distance x lit ce que la source a émis
//  quand le front avait parcouru S(t) − x :
//      y(x, t) = d_émis(S(t) − x) × exp(−α·x/L)
//
//  RETOURNE UNE VALEUR PHYSIQUE EN cm (conversion en px au tracé, via
//  simCorde.pxPerCmAmpl). x_px est en pixels écran, converti en mètres :
//  la physique est ainsi totalement indépendante de la taille du canvas.
// ══════════════════════════════════════════════════════════════════════

function cordeDisplacement(x_px, t_sim) {
    if (simCorde.cordeLength <= 0) return 0;

    var x_m = x_px * CORDE_LENGTH_M / simCorde.cordeLength;
    var d   = _srcDAtS(simCorde, _srcSAtTime(simCorde, t_sim, simCorde.c_cms) - x_m);
    if (d === 0) return 0;

    var alpha = simCorde.attenuation * 5;
    return d * Math.exp(-alpha * x_m / CORDE_LENGTH_M);
}

// ══════════════════════════════════════════════════════════════════════
//  Mise à jour du snapshot y(x)
//  Analogue à updateDpxData() : un seul calcul par frame, partagé par le
//  tracé et le hover snappé, avec skip via signature quand rien n'a changé.
//  yxY est stocké en cm (valeur physique), comme cordeDisplacement.
// ══════════════════════════════════════════════════════════════════════

var CORDE_YX_PTS_PER_PX = 2;
var CORDE_YX_PTS_MIN    = 300;
var CORDE_YX_PTS_MAX    = 4000;

// Le profil ne dépend plus que de l'historique émis (srcSeq), de la
// géométrie et de l'atténuation : freq / amplitude n'ont plus d'effet
// rétroactif, donc plus besoin de les surveiller ici.
function _cordeYxSignature() {
    var s = simCorde;
    return s.srcSeq + '|' + s.simTime + '|' + s.cordeLength + '|' +
           s.attenuation + '|' + s.graphMode;
}

function updateYxData() {
    var sig = _cordeYxSignature();
    if (simCorde.yxSig === sig) return;
    simCorde.yxSig = sig;

    var L = simCorde.cordeLength;
    simCorde.yxN = 0;
    if (L <= 0) return;

    var freqEff = (simCorde.sourceMode === 'impulse') ? 1.0 / T_IMPULSE : simCorde.freq;
    var lambda  = (simCorde.c_sim > 0) ? simCorde.c_sim / freqEff : L;

    var gW = (typeof graphCanvas !== 'undefined' && graphCanvas && graphCanvas.clientWidth > 0)
        ? graphCanvas.clientWidth : L;
    if (simCorde.graphMode === 'both') gW *= 0.5;

    var N = Math.min(CORDE_YX_PTS_MAX, Math.max(CORDE_YX_PTS_MIN, Math.ceil(gW * CORDE_YX_PTS_PER_PX)));
    var pxPerLambda = (lambda > 0) ? gW * lambda / L : gW;
    if (pxPerLambda > 0 && pxPerLambda < 8) {
        N = Math.min(CORDE_YX_PTS_MAX, Math.ceil(N * 8 / Math.max(0.5, pxPerLambda)));
    }

    if (!simCorde.yxX || simCorde.yxX.length < N + 1) {
        simCorde.yxX = new Float32Array(N + 1);
        simCorde.yxY = new Float32Array(N + 1);
    }
    for (var i = 0; i <= N; i++) {
        var x = i / N * L;
        simCorde.yxX[i] = x;
        simCorde.yxY[i] = cordeDisplacement(x, simCorde.simTime);
    }
    simCorde.yxN = N + 1;
}

// ══════════════════════════════════════════════════════════════════════
//  Enregistrement y(t) aux positions des balises actives
// ══════════════════════════════════════════════════════════════════════

function _ytBufCorde(n) {
    var key = (n === 1) ? 'ytBuf1' : 'ytBuf2';
    if (!simCorde[key]) simCorde[key] = _cbufMake(DP_MAX_POINTS);
    return simCorde[key];
}
function _ytClearCorde(n) { _cbufClear(_ytBufCorde(n)); }

// Déplacement d'une balise : la trace n'est pas effacée, elle est recalculée
// pour la nouvelle position (cf. _cbufRebuild). Le recalcul est différé au
// prochain rendu par un drapeau, pour ne le faire qu'une fois par frame et
// non à chaque pointermove.
function _ytMarkMovedCorde(n) { simCorde[(n === 1) ? 'ytDirty1' : 'ytDirty2'] = true; }

function rebuildYtDataCorde() {
    for (var n = 1; n <= 2; n++) {
        var key = (n === 1) ? 'ytDirty1' : 'ytDirty2';
        if (!simCorde[key]) continue;
        simCorde[key] = false;
        var b = (n === 1) ? simCorde.beacon1 : simCorde.beacon2;
        if (!b.active) continue;
        var xb = b.x - simCorde.cordeLeft;
        _cbufRebuild(_ytBufCorde(n), function (t) { return cordeDisplacement(xb, t); });
    }
}

function updateYtData(t) {
    if (simCorde.beacon1.active) _cbufPush(_ytBufCorde(1), t, cordeDisplacement(simCorde.beacon1.x - simCorde.cordeLeft, t));
    if (simCorde.beacon2.active) _cbufPush(_ytBufCorde(2), t, cordeDisplacement(simCorde.beacon2.x - simCorde.cordeLeft, t));
}

// ══════════════════════════════════════════════════════════════════════
//  Nettoyage des anciennes impulsions corde
// ══════════════════════════════════════════════════════════════════════

function pruneImpulsesCorde() {
    if (simCorde.c_cms <= 0) return;
    // Une impulsion est « terminée » quand elle a fini d'être émise ET a
    // fini de traverser la corde (durée exprimée en grandeurs physiques,
    // donc insensible à la taille du canvas).
    var cutoff = simCorde.simTime - T_IMPULSE - CORDE_LENGTH_M / simCorde.c_cms - 0.5;
    simCorde.impulses = simCorde.impulses.filter(function(imp) {
        return imp.startTime > cutoff;
    });
}

// ══════════════════════════════════════════════════════════════════════
//  Remise à zéro de l'animation corde
// ══════════════════════════════════════════════════════════════════════

function resetAnimCorde() {
    simCorde.simTime            = 0;
    simCorde.sourceMode         = null;
    simCorde.sinusoidalActive   = false;
    simCorde.sinPhase           = 0;
    simCorde.periodicActive     = false;
    simCorde.periodicPhase      = 0;
    simCorde.freeY              = 0;
    simCorde.freeTargetY        = 0;
    simCorde.freeDragging       = false;
    simCorde.freeRawT0 = simCorde.freeRawT1 = 0;
    simCorde.freeRawY0 = simCorde.freeRawY1 = 0;
    simCorde.impulses           = [];
    simCorde.impulsePropagating = false;
    simCorde.sourceActiveUntil  = 0;
    _srcClear(simCorde);
    _ytClearCorde(1);
    _ytClearCorde(2);
    simCorde.ytTimeOrigin       = null;   // graphe en attente d'une 1ère activation
    simCorde.yxN                = 0;
    simCorde.yxSig              = null;
    simCorde.graphView          = { xMin: 0, xMax: 5, yMin: -1, yMax: 1 };
    simCorde.graphYxYMin        = -1;
    simCorde.graphYxYMax        =  1;

    // Positions des balises : seul « Remettre à zéro » les restaure, le
    // masquage/réaffichage par les boutons Balise les conserve.
    simCorde.beacon1.frac = 0.30;
    simCorde.beacon2.frac = 0.65;
    simCorde.beacon1.x = simCorde.cordeLeft + simCorde.cordeLength * simCorde.beacon1.frac;
    simCorde.beacon2.x = simCorde.cordeLeft + simCorde.cordeLength * simCorde.beacon2.frac;

    updateCeleriteCorde();
}

// ══════════════════════════════════════════════════════════════════════
//  stepParticles : no-op — le modèle colonnes n'a pas besoin d'intégrer
//  des vitesses. Le repositionnement aléatoire est fait dans drawTube.
//  Conservé pour compatibilité avec ui.js.
// ══════════════════════════════════════════════════════════════════════

function stepParticles(dt) { /* no-op — modèle colonnes */ }

// ══════════════════════════════════════════════════════════════════════
//  rescaleThermalVelocities : no-op — plus de vitesses thermiques
//  Conservé pour compatibilité avec ui.js.
// ══════════════════════════════════════════════════════════════════════

function rescaleThermalVelocities(K_old, K_new) { /* no-op */ }

// ══════════════════════════════════════════════════════════════════════
//  Mise à jour du snapshot ΔP(x)
// ══════════════════════════════════════════════════════════════════════
//  Un seul calcul par frame, partagé par le tracé et le hover snappé (avant
//  cette version, chacun recalculait indépendamment : le tracé en ligne dans
//  _drawDpxGraph avec un échantillonnage propre, dpxData avec un autre —
//  deux fois le coût pour un seul résultat affiché). dpxSig évite même ce
//  calcul unique tant que rien n'a changé (typiquement en pause).

var SON_DPX_PTS_PER_PX = 2;
var SON_DPX_PTS_MIN    = 300;
var SON_DPX_PTS_MAX    = 4000;

// Le champ ne dépend plus que de l'historique émis (srcSeq), de la géométrie
// et de l'atténuation. freq et sourceMode n'y figurent que pour le nombre de
// points du tracé (cf. updateDpxData).
function _dpxSignature() {
    var s = sim;
    return s.srcSeq + '|' + s.simTime + '|' + s.tubeLength + '|' + s.c_sim + '|' +
           s.freq + '|' + s.sourceMode + '|' + s.K + '|' + s.memAmplitude + '|' +
           s.attenuation + '|' + s.graphMode;
}

function updateDpxData() {
    var sig = _dpxSignature();
    if (sim.dpxSig === sig) return;
    sim.dpxSig = sig;

    var L = sim.tubeLength;
    sim.dpxN = 0;
    if (L <= 0) return;

    var freqEff = (sim.sourceMode === 'impulse') ? 1.0 / T_IMPULSE_SON : sim.freq;
    var lambda  = (sim.c_sim > 0) ? sim.c_sim / freqEff : L;  // px tube

    // Nombre de points calé sur la résolution d'affichage du graphe (pas sur λ) :
    // en mode 'both' chaque courbe n'occupe que la moitié du canvas. On augmente
    // ensuite la densité si λ est petite à l'écran, pour ne pas rendre une
    // sinusoïde "pointue" (repliement visuel), même quand ça dépasse 1 pt/px.
    var gW = (typeof graphCanvas !== 'undefined' && graphCanvas && graphCanvas.clientWidth > 0)
        ? graphCanvas.clientWidth : L;
    if (sim.graphMode === 'both') gW *= 0.5;

    var N = Math.min(SON_DPX_PTS_MAX, Math.max(SON_DPX_PTS_MIN, Math.ceil(gW * SON_DPX_PTS_PER_PX)));
    var pxPerLambda = (lambda > 0) ? gW * lambda / L : gW;
    if (pxPerLambda > 0 && pxPerLambda < 8) {
        N = Math.min(SON_DPX_PTS_MAX, Math.ceil(N * 8 / Math.max(0.5, pxPerLambda)));
    }

    if (!sim.dpxX || sim.dpxX.length < N + 1) {
        sim.dpxX = new Float32Array(N + 1);
        sim.dpxY = new Float32Array(N + 1);
    }
    for (var i = 0; i <= N; i++) {
        var x = i / N * L;
        sim.dpxX[i] = x;
        sim.dpxY[i] = waveDeltaP(x, sim.simTime);
    }
    sim.dpxN = N + 1;
}

// ══════════════════════════════════════════════════════════════════════
//  Enregistrement ΔP(t) aux positions des balises actives
// ══════════════════════════════════════════════════════════════════════

function _dptBuf(n) {
    var key = (n === 1) ? 'dptBuf1' : 'dptBuf2';
    if (!sim[key]) sim[key] = _cbufMake(DP_MAX_POINTS);
    return sim[key];
}
function _dptClear(n) { _cbufClear(_dptBuf(n)); }

// Déplacement d'une balise — même mécanique que sur la corde
// (cf. _ytMarkMovedCorde / rebuildYtDataCorde).
function _dptMarkMoved(n) { sim[(n === 1) ? 'dptDirty1' : 'dptDirty2'] = true; }

function rebuildDptData() {
    for (var n = 1; n <= 2; n++) {
        var key = (n === 1) ? 'dptDirty1' : 'dptDirty2';
        if (!sim[key]) continue;
        sim[key] = false;
        var b = (n === 1) ? sim.beacon1 : sim.beacon2;
        if (!b.active) continue;
        var xb = b.x - sim.tubeLeft;
        _cbufRebuild(_dptBuf(n), function (t) { return waveDeltaP(xb, t); });
    }
}

function updateDptData(t) {
    if (sim.beacon1.active) _cbufPush(_dptBuf(1), t, waveDeltaP(sim.beacon1.x - sim.tubeLeft, t));
    if (sim.beacon2.active) _cbufPush(_dptBuf(2), t, waveDeltaP(sim.beacon2.x - sim.tubeLeft, t));
}

// ══════════════════════════════════════════════════════════════════════
//  Nettoyage des anciennes impulsions
//  Une impulsion est expirée quand son front arrière a quitté le tube.
// ══════════════════════════════════════════════════════════════════════

function pruneImpulses() {
    if (sim.c_cms <= 0) return;
    // Une impulsion est « terminée » quand elle a fini d'être émise ET a fini
    // de traverser le tube (durée en grandeurs physiques, donc insensible à la
    // taille du canvas).
    var cutoff = sim.simTime - T_IMPULSE_SON - TUBE_LENGTH_CM / sim.c_cms - 0.5;
    sim.impulses = sim.impulses.filter(function(imp) {
        return imp.startTime > cutoff;
    });
}

// ══════════════════════════════════════════════════════════════════════
//  Rescale des vitesses thermiques après changement de K
//  Maintient l'énergie cinétique proportionnelle à K.
// ══════════════════════════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  Remise à zéro de l'animation
//  Ne réinitialise PAS les paramètres physiques (kappa/K, rho, freq, attenuation)
//  ni la position des balises.
// ══════════════════════════════════════════════════════════════════════

function resetAnim() {
    sim.simTime            = 0;
    sim.sourceMode         = null;
    sim.sinusoidalActive   = false;
    sim.sinPhase           = 0;
    sim.sonEmitMode        = null;
    sim.sonEnv             = 0;
    sim.impulses           = [];
    sim.impulsePropagating = false;
    sim.sourceActiveUntil  = 0;
    _srcClear(sim);
    _dptClear(1);
    _dptClear(2);
    sim.dptTimeOrigin      = null;   // graphe en attente d'une 1ère activation
    sim.dptArmedMode       = null;
    sim.dpxN               = 0;
    sim.dpxSig             = null;
    sim.graphView          = { xMin: 0, xMax: 5, yMin: -1, yMax: 1 };
    sim.graphDpxYMin       = -1;
    sim.graphDpxYMax       =  1;

    // Positions des balises : seul « Remettre à zéro » les restaure, le
    // masquage/réaffichage par les boutons Balise les conserve.
    sim.beacon1.frac = 0.30;
    sim.beacon2.frac = 0.65;
    sim.beacon1.x = sim.tubeLeft + sim.tubeLength * sim.beacon1.frac;
    sim.beacon2.x = sim.tubeLeft + sim.tubeLength * sim.beacon2.frac;

    initCols();
    updateCelerite();
}

// ══════════════════════════════════════════════════════════════════════
//  Sélection de particules par proximité
//
//  Le clic désigne une particule TELLE QU'ELLE EST AFFICHÉE ; on remonte à
//  sa position de repos, puis on sélectionne tout le paquet qui partage
//  cette position de repos à selectionRadius près. Comparer directement le
//  clic à x0, comme on le faisait, revenait à ignorer le déplacement de
//  l'onde : on cliquait sur un paquet et on en sélectionnait un autre,
//  décalé de u(x0) — soit plusieurs dizaines de pixels, et précisément
//  quand l'onde est la plus ample.
//
//  u(x0) n'étant pas inversible analytiquement (historique de source), on
//  balaie les particules une fois pour trouver l'affichée la plus proche.
//  C'est du O(N) une seule fois par clic, donc sans effet sur le rendu.
//
//  Le paquet est ensuite défini sur x0 et non sur la position affichée :
//  ses membres restent donc solidaires quand l'onde les déplace, ce qui est
//  tout l'intérêt pédagogique de la sélection.
//
//  Paramètres :
//    • xScreen : abscisse cliquée, en px depuis le bord gauche du canvas
//    • modifiers.ctrl : true si Ctrl est enfoncé (ajouter à la sélection)
//    • modifiers.shift : true si Maj est enfoncée (retirer de la sélection)
//
//  Logique :
//    • Clic normal : effacer tout, sélectionner proximité
//    • Ctrl+clic : ajouter à la sélection actuelle
//    • Maj+clic : retirer de la sélection actuelle
// ══════════════════════════════════════════════════════════════════════

function selectNearbyParticles(xScreen, modifiers) {
    if (!sim.cols || sim.cols.length === 0) return;

    var ctrl = modifiers && modifiers.ctrl;
    var shift = modifiers && modifiers.shift;

    // Mode normal (aucun modifieur) : reset + sélectionner
    if (!ctrl && !shift) {
        for (var i = 0; i < sim.cols.length; i++) {
            sim.cols[i].selected = false;
        }
    }

    // ── Position de repos visée : celle de la particule affichée la plus
    //    proche du clic.
    // On compare le clic à la position de repos EFFECTIVE (morph du réseau
    // compris, cf. colRestX) : à κ élevé, la particule n'est plus là où son
    // x0 jitteré la place.
    var t = sim.simTime, best = -1, bestD = Infinity;
    for (var i = 0; i < sim.cols.length; i++) {
        var xr = colRestX(sim.cols[i]);
        var xd = sim.tubeLeft + xr + waveDisplacementDisplay(xr, t);
        var dd = Math.abs(xd - xScreen);
        if (dd < bestD) { bestD = dd; best = i; }
    }
    if (best < 0) return;

    // Clic manifestement à côté de toute particule (hors tube, derrière la
    // membrane) : on ne sélectionne rien — le reset éventuel a déjà eu lieu.
    if (bestD > sim.selectionRadius) return;

    // Le PAQUET, lui, reste défini sur le x0 canonique et non sur la position
    // effective : la composition de la sélection ne change donc pas quand on
    // bouge le curseur Rigidité, elle se contente de suivre le morph.
    var x0_click = sim.cols[best].x0;

    // Itérer sur toutes les particules et tester la proximité
    for (var i = 0; i < sim.cols.length; i++) {
        var distance = Math.abs(sim.cols[i].x0 - x0_click);

        if (distance <= sim.selectionRadius) {
            if (shift) {
                // Maj+clic : retirer
                sim.cols[i].selected = false;
            } else {
                // Clic normal ou Ctrl+clic : ajouter/sélectionner
                sim.cols[i].selected = true;
            }
        }
    }
}

// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  questions.js — Questions aléatoires du mode test
//  Dépend de sim.js (mise en forme). Ne touche ni au plan ni à la page.
//
//  Chaque modèle est une fonction qui tire une question :
//    enonce, donnees   HTML ; les données viennent dessous, plus petites
//    vecteurs    vecteurs dessinés { nom, x, y, ox, oy, coul }, en carreaux
//    points, arcs, decor, courbe, echelle, sansAxes   dessin (plan.js, planTest)
//    type 'trace'   attendu { x, y, ox, oy }, nomReponse ; libre: true pour un
//                tracé hors de la grille, jugé avec une tolérance (ecart) ;
//                sansLongueur: true si seuls la direction et le sens comptent
//    type 'saisie'  champs [{ avant, att, unite, tol }] : l'élève écrit la
//                valeur et l'unité
//    type 'choix'   choix [HTML…], bon : indice ; unEssai
//    erreurs     [{ si: réponse => booléen, msg }] : première erreur reconnue
//    explication HTML, montrée une fois la question terminée
//    corrige     vecteur montré à la correction : { termes: [[k, nom]…] } pour
//                rejouer la construction, ou { x, y } ; avec ox, oy
//    centre      vue centrée sur l'objet
//    droite      [P, Q] : droite montrée à la correction
//  Une réponse vaut { x, y, ox, oy } pour un tracé, le tableau des nombres
//  pour une saisie.
// ══════════════════════════════════════════════════════════════════════

'use strict';

const BLEU = '#2a6aaa', ROUGE = '#c05020', VERT = '#1f8a45', VIOLET = '#7a4ab0', GRIS = '#4a5a68', OCRE = '#96700a', ROSE = '#b0307a';

// Définitions au choix de l'enseignant (fenêtre de choix du thème)
//   vitesse : 'encadre' M1M3/(2Δt), 'suivant' M2M3/Δt
//   delta   : 'encadre' v3 − v1, 'suivant' v3 − v2
const defs = { vitesse: 'encadre', delta: 'encadre' };

// ══════════════════════════════════════════════════════════════════════
//  Tirages
// ══════════════════════════════════════════════════════════════════════

const entier = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const parmi = l => l[Math.floor(Math.random() * l.length)];
function melange(l) {
  l = l.slice();
  for (let i = l.length - 1; i > 0; i--) { const j = entier(0, i); [l[i], l[j]] = [l[j], l[i]]; }
  return l;
}
// Tire jusqu'à ce que la condition soit remplie
function tire(f, ok) { for (let i = 0; i < 3000; i++) { const r = f(); if (ok(r)) return r; } throw new Error('tirage impossible'); }

const RAD = Math.PI / 180;
const memes = (a, b, tol) => Math.abs(a - b) <= (tol || 1e-6);
const presque = (a, b) => memes(a, b, 0.02 * Math.abs(b) + 1e-6);      // valeurs arrondies
const memeVec = (r, x, y) => memes(r.x, x) && memes(r.y, y);
const oppose = v => ({ x: -v.x, y: -v.y });
const moins = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const plus = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const polaire = (n, deg) => ({ x: net(n * Math.cos(deg * RAD)), y: net(n * Math.sin(deg * RAD)) });
// Coordonnées ni nulles ni égales entre elles : x et y ne se confondent pas
const franc = v => v.x && v.y && Math.abs(v.x) !== Math.abs(v.y);
function alea(mx, my) { return tire(() => ({ x: entier(-mx, mx), y: entier(-my, my) }), franc); }
// Deux forces non colinéaires dont la somme tient dans le plan
function couple() {
  return tire(() => [alea(6, 4), alea(6, 4)], ([a, b]) => {
    const s = plus(a, b);
    return Math.abs(a.x * b.y - a.y * b.x) > 0.25 * norme(a) * norme(b) && Math.abs(s.x) <= 8 && Math.abs(s.y) <= 5 && norme(s) >= 2;
  });
}
const TRIPLETS = [[3, 4], [4, 3], [-3, 4], [4, -3], [-4, 3], [3, -4], [-3, -4], [-4, -3]];

// Tracé libre comparé au vecteur attendu, comme on corrige une copie : 6° et
// 10 % de tolérance, un quart de carreau au moins, départ au bon point.
function ecart(r, a, sansLongueur) {
  const n = norme(a), l = norme(r), travers = Math.abs(r.x * a.y - r.y * a.x) / n;
  const droite = sansLongueur ? travers <= l * Math.sin(10 * RAD) : travers <= Math.max(0.25, l * Math.sin(6 * RAD));
  const e = { droite: droite, sens: r.x * a.x + r.y * a.y > 0, longueur: sansLongueur ? l >= 0.8 : Math.abs(l - n) <= Math.max(0.25, 0.1 * n),
    origine: a.ox === undefined || Math.hypot(r.ox - a.ox, r.oy - a.oy) <= 0.3 };
  e.vecteur = e.droite && e.sens && e.longueur;
  return e;
}
const ressemble = (r, x) => ecart(r, x).vecteur;

// ══════════════════════════════════════════════════════════════════════
//  Écriture
// ══════════════════════════════════════════════════════════════════════

const sig = (x, n) => +x.toPrecision(n || 3);
const par = x => x < 0 ? '(' + fmt(x) + ')' : fmt(x);
// Mouvement : le premier point dessiné ne s'appelle pas toujours M1. decal est
// tiré avec chaque mouvement ; n désigne le rang du point sur la figure.
let decal = 0;
const M = n => 'M' + '₀₁₂₃₄₅₆₇₈₉'[n + decal];
const nV = n => 'v_' + (n + decal), nD = n => 'Δv_' + (n + decal);
const valV = n => val('v', n + decal), valD = n => val('Δv', n + decal);
const F = (i, c) => vecH(i ? 'F_' + i : 'F', c);
const COUL_V = { 2: BLEU, 3: ROUGE, 4: OCRE };
const vit = n => vecH(nV(n), COUL_V[n]);
const val = (nom, i) => (/^[ΣΔ]/.test(nom) ? nom[0] + '<i>' + nom.slice(1) : '<i>' + nom) + '</i>' + (i ? '<sub>' + i + '</sub>' : '');
const textEchelle = e => trad('1 carreau = {k} {u}', { k: fmt(e.k), u: e.u });
const joint = l => l.filter(Boolean).map(x => '<span class="donnee">' + x + '</span>').join(' &emsp; ');

// Erreurs communes à plusieurs questions, formulées une seule fois
const ERR = {
  echelle: () => trad('Il manque l\'échelle : 1 carreau ne vaut pas 1 unité.'),
  origine: p => trad('Le vecteur est juste, mais il doit partir de {p}.', { p: p }),
  sens: () => trad('La direction est bonne, mais le sens est inversé.'),
  valeurs: () => trad('Les valeurs ne s\'ajoutent pas : les forces n\'ont pas la même direction.')
};

// ══════════════════════════════════════════════════════════════════════
//  Mouvements
//  Cinq positions M1 à M5 calculées à intervalles de temps égaux.
//    P[n] en carreaux ; lambda : mètres par carreau ; dt en s ;
//    k : échelle des vitesses, en m/s par carreau ; courbe : trajectoire
// ══════════════════════════════════════════════════════════════════════

const G = 9.81;

// Échelle simple pour des flèches de 2,4 à 5 carreaux
function echelleVitesse(v) { return [0.1, 0.2, 0.5, 1, 2, 5, 10, 20].find(k => v / k <= 5); }

function centre(m) {
  decal = entier(0, 4);
  const xs = m.courbe.map(p => p.x), ys = m.courbe.map(p => p.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const c = p => ({ x: p.x - cx, y: p.y - cy });
  m.P = m.P.map(p => p && c(p)); m.courbe = m.courbe.map(c);
  return m;
}

const MOUVEMENTS = {
  // Chute libre : la vitesse verticale perd 2 carreaux par intervalle
  parabole() {
    const s = parmi([1, -1]), p = parmi([2, 2.5]), h = parmi([3, 4]), dt = parmi([0.2, 0.4]), lambda = G * dt * dt / 2;
    const f = t => ({ x: s * p * t, y: h * t - t * (t - 1) });
    return centre({ genre: 'parabole', phrase: trad('Une balle est lancée.'),
      P: [null, 0, 1, 2, 3, 4].map(t => t === null ? null : f(t)), courbe: Array.from({ length: 49 }, (_, i) => f(i / 12)), lambda: lambda, dt: dt, k: dt === 0.4 ? 2 : 1, cote: () => [0, 1] });
  },
  cercle() {
    const s = parmi([1, -1]), pas = s * parmi([36, 38, 40]), a0 = 90 - 2 * pas + parmi([0, 0, 180]) + parmi([-20, 0, 20]);
    const auto = Math.random() < 0.5, lambda = auto ? 4 : 0.8, dt = auto ? 1.5 : 1, f = t => polaire(5, a0 + pas * t);
    const v = 10 * Math.sin(Math.abs(pas) / 2 * RAD) * lambda / dt;
    const m = { genre: 'cercle', phrase: auto ? trad('Une voiture roule dans un virage à vitesse de valeur constante.')
      : trad('Un enfant est sur un manège qui tourne régulièrement.'),
    P: [null].concat([0, 1, 2, 3, 4].map(f)), courbe: Array.from({ length: 49 }, (_, i) => f(i / 12)), lambda: lambda, dt: dt, k: echelleVitesse(v) };
    const dehors = [null].concat([0, 1, 2, 3, 4].map(f));
    m.cote = n => [Math.sign(dehors[n].x) || 1, Math.sign(dehors[n].y) || 1];
    return centre(m);
  },
  // Ligne droite. evolution : 1 accélère, -1 freine, 0 uniforme
  droite(evolution) {
    const e = evolution === undefined ? parmi([1, -1]) : evolution, ski = e === 1 && Math.random() < 0.5, s = parmi([1, -1]);
    const pas = e === 0 ? [3, 3, 3, 3] : e > 0 ? [1, 2.5, 4, 5.5] : [5.5, 4, 2.5, 1], k = e < 0 ? parmi([2, 5]) : 2;
    const d = ski ? polaire(1, s > 0 ? -20 : -160) : { x: s, y: 0 };
    let t = 0;
    const P = [null, { x: 0, y: 0 }].concat(pas.map(p => { t += p; return { x: d.x * t, y: d.y * t }; }));
    return centre({ genre: 'droite', evolution: e, P: P, courbe: [{ x: -d.x, y: -d.y }, { x: d.x * (t + 1), y: d.y * (t + 1) }], lambda: 0.8 * k, dt: 1, k: k, cote: () => [ski ? s : 0, 1],
      phrase: ski ? trad('Un skieur descend une pente en ligne droite.')
        : e > 0 ? trad('Une voiture accélère en ligne droite.')
          : e < 0 ? trad('Une voiture freine en ligne droite.')
            : trad('Une voiture roule en ligne droite.') });
  }
};

// Vitesse au point n, en carreaux, selon la définition choisie (ou l'autre)
function vitesse(m, n, def) {
  const d = (def || defs.vitesse) === 'suivant' ? moins(m.P[n + 1], m.P[n]) : moins(m.P[n + 1], m.P[n - 1]);
  const f = m.lambda / m.dt / m.k / ((def || defs.vitesse) === 'suivant' ? 1 : 2);
  return { x: net(d.x * f), y: net(d.y * f) };
}
const valeurV = (m, n, def) => norme(vitesse(m, n, def)) * m.k;        // en m/s
const distance = (m, a, b) => +sig(norme(moins(m.P[b], m.P[a])) * m.lambda).toFixed(2);
// Valeur retrouvée à partir des distances écrites, déjà arrondies
const vEcrite = (m, n) => sig(defs.vitesse === 'suivant' ? distance(m, n, n + 1) / m.dt : distance(m, n - 1, n + 1) / 2 / m.dt);
const autre = d => d === 'suivant' ? 'encadre' : 'suivant';

// Indices (final, initial) de la variation de vitesse au point n
const bornes = (n, def) => [n + 1, (def || defs.delta) === 'suivant' ? n : n - 1];
function delta(m, n, def) { const [b, a] = bornes(n, def); return moins(vitesse(m, b), vitesse(m, a)); }

const formuleV = (n, def) => vecH(nV(n)) + ' = ' + ((def || defs.vitesse) === 'suivant' ? vecH(M(n) + M(n + 1)) + ' / Δ<i>t</i>' : vecH(M(n - 1) + M(n + 1)) + ' / (2 Δ<i>t</i>)');
const nomDelta = (n, c) => vecH(nD(n), c);
const formuleD = (n, c) => { const [b, a] = bornes(n); return nomDelta(n, c) + ' = ' + vit(b) + ' − ' + vit(a); };
const flecheV = (m, n) => ({ nom: nV(n), ...vitesse(m, n), ox: m.P[n].x, oy: m.P[n].y, coul: COUL_V[n] });

// Partie commune aux questions sur un mouvement
function surMouvement(m, q) {
  return { courbe: m.courbe, sansAxes: true, vecteurs: [], erreurs: [],
    points: m.P.map((p, i) => p && { nom: M(i), x: p.x, y: p.y, sx: m.cote(i)[0], sy: m.cote(i)[1] }).filter(Boolean), ...q };
}
const courbe = () => parmi(['parabole', 'cercle']);

// ══════════════════════════════════════════════════════════════════════
//  Vecteur vitesse
// ══════════════════════════════════════════════════════════════════════

// Distances données : la bonne et celle de l'autre définition
const donneesV = (m, n) => joint([M(n) + M(n + 1) + ' = ' + fmt(distance(m, n, n + 1)) + ' m', M(n - 1) + M(n + 1) + ' = ' + fmt(distance(m, n - 1, n + 1)) + ' m', trad('Δ<i>t</i> = {t} s entre deux points successifs', { t: fmt(m.dt) })]);
const calculV = (m, n) => valV(n) + ' = ' + (defs.vitesse === 'suivant' ? fmt(distance(m, n, n + 1)) + ' / ' + fmt(m.dt) : fmt(distance(m, n - 1, n + 1)) + ' / (2 × ' + fmt(m.dt) + ')') + ' = ' + fmt(vEcrite(m, n)) + ' m/s';
const cordeV = n => defs.vitesse === 'suivant' ? [n, n + 1] : [n - 1, n + 1];

function traceVitesse(m, n, donnees) {
  const v = vitesse(m, n), p = m.P[n], [a, b] = cordeV(n), D = '(' + M(a) + M(b) + ')', L = norme(v), e = { k: m.k, u: 'm/s' };
  return surMouvement(m, { enonce: m.phrase + ' ' + trad('Tracer le vecteur vitesse {v}.', { v: vecH(nV(n), VIOLET) }), donnees: joint([formuleV(n), donnees, textEchelle(e)]), echelle: e, libre: true,
    type: 'trace', nomReponse: nV(n), attendu: { ...v, ox: p.x, oy: p.y },
    erreurs: [{ si: r => ressemble(r, v), msg: ERR.origine(M(n)) },
      { si: r => { const c = ecart(r, v); return c.droite && !c.sens; }, msg: trad('Le vecteur vitesse est dans le sens du mouvement.') },
      { si: r => m.genre !== 'droite' && ecart(r, vitesse(m, n, autre(defs.vitesse))).droite, msg: trad('Ce n\'est pas la bonne droite. Ici, le vecteur est parallèle à {d}.', { d: D }) },
      { si: r => !ecart(r, v).droite, msg: trad('Le vecteur doit être parallèle à {d}.', { d: D }) },
      { si: () => true, msg: trad('La direction et le sens sont bons, mais pas la longueur : diviser la vitesse par l\'échelle.') }],
    corrige: { ...v, ox: p.x, oy: p.y }, droite: [m.P[a], m.P[b]],
    explication: trad('Direction : parallèle à {d}. Sens : celui du mouvement.', { d: D }) + '<br>' + (donnees.includes('M') ? calculV(m, n) + ' &emsp; ' : '') +
      trad('Longueur : {n} carreaux.', { n: fmt(vEcrite(m, n)) + ' / ' + fmt(m.k) + ' ≈ ' + fmt(sig(L, 2)) }) });
}

const Q_VITESSE = [
  function evolution() {
    const e = parmi([1, -1, 0]), m = e || Math.random() < 0.5 ? MOUVEMENTS.droite(e) : MOUVEMENTS.cercle();
    return surMouvement(m, { enonce: trad('Les positions sont relevées à intervalles de temps égaux, de {a} à {b}. Comment évolue la valeur de la vitesse ?', { a: M(1), b: M(5) }), type: 'choix',
      choix: [trad('Elle augmente'), trad('Elle diminue'), trad('Elle reste constante')], bon: e > 0 ? 0 : e < 0 ? 1 : 2,
      erreurs: [{ si: () => true, msg: trad('Comparer les distances entre deux points successifs.') }],
      explication: e > 0 ? trad('Les points sont de plus en plus écartés : la vitesse augmente.') : e < 0 ? trad('Les points sont de plus en plus serrés : la vitesse diminue.') : trad('Les points sont régulièrement espacés : la valeur de la vitesse est constante.') });
  },
  function lireVitesse() {
    const m = MOUVEMENTS.droite(0), l = entier(2, 6), k = parmi([2, 5]), s = Math.sign(m.P[2].x - m.P[1].x);
    return surMouvement(m, { enonce: trad('Lire la valeur de la vitesse {v} de la voiture.', { v: vit(2) }), echelle: { k: k, u: 'm/s' }, vecteurs: [{ nom: nV(2), x: s * l, y: 0, ox: m.P[2].x, oy: 0, coul: COUL_V[2] }], type: 'saisie',
      champs: [{ avant: valV(2) + ' =', att: l * k, unite: 'm/s' }], erreurs: [{ si: r => memes(r[0], l), msg: ERR.echelle() }, { si: r => presque(r[0], l / k), msg: trad('Multiplier la longueur par l\'échelle.') }],
      explication: valV(2) + ' = ' + l + ' × ' + k + ' = ' + l * k + ' m/s' });
  },
  function calculerVitesse() {
    const m = MOUVEMENTS[parmi(['parabole', 'cercle', 'droite'])](), n = entier(2, 3), v = valeurV(m, n), a = distance(m, n, n + 1), b = distance(m, n - 1, n + 1), s = defs.vitesse === 'suivant';
    return surMouvement(m, { enonce: m.phrase + ' ' + trad('Calculer la vitesse au point {m}.', { m: M(n) }), donnees: joint([formuleV(n), donneesV(m, n)]), type: 'saisie', champs: [{ avant: valV(n) + ' =', att: v, unite: 'm/s', tol: 0.025 * v }],
      erreurs: [{ si: r => presque(r[0], s ? b / 2 / m.dt : a / m.dt), msg: trad('Ce n\'est pas la bonne distance. Ici : {f}.', { f: formuleV(n) }) },
        { si: r => presque(r[0], s ? b / m.dt : b / m.dt) || (s && presque(r[0], a / 2 / m.dt)), msg: s ? trad('Ce n\'est pas la bonne distance. Ici : {f}.', { f: formuleV(n) }) : trad('De {a} à {b}, il s\'écoule deux intervalles de temps.', { a: M(n - 1), b: M(n + 1) }) },
        { si: r => m.dt !== 1 && presque(r[0], (s ? a : b) * m.dt), msg: trad('Une vitesse est une distance divisée par une durée.') }],
      explication: calculV(m, n) });
  },
  function tracerValeurDonnee() {
    const m = MOUVEMENTS[courbe()](), n = entier(2, 3);
    return traceVitesse(m, n, valV(n) + ' = ' + fmt(vEcrite(m, n)) + ' m/s');
  },
  function tracerDepuisPositions() {
    const m = MOUVEMENTS[parmi(['parabole', 'cercle', 'droite'])](), n = entier(2, 3);
    return traceVitesse(m, n, donneesV(m, n));
  }
];

// ══════════════════════════════════════════════════════════════════════
//  Forces : écriture et tirages communs
// ══════════════════════════════════════════════════════════════════════

const FX = () => val('F', 'x'), FY = () => val('F', 'y');          // une force
const SX = () => val('ΣF', 'x'), SY = () => val('ΣF', 'y');        // la somme des forces
const SOMME = c => vecH('ΣF', c);
const force = (v, c) => ({ nom: 'F', x: v.x, y: v.y, ox: 0, oy: 0, coul: c || ROUGE });
const echN = () => ({ k: parmi([2, 5, 10, 20]), u: 'N' });

const COUL_F = [BLEU, ROUGE, OCRE, ROSE];                          // F1 à F4
const lesForces = l => l.map((f, i) => ({ nom: 'F_' + (i + 1), x: f.x, y: f.y, ox: 0, oy: 0, coul: COUL_F[i] }));
const deuxForces = (a, b) => lesForces([a, b]);
const sommeF = (c, n = 2) => SOMME(c) + ' = ' + COUL_F.slice(0, n).map((k, i) => F(i + 1, k)).join(' + ');
const termes = (k, n) => COUL_F.slice(0, n).map((c, i) => [k, 'F_' + (i + 1)]);
const NUL = { x: 0, y: 0 }, total = l => l.reduce(plus, NUL);

// n forces (3 ou 4) bien écartées, dont la construction bout à bout tient dans
// le plan. somme : imposée ; sans elle, la somme est nettement différente de zéro.
function desForces(n, somme) {
  const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y) / norme(a) / norme(b)))) / RAD;
  return tire(() => { const l = Array.from({ length: somme ? n - 1 : n }, () => alea(6, 4)); return somme ? l.concat(moins(somme, total(l))) : l; }, l => {
    const s = total(l);
    return l.every((f, i) => franc(f) && norme(f) >= 2 && Math.abs(f.x) <= 6 && Math.abs(f.y) <= 4 && l.every((g, j) => j <= i || angle(f, g) >= 30))
      && l.every((f, i) => { const p = total(l.slice(0, i + 1)); return Math.abs(p.x) <= 8 && Math.abs(p.y) <= 5 && (i === n - 1 || norme(p) >= 1.5); })
      && (somme === NUL || (norme(s) >= 2.5 && l.every(f => angle(f, s) >= 12)));
  });
}

// ══════════════════════════════════════════════════════════════════════
//  Somme des forces (Seconde)
//  Par construction graphique seulement : ni axes, ni coordonnées.
// ══════════════════════════════════════════════════════════════════════

const SANS_REPERE = { sansAxes: true, centre: true };

// Constructions : 3 ou 4 forces en tout, jamais 2 (choix de l'auteur)
const tracerSomme = n => () => {
  const l = desForces(n), s = total(l);
  return { enonce: trad('Tracer la somme des forces {f}, à partir de l\'objet.', { f: sommeF(VIOLET, n) }), decor: 'objet', ...SANS_REPERE, vecteurs: lesForces(l), type: 'trace', nomReponse: 'ΣF', attendu: { ...s, ox: 0, oy: 0 },
    erreurs: [{ si: r => memeVec(r, s.x, s.y), msg: ERR.origine(trad('l\'objet')) },
      { si: r => l.some(f => memeVec(r, s.x - f.x, s.y - f.y)), msg: trad('Il manque une force dans la somme.') }],
    corrige: { termes: termes(1, n), ox: 0, oy: 0 }, explication: trad('Placer les forces bout à bout, puis joindre le départ à l\'arrivée.') };
};

// Somme horizontale ou verticale : sa longueur se compte en carreaux
const valeurSomme = nb => () => {
  const e = echN(), h = Math.random() < 0.6, n = entier(3, h ? 7 : 5) * parmi([1, -1]), s = h ? { x: n, y: 0 } : { x: 0, y: n }, l = Math.abs(n);
  const f = desForces(nb, s), somme = f.reduce((t, v) => t + norme(v), 0);
  return { enonce: trad('Construire la somme des forces {f}, puis donner sa valeur.', { f: sommeF(VERT, nb) }), echelle: e, decor: 'objet', ...SANS_REPERE, vecteurs: lesForces(f), type: 'saisie', champs: [{ avant: val('ΣF') + ' =', att: l * e.k, unite: 'N' }],
    erreurs: [{ si: r => memes(r[0], l), msg: ERR.echelle() }, { si: r => presque(r[0], somme * e.k) || presque(r[0], somme), msg: ERR.valeurs() }],
    corrige: { termes: termes(1, nb), ox: 0, oy: 0, nom: 'ΣF' }, explication: trad('Longueur : {n} carreaux.', { n: l }) + ' &emsp; ' + val('ΣF') + ' = ' + l + ' × ' + e.k + ' = ' + l * e.k + ' N' };
};

const resteImmobile = n => () => {
  const oui = Math.random() < 0.5;
  return { enonce: n === 3 ? trad('L\'objet est immobile au départ, puis soumis à ces trois forces. Reste-t-il immobile ?') : trad('L\'objet est immobile au départ, puis soumis à ces quatre forces. Reste-t-il immobile ?'),
    decor: 'objet', ...SANS_REPERE, vecteurs: lesForces(oui ? desForces(n, NUL) : desForces(n)),
    type: 'choix', choix: [trad('Oui'), trad('Non')], bon: oui ? 0 : 1, unEssai: true, erreurs: [], corrige: { termes: termes(1, n), ox: 0, oy: 0, nom: 'ΣF' },
    explication: oui ? trad('La somme des forces est nulle : elles se compensent.') : trad('La somme des forces n\'est pas nulle : elles ne se compensent pas.') };
};

// n forces en tout : la dernière est à trouver
const equilibre = n => () => {
  const l = desForces(n, NUL), cherchee = l.pop(), s = oppose(cherchee), Fn = c => F(n, c);
  return { enonce: (Math.random() < 0.5 ? trad('L\'objet est immobile.') : trad('L\'objet est en mouvement rectiligne uniforme.')) + ' ' +
      (n === 3 ? trad('Tracer la troisième force {f}, à partir de l\'objet.', { f: Fn(VIOLET) }) : trad('Tracer la quatrième force {f}, à partir de l\'objet.', { f: Fn(VIOLET) })), decor: 'objet', ...SANS_REPERE,
    vecteurs: lesForces(l), type: 'trace', nomReponse: 'F_' + n, attendu: { ...cherchee, ox: 0, oy: 0 },
    erreurs: [{ si: r => memeVec(r, s.x, s.y), msg: trad('C\'est la somme des forces données. La force cherchée doit la compenser.') }, { si: r => memeVec(r, -s.x, -s.y), msg: ERR.origine(trad('l\'objet')) }],
    corrige: { termes: termes(-1, n - 1), ox: 0, oy: 0 }, explication: trad('Les forces se compensent :') + ' ' + l.map((f, i) => F(i + 1, COUL_F[i])).join(' + ') + ' + ' + Fn(VERT) + ' = ' + vecH('0') };
};

const Q_SOMME = [
  function alignees() {
    const s = parmi([1, -1]), inv = Math.random() < 0.6, e = echN(), [a, b] = tire(() => [entier(2, 7), entier(1, 5)], ([p, q]) => inv ? Math.abs(p - q) >= 2 : p !== q && p + q <= 8), n = inv ? Math.abs(a - b) : a + b;
    return { enonce: trad('Donner la valeur de la somme des forces {f}.', { f: sommeF(VERT) }), echelle: e, decor: 'objet', ...SANS_REPERE,
      vecteurs: [{ nom: 'F_1', x: s * a, y: 0, ox: 0, oy: 0, coul: BLEU }, { nom: 'F_2', x: (inv ? -s : s) * b, y: 0, ox: inv ? 0 : s * a, oy: 0, coul: ROUGE }], type: 'saisie', champs: [{ avant: val('ΣF') + ' =', att: n * e.k, unite: 'N' }],
      erreurs: [{ si: r => memes(r[0], n), msg: ERR.echelle() }, { si: r => memes(r[0], (inv ? a + b : Math.abs(a - b)) * e.k), msg: inv ? trad('Les forces sont de sens opposés : les valeurs se retranchent.') : trad('Les forces sont de même sens : les valeurs s\'ajoutent.') }],
      corrige: { termes: [[1, 'F_1'], [1, 'F_2']], ox: 0, oy: 0, nom: 'ΣF' }, explication: trad('Longueur : {n} carreaux.', { n: (inv ? Math.max(a, b) + ' − ' + Math.min(a, b) : a + ' + ' + b) + ' = ' + n }) + ' &emsp; ' + val('ΣF') + ' = ' + n + ' × ' + e.k + ' = ' + n * e.k + ' N' };
  },
  [tracerSomme(3), tracerSomme(4)],
  [valeurSomme(3), valeurSomme(4)],
  [resteImmobile(3), resteImmobile(4)],
  [equilibre(3), equilibre(4)]
];

// ══════════════════════════════════════════════════════════════════════
//  Coordonnées et valeur d'une force, somme comprise (Première)
// ══════════════════════════════════════════════════════════════════════

// Coordonnées données en newtons
const coordN = (i, c, v, k) => F(i, c) + ' ' + colonneH(v.x * k, v.y * k);
const composante = (i, axe) => val('F', i + axe);

// Corrigé en newtons : coordonnées, puis valeur
const valeurCoordonnees = (x, y, n, nom = 'F') => joint([val(nom, 'x') + ' = ' + fmt(x) + ' N', val(nom, 'y') + ' = ' + fmt(y) + ' N', val(nom) + ' = √(' + par(x) + '² + ' + par(y) + '²) = ' + fmt(n) + ' N']);

const Q_FORCE = [
  function lireCoordonnees() {
    const f = alea(7, 5), e = echN();
    return { enonce: trad('Lire les coordonnées de la force {f}.', { f: F(0, ROUGE) }), echelle: e, decor: 'objet', vecteurs: [force(f)], type: 'saisie',
      champs: [{ avant: FX() + ' =', att: f.x * e.k, unite: 'N' }, { avant: FY() + ' =', att: f.y * e.k, unite: 'N' }], composantes: true,
      erreurs: [{ si: r => memes(r[0], f.x) && memes(r[1], f.y), msg: ERR.echelle() },
        { si: r => memes(r[0], f.y * e.k) && memes(r[1], f.x * e.k), msg: trad('Les deux coordonnées sont échangées.') },
        { si: r => memes(Math.abs(r[0]), Math.abs(f.x * e.k)) && memes(Math.abs(r[1]), Math.abs(f.y * e.k)), msg: trad('Vérifier les signes : ils donnent le sens le long de chaque axe.') }],
      explication: joint([FX() + ' = ' + par(f.x) + ' × ' + e.k + ' = ' + fmt(f.x * e.k) + ' N', FY() + ' = ' + par(f.y) + ' × ' + e.k + ' = ' + fmt(f.y * e.k) + ' N']) };
  },
  function tracerForce() {
    const f = alea(7, 5), e = echN(), s = trad('Une coordonnée négative se compte dans l\'autre sens.');
    return { enonce: trad('Tracer la force {f} à partir de l\'objet.', { f: F(0, VIOLET) }), donnees: joint([FX() + ' = ' + fmt(f.x * e.k) + ' N', FY() + ' = ' + fmt(f.y * e.k) + ' N', textEchelle(e)]),
      echelle: e, decor: 'objet', vecteurs: [], type: 'trace', nomReponse: 'F', attendu: { ...f, ox: 0, oy: 0 },
      erreurs: [{ si: r => memeVec(r, f.x, f.y), msg: ERR.origine(trad('l\'objet')) }, { si: r => memeVec(r, f.y, f.x), msg: trad('Les deux coordonnées sont échangées.') },
        { si: r => memes(Math.abs(r.x), Math.abs(f.x)) && memes(Math.abs(r.y), Math.abs(f.y)), msg: s }],
      corrige: { ...f, ox: 0, oy: 0 }, composantes: true, explication: joint([fmt(f.x * e.k) + ' N → ' + trad('{n} carreaux', { n: fmt(f.x) }), fmt(f.y * e.k) + ' N → ' + trad('{n} carreaux', { n: fmt(f.y) })]) };
  },
  [
  function valeurGraphique() {
    const [x, y] = parmi(TRIPLETS), e = echN(), a = Math.abs(x), b = Math.abs(y);
    return { enonce: trad('Calculer la valeur de la force {f}.', { f: F(0, ROUGE) }), echelle: e, decor: 'objet', vecteurs: [force({ x: x, y: y })], type: 'saisie', champs: [{ avant: val('F') + ' =', att: 5 * e.k, unite: 'N' }], composantes: true,
      erreurs: [{ si: r => memes(r[0], 5), msg: ERR.echelle() }, { si: r => memes(r[0], 7 * e.k) || memes(r[0], 7), msg: trad('La longueur de la flèche se calcule avec le théorème de Pythagore.') },
        { si: r => memes(r[0], 25) || memes(r[0], 25 * e.k) || memes(r[0], 25 * e.k * e.k), msg: trad('Il manque la racine carrée.') }],
      explication: valeurCoordonnees(x * e.k, y * e.k, 5 * e.k) };
  },
  function valeurCalcul() {
    const [a, b, n] = parmi([[6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [9, 12, 15], [12, 9, 15], [30, 40, 50], [40, 30, 50], [12, 16, 20]]), sx = parmi([1, -1]), sy = parmi([1, -1]);
    return { enonce: trad('Calculer la valeur de la force {f}.', { f: F(0, ROUGE) }), donnees: joint([FX() + ' = ' + fmt(sx * a) + ' N', FY() + ' = ' + fmt(sy * b) + ' N']), decor: 'objet', sansNombres: true,
      vecteurs: [force({ x: sx * a / n * 5, y: sy * b / n * 5 })], type: 'saisie', champs: [{ avant: val('F') + ' =', att: n, unite: 'N' }],
      erreurs: [{ si: r => memes(r[0], a + b) || memes(r[0], sx * a + sy * b), msg: trad('Les coordonnées ne s\'ajoutent pas : utiliser le théorème de Pythagore.') }, { si: r => memes(r[0], n * n), msg: trad('Il manque la racine carrée.') },
        { si: r => presque(r[0], Math.sqrt(Math.abs(a * a - b * b))), msg: trad('Le carré d\'un nombre négatif est positif.') }],
      explication: val('F') + ' = √(' + FX() + '² + ' + FY() + '²) = √(' + par(sx * a) + '² + ' + par(sy * b) + '²) = ' + n + ' N' };
  }
  ],
  [
  function sommeCoordonnees() {
    const [a, b] = couple(), s = plus(a, b), k = parmi([1, 2, 5, 10]), n = { x: s.x * k, y: s.y * k };
    return { enonce: trad('Calculer les coordonnées de la somme des forces {f}.', { f: sommeF(VERT) }), donnees: joint([coordN(1, BLEU, a, k), coordN(2, ROUGE, b, k), trad('coordonnées en newtons')]), echelle: { k: k, u: 'N' }, composantes: 'ΣF', decor: 'objet', vecteurs: deuxForces(a, b), type: 'saisie',
      champs: [{ avant: SX() + ' =', att: n.x, unite: 'N' }, { avant: SY() + ' =', att: n.y, unite: 'N' }],
      erreurs: [{ si: r => memes(r[0], (a.x - b.x) * k) && memes(r[1], (a.y - b.y) * k), msg: trad('C\'est la différence des deux forces, pas leur somme.') }, { si: r => memes(r[0], n.y) && memes(r[1], n.x), msg: trad('Les deux coordonnées sont échangées.') },
        { si: () => true, msg: trad('Ajouter les coordonnées axe par axe, avec leurs signes.') }],
      corrige: { termes: [[1, 'F_1'], [1, 'F_2']], ox: 0, oy: 0, nom: 'ΣF' }, explication: joint([SX() + ' = ' + fmt(a.x * k) + ' + ' + par(b.x * k) + ' = ' + fmt(n.x) + ' N', SY() + ' = ' + fmt(a.y * k) + ' + ' + par(b.y * k) + ' = ' + fmt(n.y) + ' N']) };
  },
  function forceManquante() {
    const [a, b] = couple(), s = plus(a, b), k = parmi([1, 2, 5, 10]), n = { x: net(-s.x * k), y: net(-s.y * k) };
    return { enonce: trad('L\'objet est immobile. Calculer les coordonnées de la troisième force {f}.', { f: F(3, VERT) }), donnees: joint([coordN(1, BLEU, a, k), coordN(2, ROUGE, b, k), trad('coordonnées en newtons')]), echelle: { k: k, u: 'N' }, composantes: 'F_3', decor: 'objet', vecteurs: deuxForces(a, b), type: 'saisie',
      champs: [{ avant: composante(3, 'x') + ' =', att: n.x, unite: 'N' }, { avant: composante(3, 'y') + ' =', att: n.y, unite: 'N' }],
      erreurs: [{ si: r => memes(r[0], -n.x) && memes(r[1], -n.y), msg: trad('C\'est la somme des deux forces. La troisième doit la compenser.') }, { si: () => true, msg: trad('La somme des trois forces est nulle, sur chaque axe.') }],
      corrige: { termes: [[-1, 'F_1'], [-1, 'F_2']], ox: 0, oy: 0, nom: 'F_3' }, explication: joint([composante(3, 'x') + ' = −(' + fmt(a.x * k) + ' + ' + par(b.x * k) + ') = ' + fmt(n.x) + ' N', composante(3, 'y') + ' = −(' + fmt(a.y * k) + ' + ' + par(b.y * k) + ') = ' + fmt(n.y) + ' N']) };
  }
  ],
  [
  function valeurSommeCoordonnees() {
    const [x, y] = parmi(TRIPLETS), e = echN(), a = tire(() => alea(6, 4), v => { const w = { x: x - v.x, y: y - v.y }; return franc(w) && Math.abs(w.x) <= 7 && Math.abs(w.y) <= 5 && Math.abs(v.x * y - v.y * x) > 4; }), b = { x: x - a.x, y: y - a.y };
    return { enonce: trad('Calculer la valeur de la somme des forces {f}.', { f: sommeF(VERT) }), echelle: e, decor: 'objet', vecteurs: deuxForces(a, b), type: 'saisie', champs: [{ avant: val('ΣF') + ' =', att: 5 * e.k, unite: 'N' }],
      erreurs: [{ si: r => memes(r[0], 5), msg: ERR.echelle() }, { si: r => presque(r[0], (norme(a) + norme(b)) * e.k) || presque(r[0], norme(a) + norme(b)), msg: ERR.valeurs() }],
      corrige: { termes: [[1, 'F_1'], [1, 'F_2']], ox: 0, oy: 0, nom: 'ΣF' }, composantes: 'ΣF', explication: valeurCoordonnees(x * e.k, y * e.k, 5 * e.k, 'ΣF') };
  },
  function perpendiculaires() {
    const [a, b, n] = parmi([[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13]]), k = n > 5 ? 2 : 1, s = parmi([1, -1]), t = parmi([1, -1]);
    return { enonce: trad('Calculer la valeur de la somme des forces {f}.', { f: sommeF(VERT) }), donnees: joint([val('F', 1) + ' = ' + a + ' N', val('F', 2) + ' = ' + b + ' N', trad('directions perpendiculaires')]), echelle: { k: k, u: 'N' }, decor: 'objet',
      vecteurs: deuxForces({ x: s * a / k, y: 0 }, { x: 0, y: t * b / k }), type: 'saisie', champs: [{ avant: val('ΣF') + ' =', att: n, unite: 'N' }],
      erreurs: [{ si: r => memes(r[0], a + b), msg: ERR.valeurs() }, { si: r => memes(r[0], n * n), msg: trad('Il manque la racine carrée.') }],
      corrige: { termes: [[1, 'F_1'], [1, 'F_2']], ox: 0, oy: 0, nom: 'ΣF' }, explication: val('ΣF') + ' = √(' + a + '² + ' + b + '²) = ' + n + ' N' };
  }
  ]
];

// ══════════════════════════════════════════════════════════════════════
//  Variation du vecteur vitesse
// ══════════════════════════════════════════════════════════════════════

function traceDelta(m) {
  const n = defs.delta === 'suivant' ? entier(2, 3) : 3, d = delta(m, n), p = m.P[n], [b, a] = bornes(n), vb = vitesse(m, b), va = vitesse(m, a), e = { k: m.k, u: 'm/s' };
  // L'autre définition donne un autre vecteur, si ses vitesses sont dessinées
  const da = n === 3 && delta(m, n, autre(defs.delta));
  return surMouvement(m, { enonce: m.phrase + ' ' + trad('Tracer le vecteur variation de vitesse {d} au point {m}.', { d: nomDelta(n, VIOLET), m: M(n) }), donnees: joint([formuleD(n, VIOLET), textEchelle(e)]), echelle: e, libre: true,
    vecteurs: [2, 3, 4].map(i => flecheV(m, i)), type: 'trace', nomReponse: nD(n), attendu: { ...d, ox: p.x, oy: p.y },
    erreurs: [{ si: r => ressemble(r, d), msg: ERR.origine(M(n)) }, { si: r => ressemble(r, oppose(d)), msg: trad('Le sens est inversé : vitesse finale moins vitesse initiale.') },
      { si: r => da && ressemble(r, da), msg: trad('Ce ne sont pas les bonnes vitesses. Ici : {f}.', { f: formuleD(n) }) },
      { si: r => ressemble(r, plus(vb, va)), msg: trad('C\'est la somme des vitesses. Une variation est une différence.') },
      { si: r => { const c = ecart(r, d); return c.droite && c.sens; }, msg: trad('La direction et le sens sont bons, mais pas la longueur.') }],
    corrige: { termes: [[1, nV(b)], [-1, nV(a)]], ox: p.x, oy: p.y }, explication: formuleD(n, VERT) + ' &emsp; ' + trad('Longueur : {n} carreaux.', { n: '≈ ' + fmt(sig(norme(d), 2)) }) + ' ' + valD(n) + ' ≈ ' + fmt(sig(norme(d) * m.k, 2)) + ' m/s' });
}

// Retrouver une vitesse, la variation étant donnée : la finale ou l'initiale
function traceVitesseInconnue(m) {
  const n = defs.delta === 'suivant' ? entier(2, 3) : 3, [b, a] = bornes(n), l = i => norme(vitesse(m, i)),
    // Un vecteur trop court ne se juge pas bien : demander alors l'autre
    fin = l(a) < 1.3 || (l(b) >= 1.3 && Math.random() < 0.6), c = fin ? b : a, o = fin ? a : b, v = vitesse(m, c), w = vitesse(m, o), d = delta(m, n), p = m.P[c], e = { k: m.k, u: 'm/s' };
  return surMouvement(m, { enonce: m.phrase + ' ' + trad('Tracer le vecteur vitesse {v} au point {m}.', { v: vecH(nV(c), VIOLET), m: M(c) }),
    donnees: joint([nomDelta(n, ROSE) + ' = ' + vecH(nV(b), fin ? VIOLET : COUL_V[b]) + ' − ' + vecH(nV(a), fin ? COUL_V[a] : VIOLET), textEchelle(e)]), echelle: e, libre: true,
    vecteurs: [flecheV(m, o), { nom: nD(n), ...d, ox: m.P[n].x, oy: m.P[n].y, coul: ROSE }], type: 'trace', nomReponse: nV(c), attendu: { ...v, ox: p.x, oy: p.y },
    erreurs: [{ si: r => ressemble(r, v), msg: ERR.origine(M(c)) }, { si: r => ressemble(r, fin ? moins(w, d) : plus(w, d)), msg: fin ? trad('La variation s\'ajoute à la vitesse initiale.') : trad('La variation se retranche de la vitesse finale.') },
      { si: r => ressemble(r, oppose(v)), msg: ERR.sens() }, { si: r => { const x = ecart(r, v); return x.droite && x.sens; }, msg: trad('La direction et le sens sont bons, mais pas la longueur.') },
      { si: () => true, msg: fin ? trad('Placer bout à bout la vitesse initiale et la variation.') : trad('Partir de la vitesse finale, puis retrancher la variation.') }],
    corrige: { termes: [[1, nV(o)], [fin ? 1 : -1, nD(n)]], ox: p.x, oy: p.y }, explication: vecH(nV(c), VERT) + ' = ' + vecH(nV(o), COUL_V[o]) + (fin ? ' + ' : ' − ') + nomDelta(n, ROSE) });
}

const Q_DELTA = [
  [
  function deltaDroite() { return traceDelta(MOUVEMENTS.droite()); },
  function valeurDelta() {
    const m = MOUVEMENTS.droite(), n = defs.delta === 'suivant' ? entier(2, 3) : 3, [b, a] = bornes(n), v = i => +valeurV(m, i).toFixed(1), d = Math.abs(net(v(b) - v(a)));
    const da = n === 3 && Math.abs(v(4) - v(defs.delta === 'suivant' ? 2 : 3));
    return surMouvement(m, { enonce: m.phrase + ' ' + trad('Calculer la valeur du vecteur variation de vitesse {d}.', { d: nomDelta(n, VIOLET) }), donnees: joint([formuleD(n, VIOLET)].concat([2, 3, 4].map(i => valV(i) + ' = ' + fmt(v(i)) + ' m/s'))),
      echelle: { k: m.k, u: 'm/s' }, vecteurs: [2, 3, 4].map(i => flecheV(m, i)), type: 'saisie', champs: [{ avant: valD(n) + ' =', att: d, unite: 'm/s' }],
      erreurs: [{ si: r => memes(r[0], -d), msg: trad('La valeur d\'un vecteur est positive. Le signe se retrouve dans son sens.') }, { si: r => memes(r[0], v(b) + v(a)), msg: trad('C\'est la somme des vitesses. Une variation est une différence.') },
        { si: r => da && memes(r[0], da), msg: trad('Ce ne sont pas les bonnes vitesses. Ici : {f}.', { f: formuleD(n) }) }],
      corrige: { termes: [[1, nV(b)], [-1, nV(a)]], ox: m.P[n].x, oy: m.P[n].y, nom: nD(n) },
      explication: trad('Les deux vitesses ont la même direction et le même sens.') + ' ' + valD(n) + ' = ' + (v(b) > v(a) ? fmt(v(b)) + ' − ' + fmt(v(a)) : fmt(v(a)) + ' − ' + fmt(v(b))) + ' = ' + fmt(d) + ' m/s' });
  }
  ],
  function sensDelta() {
    const cas = parmi([0, 1, 2, 3]), m = cas === 3 ? MOUVEMENTS.cercle() : MOUVEMENTS.droite([1, -1, 0][cas]), n = 3, [b, a] = bornes(n), bon = [0, 1, 3, 2][cas];
    return surMouvement(m, { enonce: trad('Comment est dirigé le vecteur variation de vitesse {d} ?', { d: nomDelta(n, VIOLET) }), donnees: formuleD(n, VIOLET), vecteurs: [2, 3, 4].map(i => flecheV(m, i)), type: 'choix',
      choix: [trad('Dans le sens du mouvement'), trad('En sens inverse du mouvement'), trad('Vers l\'intérieur du virage'), trad('Il est nul')], bon: bon,
      erreurs: [{ si: () => cas === 3, msg: trad('La valeur de la vitesse est constante, mais sa direction change.') }, { si: () => true, msg: trad('Comparer les longueurs des vecteurs vitesse.') }],
      corrige: cas === 2 ? null : { termes: [[1, nV(b)], [-1, nV(a)]], ox: m.P[n].x, oy: m.P[n].y, nom: nD(n) },
      explication: [trad('La vitesse augmente : sa variation est dans le sens du mouvement.'), trad('La vitesse diminue : sa variation est en sens inverse du mouvement.'), trad('Le vecteur vitesse ne change pas : sa variation est nulle.'), trad('Le vecteur vitesse tourne vers l\'intérieur du virage : sa variation est dirigée de ce côté.')][cas] });
  },
  [
  function deltaParabole() { return traceDelta(MOUVEMENTS.parabole()); },
  function deltaCercle() { return traceDelta(MOUVEMENTS.cercle()); }
  ],
  function valeurVitesseInconnue() {
    const e = parmi([1, -1]), m = MOUVEMENTS.droite(e), n = defs.delta === 'suivant' ? entier(2, 3) : 3, [b, a] = bornes(n), fin = Math.random() < 0.6, v = i => +valeurV(m, i).toFixed(1), d = Math.abs(net(v(b) - v(a))), c = fin ? b : a, o = fin ? a : b, ajout = (e > 0) === fin;
    return surMouvement(m, { enonce: m.phrase + ' ' + trad('Calculer la vitesse au point {m}.', { m: M(c) }), donnees: joint([formuleD(n), valV(o) + ' = ' + fmt(v(o)) + ' m/s', valD(n) + ' = ' + fmt(d) + ' m/s']), echelle: { k: m.k, u: 'm/s' }, vecteurs: [flecheV(m, o), { nom: nD(n), ...delta(m, n), ox: m.P[n].x, oy: m.P[n].y - 1, coul: ROSE }],
      type: 'saisie', champs: [{ avant: valV(c) + ' =', att: v(c), unite: 'm/s' }], erreurs: [{ si: r => memes(Math.abs(r[0]), Math.abs(net(v(o) + (ajout ? -d : d)))), msg: e > 0 ? trad('La vitesse augmente : la vitesse finale est la plus grande.') : trad('La vitesse diminue : la vitesse finale est la plus petite.') }],
      explication: valV(c) + ' = ' + fmt(v(o)) + (ajout ? ' + ' : ' − ') + fmt(d) + ' = ' + fmt(v(c)) + ' m/s' });
  },
  function vitesseInconnue() { return traceVitesseInconnue(MOUVEMENTS[parmi(['parabole', 'cercle', 'cercle', 'droite'])]()); }
];

// ══════════════════════════════════════════════════════════════════════
//  Variation de vitesse et somme des forces
// ══════════════════════════════════════════════════════════════════════

const Q_DYNAMIQUE = [
  function nulleOuNon() {
    const [m, nul] = parmi([[MOUVEMENTS.droite(0), true], [MOUVEMENTS.droite(0), true], [MOUVEMENTS.cercle(), false], [MOUVEMENTS.droite(-1), false]]);
    return surMouvement(m, { enonce: m.phrase + ' ' + trad('La somme des forces est-elle nulle ?'), type: 'choix', choix: [trad('Oui'), trad('Non')], bon: nul ? 0 : 1, unEssai: true, vecteurs: [2, 3, 4].map(i => flecheV(m, i)),
      explication: nul ? trad('Le vecteur vitesse est constant : les forces se compensent.') : m.genre === 'cercle' ? trad('La direction du vecteur vitesse change : les forces ne se compensent pas.') : trad('La valeur de la vitesse change : les forces ne se compensent pas.') });
  },
  function sensForces() {
    const e = parmi([1, -1]), m = MOUVEMENTS.droite(e);
    return surMouvement(m, { enonce: m.phrase + ' ' + trad('Comment est dirigée la somme des forces ?'), vecteurs: [2, 3, 4].map(i => flecheV(m, i)), type: 'choix', choix: [trad('Dans le sens du mouvement'), trad('En sens inverse du mouvement'), trad('Elle est nulle')], bon: e > 0 ? 0 : 1,
      erreurs: [{ si: r => r === 2, msg: trad('La vitesse varie, donc la somme des forces n\'est pas nulle.') }, { si: () => true, msg: trad('La somme des forces a le même sens que la variation de vitesse.') }],
      explication: e > 0 ? trad('La vitesse augmente : la somme des forces est dans le sens du mouvement.') : trad('La vitesse diminue : la somme des forces est en sens inverse du mouvement.') });
  },
  function valeurForces() {
    const leger = Math.random() < 0.5, m = leger ? parmi([50, 100, 200, 400]) : parmi([800, 1000, 1200, 1500]), dt = leger ? parmi([0.1, 0.2, 0.5]) : parmi([1, 2]), dv = leger ? parmi([2, 3, 4, 5]) : parmi([2, 4, 6]), kg = leger ? m / 1000 : m, f = net(kg * dv / dt);
    return dynamique({ enonce: (leger ? trad('Une balle voit sa vitesse varier.') : trad('Une voiture voit sa vitesse varier.')) + ' ' + trad('Calculer la valeur de la somme des forces.'),
      donnees: joint([val('m') + ' = ' + m + (leger ? ' g' : ' kg'), val('Δv') + ' = ' + fmt(dv) + ' m/s', 'Δ<i>t</i> = ' + fmt(dt) + ' s']), champs: [{ avant: val('ΣF') + ' =', att: f, unite: 'N' }],
      erreurs: [{ si: r => leger && presque(r[0], f * 1000), msg: trad('La masse doit être en kg.') }, { si: r => dt !== 1 && presque(r[0], kg * dv), msg: trad('Il manque la division par la durée.') }, { si: r => dt !== 1 && presque(r[0], kg * dv * dt), msg: trad('Diviser par la durée, au lieu de multiplier.') }],
      explication: val('ΣF') + ' = ' + val('m') + ' × Δ<i>v</i> / Δ<i>t</i> = ' + fmt(kg) + ' × ' + dv + ' / ' + fmt(dt) + ' = ' + fmt(f) + ' N' });
  },
  function variationDepuisForces() {
    const [m, f, dt] = tire(() => [parmi([500, 800, 1000, 1200, 2000]), parmi([1000, 2000, 2400, 3000, 4000]), parmi([1, 2, 3])], ([a, b, c]) => { const v = b * c / a; return memes(v, +v.toFixed(1)) && v >= 1 && v <= 10 && c !== 1; }), v = net(f * dt / m);
    return dynamique({ enonce: trad('Une voiture est soumise à une somme des forces constante. Calculer la variation de sa vitesse.'), donnees: joint([val('m') + ' = ' + m + ' kg', val('ΣF') + ' = ' + f + ' N', 'Δ<i>t</i> = ' + dt + ' s']), champs: [{ avant: val('Δv') + ' =', att: v, unite: 'm/s' }],
      erreurs: [{ si: r => presque(r[0], f / m), msg: trad('Il manque la durée.') }, { si: r => presque(r[0], f / m / dt), msg: trad('Multiplier par la durée, au lieu de diviser.') }, { si: r => presque(r[0], m / f) || presque(r[0], m * dt / f), msg: trad('La force et la masse sont échangées.') }],
      explication: val('Δv') + ' = ' + val('ΣF') + ' × Δ<i>t</i> / ' + val('m') + ' = ' + f + ' × ' + dt + ' / ' + m + ' = ' + fmt(v) + ' m/s' });
  },
  function directionForces() {
    const m = MOUVEMENTS[courbe()](), n = 3, d = delta(m, n), p = m.P[n], [b, a] = bornes(n), v = vitesse(m, n);
    return surMouvement(m, { enonce: m.phrase + ' ' + trad('Tracer la direction et le sens de la somme des forces {f} au point {m}.', { f: SOMME(VIOLET), m: M(n) }), donnees: joint([formuleD(n), trad('longueur libre')]), libre: true, sansLongueur: true,
      vecteurs: [a, b].map(i => flecheV(m, i)), type: 'trace', nomReponse: 'ΣF', attendu: { ...d, ox: p.x, oy: p.y },
      erreurs: [{ si: r => ecart(r, d, true).vecteur, msg: ERR.origine(M(n)) }, { si: r => ecart(r, oppose(d), true).vecteur, msg: ERR.sens() },
        { si: r => ecart(r, v, true).vecteur, msg: trad('C\'est la direction de la vitesse. La somme des forces suit la variation de vitesse.') }, { si: () => true, msg: trad('Construire d\'abord la variation de vitesse : la somme des forces a même direction et même sens.') }],
      corrige: { termes: [[1, nV(b)], [-1, nV(a)]], ox: p.x, oy: p.y, nom: nD(n), toujours: true },
      explication: SOMME(GRIS) + ' ' + trad('a même direction et même sens que {d}.', { d: nomDelta(n, VERT) }) + (m.genre === 'parabole' ? ' ' + trad('Ici, c\'est le poids : vertical, vers le bas.') : ' ' + trad('Ici, vers l\'intérieur du virage.')) });
  }
];
// Calcul sans figure imposée : une vitesse et la somme des forces, pour situer
function dynamique(q) {
  return { type: 'saisie', sansAxes: true, decor: 'objet', vecteurs: [{ nom: 'ΣF', x: 5, y: 0, ox: 0, oy: 0, coul: ROUGE }], ...q };
}

// ══════════════════════════════════════════════════════════════════════
//  Travail d'une force
// ══════════════════════════════════════════════════════════════════════

const WAB = () => val('W');
// F et AB partent de A ; t : angle entre les deux
function scene(t, nom, l) {
  const s = parmi([1, -1]), h = t % 180 ? parmi([1, -1]) : 1;
  return { sansAxes: true, points: [{ nom: 'A', x: -3 * s, y: 0, sx: 0, sy: -1 }, { nom: 'B', x: 4 * s, y: 0, sx: 0, sy: -1 }],
    vecteurs: [{ nom: 'AB', x: 7 * s, y: 0, ox: -3 * s, oy: 0, coul: BLEU }, { nom: nom || 'F', ...((p) => ({ x: s * p.x, y: h * p.y }))(polaire(l || 4, t)), ox: -3 * s, oy: 0, coul: ROUGE }],
    arcs: t % 180 ? [{ x: -3 * s, y: 0, a: s > 0 ? 0 : Math.PI, d: s * h * t * RAD, txt: t + '°' }] : [] };
}

const Q_TRAVAIL = [
  function moteurResistant() {
    const t = parmi([0, 35, 50, 90, 90, 130, 150, 180]), sc = scene(t);
    sc.arcs.forEach(a => { if (t !== 90) a.txt = ''; });
    return { ...sc, enonce: trad('Quel est le signe du travail de la force {f} de A à B ?', { f: F(0, ROUGE) }), type: 'choix', choix: [trad('Moteur : positif'), trad('Résistant : négatif'), trad('Nul')], bon: t < 90 ? 0 : t > 90 ? 1 : 2,
      erreurs: [{ si: () => true, msg: trad('Comparer l\'angle entre la force et le déplacement à 90°.') }],
      explication: t < 90 ? trad('L\'angle est inférieur à 90° : la force aide le mouvement.') : t > 90 ? trad('L\'angle est supérieur à 90° : la force s\'oppose au mouvement.') : trad('La force est perpendiculaire au déplacement : son travail est nul.') };
  },
  function calculerTravail() {
    const f = parmi([10, 20, 30, 40, 50, 80]), d = parmi([2, 3, 4, 5, 10]), t = parmi([0, 60, 60, 120, 120, 90]), w = net(f * d * Math.cos(t * RAD));
    return { ...scene(t), enonce: trad('Calculer le travail de la force {f} de A à B.', { f: F(0, ROUGE) }), donnees: joint([val('F') + ' = ' + f + ' N', 'AB = ' + d + ' m', trad('angle : {t}°', { t: t })]), type: 'saisie', champs: [{ avant: WAB() + ' =', att: w, unite: 'J' }],
      erreurs: [{ si: r => t && memes(r[0], f * d), msg: trad('Il manque le cosinus de l\'angle.') }, { si: r => w && memes(r[0], -w), msg: trad('Vérifier le signe du cosinus.') }, { si: r => t && memes(r[0], f * d * Math.cos(t), 0.6), msg: trad('La calculatrice est réglée en radians.') }],
      explication: WAB() + ' = ' + val('F') + ' × AB × cos α = ' + f + ' × ' + d + ' × cos(' + t + '°) = ' + fmt(w) + ' J' };
  },
  function travailPoids() {
    const p = parmi([5, 10, 20, 50, 200]), h = parmi([2, 3, 4, 5, 10]), s = parmi([1, -1]), w = -s * p * h, P = c => vecH('P', c);
    return { sansAxes: true, points: [{ nom: 'A', x: -1.5, y: -3 * s, sx: -1, sy: 0 }, { nom: 'B', x: -1.5, y: 3 * s, sx: -1, sy: 0 }], vecteurs: [{ nom: 'AB', x: 0, y: 6 * s, ox: -1.5, oy: -3 * s, coul: BLEU }, { nom: 'P', x: 0, y: -3.5, ox: 1.5, oy: 2, coul: ROUGE }],
      enonce: (s > 0 ? trad('Un objet est soulevé verticalement de A à B.') : trad('Un objet tombe verticalement de A à B.')) + ' ' + trad('Calculer le travail de son poids {p}.', { p: P(ROUGE) }), donnees: joint([val('P') + ' = ' + p + ' N', 'AB = ' + h + ' m']), type: 'saisie', champs: [{ avant: WAB() + ' =', att: w, unite: 'J' }],
      erreurs: [{ si: r => memes(r[0], -w), msg: s > 0 ? trad('L\'objet monte et le poids est vers le bas : son travail est négatif.') : trad('L\'objet descend et le poids est vers le bas : son travail est positif.') }],
      explication: WAB() + ' = ' + p + ' × ' + h + ' × cos(' + (s > 0 ? 180 : 0) + '°) = ' + fmt(w) + ' J' };
  },
  function frottements() {
    const f = parmi([5, 10, 15, 20, 50, 100]), d = parmi([2, 3, 4, 5, 10, 20]), nf = c => vecH('f', c);
    return { ...scene(180, 'f', 3), enonce: trad('Un objet glisse de A à B. Calculer le travail de la force de frottement {f}.', { f: nf(ROUGE) }), donnees: joint([val('f') + ' = ' + f + ' N', 'AB = ' + d + ' m']), type: 'saisie', champs: [{ avant: WAB() + ' =', att: -f * d, unite: 'J' }],
      erreurs: [{ si: r => memes(r[0], f * d), msg: trad('La force s\'oppose au déplacement : son travail est négatif.') }, { si: r => presque(r[0], f / d) || presque(r[0], -f / d), msg: trad('Multiplier la force par la distance.') }],
      explication: WAB() + ' = ' + f + ' × ' + d + ' × cos(180°) = ' + fmt(-f * d) + ' J' };
  },
  function trouverForce() {
    const f = parmi([10, 15, 20, 25, 40, 60]), d = parmi([2, 4, 5, 8, 10]), w = f * d;
    return { ...scene(0), enonce: trad('La force {f} est dans le sens du déplacement. Calculer sa valeur.', { f: F(0, ROUGE) }), donnees: joint([WAB() + ' = ' + w + ' J', 'AB = ' + d + ' m']), type: 'saisie', champs: [{ avant: val('F') + ' =', att: f, unite: 'N' }],
      erreurs: [{ si: r => memes(r[0], w * d), msg: trad('Le travail est déjà un produit : il faut diviser.') }, { si: r => presque(r[0], d / w), msg: trad('La division est inversée.') }],
      explication: val('F') + ' = ' + WAB() + ' / AB = ' + w + ' / ' + d + ' = ' + f + ' N' };
  }
];

// ══════════════════════════════════════════════════════════════════════
//  Thèmes et séries
// ══════════════════════════════════════════════════════════════════════

const THEMES = [
  { id: 'vitesse', titre: () => trad('Vecteur vitesse'), niveau: 'Seconde', modeles: Q_VITESSE },
  { id: 'somme', titre: () => trad('Somme des forces'), niveau: 'Seconde', modeles: Q_SOMME },
  { id: 'force', titre: () => trad('Coordonnées et valeur d\'une force'), niveau: 'Première', modeles: Q_FORCE },
  { id: 'delta', titre: () => trad('Vecteur variation de vitesse'), niveau: 'Première', modeles: Q_DELTA },
  { id: 'dynamique', titre: () => trad('Variation de vitesse et forces'), niveau: 'Première', modeles: Q_DYNAMIQUE },
  { id: 'travail', titre: () => trad('Travail d\'une force'), niveau: 'Première', modeles: Q_TRAVAIL }
];
// ══════════════════════════════════════════════════════════════════════
//  Tirage d'une série
//  Un thème a cinq places, de la plus simple à la plus difficile : l'ordre des
//  listes Q_… est celui des questions. Une place peut contenir plusieurs
//  modèles, au choix. En série de 10, chaque place donne deux questions.
//  Mélange : thèmes et questions au hasard.
// ══════════════════════════════════════════════════════════════════════

const TAILLES = [5, 10];
const serie = { n: 5 };

function tireSerie(idTheme) {
  let plan;
  if (idTheme === 'melange') {         // les six thèmes avant d'en reprendre un, jamais deux fois le même modèle
    const l = THEMES.map(t => ({ id: t.id, reste: melange(t.modeles.flat()) }));
    plan = melange(l).concat(melange(l)).slice(0, serie.n).map(t => ({ theme: t.id, modele: t.reste.pop() }));
  } else {
    plan = THEMES.find(t => t.id === idTheme).modeles.flatMap(place => {
      const l = [place].flat(), choix = melange(l).slice(0, serie.n / 5).sort((a, b) => l.indexOf(a) - l.indexOf(b));
      while (choix.length < serie.n / 5) choix.push(choix[0]);
      return choix.map(m => ({ theme: idTheme, modele: m }));
    });
  }
  // Un modèle posé deux fois l'est avec d'autres valeurs
  const vues = new Set();
  return plan.map(p => {
    const q = tire(p.modele, o => !vues.has(JSON.stringify(o)));
    vues.add(JSON.stringify(q));
    return { ...q, theme: p.theme };
  });
}

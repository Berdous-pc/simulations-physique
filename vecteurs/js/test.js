// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  test.js — Mode test : choix du thème, série de 5 ou 10, correction, score
//  Même barème que atome/ : 1 point au premier essai, 0,5 au second. Une
//  valeur juste sans la bonne unité perd la moitié des points.
//  Dépend de sim.js, plan.js et questions.js.
// ══════════════════════════════════════════════════════════════════════

'use strict';

const test = { actif: false, theme: null, questions: [], idx: 0, points: [], essais: 0, clos: false, choisi: null, avant: null };

const $ = id => document.getElementById(id);
const questionCourante = () => test.questions[test.idx];
const titreTheme = id => id === 'melange' ? trad('Mélange de tous les thèmes') : THEMES.find(t => t.id === id).titre();
const scoreTest = () => test.points.reduce((a, b) => a + (b || 0), 0);

// ══════════════════════════════════════════════════════════════════════
//  Entrée et sortie
// ══════════════════════════════════════════════════════════════════════

function afficherOverlay(html) {
  $('test-modal-content').innerHTML = html; $('test-overlay').classList.add('visible');
  $('test-modal-content').scrollTop = 0;      // la fenêtre précédente a pu être défilée
}
function fermerOverlay() { $('test-overlay').classList.remove('visible'); }

// Classe du programme français : sans objet dans une autre langue
const niveauH = n => I18n.langue === 'fr' ? '<small>' + n + '</small>' : '';

function ouvrirChoixTest() {
  decal = 0;                           // définitions écrites pour M2
  afficherOverlay('<h2>' + trad('Se tester') + '</h2><p>' + trad('Choisir un thème.') + '</p><div class="test-themes">' +
    THEMES.map(t => '<button type="button" class="test-theme" onclick="lancerTest(\'' + t.id + '\')">' + t.titre() + niveauH(t.niveau) + '</button>').join('') +
    '<button type="button" class="test-theme melange" onclick="lancerTest(\'melange\')">' + titreTheme('melange') + niveauH('Seconde et Première') + '</button></div>' +
    '<div class="test-defs"><div class="test-def test-taille"><b>' + trad('Longueur de la série') + '</b><span class="test-def-choix">' + TAILLES.map(n =>
      '<label><input type="radio" name="taille-serie"' + (serie.n === n ? ' checked' : '') + ' onchange="regleTaille(' + n + ')"> ' + trad('{n} questions', { n: n }) + '</label>').join('') + '</span></div>' +
    '<b>' + trad('Définitions utilisées') + '</b>' +
    choixDef('vitesse', trad('Vitesse au point {m}', { m: M(2) }), { encadre: formuleV(2, 'encadre'), suivant: formuleV(2, 'suivant') }) +
    choixDef('delta', trad('Variation de vitesse au point {m}', { m: M(2) }), { encadre: vecH('Δv_2') + ' = ' + vecH('v_3') + ' − ' + vecH('v_1'), suivant: vecH('Δv_2') + ' = ' + vecH('v_3') + ' − ' + vecH('v_2') }) + '</div>' +
    '<div class="test-modal-btns"><button type="button" class="btn-test-confirm btn-test-non" onclick="fermerOverlay()">' + trad('Annuler{c}', { c: '' }) + '</button></div>');
}

// Définitions au choix, retenues d'une visite à l'autre
function choixDef(nom, titre, formules) {
  return '<div class="test-def"><span>' + titre + '</span><span class="test-def-choix">' + ['encadre', 'suivant'].map(d =>
    '<label><input type="radio" name="def-' + nom + '"' + (defs[nom] === d ? ' checked' : '') + ' onchange="regleDef(\'' + nom + '\', \'' + d + '\')"> ' + formules[d] + '</label>').join('') + '</span></div>';
}
function regleTaille(n) { serie.n = n; try { localStorage.setItem('vecteurs-serie', n); } catch (e) { /* navigation privée */ } }
function regleDef(nom, d) { defs[nom] = d; try { localStorage.setItem('vecteurs-defs', JSON.stringify(defs)); } catch (e) { /* navigation privée */ } }
try {
  const n = +localStorage.getItem('vecteurs-serie'), d = JSON.parse(localStorage.getItem('vecteurs-defs')) || {};
  if (TAILLES.includes(n)) serie.n = n;
  ['vitesse', 'delta'].forEach(n => { if (d[n] === 'suivant' || d[n] === 'encadre') defs[n] = d[n]; });
} catch (e) { /* rien de lisible : définitions par défaut */ }

function lancerTest(theme) {
  fermerOverlay(); fermeMenu();
  if (!test.actif) {                   // le plan de l'élève est mis de côté, puis rendu à la sortie
    test.avant = { etat: photo(), aff: { ...sim.aff }, vue: { ...sim.vue }, l: L, h: H };
    $('message').hidden = true; $('invite').hidden = true;
  }
  Object.assign(test, { actif: true, theme: theme, questions: tireSerie(theme), idx: 0, points: [] });
  sim.trace = false; majAffichage();
  $('bloc-explorer').hidden = true; $('test-suivi').hidden = false; $('test-bar').hidden = false;
  const b = $('btn-test-mode');
  b.textContent = trad('✕ Quitter le test'); b.className = 'btn btn-quitter-test'; b.onclick = quitterTest;
  chargerQuestion();
}

function quitterTest() {
  fermerOverlay();
  test.actif = false; planTest = null;
  restaure(test.avant.etat); Object.assign(sim.aff, test.avant.aff);
  $('bloc-explorer').hidden = false; $('test-suivi').hidden = true; $('test-bar').hidden = true;
  const b = $('btn-test-mode');
  b.textContent = trad('⚙ Se tester'); b.className = 'btn btn-test-mode'; b.onclick = ouvrirChoixTest;
  // Vue d'avant le test, adaptée si la fenêtre a changé de taille depuis
  sim.vue = { ...test.avant.vue }; L = test.avant.l; H = test.avant.h;
  dimensionne();
  majAffichage(); quandChange(true);
}

function majSuivi() {
  const s = scoreTest();
  $('test-suivi').innerHTML = '<div class="suivi-theme">' + titreTheme(test.theme) + '</div><div class="suivi-cases">' +
    test.questions.map((q, i) => {
      const p = test.points[i];
      return '<span class="' + (p === undefined ? (i === test.idx ? 'courante' : '') : p === 1 ? 'p1' : p ? 'p05' : 'p0') + '">' + (i + 1) + '</span>';
    }).join('') + '</div><div>' + (s > 1 ? trad('Score : {n} pts', { n: fmt(s) }) : trad('Score : {n} pt', { n: fmt(s) })) + '</div>';
}

// ══════════════════════════════════════════════════════════════════════
//  Question
// ══════════════════════════════════════════════════════════════════════

// Aucun tracé demandé, mais deux vecteurs à combiner : l'élève peut construire
// au brouillon avant de répondre. Ce tracé n'est pas noté.
const auBrouillon = q => q.type !== 'trace' && q.vecteurs.length > 1 && !q.vecteurs.some(v => v.nom === 'AB');

function poseVecteurs(q) {
  q.vecteurs.forEach(o => { const v = ajoute(o); v.fixe = true; v.ancre = !!o.ancre; });
}

function chargerQuestion() {
  const q = questionCourante(), brouillon = auBrouillon(q);
  test.essais = 0; test.uniteSeule = false; test.clos = false; test.choisi = null;
  sim.vecteurs = []; sim.sel = null; sim.cons = null;
  Object.assign(sim.aff, { grille: true, base: false });
  // Quatre forces, leurs quatre copies et un tracé : 9 vecteurs, un de plus que hors test
  const place = 2 * q.vecteurs.length + 1;
  planTest = { nbMax: Math.max(NB_MAX, place), points: q.points || [], arcs: q.arcs || [], decor: q.decor || null, tracer: q.type === 'trace' || brouillon, composantes: false,
    courbe: q.courbe || null, echelle: q.echelle || null, sansAxes: !!q.sansAxes, centre: !!q.centre, copies: q.type === 'trace' || brouillon, sansNombres: !!q.sansNombres || !!q.echelle, libre: !!q.libre || (brouillon && !!q.courbe), droite: null,
    quandTrace(v) { v.nom = q.nomReponse || (q.corrige && q.corrige.nom) || ''; v.coul = VIOLET; v.reponse = true; if (!brouillon) cacherRetour(); } };
  construitBulle();                    // planTest posé : la bulle se ferme
  poseVecteurs(q);
  if (!planTest.copies) sim.vecteurs.forEach(v => { v.ancre = true; });

  $('test-enonce').innerHTML = q.enonce + (q.donnees ? '<div class="test-donnees">' + q.donnees + '</div>' : '');
  const champ = (c, i) => '<input type="text" inputmode="text" autocomplete="off" spellcheck="false" id="rep' + i + '" placeholder="' + trad('valeur et unité') + '" aria-label="' + trad('Réponse, avec son unité') + '" oninput="this.classList.remove(\'ko\')">';
  let h;
  if (q.type === 'trace') h = '<span class="test-consigne">' + (q.vecteurs.length
    ? trad('Glisser dans le plan pour tracer. Glisser un vecteur en donne une copie ; un double-clic inverse la copie.') : trad('Glisser dans le plan pour tracer.')) + '</span>';
  else if (q.type === 'choix') h = q.choix.map((c, i) => '<button type="button" class="test-choix" id="rep' + i + '" onclick="choisirReponse(' + i + ')">' + c + '</button>').join('');
  else h = q.champs.map((c, i) => '<label class="test-saisie"><span>' + c.avant + '</span>' + ' ' + champ(c, i) + '</label>').join('');
  $('test-reponse').hidden = false;
  $('test-reponse').innerHTML = h + '<button type="submit" class="btn btn-primary btn-valider" id="btn-valider">' + trad('Valider') + '</button>' +
    (brouillon ? '<div class="test-consigne test-brouillon">' + trad('Construction possible dans le plan. Glisser un vecteur en donne une copie ; un double-clic inverse la copie.') + '</div>' : '');
  cacherRetour();
  majSuivi();
  dimensionne(); cadre();
  // Au doigt, le clavier surgirait devant la question sans qu'on ait touché le champ
  if (q.type === 'saisie' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) $('rep0').focus();
  requestDraw();
}

function choisirReponse(i) {
  if (test.clos) return;
  test.choisi = i;
  questionCourante().choix.forEach((c, j) => { const b = $('rep' + j); b.classList.toggle('active', i === j); b.classList.remove('ko'); });
}

// Réponse donnée ; null si elle est incomplète
function lireReponse(q) {
  if (q.type === 'trace') { const v = sim.vecteurs.find(o => o.reponse); return v ? { x: v.x, y: v.y, ox: v.ox, oy: v.oy } : null; }
  if (q.type === 'choix') return test.choisi;
  const l = q.champs.map((c, i) => litMesure($('rep' + i).value));
  test.unites = l.map(m => m && m.unite);
  return l.every(Boolean) ? l.map(m => m.valeur) : null;
}

// ── Valeur suivie de son unité : « 12 N », « 3,5 m·s⁻¹ », « 1,2×10³ J » ──
const EXPOSANTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const ECRITURES = { 'N': ['N', 'newton', 'newtons'], 'm/s': ['m/s', 'm.s-1'], 'J': ['J', 'joule', 'joules', 'N.m'] };

// { valeur, unite } ; unite vaut '' si elle manque ; null si ce n'est pas un nombre
function litMesure(txt) {
  // « 1,200 N » : la virgule anglaise des milliers
  if (I18n.langue === 'en') txt = String(txt).replace(/(\d),(?=\d{3}(?!\d))/g, '$1');
  const s = String(txt).trim().replace(/⁻?[⁰¹²³⁴-⁹]+/g, e => '^' + e.replace(/⁻/, '-').replace(/[^-]/g, c => EXPOSANTS.indexOf(c))).replace(/[−–]/g, '-')
    .replace(/\s*[x×*·.]\s*10\s*\^\s*([+-]?\d+)/, 'e$1').replace(/\^/g, '');
  const m = /^([+-]?\s*\d[\d\s]*(?:[.,]\d+)?)(?:e([+-]?\d+))?\s*(.*)$/.exec(s);
  if (!m) return null;
  const v = parseFloat(m[1].replace(/\s/g, '').replace(',', '.')) * (m[2] ? Math.pow(10, +m[2]) : 1);
  return { valeur: v, unite: m[3].replace(/[()]|\.$/g, '').replace(/\s*[·.*×]\s*|\s+/g, '.').replace(/\.?\/\.?/g, '/') };
}
// Le nom de l'unité s'écrit avec ou sans majuscule ; son symbole, non
const uniteJuste = (c, u) => ECRITURES[c.unite].includes(/^\p{L}{5,}$/u.test(u) ? u.toLowerCase() : u) || (c.att === 0 && !u);      // 0 se passe d'unité

function messageUnite(c, u) {
  if (!u) return trad('Le nombre est juste, mais il manque l\'unité.');
  if (u === 'ms-1') return trad('Le nombre est juste. Pour l\'unité, séparer m et s : m/s ou m.s-1.');
  if (ECRITURES[c.unite].some(e => e.toLowerCase() === u.toLowerCase())) return c.unite === 'm/s' ? trad('Le nombre est juste, mais l\'unité s\'écrit m/s, en minuscules.')
    : trad('Le nombre est juste, mais l\'unité s\'écrit {u}, avec une majuscule.', { u: c.unite });
  return trad('Le nombre est juste, mais pas l\'unité.');
}

function estJuste(q, r) {
  if (q.type === 'choix') return r === q.bon;
  if (q.type === 'saisie') return q.champs.every((c, i) => memes(r[i], c.att, c.tol));
  const a = q.attendu;
  if (q.libre) { const e = ecart(r, a, q.sansLongueur); return e.vecteur && e.origine; }
  return memeVec(r, a.x, a.y) && (a.ox === undefined || (memes(r.ox, a.ox) && memes(r.oy, a.oy)));
}

function validerTest() {
  if (!test.actif || test.clos) return;
  const q = questionCourante(), r = lireReponse(q);
  if (r === null) {                    // pas d'essai perdu pour une réponse incomplète
    retour('nok', q.type === 'trace' ? trad('Tracer d\'abord le vecteur dans le plan.') : q.type === 'choix' ? trad('Choisir d\'abord une réponse.') : trad('Écrire un nombre suivi de son unité.'));
    return;
  }
  const gain = p => ' (' + (p === 1 ? trad('+1 point') : trad('+{n} point', { n: fmt(p) })) + ')';
  if (estJuste(q, r)) {
    const p = test.essais ? 0.5 : 1, faux = q.type === 'saisie' ? q.champs.findIndex((c, i) => !uniteJuste(c, test.unites[i])) : -1;
    if (faux < 0) { terminer(q, p, true, trad('✓ Bravo !') + gain(p), ''); return; }
    // Valeur juste, unité fausse : corrigée au second essai, ou la moitié des points
    const msg = '<div class="astuce">' + messageUnite(q.champs[faux], test.unites[faux]) + '</div>';
    q.champs.forEach((c, i) => { $('rep' + i).classList.toggle('ko', !uniteJuste(c, test.unites[i])); });
    if (!test.essais) { test.essais = 1; test.uniteSeule = true; retour('nok', trad('Presque : il reste un essai.'), msg); return; }
    const reste = test.uniteSeule ? 0.5 : 0.25;
    terminer(q, reste, false, trad('Valeur juste, unité à revoir') + gain(reste), msg);
    return;
  }
  test.essais++;
  const e = q.erreurs.find(x => x.si(r)), astuce = e ? '<div class="astuce">' + e.msg + '</div>' : '';
  marquer(q, r);
  // Oui ou non : un second essai donnerait la réponse
  if (test.essais >= 2 || q.unEssai) terminer(q, 0, false, trad('✗ Réponse fausse (0 point)'), astuce);
  else retour('nok', trad('✗ Réponse fausse, il reste un essai.'), astuce);
}

// Cases justes et fausses
function marquer(q, r) {
  if (q.type === 'saisie') q.champs.forEach((c, i) => { $('rep' + i).classList.toggle('ko', !memes(r[i], c.att, c.tol)); });
  if (q.type === 'choix') { $('rep' + r).classList.remove('active'); $('rep' + r).classList.add('ko'); test.choisi = null; }
}

// ══════════════════════════════════════════════════════════════════════
//  Correction
// ══════════════════════════════════════════════════════════════════════

function terminer(q, points, juste, verdict, astuce) {
  test.clos = true;
  test.points[test.idx] = points;
  planTest.tracer = planTest.copies = false;
  sim.vecteurs = sim.vecteurs.filter(v => !v.copie && !(v.reponse && q.type !== 'trace'));   // brouillon effacé
  planTest.composantes = q.composantes || false; planTest.droite = q.droite || null;
  montrerCorrige(q, juste);
  sim.vecteurs.forEach(v => { v.ancre = true; });
  sim.sel = null;
  if (q.type === 'choix') q.choix.forEach((c, i) => { $('rep' + i).disabled = true; $('rep' + i).classList.toggle('ok', i === q.bon); });
  if (q.type === 'saisie') q.champs.forEach((c, i) => { $('rep' + i).disabled = true; if (juste) $('rep' + i).classList.add('ok'); });
  $('btn-valider').hidden = true;
  document.querySelectorAll('.test-brouillon').forEach(e => { e.hidden = true; });
  $('test-reponse').hidden = q.type === 'trace';
  const dernier = test.idx === test.questions.length - 1;
  retour(juste ? 'ok' : 'nok', verdict, astuce + '<div>' + q.explication + '</div>' +
    (!juste && q.type === 'trace' && !q.sansLongueur ? '<div class="test-consigne">' + trad('En vert : la réponse attendue. En violet : le vecteur tracé.') + '</div>' : ''),
    (sim.cons ? '<button type="button" class="btn-test-confirm btn-test-non" onclick="rejoue()">' + trad('▶ Rejouer') + '</button>' : '') +
    '<button type="button" class="btn-test-confirm btn-test-green" id="btn-suivant" onclick="questionSuivante()">' + (dernier ? trad('Voir le score ➜') : trad('Question suivante ➜')) + '</button>');
  majSuivi();
  dimensionne(); cadre();
  $('btn-suivant').focus({ preventScroll: true });
  requestDraw();
}

// Réponse juste : la construction se rejoue sur le vecteur de l'élève. Sinon,
// le corrigé vient en vert à côté de sa réponse.
function montrerCorrige(q, juste) {
  const c = q.corrige;
  if (!c) return;
  const parNom = n => sim.vecteurs.find(v => v.nom === n && !v.reponse);
  const termes = c.termes && c.termes.map(([k, n]) => ({ k: k, id: parNom(n).id }));
  let v = c.surResultat ? parNom(c.surResultat) : juste && !c.toujours ? sim.vecteurs.find(o => o.reponse) : null;
  if (!v) {
    const o = termes ? vec(termes[0].id) : c;
    v = ajoute({ x: c.x, y: c.y, ox: c.ox === undefined ? o.ox : c.ox, oy: c.oy === undefined ? o.oy : c.oy, coul: VERT });
    v.nom = c.nom || q.nomReponse || 'w'; v.fixe = true;
  }
  if (termes) { v.termes = termes; recalcule(); lanceConstruction(v.id); }
}

function retour(classe, verdict, detail, boutons) {
  const r = $('test-retour');
  r.className = classe; r.hidden = false;
  r.innerHTML = '<div class="verdict">' + verdict + '</div>' + (detail || '') + (boutons ? '<div class="test-btns">' + boutons + '</div>' : '');
}
function cacherRetour() { $('test-retour').hidden = true; $('test-retour').innerHTML = ''; }

function questionSuivante() {
  test.idx++;
  if (test.idx >= test.questions.length) { test.idx--; afficherScore(); return; }
  chargerQuestion();
}

function afficherScore() {
  const s = scoreTest(), n = test.questions.length, part = s / n;
  const message = s === n ? trad('Parfait !') : part >= 0.8 ? trad('Très bien !') : part >= 0.6 ? trad('Bien. Quelques points à retravailler.') : part >= 0.3 ? trad('Il faut revoir ce thème.') : trad('Reprendre le cours, puis réessayer.');
  // Mélange : résultat par thème, pour savoir quoi retravailler
  const bilan = test.theme !== 'melange' ? '' : '<table class="bilan">' + THEMES.filter(t => test.questions.some(q => q.theme === t.id)).map(t => {
    const l = test.questions.map((q, i) => q.theme === t.id ? test.points[i] : null).filter(p => p !== null);
    return '<tr><td>' + t.titre() + '</td><td>' + fmt(l.reduce((a, b) => a + b, 0)) + ' / ' + l.length + '</td></tr>';
  }).join('') + '</table>';
  afficherOverlay('<h2>' + titreTheme(test.theme) + '</h2><div id="test-score-display">' + fmt(s) + ' / ' + n + '</div><p>' + message + '</p>' + bilan +
    '<div class="test-modal-btns"><button type="button" class="btn-test-confirm btn-test-oui" onclick="lancerTest(\'' + test.theme + '\')">' + trad('Nouvelle série') + '</button>' +
    '<button type="button" class="btn-test-confirm btn-test-oui" onclick="ouvrirChoixTest()">' + trad('Autre thème') + '</button>' +
    '<button type="button" class="btn-test-confirm btn-test-non" onclick="quitterTest()">' + trad('Sortir') + '</button></div>');
}

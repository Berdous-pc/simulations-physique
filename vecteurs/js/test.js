// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  test.js — Mode test : choix du thème, dix questions, correction, score
//  Même barème que atome/ : 1 point au premier essai, 0,5 au second.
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

function afficherOverlay(html) { $('test-modal-content').innerHTML = html; $('test-overlay').classList.add('visible'); }
function fermerOverlay() { $('test-overlay').classList.remove('visible'); }

function ouvrirChoixTest() {
  afficherOverlay('<h2>' + trad('Mode Test') + '</h2><p>' + trad('Choisir un thème. Chaque série compte {n} questions.', { n: TEST_N }) + '</p><div class="test-themes">' +
    THEMES.map(t => '<button type="button" class="test-theme" onclick="lancerTest(\'' + t.id + '\')">' + t.titre() + '<small>' + t.niveau() + '</small></button>').join('') +
    '<button type="button" class="test-theme melange" onclick="lancerTest(\'melange\')">' + titreTheme('melange') + '<small>' + trad('Seconde et Première') + '</small></button></div>' +
    '<div class="test-modal-btns"><button type="button" class="btn-test-confirm btn-test-non" onclick="fermerOverlay()">' + trad('Annuler') + '</button></div>');
}

function lancerTest(theme) {
  fermerOverlay(); fermeMenu();
  if (!test.actif) {                   // le plan de l'élève est mis de côté, puis rendu à la sortie
    test.avant = { etat: photo(), aff: { ...sim.aff }, vue: { ...sim.vue } };
    $('message').hidden = true; $('invite').hidden = true;
  }
  Object.assign(test, { actif: true, theme: theme, questions: tireSerie(theme), idx: 0, points: [] });
  sim.trace = false; majAffichage();
  $('bloc-explorer').hidden = true; $('test-suivi').hidden = false; $('test-bar').hidden = false;
  const b = $('btn-test-mode');
  b.textContent = trad('✕ Sortir du mode test'); b.className = 'btn btn-quitter-test'; b.onclick = quitterTest;
  chargerQuestion();
}

function quitterTest() {
  fermerOverlay();
  test.actif = false; planTest = null;
  restaure(test.avant.etat); Object.assign(sim.aff, test.avant.aff);
  $('bloc-explorer').hidden = false; $('test-suivi').hidden = true; $('test-bar').hidden = true;
  const b = $('btn-test-mode');
  b.textContent = trad('⚙ Mode Test'); b.className = 'btn btn-test-mode'; b.onclick = ouvrirChoixTest;
  dimensionne();
  sim.vue = { ...test.avant.vue };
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

function poseVecteurs(q) {
  q.vecteurs.forEach(o => { const v = ajoute(o); v.fixe = true; v.ancre = !!o.ancre; });
}

function chargerQuestion() {
  const q = questionCourante();
  test.essais = 0; test.clos = false; test.choisi = null;
  sim.vecteurs = []; sim.sel = null; sim.cons = null;
  Object.assign(sim.aff, { grille: true, base: false });
  planTest = { points: q.points || [], arcs: q.arcs || [], decor: q.decor || null, tracer: q.type === 'trace', composantes: false,
    quandTrace(v) { v.nom = q.nomReponse; v.coul = VIOLET; v.reponse = true; cacherRetour(); } };
  construitBulle();                    // planTest posé : la bulle se ferme
  if (!q.caches) poseVecteurs(q);

  $('test-enonce').innerHTML = q.enonce;
  const champ = (c, i) => '<input type="text" inputmode="text" autocomplete="off" id="rep' + i + '" aria-label="' + trad('Réponse') + '" oninput="this.classList.remove(\'ko\')">';
  let h;
  if (q.type === 'trace') h = '<span class="test-consigne">' + (q.vecteurs.some(v => !v.ancre)
    ? trad('Glisser dans le plan pour tracer. Les vecteurs donnés peuvent être déplacés.') : trad('Glisser dans le plan pour tracer.')) + '</span>';
  else if (q.type === 'choix') h = q.choix.map((c, i) => '<button type="button" class="test-choix" id="rep' + i + '" onclick="choisirReponse(' + i + ')">' + c + '</button>').join('');
  else if (q.colonne) h = '<span class="test-saisie">' + q.avant + ' <span class="champs-col">' + q.champs.map(champ).join('') + '</span></span>';
  else h = q.champs.map((c, i) => '<label class="test-saisie">' + (c.avant || '') + ' ' + champ(c, i) + ' ' + (c.apres || '') + '</label>').join('');
  $('test-reponse').hidden = false;
  $('test-reponse').innerHTML = h + '<button type="submit" class="btn btn-primary btn-valider" id="btn-valider">' + trad('Valider') + '</button>';
  cacherRetour();
  majSuivi();
  dimensionne(); cadre();
  if (q.type === 'saisie') $('rep0').focus();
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
  const l = q.champs.map((c, i) => lit($('rep' + i).value));
  return l.every(isFinite) ? l : null;
}

function estJuste(q, r) {
  if (q.type === 'choix') return r === q.bon;
  if (q.type === 'saisie') return q.champs.every((c, i) => memes(r[i], c.att, c.tol));
  const a = q.attendu;
  return memeVec(r, a.x, a.y) && (a.ox === undefined || (memes(r.ox, a.ox) && memes(r.oy, a.oy)));
}

function validerTest() {
  if (!test.actif || test.clos) return;
  const q = questionCourante(), r = lireReponse(q);
  if (r === null) {                    // pas d'essai perdu pour une réponse incomplète
    retour('nok', q.type === 'trace' ? trad('Tracer d\'abord le vecteur dans le plan.') : q.type === 'choix' ? trad('Choisir d\'abord une réponse.') : trad('Écrire un nombre dans chaque case.'));
    return;
  }
  if (estJuste(q, r)) {
    const p = test.essais ? 0.5 : 1;
    terminer(q, p, true, trad('✓ Bravo !') + ' (' + (p === 1 ? trad('+1 point') : trad('+0,5 point')) + ')', '');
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
  planTest.tracer = false;
  if (q.caches) poseVecteurs(q);
  planTest.composantes = !!q.composantes; planTest.sansValeurs = !!q.sansValeurs;
  montrerCorrige(q, juste);
  sim.vecteurs.forEach(v => { v.ancre = true; });
  sim.sel = null;
  if (q.type === 'choix') q.choix.forEach((c, i) => { $('rep' + i).disabled = true; $('rep' + i).classList.toggle('ok', i === q.bon); });
  if (q.type === 'saisie') q.champs.forEach((c, i) => { $('rep' + i).disabled = true; if (juste) $('rep' + i).classList.add('ok'); });
  $('btn-valider').hidden = true;
  $('test-reponse').hidden = q.type === 'trace';
  const dernier = test.idx === TEST_N - 1;
  retour(juste ? 'ok' : 'nok', verdict, astuce + '<div>' + q.explication + '</div>' +
    (!juste && q.type === 'trace' ? '<div class="test-consigne">' + trad('En vert : la réponse attendue. En violet : le vecteur tracé.') + '</div>' : ''),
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
  let v = c.surResultat ? parNom(c.surResultat) : juste ? sim.vecteurs.find(o => o.reponse) : null;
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
  if (test.idx >= TEST_N) { test.idx = TEST_N - 1; afficherScore(); return; }
  chargerQuestion();
}

function afficherScore() {
  const s = scoreTest();
  const message = s === TEST_N ? trad('Parfait !') : s >= 8 ? trad('Très bien !') : s >= 6 ? trad('Bien. Quelques points à retravailler.') : s >= 3 ? trad('Il faut revoir ce thème.') : trad('Reprendre le cours, puis réessayer.');
  // Mélange : résultat par thème, pour savoir quoi retravailler
  const bilan = test.theme !== 'melange' ? '' : '<table class="bilan">' + THEMES.map(t => {
    const l = test.questions.map((q, i) => q.theme === t.id ? test.points[i] : null).filter(p => p !== null);
    return '<tr><td>' + t.titre() + '</td><td>' + fmt(l.reduce((a, b) => a + b, 0)) + ' / ' + l.length + '</td></tr>';
  }).join('') + '</table>';
  afficherOverlay('<h2>' + titreTheme(test.theme) + '</h2><div id="test-score-display">' + fmt(s) + ' / ' + TEST_N + '</div><p>' + message + '</p>' + bilan +
    '<div class="test-modal-btns"><button type="button" class="btn-test-confirm btn-test-oui" onclick="lancerTest(\'' + test.theme + '\')">' + trad('Nouvelle série') + '</button>' +
    '<button type="button" class="btn-test-confirm btn-test-oui" onclick="ouvrirChoixTest()">' + trad('Autre thème') + '</button>' +
    '<button type="button" class="btn-test-confirm btn-test-non" onclick="quitterTest()">' + trad('Sortir') + '</button></div>');
}

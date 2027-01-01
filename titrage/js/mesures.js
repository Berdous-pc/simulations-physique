/* ══════════════════════════════════════════════════════════════════════════
   Simulation pédagogique — Physique-Chimie Lycée
   Auteur  : Mathieu Berdous
   Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
══════════════════════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════════════════════
   mesures.js — Tableau de valeurs de l'élève (mode Test, pH et conductivité)

   L'élève verse, lit l'appareil et tape ses valeurs. Le graphe ne montre que ses
   points, et les outils (dérivée, tangentes) ne travaillent que sur eux : rien ici
   n'utilise la courbe exacte, sauf la correction (marquerMesuresFausses).
══════════════════════════════════════════════════════════════════════════ */

let _lignesMes       = [];     // [{ v, y, faux }] : textes tapés, dans l'ordre de saisie
let _lignesMesVidees = null;   // tableau vidé, à rétablir si l'élève le demande
let _ptsEleve        = [];     // points valides, triés : [{ v, y, faux }]
let _lissage         = null;   // courbe lisse par ces points, calculée au besoin
let _veauxTest       = [0];    // volumes d'eau ajoutée essayés pendant ce test

/** L'élève construit-il lui-même la courbe ? (test en pH ou en conductivité) */
function modeEleve() {
  return titrageTestState.actif &&
    (titrageTestState.lastType === 'phmetrique' || titrageTestState.lastType === 'conductimetrique');
}

/** Nombre positif tapé avec une virgule ou un point ; null si ce n'en est pas un. */
function lireNombre(texte) {
  const t = String(texte).trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : null;
}

/* ── Tableau ────────────────────────────────────────────────────────────── */

/** Nouveau test : tableau vide. */
function initMesures() {
  _lignesMesVidees = null;
  _veauxTest = [state.titrageVeau || 0];
  const sigma = state.titrageType === 'conductimetrique';
  document.getElementById('mes-entete-y').textContent = sigma ? 'σ (mS/cm)' : 'pH';
  _ecrireLignes([]);
}

function _ecrireLignes(lignes) {
  _lignesMes = lignes;
  document.getElementById('mes-lignes').replaceChildren(..._lignesMes.map(_creerLigne));
  _completerTableau();
  _majMesures();
}

function _creerLigne(ligne) {
  const div = document.createElement('div');
  div.className = 'mes-ligne';
  const champ = (cle, nom) => {
    const i = document.createElement('input');
    i.type = 'text';
    i.inputMode = 'decimal';
    i.enterKeyHint = 'next';
    i.autocomplete = 'off';
    i.value = ligne[cle];
    i.setAttribute('aria-label', nom);
    i.addEventListener('input', () => {
      ligne[cle] = i.value;
      fermerConsigneTest();
      ligne.faux = false;                 // valeur corrigée : plus entourée
      _lignesMesVidees = null;
      _completerTableau();
      _majMesures();
    });
    return i;
  };
  const suppr = document.createElement('button');
  suppr.type = 'button';
  suppr.className = 'mes-suppr';
  suppr.tabIndex = -1;                    // Tab va de valeur en valeur
  suppr.textContent = '×';
  suppr.title = trad('Supprimer la ligne');
  suppr.setAttribute('aria-label', suppr.title);
  suppr.addEventListener('click', () => {
    _lignesMes.splice(_lignesMes.indexOf(ligne), 1);
    div.remove();
    _completerTableau();
    _majMesures();
  });
  div.append(champ('v', trad('Volume versé (mL)')),
             champ('y', document.getElementById('mes-entete-y').textContent), suppr);
  ligne.div = div;
  return div;
}

/** Il reste toujours une ligne vide à la fin. */
function _completerTableau() {
  const fin = _lignesMes[_lignesMes.length - 1];
  if (fin && !fin.v && !fin.y) return;
  const ligne = { v: '', y: '', faux: false };
  _lignesMes.push(ligne);
  document.getElementById('mes-lignes').append(_creerLigne(ligne));
}

/** Entrée : case suivante. */
function toucheMesures(e) {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const cases = [...document.querySelectorAll('#mes-lignes input')];
  const suivante = cases[cases.indexOf(e.target) + 1] || e.target;
  suivante.focus();
  suivante.select();
}

/** Vide le tableau, ou rétablit celui qui vient d'être vidé. */
function viderMesures() {
  const avant = _lignesMesVidees;
  _lignesMesVidees = avant ? null : _lignesMes;
  _ecrireLignes(avant || []);
}

/** Range les lignes par volume croissant ; celles sans volume lisible vont à la fin. */
function trierMesures() {
  const cle = l => lireNombre(l.v) ?? Infinity;
  const lignes = _lignesMes.filter(l => l.v || l.y);
  lignes.sort((a, b) => cle(a) === cle(b) ? 0 : cle(a) - cle(b));
  _ecrireLignes(lignes);
}

/** Après toute modification : points, constructions, graphe. */
function _majMesures() {
  _ptsEleve = [];
  for (const l of _lignesMes) {
    const v = lireNombre(l.v), y = lireNombre(l.y);
    if (v !== null && y !== null) _ptsEleve.push({ v, y, faux: l.faux });
    // Case illisible (« 3,2,1 ») : signalée, ce n'est pas une erreur de mesure
    const [cv, cy] = l.div.querySelectorAll('input');
    cv.classList.toggle('illisible', l.v.trim() !== '' && v === null);
    cy.classList.toggle('illisible', l.y.trim() !== '' && y === null);
    l.div.classList.toggle('faux', l.faux);
  }
  _ptsEleve.sort((a, b) => a.v - b.v);
  _lissage = null;
  _resetExpPoints();

  const rien = _lignesMes.every(l => !l.v && !l.y);
  const btn  = document.getElementById('btn-vider-mesures');
  btn.textContent   = _lignesMesVidees ? trad('Rétablir') : trad('Vider');
  btn.disabled      = rien && !_lignesMesVidees;      // toujours affichés, grisés si inutiles

  document.getElementById('btn-trier-mesures').disabled =
    _lignesMes.filter(l => lireNombre(l.v) !== null).length < 2;

  _phSuivreCourbe();
  _drawMainGraph();
}

/* ── Calculs sur les points de l'élève ──────────────────────────────────── */

/** Points utilisables par les outils : un seul par volume (moyenne des valeurs). */
function _ptsDistincts() {
  const pts = [];
  for (const p of _ptsEleve) {
    const d = pts[pts.length - 1];
    if (d && p.v - d.v < 1e-9) { d.y = (d.y * d.k + p.y) / (d.k + 1); d.k++; }
    else pts.push({ v: p.v, y: p.y, k: 1 });
  }
  return pts;
}

/**
 * Courbe lisse passant par tous les points : interpolation cubique monotone
 * (Fritsch-Carlson), sans bosse ni creux inventés. null s'il y a moins de trois points.
 */
function _courbeLisse() {
  if (_lissage) return _lissage;
  const p = _ptsDistincts(), n = p.length;
  if (n < 3) return null;
  const h = [], d = [], m = [];
  for (let i = 0; i < n - 1; i++) {
    h[i] = p[i + 1].v - p[i].v;
    d[i] = (p[i + 1].y - p[i].y) / h[i];
  }
  for (let i = 1; i < n - 1; i++) {
    const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  }
  // Aux deux bouts : pente du premier (dernier) arc de parabole, bornée
  const bout = (h0, h1, d0, d1) => {
    const s = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);
    if (s * d0 <= 0) return 0;
    return d0 * d1 <= 0 && Math.abs(s) > 3 * Math.abs(d0) ? 3 * d0 : s;
  };
  m[0]     = bout(h[0], h[1], d[0], d[1]);
  m[n - 1] = bout(h[n - 2], h[n - 3], d[n - 2], d[n - 3]);
  return _lissage = { p, h, m };
}

/** Valeur et pente de la courbe lisse en v (ramené entre le premier et le dernier point). */
function _lisseEn(v) {
  const c = _courbeLisse();
  if (!c) return { y: NaN, pente: 0 };
  const { p, h, m } = c;
  v = Math.max(p[0].v, Math.min(p[p.length - 1].v, v));
  let i = 0;
  while (i < p.length - 2 && v > p[i + 1].v) i++;
  const t = (v - p[i].v) / h[i], t2 = t * t, t3 = t2 * t;
  const a = p[i].y, b = p[i + 1].y, A = h[i] * m[i], B = h[i] * m[i + 1];
  return {
    y: (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * A + (3 * t2 - 2 * t3) * b + (t3 - t2) * B,
    pente: ((6 * t2 - 6 * t) * (a - b) + (3 * t2 - 4 * t + 1) * A + (3 * t2 - 2 * t) * B) / h[i],
  };
}

/** Courbe lisse échantillonnée pour le dessin : [{ v, [champ] }] ; vide si trop peu de points. */
function _pointsLisses(champ) {
  const c = _courbeLisse();
  if (!c) return [];
  const pts = [];
  c.h.forEach((h, i) => {
    for (let k = 0; k < 24; k++) {
      const v = c.p[i].v + h * k / 24;
      pts.push({ v, [champ]: _lisseEn(v).y });
    }
  });
  const fin = c.p[c.p.length - 1];
  pts.push({ v: fin.v, [champ]: fin.y });
  return pts;
}

/** Pentes entre points voisins, placées au milieu : [{ v, d }]. */
function _penteEntrePoints() {
  const p = _ptsDistincts();
  return p.length < 3 ? [] : p.slice(1).map((q, i) => ({ v: (q.v + p[i].v) / 2, d: (q.y - p[i].y) / (q.v - p[i].v) }));
}

/* ── Correction ─────────────────────────────────────────────────────────── */

/** L'élève a changé le volume d'eau : ses points d'avant restent justes. */
function noterEauTest() {
  if (!_veauxTest.includes(state.titrageVeau)) _veauxTest.push(state.titrageVeau);
}

/**
 * Entoure les points faux. Tolérance : 0,06 mL sur le volume lu et 0,02 sur la
 * valeur de l'appareil (qui a deux décimales). Renvoie leur nombre.
 */
function marquerMesuresFausses() {
  const f = state.titrageType === 'conductimetrique' ? calcSigmaAtVolume : calcPHAtVolume;
  const veau = state.titrageVeau;
  let nb = 0;
  for (const l of _lignesMes) {
    const v = lireNombre(l.v), y = lireNombre(l.y);
    if (v === null || y === null) continue;
    l.faux = !_veauxTest.some(eau => {
      state.titrageVeau = eau;
      const vals = [-0.06, -0.03, 0, 0.03, 0.06].map(e => f(Math.max(0, v + e)));
      return y >= Math.min(...vals) - 0.021 && y <= Math.max(...vals) + 0.021;
    });
    if (l.faux) nb++;
  }
  state.titrageVeau = veau;
  _majMesures();
  return nb;
}

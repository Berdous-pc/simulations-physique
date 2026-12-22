// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  tests.js — Banc de tests du moteur et de la signature (PLAN §9)
//  Ouvrir tests.html (double-clic) ou le lancer en Chrome headless.
//  Chaque test compare au résultat attendu (analytique quand il existe).
// ═══════════════════════════════════════════════════════════════════════

const resultats = [];
function verifier(nom, ok, detail) { resultats.push({ nom, ok: !!ok, detail: detail || '' }); }
function essayer(nom, fn) {
  try { fn(); } catch (e) { verifier(nom, false, 'exception : ' + e.message); }
}
const ecart = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);
const sci = v => Number(v).toExponential(2);
const IMAGE = 1 / 60;

function circuitDe(texte) {
  const r = lireCircuit('CIRCUIT v1\n' + texte);
  if (!r.ok) throw new Error(r.erreurs.join(' | '));
  return r.circuit;
}
function prereglage(cle) {
  const r = lireCircuit(PREREGLAGES[cle].signature);
  if (!r.ok) throw new Error(cle + ' : ' + r.erreurs.join(' | '));
  return r.circuit;
}
// Avance de `duree` en images de `image` secondes
function jouer(m, duree, image, rappel) {
  const n = Math.round(duree / (image || IMAGE));
  for (let i = 0; i < n; i++) { m.avancer(image || IMAGE); if (rappel) rappel(m); }
}

// Maille de base : générateur 6 V (0,4)→(0,2), fil, X entre (0,0) et (2,0),
// Y entre (2,0) et (4,0) ou fil, retour par (4,0)→(4,4)→(0,4)
const RC = (R, C, E) => `G 0,4 0,2 ${E || 6}V
W 0,2 0,0
R 0,0 2,0 ${R}
W 2,0 4,0
C 4,0 4,2 ${C}
W 4,2 4,4
W 4,4 0,4`;


// ═══════════════════════════════════════════════════════════════════════
//  1. Lecture des valeurs
// ═══════════════════════════════════════════════════════════════════════
essayer('valeurs', () => {
  const cas = [['4,7k', 'Ω', 4700], ['1000µ', 'F', 1e-3], ['47m', 'F', 0.047], ['0,1A', 'A', 0.1],
               ['4,5 V', 'V', 4.5], ['220', 'Ω', 220], ['1M', 'Ω', 1e6], ['1m', 'F', 1e-3]];
  const fautes = [];
  for (const [t, u, att] of cas) { const r = lireValeur(t, { unite: u }); if (!r.ok || r.valeur !== att) fautes.push(t); }
  for (const t of ['10x', '', '1,2,3']) if (lireValeur(t, { unite: 'Ω' }).ok) fautes.push('« ' + t + ' » accepté');
  if (fmtValeur(0.0183, 'A', 3) !== '18,3 mA') fautes.push(fmtValeur(0.0183, 'A', 3));
  verifier('Lecture des valeurs (m ≠ M)', fautes.length === 0, fautes.join(' ; ') || cas.length + ' lectures, 3 refus');
});


// ═══════════════════════════════════════════════════════════════════════
//  2. Signature : aller-retour et erreurs
// ═══════════════════════════════════════════════════════════════════════
essayer('signature', () => {
  const fautes = [];
  for (const cle of Object.keys(PREREGLAGES)) {
    const c1 = prereglage(cle);
    for (const compacte of [false, true]) {
      const t1 = ecrireCircuit(c1, compacte);
      const r = lireCircuit(t1);
      if (!r.ok) { fautes.push(cle + (compacte ? ' (compacte)' : '') + ' : ' + r.erreurs[0]); continue; }
      if (JSON.stringify(r.circuit) !== JSON.stringify(c1)) fautes.push(cle + (compacte ? ' (compacte)' : '') + ' : circuit différent');
    }
  }
  const erreurs = [
    ['CIRCUIT v1\nR 0,0 2,0 100\nZ 0,0 2,0', 'ligne 3 : type inconnu'],
    ['CIRCUIT v1\nL 0,0 2,0 100m', 'ligne 2 : composant « Bobine » non disponible'],
    ['CIRCUIT v1\nG 0,0 0,2 sin 5V 50Hz', 'ligne 2 : attendu : la f.é.m.'],
    ['CIRCUIT v1\nDEL 0,0 2,0 violette', 'ligne 2 : couleur de la DEL'],
    ['CIRCUIT v1\nR 0,0 3,0 100', 'ligne 2 : un composant occupe 2 pas'],
    ['CIRCUIT v1\nLAMPE 0,0 2,0 6V', 'ligne 2 : attendu : la tension et l\'intensité'],
    ['CIRCUIT v1\nPILE 0,0 0,2 4,5V r=1x', 'ligne 2 : résistance interne r'],
    ['R 0,0 2,0 100', 'ligne 1 : la signature doit commencer']
  ];
  for (const [t, debut] of erreurs) {
    const r = lireCircuit(t);
    if (r.ok || !r.erreurs[0].startsWith(debut)) fautes.push('« ' + debut + ' » → ' + (r.ok ? 'accepté' : r.erreurs[0]));
  }
  // Raccourci « G a b 6V » et pile sans r : 1,5 Ω par défaut
  const c = circuitDe('G 0,4 0,2 6V\nPILE 2,4 2,2 4,5V');
  if (c.elements[0].forme !== 'continu' || c.elements[0].E !== 6 || c.elements[1].r !== 1.5) fautes.push('raccourcis');
  verifier('Signature : aller-retour et erreurs', fautes.length === 0,
    fautes.join(' ; ') || Object.keys(PREREGLAGES).length + ' préréglages × 2 formes, ' + erreurs.length + ' erreurs à la bonne ligne');
});


// ═══════════════════════════════════════════════════════════════════════
//  3. Circuits résistifs, pile, appareils
// ═══════════════════════════════════════════════════════════════════════
essayer('resistifs', () => {
  const m = creerMoteur(circuitDe(`G 0,4 0,2 6V
W 0,2 0,0
R 0,0 2,0 100
R 2,0 4,0 200
W 4,0 4,4
W 4,4 0,4`));
  jouer(m, 0.05);
  const e = Math.max(ecart(m.courant('R1'), 0.02), ecart(m.tension('R1'), 2), ecart(m.tension('R2'), 4), ecart(m.courant('G1'), 0.02));
  const d = creerMoteur(prereglage('lampes-derivation'));
  jouer(d, 0.05);
  const e2 = Math.max(ecart(d.courant('L1'), 0.1), ecart(d.courant('L2'), 0.1), ecart(d.courant('G1'), 0.2));
  verifier('Série et dérivation (écart < 1e-6)', e < 1e-6 && e2 < 1e-6, 'série ' + sci(e) + ', dérivation ' + sci(e2));
});

essayer('pile', () => {
  const m = creerMoteur(circuitDe(`PILE 0,4 0,2 4,5V r=1,5
W 0,2 0,0
R 0,0 2,0 3
W 2,0 2,4
W 2,4 0,4`));
  jouer(m, 0.05);
  const e = Math.max(ecart(m.courant('P1'), 1), ecart(-m.tension('P1'), 3));
  const cc = creerMoteur(circuitDe(`PILE 0,4 0,2 4,5V r=1,5
W 0,2 0,0
W 0,0 2,0
W 2,0 2,4
W 2,4 0,4`));
  jouer(cc, 0.05);
  const ok = e < 1e-6 && ecart(cc.courant('P1'), 3) < 1e-6 && cc.avertissements().length === 1;
  verifier('Pile : U = E − r·I ; court-circuit I = E/r et avertissement', ok,
    'écart ' + sci(e) + ', I court-circuit ' + cc.courant('P1').toFixed(4) + ' A, « ' + (cc.avertissements()[0] || '—') + ' »');
});

essayer('court-circuit', () => {
  const fautes = [];
  const base = `G 0,4 0,2 6V
W 0,2 0,0
LAMPE 0,0 2,0 6V 0,1A
W 2,0 2,4
W 2,4 0,4
`;
  const cas = { fil: 'W 0,2 4,2\nW 4,2 4,4\nW 4,4 0,4', 'ampèremètre': 'A 0,2 2,2\nW 2,2 2,4' };
  for (const [nom, ajout] of Object.entries(cas)) {
    const m = creerMoteur(circuitDe(base + ajout));
    jouer(m, 0.02);
    if (m.valide || m.sourcesEnCourtCircuit[0] !== 'G1' || !isNaN(m.tension('L1'))) fautes.push(nom);
  }
  // Interrupteur fermé : le moteur passe non valide, puis revient
  const k = creerMoteur(circuitDe(base + 'W 0,2 4,2\nK 4,2 4,4 ouvert\nW 4,4 2,4'));
  jouer(k, 0.02);
  const i0 = k.courant('L1');
  k.basculer('K1'); jouer(k, 0.02);
  const pendant = k.valide;
  k.basculer('K1'); jouer(k, 0.02);
  if (pendant || !k.valide || ecart(k.courant('L1'), i0) > 1e-9) fautes.push('interrupteur');
  verifier('Court-circuit d\'un générateur idéal (fil, ampèremètre, interrupteur)', fautes.length === 0,
    fautes.length ? 'non détecté : ' + fautes.join(', ') : '3 cas détectés, retour au calcul après réouverture');
});

essayer('appareils', () => {
  const mi = creerMoteur(prereglage('mesure-intensite'));
  mi.basculer('K1');   // livré ouvert
  jouer(mi, 0.05);
  const e1 = Math.max(ecart(mi.lecture('A1'), 0.4), ecart(mi.lecture('A2'), 0.1), ecart(mi.lecture('A3'), 0.3));
  const mt = creerMoteur(prereglage('mesure-tension'));
  mt.basculer('K1');
  jouer(mt, 0.05);
  const e2 = Math.max(ecart(mt.lecture('V1'), 4.5), ecart(mt.lecture('V2'), 1.5));
  // Voltmètre en série : lampe éteinte, lecture ≈ E ; ampèremètre inversé : lecture négative
  const vs = creerMoteur(circuitDe(`G 0,4 0,2 6V
W 0,2 0,0
V 0,0 2,0
LAMPE 2,0 4,0 6V 0,1A
W 4,0 4,4
W 4,4 0,4`));
  jouer(vs, 0.05);
  const ai = creerMoteur(circuitDe(`G 0,4 0,2 6V
W 0,2 0,0
A 2,0 0,0
LAMPE 2,0 4,0 6V 0,1A
W 4,0 4,4
W 4,4 0,4`));
  jouer(ai, 0.05);
  const ok = e1 < 1e-5 && e2 < 1e-5 && ecart(vs.lecture('V1'), 6) < 1e-4 && vs.eclat('L1') < 1e-6 && ecart(ai.lecture('A1'), -0.1) < 1e-5;
  verifier('Ampèremètres, voltmètres (dérivation, série, à l\'envers)', ok,
    'A ' + sci(e1) + ', V ' + sci(e2) + ', V en série ' + vs.lecture('V1').toFixed(5) + ' V, A inversé ' + ai.lecture('A1').toFixed(4) + ' A');
});


// ═══════════════════════════════════════════════════════════════════════
//  4. Condensateurs : charge, décharge, conservation de la charge
// ═══════════════════════════════════════════════════════════════════════
essayer('charge RC', () => {
  const m = creerMoteur(circuitDe(RC('1k', '1000µ')));   // τ = 1 s
  let emax = 0;
  jouer(m, 5, IMAGE, mo => { emax = Math.max(emax, Math.abs(mo.tension('C1') - 6 * (1 - Math.exp(-mo.t)))); });
  verifier('Charge RC en temps réel (écart / E < 1e-3)', emax / 6 < 1e-3, 'écart ' + sci(emax / 6) + ', h = ' + sci(m.h) + ' s');
});

essayer('décharge lampe', () => {
  const m = creerMoteur(prereglage('charge-decharge'), { tensions: { C1: 6 } });
  m.basculer('K1');                           // position 2 : décharge dans la lampe
  const tau = 60 * 0.047;
  let emax = 0;
  jouer(m, 3, IMAGE, mo => { emax = Math.max(emax, Math.abs(mo.tension('C1') - 6 * Math.exp(-mo.t / tau))); });
  const eclat0 = creerMoteur(prereglage('charge-decharge'), { tensions: { C1: 6 } });
  eclat0.basculer('K1'); eclat0.avancer(IMAGE);
  verifier('Décharge dans une lampe (τ = R·C, écart / E < 1e-3)', emax / 6 < 1e-3,
    'écart ' + sci(emax / 6) + ', éclat au départ ' + eclat0.eclat('L1').toFixed(3));
});

essayer('état initial', () => {
  // Condensateur à 2 V au départ : courant immédiat (6 − 2)/1 kΩ, sans attendre un pas
  const m = creerMoteur(circuitDe(RC('1k', '1000µ')), { tensions: { C1: 2 } });
  const ok = ecart(m.tension('C1'), 2) < 1e-6 && ecart(m.courant('R1'), 0.004) < 1e-3 && ecart(m.courant('C1'), 0.004) < 1e-3;
  verifier('État initial imposé (u_C = 2 V, i = 4 mA dès t = 0)', ok,
    'u_C ' + m.tension('C1').toFixed(6) + ' V, i_R ' + m.courant('R1').toExponential(4) + ' A, i_C ' + m.courant('C1').toExponential(4) + ' A');
});

essayer('conservation', () => {
  // Condensateur chargé puis isolé (le générateur est retiré du circuit)
  const m1 = creerMoteur(circuitDe(RC('100', '1m')));
  jouer(m1, 2);
  const u = m1.tensionsCondensateurs().C1;
  const isole = creerMoteur(circuitDe('C 4,0 4,2 1m\nV 6,0 6,2\nW 4,0 6,0\nW 4,2 6,2'), { tensions: m1.tensionsCondensateurs() });
  jouer(isole, 2);
  // Deux condensateurs égaux, l'un à 6 V, l'autre à 0, reliés : 3 V chacun
  const deux = creerMoteur(circuitDe('C 0,0 0,2 1m\nC 2,0 2,2 1m\nW 0,0 2,0\nW 0,2 2,2'), { tensions: { C1: 6, C2: 0 } });
  jouer(deux, 0.1);
  // Seule fuite : le voltmètre de 10 MΩ (τ = 10⁴ s), qui décharge vraiment C
  const attendu = u * Math.exp(-isole.t / (1e7 * 1e-3));
  const ok = ecart(isole.tension('C1'), attendu) < 1e-6 && ecart(deux.tension('C1'), 3) < 1e-6 && ecart(deux.tension('C2'), 3) < 1e-6;
  verifier('Conservation de la charge (recâblage, mise en commun)', ok,
    'isolé ' + u.toFixed(5) + ' → ' + isole.tension('C1').toFixed(5) + ' V (fuite par le voltmètre : ' + attendu.toFixed(5) + ') ; mis en commun ' + deux.tension('C1').toFixed(6) + ' / ' + deux.tension('C2').toFixed(6) + ' V');
});

essayer('temps réel rapide', () => {
  // τ = 100 ns : bien plus court qu'une image
  const m = creerMoteur(circuitDe(RC('100', '1n')));
  let pasMax = 0, prec = 0, monotone = true, depasse = false;
  for (let i = 0; i < 6; i++) {
    const n0 = m.nbPas;
    m.avancer(IMAGE);
    pasMax = Math.max(pasMax, m.nbPas - n0);
    const u = m.tension('C1');
    if (u < prec - 1e-12) monotone = false;
    if (u > 6 * (1 + 1e-9)) depasse = true;
    prec = u;
  }
  const ok = pasMax <= 200 && ecart(m.tension('C1'), 6) < 1e-6 && monotone && !depasse;
  verifier('τ très court en temps réel (≤ 200 pas par image, sans oscillation)', ok,
    pasMax + ' pas par image au plus, u_C = ' + m.tension('C1').toFixed(8) + ' V');
});

essayer('découpage', () => {
  const a = creerMoteur(circuitDe(RC('1k', '1000µ'))), b = creerMoteur(circuitDe(RC('1k', '1000µ')));
  jouer(a, 2, 1 / 60); jouer(b, 2, 1 / 30);
  verifier('Indépendance au découpage (16 ms ou 33 ms par image)', a.t === b.t && a.tension('C1') === b.tension('C1'),
    't = ' + a.t.toFixed(6) + ' / ' + b.t.toFixed(6) + ' s, écart ' + sci(Math.abs(a.tension('C1') - b.tension('C1'))));
});


// ═══════════════════════════════════════════════════════════════════════
//  5. Diodes, DEL, grillage
// ═══════════════════════════════════════════════════════════════════════
essayer('diode', () => {
  const sens = d => creerMoteur(circuitDe(`G 0,4 0,2 6V
W 0,2 0,0
D ${d}
R 2,0 4,0 100
W 4,0 4,4
W 4,4 0,4`));
  const p = sens('0,0 2,0'), b = sens('2,0 0,0');
  jouer(p, 0.05); jouer(b, 0.05);
  const I = 5.4 / 101;
  const ok = ecart(p.courant('D1'), I) < 1e-6 && ecart(p.tension('D1'), 0.6 + I) < 1e-6 && Math.abs(b.courant('D1')) < 1e-8 && p.etat('D1').passante && !b.etat('D1').passante;
  verifier('Diode passante (seuil 0,6 V) et bloquée', ok,
    'I passante ' + p.courant('D1').toExponential(5) + ' A (attendu ' + I.toExponential(5) + '), I bloquée ' + sci(b.courant('D1')) + ' A');
});

essayer('DEL', () => {
  const avec = creerMoteur(prereglage('del-protection'));
  jouer(avec, 0.05);
  const sans = creerMoteur(prereglage('del-sans-resistance'));
  jouer(sans, 0.05);
  sans.basculer('K1');
  jouer(sans, 0.05);
  const I = 4.2 / 230;
  const ok = ecart(avec.courant('DEL1'), I) < 1e-6 && !avec.etat('DEL1').grillee && sans.etat('DEL1').grillee && Math.abs(sans.courant('DEL1')) < 1e-8;
  verifier('DEL : allumée avec sa résistance, grillée sans', ok,
    'I = ' + fmtValeur(avec.courant('DEL1'), 'A', 4) + ', éclat ' + avec.eclat('DEL1').toFixed(3) + ' ; sans résistance : ' + (sans.etat('DEL1').grillee ? 'grillée' : 'intacte'));
});

essayer('diode + condensateur', () => {
  const m = creerMoteur(circuitDe(`G 0,4 0,2 6V
W 0,2 0,0
D 0,0 2,0
R 2,0 4,0 100
C 4,0 4,2 1m
W 4,2 4,4
W 4,4 0,4`));
  jouer(m, 3);                      // τ = 0,1 s : charge vers E − U_s
  const u1 = m.tension('C1');
  m.regler('G1', 'E', 0);           // générateur à 0 V : la diode se bloque
  jouer(m, 2);
  const u2 = m.tension('C1');
  const ok = Math.abs(u1 - 5.4) < 0.02 && Math.abs(u2 - u1) < 1e-4 && !m.etat('D1').passante;
  verifier('Diode et condensateur : pas de décharge en sens inverse', ok,
    'u_C chargé ' + u1.toFixed(4) + ' V, 2 s après E = 0 : ' + u2.toFixed(4) + ' V');
});

essayer('plusieurs diodes', () => {
  // Deux diodes en série dans le sens passant, une troisième à l'envers
  // aux bornes de la résistance
  const m = creerMoteur(circuitDe(`G 0,4 0,2 6V
W 0,2 0,0
D 0,0 2,0
D 2,0 4,0
R 4,0 4,2 1k
W 4,2 4,4
W 4,4 0,4
W 4,0 6,0
D 6,2 6,0
W 6,2 4,2`));
  jouer(m, 0.05);
  const I = (6 - 1.2) / 1002;
  const passantes = ['D1', 'D2', 'D3'].filter(id => m.etat(id).passante).join(',');
  const ok = !m.nonConvergence && ecart(m.courant('R1'), I) < 1e-6 && passantes === 'D1,D2';
  verifier('Plusieurs diodes : états trouvés sans hésitation', ok,
    'passantes ' + passantes + ', I = ' + fmtValeur(m.courant('R1'), 'A', 4) + ' (attendu ' + fmtValeur(I, 'A', 4) + ')');
});

essayer('lampe grillée', () => {
  const m = creerMoteur(circuitDe(`G 0,4 0,2 12V
W 0,2 0,0
LAMPE 0,0 2,0 6V 0,1A
W 2,0 2,4
W 2,4 0,4`));
  jouer(m, 0.05);
  const grillee = m.etat('L1').grillee && m.courant('L1') === 0;
  m.regler('G1', 'E', 6); m.remplacer('L1');
  jouer(m, 0.05);
  verifier('Lampe grillée puis remplacée', grillee && ecart(m.eclat('L1'), 1) < 1e-6,
    'grillée à 12 V : ' + grillee + ', éclat après remplacement à 6 V : ' + m.eclat('L1').toFixed(4));
});

essayer('préréglages', () => {
  const fautes = [];
  for (const cle of Object.keys(PREREGLAGES)) {
    const m = creerMoteur(prereglage(cle));
    jouer(m, 0.2);
    // circuit vide : rien à calculer (valide reste false), seulement aucune erreur
    if ((cle === 'vide' ? m.erreurs.length > 0 : !m.valide) || m.nonConvergence || m.erreurNumerique) fautes.push(cle);
  }
  verifier('Tous les préréglages se calculent', fautes.length === 0, fautes.join(', ') || Object.keys(PREREGLAGES).length + ' préréglages');
});


// ═══════════════════════════════════════════════════════════════════════
//  Édition (edition.js) : opérations de l'éditeur, sans interface
// ═══════════════════════════════════════════════════════════════════════
const courantLampe = c => { const m = creerMoteur(c); jouer(m, 0.05); return m.valide ? m.courant('L1') : NaN; };

essayer('édition', () => {
  // Circuit construit pièce par pièce : générateur, lampe, deux fils
  const c = { version: 1, verrou: false, elements: [] };
  const G = creerComposant('G', null, [2, 4], 3); G.id = idLibre(c, 'G'); c.elements.push(G);
  const L = creerComposant('LAMPE', null, [6, 2], 0); L.id = idLibre(c, 'LAMPE'); c.elements.push(L);
  ajouterFil(c, G.b, L.a, choisirCoude(c, G.b, L.a, 'h'));
  ajouterFil(c, L.b, G.a, choisirCoude(c, L.b, G.a, 'h'));
  normaliser(c);
  verifier('Circuit construit pièce par pièce', Math.abs(courantLampe(c) - 0.1) < 1e-6, 'I = ' + courantLampe(c));

  // Un fil qui part du milieu d'un fil crée un nœud de degré 3
  const w = c.elements.find(e => e.type === 'W' && e.a[1] === e.b[1] && Math.abs(e.b[0] - e.a[0]) >= 2);
  const P = [Math.min(w.a[0], w.b[0]) + 1, w.a[1]];
  const c2 = copierCircuit(c);
  ajouterFil(c2, P, [P[0], P[1] - 2], 'v');
  normaliser(c2);
  verifier('Fil depuis un fil : nœud créé', degresDesPoints(c2).get(cleDePoint(P)) === 3, 'degré ' + degresDesPoints(c2).get(cleDePoint(P)));

  // Déplacer avec Maj (les fils suivent), demi-tour : le circuit reste fermé
  // et le courant inchangé (au signe près pour le demi-tour)
  const fautes = [];
  for (const [nom, op] of [['déplacer (Maj)', x => deplacer(x, 'L1', 3, -1, true)], ['déplacer loin (Maj)', x => deplacer(x, 'L1', -1, 5, true)],
                           ['demi-tour L', x => { pivoter(x, 'L1'); pivoter(x, 'L1'); }], ['demi-tour G', x => { pivoter(x, 'G1', -1); pivoter(x, 'G1', -1); }]]) {
    const x = copierCircuit(c);
    op(x);
    const I = courantLampe(x);
    if (!(Math.abs(Math.abs(I) - 0.1) < 1e-6) || construireNetlist(x).isoles.length) fautes.push(nom + ' : I = ' + I);
  }
  verifier('Déplacer (Maj) et demi-tour gardent les connexions', fautes.length === 0, fautes.join(' ; ') || '4 cas');

  // Quart de tour, déplacement simple : le composant est détaché, les fils
  // ne bougent pas
  const fils = x => x.elements.filter(e => e.type === 'W').map(w => [cleDePoint(w.a), cleDePoint(w.b)].sort().join('-')).sort().join(' ');
  const detache = [];
  for (const [nom, op] of [['quart de tour', x => pivoter(x, 'L1')], ['déplacer', x => deplacer(x, 'L1', 3, -1)]]) {
    const x = copierCircuit(c);
    op(x);
    if (fils(x) !== fils(c) || !construireNetlist(x).isoles.includes('L1')) detache.push(nom);
  }
  verifier('Quart de tour et déplacement sans Maj : fils inchangés, dipôle détaché', detache.length === 0, detache.join(', '));

  // Chevauchement refusé, suppression d'un composant
  const autre = creerComposant('R', null, milieuDipole(L), 0);
  const c3 = copierCircuit(c);
  supprimer(c3, 'L1');
  verifier('Chevauchement détecté, suppression', chevauche(c, autre) && !c3.elements.some(e => e.id === 'L1') && c3.elements.length === c.elements.length - 1);

  // Sur chaque composant de chaque préréglage :
  // - déplacer avec Maj : les bornes restent groupées dans les mêmes nœuds
  //   (pas de court-circuit ni de raccord créé par les fils reroutés) ;
  // - demi-tour d'un dipôle : mêmes nœuds, bornes a et b échangées ;
  // - quart de tour, déplacement simple : fils inchangés.
  // Les mouvements qui posent une borne sur un point déjà occupé (raccord
  // voulu) ou que l'éditeur refuse (fil sous le corps) sont écartés.
  const partition = (c, echange) => {
    const g = new Map();
    for (const k of construireNetlist(c).composants) k.n.forEach((n, j) => {
      if (!g.has(n)) g.set(n, []);
      g.get(n).push(k.id + '.' + (k.id === echange ? 1 - j : j));
    });
    return [...g.values()].map(x => x.sort().join('+')).sort().join(' | ');
  };
  let nOps = 0;
  const changees = [];
  for (const cle of Object.keys(PREREGLAGES)) {
    const base = normaliser(centrer(prereglage(cle), 40, 30)), ref = partition(base);
    for (const el of base.elements.filter(estComposant)) {
      const attaches = base.elements.filter(w => w.type === 'W' && bornesDe(el).some(q => _egal(q, w.a) || _egal(q, w.b)));
      const occupes = new Set();
      for (const o of base.elements) {
        if (o === el || attaches.includes(o)) continue;
        for (const q of (o.type === 'W' ? [o.a, o.b].concat(pointsDuTrace(o.a, o.b)) : bornesDe(o))) occupes.add(cleDePoint(q));
      }
      // Sans Maj, les fils attachés restent : une borne posée sur eux s'y raccorde
      const occupesTous = new Set(occupes);
      for (const w of attaches) for (const q of [w.a, w.b].concat(pointsDuTrace(w.a, w.b))) occupesTous.add(cleDePoint(q));
      for (const q of bornesDe(el)) occupesTous.delete(cleDePoint(q));
      const ops = [];   // [nom, opération, attendu : 'noeuds' | 'echange' | 'fils']
      if (!el.c) ops.push(['demi-tour', c => { pivoter(c, el.id); pivoter(c, el.id); }, 'echange']);
      ops.push(['quart de tour', c => pivoter(c, el.id, 1), 'fils'], ['quart de tour -', c => pivoter(c, el.id, -1), 'fils']);
      for (const [dx, dy] of [[1, 0], [0, 1], [-2, 0], [0, -3], [3, 2], [-1, -4], [5, 0]]) {
        ops.push(['Maj ' + dx + ',' + dy, c => deplacer(c, el.id, dx, dy, true), 'noeuds']);
        ops.push([dx + ',' + dy, c => deplacer(c, el.id, dx, dy), 'fils']);
      }
      for (const [nom, op, attendu] of ops) {
        const c = copierCircuit(base); op(c);
        const nv = c.elements.find(e => e.id === el.id);
        const occ = attendu === 'noeuds' ? occupes : occupesTous;
        if (!dansGrille(nv, 40, 30) || chevauche(c, nv) || filSousCorps(c, nv) || bornesDe(nv).some(q => occ.has(cleDePoint(q)))) continue;
        nOps++;
        const bon = attendu === 'fils' ? fils(c) === fils(base)
          : partition(c, attendu === 'echange' ? el.id : null) === ref;
        if (!bon) changees.push(cle + ' ' + el.id + ' ' + nom);
      }
    }
  }
  verifier('Rotations et déplacements sur les préréglages', changees.length === 0, changees.slice(0, 5).join(', ') || nOps + ' cas');

  // Dipôle posé sur un fil : aucun morceau de fil ne reste sous lui
  const segs = x => x.elements.filter(e => e.type === 'W').map(w => [cleDePoint(w.a), cleDePoint(w.b)].sort().join('-')).sort().join(' ');
  const poser = (fil, centre) => {
    const x = { version: 1, verrou: false, elements: [{ id: 'W1', type: 'W', a: fil[0], b: fil[1] }] };
    const r = creerComposant('R', null, centre, 0); r.id = 'R1'; x.elements.push(r);
    return segs(normaliser(x));
  };
  const cas = [
    ['au milieu (inséré en série)', poser([[0, 0], [6, 0]], [3, 0]), '0,0-2,0 4,0-6,0'],
    ['à cheval sur le bout', poser([[0, 0], [4, 0]], [4, 0]), '0,0-3,0'],
    ['borne b sur le bout', poser([[0, 0], [4, 0]], [3, 0]), '0,0-2,0']
  ];
  const ratés = cas.filter(c => c[1] !== c[2]);
  verifier('Dipôle posé sur un fil : pas de fil caché dessous', ratés.length === 0,
    ratés.map(c => c[0] + ' : ' + c[1] + ' (attendu ' + c[2] + ')').join(' ; ') || cas.map(c => c[0]).join(', '));

  // Condensateur chargé au départ (« u=6V ») : relu, réécrit, et le moteur
  // part de cette tension
  const rc = lireCircuit('CIRCUIT v1\nC 2,0 2,2 1m u=6V\nR 4,0 4,2 1k\nW 2,0 4,0\nW 2,2 4,2\n');
  const texte = rc.ok ? ecrireCircuit(rc.circuit) : '';
  const mc = rc.ok ? creerMoteur(rc.circuit) : null;
  const u0 = mc ? mc.tension('C1') : NaN;
  const rc2 = lireCircuit('CIRCUIT v1\nC 2,0 2,2 1m\n');
  verifier('Condensateur chargé au départ (u=6V)', rc.ok && /u=6\s?V/.test(texte) && Math.abs(u0 - 6) < 1e-6 && rc2.ok && rc2.circuit.elements[0].u0 === 0,
    'u_C(0) = ' + u0 + ' ; ligne écrite : ' + (texte.split('\n').find(l => l.startsWith('C ')) || '?'));

  // Préréglages centrés : dans la grille de la page, rien ne change électriquement
  const horsGrille = [];
  for (const cle of Object.keys(PREREGLAGES)) {
    const x = normaliser(centrer(prereglage(cle), 40, 30));
    if (!x.elements.every(e => dansGrille(e, 40, 30))) horsGrille.push(cle);
  }
  verifier('Préréglages centrés dans la grille 40 × 30', horsGrille.length === 0, horsGrille.join(', '));
});

essayer('groupes', () => {
  // Partition des bornes des composants en nœuds (identifiants donnés)
  const noeuds = c => {
    const g = new Map();
    for (const k of construireNetlist(c).composants) k.n.forEach((n, j) => { if (!g.has(n)) g.set(n, []); g.get(n).push(k.id + '.' + j); });
    return [...g.values()].map(x => x.sort().join('+')).sort().join(' | ');
  };
  const fils = x => x.elements.filter(e => e.type === 'W').map(w => [cleDePoint(w.a), cleDePoint(w.b)].sort().join('-')).sort().join(' ');
  const dansRect = (c, x0, y0, x1, y1) => c.elements.filter(e => bornesDe(e).every(p => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1)).map(e => e.id);
  const base = normaliser(centrer(prereglage('lampes-derivation'), 20, 12));
  const tous = base.elements.map(e => e.id);
  const ref = noeuds(base);

  // Tout le circuit : déplacé (avec ou sans Maj) ou pivoté, rien ne change électriquement
  const fautes = [];
  for (const [nom, op] of [['déplacer', c => deplacerGroupe(c, tous, 2, 1)], ['déplacer (Maj)', c => deplacerGroupe(c, tous, -1, 2, true)],
                           ['pivoter', c => pivoterGroupe(c, tous, 1)], ['pivoter -', c => pivoterGroupe(c, tous, -1)]]) {
    const c = copierCircuit(base); op(c);
    if (noeuds(c) !== ref || c.elements.filter(e => e.type === 'W').length !== base.elements.filter(e => e.type === 'W').length) fautes.push(nom);
  }
  verifier('Circuit entier déplacé ou pivoté d\'un bloc : inchangé', fautes.length === 0, fautes.join(', ') || '4 cas');

  // Les deux lampes et leurs fils (cadre) : avec Maj, les fils vers le
  // générateur suivent ; sans Maj, ils restent et le groupe est arraché
  const k = cadreDe(base.elements.filter(e => e.id === 'L1' || e.id === 'L2'));
  const groupe = dansRect(base, k.x0, k.y0, k.x1, k.y1 + 2);
  const avecMaj = copierCircuit(base); deplacerGroupe(avecMaj, groupe, 3, 0, true);
  const sansMaj = copierCircuit(base); deplacerGroupe(sansMaj, groupe, 3, 0);
  const exterieur = x => fils({ elements: x.elements.filter(e => !groupe.includes(e.id)) });
  const internes = x => noeuds({ elements: x.elements.filter(e => groupe.includes(e.id)) });
  verifier('Groupe déplacé avec ou sans Maj', noeuds(avecMaj) === ref && exterieur(sansMaj) === exterieur(base) && internes(sansMaj) === internes(base) && noeuds(sansMaj) !== ref,
    groupe.length + ' éléments dans le cadre');

  // Copier-coller : nouveaux identifiants, même structure ; quatre quarts de tour = identité
  const m = extraireMorceau(base, tous);
  const c = copierCircuit(base);
  const colles = collerMorceau(c, m, [10, 0]);
  const nComp = x => x.elements.filter(estComposant).length;
  const idsUniques = new Set(c.elements.map(e => e.id)).size === c.elements.length;
  const copie = noeuds({ elements: c.elements.filter(e => colles.includes(e.id)) });
  const renomme = ref.replace(/L1/g, 'L3').replace(/L2/g, 'L4').replace(/G1/g, 'G2');
  const m4 = tournerMorceau(tournerMorceau(tournerMorceau(tournerMorceau(m, 1), 1), -1), -1);
  verifier('Copier-coller d\'un circuit', nComp(c) === 2 * nComp(base) && idsUniques && copie === renomme.split(' | ').sort().join(' | ')
    && JSON.stringify(m4) === JSON.stringify(m), 'collés : ' + colles.filter(id => !id.startsWith('W')).join(', '));
});

essayer('noms des nœuds', () => {
  // Signature : lignes NOEUD lues et réécrites, dans les deux formes
  const texte = 'CIRCUIT v1\nG 0,4 0,2 6V\nW 0,2 4,2\nLAMPE 4,2 4,4 6V 100mA\nW 4,4 0,4\nNOEUD A 0,2\nNOEUD B 4,2\nNOEUD C 2,4\n';
  const r1 = lireCircuit(texte);
  const lisible = r1.ok ? ecrireCircuit(r1.circuit) : '';
  const compacte = r1.ok ? ecrireCircuit(r1.circuit, true) : '';
  const r2 = lireCircuit(lisible), r3 = lireCircuit(compacte);
  const noms = x => x && x.ok ? x.circuit.noeuds.map(n => n.nom + '@' + n.p.join(',')).join(' ') : '?';
  // texte écrit avec POINT (NOEUD, ancien mot, lu ci-dessus)
  const rP = lireCircuit(texte.replace(/NOEUD/g, 'POINT'));
  verifier('Signature : noms de nœuds lus et réécrits', r1.ok && noms(r2) === noms(r1) && noms(r3) === noms(r1) && noms(rP) === noms(r1)
    && /N=A,0,2/.test(compacte) && /^POINT  A 0,2$/m.test(lisible) && !/NOEUD/.test(lisible),
    noms(r1) + ' ; compacte : ' + compacte.split(';').filter(x => x.startsWith('N=')).join(';'));

  // Erreurs : nom illisible, nom en double, point déjà nommé, point hors du circuit
  const erreurs = ['NOEUD 1A 0,2', 'NOEUD A 0,2\nNOEUD A 4,2', 'NOEUD A 0,2\nNOEUD B 0,2', 'NOEUD A 3,3']
    .map(l => lireCircuit('CIRCUIT v1\nG 0,4 0,2 6V\nW 0,2 4,2\n' + l));
  verifier('Signature : noms de nœuds refusés', erreurs.every(x => !x.ok), erreurs.map(x => x.erreurs[0]).join(' | '));

  // Nœud électrique : A (borne du générateur) et B (borne de la lampe) sont
  // reliés par le fil du haut ; C est sur l'autre nœud
  const c = r1.circuit;
  const memeAB = nomsDuNoeud(c, [0, 2]).map(n => n.nom).sort().join(',');
  const eqC = equipotentielle(c, [2, 4]);
  verifier('Nœud électrique d\'un point', memeAB === 'A,B' && eqC.fils.size === 1 && !eqC.points.has('0,2'), 'nœud de A : ' + memeAB);

  // Déplacer : le nom posé sur un fil qui ne bouge pas reste ; celui posé
  // sur un fil du groupe le suit ; un fil supprimé emporte son nom
  const x = copierCircuit(c);
  const wBas = x.elements.find(e => e.type === 'W' && e.a[1] === 4 && e.b[1] === 4);
  deplacerGroupe(x, ['L1', wBas.id], 2, 0);   // groupe : la lampe et le fil du bas (C dessus)
  const ou = n => { const m = x.noeuds.find(k => k.nom === n); return m ? m.p.join(',') : 'aucun'; };
  const y = copierCircuit(c);
  supprimer(y, y.elements.find(e => e.type === 'W' && e.a[1] === 4 && e.b[1] === 4).id);   // C était au milieu
  verifier('Noms qui suivent un déplacement, noms supprimés', ou('A') === '0,2' && ou('C') === '4,4' && y.noeuds.map(n => n.nom).join(',') === 'A,B',
    'A ' + ou('A') + ', B ' + ou('B') + ', C ' + ou('C') + ' ; après suppression du fil du bas : ' + y.noeuds.map(n => n.nom).join(','));

  // Copier-coller : noms recopiés, renommés s'ils sont pris
  const z = copierCircuit(c);
  const m = extraireMorceau(z, z.elements.map(e => e.id));
  collerMorceau(z, m, [8, 3]);
  const tousNoms = z.noeuds.map(n => n.nom).sort().join(',');
  verifier('Copier-coller : noms renommés', tousNoms === 'A,B,C,D,E,F', tousNoms);

  // Nommer : nom libre, refus d'un nom pris, effacement
  const w = copierCircuit(c);
  const e1 = nommerPoint(w, [4, 4], 'B'), e2 = nommerPoint(w, [4, 4], 'D'), e3 = nommerPoint(w, [0, 2], '');
  verifier('Nommer, renommer, effacer', e1 && !e2 && !e3 && nomDuPoint(w, [4, 4]) === 'D' && nomDuPoint(w, [0, 2]) === null && nomLibre(w) === 'A',
    'refus : ' + e1);
});

essayer('titre du circuit', () => {
  const base = 'CIRCUIT v1\nG 0,4 0,2 6V\nW 0,2 0,0\n';
  const t = "Charge d'un condensateur ; 50 % chargé";
  const r1 = lireCircuit('CIRCUIT v1\nTITRE  ' + t + '\nG 0,4 0,2 6V\nW 0,2 0,0');
  const lisible = r1.ok ? ecrireCircuit(r1.circuit) : '', compacte = r1.ok ? ecrireCircuit(r1.circuit, true) : '';
  const r2 = lireCircuit(lisible), r3 = lireCircuit(compacte), r4 = lireCircuit(decodeURIComponent(encodeURI(compacte)));
  verifier('Signature : titre lu et réécrit (lisible, compacte, lien)',
    r1.ok && r1.circuit.titre === t && r2.ok && r2.circuit.titre === t && r3.ok && r3.circuit.titre === t && r4.ok && r4.circuit.titre === t && /^CIRCUIT v1\nTITRE  /.test(lisible),
    compacte.split(';').slice(0, 2).join(';'));
  const erreurs = ['TITRE', 'TITRE ' + 'x'.repeat(61), 'TITRE A\nTITRE B'].map(l => lireCircuit(base + l));
  const sansTitre = lireCircuit(base);
  verifier('Signature : titres refusés, titre facultatif', erreurs.every(x => !x.ok) && sansTitre.ok && !sansTitre.circuit.titre && !/TITRE/.test(ecrireCircuit(sansTitre.circuit)),
    erreurs.map(x => x.erreurs[0]).join(' | '));
  verifier('Titre écrivable', titreValide('  Lampe # 2\n  et  K ') === 'Lampe 2 et K' && titreValide('x'.repeat(80)).length === 60, titreValide('  Lampe # 2\n  et  K '));
});

essayer('courant dans les fils', () => {
  // Loi des nœuds en chaque point : courants des fils + courants des bornes = 0
  const bilan = cle => {
    // circuit normalisé, comme dans l'éditeur (fils coupés à chaque jonction)
    const c = prereglage(cle);
    normaliser(c);
    for (const K of c.elements.filter(e => e.type === 'K' && !e.c)) K.ferme = true;
    const m = creerMoteur(c);
    jouer(m, 0.5);
    const courantDe = el => {
      const I = m.courant(el.id);
      if (!isFinite(I)) return null;
      return el.type === 'K' && el.c ? { de: el.c, vers: el.position === 2 ? el.p2 : el.p1, I } : { de: el.a, vers: el.b, I };
    };
    const If = courantsDesFils(m.circuit, courantDe);
    const somme = new Map(), ajout = (p, I) => { const k = cleDePoint(p); somme.set(k, (somme.get(k) || 0) + I); };
    for (const el of m.circuit.elements) {
      if (el.type === 'W') { ajout(el.a, -If.get(el.id)); ajout(el.b, If.get(el.id)); continue; }
      const r = courantDe(el);
      if (r) { ajout(r.de, -r.I); ajout(r.vers, r.I); }
    }
    return Math.max(...[...somme.values()].map(Math.abs));
  };
  const cles = Object.keys(PREREGLAGES), ecarts = cles.map(bilan);
  verifier('Courant des fils : loi des nœuds en chaque point, tous les préréglages', ecarts.every(e => e < 1e-8), 'écart max ' + Math.max(...ecarts).toExponential(1));
  // Deux fils en parallèle (boucle de fils) : courant porté par l'un, l'autre à 0, rien d'indéterminé
  const r = lireCircuit('CIRCUIT v1\nG 0,2 0,0 6V\nR 4,0 4,2 100\nW 0,0 4,0\nW 0,2 2,2\nW 2,2 4,2\nW 0,2 0,4\nW 0,4 4,4\nW 4,4 4,2');
  const m = creerMoteur(r.circuit); jouer(m, 0.1);
  const If = courantsDesFils(m.circuit, el => ({ de: el.a, vers: el.b, I: m.courant(el.id) }));
  const vals = [...If.values()];
  verifier('Courant des fils : boucle de fils sans valeur indéterminée', r.ok && vals.every(isFinite) && vals.some(v => Math.abs(Math.abs(v) - 0.06) < 1e-9), vals.map(v => v.toFixed(3)).join(' '));
});

essayer('moteur-fusible', () => {
  // Moteur 6 V – 0,2 A sous 6 V : 5·In au démarrage, In et 1,5 tour/s en régime, 5·In bloqué
  let m = creerMoteur(lireCircuit('CIRCUIT v1\nG 0,2 0,0 6V\nW 0,0 4,0\nMOTEUR 4,0 4,2 6V 0,2A\nW 4,2 0,2').circuit);
  const M = 'M1', i0 = m.courant(M);
  jouer(m, 3);
  verifier('Moteur : démarrage à 5·In, puis In et vitesse nominale', Math.abs(i0 - 1) < 0.01 && Math.abs(m.courant(M) - 0.2) < 0.005 && Math.abs(m.rotation(M).vitesse - 1.5) < 0.02,
    i0.toFixed(3) + ' A → ' + m.courant(M).toFixed(3) + ' A, ' + m.rotation(M).vitesse.toFixed(3) + ' tr/s');
  m.bloquer(M, true); jouer(m, 0.2);
  verifier('Moteur bloqué : 5·In, à l\'arrêt', Math.abs(m.courant(M) - 1) < 0.01 && m.rotation(M).vitesse === 0);
  m = creerMoteur(lireCircuit('CIRCUIT v1\nG 0,2 0,0 6V\nR 0,0 2,0 200\nW 2,0 4,0\nMOTEUR 4,0 4,2 6V 0,2A\nW 4,2 0,2').circuit);
  jouer(m, 1);
  verifier('Moteur : courant trop faible, il ne démarre pas', m.rotation(M).vitesse === 0 && m.courant(M) > 0.02);
  // Fusible 0,5 A : tient à 0,45 A, fond à 0,6 A, s'ouvre
  const fus = I => { const f = creerMoteur(lireCircuit('CIRCUIT v1\nG 0,2 0,0 6V\nFUSIBLE 0,0 2,0 0,5A\nW 2,0 4,0\nR 4,0 4,2 ' + (6 / I) + '\nW 4,2 0,2').circuit); jouer(f, 1); return f; };
  const f1 = fus(0.45), f2 = fus(0.6);
  verifier('Fusible : tient sous son calibre, fond au-delà et ouvre le circuit', !f1.etat('F1').grillee && f2.etat('F1').grillee && f2.courant('F1') === 0 && Math.abs(f2.tension('F1') - 6) < 1e-3);
});

essayer('performance', () => {
  const m = creerMoteur(prereglage('charge-decharge'));
  const t0 = performance.now();
  jouer(m, 10);
  const ms = performance.now() - t0;
  verifier('Performance (10 s de temps réel, indicatif)', ms < 500, ms.toFixed(1) + ' ms pour ' + m.nbPas + ' pas');
});


// ═══════════════════════════════════════════════════════════════════════
//  Affichage
// ═══════════════════════════════════════════════════════════════════════
const nOk = resultats.filter(r => r.ok).length;
const lignes = resultats.map(r => (r.ok ? '✅ ' : '❌ ') + r.nom + (r.detail ? '\n     ' + r.detail : ''));
if (window.__errs.length) lignes.push('\nErreurs JS :\n' + window.__errs.join('\n'));
document.getElementById('diag').textContent = 'RÉSULTAT ' + nOk + ' / ' + resultats.length + '\n\n' + lignes.join('\n');

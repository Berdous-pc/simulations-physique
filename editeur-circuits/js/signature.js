// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  signature.js — Import / export d'un circuit en texte (socle commun des
//  pages de circuits ; chargé après netlist.js). Généralisé à partir de
//  circuits/js/signature.js : la lecture des valeurs de chaque type est
//  dans catalogue.js, la page choisit ses types et ses lignes propres.
//
//  Forme lisible (une ligne par élément) :
//    CIRCUIT v1
//    TITRE  Charge d'un condensateur   (nom du circuit, facultatif)
//    # commentaire
//    PILE   0,4 0,2  4,5V r=1,5
//    K      0,2 0,0  ouvert
//    LAMPE  0,0 2,0  6V 0,1A retourne   (retourne, facultatif : en vue Montage,
//                                        dessin à droite du sens a → b)
//    W      2,0 2,4
//    POINT  A 2,0           (nom d'un point du circuit, cf. edition.js ;
//                            NOEUD, ancien mot, toujours lu)
//    VUE    montage         (style d'affichage, facultatif : schema par défaut)
//    VERROU
//
//  Forme compacte (une ligne, ASCII, pour un lien) :
//    v1;T=Charge d'un condensateur;PILE0,4,0,2,4.5,r=1.5;K0,2,0,0,ouvert;LAMPE0,0,2,0,6,0.1;W2,0,2,4;N=A,2,0;VUE=montage
//    (dans le titre, « ; » s'écrit %3B et « % » s'écrit %25)
//
//  Le texte lu est NON FIABLE : contrôle ligne par ligne, aucune évaluation
//  de code, tout ou rien (un circuit invalide ne remplace jamais le
//  circuit affiché).
//
//  Options d'une page (lireSignature et ecrireSignature) :
//    types        : mots-clés acceptés (défaut : tout le catalogue)
//    formesGBF    : formes permises au générateur (défaut : toutes)
//    maxComposants, maxFils, grilleX, grilleY : limites
//    ligneSpeciale(mot, jetons, ligne, circuit) : lignes propres à la page
//      (ex. DISPOSITION, sondes de la page RLC) ; renvoie null si la ligne
//      n'est pas pour elle, sinon '' (lue) ou un message d'erreur
//    itemCompact(item) : forme compacte → ligne lisible, ou null
//    lignesFin(circuit, compacte) : lignes propres écrites à la fin
// ═══════════════════════════════════════════════════════════════════════

const SIGNATURE = {
  VERSION: 1,
  MAX_COMPOSANTS: 60,
  MAX_FILS: 200,
  TITRE_MAX: 60,       // caractères du nom du circuit (ligne TITRE)
  GRILLE_X: 40,
  GRILLE_Y: 30
};

const RE_POINT = /^(-?\d+),(-?\d+)$/;

function _optionsSignature(options) {
  return Object.assign({
    types: Object.keys(CATALOGUE),
    formesGBF: null,
    maxComposants: SIGNATURE.MAX_COMPOSANTS,
    maxFils: SIGNATURE.MAX_FILS,
    grilleX: SIGNATURE.GRILLE_X,
    grilleY: SIGNATURE.GRILLE_Y,
    ligneSpeciale: null,
    itemCompact: null,
    lignesFin: null
  }, options || {});
}

// Nombre de points d'une ligne : 1 (masse), 3 (inverseur : trois points
// avant la position), 2 sinon
function _nombreDePoints(entree, champsApres) {
  if (entree.geometrie === 'point') return 1;
  if (entree.geometrie === 'interrupteur' && RE_POINT.test(champsApres[2] || '')) return 3;
  return 2;
}


// ═══════════════════════════════════════════════════════════════════════
//  Lecture
// ═══════════════════════════════════════════════════════════════════════

// Forme compacte → lignes de la forme lisible (même analyse ensuite)
function _compacteVersLignes(texte, opt) {
  const items = texte.split(';').map(s => s.trim()).filter(s => s !== '');
  const lignes = [];
  items.forEach((item, i) => {
    const no = i + 1;
    let t = null;
    if (i === 0 && /^v\d+$/i.test(item)) t = 'CIRCUIT ' + item;
    else if (/^T=/i.test(item)) t = 'TITRE ' + item.slice(2).replace(/%3B/gi, ';').replace(/%25/g, '%');
    else if (item.toUpperCase() === 'VERROU') t = 'VERROU';
    else if (/^VUE=/i.test(item)) t = 'VUE ' + item.slice(4);
    else if (/^N=/i.test(item)) { const c = item.slice(2).split(','); t = 'NOEUD ' + c[0] + ' ' + c.slice(1).join(','); }
    else if (opt.itemCompact) t = opt.itemCompact(item);
    if (t === null) {
      const m = /^([A-Za-z]+)(.*)$/.exec(item);
      const entree = m && CATALOGUE[m[1].toUpperCase()];
      if (!entree) t = item;
      else {
        const champs = m[2].split(',');
        // Reconstitue « x,y » : pour l'inverseur, 3 points si 7 champs
        const nPts = entree.geometrie === 'point' ? 1
          : (entree.geometrie === 'interrupteur' && champs.length >= 7 ? 3 : 2);
        const pts = [];
        for (let p = 0; p < nPts; p++) pts.push(champs[2 * p] + ',' + champs[2 * p + 1]);
        t = [m[1]].concat(pts, champs.slice(2 * nPts)).join(' ');
      }
    }
    lignes.push({ no, texte: t });
  });
  return lignes;
}

// Lit une signature (lisible ou compacte).
// → { ok, circuit, erreurs: [texte] }
function lireSignature(texte, options) {
  const opt = _optionsSignature(options);
  const erreurs = [];
  const brut = String(texte == null ? '' : texte).trim();
  const compacte = /^v\d+\s*(;|$)/i.test(brut) && !/\n/.test(brut);
  const lignes = compacte
    ? _compacteVersLignes(brut, opt)
    : brut.split(/\r?\n/).map((l, i) => ({ no: i + 1, texte: l.replace(/#.*$/, '').trim() }));
  const lieu = no => (compacte ? trad('élément') + ' ' : trad('ligne') + ' ') + no;

  const circuit = { version: SIGNATURE.VERSION, verrou: false, elements: [], noeuds: [] };
  const ligneDuNom = new Map();   // nom → numéro de ligne (pour les erreurs)
  const compteurs = {};
  const nouvelId = prefixe => { compteurs[prefixe] = (compteurs[prefixe] || 0) + 1; return prefixe + compteurs[prefixe]; };
  let enTete = false;

  for (const { no, texte: ligne } of lignes) {
    if (ligne === '') continue;
    const jetons = ligne.split(/\s+/);
    const mot = jetons[0].toUpperCase();
    const err = msg => erreurs.push(lieu(no) + ' : ' + msg);

    // ── En-tête ──
    if (!enTete) {
      if (mot !== 'CIRCUIT' || !/^v\d+$/i.test(jetons[1] || '')) {
        err(trad('la signature doit commencer par « CIRCUIT v1 »'));
        break;
      }
      const v = parseInt(jetons[1].slice(1), 10);
      if (v > SIGNATURE.VERSION) {
        erreurs.push(trad('circuit créé par une version plus récente de la page (v{a})', { a: v }));
        break;
      }
      enTete = true;
      continue;
    }

    if (mot === 'VERROU') { circuit.verrou = true; continue; }
    // Style d'affichage : schéma (par défaut) ou montage
    if (mot === 'VUE') {
      const vue = (jetons[1] || '').toLowerCase().replace('é', 'e');
      if (jetons.length !== 2 || (vue !== 'schema' && vue !== 'montage')) { err(trad('attendu : VUE schema ou VUE montage')); continue; }
      circuit.vue = vue;
      continue;
    }
    if (mot === 'TITRE') {
      const titre = ligne.slice(jetons[0].length).trim();
      if (!titre) { err(trad('attendu : TITRE puis le nom du circuit')); continue; }
      if (titre.length > SIGNATURE.TITRE_MAX) { err(trad('titre trop long ({a} caractères, au plus {b})', { a: titre.length, b: SIGNATURE.TITRE_MAX })); continue; }
      if (circuit.titre) { err(trad('titre déjà donné')); continue; }
      circuit.titre = titre;
      continue;
    }
    // Nom d'un point (NOEUD : ancien mot, gardé pour les fichiers et liens
    // déjà partagés ; un nœud, au sens du programme, est un embranchement)
    if (mot === 'POINT' || mot === 'NOEUD') {
      const m = jetons.length === 3 ? RE_POINT.exec(jetons[2]) : null;
      if (!m) { err(trad('attendu : POINT, le nom puis le point (ex. « POINT A 4,2 »)')); continue; }
      const nom = jetons[1], p = [parseInt(m[1], 10), parseInt(m[2], 10)];
      if (!RE_NOM_NOEUD.test(nom)) { err(trad('nom de point « {a} » : une lettre, puis au plus deux lettres ou chiffres (ex. A, B1, A\')', { a: nom })); continue; }
      if (p[0] < 0 || p[1] < 0 || p[0] > opt.grilleX || p[1] > opt.grilleY) { err(trad('point « {a} » hors de la grille', { a: jetons[2] })); continue; }
      if (circuit.noeuds.some(n => n.nom === nom)) { err(trad('nom de point « {a} » déjà donné', { a: nom })); continue; }
      if (circuit.noeuds.some(n => n.p[0] === p[0] && n.p[1] === p[1])) { err(trad('point « {a} » déjà nommé', { a: jetons[2] })); continue; }
      circuit.noeuds.push({ nom, p });
      ligneDuNom.set(nom, no);
      continue;
    }
    if (opt.ligneSpeciale) {
      const r = opt.ligneSpeciale(mot, jetons, ligne, circuit);
      if (r !== null && r !== undefined) { if (r) err(r); continue; }
    }

    const entree = CATALOGUE[mot];
    if (!entree) { err(trad('type inconnu « {a} »', { a: jetons[0] })); continue; }
    if (!opt.types.includes(mot)) { err(trad('composant « {a} » non disponible sur cette page', { a: entree.nom })); continue; }

    // ── Points ──
    const nPts = _nombreDePoints(entree, jetons.slice(1));
    const pts = [];
    let ptsOk = true;
    for (let p = 0; p < nPts; p++) {
      const m = RE_POINT.exec(jetons[1 + p] || '');
      if (!m) { err(trad('point {a} illisible (attendu « x,y »)', { a: p + 1 })); ptsOk = false; break; }
      const x = parseInt(m[1], 10), y = parseInt(m[2], 10);
      if (x < 0 || y < 0 || x > opt.grilleX || y > opt.grilleY) {
        err(trad('point « {a} » hors de la grille (0 à {b}, 0 à {c})', { a: jetons[1 + p], b: opt.grilleX, c: opt.grilleY }));
        ptsOk = false; break;
      }
      pts.push([x, y]);
    }
    if (!ptsOk) continue;
    const args = jetons.slice(1 + nPts);

    // ── Géométrie ──
    const aligne = (a, b) => a[0] === b[0] || a[1] === b[1];
    const longueur = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    const el = { id: null, type: mot };
    if (entree.geometrie === 'fil') {
      if (!aligne(pts[0], pts[1]) || longueur(pts[0], pts[1]) < 1) { err(trad('un fil doit être horizontal ou vertical, de longueur 1 au moins')); continue; }
      el.a = pts[0]; el.b = pts[1];
    } else if (entree.geometrie === 'point') {
      el.p = pts[0];
    } else if (nPts === 3) {
      const [c, p1, p2] = pts.map(cleDePoint);
      if (c === p1 || c === p2 || p1 === p2) { err(trad('les trois bornes d\'un inverseur doivent être distinctes')); continue; }
      el.c = pts[0]; el.p1 = pts[1]; el.p2 = pts[2];
    } else {
      if (!aligne(pts[0], pts[1]) || longueur(pts[0], pts[1]) !== 2) { err(trad('un composant occupe 2 pas de grille, horizontalement ou verticalement')); continue; }
      el.a = pts[0]; el.b = pts[1];
    }

    // ── Vue Montage : dessin à droite du sens a → b (dipôle seulement) ──
    const iRet = args.findIndex(a => a.toLowerCase() === 'retourne');
    if (iRet >= 0) {
      if (!el.a || el.type === 'W') { err(trad('« retourne » ne s\'applique qu\'à un dipôle')); continue; }
      el.retourne = true;
      args.splice(iRet, 1);
    }

    // ── Valeurs (propres à chaque type, cf. catalogue.js) ──
    const nommes = {}, positionnels = [];
    for (const a of args) {
      const m = /^([a-zA-Z])=(.*)$/.exec(a);
      if (m) nommes[m[1].toLowerCase()] = m[2]; else positionnels.push(a);
    }
    let echec = false;
    const ctx = {
      args, pos: positionnels, nom: nommes, options: opt,
      err: msg => { echec = true; err(msg); },
      lire: (t, cle, nomGrandeur) => {
        const r = lireValeur(t, BORNES_VALEURS[cle]);
        if (!r.ok) { echec = true; err((nomGrandeur || 'valeur') + ' : ' + r.erreur); return null; }
        return r.valeur;
      },
      attendre: (n, aide) => {
        if (positionnels.length !== n) { echec = true; err(trad('attendu : {a}', { a: aide })); return false; }
        return true;
      }
    };
    const ok = entree.lire(ctx, el);
    if (!ok || echec) continue;
    el.id = nouvelId(entree.prefixe);
    circuit.elements.push(el);
  }

  if (!enTete && erreurs.length === 0) erreurs.push(trad('signature vide'));

  // ── Noms de nœuds : chacun sur un fil ou une borne ──
  for (const n of circuit.noeuds) {
    const egal = q => q[0] === n.p[0] && q[1] === n.p[1];
    const sur = circuit.elements.some(el => bornesDe(el).some(egal)
      || (el.type === 'W' && pointsDuTrace(el.a, el.b).some(egal)));
    if (!sur) erreurs.push(trad('{a} : le point « {b} » ({c}) n\'est sur aucun fil ni aucune borne', { a: lieu(ligneDuNom.get(n.nom)), b: n.nom, c: n.p.join(',') }));
  }

  // ── Limites ──
  const nComp = circuit.elements.filter(e => e.type !== 'W' && e.type !== 'M').length;
  const nFils = circuit.elements.filter(e => e.type === 'W').length;
  if (nComp > opt.maxComposants) erreurs.push(trad('trop de composants ({a}, maximum {b})', { a: nComp, b: opt.maxComposants }));
  if (nFils > opt.maxFils) erreurs.push(trad('trop de fils ({a}, maximum {b})', { a: nFils, b: opt.maxFils }));
  if (circuit.elements.filter(e => e.type === 'M').length > 1) erreurs.push(trad('une seule masse par circuit'));

  return { ok: erreurs.length === 0, circuit: erreurs.length === 0 ? circuit : null, erreurs };
}


// ═══════════════════════════════════════════════════════════════════════
//  Écriture
//  options.compacte : forme sur une ligne (valeurs exactes, sans unité)
// ═══════════════════════════════════════════════════════════════════════
function ecrireSignature(circuit, options) {
  const opt = Object.assign(_optionsSignature(options), { compacte: false }, options || {});
  const pt = p => p[0] + ',' + p[1];
  const v = opt.compacte
    ? x => String(x)                                         // exact, ASCII
    : (x, unite) => fmtValeurSignature(x) + (unite && unite !== 'Ω' ? unite : '');
  const items = [];
  for (const el of circuit.elements) {
    const entree = CATALOGUE[el.type];
    if (!entree) continue;
    items.push({ type: el.type, champs: bornesDe(el).map(pt).concat(entree.ecrire(el, v, opt), el.retourne ? ['retourne'] : []) });
  }
  const fin = opt.lignesFin ? opt.lignesFin(circuit, opt.compacte) : [];
  const noms = circuit.noeuds || [];
  const titre = titreValide(circuit.titre);

  if (opt.compacte) {
    const parties = ['v' + SIGNATURE.VERSION];
    if (titre) parties.push('T=' + titre.replace(/%/g, '%25').replace(/;/g, '%3B'));
    for (const it of items) parties.push(it.type + it.champs.join(','));
    for (const n of noms) parties.push('N=' + n.nom + ',' + pt(n.p));
    if (circuit.vue === 'montage') parties.push('VUE=montage');
    if (circuit.verrou) parties.push('VERROU');
    return parties.concat(fin).join(';');
  }
  const lignes = ['CIRCUIT v' + SIGNATURE.VERSION];
  if (titre) lignes.push('TITRE  ' + titre);
  for (const it of items) lignes.push(it.type.padEnd(6) + ' ' + it.champs.join(' '));
  for (const n of noms) lignes.push('POINT  ' + n.nom + ' ' + pt(n.p));
  if (circuit.vue === 'montage') lignes.push('VUE    montage');
  if (circuit.verrou) lignes.push('VERROU');
  return lignes.concat(fin).join('\n');
}

// Nom de circuit écrivable : sur une ligne, sans « # » (début d'un
// commentaire), espaces resserrés, au plus TITRE_MAX caractères ; '' si vide
function titreValide(t) {
  return String(t || '').replace(/[#\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, SIGNATURE.TITRE_MAX).trim();
}

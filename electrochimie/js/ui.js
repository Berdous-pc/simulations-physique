// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

// ══════════════════════════════════════════════════════════════════════
//  ui.js — Onglets, panneau, équations, boucle d'animation
//  Chargé en DERNIER. Dépend de sim.js, becher.js et loupe.js.
// ══════════════════════════════════════════════════════════════════════

'use strict';

var ONGLETS = ['oxydoreduction', 'pile-electrolyse'];

var canvas = document.getElementById('sim-canvas');
var ctx = canvas.getContext('2d');
var _cw = 0, _ch = 0;            // taille du canvas en px CSS

// ══════════════════════════════════════════════════════════════════════
//  Onglets principaux (deep-linking #oxydoreduction / #pile-electrolyse)
// ══════════════════════════════════════════════════════════════════════

function setMainTab(tab) {
  if (ONGLETS.indexOf(tab) === -1) tab = 'oxydoreduction';
  sim.onglet = tab;
  ONGLETS.forEach(function (t) {
    var sec = document.getElementById('section-' + t);
    var btn = document.getElementById('tab-' + t);
    if (sec) sec.style.display = (t === tab) ? '' : 'none';
    if (btn) btn.classList.toggle('active', t === tab);
  });
  resize();
  // Le bloc des équations est commun aux deux onglets : on le reconstruit
  if (tab === 'oxydoreduction') majEquations(); else majEquationsPile(true);
  _majVisibiliteEquations();
  sim.needsRedraw = true;
  // replaceState : un rechargement reste sur l'onglet affiché, sans empiler
  // d'entrées d'historique (cf. CONTEXTE_PROJET.md §9)
  history.replaceState(null, '', location.pathname + '#' + tab);
}

// ══════════════════════════════════════════════════════════════════════
//  Panneau — onglet Oxydoréduction
// ══════════════════════════════════════════════════════════════════════

function _majuscule(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function _remplirListes() {
  var selM = document.getElementById('sel-metal');
  var selS = document.getElementById('sel-solution');
  ORDRE_METAUX.forEach(function (sym) {
    var M = METAUX[sym];
    var o = document.createElement('option');
    o.value = sym;
    o.textContent = _majuscule(M.nom) + ' (' + sym + ')';
    selM.appendChild(o);
  });
  // Solutions groupées (ions métalliques, autres oxydants) : titres en gras
  GROUPES_SOLUTIONS.forEach(function (g) {
    var og = document.createElement('optgroup');
    og.label = g.titre;
    g.cles.forEach(function (sym) {
      var o2 = document.createElement('option');
      o2.value = sym;
      o2.textContent = _majuscule(oxydant(sym).nomSolution) + ' (' + ionTexte(sym) + ')';
      og.appendChild(o2);
    });
    selS.appendChild(og);
  });
  selM.value = sim.metal;
  selS.value = sim.solution;
}

// En gras dans la liste des solutions : celles qui réagissent avec la lame choisie
function _majSolutionsGras() {
  var selS = document.getElementById('sel-solution');
  Array.prototype.forEach.call(selS.options, function (o) {
    o.style.fontWeight = reactionPossible(sim.metal, o.value) ? 'bold' : 'normal';
  });
}

function onSelectMetal(v) {
  sim.metal = v;
  resetRedox();
}
function onSelectSolution(v) {
  sim.solution = v;
  resetRedox();
}

// RAZ : lame neuve dans son support, solution fraîche
function resetRedox() {
  _majSolutionsGras();
  resetBecher();
  resetLoupe();
  var S = oxydant(sim.solution);
  document.getElementById('lbl-solution-ions').innerHTML = S.anion
    ? trad('Ions {a} et {b} (spectateurs)', { a: ionHTML(sim.solution), b: anionHTML(S.anion) })
    : trad('Molécules {a} dissoutes dans l’eau', { a: ionHTML(sim.solution) });
  majEquations();
  sim.needsRedraw = true;
}

function togglePlonger() {
  if (lame.cible === 'becher') retirerLame(); else plongerLame();
}

// Appelée par becher.js à chaque changement de destination de la lame
function majBoutonPlonger() {
  var btn = document.getElementById('btn-plonger');
  if (!btn) return;
  btn.textContent = lame.cible === 'becher' ? trad('⬆ Retirer la lame') : trad('⬇ Plonger la lame');
}

// ── Pause / vitesse (communes aux deux onglets) ───────────────────────
function togglePause() {
  sim.paused = !sim.paused;
  ['btn-playpause', 'btn-playpause-pile'].forEach(function (id) {
    var btn = document.getElementById(id);
    btn.textContent = sim.paused ? trad('▶ Reprendre') : trad('⏸ Pause');
    btn.className   = 'btn ' + (sim.paused ? 'btn-play' : 'btn-pause');
  });
}

// Étiquettes et nom d'état repris de ondes/ et pression/ ; pas de cran ×0,25,
// un cran ×2 pour laisser la transformation avancer plus vite
var SPEED_STEPS = [0.10, 0.50, 1.00, 2.00];

function onSliderSpeed(val) {
  sim.speedFactor = SPEED_STEPS[parseInt(val, 10)];
  var txt = sim.speedFactor.toFixed(2).replace('.', I18n.virgule);
  document.getElementById('lbl-speed').textContent = txt;
  document.getElementById('lbl-speed-pile').textContent = txt;
  document.getElementById('sl-speed').value = val;
  document.getElementById('sl-speed-pile').value = val;
}

// ── Options ───────────────────────────────────────────────────────────
function _basculer(id, cle) {
  sim[cle] = !sim[cle];
  var btn = document.getElementById(id);
  btn.classList.toggle('active', sim[cle]);
  btn.setAttribute('aria-pressed', String(sim[cle]));
  sim.needsRedraw = true;
}

function toggleEquations() {
  _basculer('btn-equations', 'showEquations');
  document.getElementById('btn-equations').textContent =
    sim.showEquations ? trad('Masquer les équations') : trad('Afficher les équations');
  _majVisibiliteEquations();
}
function toggleElectrons()   { _basculer('btn-electrons', 'showElectrons'); }
function toggleSpectateurs() { _basculer('btn-spectateurs', 'showSpectateurs'); }
function toggleTemoin()      { _basculer('btn-temoin', 'showTemoin'); }

function _majVisibiliteEquations() {
  var vis = sim.onglet === 'oxydoreduction' ? sim.showEquations : pile.showEquations;
  document.getElementById('equations').style.display = vis ? '' : 'none';
  // La zone du canvas change de hauteur : le ResizeObserver s'en charge.
}

// ══════════════════════════════════════════════════════════════════════
//  Équations (couples, demi-équations, équation de la réaction)
//  Conventions du programme : demi-équation écrite avec « = », équation
//  de la réaction avec « → », états physiques précisés.
// ══════════════════════════════════════════════════════════════════════

function _etat(e) { return '<span class="eq-etat">(' + e + ')</span>'; }
function _coef(n) { return n > 1 ? n + '&nbsp;' : ''; }
function _electrons(n) { return (n > 1 ? n + '&nbsp;' : '') + 'e<sup>−</sup>'; }

function majEquations() {
  if (sim.onglet !== 'oxydoreduction') return;      // bloc occupé par l'onglet Pile
  var X = sim.metal, Y = sim.solution;
  var MX = METAUX[X], MY = oxydant(Y);
  var html;

  if (formeReduite(Y) !== 'depot') html = _equationsAutreOxydant(X, Y);
  else if (reactionPossible(X, Y)) {
    var st = stoechiometrie(X, Y);
    var mult = function (n) { return n > 1 ? '<td class="eq-mult">× ' + n + '</td>' : '<td></td>'; };
    html =
      '<table class="eq-table">' +
      '<tr><td class="eq-lbl">' + trad('Couples') + '</td><td class="eq-val">' +
        ionHTML(Y) + '/' + Y + ' &nbsp;' + trad('et') + '&nbsp; ' + ionHTML(X) + '/' + X + '</td><td></td></tr>' +
      '<tr id="eq-ligne-ox"><td class="eq-lbl eq-ox">' + trad('Oxydation {du}', { du: MX.du }) + '</td><td class="eq-val">' +
        X + _etat('s') + ' = ' + ionHTML(X) + _etat('aq') + ' + ' + _electrons(MX.charge) +
        '</td>' + mult(st.coefMetal) + '</tr>' +
      '<tr id="eq-ligne-red"><td class="eq-lbl eq-red">' + trad('Réduction des {ions}', { ions: MY.nomIon }) + '</td><td class="eq-val">' +
        ionHTML(Y) + _etat('aq') + ' + ' + _electrons(MY.charge) + ' = ' + Y + _etat('s') +
        '</td>' + mult(st.coefIon) + '</tr>' +
      '<tr class="eq-bilan" id="eq-ligne-bilan"><td class="eq-lbl">' + trad('Équation de la réaction') + '</td><td class="eq-val">' +
        _coef(st.coefMetal) + X + _etat('s') + ' + ' + _coef(st.coefIon) + ionHTML(Y) + _etat('aq') +
        ' → ' + _coef(st.coefMetal) + ionHTML(X) + _etat('aq') + ' + ' + _coef(st.coefIon) + Y + _etat('s') +
        '</td><td></td></tr>' +
      '</table>';
  } else if (X === Y) {
    html = '<div class="eq-rien">' + trad('Aucune transformation : la lame et les ions appartiennent au même couple {c}.', { c: ionHTML(Y) + '/' + Y }) +
           '<span class="eq-sous">' + trad('Le métal ne peut pas réduire ses propres ions.') + '</span></div>';
  } else {
    html = '<div class="eq-rien">' + trad('Aucune transformation entre {metal} et les {ions}.', { metal: MX.le, ions: MY.nomIon }) +
           '<span class="eq-sous">' + trad('Couples {a} et {b}', { a: ionHTML(Y) + '/' + Y, b: ionHTML(X) + '/' + X }) +
           trad(' : c’est la transformation inverse qui se produit (lame {de} dans une solution d’{ions}).', { de: MY.de, metal: MY.nom, ions: MX.nomIon }) + '</span></div>';
  }
  document.getElementById('equations').innerHTML = html;
}

// Oxydant autre qu'un ion métallique (AUTRES_OXYDANTS) : sa demi-équation
// (nOx oxydant + a e⁻ = nRed réduit), la forme réduite gazeuse (H₂) ou
// dissoute (Fe²⁺, I⁻). Lame de fer dans le chlorure de fer(III) : les ions
// Fe²⁺ formés des deux côtés sont réunis (Fe + 2 Fe³⁺ → 3 Fe²⁺). Sans
// réaction : acide et plomb, en principe oxydé, mais trop lentement pour
// que rien s'observe (cf. E0_ATTAQUE_ACIDE) ; sinon le métal n'est pas
// oxydé (cuivre, argent dans l'acide ; argent avec Fe³⁺ ou I₂).
function _equationsAutreOxydant(X, Y) {
  var MX = METAUX[X], O = oxydant(Y), d = demiReduction(Y);
  var couples = trad('Couples {a} et {b}', { a: O.couple, b: ionHTML(X) + '/' + X });
  if (!reactionPossible(X, Y)) {
    if (Y === 'H' && MX.E0 < 0) {
      return '<div class="eq-rien">' + trad('Aucune transformation observable entre {metal} et les {ions}.', { metal: MX.le, ions: O.nomIon }) +
             '<span class="eq-sous">' + couples +
             trad(' : {metal} devrait être oxydé par les ions H<sup>+</sup>, mais la transformation est si lente qu’on n’observe rien.', { metal: MX.le }) + '</span></div>';
    }
    return '<div class="eq-rien">' + trad('Aucune transformation entre {metal} et les {ions}.', { metal: MX.le, ions: O.nomIon }) +
           '<span class="eq-sous">' + couples +
           (Y === 'H' ? trad(' : {metal} n’est pas attaqué par l’acide chlorhydrique.', { metal: MX.le })
                      : trad(' : {metal} n’est pas oxydé par les {ions}.', { metal: MX.le, ions: O.nomIon })) +
           '</span></div>';
  }
  var st = stoechiometrie(X, Y);
  var mult = function (n) { return n > 1 ? '<td class="eq-mult">× ' + n + '</td>' : '<td></td>'; };
  var ox = ionHTML(Y) + _etat('aq'), red = O.redHTML + _etat(O.etatRed);
  // Produits du bilan : ion du métal et forme réduite (réunis s'ils sont identiques)
  var produits = O.red && O.red.sym === X
    ? _coef(st.coefMetal + st.coefProduit) + red
    : _coef(st.coefMetal) + ionHTML(X) + _etat('aq') + ' + ' + _coef(st.coefProduit) + red;
  return '<table class="eq-table">' +
    '<tr><td class="eq-lbl">' + trad('Couples') + '</td><td class="eq-val">' +
      O.couple + ' &nbsp;' + trad('et') + '&nbsp; ' + ionHTML(X) + '/' + X + '</td><td></td></tr>' +
    '<tr id="eq-ligne-ox"><td class="eq-lbl eq-ox">' + trad('Oxydation {du}', { du: MX.du }) + '</td><td class="eq-val">' +
      X + _etat('s') + ' = ' + ionHTML(X) + _etat('aq') + ' + ' + _electrons(MX.charge) +
      '</td>' + mult(st.coefMetal) + '</tr>' +
    '<tr id="eq-ligne-red"><td class="eq-lbl eq-red">' + O.reduction + '</td><td class="eq-val">' +
      _coef(d.nOx) + ox + ' + ' + _electrons(d.a) + ' = ' + _coef(d.nRed) + red +
      '</td>' + mult(st.multRed) + '</tr>' +
    '<tr class="eq-bilan" id="eq-ligne-bilan"><td class="eq-lbl">' + trad('Équation de la réaction') + '</td><td class="eq-val">' +
      _coef(st.coefMetal) + X + _etat('s') + ' + ' + _coef(st.coefIon) + ox + ' → ' + produits +
      '</td><td></td></tr>' +
    '</table>';
}

// ══════════════════════════════════════════════════════════════════════
//  Panneau — onglet Pile et électrolyse
// ══════════════════════════════════════════════════════════════════════

function _option(sel, val, txt) {
  var o = document.createElement('option');
  o.value = val;
  o.textContent = txt;
  sel.appendChild(o);
}

function _remplirListesPile() {
  // Expériences regroupées (Piles, Électrolyses, Montage libre)
  var selX = document.getElementById('sel-experience');
  var groupes = {};
  ORDRE_EXPERIENCES.forEach(function (cle) {
    var X = EXPERIENCES[cle], parent = selX;
    if (X.groupe) {
      if (!groupes[X.groupe]) {
        groupes[X.groupe] = document.createElement('optgroup');
        groupes[X.groupe].label = X.groupe;
        selX.appendChild(groupes[X.groupe]);
      }
      parent = groupes[X.groupe];
    }
    _option(parent, cle, X.nom);
  });
  // Demi-piles : métal/ion, couples gazeux, couples en solution, références
  ['sel-gauche', 'sel-droite'].forEach(function (id) {
    _remplirGroupes(document.getElementById(id), GROUPES_DEMI_PILES, function (cle) {
      var G = DEMI_PILES_GAZ[cle] || DEMI_PILES_SOL[cle] || DEMI_PILES_REF[cle];
      return G ? G.nom + ' (' + G.couple + ')'
               : _majuscule(METAUX[cle].nom) + ' (' + ionTexte(cle) + '/' + cle + ')';
    });
  });
  // Cuve : solution et électrodes
  _remplirGroupes(document.getElementById('sel-solution-cuve'), GROUPES_SOLUTIONS_CUVE, function (cle) {
    var S = SOLUTIONS[cle];
    return _majuscule(S.nom) + (S.metal && !S.sp ? ' (' + ionTexte(S.metal) + ')' : ' (' + S.court + ')');
  });
  ['sel-elec-gauche', 'sel-elec-droite'].forEach(function (id) {
    _remplirGroupes(document.getElementById(id), GROUPES_ELECTRODES, function (sym) {
      return _majuscule(METAUX[sym].nom);
    });
  });
  _synchroniserPanneauPile();
}

// Remplit une liste déroulante par groupes : un <optgroup> par catégorie
// (titre en gras, non sélectionnable), libellé de chaque option par texte(cle)
function _remplirGroupes(sel, groupes, texte) {
  groupes.forEach(function (g) {
    var og = document.createElement('optgroup');
    og.label = g.titre;
    g.cles.forEach(function (cle) { _option(og, cle, texte(cle)); });
    sel.appendChild(og);
  });
}

// Recopie l'état de la pile dans les listes et les curseurs ; adapte le
// panneau au montage (deux béchers, cuve unique, pile à combustible).
// Demi-piles et électrodes ne se choisissent qu'en montage libre.
function _synchroniserPanneauPile() {
  var deux = deuxBechers(), cuve = enCuve(), pac = enPac(), plomb = enPlomb();
  document.getElementById('sel-experience').value = pile.experience;
  document.getElementById('bloc-demi-piles').style.display = pile.experience === 'libre' ? '' : 'none';
  document.getElementById('bloc-cuve').style.display = pile.experience === 'libre-cuve' ? '' : 'none';
  if (deux) {
    document.getElementById('sel-gauche').value = pile.metaux[0];
    document.getElementById('sel-droite').value = pile.metaux[1];
  }
  if (cuve) {
    document.getElementById('sel-solution-cuve').value = pile.solution;
    document.getElementById('sel-elec-gauche').value = pile.metaux[0];
    document.getElementById('sel-elec-droite').value = pile.metaux[1];
  }
  var lc = document.getElementById('lbl-cuve');
  lc.style.display = pac || plomb ? '' : 'none';
  if (pac) {
    lc.innerHTML = trad('Électrodes de platine poreuses, alimentées en continu en dihydrogène (à gauche) et en dioxygène (à droite), séparées par un électrolyte acide (membrane échangeuse de protons).');
  } else if (plomb) {
    lc.innerHTML = trad('Plaque de plomb (Pb, à gauche) et plaque de dioxyde de plomb (PbO<sub>2</sub>, à droite) dans l’acide sulfurique (2 H<sup>+</sup> + SO<sub>4</sub><sup>2−</sup>).') + ' ' +
                   (pile.plombEtat === 'charge' ? trad('Accumulateur chargé au départ.')
                                                : trad('Accumulateur déchargé au départ : sulfate de plomb sur les plaques.'));
  }
  ['gauche', 'droite'].forEach(function (cote, i) {
    document.getElementById('sl-c-' + cote).value = pile.iC0[i];
    document.getElementById('lbl-c-' + cote).textContent = _formatC0(concInitiale(i));
  });
  document.getElementById('titre-c-gauche').textContent = cuve ? trad('Concentration de la solution') : trad('Concentration à gauche');
  // Pas de concentration à régler pour une électrode de référence (KCl saturé)
  var ref = function (i) { return deux && !!DEMI_PILES_REF[pile.metaux[i]]; };
  document.getElementById('row-c-gauche').style.display = pac || plomb || ref(0) ? 'none' : '';
  document.getElementById('row-c-droite').style.display = deux && !ref(1) ? '' : 'none';
  document.getElementById('lbl-parametres').textContent = pac
    ? trad('Pile à combustible : électrolyte de concentration fixée ([H⁺] = 1 mol/L).')
    : plomb
    ? trad('Accumulateur : acide sulfurique à 2 mol/L une fois chargé (100 mL), 0,05 mol de matière active par plaque.')
    : trad('Concentration du cation (métal), du soluté (chlorure, sulfate de sodium, iodure, permanganate), des ions H⁺ (acide), ou de chaque espèce d’un couple en solution (Fe³⁺ et Fe²⁺, I₂ et I⁻, MnO₄⁻ et Mn²⁺). Volume de chaque solution : 100 mL. Un changement remet l’expérience à zéro.');
  document.getElementById('sl-resistance').value = pile.iR;
  document.getElementById('lbl-resistance').textContent = RESISTANCES[pile.iR];
  document.getElementById('sl-tension').value = pile.iU;
  document.getElementById('lbl-tension').textContent = formatNombre(tensionGenerateur(), 2);
}

function _formatC0(c) { return (c < 0.1 ? c.toFixed(2) : c.toFixed(c < 1 ? 2 : 1)).replace('.', I18n.virgule); }

function onSelectExperience(v) {
  var X = EXPERIENCES[v], bacAvant = pile.bac;
  pile.bac = X.bac || 'deux';
  if (X.g) {
    pile.metaux = [X.g, X.d];
    pile.iC0 = [X.cg, X.cd];
    if (X.solution) pile.solution = X.solution;
    if (X.etat) pile.plombEtat = X.etat;
  } else if (pile.bac !== bacAvant) {
    // Montage libre d'un autre type : réglages de départ
    if (enCuve()) { pile.solution = 'Cu'; pile.metaux = ['C', 'C']; pile.iC0 = [3, 3]; }
    else { pile.metaux = ['Zn', 'Cu']; pile.iC0 = [2, 2]; }
  }
  // Circuit imposé par l'expérience (interrupteur ouvert : l'élève le ferme)
  if (X.dipole) {
    pile.dipole = X.dipole;
    if (X.iU !== undefined) pile.iU = X.iU;
    if (X.iR !== undefined) pile.iR = X.iR;
    if (X.polarite !== undefined) pile.polarite = X.polarite;
    pile.interrupteur = false;
  }
  pile.experience = v;
  _synchroniserPanneauPile();
  _verifierZonePile();
  resetPile();
  _majPanneauCircuit();
}

// L'expérience choisie est conservée : un montage libre reste libre même
// s'il reproduit un préréglage, et un préréglage dont on change la
// concentration garde son nom (les sélecteurs ne disparaissent pas sous la souris)
function _apresChangement() {
  _synchroniserPanneauPile();
  resetPile();
}

function onSelectDemiPile(i, v) { pile.metaux[i] = v; _apresChangement(); }
function onSelectElectrode(i, v) { pile.metaux[i] = v; _apresChangement(); }
function onSelectSolutionCuve(v) { pile.solution = v; _apresChangement(); }

function onSliderConcentration(i, val) {
  pile.iC0[i] = parseInt(val, 10);
  if (!deuxBechers()) pile.iC0[1] = pile.iC0[0];
  _apresChangement();
}

// RAZ : solutions et électrodes neuves, compteurs à zéro. Le circuit
// extérieur (appareil, interrupteur, générateur, pont) est conservé.
function resetPile() {
  resetPileModele();
  resetLoupePile();
  _majLibellesPile();
  majEquationsPile(true);
  _majMesures(true);
  sim.needsRedraw = true;
}

function _majLibellesPile() {
  ['gauche', 'droite'].forEach(function (cote, i) {
    var cle = pile.metaux[i], G = DEMI_PILES_GAZ[cle];
    if (deuxBechers()) {
      var S = SOLUTIONS[demiPile(cle).sol];
      document.getElementById('lbl-' + cote).innerHTML = G
        ? trad('Électrode de platine où barbote le {gaz}, dans une solution ({especes})',
               { gaz: G.nom.toLowerCase(), especes: _especesSolutionHTML(S).join(' + ') })
        : DEMI_PILES_REF[cle]
        ? trad('Électrode de référence, dans le chlorure de potassium saturé : potentiel fixe, {u} V',
               { u: formatNombre(REFERENCES[cle].E, 3) })
        : DEMI_PILES_SOL[cle]
        ? trad('Électrode de platine dans {especes}', { especes: _especesSolutionHTML(S).join(' + ') })
        : trad('Lame {de} dans {especes}', { de: METAUX[cle].de, especes: ionHTML(cle) + ' + ' + anionHTML(S.anion) });
    }
  });
  if (enCuve()) {
    var S = SOLUTIONS[pile.solution];
    document.getElementById('lbl-solution-cuve').innerHTML = trad('Espèces : {especes} (et l’eau, H<sub>2</sub>O).', { especes: _especesSolutionHTML(S).join(' + ') });
  }
}

// Espèces dissoutes d'une solution, en HTML : espèces des couples en
// solution, cation métallique, cation spectateur, H⁺, anion (l'iodure
// n'est écrit qu'une fois)
function _especesSolutionHTML(S) {
  var l = [];
  for (var e in S.sp || {}) l.push(ESPECES[e].html);
  if (S.metal) l.push(ionHTML(S.metal));
  if (S.spect) l.push(S.spect + '<sup>+</sup>');
  if (S.acide || S.acidite) l.push('H<sup>+</sup>');
  if (S.anion && !(S.sp && S.sp[S.anion + '-'])) l.push(anionHTML(S.anion));
  return l;
}

// ── Circuit extérieur ─────────────────────────────────────────────────
function onSelectDipole(v) {
  pile.dipole = v;
  pile.interrupteur = false;   // changer de dipôle rouvre toujours l'interrupteur
  _majPanneauCircuit();
}

function onSliderResistance(val) {
  pile.iR = parseInt(val, 10);
  document.getElementById('lbl-resistance').textContent = RESISTANCES[pile.iR];
  sim.needsRedraw = true;
}

function onSliderTension(val) {
  pile.iU = parseInt(val, 10);
  document.getElementById('lbl-tension').textContent = formatNombre(tensionGenerateur(), 2);
  _majPanneauCircuit();
}

function togglePolarite() {
  pile.polarite = -pile.polarite;
  _majPanneauCircuit();
}

function toggleInterrupteur() {
  pile.interrupteur = !pile.interrupteur;
  _majPanneauCircuit();
}

// Le pont se lève ou se baisse (animation : majPontLevee) ; le contact
// est rompu dès qu'il se lève, rétabli quand il retouche les solutions
function togglePont() {
  pile.pontBaisse = !pile.pontBaisse;
  if (!pile.pontBaisse) pile.pont = false;
  _majPanneauCircuit();
}

function _majPanneauCircuit() {
  var gen = pile.dipole === 'generateur';
  var res = pile.dipole === 'resistance';
  // Circuit extérieur : picto de l’appareil choisi, un
  // seul réglage à la même place (curseur grisé s'il n'y en a pas), K et
  // bornes grisés s'ils ne servent pas
  document.querySelectorAll('.cb-dipoles [data-dipole]').forEach(function (b) {
    var choisi = b.dataset.dipole === pile.dipole;
    b.classList.toggle('active', choisi);
    b.setAttribute('aria-pressed', String(choisi));
  });
  var reglage = gen || res ? pile.dipole : 'aucun';
  document.querySelectorAll('#bloc-circuit [data-reglage]').forEach(function (el) {
    el.style.display = el.dataset.reglage === reglage ? '' : 'none';
  });
  document.getElementById('btn-polarite').disabled = !gen;
  var btnK = document.getElementById('btn-interrupteur');
  btnK.disabled = !courantPossible();
  btnK.title = pile.interrupteur ? trad('Ouvrir l’interrupteur K') : trad('Fermer l’interrupteur K');
  btnK.classList.toggle('active', pile.interrupteur && courantPossible());
  btnK.setAttribute('aria-pressed', String(pile.interrupteur));
  var btnP = document.getElementById('btn-pont');
  btnP.style.display = deuxBechers() ? '' : 'none';
  btnP.textContent = pile.pontBaisse ? trad('Sortir le pont salin') : trad('Replonger le pont salin');
  btnP.classList.toggle('active', !pile.pontBaisse);
  btnP.setAttribute('aria-pressed', String(!pile.pontBaisse));
  // Le courant change aussitôt (même en pause)
  pile.E = femPile();
  pile.I = courantPile();
  _majSeuil();
  sim.needsRedraw = true;
}

// Note sous les commandes du circuit, générateur seulement : seuil
// d'électrolyse dans le sens où il pousse (il évolue avec les
// concentrations et le pH, d'où l'appel à chaque image) ; masquée sinon
var _noteAffichee = null;
function _majSeuil() {
  var txt = '';
  if (pile.dipole === 'generateur') {
    var s = seuilElectrolyse();
    txt = s === null ? trad('Dans le sens de la pile : il l’aide à débiter.')
                     : trad('Électrolyse au-delà de {u} V environ.', { u: formatNombre(s, 2) });
  }
  if (txt === _noteAffichee) return;
  _noteAffichee = txt;
  var note = document.getElementById('lbl-seuil');
  note.textContent = txt;
  note.style.display = txt ? '' : 'none';
}

// ── Loupe ─────────────────────────────────────────────────────────────
function setZonePile(z) {
  if (z === pile.zone) return;          // un clic sur la zone déjà vue ne remet pas la loupe à zéro
  if (z === 'pont' && sansPont()) return;
  pile.zone = z;
  _verifierZonePile();
  resetLoupePile();
  sim.needsRedraw = true;
}

// Zone de la loupe (choisie en cliquant sur un cercle du montage) : pas de
// pont salin dans la cuve, on revient alors à l'électrode de gauche
function _verifierZonePile() {
  if (pile.zone === 'pont' && sansPont()) pile.zone = 'gauche';
}

// ── Options ───────────────────────────────────────────────────────────
function toggleOptionPile(id, cle) {
  pile[cle] = !pile[cle];
  var btn = document.getElementById(id);
  btn.classList.toggle('active', pile[cle]);
  btn.setAttribute('aria-pressed', String(pile[cle]));
  sim.needsRedraw = true;
}

function toggleEquationsPile() {
  toggleOptionPile('btn-equations-pile', 'showEquations');
  document.getElementById('btn-equations-pile').textContent =
    pile.showEquations ? trad('Masquer les équations') : trad('Afficher les équations');
  _majVisibiliteEquations();
}

// ── Mesures (mises à jour à chaque image, seulement si elles changent) ─
var _mesuresAffichees = {};

// Durée de fonctionnement (s) → « 1 h 05 min » ou « 25 min »
function formatDuree(t) {
  var h = Math.floor(t / 3600), mn = Math.floor((t % 3600) / 60);
  return h > 0 ? h + ' h ' + (mn < 10 ? '0' : '') + mn + ' min' : mn + ' min';
}

function _majMesures(force) {
  var valeurs = {
    'ro-duree': formatDuree(pile.t),
    'ro-intensite': formatNombre(pile.I * 1000, 1) + ' mA',
    'ro-charge': Math.round(pile.Q).toLocaleString(I18n.langue) + ' C'
  };
  for (var id in valeurs) {
    if (!force && _mesuresAffichees[id] === valeurs[id]) continue;
    _mesuresAffichees[id] = valeurs[id];
    document.getElementById(id).textContent = valeurs[id];
  }
  _majSeuil();
}

// ── Équations ─────────────────────────────────────────────────────────
// Demi-équations à l'anode et à la cathode et équation de fonctionnement
// (pile, transformation spontanée) ou de l'électrolyse (transformation
// forcée). Sans courant : celles du sens où la transformation aurait lieu
// (sens spontané, ou sens imposé par le générateur s'il force), avec la
// raison de l'absence de courant. Le bloc n'est réécrit que s'il change.
var _htmlEqPile = '';

// Membre d'équation en HTML : « 2&nbsp;H<sub>2</sub>O(l) + … »
function _membreHTML(liste) {
  return liste.map(function (p) {
    var E = espece(p[1]);
    return _coef(p[0]) + E.html + _etat(E.etat);
  }).join(' + ');
}

function _demiEquationHTML(d, ox) {
  return ox ? _membreHTML(d.gauche) + ' = ' + _membreHTML(d.droite) + ' + ' + _electrons(d.n)
            : _membreHTML(d.gauche) + ' + ' + _electrons(d.n) + ' = ' + _membreHTML(d.droite);
}

// Équation de la réaction : demi-équations multipliées pour échanger le
// même nombre d'électrons, ajoutées ; H⁺ et HO⁻ d'un même membre forment
// de l'eau ; les espèces des deux membres se simplifient. null si tout se
// simplifie (même couple aux deux électrodes).
function _bilan(dOx, dRed) {
  var N = dOx.n * dRed.n / _pgcd(dOx.n, dRed.n);
  var R = {}, P = {}, ordreR = [], ordreP = [];
  var ajouter = function (M, ordre, liste, k) {
    liste.forEach(function (p) {
      if (!M[p[1]]) { M[p[1]] = 0; ordre.push(p[1]); }
      M[p[1]] += p[0] * k;
    });
  };
  ajouter(R, ordreR, dOx.gauche, N / dOx.n); ajouter(R, ordreR, dRed.gauche, N / dRed.n);
  ajouter(P, ordreP, dOx.droite, N / dOx.n); ajouter(P, ordreP, dRed.droite, N / dRed.n);
  [[R, ordreR], [P, ordreP]].forEach(function (m) {
    var M = m[0], n = Math.min(M['H+'] || 0, M['HO-'] || 0);
    if (n > 0) {
      M['H+'] -= n; M['HO-'] -= n;
      if (!M.H2O) { M.H2O = 0; m[1].push('H2O'); }
      M.H2O += n;
    }
  });
  for (var cle in R) {
    var m = Math.min(R[cle], P[cle] || 0);
    if (m > 0) { R[cle] -= m; P[cle] -= m; }
  }
  var g = 0, k;
  for (k in R) if (R[k] > 0) g = _pgcd(R[k], g);
  for (k in P) if (P[k] > 0) g = _pgcd(P[k], g);
  var liste = function (M, ordre) {
    return ordre.filter(function (c) { return M[c] > 0; }).map(function (c) { return [M[c] / g, c]; });
  };
  var lr = liste(R, ordreR), lp = liste(P, ordreP);
  return lr.length ? { gauche: lr, droite: lp } : null;
}

function majEquationsPile(force) {
  if (sim.onglet !== 'pile-electrolyse') return;
  var html = _equationsPileHTML();
  if (!force && html === _htmlEqPile) return;
  _htmlEqPile = html;
  document.getElementById('equations').innerHTML = html;
}

function _equationsPileHTML() {
  var E = pile.E, I = pile.I;
  var sI = I > 0 ? 1 : I < 0 ? -1 : 0;
  var gen = pile.dipole === 'generateur';
  var seuil = gen ? seuilElectrolyse() : null;
  var cote = function (i) { return i === 0 ? trad('gauche') : trad('droite'); };
  var iA, forcee;
  if (sI) {
    iA = sI > 0 ? 0 : 1;
    forcee = sensForce();
  } else if (gen && seuil !== null) {
    iA = pile.polarite > 0 ? 1 : 0;              // électrode reliée à la borne +
    forcee = true;
  } else if (Math.abs(E) > 1e-4) {
    iA = E > 0 ? 0 : 1;                          // pôle − de la pile
    forcee = false;
  } else {
    return '<div class="eq-rien">' + trad('Aucune tension entre les électrodes.') +
      '<span class="eq-sous">' + (enPlomb()
        ? trad('Accumulateur déchargé : les plaques sont couvertes de sulfate de plomb. Il se recharge avec un générateur, borne + reliée à la plaque de dioxyde de plomb.')
        : deuxBechers()
        ? trad('Même couple et mêmes concentrations des deux côtés (ou pile usée) : la pile ne peut pas débiter.')
        : trad('Les deux électrodes ne forment pas une pile : seul un générateur peut forcer une transformation.')) +
      '</span></div>';
  }
  var iC = 1 - iA, s = _sens(iA);
  if (!s) {
    return '<div class="eq-rien">' + trad('Aucune réaction possible.') +
      '<span class="eq-sous">' + trad('Une lame est entièrement dissoute : elle ne plonge plus dans la solution.') + '</span></div>';
  }
  var dOx = demiEquation(s.ox, compElectrode(iA)), dRed = demiEquation(s.red, compElectrode(iC));
  var N = dOx.n * dRed.n / _pgcd(dOx.n, dRed.n);
  var mult = function (n) { return n > 1 ? '<td class="eq-mult">× ' + n + '</td>' : '<td></td>'; };

  var b = _bilan(dOx, dRed), bilan;
  if (b) bilan = _membreHTML(b.gauche) + ' → ' + _membreHTML(b.droite);
  else if (s.red.type === 'redox') {
    // Même couple en solution aux deux électrodes (pile de concentration,
    // ou cuve) : l'oxydant est réduit d'un côté, reformé de l'autre
    var lieu = function (liste, ou) {
      return liste.map(function (p) {
        var Es = espece(p[1]);
        return _coef(p[0]) + Es.html + _etat(Es.etat + ', ' + ou);
      }).join(' + ');
    };
    var lc = deuxBechers() ? cote(iC) : 'cathode', la = deuxBechers() ? cote(iA) : 'anode';
    bilan = lieu(dRed.gauche, lc) + ' + ' + lieu(dOx.gauche, la) + ' → ' + lieu(dRed.droite, lc) + ' + ' + lieu(dOx.droite, la);
  } else if (!deuxBechers()) {
    // Anode soluble : le métal passe de l'anode à la cathode
    bilan = s.ox.sym + _etat('s, anode') + ' → ' + s.ox.sym + _etat('s, cathode');
  } else {
    // Pile de concentration : les ions passent d'un compartiment à l'autre
    bilan = ionHTML(s.red.sym) + _etat('aq, ' + cote(iC)) + ' → ' + ionHTML(s.red.sym) + _etat('aq, ' + cote(iA));
  }
  var lblA = forcee ? trad('Anode (borne + du générateur, {cote}) : oxydation', { cote: cote(iA) })
                    : trad('Pôle − (anode, {cote}) : oxydation', { cote: cote(iA) });
  var lblC = forcee ? trad('Cathode (borne − du générateur, {cote}) : réduction', { cote: cote(iC) })
                    : trad('Pôle + (cathode, {cote}) : réduction', { cote: cote(iC) });
  var html =
    '<table class="eq-table">' +
    '<tr><td class="eq-lbl eq-ox">' + lblA + '</td><td class="eq-val">' + _demiEquationHTML(dOx, true) +
      '</td>' + mult(N / dOx.n) + '</tr>' +
    '<tr><td class="eq-lbl eq-red">' + lblC + '</td><td class="eq-val">' + _demiEquationHTML(dRed, false) +
      '</td>' + mult(N / dRed.n) + '</tr>' +
    '<tr class="eq-bilan"><td class="eq-lbl">' +
      (forcee ? trad('Électrolyse (transformation forcée)') : trad('Équation de fonctionnement')) +
      '</td><td class="eq-val">' + bilan + '</td><td></td></tr>' +
    '</table>';

  if (!sI) {
    var note;
    if (deuxBechers() && !pile.pont) note = trad('Pont salin sorti des solutions : le circuit est ouvert, aucun courant ne circule.');
    else if (!courantPossible()) note = trad('Circuit ouvert : aucun courant, ces réactions n’ont pas lieu.');
    else if (!pile.interrupteur) note = trad('Interrupteur ouvert : aucun courant, ces réactions n’ont pas lieu.');
    else if (gen && seuil !== null) note = trad('Aucun courant : la tension du générateur n’atteint pas le seuil d’électrolyse ({u} V environ).',
                                                 { u: formatNombre(seuil, 2) });
    else note = trad('Aucun courant : un réactif est épuisé.');
    html += '<div class="eq-note">' + note + '</div>';
  } else if (enPac() && !forcee) {
    html += '<div class="eq-note">' + trad('Les réactifs sont amenés en continu : la pile ne s’use pas tant qu’elle est alimentée.') + '</div>';
  }
  return html;
}

// ══════════════════════════════════════════════════════════════════════
//  Canvas : redimensionnement (devicePixelRatio, cf. CONTEXTE_PROJET.md §7)
// ══════════════════════════════════════════════════════════════════════

var _resizeRAF = null;
var _initFaite = false;

function resize() {
  if (_resizeRAF !== null) return;
  _resizeRAF = requestAnimationFrame(function () { _resizeRAF = null; _doResize(); });
}

function _doResize() {
  var area = document.getElementById('sim-area');
  var dpr = window.devicePixelRatio || 1;
  _cw = area.clientWidth;
  _ch = area.clientHeight;
  // Réaffecter width/height efface le canvas : seulement si la taille change
  var w = Math.round(_cw * dpr), h = Math.round(_ch * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width  = w;
    canvas.height = h;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  calculerDisposition(_cw, _ch);
  calculerDispositionPile(_cw, _ch);
  // Redessin immédiat : sinon une image blanche si la boucle est déjà passée
  // (pas avant la fin de l'initialisation : scènes pas encore prêtes)
  if (_initFaite) { _dessiner(); sim.needsRedraw = false; }
  else sim.needsRedraw = true;
}

// ══════════════════════════════════════════════════════════════════════
//  Boucle d'animation
// ══════════════════════════════════════════════════════════════════════

var _lastTs = null;

function loop(ts) {
  requestAnimationFrame(loop);
  if (_lastTs === null) { _lastTs = ts; return; }
  var dtReel = Math.min(ts - _lastTs, 50) / 1000;   // plafonné : onglet en arrière-plan
  _lastTs = ts;
  var dtSim = sim.paused ? 0 : dtReel * sim.speedFactor;

  if (sim.onglet === 'oxydoreduction') {
    majBecher(dtSim, dtReel);
    majLoupe(dtSim);
    // En pause, on ne redessine que si quelque chose a changé (lame déplacée…)
    if (dtSim > 0 || sim.needsRedraw) {
      _dessiner();
      sim.needsRedraw = false;
    }
  } else {
    if (majPontLevee(dtReel)) _majPanneauCircuit();   // pont replongé : le courant reprend
    majPile(dtSim);
    majLoupePile(dtSim);
    majEquationsPile(false);
    _majMesures(false);
    if (dtSim > 0 || sim.needsRedraw) {
      _dessiner();
      sim.needsRedraw = false;
    }
  }
}

function _dessiner() {
  ctx.clearRect(0, 0, _cw, _ch);
  if (sim.onglet === 'oxydoreduction') {
    dessinerBecher(ctx);
    dessinerLoupe(ctx);
  } else {
    dessinerMontage(ctx);
    dessinerLoupePile(ctx);
    _dessinerChrono(ctx);
  }
}

// Chronomètre « Δt = … » en haut à gauche de la zone d'animation (px CSS) :
// durée de fonctionnement du montage, comme dans le panneau
function _dessinerChrono(ctx) {
  var taille = Math.max(_cw < 620 ? 18 : 26, 6.4 * dispP.k);
  ctx.save();
  ctx.font = '600 ' + taille.toFixed(1) + 'px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#2c3e50';
  ctx.fillText('Δt = ' + formatDuree(pile.t), 10, 8);
  ctx.restore();
}

// ══════════════════════════════════════════════════════════════════════
//  Souris / doigt : glisser la lame
// ══════════════════════════════════════════════════════════════════════

function _posCanvas(e) {
  var r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

canvas.addEventListener('pointerdown', function (e) {
  if (sim.onglet !== 'oxydoreduction') {
    var q = _posCanvas(e);
    if (pilePointerDown(q.x, q.y)) e.preventDefault();
    return;
  }
  var p = _posCanvas(e);
  if (!becherPointerDown(p.x, p.y)) return;
  canvas.setPointerCapture(e.pointerId);
  canvas.style.cursor = 'grabbing';
  e.preventDefault();
});

canvas.addEventListener('pointermove', function (e) {
  if (sim.onglet !== 'oxydoreduction') {
    var q = _posCanvas(e);
    canvas.style.cursor = pilePointerMove(q.x, q.y) ? 'pointer' : 'default';
    return;
  }
  var p = _posCanvas(e);
  var surLame = becherPointerMove(p.x, p.y);
  if (!canvas.hasPointerCapture(e.pointerId)) canvas.style.cursor = surLame ? 'grab' : 'default';
});

function _finGlisser(e) {
  if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  if (becherPointerUp()) canvas.style.cursor = 'grab';
}
canvas.addEventListener('pointerup', _finGlisser);
canvas.addEventListener('pointercancel', _finGlisser);
// Onglet Pile : plus rien sous la souris quand elle quitte le canvas
canvas.addEventListener('pointerleave', function () {
  if (pile.survol !== null) { pile.survol = null; sim.needsRedraw = true; }
});

// ── Raccourcis clavier (projection) ───────────────────────────────────
document.addEventListener('keydown', function (e) {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  var tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
  if (e.key === ' ' || e.key === 'Spacebar') {
    e.preventDefault();
    togglePause();
  } else if (e.key === 'r' || e.key === 'R') {
    if (sim.onglet === 'oxydoreduction') resetRedox(); else resetPile();
  }
});

// ══════════════════════════════════════════════════════════════════════
//  Initialisation
// ══════════════════════════════════════════════════════════════════════

function init() {
  _remplirListes();
  _remplirListesPile();
  resetPileModele();               // grandeurs de la pile prêtes avant le choix de l'onglet

  var hash = window.location.hash.replace('#', '');
  setMainTab(ONGLETS.indexOf(hash) !== -1 ? hash : 'oxydoreduction');

  _doResize();
  resetRedox();
  _majPanneauCircuit();
  resetPile();

  // La zone du canvas change de taille avec la fenêtre, mais aussi quand
  // le bloc des équations apparaît ou disparaît.
  if (window.ResizeObserver) {
    var obs = new ResizeObserver(resize);
    obs.observe(document.getElementById('sim-area'));
  }
  window.addEventListener('resize', resize);

  _initFaite = true;
  requestAnimationFrame(loop);
}

// DOMContentLoaded et non load : hors ligne, `load` attendrait le script
// de statistiques distant (cf. pression/).
document.addEventListener('DOMContentLoaded', init);

'use strict';
// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

/* ══════════════════════════════════════════════════
   TEST-TELEPHONE.JS — Le mode test sur petit écran
   (chargé après test.js — cf. index.html)

   Le clavier du téléphone couvrirait les réponses : il est remplacé par un
   pavé de touches dans la page. La classe body.test-tel (style.css) donne
   au test sa propre disposition, sans défilement : une ligne en haut, le
   schéma, les réponses, puis le pavé, dont la correction prend la place.
   Les éléments déjà présents sont déplacés, pas dupliqués, et retrouvent
   leur place hors du test ou sur grand écran.
══════════════════════════════════════════════════ */
(function () {
  var TEL_MAX = 500;   /* px : largeur (téléphone droit) ou hauteur (couché) */
  var body = document.body;
  var courant = null;  /* zone de saisie que le pavé remplit */

  function $(id) { return document.getElementById(id); }

  /* Élément → conteneur pendant le test sur petit écran. Un repère vide
     garde sa place d'origine ; il n'est posé qu'au départ de l'élément,
     une fois les sections du panneau mises en place. */
  var deplaces = [
    ['test-progress-bar', 'test-tete-info'],
    ['btn-comparer',      'test-tete-comparer'],
    ['cmp-select',        'atom-title'],
    ['test-popup',        'test-popup-place']
  ].map(function (d) {
    return { el: $(d[0]), repere: document.createComment(d[0]), dest: $(d[1]) };
  });

  function estTel() { return body.classList.contains('test-tel'); }

  /* Choisit la disposition : entrée ou sortie du test, rotation du téléphone */
  window.majTestTelephone = function () {
    var tel = testState.actif &&
              (window.innerWidth <= TEL_MAX || window.innerHeight <= TEL_MAX);
    if (testState.actif) {
      /* La consigne est écrite au-dessus des réponses : sur le schéma, elle
         serait illisible */
      state.testConsigne = (estModeStab() && !tel) ? CONSIGNE_STAB : null;
    }
    if (tel === estTel()) return;

    body.classList.toggle('test-tel', tel);
    fermerTableauTest();
    deplaces.forEach(function (d) {
      if (tel) { d.el.replaceWith(d.repere); d.dest.appendChild(d.el); }
      else     d.repere.replaceWith(d.el);
    });
    /* inputmode « none » : toucher une case n'ouvre plus le clavier. Un
       clavier physique continue d'écrire normalement. */
    toutesLesSaisiesTest().forEach(regleClavier);
    if (tel) choisir(courant && visible(courant) ? courant : cases()[0]);
    else     marquer(null);
  };

  function regleClavier(el) {
    if (el.dataset.clavier === undefined) el.dataset.clavier = el.getAttribute('inputmode') || 'text';
    el.setAttribute('inputmode', estTel() ? 'none' : el.dataset.clavier);
  }

  /* ─────────────────────────────────────────────────
     Case courante
  ───────────────────────────────────────────────── */
  function visible(el) { return el.isConnected && el.offsetWidth > 0; }
  function cases() {
    return [].filter.call(document.querySelectorAll('#test-bar input'), visible);
  }

  function marquer(el) {
    if (courant) courant.classList.remove('courante');
    courant = el;
    if (el) el.classList.add('courante');
    /* « s » et « p » ne servent qu'à la couche de valence, « + » et « − »
       qu'à la charge de l'ion */
    var special = !!el && (el.id === 'ti-vn' || el.id === 'ti-charge');
    document.querySelectorAll('#test-pave .touche-signe').forEach(function (b) { b.disabled = !special; });
  }
  function choisir(el) {
    if (!el) return;
    marquer(el);
    el.focus({ preventScroll: true });
  }

  /* Nouvel atome : les cases de la configuration viennent d'être recréées */
  window.preparerPaveTest = function () {
    var el = getElement(state.Z);
    $('atom-za').innerHTML = '<b>Z = ' + el.Z + '</b> <b>A = ' + el.A + '</b>';
    toutesLesSaisiesTest().forEach(regleClavier);
    if (estTel()) choisir(cases()[0]);
  };
  /* Après « Corriger » : aller à la première réponse fausse */
  window.allerPremiereErreurTest = function () {
    if (estTel()) choisir(document.querySelector('#test-bar input.ko'));
  };

  $('test-bar').addEventListener('focusin', function (e) {
    if (estTel() && e.target.tagName === 'INPUT') marquer(e.target);
  });

  /* ─────────────────────────────────────────────────
     Touches du pavé
  ───────────────────────────────────────────────── */
  function ecrire(txt) {
    courant.value = txt;
    courant.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function appuyer(touche) {
    if (!courant || courant.disabled) return;
    var v = courant.value;
    if (touche === 'suivant') {
      var l = cases();
      choisir(l[(l.indexOf(courant) + 1) % l.length]);
      return;
    }
    if (touche === 'effacer') ecrire(v.slice(0, -1));
    else ecrire(v.length >= courant.maxLength ? touche : v + touche);   /* case pleine : on recommence */
    courant.focus({ preventScroll: true });
  }

  var pave = $('test-pave');
  /* La case garde le curseur pendant qu'on touche au pavé */
  pave.addEventListener('mousedown', function (e) { e.preventDefault(); });
  pave.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.signe !== undefined) appuyer(estModeStab() ? '+-'[b.dataset.signe] : 'sp'[b.dataset.signe]);
    else if (b.dataset.touche) appuyer(b.dataset.touche);
  });

  /* ─────────────────────────────────────────────────
     Tableau périodique, ouvert par-dessus le test
  ───────────────────────────────────────────────── */
  window.ouvrirTableauTest = function () {
    body.classList.add('test-tableau');
    $('tp-fermer').focus({ preventScroll: true });
  };
  window.fermerTableauTest = function () { body.classList.remove('test-tableau'); };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') fermerTableauTest();
  });
  window.addEventListener('resize', majTestTelephone);
})();

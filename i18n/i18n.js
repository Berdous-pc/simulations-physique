// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  i18n.js — Traduction, commune à toutes les pages (dossier i18n/)
//
//  Le texte français sert de clé : trad('Rayon réfracté') rend ce texte sur
//  la page française, et sa traduction ailleurs. Sans traduction, le texte
//  français s'affiche : rien ne casse. Voir i18n/METHODE.md.
//
//  Chargé AVANT tous les autres scripts de la page. Les dictionnaires
//  (i18n/en.js, <page>/i18n/en.js) ne sont chargés que par la page traduite,
//  fabriquée par i18n/generer.py.
// ═══════════════════════════════════════════════════════════════════════

const I18n = (function () {
  'use strict';

  const langue = (document.documentElement.lang || 'fr').slice(0, 2);
  const textes = new Map();
  // Adresse demandée, lue avant que la page ne la réécrive selon son onglet
  // (lien vers une notion, aide/aide.js)
  const recherche = location.search;

  // Même clé quels que soient les retours à la ligne et l'indentation
  function cle(s) { return String(s).replace(/\s+/g, ' ').trim(); }

  function ajouter(dictionnaire) {
    for (const fr in dictionnaire) textes.set(cle(fr), dictionnaire[fr]);
  }

  // trad('Indice n ({l} nm)', { l: 589 }) : {l} est remplacé après traduction
  function trad(fr, valeurs) {
    const s = textes.get(cle(fr)) || fr;
    if (!valeurs) return s;
    return s.replace(/\{(\w+)\}/g, (tout, nom) => nom in valeurs ? valeurs[nom] : tout);
  }

  // Séparateur décimal d'un nombre déjà mis en forme : « 1.50 » → « 1,50 »
  function decimal(s) { return langue === 'fr' ? String(s).replace('.', ',') : String(s); }

  // Bouton de langue : garder l'onglet ouvert (#hash ou ?tab=) et la notion (?notion=)
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('.panel-pied-langue');
    if (!a) return;
    const u = new URL(a.getAttribute('href'), location.href);
    if (u.protocol === 'file:' && u.pathname.endsWith('/')) u.pathname += 'index.html';   // double-clic, sans serveur
    u.search = location.search;
    u.hash = location.hash;
    // Lien vers une notion : son nom dans l'autre langue (aide/aide.js)
    if (typeof Aide !== 'undefined') Aide.traduireLien(u, a.hreflang);
    a.href = u.href;
  }, true);

  // x.toFixed(2).replace('.', I18n.virgule) : même chose, au milieu d'une expression
  const virgule = langue === 'fr' ? ',' : '.';

  return { langue, recherche, ajouter, trad, decimal, virgule };
})();

const trad = I18n.trad;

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

  // ── Menu de langue ─────────────────────────────────────────────────────
  // Le lien .panel-pied-langue de la page (seul visible sans script) devient un
  // bouton qui déroule les langues disponibles. Elles viennent des balises
  // <link rel="alternate" hreflang> de la page : une langue de plus dans la page
  // et dans ce tableau suffit. nom : la langue dans sa propre langue.
  const LANGUES = {
    fr: { nom: 'Français', choisir: 'Choisir la langue', drapeau: '<rect width="60" height="40" fill="#fff"/><rect width="20" height="40" fill="#0055A4"/><rect x="40" width="20" height="40" fill="#EF4135"/>' },
    en: { nom: 'English', choisir: 'Choose language', drapeau: '<rect width="60" height="40" fill="#012169"/><path d="M0 0 60 40M60 0 0 40" stroke="#fff" stroke-width="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#C8102E" stroke-width="4"/><path d="M30 0V40M0 20H60" stroke="#fff" stroke-width="13"/><path d="M30 0V40M0 20H60" stroke="#C8102E" stroke-width="7"/>' }
  };
  // Style ici, et non dans aide/aide.css : l'accueil n'a pas le menu d'aide
  const STYLE_MENU = `
    button.panel-pied-langue { font-family: inherit; cursor: pointer; }
    .panel-pied-langue::after { content: ''; border: 4px solid transparent; border-top-color: currentColor; border-bottom: 0; opacity: .7; }
    .menu-langue { position: fixed; z-index: 1500; min-width: 140px; padding: 4px; background: #fff; border: 1px solid #c8d4dc;
      border-radius: 8px; box-shadow: 0 4px 16px rgba(0, 0, 0, .2); font-size: 14px; line-height: 1.3; }
    .menu-langue[hidden] { display: none; }
    .menu-langue a { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 5px; color: #2c3e50; font-weight: 600; text-decoration: none; }
    .menu-langue a:hover, .menu-langue a:focus-visible { background: #e4eef8; color: #2a6aaa; outline: none; }
    .menu-langue a[aria-current]::after { content: '✓'; margin-left: auto; color: #2a6aaa; }
    .menu-langue svg { flex: none; width: 18px; height: 12px; border-radius: 2px; box-shadow: 0 0 0 1px rgba(0, 0, 0, .15); }`;

  // Adresse de la page dans une autre langue, sur le site comme en local
  function adresse(versions, l) {
    const ici = new URL(versions[langue]).pathname, la = new URL(versions[l]).pathname;
    const page = location.pathname.replace(/index\.html$/, '');
    const u = new URL(location.href);
    if (page.endsWith(ici)) u.pathname = page.slice(0, page.length - ici.length) + la;
    else u.href = versions[l] + location.search + location.hash;
    if (u.protocol === 'file:') u.pathname += 'index.html';      // double-clic, sans serveur
    // L'onglet (#hash ou ?tab=) est gardé ; le nom d'une notion est traduit (aide/aide.js)
    if (typeof Aide !== 'undefined') Aide.traduireLien(u, l);
    return u.href;
  }

  function installerMenu() {
    const lien = document.querySelector('a.panel-pied-langue');
    const versions = {};
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(k => { if (LANGUES[k.hreflang]) versions[k.hreflang] = k.href; });
    if (!lien || !versions[langue]) return;

    document.head.appendChild(document.createElement('style')).textContent = STYLE_MENU;
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = lien.className;
    bouton.innerHTML = lien.innerHTML;
    bouton.title = LANGUES[langue].choisir;
    bouton.setAttribute('aria-label', LANGUES[langue].choisir + ' (' + LANGUES[langue].nom + ')');
    bouton.setAttribute('aria-expanded', 'false');
    lien.replaceWith(bouton);

    const menu = document.createElement('nav');
    menu.className = 'menu-langue';
    menu.hidden = true;
    menu.setAttribute('aria-label', LANGUES[langue].choisir);
    for (const l in versions) {
      const a = document.createElement('a');
      a.hreflang = a.lang = l;
      a.innerHTML = '<svg viewBox="0 0 60 40" aria-hidden="true">' + LANGUES[l].drapeau + '</svg>' + LANGUES[l].nom;
      if (l === langue) a.setAttribute('aria-current', 'true');
      menu.appendChild(a);
    }
    bouton.after(menu);
    const choix = [...menu.children];

    function fermer(rendreFocus) {
      if (menu.hidden) return;
      menu.hidden = true;
      bouton.setAttribute('aria-expanded', 'false');
      if (rendreFocus) bouton.focus();
    }
    function ouvrir() {
      choix.forEach(a => { a.href = adresse(versions, a.hreflang); });
      menu.hidden = false;
      bouton.setAttribute('aria-expanded', 'true');
      // Aligné à droite du bouton ; au-dessus s'il n'y a pas la place en dessous
      const b = bouton.getBoundingClientRect(), h = menu.offsetHeight;
      menu.style.left = Math.max(6, b.right - menu.offsetWidth) + 'px';
      menu.style.top = (b.bottom + 6 + h > innerHeight ? b.top - 6 - h : b.bottom + 6) + 'px';
    }
    bouton.addEventListener('click', e => {
      if (!menu.hidden) { fermer(); return; }
      ouvrir();
      if (e.detail === 0) choix[0].focus();                      // ouvert au clavier
    });
    menu.addEventListener('click', e => {
      const a = e.target.closest('a');
      if (a && a.hreflang === langue) { e.preventDefault(); fermer(true); }   // déjà dans cette langue
    });
    // En capture : les raccourcis clavier de la page ne reçoivent pas ces touches
    document.addEventListener('keydown', e => {
      if (menu.hidden) return;
      const pas = { ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (e.key === 'Escape') fermer(true);
      else if (pas) {
        const i = choix.indexOf(document.activeElement);
        choix[i < 0 ? (pas > 0 ? 0 : choix.length - 1) : (i + pas + choix.length) % choix.length].focus();
      } else return;
      e.preventDefault(); e.stopPropagation();
    }, true);
    document.addEventListener('pointerdown', e => { if (!menu.contains(e.target) && !bouton.contains(e.target)) fermer(); }, true);
    menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== bouton) fermer(); });
    addEventListener('resize', () => fermer());
    addEventListener('scroll', () => fermer(), true);
    addEventListener('pageshow', () => fermer());                // retour arrière du navigateur
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installerMenu);
  else installerMenu();

  // x.toFixed(2).replace('.', I18n.virgule) : même chose, au milieu d'une expression
  const virgule = langue === 'fr' ? ',' : '.';

  return { langue, recherche, ajouter, trad, decimal, virgule };
})();

const trad = I18n.trad;

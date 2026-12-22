'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════
   saisie.js — Champ numérique associé à un curseur, commun aux pages
   ─────────────────────────────────────────────────
   Saisie.lier({
     champ, curseur   id du champ texte et du curseur
     max, min         bornes de la valeur absolue ou algébrique saisie
     lire()           texte à afficher, d'après l'état de la page
     regler(v, txt)   applique la valeur v ; false si elle est refusée
   })
   Virgule ou point, valeur arrondie au dixième et ramenée dans les bornes.
   Une saisie inutilisable laisse la valeur en place. Entrée valide, Échap
   annule, ↑ et ↓ changent la valeur d'un dixième.
   Le curseur, lui, garde son pas : il se place au cran le plus proche.
════════════════════════════════════════════════════ */
const Saisie = (() => {
  const liens = [];

  function lireNombre(txt) {
    const s = String(txt).replace(/[−–]/g, '-').replace(',', '.').replace(/\s/g, '');
    return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? Math.round(parseFloat(s) * 10) / 10 : NaN;
  }

  function valider(l) {
    const v = lireNombre(l.el.value);
    if (isFinite(v)) l.regler(Math.max(l.min, Math.min(l.max, v)), l.el.value.trim());
    l.el.value = l.lire();
  }

  function lier(l) {
    l.el = document.getElementById(l.champ);
    const sl = document.getElementById(l.curseur), rangee = sl.closest('.param-row');
    l.el.addEventListener('focus', () => l.el.select());
    l.el.addEventListener('change', () => valider(l));
    l.el.addEventListener('blur', () => { l.el.value = l.lire(); });
    l.el.addEventListener('keydown', e => {
      if (e.key === 'Enter') l.el.blur();
      else if (e.key === 'Escape') { l.el.value = l.lire(); l.el.blur(); }
      else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const v = lireNombre(l.el.value);
        if (!isFinite(v)) return;
        const n = Math.round(v * 10 + (e.key === 'ArrowUp' ? 1 : -1)) / 10;
        // Une valeur refusée (0) est franchie
        const w = l.sansZero && l.sansZero() && n === 0 ? n + (e.key === 'ArrowUp' ? 0.1 : -0.1) : n;
        l.el.value = String(Math.round(w * 10) / 10);
        valider(l);
      }
    });
    // Le champ suit l'état du curseur : désactivé en même temps que lui
    const suivre = () => { l.el.disabled = sl.disabled || rangee.classList.contains('disabled'); };
    const obs = new MutationObserver(suivre);
    obs.observe(sl, { attributes: true, attributeFilter: ['disabled'] });
    obs.observe(rangee, { attributes: true, attributeFilter: ['class'] });
    suivre();
    liens.push(l);
    l.el.value = l.lire();
  }

  // À appeler quand une valeur change ; un champ en cours de saisie est laissé
  function maj() {
    for (const l of liens) if (l.el !== document.activeElement) l.el.value = l.lire();
  }

  return { lier, maj };
})();

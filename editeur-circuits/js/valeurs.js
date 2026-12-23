// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  valeurs.js — Lecture et écriture des valeurs (socle commun des pages
//  de circuits : circuits-continu/, circuits/ ; chargé en premier)
//
//  - lireValeur() : lecture d'une valeur tapée au clavier ou écrite dans une
//    signature (« 139,5E-9 », « 139,5n », « 139,5 nF », « 0,1395µ »…).
//    UNE seule fonction pour toute la page et pour la signature.
//  - fmtValeur() : réaffichage normalisé avec préfixe SI (« 139,5 nF »).
//  - fmtSig3() : 3 chiffres significatifs, repris de condensateur/.
// ═══════════════════════════════════════════════════════════════════════


// ═══════════════════════════════════════════════════════════════════════
//  Préfixes SI et unités reconnus
// ═══════════════════════════════════════════════════════════════════════

// Exposant décimal de chaque préfixe. « u » et le mu grec (U+03BC) sont des
// variantes du micro (U+00B5) : on les accepte à la lecture, on écrit « µ ».
// Majuscules et minuscules NE sont PAS équivalentes : m = milli, M = méga.
const EXPOSANT_PREFIXE = {
  p: -12, n: -9, u: -6, 'µ': -6, 'μ': -6, m: -3, k: 3, M: 6, G: 9
};

const PREFIXE_DE_EXPOSANT = {
  '-12': 'p', '-9': 'n', '-6': 'µ', '-3': 'm', '0': '', '3': 'k', '6': 'M', '9': 'G'
};

// Unités acceptées après la valeur, ramenées à leur écriture canonique.
// La comparaison se fait en majuscules (sauf Ω), une unité ne pouvant pas
// être confondue avec un préfixe : le préfixe a déjà été lu avant elle.
const UNITES_CANONIQUES = {
  'Ω': 'Ω', 'OHM': 'Ω', 'OHMS': 'Ω',
  'F': 'F', 'H': 'H', 'HZ': 'Hz', 'V': 'V', 'A': 'A', 'S': 's', 'W': 'W', 'J': 'J'
};

// Nombre (avec point décimal), exposant facultatif, préfixe facultatif, reste
// (l'unité éventuelle, contrôlée ensuite).
const RE_VALEUR = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))(?:[eE]([+-]?\d+))?([pnuµμmkMG])?(.*)$/;


// ═══════════════════════════════════════════════════════════════════════
//  lireValeur(texte, options) → { ok, valeur, erreur }
//
//  options.unite  : unité attendue (« F », « H », « Ω », « Hz », « V »…) ;
//                   si le texte en porte une autre, c'est une erreur.
//  options.min / options.max : bornes incluses (erreur « hors bornes »).
//
//  La valeur est reconstruite en TEXTE (« 139.5e-9 ») puis lue par
//  parseFloat, au lieu de multiplier 139,5 par 10⁻⁹ : la multiplication
//  donne 1,3950000000000001e-7 au lieu du double le plus proche de 139,5 n,
//  et l'aller-retour écriture → lecture d'une signature ne serait plus exact.
// ═══════════════════════════════════════════════════════════════════════
function lireValeur(texte, options) {
  const opt = options || {};
  // Espaces ordinaires, insécables et fines ignorés ; virgule décimale → point
  const brut = String(texte == null ? '' : texte).replace(/[\s\u00a0\u202f]+/g, '');
  if (brut === '') return { ok: false, valeur: NaN, erreur: trad('valeur vide') };

  const m = RE_VALEUR.exec(brut.replace(',', '.'));
  if (!m) return { ok: false, valeur: NaN, erreur: trad('valeur illisible (« {a} »)', { a: brut }) };

  const [, mantisse, expTexte, prefixe, reste] = m;

  // ── Unité éventuelle ──
  if (reste !== '') {
    const unite = UNITES_CANONIQUES[reste === 'Ω' ? 'Ω' : reste.toUpperCase()];
    if (!unite) return { ok: false, valeur: NaN, erreur: trad('valeur illisible (« {a} »)', { a: brut }) };
    if (opt.unite && unite !== opt.unite) {
      return { ok: false, valeur: NaN, erreur: trad('unité attendue : {a} (« {b} »)', { a: opt.unite, b: brut }) };
    }
  }

  // ── Valeur : exposant total = exposant écrit + exposant du préfixe ──
  const exposant = (expTexte ? parseInt(expTexte, 10) : 0) + (prefixe ? EXPOSANT_PREFIXE[prefixe] : 0);
  const valeur = parseFloat(mantisse + 'e' + exposant);
  if (!isFinite(valeur)) return { ok: false, valeur: NaN, erreur: trad('valeur illisible (« {a} »)', { a: brut }) };

  // ── Bornes ──
  if (opt.min != null && valeur < opt.min) {
    return { ok: false, valeur, erreur: trad('valeur trop petite (minimum {a})', { a: fmtValeur(opt.min, opt.unite || '') }) };
  }
  if (opt.max != null && valeur > opt.max) {
    return { ok: false, valeur, erreur: trad('valeur trop grande (maximum {a})', { a: fmtValeur(opt.max, opt.unite || '') }) };
  }
  return { ok: true, valeur, erreur: null };
}


// ═══════════════════════════════════════════════════════════════════════
//  Écriture avec préfixe SI (notation ingénieur)
//
//  _mantissePrefixe(v, chiffres) → { texte, prefixe }
//  Travaille sur l'écriture décimale de v (toExponential) et déplace la
//  virgule dans la chaîne : aucune division flottante, donc pas de
//  « 139,49999999 » parasite.
// ═══════════════════════════════════════════════════════════════════════
function _mantissePrefixe(v, chiffres) {
  const s = Math.abs(v).toExponential(chiffres - 1);   // « 1.39500e-7 »
  const [mant, expTexte] = s.split('e');
  const exp = parseInt(expTexte, 10);
  let exp3 = Math.floor(exp / 3) * 3;
  exp3 = Math.max(-12, Math.min(9, exp3));
  let chiffresTexte = mant.replace('.', '');          // « 139500 »
  let pos = 1 + (exp - exp3);                          // place de la virgule
  if (pos <= 0) { chiffresTexte = '0'.repeat(1 - pos) + chiffresTexte; pos = 1; }
  if (pos > chiffresTexte.length) chiffresTexte += '0'.repeat(pos - chiffresTexte.length);
  const entier = chiffresTexte.slice(0, pos).replace(/^0+(?=\d)/, '');
  const decimales = chiffresTexte.slice(pos).replace(/0+$/, '');
  return {
    texte: (v < 0 ? '-' : '') + (decimales ? entier + '.' + decimales : entier),
    prefixe: PREFIXE_DE_EXPOSANT[String(exp3)]
  };
}

// Valeur affichée : « 139,5 nF », « 4,7 kΩ », « 100 Ω ». 4 chiffres
// significatifs au plus, zéros inutiles retirés.
function fmtValeur(v, unite, chiffres) {
  if (!isFinite(v)) return '—';
  const u = unite || '';
  if (v === 0) return '0' + (u ? ' ' + u : '');
  const r = _mantissePrefixe(v, chiffres || 4);
  const suffixe = r.prefixe + u;
  return r.texte.replace('.', I18n.virgule) + (suffixe ? ' ' + suffixe : '');
}

// Valeur écrite dans une signature lisible : « 139,5n », « 1µ », « 100m ».
// 6 chiffres significatifs : assez pour toute valeur tapée à la main.
function fmtValeurSignature(v) {
  if (v === 0) return '0';
  const r = _mantissePrefixe(v, 6);
  return r.texte.replace('.', ',') + r.prefixe;
}


// ═══════════════════════════════════════════════════════════════════════
//  fmtSig3 — 3 chiffres significatifs, virgule française
//  (repris de condensateur/js/sim.js, cf. son ARCHITECTURE.md)
// ═══════════════════════════════════════════════════════════════════════
function toSuperscript(n) {
  const sup = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
                '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return String(n).split('').map(c => sup[c] || c).join('');
}

function fmtSig3(value) {
  if (!isFinite(value) || value === 0) return '0';
  const neg = value < 0;
  const av  = Math.abs(value);
  if (av < 1e-300) return '0';
  let out;
  if (av >= 0.01 && av < 1000) {
    const magnitude = Math.floor(Math.log10(av));
    const decimals  = Math.max(0, 2 - magnitude);
    out = av.toFixed(decimals);
  } else {
    let exp = Math.floor(Math.log10(av));
    let mStr = (av / Math.pow(10, exp)).toFixed(2);
    if (parseFloat(mStr) >= 10) { exp += 1; mStr = (av / Math.pow(10, exp)).toFixed(2); }
    out = mStr + '×10' + toSuperscript(exp);
  }
  out = out.replace('.', I18n.virgule);
  return neg ? '-' + out : out;
}

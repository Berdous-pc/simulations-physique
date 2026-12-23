// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  catalogue.js — Catalogue des composants (socle commun des pages de
//  circuits ; chargé après valeurs.js)
//
//  Chaque type de composant est décrit UNE fois ici : mot-clé de la
//  signature, préfixe des identifiants, bornes, lecture et écriture de ses
//  valeurs, valeurs par défaut (pour l'éditeur). Une page choisit les types
//  qu'elle accepte (option `types` de lireSignature) ; le moteur de calcul,
//  lui, reste propre à chaque page.
//
//  Modèle d'un élément (objet simple, copiable par JSON) :
//    { id: 'R1', type: 'R', a: [x, y], b: [x, y], val: 100 }
//  - dipôle : bornes a et b, à 2 pas de grille, alignées ;
//  - fil (W) : a et b alignés, longueur ≥ 1 ;
//  - inverseur (K à 3 points) : commun c, contacts p1 et p2 ;
//  - masse (M) : un point p.
//
//  Conventions d'orientation (convention récepteur partout) :
//  - générateur, pile : b est la borne + ;
//  - diode, DEL : a = anode, b = cathode (passante de a vers b) ;
//  - ampèremètre : a = borne A, b = COM ; il affiche le courant qui entre
//    par A ; voltmètre : a = borne V, b = COM ; il affiche V(V) − V(COM).
// ═══════════════════════════════════════════════════════════════════════

// Bornes physiques acceptées à la lecture d'une signature (plus larges
// que celles des curseurs des pages)
const BORNES_VALEURS = {
  R:  { unite: 'Ω',  min: 0,     max: 1e7  },
  L:  { unite: 'H',  min: 1e-6,  max: 100  },
  r:  { unite: 'Ω',  min: 0,     max: 1e4  },
  C:  { unite: 'F',  min: 1e-12, max: 1    },
  E:  { unite: 'V',  min: -1000, max: 1000 },
  f:  { unite: 'Hz', min: 1e-3,  max: 1e6  },
  o:  { unite: 'V',  min: -1000, max: 1000 },
  Un: { unite: 'V',  min: 0.1,   max: 1000 },   // tension nominale d'une lampe
  In: { unite: 'A',  min: 1e-3,  max: 100  },   // intensité nominale d'une lampe, d'un moteur ; calibre d'un fusible
  Us: { unite: 'V',  min: 0,     max: 5    },   // seuil d'une diode
  U0: { unite: 'V',  min: 0,     max: 1000 }    // tension d'un condensateur au départ
};

// Nom d'un nœud (point nommé du circuit) : une lettre, puis au plus deux
// lettres ou chiffres et deux apostrophes (A, B1, A', A'')
const RE_NOM_NOEUD = /^[A-Za-z][A-Za-z0-9]{0,2}'{0,2}$/;

const FORMES_GBF = {
  continu: 'continu', sin: 'sin', sinus: 'sin',
  creneau: 'creneau', 'créneau': 'creneau', triangle: 'triangle'
};

// DEL : tension de seuil (V) et couleur d'éclairage. Noms acceptés au
// masculin et au féminin, écrits au féminin (« DEL rouge »).
const COULEURS_DEL = {
  rouge:   { nom: trad('rouge'), seuil: 1.8, couleur: '#e02020' },
  jaune:   { nom: trad('jaune'), seuil: 2.0, couleur: '#f0c000' },
  verte:   { nom: trad('verte'), seuil: 2.1, couleur: '#20b040' },
  bleue:   { nom: trad('bleue'), seuil: 3.0, couleur: '#2060e0' },
  blanche: { nom: trad('blanche'), seuil: 3.1, couleur: '#f4f4ff' }
};
const ALIAS_DEL = { vert: 'verte', bleu: 'bleue', blanc: 'blanche' };

// Moteurs et fusibles proposés dans la bulle de réglage
const MOTEURS_USUELS = [{ Un: 6, In: 0.2 }, { Un: 3, In: 0.3 }, { Un: 4.5, In: 0.25 }, { Un: 12, In: 0.15 }];
const CALIBRES_FUSIBLE = [0.1, 0.2, 0.5, 1, 2];
// Lampes proposées dans la bulle de réglage (tension et intensité nominales)
const LAMPES_USUELLES = [
  { Un: 6,   In: 0.1 }, { Un: 6,   In: 0.3 }, { Un: 3.5, In: 0.2 },
  { Un: 3.8, In: 0.3 }, { Un: 12,  In: 0.1 }, { Un: 2.5, In: 0.2 }
];

// Points d'un élément, dans l'ordre de ses bornes
function bornesDe(el) {
  switch (el.type) {
    case 'K': return el.c ? [el.c, el.p1, el.p2] : [el.a, el.b];
    case 'M': return [el.p];
    default:  return [el.a, el.b];
  }
}


// ═══════════════════════════════════════════════════════════════════════
//  Catalogue
//
//  Champs de chaque entrée :
//    nom        : nom affiché (palette, messages)
//    prefixe    : préfixe des identifiants (R1, R2…). Deux types peuvent
//                 partager un préfixe (lampe et bobine : L) : le compteur
//                 est tenu par préfixe, les identifiants restent uniques
//    geometrie  : 'dipole' | 'fil' | 'point' | 'interrupteur' (2 ou 3 points)
//    lire(ctx, el)   : lit les valeurs (ctx.pos, ctx.nom, ctx.lire, ctx.err) ;
//                      renvoie false en cas d'erreur
//    ecrire(el, v)   : champs écrits après les points (v : écriture d'une
//                      valeur, avec unité en forme lisible)
//    defaut()        : valeurs d'un composant neuf (éditeur)
//    reglages        : champs réglables dans la bulle de l'éditeur :
//                      { cle, nom, borne (clé de BORNES_VALEURS), curseur? }
//                      curseur : { min, max, log } (complément du champ)
//    etiquette(el)   : valeur affichée à côté du symbole (« 100 Ω »)
// ═══════════════════════════════════════════════════════════════════════
const CATALOGUE = {

  W: {
    nom: trad('Fil'), prefixe: 'W', geometrie: 'fil',
    lire(ctx) { if (ctx.args.length) { ctx.err(trad('un fil ne porte pas de valeur')); return false; } return true; },
    ecrire() { return []; },
    defaut() { return {}; },
    reglages: [],
    etiquette() { return ''; }
  },

  M: {
    nom: trad('Masse'), prefixe: 'M', geometrie: 'point',
    lire(ctx) { if (ctx.args.length) { ctx.err(trad('une masse ne porte pas de valeur')); return false; } return true; },
    ecrire() { return []; },
    defaut() { return {}; },
    reglages: [],
    etiquette() { return ''; }
  },

  R: {
    // {c}, vide : le composant et la grandeur n'ont pas le même nom en anglais
    nom: trad('Résistance{c}', { c: '' }), prefixe: 'R', geometrie: 'dipole',
    lire(ctx, el) {
      if (!ctx.attendre(1, trad('une valeur (ex. « 100 »)'))) return false;
      el.val = ctx.lire(ctx.pos[0], 'R', trad('résistance'));
      return el.val !== null;
    },
    ecrire(el, v) { return [v(el.val, 'Ω')]; },
    defaut() { return { val: 100 }; },
    reglages: [{ cle: 'val', nom: trad('Résistance'), borne: 'R', curseur: { min: 1, max: 1e6, log: true } }],
    etiquette(el) { return fmtValeur(el.val, 'Ω', 3); }
  },

  LAMPE: {
    nom: trad('Lampe'), prefixe: 'L', geometrie: 'dipole',
    // « LAMPE a b 6V 0,1A » : tension et intensité nominales
    lire(ctx, el) {
      if (!ctx.attendre(2, trad('la tension et l\'intensité nominales (ex. « 6V 0,1A »)'))) return false;
      el.Un = ctx.lire(ctx.pos[0], 'Un', trad('tension nominale'));
      el.In = ctx.lire(ctx.pos[1], 'In', trad('intensité nominale'));
      return el.Un !== null && el.In !== null;
    },
    ecrire(el, v) { return [v(el.Un, 'V'), v(el.In, 'A')]; },
    defaut() { return { Un: 6, In: 0.1 }; },
    reglages: [{ cle: 'Un', nom: trad('Tension nominale'), borne: 'Un' }, { cle: 'In', nom: trad('Intensité nominale'), borne: 'In' }],
    choixLampe: true,
    etiquette() { return ''; }   // modèle choisi dans la bulle, pas affiché sur le schéma
  },

  L: {
    nom: trad('Bobine'), prefixe: 'L', geometrie: 'dipole',
    lire(ctx, el) {
      if (!ctx.attendre(1, trad('une valeur, et éventuellement « r=… »'))) return false;
      el.val = ctx.lire(ctx.pos[0], 'L', 'inductance');
      el.r = ctx.nom.r != null ? ctx.lire(ctx.nom.r, 'r', trad('résistance interne r')) : 0;
      return el.val !== null && el.r !== null;
    },
    ecrire(el, v) { const c = [v(el.val, 'H')]; if (el.r) c.push('r=' + v(el.r)); return c; },
    defaut() { return { val: 0.1, r: 0 }; },
    reglages: [{ cle: 'val', nom: trad('Inductance'), borne: 'L' }, { cle: 'r', nom: trad('Résistance interne'), borne: 'r' }],
    etiquette(el) { return fmtValeur(el.val, 'H', 3) + (el.r ? trad(' ;') + ' ' + fmtValeur(el.r, 'Ω', 3) : ''); }
  },

  C: {
    nom: trad('Condensateur'), prefixe: 'C', geometrie: 'dipole',
    // « C a b 1000µ », ou « C a b 1000µ u=6V » : chargé au départ sous
    // u = V(a) − V(b) (déchargé par défaut ; borne + du côté a)
    lire(ctx, el) {
      if (!ctx.attendre(1, trad('une valeur (ex. « 1000µ »)'))) return false;
      el.val = ctx.lire(ctx.pos[0], 'C', trad('capacité'));
      el.u0 = ctx.nom.u != null ? ctx.lire(ctx.nom.u, 'U0', trad('tension au départ u')) : 0;
      return el.val !== null && el.u0 !== null;
    },
    ecrire(el, v) { return el.u0 ? [v(el.val, 'F'), 'u=' + v(el.u0, 'V')] : [v(el.val, 'F')]; },
    defaut() { return { val: 1e-3, u0: 0 }; },
    reglages: [{ cle: 'val', nom: trad('Capacité'), borne: 'C' }],
    choixCharge: true,
    etiquette(el) { return fmtValeur(el.val, 'F', 3) + (el.u0 ? ' ' + trad('– chargé à {a}', { a: fmtValeur(el.u0, 'V', 3) }) : ''); }
  },

  G: {
    nom: trad('Générateur'), prefixe: 'G', geometrie: 'dipole',
    // « G a b continu 6V », « G a b 6V » (continu sous-entendu),
    // « G a b sin 5V 500Hz [o=…] ». Formes permises : option formesGBF.
    lire(ctx, el) {
      let pos = ctx.pos;
      if (pos.length === 1 && lireValeur(pos[0], { unite: 'V' }).ok) pos = ['continu', pos[0]];
      const forme = FORMES_GBF[(pos[0] || '').toLowerCase()];
      const permises = ctx.options.formesGBF || ['continu', 'sin', 'creneau', 'triangle'];
      if (!forme || !permises.includes(forme)) {
        ctx.err(permises.length === 1 ? trad('attendu : la f.é.m. (ex. « 6V »)')
          : trad('forme du générateur : {a}', { a: permises.join(', ') }));
        return false;
      }
      el.forme = forme;
      if (forme === 'continu') {
        if (pos.length !== 2) { ctx.err(trad('attendu : la f.é.m. (ex. « 6V »)')); return false; }
        el.E = ctx.lire(pos[1], 'E', trad('f.é.m.'));
        el.f = 0;
      } else {
        if (pos.length !== 3) { ctx.err(trad('attendu : {a}, puis l\'amplitude et la fréquence (ex. « sin 5V 500Hz »)', { a: forme })); return false; }
        el.E = ctx.lire(pos[1], 'E', 'amplitude');
        el.f = ctx.lire(pos[2], 'f', trad('fréquence'));
        if (el.E !== null && el.E < 0) { ctx.err(trad('amplitude : valeur négative')); return false; }
      }
      el.o = ctx.nom.o != null ? ctx.lire(ctx.nom.o, 'o', trad('décalage o')) : 0;
      return el.E !== null && el.f !== null && el.o !== null;
    },
    ecrire(el, v, opt) {
      const continuSeul = opt.formesGBF && opt.formesGBF.length === 1;
      const c = continuSeul && el.forme === 'continu' ? [] : [el.forme];
      c.push(v(el.E, 'V'));
      if (el.forme !== 'continu') c.push(v(el.f, 'Hz'));
      if (el.o) c.push('o=' + v(el.o));
      return c;
    },
    defaut() { return { forme: 'continu', E: 6, f: 0, o: 0 }; },
    reglages: [{ cle: 'E', nom: trad('Tension E'), borne: 'E', curseur: { min: 0, max: 24, pas: 0.1 } }],
    etiquette(el) { return el.forme === 'continu' ? fmtValeur(el.E, 'V', 3) : el.forme + ' ' + fmtValeur(el.E, 'V', 3) + ' ' + fmtValeur(el.f, 'Hz', 3); }
  },

  PILE: {
    nom: trad('Pile'), prefixe: 'P', geometrie: 'dipole',
    // « PILE a b 4,5V r=1,5 » : f.é.m. et résistance interne (1,5 Ω par défaut)
    lire(ctx, el) {
      if (!ctx.attendre(1, trad('la f.é.m., et éventuellement « r=… » (ex. « 4,5V r=1,5 »)'))) return false;
      el.E = ctx.lire(ctx.pos[0], 'E', trad('f.é.m.'));
      el.r = ctx.nom.r != null ? ctx.lire(ctx.nom.r, 'r', trad('résistance interne r')) : 1.5;
      return el.E !== null && el.r !== null;
    },
    ecrire(el, v) { return [v(el.E, 'V'), 'r=' + v(el.r)]; },
    defaut() { return { E: 4.5, r: 1.5 }; },
    reglages: [{ cle: 'E', nom: trad('Tension E'), borne: 'E' }, { cle: 'r', nom: trad('Résistance interne r'), borne: 'r' }],
    etiquette(el) { return fmtValeur(el.E, 'V', 3) + trad(' ;') + ' r = ' + fmtValeur(el.r, 'Ω', 3); }
  },

  K: {
    nom: trad('Interrupteur'), prefixe: 'K', geometrie: 'interrupteur',
    // Interrupteur « K a b ferme|ouvert » ; inverseur « K c p1 p2 1|2 »
    lire(ctx, el) {
      const etat = (ctx.pos[0] || '').toLowerCase();
      if (el.c) {
        if (ctx.pos.length !== 1 || (etat !== '1' && etat !== '2')) { ctx.err(trad('position de l\'inverseur : 1 ou 2')); return false; }
        el.position = parseInt(etat, 10);
      } else {
        const ferme = { ferme: true, 'fermé': true, ouvert: false }[etat];
        if (ctx.pos.length !== 1 || ferme === undefined) { ctx.err(trad('état de l\'interrupteur : ferme ou ouvert')); return false; }
        el.ferme = ferme;
      }
      return true;
    },
    ecrire(el) { return [el.c ? String(el.position) : (el.ferme ? 'ferme' : 'ouvert')]; },
    defaut(inverseur) { return inverseur ? { position: 1 } : { ferme: false }; },
    reglages: [],
    etiquette() { return ''; }
  },

  D: {
    nom: trad('Diode'), prefixe: 'D', geometrie: 'dipole',
    // « D a b » ou « D a b 0,6V » (seuil)
    lire(ctx, el) {
      if (ctx.pos.length > 1) { ctx.err(trad('attendu : rien, ou la tension de seuil (ex. « 0,6V »)')); return false; }
      el.Us = ctx.pos.length ? ctx.lire(ctx.pos[0], 'Us', trad('tension de seuil')) : 0.6;
      return el.Us !== null;
    },
    ecrire(el, v) { return el.Us === 0.6 ? [] : [v(el.Us, 'V')]; },
    defaut() { return { Us: 0.6 }; },
    reglages: [{ cle: 'Us', nom: trad('Tension de seuil'), borne: 'Us' }],
    etiquette(el) { return el.Us === 0.6 ? '' : fmtValeur(el.Us, 'V', 3); }
  },

  MOTEUR: {
    nom: trad('Moteur'), prefixe: 'M', geometrie: 'dipole',
    // « MOTEUR a b 6V 0,2A » : tension et intensité nominales (à vide) ;
    // non polarisé : il tourne dans l'autre sens si on l'inverse
    lire(ctx, el) {
      if (!ctx.attendre(2, trad('la tension et l\'intensité nominales (ex. « 6V 0,2A »)'))) return false;
      el.Un = ctx.lire(ctx.pos[0], 'Un', trad('tension nominale'));
      el.In = ctx.lire(ctx.pos[1], 'In', trad('intensité nominale'));
      return el.Un !== null && el.In !== null;
    },
    ecrire(el, v) { return [v(el.Un, 'V'), v(el.In, 'A')]; },
    defaut() { return { Un: 6, In: 0.2 }; },
    reglages: [{ cle: 'Un', nom: trad('Tension nominale'), borne: 'Un' }, { cle: 'In', nom: trad('Intensité nominale'), borne: 'In' }],
    choixMoteur: true,
    etiquette() { return ''; }   // modèle choisi dans la bulle, comme la lampe
  },
  FUSIBLE: {
    nom: trad('Fusible'), prefixe: 'F', geometrie: 'dipole',
    // « FUSIBLE a b 0,5A » : calibre (il fond au-delà)
    lire(ctx, el) {
      if (!ctx.attendre(1, trad('le calibre (ex. « 0,5A »)'))) return false;
      el.In = ctx.lire(ctx.pos[0], 'In', 'calibre');
      return el.In !== null;
    },
    ecrire(el, v) { return [v(el.In, 'A')]; },
    defaut() { return { In: 0.5 }; },
    reglages: [{ cle: 'In', nom: trad('Calibre'), borne: 'In' }],
    choixCalibre: true,
    etiquette(el) { return fmtValeur(el.In, 'A', 3); }
  },
  DEL: {
    nom: trad('DEL'), prefixe: trad('DEL'), geometrie: 'dipole',
    // « DEL a b rouge »
    lire(ctx, el) {
      const mot = (ctx.pos[0] || '').toLowerCase();
      const couleur = COULEURS_DEL[mot] ? mot : ALIAS_DEL[mot];
      if (ctx.pos.length !== 1 || !couleur) { ctx.err(trad('couleur de la DEL : {a}', { a: Object.keys(COULEURS_DEL).join(', ') })); return false; }
      el.couleur = couleur;
      return true;
    },
    ecrire(el) { return [el.couleur]; },
    defaut() { return { couleur: 'rouge' }; },
    reglages: [],
    choixCouleur: true,
    etiquette() { return ''; }   // couleur visible au symbole allumé, choisie dans la bulle
  },

  A: {
    nom: trad('Ampèremètre'), prefixe: 'A', geometrie: 'dipole',
    lire(ctx) { if (ctx.args.length) { ctx.err(trad('un ampèremètre ne porte pas de valeur')); return false; } return true; },
    ecrire() { return []; },
    defaut() { return {}; },
    reglages: [],
    etiquette() { return ''; }
  },

  V: {
    nom: trad('Voltmètre'), prefixe: 'V', geometrie: 'dipole',
    lire(ctx) { if (ctx.args.length) { ctx.err(trad('un voltmètre ne porte pas de valeur')); return false; } return true; },
    ecrire() { return []; },
    defaut() { return {}; },
    reglages: [],
    etiquette() { return ''; }
  }
};

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  symboles.js — Dessin des symboles normalisés (socle commun des pages
//  de circuits ; chargé après catalogue.js)
//
//  dessinerSymbole(ctx, el, vue, opt)
//    vue : { pas, ox, oy } — un point de grille (x, y) est dessiné en
//          (ox + x·pas, oy + y·pas), en pixels CSS
//    opt : { couleur, etat, fantome }
//    etat (facultatif, fourni par la page, palier 3) :
//          { eclat, grillee, passante, lecture, texteLecture, charge }
//
//  Chaque dipôle est dessiné dans son repère propre : origine au milieu,
//  axe x de la borne a vers la borne b, demi-longueur = 1 pas. Les
//  épaisseurs et les tailles suivent le pas : le schéma est le même à
//  toute taille d'écran.
//  Lueurs en dégradé radial, jamais avec ctx.filter (ignoré par Safari).
// ═══════════════════════════════════════════════════════════════════════

const COULEURS_SCHEMA = {
  trait: '#2c3e50',
  selection: '#2a6aaa',
  grise: '#a8b0b8',
  plus: 'rgba(210,100,20,1)',
  moins: 'rgba(40,80,180,1)',
  borneA: '#cc2200',
  com: '#2c3e50',
  fond: '#fdf8f0'
};

const _px = (vue, p) => [vue.ox + p[0] * vue.pas, vue.oy + p[1] * vue.pas];

function epaisseurTrait(pas) { return Math.max(1.5, pas * 0.06); }

// Repère propre d'un dipôle : translate + rotate ; renvoie la demi-longueur L
function _repereDipole(ctx, el, vue) {
  const [ax, ay] = _px(vue, el.a), [bx, by] = _px(vue, el.b);
  ctx.translate((ax + bx) / 2, (ay + by) / 2);
  ctx.rotate(Math.atan2(by - ay, bx - ax));
  return Math.hypot(bx - ax, by - ay) / 2;
}

// Fils d'arrivée de part et d'autre d'un corps de demi-largeur s (côté a
// à gauche du repère). Avec la couleur des nœuds, chaque patte prend la
// couleur du nœud de sa borne (ctx._teintesPattes = [a, b], posé par
// dessinerSymbole) ; le corps reste dans la couleur du trait.
function _arrivees(ctx, L, s) {
  const t = ctx._teintesPattes;
  if (!t) {
    ctx.beginPath();
    ctx.moveTo(-L, 0); ctx.lineTo(-s, 0);
    ctx.moveTo(s, 0); ctx.lineTo(L, 0);
    ctx.stroke();
    return;
  }
  const trait = ctx.strokeStyle;
  for (const [x0, x1, c] of [[-L, -s, t[0]], [s, L, t[1]]]) {
    ctx.strokeStyle = c || trait;
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.stroke();
  }
  ctx.strokeStyle = trait;
}

// Lueur autour des lampes et DEL allumées (affichage.lueur === false : aucune ;
// en montage, l'ampoule ou le dôme restent allumés ; en schéma, symboles
// sans couleur : rond de la lampe et triangle de la DEL blancs) ; réglé par
// l'éditeur à chaque dessin
const LUEURS = { actives: true };
function _lueur(ctx, x, y, r, couleur, force) {
  if (!LUEURS.actives) return;
  const a = Math.max(0, Math.min(1, force));
  if (a <= 0.01) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, couleur.replace('ALPHA', (0.85 * a).toFixed(3)));
  g.addColorStop(0.45, couleur.replace('ALPHA', (0.45 * a).toFixed(3)));
  g.addColorStop(1, couleur.replace('ALPHA', '0'));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
}

// Texte qui reste à l'endroit quel que soit le sens du repère
// (ctx._dpr : facteur devicePixelRatio posé par celui qui a préparé le canvas)
function _texteDroit(ctx, texte, x, y) {
  const m = ctx.getTransform(), d = ctx._dpr || 1;
  const X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f;
  ctx.save();
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.fillText(texte, X / d, Y / d);
  ctx.restore();
}

// Texte centré au pixel près sur (x, y) : sur la boîte réelle des glyphes
// (textBaseline 'middle' place une majuscule trop bas), à l'écran, donc le
// même centrage quelle que soit l'orientation du repère
function _texteCentre(ctx, texte, x, y) {
  const m = ctx.getTransform(), d = ctx._dpr || 1;
  const X = (m.a * x + m.c * y + m.e) / d, Y = (m.b * x + m.d * y + m.f) / d;
  ctx.save();
  ctx.setTransform(d, 0, 0, d, 0, 0);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const t = ctx.measureText(texte);
  const gx = (t.actualBoundingBoxRight - t.actualBoundingBoxLeft) / 2;
  const gy = (t.actualBoundingBoxAscent - t.actualBoundingBoxDescent) / 2;
  ctx.fillText(texte, X - gx, Y + gy);
  ctx.restore();
}


// ═══════════════════════════════════════════════════════════════════════
//  Symboles
// ═══════════════════════════════════════════════════════════════════════
const DESSINS = {

  W(ctx, el, vue) {
    const [ax, ay] = _px(vue, el.a), [bx, by] = _px(vue, el.b);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  },

  M(ctx, el, vue) {
    const [x, y] = _px(vue, el.p), p = vue.pas;
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x, y + 0.3 * p);
    ctx.moveTo(x - 0.3 * p, y + 0.3 * p); ctx.lineTo(x + 0.3 * p, y + 0.3 * p);
    ctx.moveTo(x - 0.2 * p, y + 0.42 * p); ctx.lineTo(x + 0.2 * p, y + 0.42 * p);
    ctx.moveTo(x - 0.1 * p, y + 0.54 * p); ctx.lineTo(x + 0.1 * p, y + 0.54 * p);
    ctx.stroke();
  },

  R(ctx, el, vue) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, s = 0.6 * p;
    _arrivees(ctx, L, s);
    ctx.fillStyle = COULEURS_SCHEMA.fond;
    ctx.fillRect(-s, -0.22 * p, 2 * s, 0.44 * p);
    ctx.strokeRect(-s, -0.22 * p, 2 * s, 0.44 * p);
  },

  LAMPE(ctx, el, vue, opt) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, r = 0.38 * p;
    const e = opt.etat || {};
    _lueur(ctx, 0, 0, 1.6 * p * Math.min(1.3, 0.55 + 0.6 * Math.sqrt(e.eclat || 0)), 'rgba(255,214,60,ALPHA)', Math.sqrt(e.eclat || 0));
    _arrivees(ctx, L, r);
    ctx.fillStyle = e.grillee ? '#5a5a5a' : (e.eclat > 0.02 && LUEURS.actives ? 'rgba(255,240,170,' + Math.min(1, e.eclat).toFixed(3) + ')' : COULEURS_SCHEMA.fond);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    const k = r * Math.SQRT1_2;
    ctx.beginPath();
    ctx.moveTo(-k, -k); ctx.lineTo(k, k); ctx.moveTo(-k, k); ctx.lineTo(k, -k);
    ctx.stroke();
  },

  // Moteur : cercle et lettre M (toujours droite)
  MOTEUR(ctx, el, vue) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, r = 0.38 * p;
    _arrivees(ctx, L, r);
    ctx.fillStyle = COULEURS_SCHEMA.fond;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.font = 'bold ' + Math.max(8, Math.round(0.42 * p)) + 'px "Segoe UI", sans-serif';
    _texteCentre(ctx, 'M', 0, 0);
  },

  // Fusible : rectangle traversé par le fil ; fondu, le fil est coupé
  FUSIBLE(ctx, el, vue, opt) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, s = 0.6 * p, h = 0.2 * p;
    const fondu = opt.etat && opt.etat.grillee;
    _arrivees(ctx, L, s);
    ctx.fillStyle = COULEURS_SCHEMA.fond;
    ctx.fillRect(-s, -h, 2 * s, 2 * h);
    ctx.strokeRect(-s, -h, 2 * s, 2 * h);
    ctx.beginPath();
    if (fondu) { ctx.moveTo(-s, 0); ctx.lineTo(-0.12 * p, 0.04 * p); ctx.moveTo(0.12 * p, -0.04 * p); ctx.lineTo(s, 0); }
    else { ctx.moveTo(-s, 0); ctx.lineTo(s, 0); }
    ctx.stroke();
  },

  C(ctx, el, vue, opt) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, g = 0.13 * p, h = 0.42 * p;
    _arrivees(ctx, L, g);
    ctx.save();
    ctx.lineWidth = epaisseurTrait(p) * 1.8;
    ctx.beginPath();
    ctx.moveTo(-g, -h); ctx.lineTo(-g, h);
    ctx.moveTo(g, -h); ctx.lineTo(g, h);
    ctx.stroke();
    ctx.restore();
    // Signes + / − des armatures : charge calculée (opacité ∝ charge) ou, sans
    // calcul, charge au départ (u0 > 0 : + du côté a)
    const q = opt.etat ? opt.etat.charge : (el.u0 > 0 ? 1 : 0);
    if (q && Math.abs(q) > 0.02) {
      ctx.save();
      ctx.font = 'bold ' + Math.round(0.34 * p) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha = Math.min(1, Math.abs(q));
      ctx.fillStyle = COULEURS_SCHEMA.plus;
      _texteDroit(ctx, '+', (q > 0 ? -1 : 1) * 0.38 * p, -0.55 * p);
      ctx.fillStyle = COULEURS_SCHEMA.moins;
      _texteDroit(ctx, '−', (q > 0 ? 1 : -1) * 0.38 * p, -0.55 * p);
      ctx.restore();
    }
  },

  // Générateur idéal de tension : cercle traversé par le fil, + du côté b
  G(ctx, el, vue) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, r = 0.38 * p;
    _arrivees(ctx, L, r);
    ctx.fillStyle = COULEURS_SCHEMA.fond;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.stroke();
    _signesPlusMoins(ctx, p, 0.62 * p);
  },

  // Pile : grande plaque fine (+, côté b) et petite plaque épaisse (−)
  PILE(ctx, el, vue) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, g = 0.1 * p;
    _arrivees(ctx, L, g);
    ctx.save();
    ctx.lineWidth = epaisseurTrait(p);
    ctx.beginPath(); ctx.moveTo(g, -0.42 * p); ctx.lineTo(g, 0.42 * p); ctx.stroke();
    ctx.lineWidth = epaisseurTrait(p) * 2.6;
    ctx.beginPath(); ctx.moveTo(-g, -0.22 * p); ctx.lineTo(-g, 0.22 * p); ctx.stroke();
    ctx.restore();
    _signesPlusMoins(ctx, p, 0.42 * p);
  },

  K(ctx, el, vue) {
    const p = vue.pas;
    if (el.c) {
      // Inverseur : lame du commun vers le contact actif
      // Chaque borne a un plot à 0,45 pas vers l'intérieur, sur la droite
      // qui la joint au commun ; la lame va du plot du commun au plot actif.
      const c = _px(vue, el.c), p1 = _px(vue, el.p1), p2 = _px(vue, el.p2);
      const vers = (q, cible) => {
        const vx = cible[0] - q[0], vy = cible[1] - q[1], m = Math.hypot(vx, vy) || 1;
        return [q[0] + vx / m * 0.45 * p, q[1] + vy / m * 0.45 * p];
      };
      const k1 = vers(p1, c), k2 = vers(p2, c);
      const kc = vers(c, [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2]);
      const actif = el.position === 2 ? k2 : k1;
      // Trois pattes (couleur de leur nœud si l'option est active), puis la lame
      const t = ctx._teintesPattes || [], trait = ctx.strokeStyle;
      for (const [q, k, coul] of [[c, kc, t[2]], [p1, k1, t[0]], [p2, k2, t[1]]]) {
        ctx.strokeStyle = coul || trait;
        ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(k[0], k[1]); ctx.stroke();
      }
      // Lame : couleur du commun quand il est relié au contact actif
      const ta = el.position === 2 ? t[1] : t[0];
      ctx.strokeStyle = t[2] && t[2] === ta ? t[2] : trait;
      ctx.beginPath(); ctx.moveTo(kc[0], kc[1]); ctx.lineTo(actif[0], actif[1]); ctx.stroke();
      ctx.strokeStyle = trait;
      _plotsContact(ctx, [kc, k1, k2], p);
      return;
    }
    const L = _repereDipole(ctx, el, vue), s = 0.5 * p;
    _arrivees(ctx, L, s);
    // Fermé, avec la couleur des nœuds : la lame prend la couleur commune
    const t = ctx._teintesPattes, trait = ctx.strokeStyle;
    if (el.ferme && t && t[0] && t[0] === t[1]) ctx.strokeStyle = t[0];
    ctx.beginPath();
    if (el.ferme) { ctx.moveTo(-s, 0); ctx.lineTo(s, 0); }
    else { ctx.moveTo(-s, 0); ctx.lineTo(s * 0.85, -0.5 * p); }
    ctx.stroke();
    ctx.strokeStyle = trait;
    _plotsContact(ctx, [[-s, 0], [s, 0]], p);
  },

  D(ctx, el, vue, opt) { _diode(ctx, el, vue, opt, false); },
  DEL(ctx, el, vue, opt) { _diode(ctx, el, vue, opt, true); },

  A(ctx, el, vue, opt) { _appareil(ctx, el, vue, opt, 'A'); },
  V(ctx, el, vue, opt) { _appareil(ctx, el, vue, opt, 'V'); },

  // Bobine (page RLC) : rectangle plein (norme européenne)
  L(ctx, el, vue) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, s = 0.6 * p;
    _arrivees(ctx, L, s);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fillRect(-s, -0.18 * p, 2 * s, 0.36 * p);
  }
};

function _signesPlusMoins(ctx, p, d) {
  ctx.save();
  ctx.font = 'bold ' + Math.round(0.36 * p) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = COULEURS_SCHEMA.plus;
  _texteDroit(ctx, '+', d, -0.42 * p);
  ctx.fillStyle = COULEURS_SCHEMA.moins;
  _texteDroit(ctx, '−', -d, -0.42 * p);
  ctx.restore();
}

function _plotsContact(ctx, pts, p) {
  ctx.save();
  ctx.fillStyle = COULEURS_SCHEMA.fond;
  for (const q of pts) { ctx.beginPath(); ctx.arc(q[0], q[1], 0.07 * p, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

function _diode(ctx, el, vue, opt, del) {
  const L = _repereDipole(ctx, el, vue), p = vue.pas, s = 0.3 * p, h = 0.3 * p;
  const e = opt.etat || {};
  const couleur = del ? COULEURS_DEL[el.couleur] : null;
  if (del && e.eclat > 0.01 && !e.grillee) {
    const c = couleur.couleur, rgb = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    _lueur(ctx, 0, 0, 1.3 * p, 'rgba(' + rgb.join(',') + ',ALPHA)', Math.min(1, e.eclat));
  }
  _arrivees(ctx, L, s);
  ctx.beginPath();
  ctx.moveTo(-s, -h); ctx.lineTo(s, 0); ctx.lineTo(-s, h); ctx.closePath();
  ctx.fillStyle = e.grillee ? '#5a5a5a'
    : (del && LUEURS.actives ? (e.eclat > 0.01 ? couleur.couleur : _pastel(couleur.couleur)) : COULEURS_SCHEMA.fond);
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s, -h); ctx.lineTo(s, h); ctx.stroke();
  if (del) {
    // Deux flèches de lumière émise
    ctx.save();
    ctx.lineWidth = epaisseurTrait(p) * 0.8;
    for (const dx of [-0.12, 0.14]) {
      const x0 = dx * p, y0 = -0.38 * p, x1 = x0 + 0.24 * p, y1 = y0 - 0.24 * p;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x1, y1); ctx.lineTo(x1 - 0.11 * p, y1 + 0.02 * p);
      ctx.moveTo(x1, y1); ctx.lineTo(x1 - 0.02 * p, y1 + 0.11 * p);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Couleur éteinte d'une DEL : sa teinte, très claire
function _pastel(c) {
  const rgb = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  return 'rgb(' + rgb.map(v => Math.round(v + (255 - v) * 0.75)).join(',') + ')';
}

function _appareil(ctx, el, vue, opt, lettre) {
  const L = _repereDipole(ctx, el, vue), p = vue.pas, r = 0.38 * p;
  _arrivees(ctx, L, r);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.font = 'bold ' + Math.round(0.42 * p) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  _texteCentre(ctx, lettre, 0, 0);
  // Bornes : A ou V (rouge) du côté a, COM (noire) du côté b
  ctx.font = 'bold ' + Math.round(0.2 * p) + 'px sans-serif';
  ctx.fillStyle = COULEURS_SCHEMA.borneA;
  _texteDroit(ctx, lettre, -0.62 * p, 0.3 * p);
  ctx.fillStyle = COULEURS_SCHEMA.com;
  _texteDroit(ctx, 'COM', 0.62 * p, 0.3 * p);
  ctx.restore();
}


// ═══════════════════════════════════════════════════════════════════════
//  Vue « Montage » : les composants dessinés comme sur la paillasse, sur
//  les mêmes bornes que le schéma (même grille, même calcul). Règles :
//  - ce qui porte du texte (générateur, pile, multimètres) tourne au plus
//    d'un quart de tour : jamais à l'envers (texte lu de bas en haut) ;
//  - le dessin tourne d'un bloc avec le composant (molette, R) : son
//    « dessus » (ampoule, dôme, levier, écran…) est à gauche du sens a → b,
//    à droite si el.retourne ; seuls les boîtiers à écran (générateur,
//    multimètres) restent droits sur une branche horizontale ;
//  - Inverser (bulle) échange les bornes d'un composant polarisé sans le
//    déplacer ni changer le côté de son dessin (a ↔ b, el.retourne basculé) ;
//  - polarité lisible : + et − en grand sur le générateur, la pile, la DEL ;
//  - multimètres et générateur : câble rouge ou noir de chaque borne
//    jusqu'à sa douille, par-dessus le boîtier ;
//  - fils : câbles (couleur du nœud si l'option est active).
//  La masse et la bobine gardent leur symbole.
// ═══════════════════════════════════════════════════════════════════════
const MONTAGE = {
  cable: '#2c5fa8',
  rouge: '#c62828',
  noir: '#222222'
};

// Débord d'un dessin de part et d'autre de l'axe (pas), dans son repère :
// [vers le haut du dessin, vers le bas]
const DEBORDS_MONTAGE = {
  R: [0.25, 0.25], C: [0.9, 0.2], D: [0.15, 0.15], LAMPE: [0.96, 0.2], DEL: [0.74, 0.2],
  MOTEUR: [0.98, 0.2], FUSIBLE: [0.5, 0.2],
  K: [0.62, 0.22], G: [0.54, 0.56], A: [0.54, 0.56], V: [0.54, 0.56], PILE: [0.68, 0.48]
};
// Composants polarisés : le bouton Inverser échange leurs bornes
const INVERSABLES = ['G', 'PILE', 'A', 'V', 'D', 'DEL', 'MOTEUR'];   // moteur : sens de rotation
function inversable(el) { return !!el.a && !el.c && INVERSABLES.includes(el.type); }
const BOITIERS = ['G', 'A', 'V'];

// Direction, à l'écran, du « dessus » d'un dessin de montage : à gauche du
// sens a → b (repère du dipôle, −y), à droite si el.retourne → [ux, uy]
function dessusMontage(el) {
  const ang = Math.atan2(el.b[1] - el.a[1], el.b[0] - el.a[0]), k = el.retourne ? -1 : 1;
  return [Math.round(k * Math.sin(ang)), Math.round(-k * Math.cos(ang))];
}

// Débord d'un dipôle à l'écran, perpendiculairement à son axe (pas) :
// { haut, bas } (horizontal) ou { gauche, droite } (vertical) ; null si le
// type garde son symbole (masse, bobine, inverseur)
function debordMontage(el) {
  const d = !el.c && el.a && DEBORDS_MONTAGE[el.type];
  if (!d) return null;
  let [ux, uy] = dessusMontage(el);
  if (BOITIERS.includes(el.type) && el.a[1] === el.b[1]) uy = -1;   // boîtier toujours droit
  if (el.a[1] === el.b[1]) return uy < 0 ? { haut: d[0], bas: d[1], gauche: 0, droite: 0 } : { haut: d[1], bas: d[0], gauche: 0, droite: 0 };
  return ux < 0 ? { haut: 0, bas: 0, gauche: d[0], droite: d[1] } : { haut: 0, bas: 0, gauche: d[1], droite: d[0] };
}

function _cable(ctx, pts, couleur, ep, p) {
  const e = ep * p, o = Math.max(1, 0.03 * p);
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const trace = (dx, dy) => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)); ctx.stroke(); };
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = e + 1; trace(o * 0.7, o);
  ctx.strokeStyle = couleur; ctx.lineWidth = e; trace(0, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.33)'; ctx.lineWidth = e * 0.28; trace(-o * 0.5, -o * 0.5);
  ctx.restore();
}
function _patte(ctx, x0, y0, x1, y1, p) {
  ctx.save(); ctx.lineCap = 'round';
  ctx.strokeStyle = '#8a8f94'; ctx.lineWidth = Math.max(1.2, 0.07 * p);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = '#dde1e4'; ctx.lineWidth = Math.max(0.5, 0.022 * p);
  ctx.beginPath(); ctx.moveTo(x0, y0 - 0.012 * p); ctx.lineTo(x1, y1 - 0.012 * p); ctx.stroke();
  ctx.restore();
}
function _vis(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#f6f6f6'); g.addColorStop(1, '#7d838a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(60,60,60,0.5)'; ctx.lineWidth = Math.max(0.6, r * 0.12);
  ctx.beginPath(); ctx.moveTo(x - r * 0.6, y); ctx.lineTo(x + r * 0.6, y); ctx.stroke();
}
function _ombre(ctx, x, y, w, h, r, p) {
  const o = Math.max(1, 0.05 * p);
  ctx.fillStyle = 'rgba(0,0,0,0.17)'; ctx.beginPath(); ctx.roundRect(x + o * 0.7, y + o, w, h, r); ctx.fill();
}
// Texte réduit pour tenir dans une largeur
function _texteDans(ctx, texte, x, y, largeur) {
  const l = ctx.measureText(texte).width;
  if (l <= largeur) { ctx.fillText(texte, x, y); return; }
  ctx.save(); ctx.translate(x, y); ctx.scale(largeur / l, 1); ctx.fillText(texte, 0, 0); ctx.restore();
}

// Repère « jamais à l'envers » (texte) : origine au milieu, −y = dessus du
// dessin ; branche verticale : tourné d'un quart de tour (dessus à gauche :
// texte lu de bas en haut ; à droite : de haut en bas) ; horizontale :
// droit. Renvoie [L, sa, sg] : sa = −1 si la borne a est à gauche dans ce
// repère, +1 sinon ; sg = −1 si le dessus est en bas (horizontal).
function _repereDroit(ctx, el, vue) {
  const [ax, ay] = _px(vue, el.a), [bx, by] = _px(vue, el.b), mx = (ax + bx) / 2, my = (ay + by) / 2;
  ctx.translate(mx, my);
  const [ux, uy] = dessusMontage(el), L = Math.hypot(bx - ax, by - ay) / 2;
  if (Math.abs(bx - ax) < 0.5) {
    const t = ux < 0 ? -1 : 1;   // rotation de t × 90°
    ctx.rotate(t * Math.PI / 2);
    return [L, Math.sign(t * (ay - my)) || -1, 1];
  }
  return [L, Math.sign(ax - mx) || -1, uy > 0 ? -1 : 1];
}
// Repère du dipôle (axe x de a vers b), dessus du dessin (−y) à gauche du
// sens a → b, à droite si el.retourne : le dessin tourne d'un bloc
function _repereOriente(ctx, el, vue) {
  const L = _repereDipole(ctx, el, vue);
  if (el.retourne) ctx.scale(1, -1);
  return L;
}

// Boîtier d'appareil (multimètre, alimentation) : écran en haut, douilles
// en bas (celle de la borne a du côté de a), câbles tendus par-dessus
function _boitierMontage(ctx, el, vue, m) {
  const [L, sa] = _repereDroit(ctx, el, vue), p = vue.pas;
  const w = 0.62 * p, h = 0.5 * p, sg = 1;   // boîtier : jamais la tête en bas (_repereDroit)
  const dA = [sa * 0.24 * p, sg * (h - 0.15 * p)], dB = [-sa * 0.24 * p, sg * (h - 0.15 * p)];
  _ombre(ctx, -w, -h, 2 * w, 2 * h, 0.1 * p, p);
  ctx.fillStyle = m.coque; ctx.beginPath(); ctx.roundRect(-w, -h, 2 * w, 2 * h, 0.1 * p); ctx.fill();
  ctx.fillStyle = m.facade; ctx.beginPath(); ctx.roundRect(-w + 0.06 * p, -h + 0.06 * p, 2 * w - 0.12 * p, 2 * h - 0.12 * p, 0.07 * p); ctx.fill();
  const ye = sg > 0 ? -h + 0.13 * p : h - 0.51 * p;
  ctx.fillStyle = m.ecran; ctx.fillRect(-w + 0.13 * p, ye, 2 * w - 0.26 * p, 0.38 * p);
  ctx.fillStyle = m.chiffres; ctx.font = 'bold ' + Math.max(6, Math.round(0.24 * p)) + 'px monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  _texteDans(ctx, m.texte, 0, ye + 0.19 * p, 2 * w - 0.34 * p);
  for (const [d, t, coulT] of [[dA, m.repereA, m.texteA], [dB, m.repereB, m.texteB]]) {
    ctx.fillStyle = '#c8ccd0'; ctx.beginPath(); ctx.arc(d[0], d[1], 0.09 * p, 0, 2 * Math.PI); ctx.fill();
    if (m.signes) {
      // signe + ou − en grand, entre l'écran et la douille (le câble arrive de l'autre côté)
      ctx.font = 'bold ' + Math.max(8, Math.round(0.28 * p)) + 'px sans-serif';
      ctx.fillStyle = coulT; ctx.fillText(t, d[0], d[1] - sg * 0.21 * p);
    } else {
      ctx.font = 'bold ' + Math.max(5, Math.round(0.12 * p)) + 'px sans-serif';
      ctx.fillStyle = '#e8e8e8'; ctx.fillText(t, d[0], d[1] - sg * 0.18 * p);
    }
  }
  for (const [q, d, col] of [[[sa * L, 0], dA, m.couleurA], [[-sa * L, 0], dB, m.couleurB]]) {
    _cable(ctx, [q, d], col, 0.09, p);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(d[0], d[1], 0.075 * p, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(d[0] - 0.02 * p, d[1] - 0.02 * p, 0.03 * p, 0, 2 * Math.PI); ctx.fill();
  }
}

// Pince crocodile : manchon puis mâchoires, pointe vers +x (dir = 1) depuis (x, y)
function _croco(ctx, x, y, dir, col, p) {
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
  ctx.fillStyle = '#b9bec4'; ctx.strokeStyle = '#7d838a'; ctx.lineWidth = Math.max(0.6, 0.018 * p);
  for (const sg of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0.18 * p, sg * 0.02 * p); ctx.lineTo(0.18 * p, sg * 0.09 * p);
    ctx.lineTo(0.46 * p, sg * 0.03 * p); ctx.lineTo(0.46 * p, sg * 0.012 * p); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k < 5; k++) { const xx = 0.24 * p + k * 0.045 * p; ctx.moveTo(xx, sg * 0.02 * p); ctx.lineTo(xx + 0.02 * p, sg * 0.005 * p); ctx.lineTo(xx + 0.04 * p, sg * 0.02 * p); }
    ctx.stroke();
  }
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-0.04 * p, -0.1 * p, 0.26 * p, 0.2 * p, 0.06 * p); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(0, -0.075 * p, 0.18 * p, 0.035 * p);
  ctx.restore();
}

// Levier d'interrupteur (laiton, poignée noire) depuis l'origine, le long de +x
function _levier(ctx, lg, p, poignee) {
  ctx.fillStyle = '#d4af37'; ctx.strokeStyle = '#8c6d1f'; ctx.lineWidth = Math.max(0.6, 0.018 * p);
  ctx.beginPath(); ctx.roundRect(0, -0.045 * p, lg, 0.09 * p, 0.03 * p); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.roundRect(poignee, -0.08 * p, 0.22 * p, 0.16 * p, 0.05 * p); ctx.fill();
}

// Fissure claire sur un verre ou un dôme noirci (points en pas, repère local)
function _fissure(ctx, pts, p) {
  ctx.save();
  ctx.strokeStyle = 'rgba(235,235,235,0.9)'; ctx.lineWidth = Math.max(0.8, 0.025 * p); ctx.lineJoin = 'round';
  ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x * p, y * p) : ctx.moveTo(x * p, y * p)); ctx.stroke();
  ctx.restore();
}
// Petite fumée grise au-dessus d'un point (x, y) du repère local : elle
// monte toujours vers le haut de l'écran, quel que soit le repère
function _fumee(ctx, x, y, p) {
  const m = ctx.getTransform(), d = ctx._dpr || 1;
  const X = (m.a * x + m.c * y + m.e) / d, Y = (m.b * x + m.d * y + m.f) / d;
  ctx.save();
  ctx.setTransform(d, 0, 0, d, 0, 0);
  for (const [dx, dy, rr, a] of [[0, 0, 0.13, 0.5], [0.1, -0.18, 0.16, 0.4], [-0.04, -0.38, 0.19, 0.28], [0.08, -0.6, 0.21, 0.16]]) {
    ctx.fillStyle = 'rgba(90,90,95,' + a + ')';
    ctx.beginPath(); ctx.arc(X + dx * p, Y + dy * p, rr * p, 0, 2 * Math.PI); ctx.fill();
  }
  ctx.restore();
}

// Symbole ▶| (sens passant, de a vers b) centré en (x, y) du repère local,
// demi-longueur l (pas)
function _symboleDiode(ctx, x, y, l, couleur, p) {
  const s = l * p, h = 0.7 * s;
  ctx.save();
  ctx.fillStyle = couleur; ctx.strokeStyle = couleur; ctx.lineWidth = Math.max(1, 0.03 * p); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - s, y - h); ctx.lineTo(x + s * 0.7, y); ctx.lineTo(x - s, y + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + s * 0.75, y - h); ctx.lineTo(x + s * 0.75, y + h); ctx.stroke();
  ctx.restore();
}

const CODE_COULEURS = ['#1a1a1a', '#7a4a20', '#d42020', '#f08020', '#f2d020', '#2a9a40', '#2060d0', '#8040b0', '#8a8a8a', '#f4f4f4'];
// Anneaux d'une résistance : deux chiffres, multiplicateur (or : × 0,1 ;
// argent : × 0,01), tolérance or
function anneauxResistance(R) {
  if (!(R > 0)) return ['#c9a640', '#c9a640', '#c9a640', '#c9a640'];
  const e = Math.floor(Math.log10(R) + 1e-9) - 1;
  let n = Math.round(R / Math.pow(10, e)), k = e;
  if (n >= 100) { n = Math.round(n / 10); k++; }
  const mult = k >= 0 ? CODE_COULEURS[Math.min(9, k)] : (k === -1 ? '#c9a640' : '#c0c4c8');
  return [CODE_COULEURS[Math.floor(n / 10)], CODE_COULEURS[n % 10], mult, '#c9a640'];
}

const DESSINS_MONTAGE = {

  W(ctx, el, vue, o) {
    _cable(ctx, [_px(vue, el.a), _px(vue, el.b)], o.cable || MONTAGE.cable, 0.13, vue.pas);
  },

  R(ctx, el, vue) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, s = 0.55 * p, h = 0.17 * p;
    // anneaux lus de gauche à droite, ou de haut en bas
    const [ax, ay] = _px(vue, el.a), [bx, by] = _px(vue, el.b);
    if (bx < ax - 0.5 || (Math.abs(bx - ax) < 0.5 && by < ay)) ctx.scale(-1, 1);
    _patte(ctx, -L, 0, -s, 0, p); _patte(ctx, s, 0, L, 0, p);
    const g = ctx.createLinearGradient(0, -h * 1.3, 0, h * 1.3);
    g.addColorStop(0, '#f3dfb4'); g.addColorStop(0.5, '#d9bb84'); g.addColorStop(1, '#a88a56');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(-s + 0.12 * p, 0, 0.14 * p, h * 1.25, 0, 0, 2 * Math.PI);
    ctx.ellipse(s - 0.12 * p, 0, 0.14 * p, h * 1.25, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillRect(-s + 0.12 * p, -h, 2 * s - 0.24 * p, 2 * h);
    anneauxResistance(el.val).forEach((col, i) => {
      ctx.fillStyle = col;
      const hh = (i === 0 || i === 3) ? h * 1.2 : h;
      ctx.fillRect([-0.32, -0.15, 0.02, 0.32][i] * p - 0.04 * p, -hh, 0.08 * p, 2 * hh);
    });
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-s + 0.12 * p, -h * 0.7, 2 * s - 0.24 * p, h * 0.3);
  },

  // Ampoule sur sa douille ; allumée : verre jaune et lueur ; grillée : verre sombre
  LAMPE(ctx, el, vue, o) {
    const L = _repereOriente(ctx, el, vue), p = vue.pas, s = 0.42 * p;
    const e = o.etat || {}, eclat = e.grillee ? 0 : Math.min(1.3, e.eclat || 0);
    _patte(ctx, -L, 0, -s * 0.8, 0, p); _patte(ctx, s * 0.8, 0, L, 0, p);
    if (eclat > 0.01) _lueur(ctx, 0, -0.62 * p, 1.5 * p * Math.min(1.2, 0.6 + 0.6 * Math.sqrt(eclat)), 'rgba(255,214,60,ALPHA)', Math.sqrt(eclat));
    ctx.fillStyle = '#3d4248'; ctx.beginPath(); ctx.roundRect(-s, -0.12 * p, 2 * s, 0.3 * p, 0.06 * p); ctx.fill();
    _vis(ctx, -s * 0.72, 0.03 * p, 0.1 * p); _vis(ctx, s * 0.72, 0.03 * p, 0.1 * p);
    ctx.fillStyle = '#b8a77a'; ctx.fillRect(-0.16 * p, -0.34 * p, 0.32 * p, 0.22 * p);
    ctx.strokeStyle = '#8c7c52'; ctx.lineWidth = Math.max(0.6, 0.02 * p);
    for (let k = 0; k < 3; k++) { const y = -0.31 * p + k * 0.07 * p; ctx.beginPath(); ctx.moveTo(-0.16 * p, y); ctx.lineTo(0.16 * p, y + 0.03 * p); ctx.stroke(); }
    const cy = -0.62 * p, r = 0.32 * p;
    const g = ctx.createRadialGradient(-0.1 * p, cy - 0.1 * p, 0.03 * p, 0, cy, r);
    if (e.grillee) { g.addColorStop(0, '#9a9a9a'); g.addColorStop(1, '#4a4a4a'); }
    else if (eclat > 0.02) { const a = Math.min(1, eclat); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, 'rgba(255,216,74,' + (0.5 + 0.5 * a).toFixed(3) + ')'); }
    else { g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(200,215,225,0.85)'); }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, cy, r, Math.PI * 0.72, Math.PI * 2.28); ctx.lineTo(0.13 * p, -0.34 * p); ctx.lineTo(-0.13 * p, -0.34 * p); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,110,125,0.7)'; ctx.lineWidth = Math.max(0.6, 0.02 * p); ctx.stroke();
    ctx.strokeStyle = eclat > 0.02 ? '#ff8a00' : '#6b5a3a'; ctx.lineWidth = Math.max(0.7, 0.025 * p);
    ctx.beginPath(); ctx.moveTo(-0.07 * p, -0.36 * p); ctx.lineTo(-0.09 * p, cy);
    const n = e.grillee ? 3 : 6;
    for (let k = 0; k <= n; k++) ctx.lineTo(-0.09 * p + k * 0.03 * p, cy + (k % 2 ? -0.04 : 0.04) * p);
    if (!e.grillee) ctx.lineTo(0.07 * p, -0.36 * p);
    ctx.stroke();
    if (e.grillee) {
      _fissure(ctx, [[0.12, -0.86], [0.04, -0.72], [0.12, -0.62], [0.02, -0.5]], p);
      _fumee(ctx, 0, -1.0 * p, p);
    }
  },

  // Moteur de TP sur son support : bornes rouge (a) et noire (b), corps
  // vu de face, hélice qui tourne de l'angle du moteur (sens des aiguilles
  // d'une montre à l'écran quand le courant entre par la borne rouge)
  MOTEUR(ctx, el, vue, o) {
    const L = _repereOriente(ctx, el, vue), p = vue.pas, s = 0.46 * p;
    const e = o.etat || {}, cy = -0.6 * p, R = 0.3 * p;
    _patte(ctx, -L, 0, -s * 0.8, 0, p); _patte(ctx, s * 0.8, 0, L, 0, p);
    ctx.fillStyle = '#3d4248'; ctx.beginPath(); ctx.roundRect(-s, -0.12 * p, 2 * s, 0.3 * p, 0.06 * p); ctx.fill();
    for (const [x, c] of [[-s * 0.74, MONTAGE.rouge], [s * 0.74, MONTAGE.noir]]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, 0.03 * p, 0.12 * p, 0, 2 * Math.PI); ctx.fill();
      _vis(ctx, x, 0.03 * p, 0.075 * p);
    }
    // pied et corps (carcasse ronde, vue de face)
    ctx.fillStyle = '#5b6168'; ctx.fillRect(-0.12 * p, -0.34 * p, 0.24 * p, 0.24 * p);
    _ombre(ctx, -R, cy - R, 2 * R, 2 * R, R, p);
    const g = ctx.createRadialGradient(-0.1 * p, cy - 0.1 * p, 0.03 * p, 0, cy, R);
    g.addColorStop(0, '#eef1f3'); g.addColorStop(1, '#8b939b');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, cy, R, 0, 2 * Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(60,66,72,0.6)'; ctx.lineWidth = Math.max(0.6, 0.02 * p); ctx.stroke();
    // hélice : sens des aiguilles d'une montre à l'écran pour un angle croissant
    const m = ctx.getTransform(), sens = (m.a * m.d - m.b * m.c) < 0 ? -1 : 1;
    ctx.save(); ctx.translate(0, cy); ctx.rotate(sens * (e.angle || 0));
    ctx.fillStyle = e.bloque ? '#9a9a9a' : '#e0532a';
    for (const k of [0, 1]) {
      ctx.save(); ctx.rotate(k * Math.PI);
      ctx.beginPath(); ctx.moveTo(0, -0.03 * p);
      ctx.bezierCurveTo(0.1 * p, -0.1 * p, 0.27 * p, -0.07 * p, 0.27 * p, 0);
      ctx.bezierCurveTo(0.27 * p, 0.05 * p, 0.1 * p, 0.06 * p, 0, 0.03 * p);
      ctx.fill(); ctx.restore();
    }
    ctx.fillStyle = '#2a2e33'; ctx.beginPath(); ctx.arc(0, 0, 0.05 * p, 0, 2 * Math.PI); ctx.fill();
    ctx.restore();
    if (e.bloque) {   // cale rouge qui bloque l'axe
      ctx.strokeStyle = '#c81e1e'; ctx.lineWidth = Math.max(1.2, 0.06 * p); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-R * 0.75, cy - R * 0.75); ctx.lineTo(R * 0.75, cy + R * 0.75); ctx.stroke();
    }
  },

  // Fusible en cartouche de verre sur son support : fil fin entre deux
  // capuchons ; fondu, le fil est coupé et le verre noirci
  FUSIBLE(ctx, el, vue, o) {
    const L = _repereOriente(ctx, el, vue), p = vue.pas, s = 0.5 * p;
    const fondu = o.etat && o.etat.grillee, y0 = -0.44 * p, y1 = -0.2 * p, cy = (y0 + y1) / 2;
    _patte(ctx, -L, 0, -s * 0.8, 0, p); _patte(ctx, s * 0.8, 0, L, 0, p);
    ctx.fillStyle = '#3d4248'; ctx.beginPath(); ctx.roundRect(-s, -0.12 * p, 2 * s, 0.3 * p, 0.06 * p); ctx.fill();
    _vis(ctx, -s * 0.78, 0.03 * p, 0.09 * p); _vis(ctx, s * 0.78, 0.03 * p, 0.09 * p);
    // pinces qui tiennent les capuchons
    ctx.fillStyle = '#b9bec4';
    for (const x of [-0.3 * p, 0.3 * p]) ctx.fillRect(x - 0.045 * p, y1 - 0.04 * p, 0.09 * p, 0.17 * p);
    // verre
    const xv = 0.27 * p;
    ctx.fillStyle = fondu ? 'rgba(70,64,58,0.85)' : 'rgba(225,238,245,0.75)';
    ctx.fillRect(-xv, y0, 2 * xv, y1 - y0);
    ctx.strokeStyle = 'rgba(90,110,125,0.7)'; ctx.lineWidth = Math.max(0.6, 0.02 * p);
    ctx.strokeRect(-xv, y0, 2 * xv, y1 - y0);
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(-xv, y0 + 0.03 * p, 2 * xv, 0.03 * p);
    // fil
    ctx.strokeStyle = fondu ? '#2a2420' : '#8c7c52'; ctx.lineWidth = Math.max(0.7, 0.025 * p); ctx.lineCap = 'round';
    ctx.beginPath();
    if (fondu) { ctx.moveTo(-xv, cy); ctx.lineTo(-0.06 * p, cy + 0.03 * p); ctx.moveTo(0.06 * p, cy - 0.02 * p); ctx.lineTo(xv, cy); }
    else { ctx.moveTo(-xv, cy); ctx.lineTo(xv, cy); }
    ctx.stroke();
    // capuchons
    for (const x of [-0.4 * p, 0.27 * p]) {
      const gc = ctx.createLinearGradient(0, y0, 0, y1);
      gc.addColorStop(0, '#f2f3f4'); gc.addColorStop(1, '#8a9096');
      ctx.fillStyle = gc; ctx.beginPath(); ctx.roundRect(x, y0 - 0.02 * p, 0.13 * p, y1 - y0 + 0.04 * p, 0.03 * p); ctx.fill();
    }
  },

  // Condensateur radial (comme en TP) : cylindre debout sur un support,
  // ses deux pattes entrent dans le socle ; valeur écrite le long du
  // cylindre, jamais à l'envers ; pas de bande « − » (non polarisé ici)
  C(ctx, el, vue, o) {
    const L = _repereOriente(ctx, el, vue), p = vue.pas, s = 0.5 * p;
    const w = 0.22 * p, y0 = -0.2 * p, y1 = -0.86 * p;   // demi-largeur, bas et haut du cylindre
    _patte(ctx, -L, 0, -s * 0.8, 0, p); _patte(ctx, s * 0.8, 0, L, 0, p);
    _patte(ctx, -0.08 * p, -0.1 * p, -0.08 * p, y0, p); _patte(ctx, 0.08 * p, -0.1 * p, 0.08 * p, y0, p);
    // socle
    ctx.fillStyle = '#3d4248'; ctx.beginPath(); ctx.roundRect(-s, -0.12 * p, 2 * s, 0.3 * p, 0.06 * p); ctx.fill();
    _vis(ctx, -s * 0.78, 0.03 * p, 0.09 * p); _vis(ctx, s * 0.78, 0.03 * p, 0.09 * p);
    ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = Math.max(1, 0.035 * p); ctx.lineCap = 'butt';
    ctx.beginPath();   // symbole du condensateur sur le socle
    ctx.moveTo(-0.16 * p, 0.03 * p); ctx.lineTo(-0.035 * p, 0.03 * p); ctx.moveTo(0.035 * p, 0.03 * p); ctx.lineTo(0.16 * p, 0.03 * p);
    ctx.moveTo(-0.035 * p, -0.06 * p); ctx.lineTo(-0.035 * p, 0.12 * p); ctx.moveTo(0.035 * p, -0.06 * p); ctx.lineTo(0.035 * p, 0.12 * p);
    ctx.stroke();
    // cylindre : gaine bleue, reflet, bord du fond, dessus gris
    _ombre(ctx, -w, y1, 2 * w, y0 - y1, 0.06 * p, p);
    const g = ctx.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, '#1b3d70'); g.addColorStop(0.35, '#5b8fd6'); g.addColorStop(0.6, '#2c5fa8'); g.addColorStop(1, '#1b3d70');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-w, y1, 2 * w, y0 - y1, 0.06 * p); ctx.fill();
    ctx.fillStyle = '#c9ced3'; ctx.fillRect(-w, y1, 2 * w, 0.06 * p);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(-w, y0 - 0.05 * p, 2 * w, 0.05 * p);
    // valeur le long du cylindre, lue à l'endroit
    ctx.save();
    const m = ctx.getTransform(), d = ctx._dpr || 1, cyl = (y0 + y1) / 2;
    const X = m.c * cyl + m.e, Y = m.d * cyl + m.f;
    let ang = Math.atan2(-m.d, -m.c);   // direction écran du haut du cylindre
    if (ang >= Math.PI / 2 - 1e-6) ang -= Math.PI; else if (ang < -Math.PI / 2 - 1e-6) ang += Math.PI;   // vertical : lu de bas en haut
    ctx.setTransform(d, 0, 0, d, X, Y); ctx.rotate(ang);
    const pe = Math.hypot(m.c, m.d) / d;   // pixels d'écran par unité locale
    ctx.fillStyle = '#eaf1fb'; ctx.font = 'bold ' + Math.max(6, Math.round(0.16 * p * pe)) + 'px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    _texteDans(ctx, fmtValeur(el.val, 'F', 3), 0, 0, (y0 - y1) * 0.9 * pe);
    ctx.restore();
    // charge : + et − au-dessus des vis (côté de chaque armature), jamais à l'envers
    const q = o.etat ? o.etat.charge : (el.u0 > 0 ? 1 : 0);
    if (q && Math.abs(q) > 0.02) {
      ctx.save();
      ctx.font = 'bold ' + Math.max(8, Math.round(0.3 * p)) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.globalAlpha *= Math.min(1, Math.abs(q));
      ctx.fillStyle = COULEURS_SCHEMA.plus; _texteDroit(ctx, '+', (q > 0 ? -1 : 1) * s * 0.78, -0.32 * p);
      ctx.fillStyle = COULEURS_SCHEMA.moins; _texteDroit(ctx, '−', (q > 0 ? 1 : -1) * s * 0.78, -0.32 * p);
      ctx.restore();
    }
  },

  // Alimentation de TP : écran de la tension, + (rouge) du côté b
  G(ctx, el, vue) {
    _boitierMontage(ctx, el, vue, { coque: '#5a6b7c', facade: '#e9ecef', ecran: '#1d2a33', chiffres: '#ff6a3d',
      texte: fmtValeur(el.E, 'V', 3), couleurA: MONTAGE.noir, couleurB: MONTAGE.rouge, repereA: '−', repereB: '+',
      signes: true, texteA: '#1f2a36', texteB: '#d42020' });
  },

  // Pile plate : lamelles en haut (courte = +, côté b ; longue = −), une
  // pince croco au bout du câble de chaque borne (rouge sur +, noire sur −)
  PILE(ctx, el, vue) {
    // lamelles du côté du dessus (en bas sur une horizontale si le dessin y est tourné)
    const [L, sa, sg] = _repereDroit(ctx, el, vue), p = vue.pas, Y = y => sg * y;
    const w = 0.42 * p, h = 0.36 * p, cy = 0.1 * p;
    const xP = -sa * 0.17 * p, xM = sa * 0.17 * p;
    const hautP = cy - h - 0.2 * p, hautM = cy - h - 0.36 * p;
    const rect = (x, y0, w0, y1) => [x, Math.min(Y(y0), Y(y1)), w0, Math.abs(Y(y1) - Y(y0))];
    for (const [x, haut] of [[xP, hautP], [xM, hautM]]) {
      ctx.fillStyle = '#d2d6da'; ctx.strokeStyle = '#8a9096'; ctx.lineWidth = Math.max(0.6, 0.018 * p);
      ctx.beginPath(); ctx.rect(...rect(x - 0.05 * p, haut, 0.1 * p, cy - h + 0.04 * p)); ctx.fill(); ctx.stroke();
    }
    const [, yc, , hc] = rect(0, cy - h, 0, cy + h);
    _ombre(ctx, -w, yc, 2 * w, hc, 0.06 * p, p);
    const g = ctx.createLinearGradient(-w, 0, w, 0);
    g.addColorStop(0, '#c0392b'); g.addColorStop(0.5, '#e74c3c'); g.addColorStop(1, '#c0392b');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-w, yc, 2 * w, hc, 0.06 * p); ctx.fill();
    // bande noire du côté opposé aux lamelles
    ctx.fillStyle = '#1f2326'; ctx.fillRect(...rect(-w, cy + h * 0.2, 2 * w, cy + h));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.max(6, Math.round(0.2 * p)) + 'px "Segoe UI", sans-serif';
    _texteDans(ctx, fmtValeur(el.E, 'V', 3), 0, Y(cy - h * 0.38), 2 * w - 0.08 * p);
    ctx.font = 'bold ' + Math.max(8, Math.round(0.26 * p)) + 'px sans-serif';
    ctx.fillStyle = '#ff5a4a'; ctx.fillText('+', xP, Y(cy + h * 0.6));
    ctx.fillStyle = '#e8e8e8'; ctx.fillText('−', xM, Y(cy + h * 0.6));
    for (const [x, haut, col, bx] of [[xP, hautP, MONTAGE.rouge, -sa * L], [xM, hautM, MONTAGE.noir, sa * L]]) {
      const ym = Y(haut + 0.07 * p), dir = Math.sign(x - bx) || 1, x0 = x - dir * 0.44 * p;
      _cable(ctx, [[bx, 0], [bx, ym], [x0, ym]], col, 0.09, p);
      _croco(ctx, x0, ym, dir, col, p);
    }
  },

  // Interrupteur à levier sur socle ; inverseur : socle mince reliant le
  // commun aux deux contacts, levier vers le contact actif
  K(ctx, el, vue) {
    const p = vue.pas;
    if (el.c) {
      const pts = [el.c, el.p1, el.p2].map(q => _px(vue, q));
      const plaque = (col, dx, dy) => {
        ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 0.42 * p; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + dx, y + dy) : ctx.moveTo(x + dx, y + dy)); ctx.closePath();
        ctx.stroke(); ctx.fill(); ctx.restore();
      };
      const o = Math.max(1, 0.05 * p);
      plaque('rgba(0,0,0,0.17)', o * 0.7, o);
      plaque('#2f5d8a', 0, 0);
      for (const q of pts) _vis(ctx, q[0], q[1], 0.11 * p);
      const act = el.position === 2 ? pts[2] : pts[1], [cx, cy] = pts[0];
      const lg = Math.hypot(act[0] - cx, act[1] - cy) - 0.05 * p;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.atan2(act[1] - cy, act[0] - cx));
      _levier(ctx, lg, p, lg * 0.45);
      ctx.restore();
      _vis(ctx, cx, cy, 0.07 * p);
      return;
    }
    const L = _repereOriente(ctx, el, vue), s = 0.55 * p;
    _patte(ctx, -L, 0, -s, 0, p); _patte(ctx, s, 0, L, 0, p);
    _ombre(ctx, -s - 0.1 * p, -0.2 * p, 2 * s + 0.2 * p, 0.4 * p, 0.08 * p, p);
    ctx.fillStyle = '#2f5d8a'; ctx.beginPath(); ctx.roundRect(-s - 0.1 * p, -0.2 * p, 2 * s + 0.2 * p, 0.4 * p, 0.08 * p); ctx.fill();
    ctx.fillStyle = '#3d74aa'; ctx.fillRect(-s - 0.04 * p, -0.16 * p, 2 * s + 0.08 * p, 0.08 * p);
    _vis(ctx, -s + 0.08 * p, 0, 0.11 * p); _vis(ctx, s - 0.08 * p, 0, 0.11 * p);
    ctx.fillStyle = '#b08d3c'; ctx.fillRect(s - 0.3 * p, -0.06 * p, 0.14 * p, 0.12 * p);
    const lg = 2 * s - 0.24 * p;
    ctx.save(); ctx.translate(-s + 0.08 * p, 0); ctx.rotate(el.ferme ? 0 : -0.55);
    _levier(ctx, lg, p, lg - 0.06 * p);
    ctx.restore();
    _vis(ctx, -s + 0.08 * p, 0, 0.07 * p);
  },

  // Diode : petit cylindre noir, bague argentée côté cathode (b)
  D(ctx, el, vue) {
    const L = _repereDipole(ctx, el, vue), p = vue.pas, s = 0.34 * p, h = 0.13 * p;
    _patte(ctx, -L, 0, -s, 0, p); _patte(ctx, s, 0, L, 0, p);
    const g = ctx.createLinearGradient(0, -h, 0, h);
    g.addColorStop(0, '#555'); g.addColorStop(0.4, '#1d1d1d'); g.addColorStop(1, '#0c0c0c');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-s, -h, 2 * s, 2 * h, 0.05 * p); ctx.fill();
    ctx.fillStyle = '#d8dde2'; ctx.fillRect(s - 0.16 * p, -h, 0.08 * p, 2 * h);
    // sens passant imprimé sur le corps : ▶| vers la bague (cathode)
    _symboleDiode(ctx, -0.07 * p, 0, 0.1, '#e8e8e8', p);
  },

  // DEL sur son support (comme la lampe) : socle sombre, deux vis, ▶|
  // imprimé entre elles (sens passant, de l'anode a vers la cathode b) ; dôme de sa couleur au-dessus, + côté anode, − côté
  // cathode ; allumée : halo ; grillée : dôme noirci et fendu, fumée
  DEL(ctx, el, vue, o) {
    const L = _repereOriente(ctx, el, vue), p = vue.pas, s = 0.5 * p, cy = -0.42 * p;
    const e = o.etat || {}, eclat = e.grillee ? 0 : Math.min(1, e.eclat || 0);
    const c = (COULEURS_DEL[el.couleur] || COULEURS_DEL.rouge).couleur;
    const rgb = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    _patte(ctx, -L, 0, -s * 0.8, 0, p); _patte(ctx, s * 0.8, 0, L, 0, p);
    if (eclat > 0.01) _lueur(ctx, 0, cy - 0.1 * p, 1.2 * p, 'rgba(' + rgb.join(',') + ',ALPHA)', eclat);
    // pattes de la DEL, du socle au dôme
    _patte(ctx, -0.07 * p, -0.1 * p, -0.07 * p, cy + 0.1 * p, p); _patte(ctx, 0.07 * p, -0.1 * p, 0.07 * p, cy + 0.1 * p, p);
    // socle
    ctx.fillStyle = '#3d4248'; ctx.beginPath(); ctx.roundRect(-s, -0.12 * p, 2 * s, 0.3 * p, 0.06 * p); ctx.fill();
    _vis(ctx, -s * 0.78, 0.03 * p, 0.09 * p); _vis(ctx, s * 0.78, 0.03 * p, 0.09 * p);
    _symboleDiode(ctx, 0, 0.03 * p, 0.09, '#f2f2f2', p);
    // dôme
    const r = 0.17 * p;
    ctx.save();
    ctx.fillStyle = e.grillee ? '#1e1e1e' : (eclat > 0.01 ? c : _pastel(c));
    ctx.globalAlpha *= eclat > 0.01 || e.grillee ? 1 : 0.85;
    ctx.beginPath(); ctx.moveTo(-r, cy + 0.12 * p); ctx.lineTo(-r, cy - 0.12 * p); ctx.arc(0, cy - 0.12 * p, r, Math.PI, 0); ctx.lineTo(r, cy + 0.12 * p); ctx.closePath(); ctx.fill();
    ctx.fillRect(-r - 0.03 * p, cy + 0.08 * p, 2 * r + 0.06 * p, 0.06 * p);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(0.5, 0.015 * p); ctx.stroke();
    ctx.restore();
    if (e.grillee) {
      _fissure(ctx, [[-0.1, cy / p - 0.2], [-0.02, cy / p - 0.1], [-0.07, cy / p - 0.02], [0.04, cy / p + 0.08]], p);
      _fumee(ctx, 0, cy - 0.3 * p, p);
    } else {
      ctx.fillStyle = eclat > 0.01 ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(-0.06 * p, cy - 0.17 * p, 0.04 * p, 0.07 * p, 0, 0, 2 * Math.PI); ctx.fill();
    }
    // signes de polarité au-dessus des vis, toujours à l'endroit
    ctx.save();
    ctx.font = 'bold ' + Math.max(8, Math.round(0.3 * p)) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = COULEURS_SCHEMA.plus; _texteDroit(ctx, '+', -s * 0.78, -0.32 * p);
    ctx.fillStyle = COULEURS_SCHEMA.moins; _texteDroit(ctx, '−', s * 0.78, -0.32 * p);
    ctx.restore();
  },

  A(ctx, el, vue, o) { _multimetre(ctx, el, vue, o, 'A'); },
  V(ctx, el, vue, o) { _multimetre(ctx, el, vue, o, 'V'); }
};

// Multimètre : valeur lue sur son écran ; câble rouge vers la borne A ou V
// (côté a), noir vers COM (côté b)
function _multimetre(ctx, el, vue, o, lettre) {
  const e = o.etat || {};
  _boitierMontage(ctx, el, vue, { coque: '#f2c230', facade: '#3a3f45', ecran: '#b9cdb0', chiffres: '#1d2a1d',
    texte: e.texteLecture || '— — —', couleurA: MONTAGE.rouge, couleurB: MONTAGE.noir, repereA: lettre, repereB: 'COM' });
}

// Halo de sélection (ou du composant en cours de pose) sous un dessin de
// montage, le long de son axe et du côté où il déborde
function _haloMontage(ctx, el, vue, couleur) {
  const p = vue.pas;
  ctx.save();
  ctx.strokeStyle = couleur; ctx.globalAlpha *= 0.28; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (el.type === 'W') {
    ctx.lineWidth = 0.45 * p;
    ctx.beginPath(); ctx.moveTo(..._px(vue, el.a)); ctx.lineTo(..._px(vue, el.b)); ctx.stroke();
  } else if (el.c) {
    ctx.lineWidth = 0.75 * p;
    ctx.beginPath(); [el.c, el.p1, el.p2].forEach((q, i) => i ? ctx.lineTo(..._px(vue, q)) : ctx.moveTo(..._px(vue, q))); ctx.closePath(); ctx.stroke();
  } else if (el.a) {
    const d = debordMontage(el) || { haut: 0.3, bas: 0.3, gauche: 0.3, droite: 0.3 };
    const [ax, ay] = _px(vue, el.a), [bx, by] = _px(vue, el.b);
    const x0 = Math.min(ax, bx) - (ax === bx ? d.gauche * p : 0) - 0.12 * p, x1 = Math.max(ax, bx) + (ax === bx ? d.droite * p : 0) + 0.12 * p;
    const y0 = Math.min(ay, by) - (ay === by ? d.haut * p : 0) - 0.12 * p, y1 = Math.max(ay, by) + (ay === by ? d.bas * p : 0) + 0.12 * p;
    ctx.fillStyle = couleur;
    ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, y1 - y0, 0.2 * p); ctx.fill();
  }
  ctx.restore();
}


// ═══════════════════════════════════════════════════════════════════════
//  Point d'entrée
//  opt.montage : vue Montage (DESSINS_MONTAGE si le type y est), avec
//    opt.cable
//    (couleur du câble d'un fil), opt.halo (couleur du halo de sélection)
// ═══════════════════════════════════════════════════════════════════════
function dessinerSymbole(ctx, el, vue, opt) {
  const o = opt || {};
  const fm = o.montage && DESSINS_MONTAGE[el.type];
  if (fm) {
    ctx.save();
    if (o.fantome) ctx.globalAlpha = 0.5;
    else if (o.etat && o.etat.grise) ctx.globalAlpha = 0.45;
    if (o.halo) _haloMontage(ctx, el, vue, o.halo);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    fm(ctx, el, vue, o);
    ctx.restore();
    return;
  }
  const f = DESSINS[el.type];
  if (!f) return;
  ctx.save();
  ctx.strokeStyle = o.couleur || COULEURS_SCHEMA.trait;
  ctx.lineWidth = epaisseurTrait(vue.pas);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.fantome) ctx.globalAlpha = 0.45;
  // o.pattes : couleurs des pattes ([a, b], inverseur [p1, p2, c]) ou rien
  ctx._teintesPattes = o.pattes || null;
  f(ctx, el, vue, o);
  ctx._teintesPattes = null;
  ctx.restore();
}

// Icône d'un type pour la palette : dessin horizontal dans un petit canvas
function dessinerIcone(canvas, type, variante) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 48, h = canvas.clientHeight || 32;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx._dpr = dpr;
  ctx.clearRect(0, 0, w, h);
  const pas = Math.min(w / 2.4, h / 1.4);
  const vue = { pas, ox: w / 2, oy: h / 2 };
  const el = creerComposant(type, variante, [0, 0], 0);
  if (variante === 'inverseur') { vue.pas = Math.min(w / 2.4, h / 2.4); }
  dessinerSymbole(ctx, el, vue);
}

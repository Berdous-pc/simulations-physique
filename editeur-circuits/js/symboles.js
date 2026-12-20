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

function _lueur(ctx, x, y, r, couleur, force) {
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
    ctx.fillStyle = e.grillee ? '#5a5a5a' : (e.eclat > 0.02 ? 'rgba(255,240,170,' + Math.min(1, e.eclat).toFixed(3) + ')' : COULEURS_SCHEMA.fond);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    const k = r * Math.SQRT1_2;
    ctx.beginPath();
    ctx.moveTo(-k, -k); ctx.lineTo(k, k); ctx.moveTo(-k, k); ctx.lineTo(k, -k);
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
    : (del && e.eclat > 0.01 ? couleur.couleur : (del ? _pastel(couleur.couleur) : COULEURS_SCHEMA.fond));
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
//  Point d'entrée
// ═══════════════════════════════════════════════════════════════════════
function dessinerSymbole(ctx, el, vue, opt) {
  const o = opt || {};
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

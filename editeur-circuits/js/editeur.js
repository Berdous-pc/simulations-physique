// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  editeur.js — Éditeur de circuits sur grille (socle commun des pages de
//  circuits ; chargé après edition.js et symboles.js)
//
//  const ed = new EditeurCircuit({
//    canvas, palette, conteneur,          // éléments du DOM
//    items: [{ type: 'R' }, { type: 'K', variante: 'inverseur' }, …],
//    grille: { x: 22, y: 14 },
//    quandModifie(circuit, info),         // info.type : 'structure' | 'valeur' | 'bascule' | 'verrou'
//    etatDe(id),                          // état physique à dessiner (palier 3), ou null
//    boutonsBulle(el),                    // boutons propres à la page dans la bulle
//  });
//  ed.charger(circuit) ; ed.circuit ; ed.annuler() ; ed.refaire()
//  ed.affichage = { vue, noms, valeurs, noeuds, sens, tensions } ; ed.demanderDessin()
//    (points : noms des points, A, B…, affichés sauf si false ; lueur :
//    lueur des lampes et DEL allumées, sauf si false)
//  ed.rendreImage({ affichage, etatDe, echelle }) → canvas : image du circuit
//    sur fond blanc, sans grille ni sélection, recadrée (export)
//    (vue : 'schema' ou 'montage' — composants dessinés comme sur la
//    paillasse, cf. symboles.js ; même grille, mêmes gestes, même calcul)
//    (tensions : flèche à côté de chaque dipôle, donnée par la page dans
//    etatDe(id).tension = { versA, texte } ; tensionsNom, tensionsValeur :
//    ce qui l'accompagne, U_AB ou U_L1 et la valeur)
//    (sens : flèches du sens conventionnel sur les fils ; la page donne le
//    courant de chaque fil, compté de a vers b, par etatDe(id).courant)
//    (noeuds : chaque nœud électrique dans sa couleur, cf. _teintesNoeuds)
//
//  Ne connaît aucune physique : la page reçoit chaque modification par
//  quandModifie et fournit, si elle le veut, l'état à dessiner (éclat d'une
//  lampe, lecture d'un appareil…) par etatDe.
//
//  Gestes (circuits-continu/ARCHITECTURE.md §4.2) :
//  - poser : glisser un composant de la palette sur la grille, ou clic sur
//    la palette puis clic sur la grille (R fait pivoter avant de poser) ;
//  - fil : cliquer-glisser depuis une borne ; depuis un fil existant, le fil
//    est coupé en deux (nouveau nœud) ;
//  - clic sur un composant : sélection et bulle de réglage (un interrupteur
//    bascule aussi) ; glisser un composant : déplacement, arraché de ses fils
//    (Maj maintenue : les fils le suivent) ;
//  - sélection multiple : glisser dans le vide trace un cadre (ce qui y est
//    entièrement est sélectionné) ; Ctrl + clic ajoute ou retire un élément,
//    Ctrl + cadre ajoute. Le groupe se déplace, pivote, se supprime d'un coup
//    (barre de groupe à la place de la bulle) ;
//  - Ctrl+C / Ctrl+X / Ctrl+V / Ctrl+D : copier, couper, coller, dupliquer ;
//    le morceau collé suit le pointeur jusqu'au clic (molette ou R : pivoter) ;
//    Ctrl+A : tout sélectionner ;
//  - molette : pivoter d'un quart de tour, dans un sens ou dans l'autre, la
//    sélection active où que soit le pointeur (ou le composant en cours de
//    pose) ; les fils ne bougent pas ; si la place manque, l'élément tourne
//    quand même, devient rouge et reste « en main » : il suit le pointeur
//    jusqu'au clic sur une place libre (Échap, clic droit : annuler) ; sans sélection : zoom autour du
//    pointeur (Ctrl + molette, pincement du pavé : zoom toujours) ;
//  - vue : grande grille, ajustée au circuit au chargement (bouton ⤢), boutons
//    + et − ; bouton droit ou clic de la molette glissé : déplacer la vue ;
//    au doigt : pincer, glisser à deux doigts ;
//  - clic droit (sans glisser) sur un composant ou un fil : le supprimer, lui
//    seul (pendant une pose : abandonner la pose) ;
//  - bulle placée là où elle cache le moins le circuit (afficheurs surtout) ;
//  - clic sur un point (jonction, extrémité de fil, borne) : sélection du
//    nœud, coloré en entier (fils reliés entre eux) ; sa bulle donne un nom
//    au point (A, B…) ; un clic au milieu d'un fil sélectionne le fil ;
//  - R : pivoter, Suppr : supprimer, Échap : annuler le geste, Ctrl+Z / Ctrl+Y.
// ═══════════════════════════════════════════════════════════════════════

const EDITEUR = {
  RAYON_BORNE: 0.32,    // pas : distance de prise d'une borne
  RAYON_FIL: 0.22,      // pas : distance de prise d'un fil
  RAYON_CORPS: 0.45,    // pas : distance de prise du corps d'un dipôle
  SEUIL_GLISSER: 4,     // px : en dessous, c'est un clic
  COULEUR_TENSION: '#1f7a4d', // flèches des tensions (vert foncé)
  COULEUR_SENS: '#e8341c',    // flèches du sens du courant (rouge vif, liseré blanc)
  COULEUR_NOEUD: '#7a3fb0',   // nœud sélectionné et noms des points
  // Couleurs des nœuds (option d'affichage) : distinctes du bleu de la
  // sélection, du rouge du court-circuit et du gris des composants isolés
  TEINTES_NOEUDS: ['#2a8a50', '#d07a10', '#7a3fb0', '#138a8a', '#c0307a', '#8a5a2a', '#6a8a10', '#b08a00'],
  PAS_MAX: 120,         // px : zoom le plus fort (un pas de grille)
  MARGE_AJUSTER: 2,     // pas autour du circuit quand la vue s'ajuste (étiquettes, afficheurs)
  CADRE_MIN: [14, 10],  // pas : plus petite zone montrée par Ajuster (petit circuit pas énorme)
  RESERVE_BULLE: 240,   // px laissés libres à droite par Ajuster, pour la bulle (zone assez large)
  ZOOM_MOLETTE: 0.0015, // facteur de zoom par pixel de molette
  ZOOM_BOUTON: 1.25,
  PAUSE_MOLETTE: 150,   // ms entre deux quarts de tour à la molette (pavés tactiles très bavards)
  HISTORIQUE: 100
};

// Capture du pointeur, sans erreur si le pointeur n'est plus actif
function _capturer(cible, id) { try { cible.setPointerCapture(id); } catch (e) { /* pointeur déjà relâché */ } }

function _distSegment(p, a, b) {
  const vx = b[0] - a[0], vy = b[1] - a[1];
  const l2 = vx * vx + vy * vy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * vx, p[1] - a[1] - t * vy);
}

class EditeurCircuit {
  constructor(opt) {
    this.opt = opt;
    this.canvas = opt.canvas;
    this.ctx = this.canvas.getContext('2d');
    this.conteneur = opt.conteneur;
    this.grille = opt.grille || { x: 22, y: 14 };
    this.affichage = { vue: 'schema', noms: true, valeurs: true, noeuds: false, sens: false, tensions: false, tensionsNom: true, tensionsValeur: true };
    this._teintes = new Map();    // clé de point → indice de couleur du nœud (couleurs stables)
    this.circuit = { version: 1, verrou: false, elements: [] };
    this.historique = []; this.futur = [];
    this.sel = new Set();         // identifiants sélectionnés
    this.noeudSel = null;         // point [x, y] du nœud sélectionné (sélection vide)
    this.collage = null;          // { morceau, point } : morceau collé qui suit le pointeur
    this.main = null;             // { ids, quarts, dx, dy, g0 } : éléments pivotés sans place, qui suivent le pointeur
    this.pressePapier = null;     // morceau copié (extraireMorceau)
    this._dernierPoint = null;    // dernier point de grille survolé
    this.survol = null;           // { genre: 'borne'|'el'|'fil', … }
    this.pose = null;             // { item, orientation, point } : composant en cours de pose
    this.geste = null;            // geste en cours (fil, déplacement)
    this.apercu = null;           // circuit provisoire pendant un déplacement
    this.vue = { pas: 30, ox: 0, oy: 0 };
    this._vueManuelle = false;    // vue zoomée ou déplacée à la main : gardée au redimensionnement
    this._doigts = new Map();     // pointeurs tactiles posés (pincer, glisser à deux doigts)
    this._sale = true;

    this._construirePalette();
    this._construireBulle();
    this._construireZoom();
    this._ecouter();
    this.redimensionner();
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Chargement, historique
  // ─────────────────────────────────────────────────────────────────────
  charger(circuit, garderHistorique) {
    const c = normaliser(copierCircuit(circuit));
    if (garderHistorique) this._memoriser(); else { this.historique = []; this.futur = []; }
    this.circuit = c;
    this.ajuster();
    this.selection = null;
    this._fermerBulle();
    this._signaler({ type: 'structure' });
  }

  get verrou() { return !!this.circuit.verrou; }

  // Verrouille (ou déverrouille) le circuit. L'historique est vidé : un
  // retour en arrière ne doit pas rendre modifiable un circuit verrouillé.
  verrouiller(oui) {
    this.circuit.verrou = !!oui;
    this.historique = []; this.futur = [];
    this.selection = null; this._fermerBulle();
    this.pose = null; this.collage = null;
    this._signaler({ type: 'verrou' });
  }

  // Identifiant sélectionné quand il y en a un seul, sinon null ;
  // l'affecter remplace la sélection par cet élément (ou la vide)
  get selection() { return this.sel.size === 1 ? [...this.sel][0] : null; }
  set selection(id) { this.main = null; this.sel = new Set(id ? [id] : []); this.noeudSel = null; }

  // Nœud sélectionné (seulement quand aucun élément ne l'est)
  get noeudActif() { return this.sel.size === 0 ? this.noeudSel : null; }

  _selectionner(ids) {
    this.main = null;
    this.sel = new Set(ids);
    this.noeudSel = null;
    if (this.sel.size) this._ouvrirBulle(); else this._fermerBulle();
    this.demanderDessin();
  }

  toutSelectionner() { this._selectionner(this.circuit.elements.map(e => e.id)); }

  _memoriser() {
    this.historique.push(JSON.stringify(this.circuit));
    if (this.historique.length > EDITEUR.HISTORIQUE) this.historique.shift();
    this.futur = [];
  }

  peutAnnuler() { return this.historique.length > 0; }
  peutRefaire() { return this.futur.length > 0; }

  annuler() {
    if (this.main) { this._lacherMain(); return; }
    if (!this.historique.length) return;
    this.futur.push(JSON.stringify(this.circuit));
    this.circuit = JSON.parse(this.historique.pop());
    this._apresRetour();
  }

  refaire() {
    if (!this.futur.length) return;
    this.historique.push(JSON.stringify(this.circuit));
    this.circuit = JSON.parse(this.futur.pop());
    this._apresRetour();
  }

  _apresRetour() {
    this._fermerBulle();
    this._signaler({ type: 'structure' });
  }

  _signaler(info) {
    if (info.type === 'structure' || info.type === 'verrou') this.main = null;
    // Éléments disparus (supprimés, fils fusionnés…) : retirés de la sélection
    if (this.sel.size) {
      const ids = new Set(this.circuit.elements.map(e => e.id));
      for (const id of [...this.sel]) if (!ids.has(id)) this.sel.delete(id);
    }
    // Nœud sélectionné dont le point a quitté le circuit
    if (this.noeudSel && !pointSurCircuit(this.circuit, this.noeudSel)) { this.noeudSel = null; this._fermerBulle(); }
    this._majPalette();
    this.demanderDessin();
    if (this.opt.quandModifie) this.opt.quandModifie(this.circuit, info);
  }

  _el(id) { return this.circuit.elements.find(e => e.id === id); }

  // ─────────────────────────────────────────────────────────────────────
  //  Géométrie de la vue
  // ─────────────────────────────────────────────────────────────────────
  redimensionner() {
    const dpr = window.devicePixelRatio || 1;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx._dpr = dpr;
    // Vue ajustée : elle se réajuste au circuit ; vue réglée à la main : le
    // point de grille au centre reste au centre, au même zoom
    const avant = this._taille;
    this._taille = [w, h];
    if (!this._vueManuelle || !avant) this.ajuster(true);
    else {
      const v = this.vue, cx = (avant[0] / 2 - v.ox) / v.pas, cy = (avant[1] / 2 - v.oy) / v.pas;
      const pas = this._limiterPas(v.pas);
      this._poserVue(pas, w / 2 - cx * pas, h / 2 - cy * pas);
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Vue : zoom et déplacement sur la grille
  // ─────────────────────────────────────────────────────────────────────
  // Pas le plus petit : toute la grille visible
  _limiterPas(pas) {
    const [w, h] = this._taille || [this.canvas.clientWidth, this.canvas.clientHeight];
    const min = Math.max(6, Math.min(w / (this.grille.x + 1.2), h / (this.grille.y + 1.2)));
    return Math.max(min, Math.min(Math.max(min, EDITEUR.PAS_MAX), pas));
  }

  // Applique une vue, sans laisser la grille sortir de la zone : centrée si
  // elle y tient, sinon bord à bord (une marge d'un demi-pas)
  _poserVue(pas, ox, oy) {
    const [w, h] = this._taille || [this.canvas.clientWidth, this.canvas.clientHeight];
    const borne = (o, L, taille) => {
      const m = 0.6 * pas;
      if (L + 2 * m <= taille) return (taille - L) / 2;
      return Math.min(m, Math.max(taille - L - m, o));
    };
    this.vue = { pas, ox: borne(ox, this.grille.x * pas, w), oy: borne(oy, this.grille.y * pas, h) };
    this._placerBulle();
    this.demanderDessin();
  }

  // Vue ajustée au circuit (avec une marge), ou à toute la grille s'il est vide
  ajuster(auto) {
    const [w, h] = this._taille || [this.canvas.clientWidth, this.canvas.clientHeight];
    const pts = [];
    for (const el of this.circuit.elements) for (const q of bornesDe(el)) pts.push(q);
    for (const n of this.circuit.noeuds || []) pts.push(n.p);
    let x0 = 0, x1 = this.grille.x, y0 = 0, y1 = this.grille.y;
    // Téléphone : grille vide montrée en partie (cadre minimal), sinon ses cases seraient minuscules
    if (!pts.length && Math.min(window.innerWidth, window.innerHeight) <= 500) {
      const [l, t] = w >= h ? EDITEUR.CADRE_MIN : EDITEUR.CADRE_MIN.slice().reverse();
      x0 = (x1 - l) / 2; x1 = x0 + l; y0 = (y1 - t) / 2; y1 = y0 + t;
    }
    if (pts.length) {
      const m = EDITEUR.MARGE_AJUSTER;
      x0 = Math.min(...pts.map(q => q[0])) - m; x1 = Math.max(...pts.map(q => q[0])) + m;
      y0 = Math.min(...pts.map(q => q[1])) - m; y1 = Math.max(...pts.map(q => q[1])) + m;
      // Afficheurs des appareils (A, V), plus larges que la marge : appareil
      // vertical → afficheur sur le côté (≈ 2,7 pas du milieu, côté choisi au
      // dessin, donc les deux comptés) ; horizontal → au-dessus ou en dessous
      // (≈ 2,1 pas)
      for (const el of this.circuit.elements) {
        if (el.type !== 'A' && el.type !== 'V') continue;
        const [mx, my] = milieuDipole(el), d = 0.5;
        const ext = el.a[1] === el.b[1] ? [[mx - 1.3, my - 2.1], [mx + 1.3, my + 2.1]] : [[mx - 2.7, my + 0.9], [mx + 2.7, my + 0.9]];
        for (const [qx, qy] of ext) {
          x0 = Math.min(x0, qx - d); x1 = Math.max(x1, qx + d);
          y0 = Math.min(y0, qy - d); y1 = Math.max(y1, qy + d);
        }
      }
      // Cadre minimal dans le sens de la zone (fenêtre plus haute que large : retourné)
      const [lmin, hmin] = w >= h ? EDITEUR.CADRE_MIN : EDITEUR.CADRE_MIN.slice().reverse();
      if (x1 - x0 < lmin) { const c = (x0 + x1) / 2; x0 = c - lmin / 2; x1 = c + lmin / 2; }
      if (y1 - y0 < hmin) { const c = (y0 + y1) / 2; y0 = c - hmin / 2; y1 = c + hmin / 2; }
    }
    // Bande libre à droite pour la bulle : on voit l'effet d'un réglage sur
    // tout le circuit (seulement si la zone est assez large)
    const res = pts.length && w > 3 * EDITEUR.RESERVE_BULLE ? EDITEUR.RESERVE_BULLE : 0;
    const pas = this._limiterPas(Math.min((w - res) / (x1 - x0), h / (y1 - y0)));
    this._vueManuelle = false;
    this._poserVue(pas, (w - res) / 2 - (x0 + x1) / 2 * pas, h / 2 - (y0 + y1) / 2 * pas);
  }

  // Zoom d'un facteur f, le point (cx, cy) du canvas restant fixe (défaut : centre)
  zoomer(f, cx, cy) {
    const [w, h] = this._taille || [this.canvas.clientWidth, this.canvas.clientHeight];
    if (cx === undefined) { cx = w / 2; cy = h / 2; }
    const v = this.vue, pas = this._limiterPas(v.pas * f);
    const gx = (cx - v.ox) / v.pas, gy = (cy - v.oy) / v.pas;
    this._vueManuelle = true;
    this._poserVue(pas, cx - gx * pas, cy - gy * pas);
  }

  // Boutons +, −, Ajuster dans un coin du schéma
  _construireZoom() {
    const z = document.createElement('div');
    z.className = 'zoom-vue';
    const bouton = (texte, titre, action) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = texte; b.title = titre; b.setAttribute('aria-label', titre);
      b.addEventListener('click', action);
      z.appendChild(b);
    };
    bouton('+', trad('Zoomer (molette)'), () => this.zoomer(EDITEUR.ZOOM_BOUTON));
    bouton('−', trad('Dézoomer (molette)'), () => this.zoomer(1 / EDITEUR.ZOOM_BOUTON));
    bouton('⤢', trad('Ajuster la vue au circuit'), () => this.ajuster());
    this.conteneur.appendChild(z);
    this.boutonsZoom = z;
  }

  _versGrille(ev) {
    const r = this.canvas.getBoundingClientRect();
    return [(ev.clientX - r.left - this.vue.ox) / this.vue.pas, (ev.clientY - r.top - this.vue.oy) / this.vue.pas];
  }
  _arrondi(g) {
    return [Math.max(0, Math.min(this.grille.x, Math.round(g[0]))), Math.max(0, Math.min(this.grille.y, Math.round(g[1])))];
  }
  _surCanvas(ev) {
    const r = this.canvas.getBoundingClientRect();
    return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
  }

  // Ce qui se trouve sous le point g (coordonnées de grille, réelles) :
  // borne d'abord (départ d'un fil), puis corps d'un composant, puis fil.
  _toucher(g, circuit) {
    const c = circuit || this.circuit;
    let meilleur = null, dmin = EDITEUR.RAYON_BORNE;
    for (const el of c.elements) {
      for (const p of bornesDe(el)) {
        const d = Math.hypot(g[0] - p[0], g[1] - p[1]);
        if (d < dmin) { dmin = d; meilleur = { genre: 'borne', p: p.slice(), id: el.id }; }
      }
    }
    if (meilleur) return meilleur;
    for (const el of c.elements) {
      if (!estComposant(el)) continue;
      let d;
      if (el.type === 'K' && el.c) d = Math.min(_distSegment(g, el.c, el.p1), _distSegment(g, el.c, el.p2));
      else if (el.type === 'M') d = Math.hypot(g[0] - el.p[0], g[1] - el.p[1] - 0.3);
      else d = _distSegment(g, el.a, el.b);
      if (d < EDITEUR.RAYON_CORPS) return { genre: 'el', id: el.id };
      // Vue Montage : tout le dessin (ampoule, boîtier…) est cliquable
      const db = el.a && !el.c ? this._debord(el, c) : null;
      if (db) {
        const x0 = Math.min(el.a[0], el.b[0]) - db.gauche, x1 = Math.max(el.a[0], el.b[0]) + db.droite;
        const y0 = Math.min(el.a[1], el.b[1]) - db.haut, y1 = Math.max(el.a[1], el.b[1]) + db.bas;
        const dedans = el.a[1] === el.b[1] ? (g[0] > x0 + 0.3 && g[0] < x1 - 0.3 && g[1] > y0 && g[1] < y1)
          : (g[1] > y0 + 0.3 && g[1] < y1 - 0.3 && g[0] > x0 && g[0] < x1);
        if (dedans) return { genre: 'el', id: el.id };
      }
    }
    for (const el of c.elements) {
      if (el.type !== 'W') continue;
      if (_distSegment(g, el.a, el.b) < EDITEUR.RAYON_FIL) {
        // Point de grille du fil le plus proche (départ d'un nouveau fil)
        const p = this._arrondi(g);
        const q = el.a[0] === el.b[0] ? [el.a[0], p[1]] : [p[0], el.a[1]];
        return { genre: 'fil', id: el.id, p: q };
      }
    }
    return null;
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Palette (HTML) : un bouton par item, icône dessinée par symboles.js
  // ─────────────────────────────────────────────────────────────────────
  _construirePalette() {
    const pal = this.opt.palette;
    if (!pal) return;
    pal.innerHTML = '';
    this._boutonsPalette = [];
    for (const item of this.opt.items || []) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'palette-item';
      const nom = item.variante === 'inverseur' ? trad('Inverseur') : CATALOGUE[item.type].nom;
      b.title = trad('{a} : glisser sur la grille, ou cliquer puis cliquer sur la grille', { a: nom });
      const cv = document.createElement('canvas');
      cv.className = 'palette-icone';
      const sp = document.createElement('span');
      sp.textContent = nom;
      b.append(cv, sp);
      b.addEventListener('pointerdown', ev => this._paletteBas(ev, item, b));
      pal.appendChild(b);
      this._boutonsPalette.push({ b, cv, item });
    }
    this.dessinerPalette();
  }

  dessinerPalette() {
    for (const { cv, item } of this._boutonsPalette || []) dessinerIcone(cv, item.type, item.variante);
  }

  _paletteBas(ev, item, bouton) {
    if (this.verrou) return;
    ev.preventDefault();
    this.selection = null; this._fermerBulle();
    this.collage = null;
    this.pose = { item, orientation: 0, point: null, depuisPalette: true };
    this._majPalette();
    _capturer(bouton, ev.pointerId);
    const bouge = e => {
      if (!this.pose) return;
      this.pose.point = this._surCanvas(e) ? this._arrondi(this._versGrille(e)) : null;
      this.demanderDessin();
    };
    const fin = e => {
      bouton.removeEventListener('pointermove', bouge);
      bouton.removeEventListener('pointerup', fin);
      bouton.removeEventListener('pointercancel', fin);
      if (!this.pose) return;
      this.pose.depuisPalette = false;
      // Relâché sur la grille : on pose ; relâché ailleurs (simple clic) :
      // le composant reste « en main » jusqu'au clic sur la grille.
      if (e.type === 'pointerup' && this._surCanvas(e)) this._poser(this._arrondi(this._versGrille(e)));
      this.demanderDessin();
    };
    bouton.addEventListener('pointermove', bouge);
    bouton.addEventListener('pointerup', fin);
    bouton.addEventListener('pointercancel', fin);
  }

  _majPalette() {
    for (const { b, item } of this._boutonsPalette || []) {
      b.classList.toggle('active', !!this.pose && this.pose.item === item);
      b.disabled = this.verrou;
    }
  }

  // Composant fantôme de la pose en cours, au point p
  _composantPose(p) {
    const { item, orientation } = this.pose;
    const el = creerComposant(item.type, item.variante, p, orientation);
    el.id = idLibre(this.circuit, item.type);
    return el;
  }

  // Position valable d'un composant dans le circuit c (normalisé, el compris) :
  // dans la grille, sans chevauchement, sans extrémité de fil en son milieu
  _valide(c, el) {
    return dansGrille(el, this.grille.x, this.grille.y) && !chevauche(c, el) && !filSousCorps(c, el);
  }

  // Positions valables de tous les éléments ids dans c (normalisé)
  _groupeValide(c, ids) {
    const g = new Set(ids);
    for (const el of c.elements) {
      if (!g.has(el.id)) continue;
      if (!dansGrille(el, this.grille.x, this.grille.y)) return false;
      if (estComposant(el) && (chevauche(c, el) || filSousCorps(c, el))) return false;
    }
    return true;
  }

  // Le composant de la pose en cours peut-il être posé ? (essai sur une copie,
  // car poser retire les morceaux de fil qu'il couvre)
  _posable(el) {
    const c = copierCircuit(this.circuit), x = JSON.parse(JSON.stringify(el));
    c.elements.push(x);
    normaliser(c);
    return this._valide(c, x);
  }

  _poser(p) {
    const el = this._composantPose(p);
    if (!this._posable(el)) return false;
    this._memoriser();
    this.circuit.elements.push(el);
    normaliser(this.circuit);
    this.pose = null;
    this._majPalette();
    this.selection = el.id;
    this._signaler({ type: 'structure', id: el.id });
    this._ouvrirBulle();
    return true;
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Pointeur sur la grille
  // ─────────────────────────────────────────────────────────────────────
  _ecouter() {
    const cv = this.canvas;
    cv.addEventListener('pointerdown', e => this._bas(e));
    cv.addEventListener('pointermove', e => this._bouge(e));
    cv.addEventListener('pointerup', e => this._haut(e));
    cv.addEventListener('pointercancel', e => { this._doigts.delete(e.pointerId); this._annulerGeste(); });
    cv.addEventListener('pointerleave', () => { if (!this.geste) { this.survol = null; if (this.pose && !this.pose.depuisPalette) this.pose.point = null; if (this.collage) this.collage.point = null; this.demanderDessin(); } });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => this._molette(e), { passive: false });
    window.addEventListener('keydown', e => this._clavier(e));
    // Maj enfoncée ou relâchée pendant un glissé : l'aperçu change aussitôt
    const maj = e => {
      const g = this.geste;
      if (e.key === 'Shift' && g && g.genre === 'el' && g.bouge && g.dernier) {
        this._bouge({ clientX: g.dernier[0], clientY: g.dernier[1], shiftKey: e.type === 'keydown' });
      }
    };
    window.addEventListener('keydown', maj);
    window.addEventListener('keyup', maj);
  }

  _bas(e) {
    // Bouton droit ou clic de la molette, maintenu : déplace la vue (le
    // bouton droit sans glisser supprime, cf. _haut)
    if (e.pointerType === 'mouse' && (e.button === 2 || e.button === 1)) {
      if (this.geste) return;
      e.preventDefault();
      _capturer(this.canvas, e.pointerId);
      this.geste = { genre: 'vue', bouton: e.button, x0: e.clientX, y0: e.clientY, ox0: this.vue.ox, oy0: this.vue.oy };
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Deux doigts : pincer pour zoomer, glisser pour déplacer la vue (le
    // geste du premier doigt est abandonné)
    if (e.pointerType === 'touch') {
      this._doigts.set(e.pointerId, [e.clientX, e.clientY]);
      if (this._doigts.size === 2) {
        this.apercu = null;
        const [a, b] = [...this._doigts.values()], r = this.canvas.getBoundingClientRect();
        this.geste = { genre: 'pince', d0: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
          m0: [(a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top], vue0: Object.assign({}, this.vue) };
        this.demanderDessin();
        return;
      }
      if (this._doigts.size > 2) return;
    }
    const g = this._versGrille(e);
    if (this.collage) { this._coller(this._arrondi(g)); return; }
    if (this.pose) { this._poser(this._arrondi(g)); return; }
    if (this.main) {
      // Clic sur une place libre : posé ; sinon on peut encore glisser (au
      // doigt, depuis n'importe où : le doigt ne survole pas) et relâcher
      if (e.pointerType === 'touch') this.main.g0 = null;
      this._bougerMain(g);
      if (e.pointerType === 'touch' || !this._poserMain()) {
        _capturer(this.canvas, e.pointerId);
        this.geste = { genre: 'main' };
      }
      return;
    }
    const t = this._toucher(g);
    _capturer(this.canvas, e.pointerId);
    const x0 = e.clientX, y0 = e.clientY;
    if (e.ctrlKey || e.metaKey) {
      // Ctrl : sélection multiple (clic sur un élément, ou cadre qui ajoute)
      this.geste = t ? { genre: 'ajout', id: t.id, x0, y0 } : { genre: 'cadre', g0: g, g1: g, ajout: true, x0, y0 };
    } else if (t && this._dansGroupe(t)) {
      // Fil ou borne d'une sélection multiple : on saisit le groupe (pas de
      // nouveau fil ; il faut désélectionner pour en partir)
      this.geste = { genre: 'el', id: t.id, ids: [...this.sel], g0: g, base: copierCircuit(this.circuit), bouge: false, x0, y0 };
    } else if (t && (t.genre === 'borne' || t.genre === 'fil') && !this.verrou) {
      this.geste = { genre: 'fil', P: t.p, Q: t.p, coude: null, cible: t, x0, y0 };
    } else if (t && t.genre === 'el') {
      // Élément d'une sélection multiple : tout le groupe part avec lui
      const ids = this.sel.has(t.id) && this.sel.size > 1 ? [...this.sel] : [t.id];
      this.geste = { genre: 'el', id: t.id, ids, g0: g, base: copierCircuit(this.circuit), bouge: false, x0, y0 };
    } else if (t && (t.genre === 'borne' || t.genre === 'fil')) {
      // Circuit verrouillé : pas de fil ; un clic sélectionne le nœud ou le fil
      this.geste = { genre: 'clic', id: t.id, cible: t, x0, y0 };
    } else {
      this.geste = { genre: 'cadre', g0: g, g1: g, ajout: false, x0, y0 };
    }
  }

  _bouge(e) {
    if (this._doigts.has(e.pointerId)) this._doigts.set(e.pointerId, [e.clientX, e.clientY]);
    const gv = this.geste;
    if (gv && gv.genre === 'vue') {
      if (!gv.bouge && Math.hypot(e.clientX - gv.x0, e.clientY - gv.y0) <= EDITEUR.SEUIL_GLISSER) return;
      gv.bouge = true;
      this.canvas.style.cursor = 'grabbing';
      this._vueManuelle = true;
      this._poserVue(this.vue.pas, gv.ox0 + e.clientX - gv.x0, gv.oy0 + e.clientY - gv.y0);
      return;
    }
    if (gv && gv.genre === 'pince') {
      if (this._doigts.size < 2) return;
      const [a, b] = [...this._doigts.values()], r = this.canvas.getBoundingClientRect();
      const d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top];
      const v0 = gv.vue0, pas = this._limiterPas(v0.pas * d / gv.d0);
      const gx = (gv.m0[0] - v0.ox) / v0.pas, gy = (gv.m0[1] - v0.oy) / v0.pas;
      this._vueManuelle = true;
      this._poserVue(pas, m[0] - gx * pas, m[1] - gy * pas);
      return;
    }
    if (this._doigts.size > 1) return;
    const g = this._versGrille(e);
    this._dernierPoint = this._arrondi(g);
    if (this.collage) {
      this.collage.point = this._arrondi(g);
      this.demanderDessin();
      return;
    }
    if (this.pose && !this.pose.depuisPalette) {
      this.pose.point = this._arrondi(g);
      this.demanderDessin();
      return;
    }
    const geste = this.geste;
    if (this.main && (!geste || geste.genre === 'main')) { this._bougerMain(g); return; }
    if (!geste) {
      const t = this._toucher(g);
      const avant = JSON.stringify(this.survol);
      this.survol = t;
      this.canvas.style.cursor = !t ? 'default' : (this.verrou ? 'pointer'
        : (t.genre === 'el' || this._dansGroupe(t) ? 'grab' : 'crosshair'));
      if (JSON.stringify(t) !== avant) this.demanderDessin();
      return;
    }
    const loin = Math.hypot(e.clientX - geste.x0, e.clientY - geste.y0) > EDITEUR.SEUIL_GLISSER;
    if (geste.genre === 'cadre') {
      if (loin) geste.actif = true;
      geste.g1 = g;
      this.demanderDessin();
    } else if (geste.genre === 'fil') {
      const Q = this._arrondi(g);
      if (!geste.coude && (Q[0] !== geste.P[0] || Q[1] !== geste.P[1])) {
        geste.coude = Math.abs(g[0] - geste.P[0]) >= Math.abs(g[1] - geste.P[1]) ? 'h' : 'v';
      }
      geste.Q = Q;
      this.demanderDessin();
    } else if (geste.genre === 'el' && !this.verrou) {
      if (!loin && !geste.bouge) return;
      const dx = Math.round(g[0] - geste.g0[0]), dy = Math.round(g[1] - geste.g0[1]);
      const suivre = !!e.shiftKey;   // Maj : les fils suivent
      geste.dernier = [e.clientX, e.clientY];
      if (!geste.bouge) { geste.bouge = true; this._fermerBulle(); this.sel = new Set(geste.ids); this.canvas.style.cursor = 'grabbing'; }
      if (geste.dx === dx && geste.dy === dy && geste.suivre === suivre) return;
      const c = copierCircuit(geste.base);
      deplacerGroupe(c, geste.ids, dx, dy, suivre);
      if (this._groupeValide(c, geste.ids)) {
        this.apercu = c; geste.dx = dx; geste.dy = dy; geste.suivre = suivre;
      }
      this.demanderDessin();
    }
  }

  _haut(e) {
    const touche = this._doigts.delete(e.pointerId);
    const geste = this.geste;
    if (geste && geste.genre === 'pince') {
      // Le geste à deux doigts finit quand le dernier doigt se lève
      if (!this._doigts.size) this.geste = null;
      return;
    }
    if (touche && this._doigts.size) return;
    this.geste = null;
    if (!geste) return;
    if (geste.genre === 'main') { if (this.main) this._poserMain(); return; }
    if (geste.genre === 'vue') {
      this.canvas.style.cursor = 'default';
      if (!geste.bouge && geste.bouton === 2) this._clicDroit(e);   // clic droit sans glisser : supprimer
      return;
    }
    if (geste.genre === 'cadre') {
      if (!geste.actif) { if (!geste.ajout) this._selectionner([]); }
      else {
        const ids = this._dansCadre(geste.g0, geste.g1);
        this._selectionner(geste.ajout ? [...this.sel, ...ids] : ids);
      }
    } else if (geste.genre === 'ajout') {
      const ids = new Set(this.sel);
      if (ids.has(geste.id)) ids.delete(geste.id); else ids.add(geste.id);
      this._selectionner([...ids]);
    } else if (geste.genre === 'fil') {
      const { P, Q } = geste;
      if (P[0] === Q[0] && P[1] === Q[1]) {
        // Simple clic : sur un point, le nœud ; au milieu d'un fil, le fil
        if (geste.cible.genre === 'borne') this._choisirNoeud(geste.cible.p);
        else this._cliquer(geste.cible.id);
      } else {
        this._memoriser();
        const coude = choisirCoude(this.circuit, P, Q, geste.coude || 'h');
        ajouterFil(this.circuit, P, Q, coude);
        this.selection = null;
        this._fermerBulle();
        this._signaler({ type: 'structure' });
      }
    } else if (geste.genre === 'el') {
      if (geste.bouge && this.apercu) {
        this.historique.push(JSON.stringify(geste.base));
        this.futur = [];
        this.circuit = this.apercu;
        this.apercu = null;
        this.sel = new Set(geste.ids);
        this._signaler({ type: 'structure', id: geste.id });
        this._ouvrirBulle();
      } else {
        this.apercu = null;
        this._cliquer(geste.id);
      }
      this.canvas.style.cursor = 'grab';
    } else if (geste.genre === 'clic') {
      if (geste.cible && geste.cible.genre === 'borne') this._choisirNoeud(geste.cible.p);
      else this._cliquer(geste.id);
    }
    this.demanderDessin();
  }

  // Clic droit : supprime le composant ou le fil sous le pointeur
  _clicDroit(e) {
    if (this.geste) return;
    if (this.collage) { this.collage = null; this.demanderDessin(); return; }
    if (this.pose) { this.pose = null; this._majPalette(); this.demanderDessin(); return; }
    if (this.main) { this._lacherMain(); return; }
    if (this.verrou) return;
    const t = this._toucher(this._versGrille(e));
    if (!t) return;
    this._memoriser();
    supprimer(this.circuit, t.id);
    this.sel.delete(t.id);
    this.survol = null;
    this._signaler({ type: 'structure' });
    if (this.sel.size) this._ouvrirBulle(); else this._fermerBulle();
  }

  // L'élément touché fait-il partie d'une sélection multiple ?
  _dansGroupe(t) { return !!t && this.sel.size > 1 && this.sel.has(t.id); }

  // Éléments entièrement dans le cadre de coins g0, g1 (coordonnées de grille)
  _dansCadre(g0, g1) {
    const x0 = Math.min(g0[0], g1[0]), x1 = Math.max(g0[0], g1[0]);
    const y0 = Math.min(g0[1], g1[1]), y1 = Math.max(g0[1], g1[1]);
    const dedans = p => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
    return this.circuit.elements.filter(el => bornesDe(el).every(dedans)).map(el => el.id);
  }

  // Molette : quart de tour (vers le bas : sens horaire) du morceau collé,
  // du composant en cours de pose ou de la sélection active (un composant,
  // ou plusieurs éléments) ; sinon zoom autour du pointeur. Ctrl + molette
  // (et le pincement d'un pavé tactile) zoome toujours.
  _molette(e) {
    if (this.geste) return;
    e.preventDefault();
    const seul = this.sel.size === 1 ? this._el(this.selection) : null;
    const pivote = !e.ctrlKey && (this.collage || this.pose
      || (!this.verrou && (this.sel.size > 1 || (seul && estComposant(seul)))));
    if (!pivote) {
      const r = this.canvas.getBoundingClientRect();
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 400 : 1));
      this.zoomer(Math.exp(-d * EDITEUR.ZOOM_MOLETTE * (e.ctrlKey ? 4 : 1)), e.clientX - r.left, e.clientY - r.top);
      return;
    }
    const maintenant = performance.now();
    if (maintenant - (this._derniereMolette || 0) < EDITEUR.PAUSE_MOLETTE || !e.deltaY) return;
    this._derniereMolette = maintenant;
    const sens = e.deltaY > 0 ? 1 : -1;
    if (this.collage) {
      this.collage.morceau = tournerMorceau(this.collage.morceau, sens);
      this.collage.point = this._arrondi(this._versGrille(e));
      this.demanderDessin();
      return;
    }
    if (this.pose) {
      this.pose.orientation = (this.pose.orientation + (sens > 0 ? 1 : 3)) % 4;
      this.pose.point = this._arrondi(this._versGrille(e));
      this.demanderDessin();
      return;
    }
    // Sélection active : c'est elle qui tourne, où que soit le pointeur.
    // Un clic dans le vide la désactive (la molette zoome alors).
    this.pivoterSelection(sens);
  }

  _annulerGeste() {
    this.geste = null; this.apercu = null;
    this.demanderDessin();
  }

  // Sélection du nœud au point p (la sélection d'éléments est vidée)
  _choisirNoeud(p) {
    this.sel = new Set();
    this.noeudSel = p.slice();
    this._ouvrirBulle();
    this.demanderDessin();
  }

  // Clic sur un élément : sélection et bulle ; un interrupteur bascule
  _cliquer(id) {
    const el = this._el(id);
    if (!el) return;
    if (el.type === 'K') this.basculer(id);
    this.selection = id;
    this._ouvrirBulle();
    this.demanderDessin();
  }

  basculer(id) {
    const el = this._el(id);
    if (!el || el.type !== 'K') return;
    this._memoriser();
    if (el.c) el.position = el.position === 2 ? 1 : 2; else el.ferme = !el.ferme;
    this._signaler({ type: 'bascule', id });
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Actions sur la sélection
  // ─────────────────────────────────────────────────────────────────────
  // sens : 1 = quart de tour horaire (défaut), -1 = antihoraire. Si la place
  // manque, la sélection tourne quand même et reste en main, en rouge ; un
  // quart de tour de plus la repose si elle tient de nouveau sur place.
  pivoterSelection(sens) {
    const ids = [...this.sel];
    if (!ids.length || this.verrou) return;
    if (ids.length === 1 && !estComposant(this._el(ids[0]) || {})) return;
    const m = this.main || (this.main = { ids, quarts: 0, dx: 0, dy: 0, g0: null });
    m.quarts = (m.quarts + (sens === -1 ? 3 : 1)) % 4;
    if (!m.dx && !m.dy && this._poserMain()) return;
    this.canvas.style.cursor = 'grabbing';
    this.demanderDessin();
  }

  // ── Éléments en main : le circuit ne change qu'une fois posés ──
  _circuitMain() {
    const { ids, quarts, dx, dy } = this.main;
    const c = copierCircuit(this.circuit);
    bougerBloc(c, ids, quarts, dx, dy);
    return this._groupeValide(c, ids) ? c : null;
  }

  // Suit le pointeur en g (premier appel : point de départ, sans saut)
  _bougerMain(g) {
    const m = this.main;
    if (!m.g0) m.g0 = [g[0] - m.dx, g[1] - m.dy];
    const dx = Math.round(g[0] - m.g0[0]), dy = Math.round(g[1] - m.g0[1]);
    this.canvas.style.cursor = 'grabbing';
    if (dx === m.dx && dy === m.dy) return;
    m.dx = dx; m.dy = dy;
    this._fermerBulle();
    this.demanderDessin();
  }

  // Pose ce qui est en main ; false si la place manque
  _poserMain() {
    const m = this.main;
    if (!m.quarts && !m.dx && !m.dy) { this._lacherMain(); return true; }   // revenu au départ
    const c = this._circuitMain();
    if (!c) return false;
    this._memoriser();
    this.circuit = c;
    this.main = null;
    this.canvas.style.cursor = 'grab';
    this._signaler({ type: 'structure', id: this.selection });
    if (this.bulle.hidden) this._ouvrirBulle(); else this._placerBulle();
    return true;
  }

  // Abandon : les éléments sont restés à leur place dans le circuit
  _lacherMain() {
    this.main = null;
    this.canvas.style.cursor = 'default';
    if (this.bulle.hidden) this._ouvrirBulle();
    this.demanderDessin();
  }

  supprimerSelection() {
    if (!this.sel.size || this.verrou) return;
    this._memoriser();
    supprimerGroupe(this.circuit, [...this.sel]);
    this.sel = new Set();
    this._fermerBulle();
    this._signaler({ type: 'structure' });
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Copier, coller, dupliquer
  // ─────────────────────────────────────────────────────────────────────
  copierSelection() {
    if (!this.sel.size) return false;
    this.pressePapier = extraireMorceau(this.circuit, [...this.sel]);
    return !!this.pressePapier;
  }

  couperSelection() {
    if (this.verrou || !this.copierSelection()) return;
    this.supprimerSelection();
  }

  // Le morceau suit le pointeur ; un clic le pose (cf. _coller)
  collerPressePapier() { if (this.pressePapier) this._commencerCollage(this.pressePapier); }

  dupliquerSelection() {
    if (!this.sel.size) return;
    const m = extraireMorceau(this.circuit, [...this.sel]);
    if (m) this._commencerCollage(m);
  }

  _commencerCollage(morceau) {
    if (this.verrou) return;
    this.pose = null; this._majPalette();
    this.geste = null; this.main = null;
    this.collage = { morceau, point: this._dernierPoint };
    this.sel = new Set();
    this.noeudSel = null;
    this._fermerBulle();
    this.demanderDessin();
  }

  // Le morceau en cours de collage peut-il être posé en P ?
  _collable(P) {
    const c = copierCircuit(this.circuit);
    const ids = collerMorceau(c, this.collage.morceau, P);
    const nv = placerMorceau(this.circuit, this.collage.morceau, P);
    return nv.every(el => dansGrille(el, this.grille.x, this.grille.y)) && this._groupeValide(c, ids);
  }

  _coller(P) {
    if (!this.collage || !this._collable(P)) return false;
    this._memoriser();
    const ids = collerMorceau(this.circuit, this.collage.morceau, P);
    this.collage = null;
    this.sel = new Set(ids);
    this._signaler({ type: 'structure' });
    this._ouvrirBulle();
    return true;
  }

  _clavier(e) {
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
      if (e.key === 'Escape') { t.blur(); this._fermerBulle(); }
      return;
    }
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && (e.key === 'z' || e.key === 'Z') && !e.shiftKey) { e.preventDefault(); this.annuler(); return; }
    if (ctrl && (e.key === 'y' || e.key === 'Y' || ((e.key === 'z' || e.key === 'Z') && e.shiftKey))) { e.preventDefault(); this.refaire(); return; }
    if (ctrl && !e.altKey) {
      const k = e.key.toLowerCase();
      if (k === 'c') { if (this.copierSelection()) e.preventDefault(); }
      else if (k === 'x') { if (this.sel.size) { this.couperSelection(); e.preventDefault(); } }
      else if (k === 'v') { if (this.pressePapier) { this.collerPressePapier(); e.preventDefault(); } }
      else if (k === 'd') { this.dupliquerSelection(); e.preventDefault(); }
      else if (k === 'a') { this.toutSelectionner(); e.preventDefault(); }
      return;
    }
    if (ctrl || e.altKey) return;
    if (e.key === 'r' || e.key === 'R') {
      if (this.collage) { this.collage.morceau = tournerMorceau(this.collage.morceau, 1); this.demanderDessin(); }
      else if (this.pose) { this.pose.orientation = (this.pose.orientation + 1) % 4; this.demanderDessin(); }
      else this.pivoterSelection();
      e.preventDefault();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      if (this.sel.size) { this.supprimerSelection(); e.preventDefault(); }
      else if (this.noeudActif && nomDuPoint(this.circuit, this.noeudActif) !== null) { this._nommer(this.noeudActif, ''); e.preventDefault(); }
    } else if (e.key === 'Escape') {
      if (this.geste && this.geste.genre !== 'main') this._annulerGeste();
      else if (this.collage) this.collage = null;
      else if (this.pose) { this.pose = null; this._majPalette(); }
      else if (this.main) this._lacherMain();
      else { this.selection = null; this._fermerBulle(); }
      this.demanderDessin();
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Bulle de réglage
  // ─────────────────────────────────────────────────────────────────────
  _construireBulle() {
    const b = document.createElement('div');
    b.className = 'bulle';
    b.hidden = true;
    b.addEventListener('pointerdown', e => e.stopPropagation());
    this.conteneur.appendChild(b);
    this.bulle = b;
  }

  _fermerBulle() { if (this.bulle) { this.bulle.hidden = true; this.bulle.innerHTML = ''; } }

  _ouvrirBulle() {
    if (this.sel.size) this.noeudSel = null;
    if (this.noeudSel) return this._ouvrirBulleNoeud();
    if (this.sel.size > 1) return this._ouvrirBarre();
    const el = this._el(this.selection);
    if (!el) return this._fermerBulle();
    const ent = CATALOGUE[el.type];
    const b = this.bulle;
    b.innerHTML = '';
    const titre = document.createElement('div');
    titre.className = 'bulle-titre';
    titre.textContent = (el.type === 'K' && el.c ? trad('Inverseur') : ent.nom) + ' ' + (el.type === 'W' ? '' : el.id);
    b.appendChild(titre);

    // Condensateur chargé au départ : un champ de plus pour sa tension
    const reglages = (ent.reglages || []).concat(ent.choixCharge && el.u0 > 0 ? [{ cle: 'u0', nom: trad('Tension au départ'), borne: 'U0' }] : []);
    const ligneDe = {};
    for (const rg of reglages) {
      const ligne = document.createElement('label');
      ligneDe[rg.cle] = ligne;
      ligne.className = 'bulle-ligne';
      const nom = document.createElement('span');
      nom.textContent = rg.nom;
      const champ = document.createElement('input');
      champ.type = 'text';
      champ.className = 'bulle-champ';
      champ.spellcheck = false;
      const unite = BORNES_VALEURS[rg.borne].unite;
      champ.value = fmtValeur(el[rg.cle], unite);
      const msg = document.createElement('span');
      msg.className = 'bulle-erreur';
      let curseur = null;
      const appliquer = () => {
        const r = lireValeur(champ.value, BORNES_VALEURS[rg.borne]);
        if (!r.ok) { champ.classList.add('invalide'); msg.textContent = r.erreur; return; }
        champ.classList.remove('invalide'); msg.textContent = '';
        if (r.valeur !== el[rg.cle]) this.regler(el.id, rg.cle, r.valeur);
        champ.value = fmtValeur(r.valeur, unite);
        if (curseur) curseur.value = this._versCurseur(rg.curseur, r.valeur);
      };
      champ.addEventListener('keydown', e => { if (e.key === 'Enter') { appliquer(); champ.select(); } });
      champ.addEventListener('change', appliquer);
      ligne.append(nom, champ);
      b.appendChild(ligne);
      if (rg.curseur) {
        curseur = document.createElement('input');
        curseur.type = 'range';
        curseur.className = 'bulle-curseur';
        curseur.min = 0; curseur.max = 1000; curseur.step = 1;
        curseur.value = this._versCurseur(rg.curseur, el[rg.cle]);
        let premier = true;
        curseur.addEventListener('input', () => {
          const v = this._depuisCurseur(rg.curseur, +curseur.value);
          this.regler(el.id, rg.cle, v, !premier);   // un seul retour en arrière par glissé
          premier = false;
          champ.value = fmtValeur(v, unite);
          champ.classList.remove('invalide'); msg.textContent = '';
        });
        curseur.addEventListener('change', () => { premier = true; });
        b.appendChild(curseur);
      }
      b.appendChild(msg);
    }

    if (ent.choixLampe) b.appendChild(this._selecteur(el, LAMPES_USUELLES.map(l => ({
      texte: fmtValeur(l.Un, 'V') + ' – ' + fmtValeur(l.In, 'A'), choisi: l.Un === el.Un && l.In === el.In,
      appliquer: () => { this._memoriser(); el.Un = l.Un; el.In = l.In; this._signaler({ type: 'valeur', id: el.id }); this._ouvrirBulle(); }
    })), trad('Modèle')));
    if (ent.choixMoteur) b.appendChild(this._selecteur(el, MOTEURS_USUELS.map(l => ({
      texte: fmtValeur(l.Un, 'V') + ' – ' + fmtValeur(l.In, 'A'), choisi: l.Un === el.Un && l.In === el.In,
      appliquer: () => { this._memoriser(); el.Un = l.Un; el.In = l.In; this._signaler({ type: 'valeur', id: el.id }); this._ouvrirBulle(); }
    })), trad('Modèle')));
    if (ent.choixCalibre) b.appendChild(this._selecteur(el, CALIBRES_FUSIBLE.map(i => ({
      texte: fmtValeur(i, 'A'), choisi: i === el.In,
      appliquer: () => { this._memoriser(); el.In = i; this._signaler({ type: 'valeur', id: el.id }); this._ouvrirBulle(); }
    })), trad('Calibre usuel')));
    if (ent.choixCouleur) b.appendChild(this._selecteur(el, Object.keys(COULEURS_DEL).map(k => ({
      texte: COULEURS_DEL[k].nom, choisi: el.couleur === k,
      appliquer: () => { this._memoriser(); el.couleur = k; this._signaler({ type: 'valeur', id: el.id }); }
    })), trad('Couleur')));

    if (ent.choixCharge) {
      // Déchargé par défaut ; chargé : sous la f.é.m. du premier générateur
      // ou de la première pile du circuit, à défaut 6 V
      const choix = this._selecteur(el, [
        { texte: trad('déchargé'), choisi: !(el.u0 > 0), appliquer: () => this.regler(el.id, 'u0', 0) },
        { texte: trad('chargé'), choisi: el.u0 > 0, appliquer: () => {
          const g = this.circuit.elements.find(o => (o.type === 'G' || o.type === 'PILE') && o.E > 0);
          this.regler(el.id, 'u0', g ? g.E : 6);
        } }
      ].map(c => Object.assign(c, { appliquer: (f => () => { f(); this._ouvrirBulle(); })(c.appliquer) })), trad('Au départ'));
      if (ligneDe.u0) b.insertBefore(choix, ligneDe.u0); else b.appendChild(choix);
    }

    const boutons = document.createElement('div');
    boutons.className = 'bulle-boutons';
    const bouton = (texte, action, titreB) => {
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'btn btn-toggle-one'; x.textContent = texte;
      if (titreB) x.title = titreB;
      x.addEventListener('click', action);
      boutons.appendChild(x);
    };
    if (el.type === 'K') bouton(el.c ? trad('Basculer') : (el.ferme ? trad('Ouvrir') : trad('Fermer')), () => { this.basculer(el.id); this._ouvrirBulle(); });
    for (const x of (this.opt.boutonsBulle ? this.opt.boutonsBulle(el) : [])) {
      bouton(x.texte, () => { x.action(); this._ouvrirBulle(); }, x.titre);
      if (x.remplacer) boutons.lastChild.dataset.remplacer = '';
    }
    if (!this.verrou) {
      if (estComposant(el)) bouton(trad('⟳ Pivoter'), () => this.pivoterSelection(), trad('Touche R ou molette'));
      if (inversable(el)) bouton(trad('⇄ Inverser'), () => this.inverser(), trad('Échanger ses bornes (+ et −) sans le déplacer'));
      if (estComposant(el)) bouton(trad('Dupliquer'), () => this.dupliquerSelection(), trad('Ctrl+D'));
      bouton(trad('Supprimer'), () => this.supprimerSelection(), trad('Touche Suppr'));
    }
    if (boutons.children.length) b.appendChild(boutons);

    b.hidden = false;
    this._placerBulle();   // aucun champ ne prend le curseur : un clic dessus pour le modifier
  }

  // Bulle d'un nœud : nom du point, autres noms du même nœud
  _ouvrirBulleNoeud() {
    const p = this.noeudSel, b = this.bulle;
    b.innerHTML = '';
    const nom = nomDuPoint(this.circuit, p);
    const titre = document.createElement('div');
    titre.className = 'bulle-titre';
    titre.textContent = trad('Point{a}', { a: nom ? ' ' + nom : '' });
    b.appendChild(titre);
    const autres = nomsDuNoeud(this.circuit, p).filter(n => !_egal(n.p, p)).map(n => n.nom);
    const eq = equipotentielle(this.circuit, p);
    const detail = document.createElement('div');
    detail.className = 'bulle-detail';
    detail.textContent = autres.length ? trad('Relié par des fils à {a}', { a: autres.join(', ') })
      : (eq.fils.size ? (eq.fils.size > 1 ? trad('{n} fils reliés', { n: eq.fils.size }) : trad('{n} fil relié', { n: eq.fils.size })) : trad('borne sans fil'));
    b.appendChild(detail);

    const ligne = document.createElement('label');
    ligne.className = 'bulle-ligne';
    const lib = document.createElement('span');
    lib.textContent = trad('Nom du point');
    const champ = document.createElement('input');
    champ.type = 'text'; champ.className = 'bulle-champ'; champ.spellcheck = false; champ.maxLength = 5;
    champ.value = nom || nomLibre(this.circuit);
    const msg = document.createElement('span');
    msg.className = 'bulle-erreur';
    const appliquer = () => {
      const err = this._nommer(p, champ.value.trim());
      if (err) { champ.classList.add('invalide'); msg.textContent = err; }
    };
    champ.addEventListener('keydown', e => { if (e.key === 'Enter') appliquer(); });
    ligne.append(lib, champ);
    b.append(ligne, msg);

    const boutons = document.createElement('div');
    boutons.className = 'bulle-boutons';
    const bouton = (texte, action, t) => {
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'btn btn-toggle-one'; x.textContent = texte; if (t) x.title = t;
      x.addEventListener('click', action);
      boutons.appendChild(x);
    };
    bouton(nom ? trad('Renommer') : trad('Nommer'), appliquer, trad('Entrée'));
    if (nom) bouton(trad('Effacer le nom'), () => this._nommer(p, ''), trad('Touche Suppr'));
    b.appendChild(boutons);
    b.hidden = false;
    this._placerBulle();
    // point sans nom : on peut taper le nom tout de suite (champ vide, rien de sélectionné)
    if (!nom && window.matchMedia('(pointer: fine)').matches) champ.focus({ preventScroll: true });
  }

  // Donne le nom au point p ('' : l'efface) → message d'erreur ou null
  _nommer(p, nom) {
    if (nom === (nomDuPoint(this.circuit, p) || '')) return null;
    const err = verifierNom(this.circuit, p, nom);
    if (err) return err;
    this._memoriser();
    nommerPoint(this.circuit, p, nom);
    this._signaler({ type: 'valeur' });
    if (this.noeudActif) this._ouvrirBulle();
    return null;
  }

  // Barre de groupe (plusieurs éléments sélectionnés) : à la place de la
  // bulle, indispensable au doigt (ni clavier ni molette)
  _ouvrirBarre() {
    const b = this.bulle;
    b.innerHTML = '';
    const ids = [...this.sel];
    const nc = ids.filter(id => { const e = this._el(id); return e && estComposant(e); }).length;
    const titre = document.createElement('div');
    titre.className = 'bulle-titre';
    titre.textContent = trad('{a} éléments', { a: ids.length });
    b.appendChild(titre);
    const detail = document.createElement('div');
    detail.className = 'bulle-detail';
    detail.textContent = (nc > 1 ? trad('{n} composants', { n: nc }) : trad('{n} composant', { n: nc })) + ', ' + (ids.length - nc > 1 ? trad('{n} fils', { n: ids.length - nc }) : trad('{n} fil', { n: ids.length - nc }));
    b.appendChild(detail);
    const boutons = document.createElement('div');
    boutons.className = 'bulle-boutons';
    const bouton = (texte, action, titreB) => {
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'btn btn-toggle-one'; x.textContent = texte; x.title = titreB;
      x.addEventListener('click', action);
      boutons.appendChild(x);
    };
    if (!this.verrou) {
      bouton(trad('⟳ Pivoter'), () => this.pivoterSelection(), trad('Touche R ou molette'));
      bouton(trad('Dupliquer'), () => this.dupliquerSelection(), trad('Ctrl+D'));
      bouton(trad('Copier'), () => this.copierSelection(), trad('Ctrl+C'));
      bouton(trad('Supprimer'), () => this.supprimerSelection(), trad('Touche Suppr'));
    }
    b.appendChild(boutons);
    b.hidden = false;
    this._placerBulle();
  }

  _selecteur(el, choix, libelle) {
    const ligne = document.createElement('label');
    ligne.className = 'bulle-ligne';
    const nom = document.createElement('span');
    nom.textContent = libelle;
    const s = document.createElement('select');
    s.className = 'bulle-champ';
    choix.forEach((c, i) => { const o = document.createElement('option'); o.value = i; o.textContent = c.texte; if (c.choisi) o.selected = true; s.appendChild(o); });
    if (!choix.some(c => c.choisi)) { const o = document.createElement('option'); o.textContent = trad('autre'); o.selected = true; o.disabled = true; s.prepend(o); }
    s.addEventListener('change', () => choix[+s.value].appliquer());
    ligne.append(nom, s);
    return ligne;
  }

  _versCurseur(c, v) {
    if (c.log) return Math.round(1000 * Math.log(Math.max(c.min, Math.min(c.max, v)) / c.min) / Math.log(c.max / c.min));
    return Math.round(1000 * (Math.max(c.min, Math.min(c.max, v)) - c.min) / (c.max - c.min));
  }
  _depuisCurseur(c, x) {
    let v = c.log ? c.min * Math.pow(c.max / c.min, x / 1000) : c.min + (c.max - c.min) * x / 1000;
    if (c.log) { const e = Math.pow(10, Math.floor(Math.log10(v)) - 1); v = Math.round(v / e) * e; }   // 2 chiffres significatifs
    else if (c.pas) v = Math.round(v / c.pas) * c.pas;
    return parseFloat(v.toPrecision(6));
  }

  // Change une valeur ; sansHistorique : pendant un glissé de curseur
  regler(id, cle, valeur, sansHistorique) {
    const el = this._el(id);
    if (!el) return;
    if (!sansHistorique) this._memoriser();
    el[cle] = valeur;
    this._signaler({ type: 'valeur', id });
  }

  // Bulle à côté du composant : à droite s'il y a la place, sinon à gauche,
  // toujours à l'intérieur du conteneur
  _placerBulle() {
    const els = [...this.sel].map(id => this._el(id)).filter(Boolean);
    const b = this.bulle;
    const noeud = this.noeudActif;
    if (!b || (!els.length && !noeud) || b.hidden) return;
    const v = this.vue, p = v.pas;
    const cr = this.conteneur.getBoundingClientRect(), vr = this.canvas.getBoundingClientRect();
    const dx = vr.left - cr.left, dy = vr.top - cr.top;
    const W = cr.width, H = cr.height, bw = b.offsetWidth, bh = b.offsetHeight;
    const X = q => dx + v.ox + q[0] * p, Y = q => dy + v.oy + q[1] * p;
    const cadre = (pts, m) => [Math.min(...pts.map(X)) - m, Math.min(...pts.map(Y)) - m, Math.max(...pts.map(X)) + m, Math.max(...pts.map(Y)) + m];

    // Ce qu'il ne faut pas cacher, avec un poids : l'élément sélectionné,
    // les afficheurs (on veut les voir réagir), les composants et leurs
    // étiquettes, les fils, les boutons de zoom
    const selPts = [];
    for (const el of els) for (const q of bornesDe(el)) selPts.push(q);
    if (noeud) selPts.push(noeud);
    const sel = cadre(selPts, 0.5 * p);
    const obstacles = [[sel, 30]];
    const tous = [];
    for (const el of this.circuit.elements) {
      const pts = bornesDe(el);
      for (const q of pts) tous.push(q);
      if (el.type === 'W') { obstacles.push([cadre(pts, 0.15 * p), 1]); continue; }
      obstacles.push([cadre(pts, 0.45 * p), 4]);
    }
    // Étiquettes, afficheurs et noms tels qu'ils ont été dessinés
    for (const [a0, b0, a1, b1, poids] of this._zones || []) obstacles.push([[a0 + dx, b0 + dy, a1 + dx, b1 + dy], poids]);
    if (this.boutonsZoom) {
      const z = this.boutonsZoom.getBoundingClientRect();
      obstacles.push([[z.left - cr.left, z.top - cr.top, z.right - cr.left, z.bottom - cr.top], 50]);
    }
    const recouvrement = (x, y) => {
      let total = 0;
      for (const [[a0, b0, a1, b1], poids] of obstacles) {
        // marge autour de tout sauf les fils : une bulle qui frôle une
        // étiquette la cache déjà à moitié
        const g = poids > 1 ? 8 : 0;
        const l = Math.min(a1 + g, x + bw) - Math.max(a0 - g, x), h = Math.min(b1 + g, y + bh) - Math.max(b0 - g, y);
        if (l > 0 && h > 0) total += l * h * poids;
      }
      return total;
    };

    // Places possibles : autour de la sélection, juste à l'extérieur du
    // circuit (à la hauteur ou à l'aplomb de la sélection), coins de la zone
    // (le troisième nombre marque les places éloignées, qui passent après)
    const m = 0.7 * p, sx = (sel[0] + sel[2]) / 2, sy = (sel[1] + sel[3]) / 2;
    let circ = tous.length ? cadre(tous, 0.5 * p) : sel;
    for (const [a0, b0, a1, b1] of this._zones || []) circ = [Math.min(circ[0], a0 + dx), Math.min(circ[1], b0 + dy), Math.max(circ[2], a1 + dx), Math.max(circ[3], b1 + dy)];
    const places = [
      [sel[2] + m, sy - bh / 2], [sel[0] - m - bw, sy - bh / 2],
      [sx - bw / 2, sel[1] - m - bh], [sx - bw / 2, sel[3] + m],
      [circ[2] + m, sy - bh / 2], [circ[0] - m - bw, sy - bh / 2],
      [sx - bw / 2, circ[1] - m - bh], [sx - bw / 2, circ[3] + m],
      [4, 4, 1], [W - bw - 4, 4, 1], [4, H - bh - 4, 1], [W - bw - 4, H - bh - 4, 1]
    ];
    // … et un quadrillage de toute la zone, pour les vues serrées où aucune
    // de ces places n'est libre
    for (let x = 4; x < W - bw; x += 40) for (let y = 4; y < H - bh; y += 40) places.push([x, y, 1]);
    let meilleur = null, score = Infinity;
    for (let [x, y, coin] of places) {
      x = Math.max(4, Math.min(W - bw - 4, x));
      y = Math.max(4, Math.min(H - bh - 4, y));
      // Recouvrement d'abord (une aire en px², donc tout recouvrement compte
      // plus que l'éloignement) ; puis la place la plus proche de la sélection
      const d = Math.hypot(x + bw / 2 - sx, y + bh / 2 - sy);
      // (les coins de la zone, loin du circuit, passent après les places voisines)
      const sc = recouvrement(x, y) + d + (coin ? 600 : 0);
      if (sc < score) { score = sc; meilleur = [x, y]; }
    }
    b.style.left = meilleur[0] + 'px'; b.style.top = meilleur[1] + 'px';
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Dessin
  // ─────────────────────────────────────────────────────────────────────
  demanderDessin() {
    if (this._attente) return;
    this._attente = requestAnimationFrame(() => { this._attente = 0; this.dessiner(); });
  }

  dessiner() {
    const ctx = this.ctx, v = this.vue, p = v.pas;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    const exp = this._export;   // rendu d'une image (rendreImage) : ni grille ni bornes libres, fond déjà blanc
    LUEURS.actives = this.affichage.lueur !== false;
    if (!exp) ctx.clearRect(0, 0, w, h);
    // Éléments en main : dessinés à part, à la fin
    const enMain = this.main && this.main.ids;
    const c = enMain ? Object.assign({}, this.circuit, { elements: this.circuit.elements.filter(el => !enMain.includes(el.id)) })
      : (this.apercu || this.circuit);
    this._zones = [];   // étiquettes, afficheurs, noms dessinés : [x0, y0, x1, y1, poids] (canvas), pour placer la bulle

    // ── Grille de points ──
    if (!exp) {
    ctx.fillStyle = '#d6cdbf';
    const r = Math.max(1, p * 0.045);
    const [lw, lh] = this._taille || [this.canvas.clientWidth, this.canvas.clientHeight];
    const i0 = Math.max(0, Math.floor(-v.ox / p)), i1 = Math.min(this.grille.x, Math.ceil((lw - v.ox) / p));
    const j0 = Math.max(0, Math.floor(-v.oy / p)), j1 = Math.min(this.grille.y, Math.ceil((lh - v.oy) / p));
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        ctx.beginPath(); ctx.arc(v.ox + i * p, v.oy + j * p, r, 0, 2 * Math.PI); ctx.fill();
      }
    }
    }

    const etatDe = id => (this.opt.etatDe ? this.opt.etatDe(id) : null);
    // Couleur de chaque nœud (option) : fil → couleur, point → couleur
    const teintes = this.affichage.noeuds ? this._teintesNoeuds(c) : null;
    const couleurDe = (el, e) => (this.sel.has(el.id) ? COULEURS_SCHEMA.selection
      : (e && e.couleur) || (teintes && el.type === 'W' && teintes.fil.get(el.id))
      || ((e && e.grise) ? COULEURS_SCHEMA.grise : COULEURS_SCHEMA.trait));
    this._teinteDuPoint = q => (teintes && teintes.point.get(cleDePoint(q))) || EDITEUR.COULEUR_NOEUD;
    // Vue Montage : dessins de paillasse (symboles.js)
    const montage = this.affichage.vue === 'montage';
    const optMontage = (el, e) => (montage ? {
      montage: true,
      cable: (teintes && el.type === 'W' && teintes.fil.get(el.id)) || (e && e.couleur) || null,
      halo: this.sel.has(el.id) ? COULEURS_SCHEMA.selection : null
    } : {});

    // ── Nœud sélectionné : tout le nœud électrique en surbrillance ──
    const nd = this.noeudActif;
    if (nd) {
      const eq = equipotentielle(c, nd);
      ctx.save();
      ctx.strokeStyle = this._teinteDuPoint(nd); ctx.globalAlpha = 0.3;
      ctx.lineWidth = epaisseurTrait(p) * 5; ctx.lineCap = 'round';
      for (const w of c.elements) {
        if (!eq.fils.has(w.id)) continue;
        ctx.beginPath(); ctx.moveTo(v.ox + w.a[0] * p, v.oy + w.a[1] * p); ctx.lineTo(v.ox + w.b[0] * p, v.oy + w.b[1] * p); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(v.ox + nd[0] * p, v.oy + nd[1] * p, p * 0.18, 0, 2 * Math.PI); ctx.fillStyle = this._teinteDuPoint(nd); ctx.fill();
      ctx.restore();
    }

    // ── Fils, puis composants ──
    for (const el of c.elements) if (el.type === 'W') { const e = etatDe(el.id); dessinerSymbole(ctx, el, v, Object.assign({ couleur: couleurDe(el, e), etat: e }, optMontage(el, e))); }
    // Couleur des nœuds : les pattes des composants prennent la couleur du
    // nœud de leur borne (sauf composant sélectionné ou coloré par la page)
    const pattes = (el, e) => {
      if (!teintes || this.sel.has(el.id) || (e && e.couleur)) return null;
      const t = q => teintes.point.get(cleDePoint(q)) || null;
      return el.c ? [t(el.p1), t(el.p2), t(el.c)] : el.a ? [t(el.a), t(el.b)] : null;
    };
    for (const el of c.elements) if (el.type !== 'W') { const e = etatDe(el.id); dessinerSymbole(ctx, el, v, Object.assign({ couleur: couleurDe(el, e), etat: e, pattes: pattes(el, e) }, optMontage(el, e))); }

    // ── Sens conventionnel du courant : une flèche au milieu de chaque fil
    //    parcouru par un courant (taille fixe, quelle que soit l'intensité) ──
    if (this.affichage.sens) {
      ctx.save();
      // Pointe assez grosse pour déborder nettement du fil, liseré blanc qui
      // la détache du trait (sombre ou coloré par nœud)
      ctx.fillStyle = EDITEUR.COULEUR_SENS;
      ctx.strokeStyle = '#ffffff'; ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(2, 0.07 * p);
      const t = Math.max(7, Math.min(17, 0.3 * p));
      for (const w of c.elements) {
        if (w.type !== 'W') continue;
        const e = etatDe(w.id);
        if (!e || !e.courant) continue;
        const [d, f] = e.courant > 0 ? [w.a, w.b] : [w.b, w.a];
        const ux = Math.sign(f[0] - d[0]), uy = Math.sign(f[1] - d[1]);
        const X = v.ox + (w.a[0] + w.b[0]) / 2 * p, Y = v.oy + (w.a[1] + w.b[1]) / 2 * p;
        ctx.beginPath();
        ctx.moveTo(X + ux * t, Y + uy * t);
        ctx.lineTo(X - ux * t - uy * t * 0.8, Y - uy * t + ux * t * 0.8);
        ctx.lineTo(X - ux * t * 0.4, Y - uy * t * 0.4);
        ctx.lineTo(X - ux * t + uy * t * 0.8, Y - uy * t - ux * t * 0.8);
        ctx.closePath(); ctx.stroke(); ctx.fill();
      }
      ctx.restore();
    }

    // ── Jonctions (≥ 3 connexions) et bornes libres ──
    const deg = degresDesPoints(c);
    for (const [k, n] of deg) {
      const [x, y] = k.split(',').map(Number), X = v.ox + x * p, Y = v.oy + y * p;
      if (n >= 3) {
        ctx.fillStyle = (teintes && teintes.point.get(k)) || (montage ? MONTAGE.cable : COULEURS_SCHEMA.trait);
        ctx.beginPath(); ctx.arc(X, Y, Math.max(2.5, p * (montage ? 0.12 : 0.11)), 0, 2 * Math.PI); ctx.fill();
      } else if (n === 1 && !exp) {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8a96a0'; ctx.lineWidth = Math.max(1, p * 0.035);
        ctx.beginPath(); ctx.arc(X, Y, Math.max(2.5, p * 0.1), 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      }
    }

    // ── Étiquettes, noms des points ──
    // (éléments en main compris, à leur place provisoire et sans mesure : les
    // autres étiquettes les évitent)
    const bloc = enMain ? blocBouge(this.circuit, enMain, this.main.quarts, this.main.dx, this.main.dy) : null;
    if (bloc) this._dessinerEtiquettes(ctx, Object.assign({}, c, { elements: c.elements.concat(bloc) }), id => (enMain.includes(id) ? null : etatDe(id)));
    else this._dessinerEtiquettes(ctx, c, etatDe);
    if (this.affichage.points !== false) this._dessinerNoms(ctx, c);
    if (nd) {
      ctx.strokeStyle = this._teinteDuPoint(nd); ctx.lineWidth = Math.max(1.5, p * 0.06);
      ctx.beginPath(); ctx.arc(v.ox + nd[0] * p, v.oy + nd[1] * p, p * 0.24, 0, 2 * Math.PI); ctx.stroke();
    }

    // ── Survol d'une borne ou d'un fil : départ possible d'un fil ──
    const s = this.survol;
    if (!this.geste && !this.pose && !this.collage && !this.main && s && (s.genre === 'borne' || s.genre === 'fil') && !this.verrou && !this._dansGroupe(s)) {
      ctx.strokeStyle = COULEURS_SCHEMA.selection; ctx.lineWidth = Math.max(1.5, p * 0.05);
      ctx.beginPath(); ctx.arc(v.ox + s.p[0] * p, v.oy + s.p[1] * p, p * 0.22, 0, 2 * Math.PI); ctx.stroke();
    }

    // ── Fil en cours de tracé ──
    const g = this.geste;
    if (g && g.genre === 'fil' && (g.P[0] !== g.Q[0] || g.P[1] !== g.Q[1])) {
      const coude = choisirCoude(this.circuit, g.P, g.Q, g.coude || 'h');
      const K = coude === 'v' ? [g.P[0], g.Q[1]] : [g.Q[0], g.P[1]];
      ctx.save();
      ctx.strokeStyle = COULEURS_SCHEMA.selection; ctx.lineWidth = epaisseurTrait(p); ctx.lineCap = 'round';
      ctx.setLineDash([p * 0.18, p * 0.14]);
      ctx.beginPath();
      ctx.moveTo(v.ox + g.P[0] * p, v.oy + g.P[1] * p);
      ctx.lineTo(v.ox + K[0] * p, v.oy + K[1] * p);
      ctx.lineTo(v.ox + g.Q[0] * p, v.oy + g.Q[1] * p);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = COULEURS_SCHEMA.selection;
      ctx.beginPath(); ctx.arc(v.ox + g.Q[0] * p, v.oy + g.Q[1] * p, p * 0.22, 0, 2 * Math.PI); ctx.stroke();
    }

    // ── Cadre de sélection ──
    if (g && g.genre === 'cadre' && g.actif) {
      const x0 = v.ox + Math.min(g.g0[0], g.g1[0]) * p, y0 = v.oy + Math.min(g.g0[1], g.g1[1]) * p;
      const w = Math.abs(g.g1[0] - g.g0[0]) * p, hh = Math.abs(g.g1[1] - g.g0[1]) * p;
      ctx.save();
      ctx.fillStyle = 'rgba(42, 106, 170, 0.08)';
      ctx.fillRect(x0, y0, w, hh);
      ctx.strokeStyle = COULEURS_SCHEMA.selection; ctx.lineWidth = Math.max(1, p * 0.035);
      ctx.setLineDash([p * 0.15, p * 0.1]);
      ctx.strokeRect(x0, y0, w, hh);
      ctx.restore();
    }

    // ── Morceau en cours de collage ──
    if (this.collage && this.collage.point) {
      const ok = this._collable(this.collage.point);
      const coul = ok ? COULEURS_SCHEMA.selection : COULEURS_SCHEMA.borneA;
      const nv = placerMorceau(this.circuit, this.collage.morceau, this.collage.point);
      const fm = () => (montage ? { montage: true, halo: coul } : {});
      for (const el of nv) if (el.type === 'W') dessinerSymbole(ctx, el, v, Object.assign({ couleur: coul, fantome: true }, fm(el)));
      for (const el of nv) if (el.type !== 'W') dessinerSymbole(ctx, el, v, Object.assign({ couleur: coul, fantome: true }, fm(el)));
    }

    // ── Éléments en main (rouges tant que la place manque) ──
    if (bloc) {
      const coul = this._circuitMain() ? COULEURS_SCHEMA.selection : COULEURS_SCHEMA.borneA;
      for (const el of bloc.filter(x => x.type === 'W').concat(bloc.filter(x => x.type !== 'W'))) {
        dessinerSymbole(ctx, el, v, Object.assign({ couleur: coul, fantome: true }, montage ? { montage: true, halo: coul } : {}));
      }
    }

    // ── Composant en cours de pose ──
    if (this.pose && this.pose.point) {
      const el = this._composantPose(this.pose.point);
      const ok = this._posable(el);
      const coul = ok ? COULEURS_SCHEMA.selection : COULEURS_SCHEMA.borneA;
      dessinerSymbole(ctx, el, v, Object.assign({ couleur: coul, fantome: true }, montage ? { montage: true, halo: coul } : {}));
    }
  }

  // Étiquette rouge « grillée » en (X, Y) : vy 'haut' (Y = son bord du
  // haut) ou 'milieu' ; bord 'gauche' (X = son bord gauche), 'droite' (X =
  // son bord droit) ou centrée ; texte : « grillée » par défaut (« fondu »)
  _etiquetteGrillee(ctx, X, Y, vy, bord, texte) {
    const p = this.vue.pas;
    texte = texte || trad('grillée');
    ctx.save();
    ctx.font = 'bold ' + Math.max(10, Math.round(0.28 * p)) + 'px "Segoe UI", Arial, sans-serif';
    const w = ctx.measureText(texte).width + 0.3 * p, h = Math.max(14, 0.42 * p);
    const x0 = bord === 'gauche' ? X : (bord === 'droite' ? X - w : X - w / 2), y0 = vy === 'haut' ? Y : Y - h / 2;
    ctx.fillStyle = '#c62828';
    ctx.beginPath(); ctx.roundRect(x0, y0, w, h, h / 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(texte, x0 + w / 2, y0 + h / 2 + 0.5);
    ctx.restore();
    if (this._zones) this._zones.push([x0, y0, x0 + w, y0 + h, 6]);
  }

  // ─────────────────────────────────────────────────────────────────────
  //  Image du circuit (export) : fond blanc, sans grille, sans sélection,
  //  recadrée sur ce qui est dessiné (marge d'un demi-pas).
  //  opt : { affichage (remplace en partie this.affichage), etatDe (état à
  //  dessiner, sinon celui de la page), echelle (pixels de l'image par
  //  pixel d'écran, 3 par défaut), pas (40 px par défaut) }
  //  → canvas, ou null si le circuit est vide
  // ─────────────────────────────────────────────────────────────────────
  rendreImage(opt) {
    const o = opt || {}, pas = o.pas || 40;
    const pts = [];
    for (const el of this.circuit.elements) for (const q of bornesDe(el)) pts.push(q);
    for (const n of this.circuit.noeuds || []) pts.push(n.p);
    if (!pts.length) return null;
    // Zone dessinée large (étiquettes, afficheurs, dessins de montage), puis
    // recadrage sur les pixels non blancs d'un premier rendu à petite échelle
    const m = 4, gx0 = Math.min(...pts.map(q => q[0])) - m, gy0 = Math.min(...pts.map(q => q[1])) - m;
    const W = (Math.max(...pts.map(q => q[0])) + m - gx0) * pas, H = (Math.max(...pts.map(q => q[1])) + m - gy0) * pas;
    const rendu = (k, x0, y0, w, h) => {
      const cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
      const ctx = cv.getContext('2d');
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx._dpr = k;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
      this._rendreDans(ctx, { pas, ox: -gx0 * pas - x0, oy: -gy0 * pas - y0 }, o);
      return cv;
    };
    const k0 = 0.5, brouillon = rendu(k0, 0, 0, W, H);
    const d = brouillon.getContext('2d').getImageData(0, 0, brouillon.width, brouillon.height).data;
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    for (let j = 0; j < brouillon.height; j++) {
      for (let i = 0; i < brouillon.width; i++) {
        const q = (j * brouillon.width + i) * 4;
        if (d[q] < 248 || d[q + 1] < 248 || d[q + 2] < 248) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
      }
    }
    if (x1 < 0) return null;
    const marge = 0.75 * pas;
    const cx0 = x0 / k0 - marge, cy0 = y0 / k0 - marge, cw = (x1 + 1 - x0) / k0 + 2 * marge, ch = (y1 + 1 - y0) / k0 + 2 * marge;
    // Échelle : au plus ~24 millions de pixels (limite des navigateurs)
    const k = Math.min(o.echelle || 3, Math.sqrt(2.4e7 / (cw * ch)));
    return rendu(k, cx0, cy0, cw, ch);
  }

  // Dessine le circuit dans un autre contexte, avec une autre vue et
  // d'autres options d'affichage, sans toucher à l'éditeur
  _rendreDans(ctx, vue, o) {
    const garde = {
      ctx: this.ctx, vue: this.vue, affichage: this.affichage, sel: this.sel, noeudSel: this.noeudSel,
      survol: this.survol, geste: this.geste, pose: this.pose, collage: this.collage, main: this.main, apercu: this.apercu,
      opt: this.opt, _teintes: this._teintes, _zones: this._zones, _obstaclesTension: this._obstaclesTension
    };
    Object.assign(this, {
      ctx, vue, affichage: Object.assign({}, this.affichage, o.affichage || {}), sel: new Set(), noeudSel: null,
      survol: null, geste: null, pose: null, collage: null, main: null, apercu: null,
      opt: o.etatDe ? Object.assign({}, this.opt, { etatDe: o.etatDe }) : this.opt,
      _teintes: new Map(this._teintes), _export: true
    });
    const fond = COULEURS_SCHEMA.fond;
    COULEURS_SCHEMA.fond = '#ffffff';   // intérieur des symboles : blanc comme le fond de l'image
    try { this.dessiner(); }
    finally { Object.assign(this, garde); this._export = false; COULEURS_SCHEMA.fond = fond; }
  }

  // Débord à l'écran d'un composant (pas) : dessin de la vue Montage, ou en
  // Schéma flèches de lumière de la DEL (à gauche du sens a → b) ; null sinon
  _debord(el) {
    if (this.affichage.vue === 'montage') return debordMontage(el);
    if (el.type !== 'DEL' || !el.a || el.c) return null;
    const ang = Math.atan2(el.b[1] - el.a[1], el.b[0] - el.a[0]);
    const ux = Math.round(Math.sin(ang)), uy = Math.round(-Math.cos(ang)), f = 0.68, d = 0.3;
    return { haut: uy < 0 ? f : (uy ? d : 0), bas: uy > 0 ? f : (uy ? d : 0), gauche: ux < 0 ? f : (ux ? d : 0), droite: ux > 0 ? f : (ux ? d : 0) };
  }

  // Inverse les bornes du composant polarisé sélectionné (a ↔ b) sans le
  // déplacer ; le dessin de montage garde son côté (el.retourne basculé) ;
  // annulable
  inverser() {
    const el = this._el(this.selection);
    if (!el || this.verrou || !inversable(el)) return;
    this._memoriser();
    const c = copierCircuit(this.circuit), x = c.elements.find(e => e.id === el.id);
    [x.a, x.b] = [x.b, x.a];
    if (x.retourne) delete x.retourne; else x.retourne = true;
    this.circuit = c;
    this._signaler({ type: 'structure', id: el.id });
    this._placerBulle();
  }

  // Couleur de chaque nœud électrique. Pour qu'un nœud garde sa couleur
  // pendant qu'on construit le circuit, chacun reprend la couleur que
  // portaient le plus de ses points au dessin précédent (si elle est
  // libre) ; les plus grands nœuds choisissent d'abord. Deux nœuds fusionnés
  // gardent celle du plus grand ; un nœud coupé en deux : la moitié la plus
  // grande la garde. → { fil: Map(id → couleur), point: Map(clé → couleur) }
  // Un groupe = des points au même potentiel d'après le schéma (fils,
  // interrupteurs fermés, inverseurs, ampèremètres), pas un nœud au sens strict.
  _teintesNoeuds(c) {
    const T = EDITEUR.TEINTES_NOEUDS;
    // Groupes de même potentiel lus sur le schéma (sans physique) : points
    // reliés par des fils, ou à travers un conducteur parfait — interrupteur
    // fermé, contact actif d'un inverseur, ampèremètre. Un groupe est coloré
    // s'il a un fil ou s'il touche au moins deux composants (bornes qui se
    // touchent directement).
    const parent = new Map();
    const trouver = k => { if (!parent.has(k)) parent.set(k, k); while (parent.get(k) !== k) k = parent.get(k); return k; };
    const unir = (a, b) => { const ra = trouver(a), rb = trouver(b); if (ra !== rb) parent.set(ra, rb); };
    for (const el of c.elements) {
      if (el.type === 'W') {
        const ka = cleDePoint(el.a);
        for (const q of [el.b].concat(pointsDuTrace(el.a, el.b))) unir(ka, cleDePoint(q));
        continue;
      }
      for (const q of bornesDe(el)) trouver(cleDePoint(q));
      if (el.type === 'K' && el.c) unir(cleDePoint(el.c), cleDePoint(el.position === 2 ? el.p2 : el.p1));
      else if ((el.type === 'K' && el.ferme) || el.type === 'A') unir(cleDePoint(el.a), cleDePoint(el.b));
    }
    const groupes = new Map();
    const groupe = k => { const r = trouver(k); let g = groupes.get(r); if (!g) groupes.set(r, g = { fils: new Set(), points: new Set(), composants: new Set() }); return g; };
    for (const el of c.elements) {
      if (el.type === 'W') {
        const g = groupe(cleDePoint(el.a));
        g.fils.add(el.id);
        for (const q of [el.a, el.b].concat(pointsDuTrace(el.a, el.b))) g.points.add(cleDePoint(q));
      } else {
        for (const q of bornesDe(el)) { const g = groupe(cleDePoint(q)); g.points.add(cleDePoint(q)); g.composants.add(el.id); }
      }
    }
    const noeuds = [...groupes.values()].filter(g => g.fils.size || g.composants.size >= 2);
    noeuds.sort((a, b) => b.points.size - a.points.size);
    const usage = new Array(T.length).fill(0), choix = [];
    for (const n of noeuds) {
      const votes = new Map();
      for (const k of n.points) { const i = this._teintes.get(k); if (i !== undefined) votes.set(i, (votes.get(i) || 0) + 1); }
      let i = -1, meilleur = 0;
      for (const [j, nb] of votes) if (usage[j] === 0 && (nb > meilleur || (nb === meilleur && j < i))) { i = j; meilleur = nb; }
      if (i < 0) i = usage.indexOf(Math.min(...usage));   // la première couleur libre (ou la moins prise)
      usage[i]++;
      choix.push(i);
    }
    this._teintes = new Map();
    const fil = new Map(), point = new Map();
    noeuds.forEach((n, j) => {
      for (const k of n.points) { this._teintes.set(k, choix[j]); point.set(k, T[choix[j]]); }
      for (const id of n.fils) fil.set(id, T[choix[j]]);
    });
    return { fil, point };
  }

  // Noms des points : un point et le nom, dans le quart (haut-gauche de
  // préférence) le moins encombré par les composants
  _dessinerNoms(ctx, c) {
    const noms = c.noeuds || [];
    if (!noms.length) return;
    const v = this.vue, p = v.pas;
    const corps = c.elements.filter(e => estComposant(e) && e.a && e.b);
    const quarts = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    ctx.save();
    ctx.font = 'bold ' + Math.max(11, Math.round(0.44 * p)) + 'px "Segoe UI", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const n of noms) {
      let meilleur = quarts[0], gene = Infinity;
      for (const q of quarts) {
        const centre = [n.p[0] + 0.45 * q[0], n.p[1] + 0.45 * q[1]];
        let g = 0;
        for (const d of corps) if (_distSegment(centre, d.a, d.b) < 0.5) g++;
        for (const m of noms) if (m !== n && Math.hypot(m.p[0] - centre[0], m.p[1] - centre[1]) < 0.7) g++;
        if (g < gene) { gene = g; meilleur = q; }
      }
      const X = v.ox + n.p[0] * p, Y = v.oy + n.p[1] * p;
      ctx.fillStyle = this._teinteDuPoint(n.p);
      ctx.beginPath(); ctx.arc(X, Y, Math.max(2.5, p * 0.09), 0, 2 * Math.PI); ctx.fill();
      ctx.textAlign = meilleur[0] < 0 ? 'right' : 'left';
      const tx = X + meilleur[0] * 0.16 * p, ty = Y + meilleur[1] * 0.34 * p;
      ctx.strokeStyle = (this._export ? 'rgba(255, 255, 255, 0.95)' : 'rgba(253, 248, 240, 0.95)'); ctx.lineWidth = Math.max(3, p * 0.12);
      ctx.strokeText(n.nom, tx, ty);
      const ln = ctx.measureText(n.nom).width, nx0 = ctx.textAlign === 'right' ? tx - ln : tx;
      this._zones.push([nx0, ty - 0.3 * p, nx0 + ln, ty + 0.3 * p, 2]);
      ctx.fillText(n.nom, tx, ty);
    }
    ctx.restore();
  }

  _dessinerEtiquettes(ctx, c, etatDe) {
    const v = this.vue, p = v.pas;
    const tailleNom = Math.max(10, Math.round(0.36 * p)), tailleVal = Math.max(9, Math.round(0.32 * p));
    ctx.save();
    ctx.textBaseline = 'middle';
    // Points occupés (corps, bornes, fils) : l'étiquette d'un dipôle vertical
    // va du côté le moins encombré
    const occupes = new Set();
    for (const el of c.elements) {
      if (el.type === 'W') { for (const q of [el.a, el.b].concat(pointsDuTrace(el.a, el.b))) occupes.add(cleDePoint(q)); }
      else for (const q of pointsDuCorps(el).concat(bornesDe(el))) occupes.add(cleDePoint(q));
    }
    // Obstacles des flèches de tension : corps des composants (poids 4) et
    // fils (poids 1), en pixels
    if (this.affichage.tensions) {
      const px = q => [v.ox + q[0] * p, v.oy + q[1] * p];
      // (dipôle : marge sur les côtés seulement, pas au-delà des bornes, où
      // passent les fils ; inverseur : marge tout autour)
      this._obstaclesTension = c.elements.filter(e => e.type !== 'M').map(e => {
        const pts = bornesDe(e).map(px), g = (e.type === 'W' ? 0.12 : 0.42) * p;
        const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
        const gx = e.c || e.type === 'W' || Math.min(...xs) !== Math.max(...xs) ? (e.c || e.type === 'W' ? g : 0) : g;
        const gy = e.c || e.type === 'W' || Math.min(...ys) !== Math.max(...ys) ? (e.c || e.type === 'W' ? g : 0) : g;
        // fils : poids 3, un texte posé dessus le coupe (liseré) et ferait
        // croire à un circuit ouvert
        // vue Montage : tout le dessin du composant
        const db = e.type !== 'W' ? this._debord(e, c) : null;
        if (db) return [[Math.min(...xs) - db.gauche * p, Math.min(...ys) - db.haut * p, Math.max(...xs) + db.droite * p, Math.max(...ys) + db.bas * p], 4];
        return [[Math.min(...xs) - gx, Math.min(...ys) - gy, Math.max(...xs) + gx, Math.max(...ys) + gy], e.type === 'W' ? 3 : 4];
      });
    }
    const encombrement = (x, y0, y1) => {
      let n = 0;
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) if (occupes.has(cleDePoint([x, y]))) n++;
      return n;
    };
    // 1er passage : place de chaque étiquette (nom, valeur) ; leurs cadres
    // sont des obstacles pour toutes les flèches de tension, même celles
    // écrites avant elles
    // Boîtes des composants (pixels) : une étiquette évite de s'y poser
    const pxl = q => [v.ox + q[0] * p, v.oy + q[1] * p];
    const boites = c.elements.filter(e => e.type !== 'W' && e.type !== 'M').map(e => {
      const pts = bornesDe(e).map(pxl), db = e.a && !e.c ? this._debord(e, c) : null;
      const xs2 = pts.map(q => q[0]), ys2 = pts.map(q => q[1]), g = 0.42 * p, h = xs2[0] === xs2[1] ? 'v' : 'h';
      const d = db || { haut: h === 'h' ? 0.42 : 0, bas: h === 'h' ? 0.42 : 0, gauche: h === 'v' ? 0.42 : 0, droite: h === 'v' ? 0.42 : 0 };
      if (e.c) return { id: e.id, r: [Math.min(...xs2) - g, Math.min(...ys2) - g, Math.max(...xs2) + g, Math.max(...ys2) + g] };
      return { id: e.id, r: [Math.min(...xs2) - d.gauche * p, Math.min(...ys2) - d.haut * p, Math.max(...xs2) + d.droite * p, Math.max(...ys2) + d.bas * p] };
    });
    const recouvre = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
    const tailleAff = Math.max(10, Math.round(0.38 * p));
    // Place de l'étiquette d'un composant d'un côté donné (cote : −1 gauche
    // ou dessus, +1 droite ou dessous) → { ax, ay, gauche, dessous, cadre }
    // (cadre en pixels, afficheur d'un appareil compris)
    const placer = (el, horizontal, cote, nom, val, appareil) => {
      const m = milieuDipole(el), db = this._debord(el, c), plus = k => (db ? Math.max(0, db[k] - 0.4) : 0);
      const gauche = !horizontal && cote < 0, dessous = horizontal && cote > 0;
      const ax = m[0] + (horizontal ? 0 : (gauche ? -0.62 - plus('gauche') : 0.62 + plus('droite')));
      const ay = m[1] + (horizontal ? (dessous ? 0.72 + plus('bas') : -0.72 - plus('haut')) : 0);
      const hl = tailleNom * 1.15, n = (nom ? 1 : 0) + (val ? 1 : 0);
      let lt = 0, cadre = null;
      if (nom) { ctx.font = 'bold ' + tailleNom + 'px monospace'; lt = Math.max(lt, ctx.measureText(nom).width); }
      if (val) { ctx.font = tailleVal + 'px "Segoe UI", Arial, sans-serif'; lt = Math.max(lt, ctx.measureText(val).width); }
      const X = v.ox + ax * p, Y = v.oy + ay * p;
      if (n) cadre = horizontal ? (dessous ? [X - lt / 2, Y - hl / 2, X + lt / 2, Y + (n - 0.5) * hl] : [X - lt / 2, Y - (n - 0.5) * hl, X + lt / 2, Y + hl / 2])
        : [gauche ? X - lt : X, Y - n * hl / 2, gauche ? X : X + lt, Y + n * hl / 2];
      if (appareil) {
        ctx.font = 'bold ' + tailleAff + 'px monospace';
        const w = ctx.measureText('400 mA').width + 0.4 * p, h = 0.58 * p;
        const ya = horizontal && !dessous ? Y - n * hl - 0.12 * p - h / 2 : Y + (horizontal ? (n - 0.5) * hl : n * hl / 2) + 0.1 * p;
        const xa = horizontal ? X - w / 2 : (gauche ? X - w : X);
        const r = [xa, ya, xa + w, ya + h];
        cadre = cadre ? [Math.min(cadre[0], r[0]), Math.min(cadre[1], r[1]), Math.max(cadre[2], r[2]), Math.max(cadre[3], r[3])] : r;
      }
      return { ax, ay, gauche, dessous, cadre };
    };
    // Centre du circuit : étiquettes vers l'intérieur, flèches de tension
    // et afficheurs des appareils vers l'extérieur. Composants du bord d'abord (intérieur, sauf si
    // l'étiquette y mord trop sur un composant), puis ceux des branches du
    // milieu : côté où l'étiquette mord le moins sur les autres étiquettes
    // et les composants (à égalité, le moins encombré)
    const xs = [], ys = [];
    for (const el of c.elements) for (const q of bornesDe(el)) { xs.push(q[0]); ys.push(q[1]); }
    const x0c = Math.min(...xs), x1c = Math.max(...xs), y0c = Math.min(...ys), y1c = Math.max(...ys);
    const cx = (x0c + x1c) / 2, cy = (y0c + y1c) / 2;
    const items = [];
    for (const el of c.elements) {
      if (!estComposant(el) || el.type === 'M') continue;
      const ent = CATALOGUE[el.type];
      // Appareil : afficheur à côté (schéma) ; en vue Montage, la valeur est
      // sur l'écran du multimètre
      const appareil = (el.type === 'A' || el.type === 'V') && this.affichage.vue !== 'montage';
      const nom = this.affichage.noms ? el.id : '';
      const val = this.affichage.valeurs && el.type !== 'A' && el.type !== 'V' ? ent.etiquette(el) : '';
      if (el.type === 'K' && el.c) {
        const ce = centreElement(el);
        items.push({ el, nom, val, appareil, horizontal: true, fixe: { ax: ce[0], ay: Math.min(el.c[1], el.p1[1], el.p2[1]) - 0.55, gauche: false, dessous: false, cadre: null } });
        continue;
      }
      const m = milieuDipole(el), horizontal = el.a[1] === el.b[1];
      const bord = horizontal ? (m[1] <= y0c + 0.01 || m[1] >= y1c - 0.01) : (m[0] <= x0c + 0.01 || m[0] >= x1c - 0.01);
      let cote = null;
      if (bord && (horizontal ? Math.abs(m[1] - cy) > 0.01 : Math.abs(m[0] - cx) > 0.01)) cote = horizontal ? (m[1] < cy ? 1 : -1) : (m[0] > cx ? -1 : 1);
      // Appareil à afficheur : vers l'extérieur (bandeau large, et jamais de
      // flèche de tension à lui laisser), l'intérieur reste dégagé
      if (cote && appareil) cote = -cote;
      // préférence d'une branche du milieu : côté le moins encombré (au-dessus, à droite à égalité)
      const db = this._debord(el, c), plus = k => (db ? Math.max(0, db[k] - 0.4) : 0);
      const encLigne = (y, xa, xb) => { let n = 0; for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++) if (occupes.has(cleDePoint([x, y]))) n++; return n; };
      const pref = horizontal
        ? (encLigne(el.a[1] + 1, el.a[0], el.b[0]) + plus('bas') < encLigne(el.a[1] - 1, el.a[0], el.b[0]) + plus('haut') ? 1 : -1)
        : (encombrement(el.a[0] - 1, el.a[1], el.b[1]) + plus('gauche') < encombrement(el.a[0] + 1, el.a[1], el.b[1]) + plus('droite') ? -1 : 1);
      // bord : l'intérieur (appareil : l'extérieur), sauf si l'étiquette y mordrait trop sur un composant ou une autre étiquette
      items.push({ el, nom, val, appareil, horizontal, bord: !!cote, pref: cote || pref, prix: cote ? 0.5 * p * p : 1 });
    }
    const cadres = [];
    const choisir = it => {
      if (it.fixe) return it.fixe;
      let meilleur = null;
      for (const cote of [it.pref, -it.pref]) {
        const pl = placer(it.el, it.horizontal, cote, it.nom, it.val, it.appareil);
        let sc = cote === it.pref ? 0 : it.prix;
        if (pl.cadre) {
          const g = [pl.cadre[0] - 6, pl.cadre[1] - 3, pl.cadre[2] + 6, pl.cadre[3] + 3];   // deux étiquettes collées se lisent comme une seule
          for (const k of cadres) sc += 10 * recouvre(g, k);
          for (const b of boites) if (b.id !== it.el.id) sc += 4 * recouvre(pl.cadre, b.r);
        }
        if (!meilleur || sc < meilleur.sc) meilleur = Object.assign(pl, { sc });
      }
      return meilleur;
    };
    const places = [];
    for (const passe of [true, false]) {
      for (const it of items) {
        if (!!(it.fixe || it.bord) !== passe) continue;
        const pl = choisir(it);
        if (pl.cadre) {
          cadres.push(pl.cadre);
          // texte sur texte : illisible, même de quelques pixels (cadre élargi, poids fort)
          if (this._obstaclesTension) this._obstaclesTension.push([[pl.cadre[0] - 4, pl.cadre[1] - 2, pl.cadre[2] + 4, pl.cadre[3] + 2], 40]);
        }
        places.push(Object.assign({ el: it.el, nom: it.nom, val: it.val, appareil: it.appareil, horizontal: it.horizontal }, pl));
      }
    }
    // 2e passage : flèches de tension (de préférence du côté opposé à
    // l'étiquette), étiquettes « grillée », puis noms et valeurs
    for (const { el, nom, val, appareil, ax, ay, horizontal, gauche, dessous, cadre } of places) {
      const e = etatDe(el.id);
      const cote = horizontal ? (dessous ? 1 : -1) : (gauche ? -1 : 1);
      if (this.affichage.tensions && e && e.tension && !(el.type === 'K' && el.c)) this._flecheTension(ctx, el, e.tension, horizontal, cote, cadre);
      // Composant grillé (lampe, DEL), fusible fondu, moteur bloqué : étiquette rouge, sous
      // un dipôle horizontal, sous le nom et la valeur d'un vertical
      if (e && (e.grillee || e.bloque) && el.a) {
        const n = (nom ? 1 : 0) + (val ? 1 : 0), hl = tailleNom * 1.15;
        const tg = e.bloque ? trad('bloqué') : (el.type === 'FUSIBLE' ? trad('fondu') : trad('grillée'));
        const db = this._debord(el, c), m = milieuDipole(el);
        if (horizontal && dessous && n) this._etiquetteGrillee(ctx, v.ox + ax * p, v.oy + ay * p + (n - 0.5) * hl + 0.12 * p, 'haut', undefined, tg);
        else if (horizontal) this._etiquetteGrillee(ctx, v.ox + m[0] * p, v.oy + (m[1] + (db ? db.bas : 0.45) + 0.12) * p, 'haut', undefined, tg);
        else this._etiquetteGrillee(ctx, v.ox + ax * p, v.oy + ay * p + (n ? n * hl / 2 + 0.12 * p : 0), n ? 'haut' : 'milieu', gauche ? 'droite' : 'gauche', tg);
      }
      if (!nom && !val && !appareil) continue;
      const X = v.ox + ax * p, Y = v.oy + ay * p;
      ctx.textAlign = horizontal ? 'center' : (gauche ? 'right' : 'left');
      ctx.fillStyle = this.sel.has(el.id) ? COULEURS_SCHEMA.selection : COULEURS_SCHEMA.trait;
      const lignes = [];
      if (nom) lignes.push(['bold ' + tailleNom + 'px monospace', nom]);
      if (val) lignes.push([tailleVal + 'px "Segoe UI", Arial, sans-serif', val]);
      // Lignes empilées vers le haut (horizontal, au-dessus), vers le bas
      // (horizontal, en dessous) ou centrées (vertical).
      // Afficheur d'un appareil : au-dessus du nom (horizontal au-dessus), en
      // dessous sinon, toujours du côté de l'étiquette.
      const hl = tailleNom * 1.15;
      let y0 = horizontal ? (dessous ? Y : Y - (lignes.length - 1) * hl) : Y - (lignes.length - 1) * hl / 2 - (appareil ? hl * 0.7 : 0);
      for (const [f, t] of lignes) {
        ctx.font = f; ctx.fillText(t, X, y0);
        const lt = ctx.measureText(t).width, ax0 = ctx.textAlign === 'center' ? X - lt / 2 : (ctx.textAlign === 'right' ? X - lt : X);
        this._zones.push([ax0, y0 - hl / 2, ax0 + lt, y0 + hl / 2, 2]);
        y0 += hl;
      }
      if (appareil) {
        const yA = horizontal && !dessous ? Y - (lignes.length ? lignes.length * hl : 0) - 0.12 * p : y0 + 0.1 * p;
        this._afficheur(ctx, el, e, horizontal ? 'centre' : (gauche ? 'gauche' : 'droite'), X, yA, p);
      }
    }
    ctx.restore();
  }

  // Flèche de la tension aux bornes d'un dipôle, parallèle à lui et décalée
  // sur un côté (de préférence à l'opposé de l'étiquette), pointe vers la
  // borne au potentiel le plus élevé ; flèche et texte à la place qui mord le
  // moins sur le reste du schéma
  _flecheTension(ctx, el, t, horizontal, coteEtiquette, cadreEtiquette) {
    const v = this.vue, p = v.pas;
    const m = milieuDipole(el), d = 0.62;
    const haut = t.versA ? el.a : el.b, bas = t.versA ? el.b : el.a;
    const L = Math.hypot(haut[0] - bas[0], haut[1] - bas[1]) || 1;
    const ux = (haut[0] - bas[0]) / L, uy = (haut[1] - bas[1]) / L, h = 0.35 * L;
    const P = (gx, gy) => [v.ox + gx * p, v.oy + gy * p];
    const tp = Math.max(5, Math.min(12, 0.2 * p));

    // ── Texte : nom (U_AB, indice en petit et plus bas) et / ou valeur ──
    const morceaux = [];
    if (this.affichage.tensionsNom) {
      // U_AB : nom du point de chaque borne, sinon un nom de son nœud ;
      // il faut les deux, sinon le nom du dipôle (U_L1)
      // (point du nœud le plus proche de la borne : D plutôt que C pour la
      // borne du générateur juste au-dessus de D)
      const nomDe = q => {
        const ici = nomDuPoint(this.circuit, q);
        if (ici) return ici;
        let meilleur = null, dmin = Infinity;
        for (const n of nomsDuNoeud(this.circuit, q)) {
          const d = Math.hypot(n.p[0] - q[0], n.p[1] - q[1]);
          if (d < dmin) { dmin = d; meilleur = n.nom; }
        }
        return meilleur;
      };
      const nA = nomDe(haut), nB = nomDe(bas);
      morceaux.push(['U', false], [nA && nB ? nA + nB : el.id, true]);
    }
    if (this.affichage.tensionsValeur) morceaux.push([(morceaux.length ? ' = ' : '') + t.texte, false]);
    const taille = Math.max(9, Math.round(0.3 * p)), petite = Math.round(taille * 0.72);
    const police = sub => 'bold ' + (sub ? petite : taille) + 'px "Segoe UI", Arial, sans-serif';
    // Dipôle vertical avec nom et valeur : deux lignes (« U_L1 = », puis
    // « 4,50 V »), deux fois moins larges ; horizontal : une ligne
    let lignes = morceaux.length ? [morceaux] : [];
    if (!horizontal && morceaux.length === 3) lignes = [[morceaux[0], morceaux[1], [' =', false]], [[t.texte, false]]];
    const largeur = l => l.reduce((a, [txt, sub]) => { ctx.font = police(sub); return a + ctx.measureText(txt).width; }, 0);
    const hl = taille * 1.2;
    const lw = lignes.map(largeur), bw = Math.max(0, ...lw), bh = lignes.length * hl;

    // ── Place : la flèche d'un côté ou de l'autre du dipôle (de préférence à
    //    l'opposé de l'étiquette), le texte à l'extérieur de la flèche ou
    //    au-delà de l'une de ses extrémités ; on garde la place qui mord le
    //    moins sur les composants, les fils et ce qui est déjà écrit ──
    const obstacles = (this._obstaclesTension || []).concat((this._zones || []).map(z => [z, z[4]]));
    if (cadreEtiquette) obstacles.push([cadreEtiquette, 4]);
    const recouvre = r => {
      let total = 0;
      for (const [o, w] of obstacles) {
        const l = Math.min(o[2], r[2]) - Math.max(o[0], r[0]), hh = Math.min(o[3], r[3]) - Math.max(o[1], r[1]);
        if (l > 0 && hh > 0) total += l * hh * w;
      }
      return total;
    };
    const cadreTexte = (ax, ay, align) => {
      const x = align === 'center' ? ax - bw / 2 : (align === 'right' ? ax - bw : ax);
      return [x, ay - bh / 2, x + bw, ay + bh / 2];
    };
    let defaut = -coteEtiquette;   // à l'opposé de l'étiquette (+1 : droite ou dessous)
    // Sans étiquette : de préférence vers l'extérieur du circuit, où la place ne manque pas
    if (!cadreEtiquette) {
      const xs = [], ys = [];
      for (const x of this.circuit.elements) for (const q of bornesDe(x)) { xs.push(q[0]); ys.push(q[1]); }
      const c = horizontal ? (Math.min(...ys) + Math.max(...ys)) / 2 : (Math.min(...xs) + Math.max(...xs)) / 2;
      const ecart = (horizontal ? m[1] : m[0]) - c;
      if (Math.abs(ecart) > 0.01) defaut = Math.sign(ecart);
    }
    // La flèche passe au-delà du dessin (montage) ou des flèches de lumière d'une DEL (schéma)
    const db = this._debord(el), d0 = d;
    let choix = null;
    for (const sgn of [defaut, -defaut]) {
      const [nx, ny] = horizontal ? [0, sgn] : [sgn, 0];
      let d = db ? Math.max(d0, db[horizontal ? (sgn > 0 ? 'bas' : 'haut') : (sgn > 0 ? 'droite' : 'gauche')] + 0.28) : d0;
      // Du côté de l'étiquette : au-delà d'elle (l'image s'agrandit d'autant)
      if (cadreEtiquette) {
        const [cx, cy] = [v.ox + m[0] * p, v.oy + m[1] * p], k = cadreEtiquette;
        const ext = horizontal ? (sgn > 0 ? k[3] - cy : cy - k[1]) : (sgn > 0 ? k[2] - cx : cx - k[0]);
        const cote = horizontal ? (sgn > 0 ? k[1] > cy : k[3] < cy) : (sgn > 0 ? k[0] > cx : k[2] < cx);
        if (cote) d = Math.max(d, ext / p + 0.3);
      }
      const [x0, y0] = P(m[0] + nx * d - ux * h, m[1] + ny * d - uy * h);
      const [x1, y1] = P(m[0] + nx * d + ux * h, m[1] + ny * d + uy * h);
      const rf = [Math.min(x0, x1) - tp * 0.6, Math.min(y0, y1) - tp * 0.6, Math.max(x0, x1) + tp * 0.6, Math.max(y0, y1) + tp * 0.6];
      // Côté de l'étiquette : petite préférence pour l'autre côté
      const base = recouvre(rf) + (sgn === defaut ? 0 : 0.2 * p * p);
      const places = [];
      if (lignes.length) {
        const e = 0.25 + bw / p / 2;   // au-delà d'une extrémité (horizontal) : demi-largeur du texte
        if (horizontal) {
          places.push([...P(m[0], m[1] + ny * (d + 0.42)), 'center', 0]);
          places.push([...P(m[0] + Math.sign(x1 - x0) * (h + e), m[1] + ny * d), 'center', 1]);
          places.push([...P(m[0] - Math.sign(x1 - x0) * (h + e), m[1] + ny * d), 'center', 1]);
          for (const sx of [1, -1]) places.push([...P(m[0] + sx * (L / 2 + 0.2 + e), m[1] + ny * (d + 0.42)), 'center', 2]);
        } else {
          places.push([...P(m[0] + nx * (d + 0.18), m[1]), nx > 0 ? 'left' : 'right', 0]);
          places.push([...P(m[0] + nx * d, m[1] + Math.sign(y1 - y0) * (h + 0.25 + bh / p / 2)), 'center', 1]);
          places.push([...P(m[0] + nx * d, m[1] - Math.sign(y1 - y0) * (h + 0.25 + bh / p / 2)), 'center', 1]);
          // à côté de la flèche, mais au-delà de chaque borne (hors du fil qui y arrive)
          for (const sy of [1, -1]) places.push([...P(m[0] + nx * (d + 0.18), m[1] + sy * (L / 2 + 0.2 + bh / p / 2)), nx > 0 ? 'left' : 'right', 2]);
        }
      } else places.push([0, 0, 'center', 0]);
      for (const [ax, ay, align, rang] of places) {
        const rt = lignes.length ? cadreTexte(ax, ay, align) : null;
        const sc = base + (rt ? recouvre(rt) : 0) + rang * 0.15 * p * p;
        if (!choix || sc < choix.sc) choix = { sc, x0, y0, x1, y1, rf, rt, ax, ay, align };
      }
    }

    // ── Dessin de la flèche ──
    const { x0, y0, x1, y1 } = choix;
    ctx.save();
    ctx.strokeStyle = ctx.fillStyle = EDITEUR.COULEUR_TENSION;
    ctx.lineWidth = Math.max(1.5, 0.05 * p); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - ux * tp * 0.6, y1 - uy * tp * 0.6); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * tp - uy * tp * 0.5, y1 - uy * tp + ux * tp * 0.5);
    ctx.lineTo(x1 - ux * tp + uy * tp * 0.5, y1 - uy * tp - ux * tp * 0.5);
    ctx.closePath(); ctx.fill();
    if (this._zones) this._zones.push([...choix.rf, 2]);

    // ── Dessin du texte (liseré de toute la ligne d'abord, puis le texte :
    //    sinon le liseré de l'indice mord sur le U déjà écrit) ──
    if (lignes.length) {
      const [rx0, ry0, rx1] = choix.rt;
      if (this._zones) this._zones.push([...choix.rt, 3]);
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(3, p * 0.1);
      lignes.forEach((l, j) => {
        const ty = ry0 + (j + 0.5) * hl;
        let x = choix.align === 'center' ? (rx0 + rx1) / 2 - lw[j] / 2 : (choix.align === 'right' ? rx1 - lw[j] : rx0);
        const pos = l.map(([txt, sub]) => {
          ctx.font = police(sub);
          const q = [txt, sub, x, ty + (sub ? taille * 0.28 : 0)];
          x += ctx.measureText(txt).width;
          return q;
        });
        ctx.strokeStyle = (this._export ? 'rgba(255, 255, 255, 0.95)' : 'rgba(253, 248, 240, 0.95)');
        for (const [txt, sub, qx, qy] of pos) { ctx.font = police(sub); ctx.strokeText(txt, qx, qy); }
        for (const [txt, sub, qx, qy] of pos) { ctx.font = police(sub); ctx.fillText(txt, qx, qy); }
      });
    }
    ctx.restore();
  }

  // Afficheur numérique d'un appareil de mesure (valeur fournie par la page)
  // cote : 'centre' (centré sur X), 'droite' (commence en X), 'gauche' (finit en X)
  _afficheur(ctx, el, e, cote, X, Y, p) {
    const texte = e && e.texteLecture ? e.texteLecture : '— — —';
    ctx.save();
    ctx.font = 'bold ' + Math.max(10, Math.round(0.38 * p)) + 'px monospace';
    const w = ctx.measureText(texte).width + 0.4 * p, h = 0.58 * p;
    const x = cote === 'centre' ? X - w / 2 : (cote === 'gauche' ? X - w : X);
    if (this._zones) this._zones.push([x, Y - h / 2, x + w, Y + h / 2, 6]);
    ctx.fillStyle = '#1e2a30';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, Y - h / 2, w, h, 0.1 * p); else ctx.rect(x, Y - h / 2, w, h);
    ctx.fill();
    ctx.fillStyle = '#9ff0b0';
    ctx.textAlign = 'center';
    ctx.fillText(texte, x + w / 2, Y + 0.02 * p);
    ctx.restore();
  }
}

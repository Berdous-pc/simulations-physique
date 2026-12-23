'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════
   export-schema.js — Exporter le schéma de la lunette
   ─────────────────────────────────────────────────
   Dépend de : sim.js, draw.js, construction.js (couleur de la droite
   (B₁O₂)), ../export/export.js (fenêtre, PNG, PDF).
   Le schéma exporté reprend les réglages de la page (α, focales, position
   des lentilles, œil, zoom), quel que soit le mode d'affichage.
════════════════════════════════════════════════════ */
function expOeil(o) { return o.oeil && sim.oeilActif && sim.systemMode === 'lunette'; }

/* Image finale A₂B₂ à distance finie, et assez proche pour le cadre ? */
function expImageFinie() { return !sim.isAfocal && isFinite(sim.O2A2) && Math.abs(sim.O2A2) <= FAR_CM; }
function expImageLointaine() {
  return Math.abs(sim.O2A2 * sim.scale) > 1.2 * sim.W || Math.abs(sim.h2 * sim.scale) > 1.2 * sim.H;
}

/* Cadre au plus près. La place des images est gardée même quand elles ne
   sont pas tracées : l'élève doit pouvoir les construire. */
function expCadre(o) {
  if (o.cadrage === 'page') return { x0: 0, y0: 0, x1: sim.W, y1: sim.H };
  const { x1, x2, f1, f2, h1, h2, O2A2 } = sim;
  const xs = [x1 - f1, x1 + f1, x2 + f2, x2], hs = [h1];
  if (expImageFinie() && !expImageLointaine()) { xs.push(x2 + O2A2); hs.push(h2); }
  if (expOeil(o)) xs.push(sim.xOeil + sim.EYE_IRIS_TO_LENS + sim.EYE_FLENS);
  const haut = Math.max(sim.lensHpx + fs(50), ...hs.map(h =>  h * sim.scale + fs(50)));
  const bas  = Math.max(sim.lensHpx + fs(o.legende ? 45 : 25), ...hs.map(h => -h * sim.scale + fs(50)));
  return {
    x0: xToPx(Math.min(...xs)) - fs(150), x1: xToPx(Math.max(...xs)) + fs(150),
    y0: sim.axisY - haut, y1: sim.axisY + bas + (o.echelle ? fs(30) : 0),
  };
}

function expDroiteB1O2() {
  const X1 = xToPx(sim.x1 + sim.O1A1), Y1 = hToPx(sim.h1), X2 = xToPx(sim.x2);
  if (Math.abs(X2 - X1) < 0.1) return;
  const y = x => Y1 + (sim.axisY - Y1) * (x - X1) / (X2 - X1);
  const g = Math.min(X1, X2);
  ctx.save();
  ctx.strokeStyle = CONS_COL_DROITE; ctx.lineWidth = fs(2.4); ctx.setLineDash([fs(10), fs(6)]);
  ctx.beginPath(); ctx.moveTo(g, y(g)); ctx.lineTo(sim.W, y(sim.W)); ctx.stroke();
  ctx.restore();
}

function expRendre(o) {
  const complets = o.rayons === 'complets';
  return ExportSchema.peindre({
    cv, ctx, sim, cadre: expCadre(o), noirEtBlanc: o.nb,
    caler: (x0, y0) => {
      sim.originXpx -= x0; sim.axisY -= y0;
      sim.rayMode = 'instant';
      sim.oeilActif = expOeil(o);
      sim.legendeActif = o.legende;
      if (!complets) sim.h3 = 0;   // rien sur la rétine tant que les rayons n'y arrivent pas
    },
    dessiner: () => {
      resetLabels();
      if (o.fond === 'carreaux') drawGrid();
      drawAxis();
      if (o.foyers) drawFocalPoints();

      const rays = computeRays();
      sim._lastRays = rays;        // lu par drawOutputArrows()
      if (o.rayons !== 'aucun') {
        const choisis = [o.rHaut, o.rCentre, o.rBas];
        for (const ray of rays) {
          if (ray.isMain && !choisis[RAY_COLORS.indexOf(ray.color)]) continue;
          const segs = complets ? ray.segs : ray.segs.slice(0, o.rayons === 'L1' ? 1 : 2);
          for (const seg of segs) {
            if (seg.virtual && !o.prolongements) continue;
            drawSegment(seg.pts, ray.color, seg.virtual, 1.0, ray.isMain);
          }
        }
      }

      if (o.droite) expDroiteB1O2();
      if (o.image1) drawIntermediateImage();
      if (o.image2) drawFinalImage();
      if (o.alpha2) drawOutputAngle();
      drawLens(sim.x1, 'L₁', true);
      drawLens(sim.x2, 'L₂', false);
      if (o.objet)  drawAlphaArrows();
      if (o.image2) drawOutputArrows();
      if (sim.oeilActif) drawEye();
      if (!o.noms) labelQueue.length = 0;
      if (o.echelle) drawScaleBar();
      flushLabels();
    },
    redessiner: draw,
  });
}

ExportSchema.init({
  nom:   () => 'lunette-astronomique',
  titre: () => trad('Lunette astronomique'),
  groupes: [
    { titre: trad('Fond'), choix: 'fond', valeurs: [['blanc', trad('Blanc')], ['carreaux', trad('Carreaux')]] },
    { titre: trad('Rayons'), choix: 'rayons', valeurs: [['aucun', trad('Aucun')], ['L1', trad('Avant L₁')], ['L2', trad('Avant L₂')], ['complets', trad('Complets')]] },
    { titre: trad('Rayons tracés'), cases: [
      ['rCentre',       trad('Passant par O₁')],
      ['rHaut',         trad('Au-dessus de O₁')],
      ['rBas',          trad('Au-dessous de O₁')],
      ['prolongements', trad('Prolongements en pointillés'), trad('Avec les rayons complets')],
      ['droite',        trad('Droite (B₁O₂)'), trad('Rayon passant par O₂, parallèle aux rayons émergents d\'une lunette afocale')],
    ] },
    { titre: trad('Afficher'), cases: [
      ['objet',   trad('Objet A∞, B∞ et angle α')],
      ['image1',  trad('Image intermédiaire A₁B₁'), trad('Cochée quand les rayons vont jusqu\'à L₂, décochée sinon ; modifiable ensuite')],
      ['image2',  trad('Image finale'), trad('A₂B₂, ou A\'∞ et B\'∞ pour une lunette afocale. Cochée avec les rayons complets, décochée sinon ; modifiable ensuite')],
      ['alpha2',  trad('Angle α\''), trad('Pour une lunette afocale')],
      ['foyers',  trad('Foyers')],
      ['noms',    trad('Noms des points')],
      ['legende', trad('Objectif, Oculaire'), trad('Écrits sous les lentilles, en mode Lunette')],
      ['oeil',    'Œil', trad('Si l\'œil est ajouté sur la page')],
      ['echelle', trad('Échelle')],
    ] },
    { titre: trad('Cadrage'), choix: 'cadrage', valeurs: [['schema', trad('Au plus près')], ['page', trad('Comme la page')]] },
    { titre: trad('Impression'), cases: [['nb', trad('Noir et blanc')]] },
  ],
  defauts: () => ({
    fond: 'blanc', rayons: 'complets', rCentre: true, rHaut: true, rBas: true, prolongements: true, droite: false,
    objet: true, image1: true, image2: true, alpha2: true, foyers: true, noms: true,
    legende: sim.legendeActif, oeil: true, echelle: true, cadrage: 'schema', nb: false,
  }),
  regles: (o, cle) => {
    if (cle !== 'rayons') return;
    o.image1 = o.rayons === 'L2' || o.rayons === 'complets';
    o.image2 = o.alpha2 = o.rayons === 'complets';
  },
  inactives: o => {
    const l = [];
    if (o.rayons === 'aucun') l.push('rCentre', 'rHaut', 'rBas');
    if (o.rayons !== 'complets') l.push('prolongements');
    if (!sim.isAfocal) { l.push('alpha2'); if (!expImageFinie()) l.push('image2'); }
    if (sim.systemMode !== 'lunette') l.push('legende');
    if (!sim.oeilActif || sim.systemMode !== 'lunette') l.push('oeil');
    if (!o.noms) l.push('legende');
    return l;
  },
  message: o => {
    if (!o.image2 || !expImageFinie()) return '';
    const x = xToPx(sim.x2 + sim.O2A2), y = hToPx(sim.h2), c = expCadre(o);
    return x < c.x0 || x > c.x1 || y < c.y0 || y > c.y1
      ? trad('L\'image A₂B₂ sort du cadre : fermer cette fenêtre, dézoomer avec la molette, puis exporter.') : '';
  },
  rendre: expRendre,
});

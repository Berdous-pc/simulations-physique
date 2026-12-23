'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════
   export-schema.js — Exporter le schéma de la lentille
   ─────────────────────────────────────────────────
   Dépend de : sim.js, draw.js, ../export/export.js (fenêtre, PNG, PDF).
   Le schéma exporté reprend les réglages de la page (objet, f', lentille,
   zoom), rayons entièrement tracés quel que soit le mode d'affichage.
════════════════════════════════════════════════════ */
/* Rayons particuliers : distincts seulement pour un objet étendu ordinaire. */
function expRayonsDistincts() { return !sim.infini && !sim.infiniAnim && !sim.multiPoints; }

/* L'image est-elle trop loin pour entrer dans le cadre ? (en pixels) */
function expImageLointaine() {
  return Math.abs(sim.OA2 * sim.scale) > 1.2 * sim.W || Math.abs(sim.h2 * sim.scale) > 1.2 * sim.H;
}
function expImageFinie() { return isFinite(sim.OA2) && Math.abs(sim.OA2) < FAR_CM; }

/* Cadre au plus près. La place de l'image est gardée même quand elle n'est
   pas tracée : l'élève doit pouvoir la construire. */
function expCadre(o) {
  if (o.cadrage === 'page') return { x0: 0, y0: 0, x1: sim.W, y1: sim.H };
  const xs = [-sim.f, sim.f, 0], hs = [];
  if (!sim.infini) { xs.push(Math.max(sim.OA, xToCm(0))); hs.push(sim.h); }
  if (expImageFinie() && !expImageLointaine()) { xs.push(sim.OA2); hs.push(sim.h2); }
  if (o.ecran) xs.push(sim.OE);
  const haut = Math.max(sim.lensHpx + fs(35), ...hs.map(h =>  h * sim.scale + fs(50)));
  const bas  = Math.max(sim.lensHpx + fs(25), ...hs.map(h => -h * sim.scale + fs(50)));
  return {
    x0: cmToX(Math.min(...xs)) - fs(110), x1: cmToX(Math.max(...xs)) + fs(130),
    y0: sim.axisY - haut, y1: sim.axisY + bas + (o.echelle ? fs(30) : 0),
  };
}

function expRendre(o) {
  return ExportSchema.peindre({
    cv, ctx, sim, cadre: expCadre(o), noirEtBlanc: o.nb,
    caler: (x0, y0) => {
      sim.lensX -= x0; sim.axisY -= y0;
      sim.mode = 'instant'; sim.hideObject = !o.objet; sim.hoveredGroup = -1;
    },
    dessiner: () => {
      resetLabels();
      if (o.fond === 'carreaux') drawGrid();
      drawAxis();
      if (o.foyers) drawFocalPoints();

      if (o.rayons !== 'aucun') {
        const choisis = [o.rParallele, o.rCentre, o.rFoyer], distincts = expRayonsDistincts();
        computeRays().forEach((ray, i) => {
          if (distincts && i < 3 && !choisis[i]) return;
          const segs = o.rayons === 'lentille' ? ray.segs.slice(0, 1) : ray.segs;
          for (const seg of segs) {
            if (seg.virtual && !o.prolongements) continue;
            drawSegment(seg.pts, ray.color, seg.virtual, 1.0, ray.isMain);
          }
        });
      }

      if (o.ecran) drawScreen();
      drawLens();
      if (o.objet && !sim.infini) drawObject();
      if (o.image) drawImage(1.0);
      pushAxisPointLabels(o.image, o.foyers);
      if (!o.noms) labelQueue.length = 0;
      if (o.echelle) drawScaleBar();
      flushLabels();
    },
    redessiner: draw,
  });
}

ExportSchema.init({
  nom:   () => sim.lensType === 'div' ? trad('lentille-divergente') : trad('lentille-convergente'),
  titre: () => sim.lensType === 'div' ? trad('Lentille mince divergente') : trad('Lentille mince convergente'),
  groupes: [
    { titre: trad('Fond'), choix: 'fond', valeurs: [['blanc', trad('Blanc')], ['carreaux', trad('Carreaux')]] },
    { titre: trad('Rayons'), choix: 'rayons', valeurs: [['aucun', trad('Aucun')], ['lentille', trad('Avant la lentille')], ['complets', trad('Complets')]] },
    { titre: trad('Rayons tracés'), cases: [
      ['rCentre',       trad('Passant par O')],
      ['rParallele',    trad('Parallèle à l\'axe optique')],
      ['rFoyer',        trad('Passant par F')],
      ['prolongements', trad('Prolongements en pointillés'), trad('Pour une image virtuelle, avec les rayons complets')],
    ] },
    { titre: trad('Afficher'), cases: [
      ['objet',   trad('Objet AB')],
      ['image',   trad('Image A\'B\''), trad('Cochée avec les rayons complets, décochée sinon ; modifiable ensuite')],
      ['foyers',  trad('Foyers F et F\'')],
      ['noms',    trad('Noms des points')],
      ['ecran',   trad('Écran')],
      ['echelle', trad('Échelle')],
    ] },
    { titre: trad('Cadrage'), choix: 'cadrage', valeurs: [['schema', trad('Au plus près')], ['page', trad('Comme la page')]] },
    { titre: trad('Impression'), cases: [['nb', trad('Noir et blanc')]] },
  ],
  defauts: () => ({
    fond: 'blanc', rayons: 'complets', rCentre: true, rParallele: true, rFoyer: true, prolongements: true,
    objet: !sim.hideObject, image: true, foyers: true, noms: true, ecran: false, echelle: true,
    cadrage: 'schema', nb: false,
  }),
  regles: (o, cle) => { if (cle === 'rayons') o.image = o.rayons === 'complets'; },
  inactives: o => {
    const l = [];
    if (o.rayons === 'aucun' || !expRayonsDistincts()) l.push('rCentre', 'rParallele', 'rFoyer');
    if (o.rayons !== 'complets' || sim.OA2 > 0 || !expImageFinie()) l.push('prolongements');
    if (sim.infini) l.push('objet');
    if (!expImageFinie()) l.push('image');
    return l;
  },
  message: o => {
    if (!o.image) return '';
    if (!expImageFinie()) return trad('L\'image est à l\'infini : elle n\'apparaît pas sur le schéma.');
    const x = cmToX(sim.OA2), y = cmToY(sim.h2), c = expCadre(o);
    return x < c.x0 || x > c.x1 || y < c.y0 || y > c.y1
      ? trad('L\'image A\'B\' sort du cadre : fermer cette fenêtre, dézoomer avec la molette, puis exporter.') : '';
  },
  rendre: expRendre,
});

// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

// Point de la page où passe la première courbe continue au temps t (en s)
function pointCourbe(t) {
  const r = continugraphCanvas.getBoundingClientRect();
  const { ml, mt, gW, gH } = getAxDims(continugraphCanvas.clientWidth, continugraphCanvas.clientHeight);
  const v = computeFullViewContinu(), s = state.seriesContinu[0];
  return { x: r.left + ml + t / v.xMax * gW,
           y: r.top + mt + gH * (1 - s.n0 * Math.exp(-s.lambda * t) / v.yMax) };
}
function boutonSection(titre, n) { return sectionAide(titre).querySelectorAll('button:not(.section-toggle)')[n]; }
function ligneSection(titre, n) { return sectionAide(titre).querySelectorAll('.param-row')[n]; }
function deuxCourbes() {
  razContinuAide();
  reglerNoyauAide('0,1', 4); tracerContinuAide();
  reglerNoyauAide('0,2', 8); tracerContinuAide();
}

// ── Onglet Discret ──
function lancersLibres(n) {
  setModePrincipal('discret'); setMode('libre'); lancerTous();
  for (let i = 1; i < n; i++) lancerGris();
}
// Milieu du bord d'un dé : le premier gris de la colonne de gauche, ou le
// premier rouge de la colonne de droite (positions relevées pendant le tracé)
function bordDe(gris) {
  const des = [], tracer = drawOneDie;
  drawOneDie = (ctx, x, y, t, face, actif) => { des.push({ x, y, t, actif }); tracer(ctx, x, y, t, face, actif); };
  drawDice(); drawOneDie = tracer;
  const xs = des.map(d => d.x), col = gris ? Math.min(...xs) : Math.max(...xs);
  const d = des.find(d => Math.abs(d.x - col) < 1 && d.actif === gris);
  const r = diceCanvas.getBoundingClientRect(), k = r.width / diceCanvas.width;
  return { x: r.left + (d.x + (gris ? 0 : d.t)) * k, y: r.top + (d.y + d.t / 2) * k };
}
// Point i de la première courbe : graphe automatique, ou graphe du mode Libre
function pointDiscret(i, auto) {
  const cv = auto ? autoGraphCanvas : graphCanvas, r = cv.getBoundingClientRect();
  const { ml, mt, gW, gH } = getAxDims(cv.clientWidth, cv.clientHeight);
  const pts = auto ? state.series[0].nmoy : [state.nDiceLibre, ...state.tableRows.map(l => l.grises)];
  const v = auto ? (state.view || computeFullView()) : { xMax: pts.length - 1, yMax: Math.max(...pts) };
  return { x: r.left + ml + i / v.xMax * gW, y: r.top + mt + gH * (1 - pts[i] / v.yMax) };
}

var CAPTURES_AIDE = [
  { id: 'libre', preparer() { lancersLibres(3); }, panneau: ['Mode', 'Contrôles'],
    fleches: [[1, '#tab-libre', 'gauche'], [2, '#controls-libre .btn-lancer-tous', 'gauche'],
              [3, '#btn-lancer-gris', 'gauche'], [4, '#controls-libre .btn-raz', 'gauche']] },
  { id: 'auto', preparer() { reglerDiscretAide({ n0: 1000, nSim: 10, series: [2] }); }, panneau: ['Mode', 'Contrôles'],
    fleches: [[1, '#tab-auto', 'droite'], [2, '#controls-auto .btn-auto-run', 'droite'],
              [3, '#btn-ajouter', 'droite'], [4, '#controls-auto .btn-raz', 'droite']] },
  { id: 'parametres-d', preparer() { reglerDiscretAide({ n0: 1000, nSim: 10, series: [2] }); },
    panneau: ['Paramètres'],
    fleches: [[1, '#inp-ndice-auto', 'gauche'], [2, '#sl-pip-auto', 'gauche'], [3, '#inp-nsim', 'gauche']] },
  { id: 'valeurs', preparer() { lancersLibres(3); }, panneau: ['Valeurs'],
    fleches: [[1, () => document.getElementById('ro-grey').closest('.readout'), 'gauche'],
              [2, () => document.getElementById('ro-lancer').closest('.readout'), 'gauche']] },
  { id: 'des', largeur: 600, preparer() { lancersLibres(3); }, cadre: '#sim-area', marge: 0,
    fleches: [[1, () => bordDe(true), 'gauche'], [2, () => bordDe(false), 'droite']] },
  { id: 'tableau', largeur: 660,
    preparer() {
      lancersLibres(10);
      const c = graphCanvas.getBoundingClientRect(), q = pointDiscret(3);
      graphHoverLibre = { x: q.x - c.left, y: q.y - c.top }; drawGraphLibre();
    },
    cadre: '#graph-area', marge: 0,
    fleches: [[1, '#results-tbody tr:last-child', 'bas'],
              [2, () => { const q = pointDiscret(3); return { x: q.x, y: q.y + 6 }; }, 'bas', 40]] },
  { id: 'outils-d', largeur: 660,
    preparer() {
      reglerDiscretAide({ n0: 1000, nSim: 10, series: [2], vue: { xMin: 0, xMax: 30, yMin: 0, yMax: 1000 } });
      const s = state.series[0], n = s.nmoy, c = autoGraphCanvas.getBoundingClientRect(), q = pointDiscret(5, true);
      state.tangentesFigAuto.push({ i0: 14, slope: (n[15] - n[13]) / 2, serie: s });
      graphHoverAuto = { x: q.x - c.left, y: q.y - c.top }; drawGraphAuto();
    },
    cadre: '#auto-graph-area', marge: 0,
    fleches: [[1, () => { const q = pointDiscret(5, true); return { x: q.x, y: q.y + 6 }; }, 'bas', 45],
              [2, '#btn-tangente-auto', 'bas', 40], [3, '#btn-reticule-auto', 'bas', 40],
              [4, '#btn-prev-auto', 'bas', 40], [5, '#btn-zoom-auto', 'bas', 40], [6, '#btn-autoscale', 'bas', 40]] },
  { id: 'legende-d', largeur: 660, preparer() { reglerDiscretAide({ n0: 1000, nSim: 10, series: [2, 4] }); },
    cadre: () => { const a = document.getElementById('legend-area').getBoundingClientRect(),
                         l = document.querySelector('#legend-rows .legend-row:last-child').getBoundingClientRect();
                   return { x: a.left, y: a.top, w: a.width, h: l.bottom - a.top + 8 }; },
    fleches: [[1, () => document.querySelectorAll('#legend-rows .legend-row:last-child .legend-toggle')[0], 'bas'],
              [2, '#legend-rows .legend-row:last-child .legend-hide', 'bas'],
              [3, () => document.querySelectorAll('#legend-rows .legend-row:last-child .legend-toggle')[1], 'bas'],
              [4, '#legend-rows .legend-row:last-child .legend-del', 'bas']] },

  // ── Onglet Continu ──
  { id: 'controles-c', preparer() { setModePrincipal('continu'); },
    panneau: ['Contrôles'],
    fleches: [[1, () => boutonSection('Contrôles', 0), 'gauche'],
              [2, () => boutonSection('Contrôles', 1), 'gauche'],
              [3, () => boutonSection('Contrôles', 2), 'gauche']] },
  { id: 'simulation-c', preparer() { setModePrincipal('continu'); reglerNoyauAide('I131', 5); continuerEtRemplacer(); },
    attente: 3000, panneau: ['Simulation'],
    fleches: [[1, '#btn-pause', 'gauche'],
              [2, () => ligneSection('Simulation', 0), 'gauche'],
              [3, () => ligneSection('Simulation', 1), 'gauche']] },
  { id: 'parametres-c', preparer() { setModePrincipal('continu'); reglerNoyauAide('I131', 5); },
    panneau: ['Paramètres'],
    fleches: [[1, '#sel-noyau', 'gauche'], [2, '#inp-lambda', 'gauche'], [3, '#sl-moles', 'gauche']] },
  { id: 'graphe-c', preparer() { setModePrincipal('continu'); },
    panneau: ['Graphe'],
    fleches: [[1, '#btn-show-nt', 'gauche'], [2, '#btn-show-at', 'droite']] },
  { id: 'outils-c', largeur: 660,
    preparer() {
      setModePrincipal('continu'); razContinuAide(); reglerNoyauAide('0,1', 5); tracerContinuAide();
      const s = state.seriesContinu[0], p = s.pts[350];
      state.tangentesFigContinu.push({ t0: p.t, v0: p.v, slope: -s.lambda * p.v, serie: s });
      const c = continugraphCanvas.getBoundingClientRect(), q = pointCourbe(8);
      graphHoverContinu = { x: q.x - c.left, y: q.y - c.top };
      drawGraphContinu();
    },
    cadre: '#continu-graph-area', marge: 0,
    fleches: [[1, () => { const q = pointCourbe(8); return { x: q.x, y: q.y + 6 }; }, 'bas', 45],
              [2, '#btn-tangente-continu', 'bas', 40], [3, '#btn-reticule-continu', 'bas', 40],
              [4, '#btn-prev-continu', 'bas', 40], [5, '#btn-zoom-continu', 'bas', 40],
              [6, '#btn-autoscale-continu', 'bas', 40]] },
  { id: 'echantillon', preparer() { setModePrincipal('continu'); reglerNoyauAide('I131', 5); continuerEtRemplacer(); },
    attente: 3000, cadre: '#recipient-wrap', marge: 0,
    fleches: [[1, '#stat-intact', 'bas'], [2, '#stat-desint', 'bas'], [3, '#btn-expand-recipient', 'droite']] },
  { id: 'legende-c', largeur: 660, preparer() { setModePrincipal('continu'); deuxCourbes(); },
    cadre: () => { const a = document.getElementById('continu-legend-area').getBoundingClientRect(),
                         l = [...document.querySelectorAll('#continu-legend-rows .legend-row')].pop().getBoundingClientRect();
                   return { x: a.left, y: a.top, w: a.width, h: l.bottom - a.top + 8 }; },
    fleches: [[2, '#continu-legend-rows .legend-row:last-child .legend-hide', 'bas'],
              [3, '#continu-legend-rows .legend-row:last-child .legend-del', 'bas'],
              [1, '#continu-legend-rows .legend-row:last-child .legend-toggle', 'bas']] }
];

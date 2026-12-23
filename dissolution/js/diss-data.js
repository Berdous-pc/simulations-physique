// ═══════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════

/* diss-data.js — données des solutés proposés dans l'onglet Dissolution.
   Chargé après sim.js (réutilise ATOM_COLORS/ATOM_BORDER/ATOM_LABEL_COLOR),
   avant diss.js. */

/* Couleurs des espèces non déjà définies par sim.js (Na⁺ jaune, Cl⁻ vert,
   réutilisées telles quelles pour rester cohérent avec l'onglet Mécanisme). */
/* Deux ions de la même famille chimique ne se retrouvent jamais ensemble
   en solution dans cette page (un seul soluté affiché à la fois), donc on
   réutilise volontairement la même couleur pour les ions d'une même
   famille : c'est plus cohérent pédagogiquement (même couleur = même
   comportement chimique) que d'inventer une teinte par espèce. */
const DISS_ION_COLORS = {
  // Cations alcalins (Na⁺, K⁺) — incolores en réalité, même couleur (jaune, cf. Na⁺ de sim.js)
  K:      { fill: '#e8c020', border: '#a87810', label: '#6b4a00' },   // = Na⁺ (même famille, jamais coprésents)
  // Cations alcalino-terreux (Mg²⁺, Ca²⁺, Ba²⁺) — incolores en réalité, même violet
  Mg:     { fill: '#8840cc', border: '#5a2090', label: '#ffffff' },   // violet — idem onglet Équilibrage
  Ca:     { fill: '#8840cc', border: '#5a2090', label: '#ffffff' },   // = Mg²⁺ (même famille, jamais coprésents)
  Ba:     { fill: '#8840cc', border: '#5a2090', label: '#ffffff' },   // = Mg²⁺ (même famille, jamais coprésents)
  // Anions halogénures (Cl⁻, Br⁻) — incolores en réalité, même vert
  Br:     { fill: '#1a7a1a', border: '#0d4d0d', label: '#ffffff' },   // = Cl⁻ (même famille, jamais coprésents)
  // Oxanions incolores (OH⁻, SO₄²⁻, CO₃²⁻, NO₃⁻) — même émeraude, jamais coprésents
  // (décalé du bleu de Cu²⁺ et du gris d'Ag⁺, avec lequel NO₃⁻ coexiste dans AgNO₃)
  OH:     { fill: '#a8d8b0', border: '#6aa878', label: '#1c4a2c' },
  SO4:    { fill: '#a8d8b0', border: '#6aa878', label: '#1c4a2c' },   // = HO⁻ (même famille, jamais coprésents)
  CO3:    { fill: '#a8d8b0', border: '#6aa878', label: '#1c4a2c' },   // = HO⁻ (même famille, jamais coprésents)
  NO3:    { fill: '#a8d8b0', border: '#6aa878', label: '#1c4a2c' },   // = HO⁻ (même famille, jamais coprésents)
  // Cations métalliques restants, chacun sa propre couleur (pas de famille commune ici)
  Ag:     { fill: '#adadb5', border: '#6e6e78', label: '#303030' },   // gris argenté, clin d'œil à « argent »
  Al:     { fill: '#c85888', border: '#8a3058', label: '#ffffff' },   // rose-mauve, incolore en réalité
  // Espèces à couleur réelle marquée en solution : la couleur DOIT correspondre.
  // `colorStops` (facultatif) : progression de LA SOLUTION, de la plus
  // diluée (1er stop) à la saturation (dernier stop), quand elle diffère
  // nettement de la couleur de la sphère d'ion elle-même (cf.
  // dissWaterTint(), diss.js). Chaque stop est une couleur RÉELLE à ce
  // niveau de concentration, PAS une version éclaircie de la couleur de
  // saturation vers du blanc : un simple mélange vers du blanc désature la
  // teinte au lieu de suivre le vrai virage de couleur (ex. le diiode passe
  // par le jaune pâle puis l'orange avant le marron, pas par un brun délavé
  // grisâtre). Deux stops suffisent quand la teinte ne change pas
  // fondamentalement en s'intensifiant ; au-delà, un stop intermédiaire par
  // virage de teinte notable (cf. I ci-dessous).
  Cu:     { fill: '#1c3fa0', border: '#122868', label: '#ffffff', colorStops: ['#00d0ff', '#0095ff', '#0059ff'] },          // sphère bleu foncé / solution cyan → bleu (sulfate de cuivre)
  Fe3:    { fill: '#a8480f', border: '#6e2e08', label: '#ffffff', colorStops: ['#ffeda3', '#d89e60', '#b04f1c'] },          // Fe³⁺ (pas Fe²⁺, vert pâle en solution — couleur différente) — sphère brun-rouille foncé / solution jaune pâle → rouille (chlorure de fer III)
  Fe2:    { fill: '#2e6e1c', border: '#1c4610', label: '#ffffff', colorStops: ['#e4f4d6', '#a4d488', '#5a9c40'] },          // Fe²⁺ (pas Fe³⁺, brun-rouille en solution — couleur différente) — sphère vert foncé, distincte du vert de la solution / solution vert pâle → vert (sulfate de fer II)
  MnO4:   { fill: '#9a1090', border: '#64085e', label: '#ffffff', colorStops: ['#f3c4ff', '#c562da', '#9700b5'] },          // sphère violet / solution mauve pâle → violet (permanganate)
  Cr2O7:  { fill: '#f0921a', border: '#a8620c', label: '#ffffff', colorStops: ['#f7ecb0', '#f07000'] },                     // sphère orange vif / solution jaune pâle → orange vif et saturé (dichromate)
  I:      { fill: '#c87820', border: '#8a5010', label: '#ffffff', colorStops: ['#f7f0b0', '#e08020', '#6a3008'] },          // sphère orange / solution jaune pâle → orange → brun-rouge foncé type teinture d'iode (diiode aqueux)
  Iod:    { fill: '#c87820', border: '#8a5010', label: '#ffffff' },   // I⁻ = I₂ (même élément, même couleur)
  Glc:    { fill: '#e8e4d8', border: '#a8a290', label: '#4a4638' },   // blanc cassé — glucose incolore, contraste avec I₂
  AscA:   { fill: '#f0e6a0', border: '#c8ba60', label: '#5c4c10' },   // jaune pâle — acide ascorbique, distinct du jaune vif Na⁺/K⁺
};

/* Nom français de chaque ion, indexé par le même code `el` que les especes
   ci-dessous — utilisé par la légende (dissRenderLegendDOM(), diss.js), qui
   affiche le nom avant le symbole. Les solides moléculaires (I₂, glucose,
   acide ascorbique) n'ont pas d'entrée ici : leur unique espèce reprend
   directement `solute.nom` (cf. dissLegendName()). */
const DISS_ION_NAMES = {
  Na: trad('Ion sodium'), Cl: trad('Ion chlorure'), K: trad('Ion potassium'),
  Mg: trad('Ion magnésium'), Ca: trad('Ion calcium'), Ba: trad('Ion baryum'),
  Br: trad('Ion bromure'), OH: trad('Ion hydroxyde'), SO4: trad('Ion sulfate'),
  CO3: trad('Ion carbonate'), NO3: trad('Ion nitrate'), Ag: trad('Ion argent'),
  Al: trad('Ion aluminium'), Cu: trad('Ion cuivre (II)'), Fe3: trad('Ion fer (III)'),
  Fe2: trad('Ion fer (II)'), MnO4: trad('Ion permanganate'), Cr2O7: trad('Ion dichromate'),
  Iod: trad('Ion iodure'),
};

/* Concentration effective (mmol·L⁻¹) de l'espèce colorante à partir de
   laquelle l'eau du verre affiche la teinte de saturation (cf. `tint: true`
   sur les especes ci-dessous, et son usage dans dissWaterTint(), diss.js). */
const DISS_SOLUTION_COLOR_SAT_MMOLL = 20;

/* Chaque soluté définit :
   - `grain` : géométrie du groupement formulaire saisi dans la coupelle
     (positions relatives en unités de rayon), affiché tel quel pendant le
     clic-glisser, avant tout contact avec l'eau ;
   - `especes` : ce que devient ce groupement une fois dans l'eau. Pour un
     solide ionique (`dissocie: true`), une entrée par ion avec son
     coefficient stœchiométrique (ex. 2 pour Cl⁻ dans MgCl₂). Pour un solide
     moléculaire (`dissocie: false`, ex. I₂), une seule entrée : aucune
     séparation, le groupement reste intact en solution. */
const SOLUTES = [
  {
    id: 'nacl', formule: 'NaCl', nom: trad('Chlorure de sodium'),
    dissocie: true,
    grain: [
      { el: 'Na', dx: -0.8, dy: 0 },
      { el: 'Cl', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'Na⁺', coeff: 1, el: 'Na', label: 'Na⁺', fill: ATOM_COLORS.Na, border: ATOM_BORDER.Na, labelColor: ATOM_LABEL_COLOR.Na },
      { formule: 'Cl⁻', coeff: 1, el: 'Cl', label: 'Cl⁻', fill: ATOM_COLORS.Cl, border: ATOM_BORDER.Cl, labelColor: ATOM_LABEL_COLOR.Cl },
    ],
  },
  {
    id: 'mgcl2', formule: 'MgCl₂', nom: trad('Chlorure de magnésium'),
    dissocie: true,
    grain: [
      { el: 'Mg', dx: 0,    dy: -0.6 },
      { el: 'Cl', dx: -0.8, dy: 0.5 },
      { el: 'Cl', dx: 0.8,  dy: 0.5 },
    ],
    especes: [
      { formule: 'Mg²⁺', coeff: 1, el: 'Mg', label: 'Mg²⁺', fill: DISS_ION_COLORS.Mg.fill, border: DISS_ION_COLORS.Mg.border, labelColor: DISS_ION_COLORS.Mg.label },
      { formule: 'Cl⁻',  coeff: 2, el: 'Cl', label: 'Cl⁻',  fill: ATOM_COLORS.Cl, border: ATOM_BORDER.Cl, labelColor: ATOM_LABEL_COLOR.Cl },
    ],
  },
  // ── Stœchiométrie 1:1 ────────────────────────────────────────────────
  {
    id: 'nabr', formule: 'NaBr', nom: trad('Bromure de sodium'),
    dissocie: true,
    grain: [
      { el: 'Na', dx: -0.8, dy: 0 },
      { el: 'Br', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'Na⁺', coeff: 1, el: 'Na', label: 'Na⁺', fill: ATOM_COLORS.Na, border: ATOM_BORDER.Na, labelColor: ATOM_LABEL_COLOR.Na },
      { formule: 'Br⁻', coeff: 1, el: 'Br', label: 'Br⁻', fill: DISS_ION_COLORS.Br.fill, border: DISS_ION_COLORS.Br.border, labelColor: DISS_ION_COLORS.Br.label },
    ],
  },
  {
    id: 'ki', formule: 'KI', nom: trad('Iodure de potassium'),
    dissocie: true,
    grain: [
      { el: 'K',   dx: -0.8, dy: 0 },
      { el: 'Iod', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'K⁺', coeff: 1, el: 'K',   label: 'K⁺', fill: DISS_ION_COLORS.K.fill,   border: DISS_ION_COLORS.K.border,   labelColor: DISS_ION_COLORS.K.label },
      { formule: 'I⁻', coeff: 1, el: 'Iod', label: 'I⁻', fill: DISS_ION_COLORS.Iod.fill, border: DISS_ION_COLORS.Iod.border, labelColor: DISS_ION_COLORS.Iod.label },
    ],
  },
  {
    id: 'kcl', formule: 'KCl', nom: trad('Chlorure de potassium'),
    dissocie: true,
    grain: [
      { el: 'K',  dx: -0.8, dy: 0 },
      { el: 'Cl', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'K⁺',  coeff: 1, el: 'K',  label: 'K⁺',  fill: DISS_ION_COLORS.K.fill, border: DISS_ION_COLORS.K.border, labelColor: DISS_ION_COLORS.K.label },
      { formule: 'Cl⁻', coeff: 1, el: 'Cl', label: 'Cl⁻', fill: ATOM_COLORS.Cl, border: ATOM_BORDER.Cl, labelColor: ATOM_LABEL_COLOR.Cl },
    ],
  },
  {
    id: 'agno3', formule: 'AgNO₃', nom: trad("Nitrate d'argent"),
    dissocie: true,
    grain: [
      { el: 'Ag',  dx: -0.8, dy: 0 },
      { el: 'NO3', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'Ag⁺',  coeff: 1, el: 'Ag',  label: 'Ag⁺',  fill: DISS_ION_COLORS.Ag.fill,  border: DISS_ION_COLORS.Ag.border,  labelColor: DISS_ION_COLORS.Ag.label },
      { formule: 'NO₃⁻', coeff: 1, el: 'NO3', label: 'NO₃⁻', fill: DISS_ION_COLORS.NO3.fill, border: DISS_ION_COLORS.NO3.border, labelColor: DISS_ION_COLORS.NO3.label },
    ],
  },
  {
    id: 'kmno4', formule: 'KMnO₄', nom: trad('Permanganate de potassium'),
    dissocie: true,
    grain: [
      { el: 'K',    dx: -0.8, dy: 0 },
      { el: 'MnO4', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'K⁺',    coeff: 1, el: 'K',    label: 'K⁺',    fill: DISS_ION_COLORS.K.fill,    border: DISS_ION_COLORS.K.border,    labelColor: DISS_ION_COLORS.K.label },
      { formule: 'MnO₄⁻', coeff: 1, el: 'MnO4', label: 'MnO₄⁻', fill: DISS_ION_COLORS.MnO4.fill, border: DISS_ION_COLORS.MnO4.border, labelColor: DISS_ION_COLORS.MnO4.label, tint: true, colorStops: DISS_ION_COLORS.MnO4.colorStops },
    ],
  },
  {
    id: 'cuso4', formule: 'CuSO₄', nom: trad('Sulfate de cuivre'),
    dissocie: true,
    grain: [
      { el: 'Cu',  dx: -0.8, dy: 0 },
      { el: 'SO4', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'Cu²⁺', coeff: 1, el: 'Cu',  label: 'Cu²⁺', fill: DISS_ION_COLORS.Cu.fill,  border: DISS_ION_COLORS.Cu.border,  labelColor: DISS_ION_COLORS.Cu.label, tint: true, colorStops: DISS_ION_COLORS.Cu.colorStops },
      { formule: 'SO₄²⁻', coeff: 1, el: 'SO4', label: 'SO₄²⁻', fill: DISS_ION_COLORS.SO4.fill, border: DISS_ION_COLORS.SO4.border, labelColor: DISS_ION_COLORS.SO4.label },
    ],
  },
  {
    id: 'feso4', formule: 'FeSO₄', nom: trad('Sulfate de fer (II)'),
    dissocie: true,
    grain: [
      { el: 'Fe2', dx: -0.8, dy: 0 },
      { el: 'SO4', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'Fe²⁺',  coeff: 1, el: 'Fe2', label: 'Fe²⁺',  fill: DISS_ION_COLORS.Fe2.fill,  border: DISS_ION_COLORS.Fe2.border,  labelColor: DISS_ION_COLORS.Fe2.label, tint: true, colorStops: DISS_ION_COLORS.Fe2.colorStops },
      { formule: 'SO₄²⁻', coeff: 1, el: 'SO4', label: 'SO₄²⁻', fill: DISS_ION_COLORS.SO4.fill, border: DISS_ION_COLORS.SO4.border, labelColor: DISS_ION_COLORS.SO4.label },
    ],
  },
  {
    id: 'naoh', formule: 'NaOH', nom: trad("Hydroxyde de sodium"),
    dissocie: true,
    grain: [
      { el: 'Na', dx: -0.8, dy: 0 },
      { el: 'OH', dx:  0.8, dy: 0 },
    ],
    especes: [
      { formule: 'Na⁺', coeff: 1, el: 'Na', label: 'Na⁺', fill: ATOM_COLORS.Na, border: ATOM_BORDER.Na, labelColor: ATOM_LABEL_COLOR.Na },
      { formule: trad('HO⁻'), coeff: 1, el: 'OH', label: trad('HO⁻'), fill: DISS_ION_COLORS.OH.fill, border: DISS_ION_COLORS.OH.border, labelColor: DISS_ION_COLORS.OH.label },
    ],
  },
  // ── Stœchiométrie 1:2 / 2:1 ──────────────────────────────────────────
  {
    id: 'cacl2', formule: 'CaCl₂', nom: trad('Chlorure de calcium'),
    dissocie: true,
    grain: [
      { el: 'Ca', dx: 0,    dy: -0.6 },
      { el: 'Cl', dx: -0.8, dy: 0.5 },
      { el: 'Cl', dx: 0.8,  dy: 0.5 },
    ],
    especes: [
      { formule: 'Ca²⁺', coeff: 1, el: 'Ca', label: 'Ca²⁺', fill: DISS_ION_COLORS.Ca.fill, border: DISS_ION_COLORS.Ca.border, labelColor: DISS_ION_COLORS.Ca.label },
      { formule: 'Cl⁻',  coeff: 2, el: 'Cl', label: 'Cl⁻',  fill: ATOM_COLORS.Cl, border: ATOM_BORDER.Cl, labelColor: ATOM_LABEL_COLOR.Cl },
    ],
  },
  {
    id: 'cucl2', formule: 'CuCl₂', nom: trad('Chlorure de cuivre (II)'),
    dissocie: true,
    grain: [
      { el: 'Cu', dx: 0,    dy: -0.6 },
      { el: 'Cl', dx: -0.8, dy: 0.5 },
      { el: 'Cl', dx: 0.8,  dy: 0.5 },
    ],
    especes: [
      { formule: 'Cu²⁺', coeff: 1, el: 'Cu', label: 'Cu²⁺', fill: DISS_ION_COLORS.Cu.fill, border: DISS_ION_COLORS.Cu.border, labelColor: DISS_ION_COLORS.Cu.label, tint: true, colorStops: DISS_ION_COLORS.Cu.colorStops },
      { formule: 'Cl⁻',  coeff: 2, el: 'Cl', label: 'Cl⁻',  fill: ATOM_COLORS.Cl, border: ATOM_BORDER.Cl, labelColor: ATOM_LABEL_COLOR.Cl },
    ],
  },
  {
    id: 'bacl2', formule: 'BaCl₂', nom: trad('Chlorure de baryum'),
    dissocie: true,
    grain: [
      { el: 'Ba', dx: 0,    dy: -0.6 },
      { el: 'Cl', dx: -0.8, dy: 0.5 },
      { el: 'Cl', dx: 0.8,  dy: 0.5 },
    ],
    especes: [
      { formule: 'Ba²⁺', coeff: 1, el: 'Ba', label: 'Ba²⁺', fill: DISS_ION_COLORS.Ba.fill, border: DISS_ION_COLORS.Ba.border, labelColor: DISS_ION_COLORS.Ba.label },
      { formule: 'Cl⁻',  coeff: 2, el: 'Cl', label: 'Cl⁻',  fill: ATOM_COLORS.Cl, border: ATOM_BORDER.Cl, labelColor: ATOM_LABEL_COLOR.Cl },
    ],
  },
  {
    id: 'na2co3', formule: 'Na₂CO₃', nom: trad('Carbonate de sodium'),
    dissocie: true,
    grain: [
      { el: 'CO3', dx: 0,    dy: -0.6 },
      { el: 'Na',  dx: -0.8, dy: 0.5 },
      { el: 'Na',  dx: 0.8,  dy: 0.5 },
    ],
    especes: [
      { formule: 'Na⁺',  coeff: 2, el: 'Na',  label: 'Na⁺',  fill: ATOM_COLORS.Na, border: ATOM_BORDER.Na, labelColor: ATOM_LABEL_COLOR.Na },
      { formule: 'CO₃²⁻', coeff: 1, el: 'CO3', label: 'CO₃²⁻', fill: DISS_ION_COLORS.CO3.fill, border: DISS_ION_COLORS.CO3.border, labelColor: DISS_ION_COLORS.CO3.label },
    ],
  },
  {
    id: 'na2so4', formule: 'Na₂SO₄', nom: trad('Sulfate de sodium'),
    dissocie: true,
    grain: [
      { el: 'SO4', dx: 0,    dy: -0.6 },
      { el: 'Na',  dx: -0.8, dy: 0.5 },
      { el: 'Na',  dx: 0.8,  dy: 0.5 },
    ],
    especes: [
      { formule: 'Na⁺',  coeff: 2, el: 'Na',  label: 'Na⁺',  fill: ATOM_COLORS.Na, border: ATOM_BORDER.Na, labelColor: ATOM_LABEL_COLOR.Na },
      { formule: 'SO₄²⁻', coeff: 1, el: 'SO4', label: 'SO₄²⁻', fill: DISS_ION_COLORS.SO4.fill, border: DISS_ION_COLORS.SO4.border, labelColor: DISS_ION_COLORS.SO4.label },
    ],
  },
  {
    id: 'k2cr2o7', formule: 'K₂Cr₂O₇', nom: trad('Dichromate de potassium'),
    dissocie: true,
    grain: [
      { el: 'Cr2O7', dx: 0,    dy: -0.6 },
      { el: 'K',     dx: -0.8, dy: 0.5 },
      { el: 'K',     dx: 0.8,  dy: 0.5 },
    ],
    especes: [
      { formule: 'K⁺',      coeff: 2, el: 'K',     label: 'K⁺',      fill: DISS_ION_COLORS.K.fill,     border: DISS_ION_COLORS.K.border,     labelColor: DISS_ION_COLORS.K.label },
      { formule: 'Cr₂O₇²⁻', coeff: 1, el: 'Cr2O7', label: 'Cr₂O₇²⁻', fill: DISS_ION_COLORS.Cr2O7.fill, border: DISS_ION_COLORS.Cr2O7.border, labelColor: DISS_ION_COLORS.Cr2O7.label, tint: true, colorStops: DISS_ION_COLORS.Cr2O7.colorStops },
    ],
  },
  // ── Stœchiométrie 1:3 ────────────────────────────────────────────────
  {
    id: 'fecl3', formule: 'FeCl₃', nom: trad('Chlorure de fer (III)'),
    dissocie: true,
    grain: [
      { el: 'Fe3', dx: 0,    dy: -0.75 },
      { el: 'Cl', dx: -0.9, dy: 0.5 },
      { el: 'Cl', dx: 0,    dy: 0.85 },
      { el: 'Cl', dx: 0.9,  dy: 0.5 },
    ],
    especes: [
      { formule: 'Fe³⁺', coeff: 1, el: 'Fe3', label: 'Fe³⁺', fill: DISS_ION_COLORS.Fe3.fill, border: DISS_ION_COLORS.Fe3.border, labelColor: DISS_ION_COLORS.Fe3.label, tint: true, colorStops: DISS_ION_COLORS.Fe3.colorStops },
      { formule: 'Cl⁻',  coeff: 3, el: 'Cl', label: 'Cl⁻',  fill: ATOM_COLORS.Cl, border: ATOM_BORDER.Cl, labelColor: ATOM_LABEL_COLOR.Cl },
    ],
  },
  // ── Stœchiométrie 2:3 ────────────────────────────────────────────────
  {
    id: 'al2so43', formule: 'Al₂(SO₄)₃', nom: trad("Sulfate d'aluminium"),
    dissocie: true,
    grain: [
      { el: 'Al',  dx: -0.4, dy: -0.7 },
      { el: 'Al',  dx:  0.4, dy: -0.7 },
      { el: 'SO4', dx: -0.9, dy: 0.4 },
      { el: 'SO4', dx:  0,   dy: 0.75 },
      { el: 'SO4', dx:  0.9, dy: 0.4 },
    ],
    especes: [
      { formule: 'Al³⁺',  coeff: 2, el: 'Al',  label: 'Al³⁺',  fill: DISS_ION_COLORS.Al.fill,  border: DISS_ION_COLORS.Al.border,  labelColor: DISS_ION_COLORS.Al.label },
      { formule: 'SO₄²⁻', coeff: 3, el: 'SO4', label: 'SO₄²⁻', fill: DISS_ION_COLORS.SO4.fill, border: DISS_ION_COLORS.SO4.border, labelColor: DISS_ION_COLORS.SO4.label },
    ],
  },
  {
    id: 'fe2so43', formule: 'Fe₂(SO₄)₃', nom: trad('Sulfate de fer (III)'),
    dissocie: true,
    grain: [
      { el: 'Fe3',  dx: -0.4, dy: -0.7 },
      { el: 'Fe3',  dx:  0.4, dy: -0.7 },
      { el: 'SO4', dx: -0.9, dy: 0.4 },
      { el: 'SO4', dx:  0,   dy: 0.75 },
      { el: 'SO4', dx:  0.9, dy: 0.4 },
    ],
    especes: [
      { formule: 'Fe³⁺',  coeff: 2, el: 'Fe3',  label: 'Fe³⁺',  fill: DISS_ION_COLORS.Fe3.fill,  border: DISS_ION_COLORS.Fe3.border,  labelColor: DISS_ION_COLORS.Fe3.label, tint: true, colorStops: DISS_ION_COLORS.Fe3.colorStops },
      { formule: 'SO₄²⁻', coeff: 3, el: 'SO4', label: 'SO₄²⁻', fill: DISS_ION_COLORS.SO4.fill, border: DISS_ION_COLORS.SO4.border, labelColor: DISS_ION_COLORS.SO4.label },
    ],
  },
  // ── Solide moléculaire (ne se dissocie pas) ─────────────────────────
  {
    id: 'i2', formule: 'I₂', nom: trad('Diiode'),
    dissocie: false,
    /* Un seul point de gabarit (comme Glc/AscA ci-dessous), pas deux atomes
       d'iode séparés : dissocie:false signifie que I₂ reste une entité
       UNIQUE en solution (une espèce dans `especes`, une seule sphère dans
       freeSpecies) — le groupement saisi/tas doit donc afficher une seule
       sphère, cohérent avec ce qu'on voit une fois dissous, pas deux
       cercles séparés qui suggéreraient deux entités indépendantes. */
    grain: [
      { el: 'I', dx: 0, dy: 0 },
    ],
    especes: [
      { formule: 'I₂', coeff: 1, el: 'I', label: null, fill: DISS_ION_COLORS.I.fill, border: DISS_ION_COLORS.I.border, labelColor: DISS_ION_COLORS.I.label, tint: true, colorStops: DISS_ION_COLORS.I.colorStops },
    ],
  },
  {
    id: 'glucose', formule: 'C₆H₁₂O₆', nom: trad('Glucose'),
    dissocie: false,
    grain: [
      { el: 'Glc', dx: 0, dy: 0 },
    ],
    especes: [
      { formule: 'C₆H₁₂O₆', coeff: 1, el: 'Glc', label: null, fill: DISS_ION_COLORS.Glc.fill, border: DISS_ION_COLORS.Glc.border, labelColor: DISS_ION_COLORS.Glc.label },
    ],
  },
  {
    id: 'ascorbique', formule: 'C₆H₈O₆', nom: trad('Acide ascorbique'),
    dissocie: false,
    grain: [
      { el: 'AscA', dx: 0, dy: 0 },
    ],
    especes: [
      { formule: 'C₆H₈O₆', coeff: 1, el: 'AscA', label: null, fill: DISS_ION_COLORS.AscA.fill, border: DISS_ION_COLORS.AscA.border, labelColor: DISS_ION_COLORS.AscA.label },
    ],
  },
];

/* Texte de l'équation de dissolution, généré depuis les données ci-dessus
   (pas de champ statique à maintenir séparément). Le coefficient n'est
   affiché que s'il diffère de 1. */
function dissEquationText(solute) {
  const droite = solute.especes
    .map(esp => (esp.coeff > 1 ? esp.coeff + ' ' : '') + esp.formule + ' (aq)')
    .join('  +  ');
  return solute.formule + ' (s)  →  ' + droite;
}

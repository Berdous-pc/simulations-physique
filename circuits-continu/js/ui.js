// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  ui.js — Panneau, éditeur et deep-linking (chargé en dernier, avant
//  sections-repliables.js)
//
//  L'éditeur (socle editeur-circuits/) ne connaît pas la physique : à chaque
//  modification (quandModifie), la page reconstruit le moteur en gardant la
//  charge des condensateurs (PLAN §2.7) ; une boucle requestAnimationFrame
//  le fait avancer en temps réel, et l'état à dessiner (éclat, lectures,
//  charge, composants grisés) est fourni à l'éditeur par etatDe.
// ═══════════════════════════════════════════════════════════════════════

// Composants de la palette, dans l'ordre affiché
const ITEMS_PALETTE = [
  { type: 'G' }, { type: 'PILE' },
  { type: 'LAMPE' }, { type: 'R' },
  { type: 'K' }, { type: 'K', variante: 'inverseur' },
  { type: 'C' }, { type: 'D' }, { type: 'DEL' },
  { type: 'A' }, { type: 'V' }
];

// Grille de l'éditeur (points de 0 à x et de 0 à y)
const GRILLE = { x: 20, y: 12 };

const PREREGLAGE_DEFAUT = 'lampe-interrupteur';

let editeur = null;


// ═══════════════════════════════════════════════════════════════════════
//  Calcul en direct
// ═══════════════════════════════════════════════════════════════════════
const calcul = {
  moteur: null,
  enPause: false,
  grillees: new Set(),   // lampes et DEL grillées (gardées d'un moteur au suivant)
  u0: new Map(),         // charge au départ connue de chaque condensateur
  repartir: false,       // prochain moteur : condensateurs à leur charge au départ
  etats: new Map(),      // id → état à dessiner (refait à chaque image)
  cle: '',               // résumé des états dessinés (redessin s'il change)
  messages: ''
};

// Nouveau moteur pour le circuit de l'éditeur. La charge des condensateurs
// suit leur identifiant ; un condensateur dont on vient de changer la
// charge au départ (bulle) repart de cette charge.
function reconstruireMoteur() {
  const c = copierCircuit(editeur.circuit);   // le moteur marque les composants grillés : sur une copie
  const tensions = (calcul.moteur && !calcul.repartir) ? calcul.moteur.tensionsCondensateurs() : {};
  const u0 = new Map();
  for (const el of c.elements) {
    if (el.type === 'C') {
      u0.set(el.id, el.u0 || 0);
      if (calcul.u0.has(el.id) && calcul.u0.get(el.id) !== (el.u0 || 0)) delete tensions[el.id];
    }
    if (calcul.grillees.has(el.id)) el.grillee = true;
  }
  calcul.u0 = u0;
  calcul.repartir = false;
  const ids = new Set(c.elements.map(e => e.id));
  for (const id of [...calcul.grillees]) if (!ids.has(id)) calcul.grillees.delete(id);
  calcul.moteur = creerMoteur(c, { tensions });
  majEtats(true);
}

// Texte d'un afficheur : 3 chiffres significatifs, zéros compris (« 4,50 V »,
// « 400 mA »), signe compris (appareil branché à l'envers : valeur négative)
function texteLecture(v, unite) {
  if (!isFinite(v)) return null;
  const a = Math.abs(v);
  if (a < 1e-4) return '0,00 ' + unite;   // en dessous de 0,1 mA ou 0,1 mV : zéro, comme un multimètre de TP
  const pre = a >= 0.9995 ? '' : 'm', x = parseFloat((pre ? v * 1000 : v).toPrecision(3));
  const t = x.toFixed(Math.max(0, 2 - Math.floor(Math.log10(Math.abs(x)))));
  return t.replace('.', ',') + ' ' + pre + unite;
}

// État à dessiner de chaque composant, et messages du panneau
function majEtats(force) {
  const m = calcul.moteur, etats = new Map();
  const isoles = new Set(m.isoles);
  const enCourt = new Set(m.sourcesEnCourtCircuit || []);
  // Tension de référence des signes + / − : la plus grande f.é.m. ou charge au départ
  let uRef = 1;
  for (const el of m.circuit.elements) {
    if (el.type === 'G' || el.type === 'PILE') uRef = Math.max(uRef, Math.abs(el.E));
    if (el.type === 'C') uRef = Math.max(uRef, Math.abs(el.u0 || 0));
  }
  const morceaux = [];
  for (const el of m.circuit.elements) {
    if (el.type === 'W' || el.type === 'M') continue;
    const e = {};
    if (isoles.has(el.id)) e.grise = true;
    if (enCourt.has(el.id)) e.couleur = '#c0392b';
    if (el.type === 'LAMPE' || el.type === 'DEL') {
      e.eclat = m.eclat(el.id);
      const et = m.etat(el.id);
      e.grillee = et ? et.grillee : false;
      if (e.grillee) calcul.grillees.add(el.id);
      morceaux.push(Math.round(e.eclat * 100), e.grillee ? 1 : 0);
    } else if (el.type === 'D') {
      const et = m.etat(el.id);
      e.passante = !!(et && et.passante && m.valide);
    } else if (el.type === 'A' || el.type === 'V') {
      e.lecture = m.lecture(el.id);
      e.texteLecture = m.valide ? texteLecture(e.lecture, el.type === 'A' ? 'A' : 'V') : null;
      morceaux.push(e.texteLecture);
    } else if (el.type === 'C') {
      const u = m.tension(el.id);
      e.charge = isFinite(u) ? u / uRef : (el.u0 || 0) / uRef;
      morceaux.push(Math.round(e.charge * 50));
    }
    morceaux.push(e.grise ? 1 : 0, e.couleur ? 1 : 0);
    etats.set(el.id, e);
  }
  calcul.etats = etats;
  const cle = morceaux.join('|');
  if (force || cle !== calcul.cle) {
    calcul.cle = cle;
    editeur.demanderDessin();
    majMessages();
    // Bulle ouverte sur un composant qui vient de griller : bouton Remplacer
    const id = editeur.selection, e = id && etats.get(id);
    if (!force && e && e.grillee && !editeur.bulle.hidden && !editeur.bulle.querySelector('[data-remplacer]')) editeur._ouvrirBulle();
  }
}

function majMessages() {
  const m = calcul.moteur, msgs = m.erreurs.concat(m.avertissements());
  for (const id of calcul.grillees) {
    const el = m.circuit.elements.find(e => e.id === id);
    if (el) msgs.push((el.type === 'DEL' ? 'La DEL ' : 'La lampe ') + id + ' a grillé : la remplacer dans sa bulle.');
  }
  const texte = msgs.join('\n');
  if (texte === calcul.messages) return;
  calcul.messages = texte;
  const zone = document.getElementById('messages');
  zone.innerHTML = '';
  for (const t of msgs) { const d = document.createElement('div'); d.textContent = t; zone.appendChild(d); }
  zone.hidden = msgs.length === 0;
}

// Boutons propres à la page dans la bulle d'un composant
function boutonsBulle(el) {
  const m = calcul.moteur, b = [];
  if (el.type === 'C') b.push({ texte: 'Décharger', titre: 'Ramener la tension du condensateur à 0', action: () => { m.decharger(el.id); majEtats(true); } });
  if ((el.type === 'LAMPE' || el.type === 'DEL') && calcul.grillees.has(el.id)) {
    b.push({ texte: 'Remplacer', titre: 'Mettre ' + (el.type === 'DEL' ? 'une DEL neuve' : 'une lampe neuve'), remplacer: true, action: () => {
      calcul.grillees.delete(el.id); m.remplacer(el.id); majEtats(true);
    } });
  }
  return b;
}

function toutDecharger() { calcul.moteur.decharger(); majEtats(true); }

function basculerPause() {
  calcul.enPause = !calcul.enPause;
  const b = document.getElementById('btn-pause');
  b.textContent = calcul.enPause ? '▶ Reprendre' : '⏸ Pause';
  b.className = 'btn ' + (calcul.enPause ? 'btn-play' : 'btn-pause');
}

// Boucle d'animation : le moteur avance du temps réel écoulé (PLAN §7)
let tPrecedent = null;
function boucle(t) {
  const dt = tPrecedent === null ? 0 : Math.min(0.1, (t - tPrecedent) / 1000);
  tPrecedent = t;
  if (!calcul.enPause && dt > 0) { calcul.moteur.avancer(dt); majEtats(false); }
  requestAnimationFrame(boucle);
}


// ═══════════════════════════════════════════════════════════════════════
//  Circuits tout prêts
// ═══════════════════════════════════════════════════════════════════════
function chargerPrereglage(cle, garderHistorique) {
  const p = PREREGLAGES[cle];
  if (!p) return false;
  const r = lireCircuit(p.signature);
  if (!r.ok) { console.error(cle, r.erreurs); return false; }
  calcul.repartir = true;
  calcul.grillees.clear();
  editeur.charger(centrer(r.circuit, GRILLE.x, GRILLE.y), garderHistorique);
  document.getElementById('sel-prereglage').value = cle;
  history.replaceState(null, '', '#p=' + cle);
  return true;
}

// Choix dans le panneau : annulable (Ctrl+Z ramène le circuit précédent)
function choisirPrereglage(cle) { chargerPrereglage(cle, true); }

function remplirPrereglages() {
  const s = document.getElementById('sel-prereglage');
  for (const [cle, p] of Object.entries(PREREGLAGES)) {
    const o = document.createElement('option');
    o.value = cle; o.textContent = p.titre;
    s.appendChild(o);
  }
}

// #p=<préréglage> (PLAN §10.1 ; #c=<forme compacte> viendra au palier 4)
function lireHash() {
  const m = /(?:^#|&)p=([\w-]+)/.exec(window.location.hash);
  return m && PREREGLAGES[m[1]] ? m[1] : PREREGLAGE_DEFAUT;
}


// ═══════════════════════════════════════════════════════════════════════
//  Panneau
// ═══════════════════════════════════════════════════════════════════════
function majBoutons() {
  document.getElementById('btn-annuler').disabled = !editeur.peutAnnuler();
  document.getElementById('btn-refaire').disabled = !editeur.peutRefaire();
}

function basculerAffichage(quoi) {
  editeur.affichage[quoi] = !editeur.affichage[quoi];
  document.getElementById('btn-' + quoi).classList.toggle('active', editeur.affichage[quoi]);
  editeur.demanderDessin();
}

function toggleHint() {
  const hint = document.getElementById('panel-hint');
  if (hint) hint.classList.toggle('collapsed');
}


// ═══════════════════════════════════════════════════════════════════════
//  Initialisation
// ═══════════════════════════════════════════════════════════════════════
function init() {
  editeur = new EditeurCircuit({
    canvas: document.getElementById('schema'),
    palette: document.getElementById('palette'),
    conteneur: document.getElementById('zone-schema'),
    items: ITEMS_PALETTE,
    grille: GRILLE,
    quandModifie: () => { reconstruireMoteur(); majBoutons(); },
    etatDe: id => calcul.etats.get(id) || null,
    boutonsBulle
  });
  remplirPrereglages();
  chargerPrereglage(lireHash(), false);
  majBoutons();
  requestAnimationFrame(boucle);
  // Onglet caché : la boucle s'arrête d'elle-même ; au retour, pas de rattrapage
  document.addEventListener('visibilitychange', () => { tPrecedent = null; });

  let attente = 0;
  window.addEventListener('resize', () => {
    if (attente) return;
    attente = requestAnimationFrame(() => {
      attente = 0;
      editeur.redimensionner();
      editeur.dessinerPalette();
    });
  });
}

init();

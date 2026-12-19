// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  ui.js — Panneau, éditeur et deep-linking (chargé en dernier, avant
//  sections-repliables.js)
//
//  Palier 2 : l'éditeur seul, sans physique (le moteur est chargé mais pas
//  encore branché ; il le sera au palier 3 par quandModifie et etatDe).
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
//  Circuits tout prêts
// ═══════════════════════════════════════════════════════════════════════
function chargerPrereglage(cle, garderHistorique) {
  const p = PREREGLAGES[cle];
  if (!p) return false;
  const r = lireCircuit(p.signature);
  if (!r.ok) { console.error(cle, r.erreurs); return false; }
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
    quandModifie: () => majBoutons()
  });
  remplirPrereglages();
  chargerPrereglage(lireHash(), false);
  majBoutons();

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

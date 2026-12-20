// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  sim.js — État global de la page « Circuits électriques en continu »
//  (chargé après le socle commun editeur-circuits/ et avant moteur.js)
//
//  Au palier 1, seulement les options de la signature propres à la page :
//  composants acceptés, générateur continu seul, limites (PLAN §5.3).
// ═══════════════════════════════════════════════════════════════════════

const OPTIONS_SIGNATURE = {
  types: ['W', 'M', 'R', 'LAMPE', 'MOTEUR', 'FUSIBLE', 'C', 'G', 'PILE', 'K', 'D', 'DEL', 'A', 'V'],
  formesGBF: ['continu'],
  maxComposants: 40,
  maxFils: 150
};

// Lecture et écriture avec les options de la page
function lireCircuit(texte) { return lireSignature(texte, OPTIONS_SIGNATURE); }
function ecrireCircuit(circuit, compacte) {
  return ecrireSignature(circuit, Object.assign({ compacte: !!compacte }, OPTIONS_SIGNATURE));
}

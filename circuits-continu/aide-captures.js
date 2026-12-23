// Captures fléchées du mode d'emploi, fabriquées par aide/captures.py
// (outil local : ce fichier n'est pas chargé par la page).
// Les numéros sont ceux des lignes data-fleche de js/aide-contenu.js.

// Circuit écrit pour une image, installé comme un circuit collé
function circuit(signature) {
  const r = lireCircuit('CIRCUIT v1\n' + signature);
  if (!r.ok) throw new Error(r.erreurs.join(' '));
  installerCircuit(centrer(r.circuit, GRILLE.x, GRILLE.y), false, '');
}
function choisir(id) { editeur._selectionner([id]); }
// Point du schéma : milieu d'un composant (ou sa borne b), décalé de (dx, dy) pas
function surSchema(id, dx, dy, borne) {
  return () => {
    const e = editeur._el(typeof id === 'function' ? id() : id), v = editeur.vue, c = editeur.canvas.getBoundingClientRect();
    const g = borne ? e[borne] : [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
    return { x: c.left + v.ox + (g[0] + (dx || 0)) * v.pas, y: c.top + v.oy + (g[1] + (dy || 0)) * v.pas };
  };
}
// Lampe repérée par sa tension nominale
function lampe(U) { return () => editeur.circuit.elements.find(e => e.type === 'LAMPE' && Object.values(e).includes(parseFloat(U))).id; }
function bouton(ou, texte) { return () => [...document.querySelectorAll(ou + ' button')].find(b => b.textContent.includes(trad(texte))); }
const page = () => ({ x: 0, y: 0, w: 1280, h: 690 });

var CAPTURES_AIDE = [
  { id: 'prise-en-main', largeur: 640, haut: 690, cadre: page, marge: 0,
    preparer() {
      circuit('G 0,4 0,2 6V\nW 0,2 0,0\nK 0,0 2,0 ouvert\nLAMPE 2,0 4,0 6V 0,1A\nW 4,0 4,4\nW 4,4 0,4\nR 1,6 3,6 100');
      editeur.basculer('K1'); choisir('L1');
    },
    fleches: [[1, () => document.querySelectorAll('.palette-item')[2], 'droite', 50], [2, surSchema('R1', 0.1, 0, 'b'), 'droite', 50],
              [3, () => editeur.bulle, 'droite', 50], [4, surSchema('K1', 0, -0.4), 'haut', 50], [5, '#sel-prereglage', 'droite']] },
  { id: 'modifier', largeur: 640, haut: 690, cadre: page, marge: 0,
    preparer() { chargerPrereglage('moteur'); editeur.basculer('K1'); choisir('M1'); },
    fleches: [[1, surSchema('M1', -0.5, 0), 'gauche', 60], [2, bouton('.bulle', '⟳ Pivoter'), 'droite', 50], [3, bouton('.bulle', '⇄ Inverser'), 'gauche', 50],
              [4, bouton('.bulle', 'Supprimer'), 'bas', 50], [5, '#btn-annuler', 'gauche', 50]] },
  { id: 'vue', largeur: 580, haut: 560, cadre: '#zone-schema', marge: 0, preparer() { chargerPrereglage('moteur'); editeur.basculer('K1'); },
    fleches: [[1, bouton('.zoom-vue', '+'), 'gauche', 40], [1, bouton('.zoom-vue', '−'), 'droite'], [2, bouton('.zoom-vue', '⤢'), 'gauche', 40]] },
  { id: 'calcul', largeur: 640, haut: 690, cadre: page, marge: 0, attente: 2500,
    preparer() {
      circuit('G 0,4 0,2 6V\nW 0,2 0,0\nA 0,0 2,0\nW 2,0 4,0\nK 4,0 4,2 ouvert\nLAMPE 4,2 4,4 6V 0,1A\nW 4,0 6,0\nLAMPE 6,0 6,2 3V 0,1A\nW 6,2 6,4\n'
        + 'W 6,0 9,0\nR 9,0 9,2 100\nC 9,2 9,4 47m\nW 9,0 12,0\nMOTEUR 12,0 12,2 6V 0,2A\nW 12,2 12,4\nW 12,4 0,4');
      reglerAffichageAide({ valeurs: false });
      choisir('M1');
    },
    fleches: [[1, surSchema('A1', 0, -1.6), 'haut', 45], [2, surSchema(lampe('6V'), -0.5, 0), 'gauche', 30], [3, '#btn-pause', 'droite'],
              [4, '#btn-decharger', 'droite'], [5, surSchema(lampe('3V'), -0.5, 0), 'gauche', 45], [6, bouton('.bulle', 'Bloquer'), 'gauche', 50], [7, '#messages', 'gauche', 30]] },
  { id: 'affichage', panneau: ['Affichage'], preparer() { basculerAffichage('tensions'); },
    fleches: [[1, '#btn-vue-schema', 'gauche'], [1, '#btn-vue-montage', 'droite'], [2, '#btn-sens', 'gauche'],
              [3, '#btn-tensions', 'gauche'], [4, '#btn-noeuds', 'gauche']] },
  { id: 'partager', haut: 820, cadre: () => ({ x: 999, y: 0, w: 281, h: 690 }), marge: 0,
    preparer() { chargerPrereglage('moteur'); preparerPanneauAide(['Circuit']); basculerMenu('exporter'); },
    fleches: [[1, '#champ-titre', 'gauche'], [2, bouton('#menu-exporter', 'Copier le texte'), 'droite'], [2, bouton('#menu-exporter', 'Copier le lien'), 'droite'],
              [2, '#menu-exporter [onclick*=enregistrerFichier]', 'droite'], [3, bouton('#menu-exporter', 'image'), 'gauche'], [4, '#btn-importer', 'gauche']] }
];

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
  { type: 'LAMPE' }, { type: 'MOTEUR' }, { type: 'R' }, { type: 'FUSIBLE' },
  { type: 'K' }, { type: 'K', variante: 'inverseur' },
  { type: 'C' }, { type: 'D' }, { type: 'DEL' },
  { type: 'A' }, { type: 'V' }
];

// Grille de l'éditeur (points de 0 à x et de 0 à y)
const GRILLE = { x: 40, y: 30 };   // grande grille : la vue s'ajuste au circuit, zoom et déplacement

const PREREGLAGE_DEFAUT = 'vide';   // page ouverte sans circuit dans l'adresse : grille vide

let editeur = null;


// ═══════════════════════════════════════════════════════════════════════
//  Calcul en direct
// ═══════════════════════════════════════════════════════════════════════
const calcul = {
  moteur: null,
  enPause: false,
  grillees: new Set(),   // lampes et DEL grillées, fusibles fondus (gardés d'un moteur au suivant)
  bloques: new Set(),    // moteurs dont l'axe est bloqué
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
  for (const id of [...calcul.bloques]) if (!ids.has(id)) calcul.bloques.delete(id);
  // les moteurs gardent leur vitesse d'un calcul au suivant
  const moteurs = calcul.moteur && !calcul.repartir ? calcul.moteur.etatsMoteurs() : {};
  calcul.moteur = creerMoteur(c, { tensions, moteurs, bloques: [...calcul.bloques] });
  document.getElementById('btn-decharger').hidden = !c.elements.some(e => e.type === 'C');
  majEtats(true);
}

// Texte d'un afficheur : 3 chiffres significatifs, zéros compris (« 4,50 V »,
// « 400 mA »), signe compris (appareil branché à l'envers : valeur négative)
function texteLecture(v, unite) {
  if (!isFinite(v)) return null;
  const a = Math.abs(v);
  if (a < 1e-4) return '0' + I18n.virgule + '00 ' + unite;   // en dessous de 0,1 mA ou 0,1 mV : zéro, comme un multimètre de TP
  const pre = a >= 0.9995 ? '' : 'm', x = parseFloat((pre ? v * 1000 : v).toPrecision(3));
  const t = x.toFixed(Math.max(0, 2 - Math.floor(Math.log10(Math.abs(x)))));
  return t.replace('.', I18n.virgule) + ' ' + pre + unite;
}

// État à dessiner de chaque composant pour un affichage donné (aff : sens,
// tensions) ; sans les mesures (image d'exercice) : ni lecture, ni éclat,
// ni charge, ni composant grillé ou grisé, seulement le sens des flèches
// → { etats, morceaux } (morceaux : clé de ce qui a changé)
function calculerEtats(aff, mesures) {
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
    if (!mesures) {
      if (aff.tensions && m.valide && !isoles.has(el.id) && el.type !== 'A' && el.type !== 'V' && !el.c) {
        const U = m.tension(el.id);
        if (isFinite(U) && Math.abs(U) >= 1e-3) e.tension = { versA: U > 0, texte: '' };
      }
      etats.set(el.id, e);
      continue;
    }
    if (isoles.has(el.id)) e.grise = true;
    if (enCourt.has(el.id)) e.couleur = '#c0392b';
    if (el.type === 'LAMPE' || el.type === 'DEL') {
      e.eclat = m.eclat(el.id);
      const et = m.etat(el.id);
      e.grillee = et ? et.grillee : false;
      morceaux.push(Math.round(e.eclat * 100), e.grillee ? 1 : 0);
    } else if (el.type === 'FUSIBLE') {
      const et = m.etat(el.id);
      e.grillee = et ? et.grillee : false;
      morceaux.push(e.grillee ? 1 : 0);
    } else if (el.type === 'MOTEUR') {
      const rot = m.rotation(el.id);
      if (rot) { e.angle = rot.angle; e.vitesse = rot.vitesse; e.bloque = rot.bloque; }
      morceaux.push(rot ? Math.round(rot.angle * 60) : 0, rot && rot.bloque ? 1 : 0);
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
    // Tension aux bornes (option d'affichage) : flèche vers la borne au
    // potentiel le plus élevé, valeur positive ; rien sous 1 mV, ni pour les
    // appareils (le voltmètre l'affiche déjà), l'inverseur ou un composant isolé
    if (aff.tensions && m.valide && !e.grise && el.type !== 'A' && el.type !== 'V' && !el.c) {
      const U = m.tension(el.id);
      if (isFinite(U) && Math.abs(U) >= 1e-3) {
        e.tension = { versA: U > 0, texte: texteLecture(Math.abs(U), 'V') };
        morceaux.push(e.tension.texte, e.tension.versA ? 1 : 0);
      }
    }
    morceaux.push(e.grise ? 1 : 0, e.couleur ? 1 : 0);
    etats.set(el.id, e);
  }
  // Sens du courant dans les fils (option d'affichage) : loi des nœuds sur
  // les fils ; en dessous de 0,1 mA, pas de flèche
  if (aff.sens && m.valide) {
    const courants = courantsDesFils(m.circuit, el => {
      const I = m.courant(el.id);
      if (!isFinite(I)) return null;
      return el.type === 'K' && el.c ? { de: el.c, vers: el.position === 2 ? el.p2 : el.p1, I } : { de: el.a, vers: el.b, I };
    });
    for (const [id, I] of courants) {
      const sens = Math.abs(I) < 1e-4 ? 0 : Math.sign(I);
      etats.set(id, { courant: sens });
      morceaux.push(sens);
    }
  }
  return { etats, morceaux };
}

// État à dessiner de chaque composant, et messages du panneau
function majEtats(force) {
  const { etats, morceaux } = calculerEtats(editeur.affichage, true);
  for (const [id, e] of etats) if (e.grillee) calcul.grillees.add(id);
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
    if (el) msgs.push(el.type === 'FUSIBLE' ? trad('Le fusible {id} a fondu : le remplacer dans sa bulle.', { id })
      : el.type === 'DEL' ? trad('La DEL {id} a grillé : la remplacer dans sa bulle.', { id })
      : trad('La lampe {id} a grillé : la remplacer dans sa bulle.', { id }));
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
  if (el.type === 'C') b.push({ texte: trad('Décharger'), titre: trad('Ramener la tension du condensateur à 0'), action: () => { m.decharger(el.id); majEtats(true); } });
  if (el.type === 'MOTEUR') {
    const bloque = calcul.bloques.has(el.id);
    b.push({ texte: bloque ? trad('Débloquer') : trad('Bloquer'), titre: bloque ? trad('Libérer l\'axe du moteur') : trad('Empêcher l\'axe de tourner (le courant augmente)'), action: () => {
      if (bloque) calcul.bloques.delete(el.id); else calcul.bloques.add(el.id);
      m.bloquer(el.id, !bloque); majEtats(true);
    } });
  }
  if ((el.type === 'LAMPE' || el.type === 'DEL' || el.type === 'FUSIBLE') && calcul.grillees.has(el.id)) {
    const neuf = { DEL: trad('une DEL neuve'), LAMPE: trad('une lampe neuve'), FUSIBLE: trad('un fusible neuf') }[el.type];
    b.push({ texte: trad('Remplacer'), titre: trad('Mettre {a}', { a: neuf }), remplacer: true, action: () => {
      calcul.grillees.delete(el.id); m.remplacer(el.id); majEtats(true);
    } });
  }
  return b;
}

function toutDecharger() { calcul.moteur.decharger(); majEtats(true); }

function basculerPause() {
  calcul.enPause = !calcul.enPause;
  const b = document.getElementById('btn-pause');
  b.textContent = calcul.enPause ? trad('▶ Reprendre') : trad('⏸ Pause');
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
  installerCircuit(centrer(r.circuit, GRILLE.x, GRILLE.y), garderHistorique, cle === 'vide' ? '' : p.titre);
  document.getElementById('sel-prereglage').value = cle;
  // circuit vide : adresse sans # (celle de la page nue). Le ?notion= d'un
  // lien (aide.js) s'en va : le circuit choisi ensuite le remplace.
  history.replaceState(null, '', location.pathname + (cle === 'vide' ? '' : '#p=' + cle));
  return true;
}

// Circuit lu (préréglage, collé, ouvert, lien) mis dans l'éditeur : les
// condensateurs repartent de leur charge au départ, rien n'est grillé
// Nom du circuit (ligne TITRE de la signature) : gardé par la page, hors de
// l'historique de l'éditeur (Ctrl+Z ne défait pas un changement de nom)
let titreCircuit = '';
function installerCircuit(circuit, garderHistorique, titre) {
  delete circuit.titre;
  delete circuit.vue;   // style d'affichage : appliqué par importerTexte
  calcul.repartir = true;
  calcul.grillees.clear();
  calcul.bloques.clear();
  titreCircuit = titre || '';
  editeur.charger(circuit, garderHistorique);
  majVerrou();
  majTitre();
}

// Circuit de l'éditeur, avec son nom, pour l'écrire
function circuitAExporter() { return Object.assign({}, editeur.circuit, { titre: titreCircuit, vue: editeur.affichage.vue }); }

// Nom changé dans le menu Exporter. Un circuit tout prêt renommé n'est plus
// présenté comme tel dans la liste : elle affiche son nouveau nom.
function changerTitre(t) {
  titreCircuit = titreValide(t);
  const s = document.getElementById('sel-prereglage');
  const p = PREREGLAGES[s.value];
  if (!p || p.titre !== titreCircuit) {
    s.value = '';
    if (s.value === '' && /^#p=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
  }
  majTitre(true);
}

// Liste des préréglages et champ Nom à jour
function majTitre(depuisChamp) {
  const perso = document.querySelector('#sel-prereglage option[value=""]');
  perso.textContent = titreCircuit || trad('Circuit sans nom');
  const champ = document.getElementById('champ-titre');
  if (!depuisChamp) champ.value = titreCircuit;
}

// Choix dans le panneau : annulable (Ctrl+Z ramène le circuit précédent)
function choisirPrereglage(cle) { chargerPrereglage(cle, true); }

function remplirPrereglages() {
  const s = document.getElementById('sel-prereglage');
  const perso = document.createElement('option');   // affiché pour un circuit collé, ouvert ou reçu par lien
  perso.value = ''; perso.textContent = trad('Circuit sans nom'); perso.hidden = true;
  s.appendChild(perso);
  for (const [cle, p] of Object.entries(PREREGLAGES)) {
    const o = document.createElement('option');
    o.value = cle; o.textContent = p.titre;
    s.appendChild(o);
  }
}

// #p=<préréglage> ou #c=<forme compacte> (PLAN §10.1)
function lireHash() {
  const m = /(?:^#|&)p=([\w-]+)/.exec(window.location.hash);
  return m && PREREGLAGES[m[1]] ? m[1] : PREREGLAGE_DEFAUT;
}

// Forme compacte du lien, ou null
function compacteDuHash(h) {
  const m = /(?:^|#|&)c=([^&]*)/.exec(h);
  if (!m) return null;
  try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
}


// ═══════════════════════════════════════════════════════════════════════
//  Import / export (PLAN §5.2) : la signature texte du circuit
// ═══════════════════════════════════════════════════════════════════════
// Texte exporté : signature lisible (avec la ligne TITRE)
function texteDuCircuit() { return ecrireCircuit(circuitAExporter()); }

// Lit un texte collé ou ouvert : signature lisible, forme compacte, ou lien
// entier (…#c=…). Tout ou rien : un texte invalide ne change rien.
// → liste des erreurs (vide si le circuit est chargé)
function importerTexte(texte) {
  let t = String(texte || '').trim();
  if (!t) return [trad('texte vide : coller une signature (elle commence par « CIRCUIT v1 ») ou un lien')];
  if (/#c=/.test(t) && !/\n/.test(t)) t = compacteDuHash(t.slice(t.indexOf('#'))) || '';
  const r = lireCircuit(t);
  if (!r.ok) return r.erreurs;
  const c = r.circuit;
  // Étendue du circuit : elle doit tenir dans la grille ; il est centré (un
  // circuit écrit à la main à partir de 0,0 ne reste pas dans le coin)
  const pts = [];
  for (const el of c.elements) for (const q of bornesDe(el)) pts.push(q);
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
  const L = pts.length ? Math.max(...xs) - Math.min(...xs) : 0, H = pts.length ? Math.max(...ys) - Math.min(...ys) : 0;
  if (L > GRILLE.x || H > GRILLE.y) return [trad('circuit trop grand pour la grille : {a} × {b} pas, au plus {c} × {d}', { a: L, b: H, c: GRILLE.x, d: GRILLE.y })];
  centrer(c, GRILLE.x, GRILLE.y);
  // Style d'affichage du fichier ou du lien (sans ligne VUE : schéma) ; un
  // circuit tout prêt garde, lui, le style choisi
  choisirVue(c.vue || 'schema');
  installerCircuit(c, true, c.titre);
  document.getElementById('sel-prereglage').value = '';
  history.replaceState(null, '', location.pathname + '#c=' + encodeURI(ecrireCircuit(circuitAExporter(), true)));
  return [];
}

// ── Fenêtre de texte (coller, ou copier quand le navigateur refuse) ──
function ouvrirDialogue(mode, texte, erreurs) {
  const d = document.getElementById('dialogue');
  const zone = document.getElementById('dialogue-texte');
  const copie = mode === 'copier';
  document.getElementById('dialogue-titre').textContent = copie ? trad('Copier le circuit') : trad('Coller un circuit');
  document.getElementById('dialogue-aide').textContent = copie
    ? trad('Le navigateur n\'a pas permis la copie : le texte est sélectionné, Ctrl+C le copie.')
    : trad('Coller une signature (elle commence par « CIRCUIT v1 ») ou un lien vers cette page, puis Charger.');
  zone.value = texte || '';
  zone.readOnly = copie;
  document.getElementById('dialogue-charger').hidden = copie;
  afficherErreurs(erreurs || []);
  d.hidden = false;
  zone.focus();
  if (copie) zone.select();
}

function fermerDialogue() { document.getElementById('dialogue').hidden = true; }

function afficherErreurs(erreurs) {
  const z = document.getElementById('dialogue-erreurs');
  z.innerHTML = '';
  const max = 6;
  for (const e of erreurs.slice(0, max)) { const l = document.createElement('div'); l.textContent = e; z.appendChild(l); }
  if (erreurs.length > max) { const l = document.createElement('div'); l.textContent = trad('… et {a} autre(s) erreur(s)', { a: erreurs.length - max }); z.appendChild(l); }
  z.hidden = erreurs.length === 0;
}

function chargerDialogue() {
  const erreurs = importerTexte(document.getElementById('dialogue-texte').value);
  if (erreurs.length) afficherErreurs(erreurs);
  else fermerDialogue();
}

// Bref « ✓ Copié » sur le bouton
function confirmer(bouton, texte) {
  const avant = bouton.dataset.texte || bouton.textContent;
  bouton.dataset.texte = avant;
  bouton.textContent = texte;
  clearTimeout(bouton._minuteur);
  bouton._minuteur = setTimeout(() => { bouton.textContent = avant; }, 1500);
}

// Copie dans le presse-papiers ; repli : texte sélectionné dans la fenêtre
// (sans réponse au bout d'une seconde — page sans le focus — : repli aussi)
function copierTexte(texte, bouton) {
  let fini = false;
  const repli = () => { if (!fini) { fini = true; ouvrirDialogue('copier', texte); } };
  if (!navigator.clipboard || !window.isSecureContext) { repli(); return; }
  setTimeout(repli, 1000);
  navigator.clipboard.writeText(texte).then(() => { if (!fini) { fini = true; confirmer(bouton, trad('✓ Copié')); } }, repli);
}

function copierSignature(bouton) { copierTexte(texteDuCircuit(), bouton); }

function copierLien(bouton) {
  const lien = window.location.href.split(/[?#]/)[0] + '#c=' + encodeURI(ecrireCircuit(circuitAExporter(), true));
  copierTexte(lien, bouton);
}

// ── Fichier .txt ──
function nomDeFichier() {
  const base = titreCircuit.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
  return 'circuit' + (base ? '-' + base : '') + '.txt';
}

// Chrome et Edge (ordinateur) : fenêtre « Enregistrer sous » du système, on
// choisit le dossier et le nom. Ailleurs (Firefox, Safari, tablettes) :
// téléchargement, dans le dossier réglé dans le navigateur.
function enregistrerFichier() {
  const texte = texteDuCircuit();
  if (window.showSaveFilePicker) {
    window.showSaveFilePicker({
      suggestedName: nomDeFichier(),
      types: [{ description: trad('Circuit (texte)'), accept: { 'text/plain': ['.txt'] } }]
    }).then(async fichier => {
      const flux = await fichier.createWritable();
      await flux.write(texte);
      await flux.close();
    }).catch(e => { if (e && e.name !== 'AbortError') telecharger(texte); });   // Annuler : rien
    return;
  }
  telecharger(texte);
}

function telecharger(texte) {
  const blob = new Blob([texte], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nomDeFichier();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Fichier choisi ou déposé sur le schéma ; en cas d'erreur, le texte est
// montré dans la fenêtre Coller avec les erreurs, pour le corriger
function ouvrirFichier(fichier) {
  if (!fichier) return;
  if (fichier.size > 100000) { ouvrirDialogue('coller', '', [trad('fichier « {a} » trop gros pour un circuit', { a: fichier.name })]); return; }
  fichier.text().then(texte => {
    const erreurs = importerTexte(texte);
    if (erreurs.length) ouvrirDialogue('coller', texte, [trad('fichier « {a} » :', { a: fichier.name })].concat(erreurs));
  });
}

// ── Menus Importer et Exporter ──
let menuOuvert = null;
function basculerMenu(nom) {
  const autre = menuOuvert;
  fermerMenu();
  if (autre === nom) return;
  document.getElementById('menu-' + nom).hidden = false;
  document.getElementById('btn-' + nom).setAttribute('aria-expanded', 'true');
  document.getElementById('btn-' + nom).classList.add('active');
  menuOuvert = nom;
  document.querySelector('#menu-' + nom + ' [role=menuitem]').focus({ preventScroll: true });
}

function fermerMenu() {
  if (!menuOuvert) return;
  document.getElementById('menu-' + menuOuvert).hidden = true;
  const b = document.getElementById('btn-' + menuOuvert);
  b.setAttribute('aria-expanded', 'false');
  b.classList.remove('active');
  menuOuvert = null;
}

function choisirMenu(action) { fermerMenu(); action(); }

// ── Verrou ──
function basculerVerrou() {
  editeur.verrouiller(!editeur.verrou);
  majVerrou();
}

function majVerrou() {
  const b = document.getElementById('btn-verrou');
  b.textContent = editeur.verrou ? trad('🔓 Déverrouiller') : trad('🔒 Verrouiller');
  b.classList.toggle('active', editeur.verrou);
  b.title = editeur.verrou ? trad('Rendre le circuit modifiable') : trad('Empêcher de modifier le circuit (interrupteurs et réglages restent possibles)');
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
  if (quoi === 'sens' || quoi === 'tensions') majEtats(true);
  if (quoi === 'tensions') document.getElementById('options-tensions').hidden = !editeur.affichage.tensions;
  document.getElementById('btn-' + quoi).classList.toggle('active', editeur.affichage[quoi]);
  editeur.demanderDessin();
}

// Style d'affichage : schéma normalisé ou montage (composants dessinés
// comme sur la paillasse) ; enregistré dans le texte exporté (ligne VUE)
function choisirVue(vue) {
  editeur.affichage.vue = vue;
  document.getElementById('btn-vue-schema').classList.toggle('active', vue === 'schema');
  document.getElementById('btn-vue-montage').classList.toggle('active', vue === 'montage');
  editeur.demanderDessin();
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
  // Lien vers un circuit (#c=…) : chargé à la place du préréglage (lu
  // avant que le préréglage ne réécrive l'adresse)
  const compacte = compacteDuHash(window.location.hash);
  chargerPrereglage(lireHash(), false);
  if (compacte !== null) {
    const erreurs = importerTexte(compacte);
    if (erreurs.length) ouvrirDialogue('coller', compacte, [trad('lien illisible :')].concat(erreurs));
    else { editeur.historique = []; editeur.futur = []; }
  }

  // Fichier .txt choisi, ou déposé sur le schéma
  const choix = document.getElementById('fichier');
  choix.addEventListener('change', () => { ouvrirFichier(choix.files[0]); choix.value = ''; });
  const zone = document.getElementById('zone-schema');
  zone.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  zone.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); ouvrirFichier(e.dataTransfer.files[0]); } });
  document.getElementById('dialogue').addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fermerDialogue(); } });
  document.getElementById('dialogue').addEventListener('pointerdown', e => { if (e.target.id === 'dialogue') fermerDialogue(); });
  const champTitre = document.getElementById('champ-titre');
  champTitre.maxLength = SIGNATURE.TITRE_MAX;
  champTitre.addEventListener('input', () => changerTitre(champTitre.value));
  champTitre.addEventListener('keydown', e => { if (e.key === 'Enter') fermerMenu(); });

  // Menus : fermés par un clic ailleurs ou par Échap ; flèches haut / bas
  document.addEventListener('pointerdown', e => { if (menuOuvert && !e.target.closest('.menu-conteneur')) fermerMenu(); });
  document.addEventListener('keydown', e => {
    if (!menuOuvert) return;
    if (e.key === 'Escape') { const b = document.getElementById('btn-' + menuOuvert); fermerMenu(); b.focus(); e.stopPropagation(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...document.querySelectorAll('#menu-' + menuOuvert + ' [role=menuitem]')];
      const i = items.indexOf(document.activeElement);
      items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
      e.preventDefault();
    }
  }, true);
  document.getElementById('dialogue-texte').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) chargerDialogue(); });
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

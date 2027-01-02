// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  aide.js — Fenêtre d'aide commune à toutes les pages (dossier aide/)
//
//  Remplace l'ancien bandeau « Informations » du bas du panneau. La page
//  garde son propre contenu (js/aide-contenu.js) et le donne à Aide.init :
//
//    Aide.init({
//      titre: 'Circuits électriques',
//      pause: { enPause: () => …, basculer: () => … },   // facultatif
//      onglet: () => 'corde',                            // facultatif
//      ouvrirOnglet: o => setMainTab(o),   // avec onglet(), si des notions en portent
//      notions:   [{ id, idEn, titre, niveaux: ['seconde'…], resume,
//                    parametres: [texte…], reglages: [texte…], note,
//                    sections: [titre de section…], illustrer(),
//                    panneauEnHaut: true,   // facultatif : ne pas défiler
//                                           // jusqu'à la section dépliée
//                    famille: 'Les cycles',  // facultatif : titre écrit au-dessus
//                                           // des notions voisines de même famille
//                    onglets: ['corde'] }],
//      rubriques: [{ id, titre, motsCles, html, onglets: ['son', 'corde'],
//                    image: 'images/aide/x.webp' }]  // facultatif, voir captures.py ;
//                    // {onglet} dans le nom : une image par onglet ;
//                    // liste d'images : une par partie du texte, séparées par <hr>
//    });
//
//  Pages à onglets : une aide PAR ONGLET. La page dit quel onglet est
//  affiché (onglet()) ; une notion ou une rubrique qui porte une liste
//  onglets n'apparaît que dans ces onglets (sans liste : dans tous). Le
//  titre peut être une fonction de l'onglet. La pause (pause.enPause,
//  pause.basculer) vise la simulation de l'onglet affiché.
//
//  Lien direct vers une notion : ?notion=<id>, ou ?topic=<idEn> sur la page
//  anglaise (les deux noms sont compris partout). La page s'ouvre avec la
//  notion déjà réglée. Ces liens sont partagés par les profs : NE JAMAIS
//  CHANGER un id ni un idEn déjà en ligne.
//
//  Fiche d'une notion (destinée d'abord aux profs) : titre de la notion
//  dans les mots du programme, badge(s) de niveau, paramètre(s) pour
//  lesquels la fiche a été pensée, mise en place, bouton Illustrer. Ni
//  conclusion physique ni déroulé : seulement le réglage.
//
//  Index : « Explorer une notion » toujours en tête, puis les rubriques du
//  mode d'emploi. Recherche sans accents ni majuscules, mots surlignés.
//  Fenêtre ouverte : le reste de la page est inerte (attribut inert) et
//  aucune touche, aucun geste n'atteint la simulation (écouteurs posés en
//  capture sur window, qui passent avant tous ceux de la page) ; la
//  simulation est mise en pause et repart à la fermeture.
//
//  Chargé après les scripts de la page et avant sections-repliables.js.
// ═══════════════════════════════════════════════════════════════════════

const Aide = (function () {
  'use strict';

  // Traduction (i18n/i18n.js) ; page sans version traduite : le texte tel quel
  const T = typeof trad === 'function' ? trad
    : (s, valeurs) => s.replace(/\{(\w+)\}/g, (tout, nom) => valeurs && nom in valeurs ? valeurs[nom] : tout);

  let cfg = null;
  let fond, liste, contenu, champ;
  let ouvert = false;
  let pauseParAide = false;      // vrai si c'est l'aide qui a mis la simulation en pause
  let focusAvant = null;         // élément qui avait le focus avant l'ouverture
  let inertes = [];              // éléments rendus inertes à l'ouverture
  let entrees = [];              // tout ce qui peut s'afficher à droite
  let selection = null;          // id de l'entrée affichée
  let onglet;                    // onglet pour lequel les entrées sont prêtes (undefined : pas encore)
  let notionsVues = [];          // notions de l'onglet affiché
  let titreEl;                   // titre de la fenêtre (suit l'onglet)
  let mots = [];                 // mots recherchés (normalisés)

  const APERCU = 'explorer';
  const NIVEAUX = { seconde: 'Seconde', premiere: 'Première', terminale: 'Terminale', cpge: 'CPGE' };     // id de la page d'accueil « Explorer une notion »


  // ═════════════════════════════════════════════════════════════════════
  //  Outils
  // ═════════════════════════════════════════════════════════════════════
  // Texte comparable : sans accents, en minuscules
  function normaliser(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function el(tag, classe, texte) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }

  function texteDe(html) {
    const d = document.createElement('div');
    d.innerHTML = html;
    return d.textContent;
  }

  // Surligne les mots recherchés dans les textes d'un élément
  function surligner(racine) {
    if (!mots.length) return;
    const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
    const noeuds = [];
    while (parcours.nextNode()) noeuds.push(parcours.currentNode);
    for (const n of noeuds) {
      if (n.parentNode.closest('button')) continue;   // pas dans le bouton Illustrer
      const t = n.nodeValue;
      // texte normalisé et, pour chaque caractère, sa place dans l'original
      let norm = '';
      const place = [];
      for (let i = 0; i < t.length; i++) {
        for (const c of normaliser(t[i])) { norm += c; place.push(i); }
      }
      const plages = [];
      for (const m of mots) {
        for (let p = norm.indexOf(m); p >= 0; p = norm.indexOf(m, p + m.length)) {
          plages.push([place[p], place[p + m.length - 1] + 1]);
        }
      }
      if (!plages.length) continue;
      plages.sort((a, b) => a[0] - b[0]);
      const frag = document.createDocumentFragment();
      let fin = 0;
      for (const [a, b] of plages) {
        if (a < fin) continue;   // chevauchement : la première plage suffit
        if (a > fin) frag.appendChild(document.createTextNode(t.slice(fin, a)));
        frag.appendChild(el('mark', 'aide-mark', t.slice(a, b)));
        fin = b;
      }
      if (fin < t.length) frag.appendChild(document.createTextNode(t.slice(fin)));
      n.parentNode.replaceChild(frag, n);
    }
  }


  // ═════════════════════════════════════════════════════════════════════
  //  Construction de la fenêtre
  // ═════════════════════════════════════════════════════════════════════
  function construire() {
    fond = el('div', 'aide-fond');
    fond.hidden = true;
    const fenetre = el('div', 'aide-fenetre');
    fenetre.setAttribute('role', 'dialog');
    fenetre.tabIndex = -1;
    fenetre.setAttribute('aria-modal', 'true');
    fenetre.setAttribute('aria-labelledby', 'aide-titre');

    const entete = el('div', 'aide-entete');
    const titre = el('div', 'aide-titre', T('Aide'));
    titre.id = 'aide-titre';
    titreEl = titre;
    const fermer = el('button', 'aide-fermer', '✕');
    fermer.type = 'button';
    fermer.title = T('Fermer l\'aide (Échap)');
    fermer.setAttribute('aria-label', T('Fermer l\'aide'));
    fermer.addEventListener('click', fermerAide);
    entete.append(titre, fermer);

    const corps = el('div', 'aide-corps');
    const index = el('nav', 'aide-index');
    index.setAttribute('aria-label', T('Sommaire de l\'aide'));
    const recherche = el('div', 'aide-recherche');
    champ = el('input', 'aide-champ');
    champ.type = 'search';
    champ.placeholder = T('Rechercher…');
    champ.setAttribute('aria-label', T('Rechercher dans l\'aide'));
    champ.spellcheck = false;
    champ.autocomplete = 'off';
    champ.addEventListener('input', rechercher);
    recherche.appendChild(champ);
    liste = el('div', 'aide-liste');
    index.append(recherche, liste);

    contenu = el('article', 'aide-contenu');
    contenu.tabIndex = -1;
    contenu.setAttribute('aria-live', 'polite');

    corps.append(index, contenu);
    fenetre.append(entete, corps);
    fond.appendChild(fenetre);
    document.body.appendChild(fond);
    new ResizeObserver(() => requestAnimationFrame(habiller)).observe(contenu);   // fenêtre redimensionnée

    // Clic sur le fond assombri (hors de la fenêtre) : fermeture
    fond.addEventListener('click', e => { if (e.target === fond) fermerAide(); });
  }

  // Entrées affichables : aperçu des notions, notions, rubriques
  function preparerEntrees() {
    const dansOnglet = x => !x.onglets || !onglet || x.onglets.includes(onglet);
    const notions = notionsVues = (cfg.notions || []).filter(dansOnglet);
    entrees = [];
    if (notions.length) {
      entrees.push({
        id: APERCU, type: 'apercu', groupe: T('Explorer une notion'), titre: T('Explorer une notion'),
        texte: normaliser(T('Explorer une notion') + ' ' + notions.map(n => n.titre).join(' '))
      });
      for (const n of notions) {
        entrees.push({
          id: 'notion-' + n.id, type: 'notion', groupe: T('Explorer une notion'), titre: n.titre, notion: n,
          texte: normaliser([n.titre, n.famille || '', n.resume || '', (n.parametres || []).join(' '), (n.reglages || []).join(' '),
                             (n.niveaux || []).map(v => NIVEAUX[v] || v).join(' '), n.motsCles || ''].join(' '))
        });
      }
    }
    for (const r of (cfg.rubriques || []).filter(dansOnglet)) {
      entrees.push({
        id: r.id, type: 'rubrique', groupe: T('Mode d\'emploi'), titre: r.titre, rubrique: r,
        texte: normaliser([r.titre, r.motsCles || '', texteDe(r.html)].join(' '))
      });
    }
  }


  // ═════════════════════════════════════════════════════════════════════
  //  Index (sommaire ou résultats de recherche)
  // ═════════════════════════════════════════════════════════════════════
  function bouton(entree, classe) {
    const b = el('button', 'aide-item ' + (classe || ''), entree.titre);
    b.type = 'button';
    b.dataset.id = entree.id;
    b.addEventListener('click', () => afficher(entree.id));
    return b;
  }

  function dessinerSommaire() {
    liste.innerHTML = '';
    let groupe = null, famille = null;
    for (const e of entrees) {
      if (e.type === 'apercu') { liste.appendChild(bouton(e, 'aide-item-groupe')); groupe = e.groupe; continue; }
      if (e.groupe !== groupe) {
        groupe = e.groupe;
        liste.appendChild(el('div', 'aide-groupe-titre', groupe));
      }
      const f = e.notion && e.notion.famille;
      if (f && f !== famille) liste.appendChild(el('div', 'aide-famille', f));
      famille = f;
      liste.appendChild(bouton(e, 'aide-item-sous'));   // décalé sous le titre de son groupe
    }
    marquerSelection();
  }

  function rechercher() {
    mots = normaliser(champ.value).split(/[^a-z0-9]+/).filter(m => m.length >= 2);
    if (!mots.length) {
      mots = [];
      dessinerSommaire();
      if (selection) afficher(selection, true);
      return;
    }
    // Toutes les entrées qui contiennent tous les mots ; titres d'abord
    const trouvees = entrees.filter(e => e.type !== 'apercu' && mots.every(m => e.texte.includes(m)));
    trouvees.sort((a, b) => {
      const ta = mots.every(m => normaliser(a.titre).includes(m)) ? 0 : 1;
      const tb = mots.every(m => normaliser(b.titre).includes(m)) ? 0 : 1;
      return ta - tb;
    });
    liste.innerHTML = '';
    liste.appendChild(el('div', 'aide-groupe', !trouvees.length ? T('Aucun résultat')
      : trouvees.length > 1 ? T('{n} résultats', { n: trouvees.length }) : T('1 résultat')));
    for (const e of trouvees) {
      const b = bouton(e);
      b.appendChild(el('span', 'aide-item-ou', e.groupe));
      liste.appendChild(b);
    }
    if (trouvees.length) afficher(trouvees[0].id, true);
    else { contenu.innerHTML = ''; contenu.appendChild(el('p', 'aide-vide', T('Aucune rubrique ne contient « {mots} ».', { mots: champ.value.trim() }))); selection = null; marquerSelection(); }
  }

  function marquerSelection() {
    for (const b of liste.querySelectorAll('.aide-item')) {
      const actif = b.dataset.id === selection;
      b.classList.toggle('actif', actif);
      if (actif) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    }
  }


  // ═════════════════════════════════════════════════════════════════════
  //  Contenu (zone de droite)
  // ═════════════════════════════════════════════════════════════════════
  function afficher(id, sansFocus) {
    const e = entrees.find(x => x.id === id);
    if (!e) return;
    selection = id;
    contenu.innerHTML = '';
    contenu.scrollTop = 0;
    if (e.type === 'apercu') dessinerApercu();
    else if (e.type === 'notion') dessinerNotion(e.notion);
    else {
      contenu.appendChild(el('h2', 'aide-h2', e.titre));
      // Plusieurs images : chacune illustre une partie du texte (séparées par <hr>)
      const images = [].concat(e.rubrique.image || []);
      const parties = images.length > 1 ? e.rubrique.html.split('<hr>') : [e.rubrique.html];
      parties.forEach((html, i) => {
        const d = el('div', 'aide-texte');
        // Espaces insécables : ni guillemet ni deux-points seul au bord d'une ligne
        d.innerHTML = html.replace(/« /g, '«\u00a0').replace(/ (»|:)/g, '\u00a0$1');
        contenu.appendChild(images[i] ? illustration(images[i], d) : d);
      });
    }
    surligner(contenu);
    habiller();
    marquerSelection();
    const b = liste.querySelector('.aide-item.actif');
    if (b) b.scrollIntoView({ block: 'nearest' });
    if (!sansFocus) { /* focus laissé sur l'index : les flèches continuent d'y naviguer */ }
  }

  // Images déjà demandées (adresse → <img>), réutilisées d'une rubrique à
  // l'autre. Chargées dès l'ouverture de l'aide : la mise en page dépend de
  // leur largeur, il faut la connaître avant d'afficher la rubrique.
  const imagesPretes = new Map();
  function chargerImage(image) {
    const adresse = image.replace('{onglet}', onglet);
    let img = imagesPretes.get(adresse);
    if (!img) {
      img = el('img', 'aide-image');
      img.alt = '';                       // le texte dit tout ce que montre l'image
      img.decoding = 'sync';              // peinte en même temps que son texte
      img.addEventListener('error', () => imagesPretes.delete(adresse));
      img.srcset = adresse + ' 2x';       // double définition, affichée à sa taille réelle
      imagesPretes.set(adresse, img);
    }
    return img;
  }
  function prechargerImages() {
    for (const e of entrees) if (e.rubrique) [].concat(e.rubrique.image || []).forEach(chargerImage);
  }

  // Texte plus long que l'image à sa gauche : les lignes suivantes passent
  // dessous et prennent toute la largeur (classe habille). Texte plus court :
  // il reste visible quand on descend le long d'une image haute.
  function habiller() {
    for (const b of contenu.querySelectorAll('.aide-illustree:not(.sans-image)')) {
      b.classList.remove('habille');
      const img = b.querySelector('.aide-image'), texte = b.querySelector('.aide-texte');
      const i = img.getBoundingClientRect(), t = texte.getBoundingClientRect();
      b.classList.toggle('habille', i.width > 0 && t.left >= i.right && t.height > i.height + 10);
    }
  }

  // Rubrique illustrée : capture fléchée (aide/captures.py) et son texte.
  // Les lignes <p data-fleche="n"> portent le numéro de leur flèche. L'image
  // se met à gauche du texte, ou au-dessus si elle est nettement plus large que
  // haute (mêmes seuils dans captures.py, qui limite la taille).
  function illustration(image, texte) {
    const bloc = el('div', 'aide-illustree');
    const img = chargerImage(image);
    bloc.appendChild(img);
    bloc.appendChild(texte);
    const placer = () => {
      bloc.classList.remove('en-attente');
      bloc.classList.toggle('large', img.naturalWidth > 420 && img.naturalWidth >= 1.35 * img.naturalHeight);
      habiller();
    };
    if (img.complete && img.naturalWidth) placer();
    else {
      // Pas encore chargée : rien n'est montré tant que la mise en page n'est
      // pas connue (une seconde au plus, si la connexion est lente)
      bloc.classList.add('en-attente');
      img.addEventListener('load', placer, { once: true });
      // Image absente : le texte reste seul, sans numéros
      img.addEventListener('error', () => { img.remove(); bloc.classList.remove('en-attente'); bloc.classList.add('sans-image'); }, { once: true });
      setTimeout(() => bloc.classList.remove('en-attente'), 1000);
    }
    return bloc;
  }

  // Badges de niveau, aux couleurs de la page d'accueil
  function badges(n) {
    const b = el('span', 'aide-badges');
    for (const v of n.niveaux || []) b.appendChild(el('span', 'aide-badge aide-badge-' + v, NIVEAUX[v] || v));
    return b;
  }

  function dessinerApercu() {
    contenu.appendChild(el('h2', 'aide-h2', T('Explorer une notion')));
    contenu.appendChild(el('p', 'aide-intro',
      T('Chaque notion règle la simulation en un clic pour l\'illustrer en classe.')
      + ' ' + T('Pour partager une notion, copier le lien : il ouvre directement la page avec les bons réglages.')));
    let grille = null, famille = null;      // une grille par famille de notions
    for (const n of notionsVues) {
      if (!grille || n.famille !== famille) {
        famille = n.famille;
        if (famille) contenu.appendChild(el('h3', 'aide-h3-famille', famille));
        grille = contenu.appendChild(el('div', 'aide-cartes'));
      }
      // La carte n'est pas cliquable elle-même : seuls ses boutons agissent
      const c = el('div', 'aide-carte');
      c.appendChild(el('span', 'aide-carte-titre', n.titre));
      if ((n.niveaux || []).length) c.appendChild(badges(n));
      if (n.resume) c.appendChild(el('span', 'aide-carte-texte', n.resume));
      const actions = el('div', 'aide-carte-actions');
      const ill = el('button', 'aide-carte-illustrer', T('▶ Illustrer'));
      ill.type = 'button';
      ill.title = T('Régler la simulation pour cette notion');
      ill.addEventListener('click', () => illustrer(n));
      const det = el('button', 'aide-carte-details', T('Détails'));
      det.type = 'button';
      det.title = T('Voir la fiche de la notion');
      det.addEventListener('click', () => afficher('notion-' + n.id));
      actions.appendChild(ill);
      actions.appendChild(det);
      actions.appendChild(boutonLien(n));
      c.appendChild(actions);
      grille.appendChild(c);
    }
  }

  function liste_(titre, items, classe) {
    if (!items || !items.length) return;
    contenu.appendChild(el('div', 'aide-sous-titre', titre));
    const ul = el('ul', classe);
    for (const r of items) ul.appendChild(el('li', '', r));
    contenu.appendChild(ul);
  }

  function dessinerNotion(n) {
    contenu.appendChild(el('h2', 'aide-h2 aide-h2-notion', n.titre));
    if ((n.niveaux || []).length) contenu.appendChild(badges(n));
    if (n.parametres && n.parametres.length) {
      const p = el('div', 'aide-parametres');
      p.appendChild(el('div', 'aide-sous-titre', n.parametres.length > 1 ? T('Paramètres à faire varier') : T('Paramètre à faire varier')));
      const ul = el('ul', '');
      for (const r of n.parametres) ul.appendChild(el('li', '', r));
      p.appendChild(ul);
      contenu.appendChild(p);
    }
    liste_(T('Mise en place'), n.reglages, 'aide-reglages');
    const b = el('button', 'aide-illustrer', T('▶ Illustrer dans la simulation'));
    b.type = 'button';
    b.addEventListener('click', () => illustrer(n));
    const actions = el('div', 'aide-actions');
    actions.append(b, boutonLien(n));
    contenu.appendChild(actions);
    if (n.note) contenu.appendChild(el('p', 'aide-note', n.note));
  }

  // Met la simulation en place, ferme l'aide, déplie les sections utiles
  function illustrer(n) {
    const parLien = notionDuLien();      // lu avant : la page peut réécrire son adresse
    fermerAide();
    try { n.illustrer(); } catch (err) { console.error('Aide : notion « ' + n.titre + ' »', err); }
    deplierSections(n.sections || [], true, n.panneauEnHaut);
    // Page ouverte par un lien : l'adresse suit la notion affichée
    if (parLien) history.replaceState(null, '', adresseNotion(n));
  }


  // ═════════════════════════════════════════════════════════════════════
  //  Liens vers une notion (?notion=…, ?topic=… en anglais)
  // ═════════════════════════════════════════════════════════════════════
  const LANGUE = typeof I18n !== 'undefined' ? I18n.langue : 'fr';

  // Notion nommée dans la partie ?… d'une adresse (celle de la page par défaut)
  function notionDuLien(recherche = location.search) {
    const p = new URLSearchParams(recherche);
    const nom = p.get('notion') || p.get('topic');
    return nom && (cfg.notions || []).find(n => n.id === nom || n.idEn === nom);
  }

  // Écrit la notion dans l'adresse u ; l'onglet demandé n'a plus lieu d'être
  function ecrireNotion(u, n, langue) {
    for (const k of ['notion', 'topic', 'tab']) u.searchParams.delete(k);
    if (langue === 'en' && n.idEn) u.searchParams.set('topic', n.idEn);
    else u.searchParams.set('notion', n.id);
    u.hash = '';
  }
  function adresseNotion(n) {
    const u = new URL(location.href);
    ecrireNotion(u, n, LANGUE);
    return u.href;
  }

  // Bouton de langue (i18n/i18n.js) : même notion sur l'autre page
  function traduireLien(u, langue) {
    const n = cfg && notionDuLien(u.search);
    if (n) ecrireNotion(u, n, langue);
  }

  function boutonLien(n) {
    const u = new URL(location.href);
    u.search = '';
    ecrireNotion(u, n, LANGUE);
    if (u.protocol !== 'file:') u.pathname = u.pathname.replace(/index\.html$/, '');
    const lien = u.href;
    const b = el('button', 'aide-lien', T('Copier le lien'));
    b.type = 'button';
    b.title = T('Copier l\'adresse qui ouvre la page avec cette notion déjà réglée');
    // Copie refusée par le navigateur : l'adresse s'affiche, prête à copier
    const repli = () => {
      const c = el('input', 'aide-lien-adresse');
      c.readOnly = true;
      c.value = lien;
      c.setAttribute('aria-label', T('Lien de la notion'));
      b.replaceWith(c);
      c.focus();
      c.select();
    };
    b.addEventListener('click', () => {
      if (!navigator.clipboard || !window.isSecureContext) { repli(); return; }
      navigator.clipboard.writeText(lien).then(() => {
        b.textContent = T('✓ Lien copié');
        setTimeout(() => { b.textContent = T('Copier le lien'); }, 2000);
      }, repli);
    });
    return b;
  }

  // Page ouverte par un lien : la notion est réglée une fois la page prête
  // (après son init(), et deux images pour que les tailles soient connues).
  // D'ici là elle est masquée : classe notion-attendue, posée dans son <head>.
  function suivreLien() {
    const n = notionDuLien(typeof I18n !== 'undefined' ? I18n.recherche : location.search);
    const montrer = () => document.documentElement.classList.remove('notion-attendue');
    if (!n) { montrer(); return false; }
    const deuxImages = f => requestAnimationFrame(() => requestAnimationFrame(f));
    const regler = () => deuxImages(() => {
      const o = n.onglets && n.onglets[0];
      if (!o || cfg.onglet() === o) { finir(); return; }
      cfg.ouvrirOnglet(o);
      deuxImages(finir);
    });
    const finir = () => {
      illustrer(n);
      // Remise dans l'adresse, que la page a pu réécrire selon son onglet :
      // un rechargement ou le bouton de langue gardent la notion
      history.replaceState(null, '', adresseNotion(n));
      deuxImages(montrer);      // une fois la scène redessinée
    };
    if (document.readyState !== 'loading') regler();
    else window.addEventListener('DOMContentLoaded', regler);
    return true;
  }


  // ═════════════════════════════════════════════════════════════════════
  //  Sections repliables du panneau
  // ═════════════════════════════════════════════════════════════════════
  // Déplie les sections dont le titre est donné (et plie les autres si
  // plierAutres), puis fait défiler le panneau jusqu'à la première. Passe
  // par le bouton chevron de sections-repliables.js : l'événement
  // sectionrepliee est émis comme pour un clic de l'utilisateur.
  function deplierSections(titres, plierAutres, enHaut) {
    const voulus = titres.map(normaliser);
    let premiere = null;
    document.querySelectorAll('#panel-body .section-title[data-repliable]').forEach(t => {
      const btn = t.querySelector('.section-toggle');
      // Sections affichées seulement : un autre onglet, ou une autre
      // représentation, peut avoir des sections de même titre
      if (!btn || !t.getClientRects().length) return;
      const veut = voulus.includes(normaliser(t.textContent.trim()));
      const deplie = btn.getAttribute('aria-expanded') === 'true';
      if (veut !== deplie && (veut || plierAutres)) btn.click();
      if (veut && !premiere) premiere = t.closest('.panel-section') || t;
    });
    if (enHaut) document.getElementById('panel-body').scrollTop = 0;
    else if (premiere) premiere.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }


  // ═════════════════════════════════════════════════════════════════════
  //  Ouverture, fermeture, isolement de la page
  // ═════════════════════════════════════════════════════════════════════
  function ouvrirAide(id) {
    if (ouvert) { if (id) afficher(id); return; }
    ouvert = true;
    retirerInvitation();
    // Onglet affiché : entrées et titre de cet onglet
    const o = cfg.onglet ? cfg.onglet() : null;
    if (o !== onglet) { onglet = o; preparerEntrees(); selection = null; }
    const t = typeof cfg.titre === 'function' ? cfg.titre(onglet) : cfg.titre;
    titreEl.textContent = T('Aide') + (t ? ' — ' + t : '');
    focusAvant = document.activeElement;
    // Le reste de la page devient inerte : ni clic, ni focus, ni Tab
    inertes = [...document.body.children].filter(e => e !== fond && !e.inert && e.tagName !== 'SCRIPT');
    for (const e of inertes) e.inert = true;
    // Pause de la simulation (reprise à la fermeture)
    pauseParAide = false;
    if (cfg.pause && !cfg.pause.enPause()) { cfg.pause.basculer(); pauseParAide = true; }
    fond.hidden = false;
    champ.value = '';
    mots = [];
    dessinerSommaire();
    prechargerImages();
    const voulu = [id, selection].find(x => x && entrees.some(e => e.id === x));
    afficher(voulu || entrees[0].id, true);
    // Prêt à chercher à l'ordinateur. Au doigt, le champ ferait surgir le clavier du
    // téléphone sans qu'on l'ait touché : c'est la fenêtre qui reçoit le focus.
    const souris = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    (souris ? champ : fond.firstElementChild).focus({ preventScroll: true });
  }

  function fermerAide() {
    if (!ouvert) return;
    ouvert = false;
    fond.hidden = true;
    for (const e of inertes) e.inert = false;
    inertes = [];
    if (pauseParAide && cfg.pause && cfg.pause.enPause()) cfg.pause.basculer();
    pauseParAide = false;
    if (focusAvant && focusAvant.focus && document.contains(focusAvant)) focusAvant.focus({ preventScroll: true });
  }

  // Touches pendant que l'aide est ouverte : elles ne vont jamais à la page
  function touche(e) {
    if (!ouvert) return;
    e.stopImmediatePropagation();
    if (e.type !== 'keydown') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (champ.value && document.activeElement === champ) { champ.value = ''; rechercher(); }
      else fermerAide();
      return;
    }
    // Flèches haut / bas : parcourir l'index (depuis la recherche ou l'index)
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (document.activeElement === champ || liste.contains(document.activeElement))) {
      e.preventDefault();
      const items = [...liste.querySelectorAll('.aide-item')];
      if (!items.length) return;
      let i = items.indexOf(document.activeElement);
      if (i < 0) i = items.findIndex(b => b.dataset.id === selection);
      if (document.activeElement === champ) i = e.key === 'ArrowDown' ? Math.max(0, i) : items.length - 1;
      else i = (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length;
      items[i].focus();
      afficher(items[i].dataset.id, true);
      return;
    }
    // Entrée dans la recherche : aller au premier résultat
    if (e.key === 'Enter' && document.activeElement === champ) {
      e.preventDefault();
      const b = liste.querySelector('.aide-item.actif') || liste.querySelector('.aide-item');
      if (b) b.focus();
    }
  }

  // Gestes de souris, molette, glisser-déposer : arrêtés avant la page
  function geste(e) {
    if (!ouvert) return;
    e.stopImmediatePropagation();
    if (e.type === 'dragover' || e.type === 'drop') e.preventDefault();   // pas d'ouverture du fichier par le navigateur
  }

  function installerIsolement() {
    for (const t of ['keydown', 'keyup', 'keypress']) window.addEventListener(t, touche, true);
    for (const t of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mouseup', 'contextmenu', 'wheel', 'dragover', 'drop', 'touchstart', 'touchmove']) {
      window.addEventListener(t, geste, { capture: true, passive: false });
    }
  }


  // ═════════════════════════════════════════════════════════════════════
  //  Invitation à ouvrir l'aide (première visite de la page)
  // ═════════════════════════════════════════════════════════════════════
  // Cadre posé entre le corps du panneau et la barre du bas, avec une flèche
  // vers le bouton Aide : il ne recouvre aucune commande. Il part au
  // premier clic, n'importe où sur la page. Le navigateur retient qu'il a été
  // montré : une seule fois par page, quel que soit l'onglet.
  let invitation = null;
  let suiviPied = null;          // recale la flèche quand la barre change de largeur

  function inviter() {
    const pied = document.querySelector('.panel-pied');
    if (!pied) return;
    const cle = 'aide-invitation:' + location.pathname.replace(/index\.html$/, '');
    try {
      if (localStorage.getItem(cle)) return;
      localStorage.setItem(cle, '1');
    } catch (e) { return; }   // stockage refusé : ne pas insister à chaque visite
    invitation = el('div', 'aide-invitation');
    const cadre = el('div', 'aide-invitation-cadre');
    const p = el('p', '');
    p.append(el('strong', '', T('Des difficultés avec le paramétrage de la simulation\u00a0?')),
             ' ' + T('Allez voir la nouvelle rubrique d\'aide.'));
    const croix = el('button', 'aide-invitation-fermer', '✕');
    croix.type = 'button';
    croix.title = T('Fermer ce message');
    croix.setAttribute('aria-label', T('Fermer ce message'));
    cadre.append(p, croix);
    const fleche = el('div', 'aide-invitation-fleche');
    invitation.append(cadre, fleche);
    pied.before(invitation);
    // Flèche à l'aplomb du bouton Aide, dont la place dépend de la page
    // (bouton de langue ou non) et de la largeur du panneau
    const viser = () => {
      const b = pied.querySelector('.panel-pied-aide').getBoundingClientRect();
      fleche.style.left = b.left + b.width / 2 - cadre.getBoundingClientRect().left + 'px';
    };
    viser();
    suiviPied = new ResizeObserver(viser);
    suiviPied.observe(pied);
    // Au relâchement, pas à l'appui : le panneau change de hauteur, le bouton
    // visé ne doit pas bouger pendant le clic. pointerup couvre les glissers,
    // qui ne finissent pas toujours par un clic.
    window.addEventListener('click', retirerInvitation, true);
    window.addEventListener('pointerup', finGeste, true);
    window.addEventListener('pointercancel', finGeste, true);
  }

  function finGeste() { setTimeout(retirerInvitation, 100); }

  function retirerInvitation() {
    if (!invitation) return;
    suiviPied.disconnect();
    invitation.remove();
    invitation = null;
    window.removeEventListener('click', retirerInvitation, true);
    window.removeEventListener('pointerup', finGeste, true);
    window.removeEventListener('pointercancel', finGeste, true);
  }


  // ═════════════════════════════════════════════════════════════════════
  //  Interface publique
  // ═════════════════════════════════════════════════════════════════════
  // Contenu de la page (js/aide-contenu.js), écrit en français, dans la
  // langue de la page. Le html est traduit paragraphe par paragraphe.
  function traduireContenu(c) {
    const champs = (x, noms) => { for (const k of noms) if (typeof x[k] === 'string') x[k] = T(x[k]); };
    champs(c, ['titre']);
    for (const n of c.notions || []) {
      champs(n, ['titre', 'resume', 'note', 'motsCles', 'famille']);
      for (const k of ['parametres', 'reglages', 'sections']) if (n[k]) n[k] = n[k].map(s => T(s));
    }
    for (const r of c.rubriques || []) {
      champs(r, ['titre', 'motsCles']);
      r.html = r.html.replace(/(<(p|td|th)\b[^>]*>)([\s\S]*?)(<\/\2>)/g, (tout, debut, nom, texte, fin) => debut + T(texte) + fin);
    }
  }

  function init(config) {
    cfg = config;
    if (typeof I18n !== 'undefined' && I18n.langue !== 'fr') {
      traduireContenu(cfg);
      // Niveaux du lycée français : sans équivalent ailleurs, donc pas de badge
      for (const n of cfg.notions || []) n.niveaux = [];
    }
    // entrées préparées à l'ouverture, pour l'onglet affiché à ce moment-là
    construire();
    installerIsolement();
    if (!suivreLien()) inviter();
  }

  return {
    init,
    ouvrir: ouvrirAide,
    fermer: fermerAide,
    estOuverte: () => ouvert,
    deplierSections,
    traduireLien,
    normaliser
  };
})();

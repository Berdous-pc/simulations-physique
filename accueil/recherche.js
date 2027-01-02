// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════
//  recherche.js — Recherche de la page d'accueil
//
//  Trouve des cartes (titre, thème, niveaux, description) et des notions de
//  l'aide (accueil/notions-<langue>.js, fabriqué par accueil/indexer.py et
//  chargé au premier usage ; sans lui, les cartes restent trouvées).
//  Tous les mots doivent être présents, en début de mot : « onde » ne trouve
//  pas « seconde ». Ni accents, ni majuscules, ni pluriels.
//
//  RechercheAccueil.installer(surChangement) : appelée par les filtres.
//  RechercheAccueil.carteOk(carte), .afficherNotions(notionOk), .vider()
//
//  Aucun texte ici : ils sont dans index.html, traduits par generer.py.
// ═══════════════════════════════════════════════════════════════════════

const RechercheAccueil = (function () {
  'use strict';

  // Mots trop courants pour compter
  const VIDES = new Set(('de du des la le les un une et en au aux par sur dans pour avec '
                       + 'the an of in on and to for with by').split(' '));
  const adresseScript = document.currentScript.src;

  let champ, effacer, bloc, liste, plus, nbPlus, surChangement;
  let mots = [];                 // mots recherchés
  let notions = [];              // notions de l'index, avec leur carte
  const textesCartes = new Map();
  let demande = false;           // index demandé
  let toutes = false;            // liste des notions dépliée

  // Mots comparables : sans accents, exposants (2ᵉ) ni majuscules
  function decouper(s) {
    return String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  }

  // Le mot d'un texte répond-il au mot cherché ? Début de mot, ou singulier du mot cherché
  function repond(mot, cherche) {
    return mot.startsWith(cherche)
        || (cherche.length > 3 && /[sx]$/.test(cherche) && mot === cherche.slice(0, -1))
        || (cherche.length > 4 && cherche.endsWith('es') && mot === cherche.slice(0, -2));
  }
  const contient = (texte, cherches) => cherches.every(c => texte.some(m => repond(m, c)));

  // ── Index des notions ────────────────────────────────────────────────
  function chargerIndex() {
    if (demande) return;
    demande = true;
    const s = document.createElement('script');
    s.src = new URL('notions-' + I18n.langue + '.js', adresseScript).href;
    s.onload = () => { lireIndex(INDEX_ACCUEIL); if (mots.length) surChangement(); };
    s.onerror = () => { demande = false; s.remove(); };      // nouvel essai à la prochaine saisie
    document.head.appendChild(s);
  }

  function lireIndex(index) {
    const cartes = new Map([...textesCartes.keys()].map(c => [c.getAttribute('href'), c]));
    for (const [href, m] of Object.entries(index.cartes)) {
      if (cartes.has(href)) textesCartes.get(cartes.get(href)).push(...decouper(m));
    }
    notions = index.notions.filter(n => cartes.has(n.carte)).map((n, rang) => {
      const carte = cartes.get(n.carte);
      const titre = decouper(n.titre);
      const cles = titre.concat(decouper(n.mots), decouper(carte.querySelector('.card-title').textContent));
      return { ...n, rang, carte, niveaux: n.niveaux || [], motsTitre: titre, motsCles: cles, texte: cles.concat(decouper(n.resume), n.niveaux || []) };
    });
  }

  // Dans le titre, puis dans les mots-clés, puis dans le résumé ; à chaque fois le
  // mot entier d'abord (« pH » avant « phase »). -1 : absente
  function rangNotion(n) {
    const i = [n.motsTitre, n.motsCles, n.texte].findIndex(t => contient(t, mots));
    return i < 0 ? -1 : 2 * i + (mots.every(m => [n.motsTitre, n.motsCles, n.texte][i].includes(m)) ? 0 : 1);
  }

  // ── Résultats ────────────────────────────────────────────────────────
  function carteOk(carte) {
    return !mots.length || contient(textesCartes.get(carte), mots)
        || notions.some(n => n.carte === carte && rangNotion(n) >= 0);
  }

  function dessinerNotion(n) {
    const a = document.createElement('a');
    a.className = 'notion ' + [...n.carte.classList].find(c => c.startsWith('theme-'));
    a.href = n.lien;
    const titre = document.createElement('span');
    titre.className = 'notion-titre';
    titre.textContent = n.titre;
    const page = document.createElement('span');
    page.className = 'notion-page';
    page.textContent = n.carte.querySelector('.card-title').textContent;
    a.append(titre, page);
    return a;
  }

  // notionOk(notion) : la notion passe-t-elle les filtres cochés ?
  function afficherNotions(notionOk) {
    const trouvees = !mots.length ? [] : notions.filter(notionOk)
      .map(n => ({ n, r: rangNotion(n) })).filter(x => x.r >= 0)
      .sort((a, b) => a.r - b.r || a.n.rang - b.n.rang).map(x => x.n);
    const max = matchMedia('(max-width: 500px), (max-height: 560px)').matches ? 3 : 6;
    const montrees = toutes || trouvees.length <= max + 1 ? trouvees : trouvees.slice(0, max);
    liste.replaceChildren(...montrees.map(dessinerNotion));
    bloc.hidden = !trouvees.length;
    plus.hidden = montrees.length === trouvees.length;
    nbPlus.textContent = trouvees.length;
    surligner();
    return trouvees.length;
  }

  // Surlignage sans toucher au contenu des cartes ; les navigateurs anciens s'en passent
  function surligner() {
    if (typeof Highlight === 'undefined' || !CSS.highlights) return;
    CSS.highlights.delete('recherche');
    if (!mots.length) return;
    const zones = [];
    document.querySelectorAll('.notion-titre, .notion-page, .card:not(.hidden) :is(.card-title, .card-desc, .card-theme)').forEach(e => {
      const t = e.firstChild;
      if (!t || t.nodeType !== 3) return;
      for (const m of t.data.matchAll(/[\p{L}\p{M}\p{N}]+/gu)) {
        const mot = decouper(m[0]).join('');
        const c = mots.filter(c => repond(mot, c)).sort((a, b) => b.length - a.length)[0];
        if (!c) continue;
        const z = new Range();
        z.setStart(t, m.index);
        // Un caractère qui se décompose (œ, ᵉ…) décale les places : mot entier
        z.setEnd(t, m.index + (mot.length === m[0].length ? Math.min(c.length, mot.length) : m[0].length));
        zones.push(z);
      }
    });
    CSS.highlights.set('recherche', new Highlight(...zones));
  }

  // ── Champ ────────────────────────────────────────────────────────────
  function lireChamp() {
    const tous = decouper(champ.value);
    mots = tous.filter(m => m.length >= 2 && !VIDES.has(m));
    effacer.hidden = !champ.value;
    if (mots.length) chargerIndex();
  }
  function changer() { toutes = false; lireChamp(); surChangement(); }
  function vider() { champ.value = ''; toutes = false; lireChamp(); }

  function installer(rappel) {
    surChangement = rappel;
    champ   = document.getElementById('champ-recherche');
    effacer = document.getElementById('btn-effacer-recherche');
    bloc    = document.getElementById('notions-trouvees');
    liste   = document.getElementById('liste-notions');
    plus    = document.getElementById('btn-plus-notions');
    nbPlus  = document.getElementById('nb-notions');
    document.querySelectorAll('.cards-grid .card').forEach(c => {
      textesCartes.set(c, decouper(['.card-title', '.card-theme', '.card-desc'].map(s => c.querySelector(s).textContent).join(' ')
        + ' ' + [...c.querySelectorAll('.card-level')].map(b => b.textContent).join(' ')));
    });

    champ.addEventListener('focus', chargerIndex);
    champ.addEventListener('input', changer);
    effacer.addEventListener('click', () => { vider(); surChangement(); champ.focus(); });
    plus.addEventListener('click', () => {
      const premiere = liste.children.length;
      toutes = true; surChangement();
      liste.children[premiere].focus({ preventScroll: true });
    });
    champ.addEventListener('keydown', e => {
      if (e.isComposing) return;
      if (e.key === 'Escape' && champ.value) { e.preventDefault(); vider(); surChangement(); }
      if (e.key !== 'Enter' || !mots.length) return;
      e.preventDefault();
      // Au doigt : ranger le clavier. Au clavier : aller au premier résultat
      const premier = document.querySelector('#notions-trouvees:not([hidden]) .notion, .card:not(.hidden)');
      if (matchMedia('(pointer: coarse)').matches || !premier) champ.blur();
      else premier.focus();
    });
    // Retour arrière : le navigateur remet le texte du champ et les cases cochées
    addEventListener('pageshow', () => { lireChamp(); surChangement(); });
    lireChamp();
  }

  return { installer, carteOk, afficherNotions, vider };
})();

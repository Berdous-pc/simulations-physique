'use strict';

// ═══════════════════════════════════════════════════════════════════════
//  Simulation pédagogique — Physique-Chimie Lycée
//  Auteur  : Mathieu Berdous
//  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
// ═══════════════════════════════════════════════════════════════════════

/* ═══════════════════════════════════════════════════
   export.js — Fenêtre « Exporter le schéma », commune aux pages
   ─────────────────────────────────────────────────
   Options à gauche de l'aperçu, puis copier l'image, l'enregistrer en PNG
   ou en PDF (page A4). La page appelle ExportSchema.init({
     nom()          nom du fichier, sans extension
     titre()        titre du document PDF
     groupes        [{ titre, choix: clé, valeurs: [[valeur, texte], …] }
                     ou { titre, cases: [[clé, texte, infobulle], …] }]
     defauts()      options à la première ouverture
     regles(o, clé) facultatif : ajuste les autres options après un clic
     inactives(o)   facultatif : clés des cases sans effet, donc grisées
     message(o)     facultatif : remarque sous l'aperçu
     rendre(o)      canvas de l'image finale
   }).
   Les options restent celles choisies tant que la page est ouverte, et ne
   changent rien à l'affichage de la page.
════════════════════════════════════════════════════ */
const ExportSchema = (() => {
  // Traduction (i18n/i18n.js), si la page en a une
  const T = typeof trad === 'function' ? trad : s => s;

  // Pixels de l'image par pixel du schéma, réduits pour les schémas très larges
  const ECHELLE = 3, LARGEUR_MAX = 3600;

  let page = null, options = null, image = null, retour = null;
  let fond, apercu, message;

  const creer = (balise, classe, texte) => {
    const el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte) el.textContent = texte;
    return el;
  };

  function construire() {
    fond = creer('div', 'exp-fond');
    fond.hidden = true;
    const boite = creer('div', 'exp-boite');
    boite.setAttribute('role', 'dialog');
    boite.setAttribute('aria-modal', 'true');
    boite.setAttribute('aria-label', T('Exporter le schéma'));
    const corps = creer('div', 'exp-corps');
    apercu = creer('div', 'exp-apercu');
    const liste = creer('div', 'exp-options');

    for (const g of page.groupes) {
      liste.append(creer('div', 'exp-groupe', g.titre));
      if (g.choix) {
        const rangee = creer('div', 'exp-choix');
        rangee.setAttribute('role', 'group');
        rangee.setAttribute('aria-label', g.titre);
        for (const [valeur, texte] of g.valeurs) {
          const b = creer('button', '', texte);
          b.type = 'button';
          b.dataset.cle = g.choix; b.dataset.valeur = valeur;
          b.addEventListener('click', () => changer(g.choix, valeur));
          rangee.append(b);
        }
        liste.append(rangee);
      } else {
        for (const [cle, texte, bulle] of g.cases) {
          const label = creer('label'), c = creer('input');
          c.type = 'checkbox'; c.dataset.cle = cle;
          c.addEventListener('change', () => changer(cle, c.checked));
          if (bulle) label.title = bulle;
          label.append(c, texte);
          liste.append(label);
        }
      }
    }

    message = creer('div', 'exp-message');
    const boutons = creer('div', 'exp-boutons');
    const bouton = (texte, action, classe) => {
      const b = creer('button', classe, texte);
      b.type = 'button';
      b.addEventListener('click', () => action(b));
      boutons.append(b);
      return b;
    };
    bouton(T('Copier l\'image'), copier);
    bouton(T('Enregistrer l\'image (.png)'), enregistrerPNG);
    bouton(T('Enregistrer en PDF'), enregistrerPDF);
    bouton(T('Fermer'), fermer, 'exp-fermer').title = T('Échap');

    corps.append(apercu, liste);
    boite.append(creer('div', 'exp-titre', T('Exporter le schéma')), corps, message, boutons);
    fond.append(boite);
    document.body.append(fond);

    fond.addEventListener('pointerdown', e => { if (e.target === fond) fermer(); });
    fond.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.stopPropagation(); fermer(); return; }
      if (e.key !== 'Tab') return;
      // Le focus reste dans la fenêtre
      const els = [...fond.querySelectorAll('button, input:not(:disabled)')];
      const bout = e.shiftKey ? els[0] : els[els.length - 1];
      if (document.activeElement === bout) {
        e.preventDefault();
        els[e.shiftKey ? els.length - 1 : 0].focus();
      }
    });
  }

  function ouvrir() {
    if (!fond) construire();
    if (!options) options = page.defauts();
    retour = document.activeElement;
    fond.hidden = false;
    maj();
    fond.querySelector('.exp-boutons button').focus();
  }

  function fermer() {
    fond.hidden = true;
    image = null;
    if (retour) retour.focus();
  }

  function changer(cle, valeur) {
    options[cle] = valeur;
    if (page.regles) page.regles(options, cle);
    maj();
  }

  /* L'image affichée est gardée : c'est elle qui est copiée ou enregistrée,
     même si une animation tourne derrière la fenêtre. */
  function maj() {
    const inactives = page.inactives ? page.inactives(options) : [];
    for (const el of fond.querySelectorAll('[data-cle]')) {
      if (el.type === 'checkbox') {
        el.checked  = !!options[el.dataset.cle];
        el.disabled = inactives.includes(el.dataset.cle);
      } else {
        const actif = options[el.dataset.cle] === el.dataset.valeur;
        el.classList.toggle('actif', actif);
        el.setAttribute('aria-pressed', String(actif));
      }
    }
    image = page.rendre(options);
    apercu.replaceChildren(image);
    dire(page.message ? page.message(options) : '');
  }

  function dire(texte) { message.textContent = texte; message.hidden = !texte; }

  // ── Copier, enregistrer ──
  const blobPNG = cv => new Promise(ok => cv.toBlob(ok, 'image/png'));

  function confirmer(bouton, texte) {
    const avant = bouton.dataset.texte || (bouton.dataset.texte = bouton.textContent);
    bouton.textContent = texte;
    clearTimeout(bouton._minuteur);
    bouton._minuteur = setTimeout(() => { bouton.textContent = avant; }, 1500);
  }

  function copier(bouton) {
    const echec = () => {
      confirmer(bouton, T('Copie refusée'));
      dire(T('Le navigateur n\'a pas permis la copie : enregistrer l\'image, puis l\'insérer dans le document.'));
    };
    if (!navigator.clipboard || !window.ClipboardItem || !window.isSecureContext) { echec(); return; }
    // Promesse passée directement à ClipboardItem : Safari exige que
    // l'écriture parte pendant le clic
    navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPNG(image) })])
      .then(() => confirmer(bouton, T('✓ Copiée')), echec);
  }

  function telecharger(blob, nom) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nom;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function enregistrer(ext, type, description, fabriquer) {
    const cv = image, nom = page.nom() + '.' + ext;
    // « Enregistrer sous » doit s'ouvrir pendant le clic : le fichier est
    // écrit une fois l'image prête
    if (window.showSaveFilePicker) {
      window.showSaveFilePicker({ suggestedName: nom, types: [{ description, accept: { [type]: ['.' + ext] } }] })
        .then(async f => {
          const blob = await fabriquer(cv), flux = await f.createWritable();
          await flux.write(blob); await flux.close();
        })
        .catch(async e => { if (!e || e.name !== 'AbortError') telecharger(await fabriquer(cv), nom); });
      return;
    }
    fabriquer(cv).then(b => telecharger(b, nom));
  }
  function enregistrerPNG() { enregistrer('png', 'image/png', T('Image PNG'), blobPNG); }
  function enregistrerPDF() { enregistrer('pdf', 'application/pdf', T('Document PDF'), pdf); }

  // Titre du document PDF en UTF-16BE (hexadécimal, avec BOM) : accents compris
  function titreUTF16(s) {
    let h = 'FEFF';
    for (let i = 0; i < s.length; i++) h += s.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
    return h;
  }

  /* PDF : une page A4 (portrait ou paysage selon l'image), schéma sur la
     largeur utile, centré. Image intégrée sans perte (FlateDecode) ; sans
     CompressionStream (anciens navigateurs) : JPEG de haute qualité.
     Même fabrication que circuits-continu/js/export-image.js. */
  async function pdf(cv) {
    const paysage = cv.width > cv.height * 1.15;
    const PW = paysage ? 841.89 : 595.28, PH = paysage ? 595.28 : 841.89, marge = 42;
    const f = Math.min((PW - 2 * marge) / cv.width, (PH - 2 * marge) / cv.height);
    const w = cv.width * f, h = cv.height * f, x = (PW - w) / 2, y = (PH - h) / 2;
    let donnees, filtre;
    if (window.CompressionStream) {
      const rgba = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      const rgb = new Uint8Array(cv.width * cv.height * 3);
      for (let i = 0, j = 0; i < rgba.length; i += 4, j += 3) { rgb[j] = rgba[i]; rgb[j + 1] = rgba[i + 1]; rgb[j + 2] = rgba[i + 2]; }
      const flux = new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
      donnees = new Uint8Array(await new Response(flux).arrayBuffer());
      filtre = '/FlateDecode';
    } else {
      const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.95));
      donnees = new Uint8Array(await b.arrayBuffer());
      filtre = '/DCTDecode';
    }
    const n = v => (Math.round(v * 100) / 100).toString();
    const contenu = 'q ' + n(w) + ' 0 0 ' + n(h) + ' ' + n(x) + ' ' + n(y) + ' cm /Im0 Do Q';
    const morceaux = [], decalages = [];
    let taille = 0;
    const ajouter = m => { const b = typeof m === 'string' ? new TextEncoder().encode(m) : m; morceaux.push(b); taille += b.length; };
    const objet = (num, ...corps) => { decalages[num] = taille; ajouter(num + ' 0 obj\n'); corps.forEach(ajouter); ajouter('\nendobj\n'); };
    ajouter('%PDF-1.4\n'); ajouter(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
    objet(1, '<< /Type /Catalog /Pages 2 0 R >>');
    objet(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    objet(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + n(PW) + ' ' + n(PH) + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    objet(4, '<< /Type /XObject /Subtype /Image /Width ' + cv.width + ' /Height ' + cv.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter ' + filtre + ' /Length ' + donnees.length + ' >>\nstream\n',
          donnees, '\nendstream');
    objet(5, '<< /Length ' + contenu.length + ' >>\nstream\n' + contenu + '\nendstream');
    objet(6, '<< /Title <' + titreUTF16(page.titre()) + '> >>');
    const xref = taille;
    let t = 'xref\n0 7\n0000000000 65535 f \n';
    for (let i = 1; i <= 6; i++) t += String(decalages[i]).padStart(10, '0') + ' 00000 n \n';
    ajouter(t + 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(morceaux, { type: 'application/pdf' });
  }

  /* ─────────────────────────────────────────────────
     peindre() — Outil pour rendre() : dessine avec les fonctions de la page,
     qui visent toutes son canvas. On prête donc à ce canvas les dimensions de
     l'image, on dessine, on copie, puis on rend canvas et réglages : tout se
     fait dans la même tâche, rien n'apparaît à l'écran.
       cadre  { x0, y0, x1, y1 } en pixels du schéma
       caler  place l'origine du schéma (reçoit x0, y0)
  ───────────────────────────────────────────────────── */
  function peindre({ cv, ctx, sim, cadre, noirEtBlanc, caler, dessiner, redessiner }) {
    const memoire = { ...sim }, fsPage = uiScale(), halo = HALO_COLOR;
    const l = cv.width, h = cv.height;
    const W = cadre.x1 - cadre.x0, H = cadre.y1 - cadre.y0;
    const k = Math.min(ECHELLE, LARGEUR_MAX / W);
    const sortie = document.createElement('canvas');
    try {
      sim.W = W; sim.H = H;
      sim.fsFixe = fsPage;           // textes et traits à la même taille que sur la page
      HALO_COLOR = '#ffffff';
      caler(cadre.x0, cadre.y0);
      cv.width = Math.round(W * k); cv.height = Math.round(H * k);
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
      dessiner();
      sortie.width = cv.width; sortie.height = cv.height;
      sortie.getContext('2d').drawImage(cv, 0, 0);
    } finally {
      Object.assign(sim, memoire);
      HALO_COLOR = halo;
      cv.width = l; cv.height = h;
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
      redessiner();
    }
    if (noirEtBlanc) {
      const c = sortie.getContext('2d'), im = c.getImageData(0, 0, sortie.width, sortie.height), d = im.data;
      for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      c.putImageData(im, 0, 0);
    }
    return sortie;
  }

  return { init(p) { page = p; }, ouvrir, peindre, pdf, get image() { return image; }, changer };
})();

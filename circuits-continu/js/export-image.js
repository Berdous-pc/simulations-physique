// ═══════════════════════════════════════════════════════════════════════
//  Exporter sous forme d'image (menu Exporter) : fenêtre d'options avec
//  aperçu ; copier l'image, l'enregistrer en PNG ou en PDF (page A4).
//  L'image : fond blanc, sans grille ni sélection, recadrée sur le circuit
//  (editeur.rendreImage) ; nom du circuit au-dessus, en option.
//  Les options partent de l'affichage de la page à la première ouverture,
//  puis la fenêtre garde les siennes tant que la page reste ouverte ; elles
//  ne changent pas l'affichage de la page.
// ═══════════════════════════════════════════════════════════════════════

let optionsImage = null;
// Cases de la fenêtre : clé → id de la case à cocher
const CASES_IMAGE = ['noms', 'valeurs', 'points', 'mesures', 'lueur', 'tensions', 'tensionsNom', 'tensionsValeur', 'sens', 'noeuds', 'titre'];

function ouvrirExportImage() {
  if (!editeur.circuit.elements.length) { alert(trad('Le circuit est vide : rien à exporter.')); return; }
  if (!optionsImage) {
    const a = editeur.affichage;
    optionsImage = {
      vue: a.vue, noms: a.noms, valeurs: a.valeurs, points: true, mesures: true, lueur: true,
      tensions: a.tensions, tensionsNom: a.tensionsNom, tensionsValeur: a.tensionsValeur,
      sens: a.sens, noeuds: a.noeuds, titre: true
    };
  }
  const o = optionsImage;
  document.getElementById('img-vue-schema').classList.toggle('active', o.vue === 'schema');
  document.getElementById('img-vue-montage').classList.toggle('active', o.vue === 'montage');
  for (const k of CASES_IMAGE) document.getElementById('img-' + k).checked = !!o[k];
  const t = document.getElementById('img-titre');
  t.disabled = !titreCircuit;
  t.parentNode.title = titreCircuit ? '« ' + titreCircuit + ' »' : trad('Le circuit n\'a pas de nom (champ Nom du menu Exporter)');
  document.getElementById('dialogue-image').hidden = false;
  majApercuImage();
  document.getElementById('img-copier').focus();
}

function fermerExportImage() { document.getElementById('dialogue-image').hidden = true; }

function optionImage(k, v) {
  optionsImage[k] = v;
  if (k === 'vue') {
    document.getElementById('img-vue-schema').classList.toggle('active', v === 'schema');
    document.getElementById('img-vue-montage').classList.toggle('active', v === 'montage');
  }
  majApercuImage();
}

// Image finale (canvas) pour les options choisies ; echelle : pixels de
// l'image par pixel d'écran
function imageDuCircuit(echelle) {
  const o = optionsImage;
  const { etats } = calculerEtats({ sens: o.sens, tensions: o.tensions }, o.mesures);
  const affichage = {
    vue: o.vue, noms: o.noms, valeurs: o.valeurs, points: o.points, noeuds: o.noeuds, sens: o.sens, lueur: o.lueur,
    tensions: o.tensions, tensionsNom: o.tensionsNom, tensionsValeur: o.tensionsValeur && o.mesures
  };
  const circuit = editeur.rendreImage({ affichage, etatDe: id => etats.get(id) || null, echelle });
  if (!circuit) return null;
  if (!(o.titre && titreCircuit)) return circuit;
  // Nom du circuit au-dessus, centré
  const taille = 17 * echelle, bande = Math.round(taille * 2);
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  ctx.font = '600 ' + taille + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const lt = ctx.measureText(titreCircuit).width + 2 * taille;
  cv.width = Math.max(circuit.width, Math.ceil(lt)); cv.height = circuit.height + bande;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.font = '600 ' + taille + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = '#1f2a36'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(titreCircuit, cv.width / 2, bande * 0.62);
  ctx.drawImage(circuit, Math.round((cv.width - circuit.width) / 2), bande);
  return cv;
}

function majApercuImage() {
  const cv = imageDuCircuit(2), zone = document.getElementById('img-apercu');
  zone.innerHTML = '';
  if (!cv) { zone.textContent = trad('Rien à dessiner.'); return; }
  cv.className = 'apercu-image';
  zone.appendChild(cv);
  document.getElementById('img-tensions-options').hidden = !optionsImage.tensions;
  document.getElementById('img-tensionsValeur').disabled = !optionsImage.mesures;
  document.getElementById('img-lueur').disabled = !optionsImage.mesures;   // sans mesures, rien n'est allumé
}

// ── Nom de fichier, enregistrement ──
function nomImage(ext) { return nomDeFichier().replace(/\.txt$/, '.' + ext); }

function telechargerBlob(blob, nom) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const blobPNG = cv => new Promise(ok => cv.toBlob(ok, 'image/png'));

function enregistrerPNG() {
  const cv = imageDuCircuit(3);
  if (!cv) return;
  // La fenêtre « Enregistrer sous » doit s'ouvrir pendant le clic : le
  // fichier est écrit une fois l'image prête
  if (window.showSaveFilePicker) {
    window.showSaveFilePicker({ suggestedName: nomImage('png'), types: [{ description: trad('Image PNG'), accept: { 'image/png': ['.png'] } }] })
      .then(async f => { const blob = await blobPNG(cv); const flux = await f.createWritable(); await flux.write(blob); await flux.close(); })
      .catch(async e => { if (e && e.name !== 'AbortError') telechargerBlob(await blobPNG(cv), nomImage('png')); });
    return;
  }
  blobPNG(cv).then(b => telechargerBlob(b, nomImage('png')));
}

function copierImage() {
  const bouton = document.getElementById('img-copier');
  const cv = imageDuCircuit(3);
  if (!cv) return;
  if (!navigator.clipboard || !window.ClipboardItem || !window.isSecureContext) { echecCopieImage(bouton); return; }
  // Promesse passée directement à ClipboardItem : Safari exige que l'écriture
  // parte pendant le clic
  navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPNG(cv) })])
    .then(() => confirmer(bouton, trad('✓ Copiée')), () => echecCopieImage(bouton));
}

function echecCopieImage(bouton) {
  confirmer(bouton, trad('Copie refusée'));
  const aide = document.getElementById('img-aide');
  aide.textContent = trad('Le navigateur n\'a pas permis la copie : enregistrer l\'image puis l\'insérer dans le document.');
  aide.hidden = false;
}

// ── PDF : une page A4 (portrait ou paysage selon l'image), image centrée ──
// L'image est intégrée sans perte (pixels RGB compressés, FlateDecode) ;
// sans CompressionStream (anciens navigateurs) : JPEG de haute qualité.
async function pdfDeCanvas(cv) {
  const paysage = cv.width > cv.height * 1.15;
  const PW = paysage ? 841.89 : 595.28, PH = paysage ? 595.28 : 841.89, marge = 42;
  // Taille sur la page : comme à l'écran (pas de 40 px ≈ 1 cm) si elle tient,
  // réduite sinon ; l'image est rendue à l'échelle 3
  const naturel = 0.75 / 3;   // points par pixel de l'image
  const f = Math.min(naturel * 1.25, (PW - 2 * marge) / cv.width, (PH - 2 * marge) / cv.height);
  const w = cv.width * f, h = cv.height * f, x = (PW - w) / 2, y = PH - marge - h - Math.max(0, (PH - 2 * marge - h) * 0.25);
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
  const objet = (num, corps) => { decalages[num] = taille; ajouter(num + ' 0 obj\n'); corps(); ajouter('\nendobj\n'); };
  ajouter('%PDF-1.4\n'); ajouter(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
  objet(1, () => ajouter('<< /Type /Catalog /Pages 2 0 R >>'));
  objet(2, () => ajouter('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
  objet(3, () => ajouter('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + n(PW) + ' ' + n(PH) + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>'));
  objet(4, () => {
    ajouter('<< /Type /XObject /Subtype /Image /Width ' + cv.width + ' /Height ' + cv.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter ' + filtre + ' /Length ' + donnees.length + ' >>\nstream\n');
    ajouter(donnees); ajouter('\nendstream');
  });
  objet(5, () => ajouter('<< /Length ' + contenu.length + ' >>\nstream\n' + contenu + '\nendstream'));
  objet(6, () => ajouter('<< /Producer (Circuits electriques) /Title <' + titreUTF16(titreCircuit || 'Circuit') + '> >>'));
  const xref = taille;
  let t = 'xref\n0 7\n0000000000 65535 f \n';
  for (let i = 1; i <= 6; i++) t += String(decalages[i]).padStart(10, '0') + ' 00000 n \n';
  ajouter(t + 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
  return new Blob(morceaux, { type: 'application/pdf' });
}

// Titre du document PDF en UTF-16BE (hexadécimal, avec BOM) : accents compris
function titreUTF16(s) {
  let h = 'FEFF';
  for (let i = 0; i < s.length; i++) h += s.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
  return h;
}

function enregistrerPDF() {
  const cv = imageDuCircuit(3);
  if (!cv) return;
  const nom = nomImage('pdf');
  if (window.showSaveFilePicker) {
    window.showSaveFilePicker({ suggestedName: nom, types: [{ description: trad('Document PDF'), accept: { 'application/pdf': ['.pdf'] } }] })
      .then(async f => { const blob = await pdfDeCanvas(cv); const flux = await f.createWritable(); await flux.write(blob); await flux.close(); })
      .catch(async e => { if (e && e.name !== 'AbortError') telechargerBlob(await pdfDeCanvas(cv), nom); });
    return;
  }
  pdfDeCanvas(cv).then(b => telechargerBlob(b, nom));
}

(function installerExportImage() {
  const d = document.getElementById('dialogue-image');
  if (!d) return;
  d.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); fermerExportImage(); } });
  d.addEventListener('pointerdown', e => { if (e.target === d) fermerExportImage(); });
  for (const k of CASES_IMAGE) document.getElementById('img-' + k).addEventListener('change', e => optionImage(k, e.target.checked));
})();

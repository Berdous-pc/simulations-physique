/* ══════════════════════════════════════════════════════════════════
   panneau-repliable.js
   La flèche du panneau (#btn-panneau) le replie, la flèche inverse
   (#btn-deplier), au même endroit, le rouvre. Panneau replié, les
   commandes utiles à la simulation apparaissent dans la scène : chaque
   bouton en double un du panneau (même action, même état, même nom) et
   n'apparaît que si celui-ci fait partie de l'onglet ou du mode affiché.
   Seuls les réglages ci-dessous sont propres à la page.
   Auteur : Mathieu Berdous — berdouspc.com
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ══ Réglages propres à cette page ══
     COMMANDES : bouton du panneau, type (lecture, raz, rembobiner, recul,
       avance, annuler, refaire, texte ou curseur), libellé et couleur pour le
       type texte ; nom, élément portant la valeur et unité pour un curseur.
     PLACES : zone de la scène et coin où poser les boutons (la première
       zone affichée), avec un décalage éventuel en pixels. */
  var COMMANDES = [
    { bouton: '#btn-anim', type: 'texte', couleur: 'vert', texte: function (t) { return t; } },
    { bouton: '#sl-dt', type: 'curseur', nom: 'Δt', valeur: '#lbl-dt' },
    { bouton: '#btn-fusee-rewind', type: 'rembobiner' },
    { bouton: '#btn-fusee-play', type: 'lecture' },
    { bouton: '[onclick="razFusee()"]', type: 'raz' }
  ];
  var PLACES = [
    { zone: '#left-col', coin: 'haut-centre' }
  ];

  /* ══ Partie commune à toutes les pages ══ */
  var ICONES = {
    pause:      '<path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/>',
    lecture:    '<path d="M4 2l9.5 6L4 14z"/>',
    raz:        '<path class="trait" d="M3.2 5.2A5.5 5.5 0 1 1 2.5 8.6M3 1.8v3.6h3.6"/>',
    rembobiner: '<path d="M8 3v10L1.5 8zM14.5 3v10L8 8z"/>'
  };
  var panel = document.getElementById('panel'), main = panel.parentElement;
  var replier = document.getElementById('btn-panneau'), rouvrir = document.getElementById('btn-deplier');
  var barre = document.createElement('div');
  barre.id = 'commandes-scene';
  main.insertBefore(barre, rouvrir);

  function replie() { return document.body.classList.contains('sans-panneau'); }

  /* Le bouton du panneau fait-il partie de l'onglet ou du mode affiché ?
     (une section repliée par son titre compte comme affichée) */
  function affiche(b) {
    for (var e = b; e && e !== panel; e = e.parentElement) {
      if (e.hidden || (getComputedStyle(e).display === 'none' && !e.classList.contains('collapsed'))) return false;
    }
    return true;
  }

  /* Curseur : même réglage que celui du panneau, avec son nom et sa valeur */
  function doubleCurseur(c, source) {
    var b = document.createElement('label');
    b.className = 'cmd-curseur';
    b.innerHTML = '<span></span><input type="range"><output></output>';
    b.children[0].textContent = c.nom;
    b.children[1].addEventListener('input', function () {
      source.value = this.value;
      source.dispatchEvent(new Event('input', { bubbles: true }));
      synchroniser();
    });
    barre.appendChild(b);
    return b;
  }

  var doubles = [];
  COMMANDES.forEach(function (c) {
    var source = panel.querySelector(c.bouton);
    if (!source) return;
    if (c.type === 'curseur') {
      doubles.push({ b: doubleCurseur(c, source), source: source, c: c, valeur: panel.querySelector(c.valeur) });
      return;
    }
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cmd-' + c.type + (c.couleur ? ' ' + c.couleur : '');
    if (c.type === 'rembobiner') {
      // Maintenu : mêmes événements que sur le bouton du panneau. Celui-ci est
      // masqué et ne peut pas capturer le pointeur, c'est son double qui le fait.
      ['pointerdown', 'pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (type) {
        b.addEventListener(type, function (e) {
          if (type === 'pointerdown') { e.preventDefault(); b.setPointerCapture(e.pointerId); }
          source.setPointerCapture = function () {};
          source.dispatchEvent(new PointerEvent(type, { pointerId: e.pointerId, pointerType: e.pointerType, cancelable: true }));
          delete source.setPointerCapture;
        });
      });
      b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    } else {
      b.addEventListener('click', function () { source.click(); synchroniser(); });
    }
    barre.appendChild(b);
    doubles.push({ b: b, source: source, c: c, dessin: '' });
  });

  /* Recopie l'état des boutons du panneau : présents, en marche, grisés */
  function synchroniser() {
    if (!replie()) return;
    doubles.forEach(function (d) {
      var s = d.source, texte = s.textContent.replace(/\s+/g, ' ').trim();
      d.b.hidden = !affiche(s);
      if (d.c.type === 'curseur') {
        var i = d.b.children[1];
        ['min', 'max', 'step'].forEach(function (a) { i[a] = s[a]; });
        i.value = s.value;
        i.disabled = s.disabled;
        d.b.children[2].textContent = d.valeur.textContent + (d.c.unite || '');
        return;
      }
      d.b.disabled = s.disabled;
      d.b.classList.toggle('active', s.classList.contains('active'));
      if (s.classList.contains('btn-green')) d.b.classList.add('vert'); else if (!d.c.couleur) d.b.classList.remove('vert');
      var dessin, marche = /⏸|▮/.test(texte);
      if (d.c.type === 'texte') dessin = d.c.texte ? d.c.texte(texte) : texte;
      else dessin = '<svg viewBox="0 0 16 16" aria-hidden="true">' + ICONES[d.c.type === 'lecture' && marche ? 'pause' : d.c.type] + '</svg>';
      if (d.c.type === 'lecture') d.b.classList.toggle('en-pause', !marche);
      if (dessin !== d.dessin) {
        d.dessin = dessin;
        if (d.c.type === 'texte') d.b.textContent = dessin; else d.b.innerHTML = dessin;
      }
      var nom = texte.replace(/^[^\p{L}\d+Δ]+|[^\p{L}\d)+₀→ ]+$/gu, '').trim() || s.title;
      if (d.b.title !== nom) { d.b.title = nom; d.b.setAttribute('aria-label', nom); }
    });
    placer();
  }

  /* Pose la rangée dans le coin choisi de la zone (téléphone tenu droit :
     la feuille de style la range dans la barre du bas) */
  function placer() {
    if (!replie()) return;
    for (var i = 0; i < PLACES.length; i++) {
      var p = PLACES[i], z = document.querySelector(p.zone);
      if (!z || !z.offsetWidth || !z.offsetHeight) continue;
      var r = z.getBoundingClientRect(), m = main.getBoundingClientRect();
      var w = barre.offsetWidth, h = barre.offsetHeight, x, y;
      if (/gauche/.test(p.coin)) x = r.left + 6; else if (/droite/.test(p.coin)) x = r.right - w - 6; else x = r.left + (r.width - w) / 2;
      if (/haut/.test(p.coin)) y = r.top + 6; else y = r.bottom - h - 6;
      x += (typeof p.dx === 'function' ? p.dx() : p.dx) || 0;
      y += (typeof p.dy === 'function' ? p.dy() : p.dy) || 0;
      barre.style.left = Math.round(Math.max(2, Math.min(m.width - w - 2, x - m.left))) + 'px';
      barre.style.top = Math.round(Math.max(2, Math.min(m.height - h - 2, y - m.top))) + 'px';
      return;
    }
  }

  /* Redimensionner un canvas l'efface : sans précaution, la scène resterait
     blanche le temps d'une image. Pendant la bascule, chaque canvas affiché
     garde donc son dernier dessin, étiré, jusqu'au dessin suivant. */
  var fin = 0;
  function garderDessins() {
    var cotes = ['width', 'height'];
    var toiles = [].filter.call(main.querySelectorAll('canvas'), function (c) {
      return c.width && c.height && c.offsetWidth && c.offsetHeight;
    });
    toiles.forEach(function (c) {
      cotes.forEach(function (cote) {
        var natif = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, cote);
        Object.defineProperty(c, cote, {
          configurable: true,
          get: function () { return natif.get.call(c); },
          set: function (v) {
            var ctx = c.getContext('2d'), copie = null;      // null : canvas 3D, redessiné par sa page
            if (ctx && c.width && c.height) {
              copie = document.createElement('canvas');
              copie.width = c.width; copie.height = c.height;
              copie.getContext('2d').drawImage(c, 0, 0);
            }
            natif.set.call(c, v);
            if (copie && c.width && c.height) ctx.drawImage(copie, 0, 0, c.width, c.height);
          }
        });
      });
    });
    clearTimeout(fin);
    fin = setTimeout(function () {
      toiles.forEach(function (c) { cotes.forEach(function (cote) { delete c[cote]; }); });
    }, 400);
  }

  /* La scène se recalcule à sa nouvelle taille tout de suite : ce que la page
     remet d'habitude à l'image suivante, ou à quelques millisecondes plus
     tard (suivi de la taille de la fenêtre), est fait avant l'affichage */
  function redimensionner() {
    var attente = [], image = window.requestAnimationFrame, delai = window.setTimeout;
    function executer() { attente.splice(0).forEach(function (f) { f(performance.now()); }); }
    window.requestAnimationFrame = function (f) { attente.push(f); return -1; };
    window.setTimeout = function (f, ms) {
      if (typeof f !== 'function' || ms > 100) return delai.apply(window, arguments);
      attente.push(f); return -1;
    };
    try { window.dispatchEvent(new Event('resize')); executer(); }
    finally { window.requestAnimationFrame = image; window.setTimeout = delai; }
    executer();
  }

  function basculer() {
    garderDessins();
    var r = document.body.classList.toggle('sans-panneau');
    (r ? rouvrir : replier).focus({ preventScroll: true });
    redimensionner();
    synchroniser();
    requestAnimationFrame(placer);
  }
  replier.addEventListener('click', basculer);
  rouvrir.addEventListener('click', basculer);

  // Un changement dans le panneau (pause, onglet, mode) se voit aussitôt dans la scène
  var prevu = false;
  function prevoir() {
    if (prevu || !replie()) return;
    prevu = true;
    requestAnimationFrame(function () { prevu = false; synchroniser(); });
  }
  new MutationObserver(prevoir).observe(panel, { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'disabled', 'hidden'] });
  doubles.forEach(function (d) {
    new MutationObserver(prevoir).observe(d.valeur || d.source, { subtree: true, childList: true, characterData: true });
  });
  window.addEventListener('resize', function () { requestAnimationFrame(placer); });
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(placer);
    PLACES.forEach(function (p) { var z = document.querySelector(p.zone); if (z) ro.observe(z); });
    ro.observe(barre);
  }
})();

/* ══════════════════════════════════════════════════════════════════
   doigt.js
   Gestes au doigt sur les canvas et les séparateurs de la page, dont
   le code n'écoute que la souris ou la molette :
     - souris : un doigt devient la souris (glisser, lire une courbe,
       toucher, toucher deux fois) ;
     - zoom   : écarter ou rapprocher deux doigts devient la molette,
       en continu (valeur : coefficient de l'exponentielle du zoom) ;
     - cran   : même geste quand la molette zoome par crans (valeur :
       facteur d'un cran).
   Graphe placé dans une colonne qui défile (touch-action: pan-y dans la
   feuille de style) : glisser verticalement fait défiler, glisser
   horizontalement ou toucher agit sur le graphe.
   Seuls les réglages en bas du fichier sont propres à la page.
   Auteur : Mathieu Berdous — berdouspc.com
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  function souris(el, type, x, y) {
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window,
      clientX: x, clientY: y, button: 0, buttons: /down|move/.test(type) ? 1 : 0 }));
  }

  function gestes(selecteur, o) {
    var el = document.querySelector(selecteur);
    if (!el) return;
    el.style.touchAction = 'none';      // le geste revient à l'objet, pas au défilement de la page
    function defile() { return getComputedStyle(el).touchAction === 'pan-y'; }

    /* ── Deux doigts : molette ── */
    var ecart = 0, reste = 0;
    function mesure(a, b) { return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)); }
    function pince(a, b) {
      var d = mesure(a, b), x = (a.clientX + b.clientX) / 2, y = (a.clientY + b.clientY) / 2;
      if (o.souris) souris(el, 'mousemove', x, y);
      reste += Math.log(d / ecart);
      ecart = d;
      function molette(delta) {
        el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true,
          clientX: x, clientY: y, deltaY: delta }));
      }
      if (o.zoom) { molette(-reste / o.zoom); reste = 0; return; }
      var pas = Math.log(o.cran);
      while (Math.abs(reste) >= pas) {
        molette(reste > 0 ? -100 : 100);
        reste -= reste > 0 ? pas : -pas;
      }
    }

    /* ── Un toucher double vaut un double-clic (une seule fois : celui
          que le navigateur envoie parfois lui-même est ignoré) ── */
    var dernier = { t: 0, x: 0, y: 0 }, envoye = 0;
    function toucher(x, y) {
      var t = performance.now();
      if (t - dernier.t < 350 && Math.hypot(x - dernier.x, y - dernier.y) < 30) {
        souris(el, 'dblclick', x, y);
        envoye = t;
        t = 0;
      }
      dernier = { t: t, x: x, y: y };
    }
    el.addEventListener('dblclick', function (e) {
      if (e.isTrusted && performance.now() - envoye < 600) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);

    /* ── Page qui n'écoute que la souris ── */
    if (o.souris) {
      var depart = null, pincement = false;
      el.addEventListener('touchstart', function (e) {
        var t = e.touches[0], seul = e.touches.length === 1, attente = seul && defile();
        if (!attente) e.preventDefault(); // pas de souris simulée en plus par le navigateur
        e.stopImmediatePropagation();
        if (seul) {
          depart = { x: t.clientX, y: t.clientY, bouge: false, attente: attente };
          pincement = false;
          if (attente) return;            // défilement, glisser ou simple toucher ? la suite le dira
          souris(el, 'mousemove', t.clientX, t.clientY);
          souris(el, 'mousedown', t.clientX, t.clientY);
        } else if (e.touches.length === 2 && (o.zoom || o.cran)) {
          souris(el, 'mouseup', t.clientX, t.clientY);
          pincement = true;
          reste = 0;
          ecart = mesure(t, e.touches[1]);
        }
      }, { passive: false, capture: true });
      el.addEventListener('touchmove', function (e) {
        e.stopPropagation();
        if (depart && depart.attente && !pincement) {
          var dx = Math.abs(e.touches[0].clientX - depart.x), dy = Math.abs(e.touches[0].clientY - depart.y);
          if (dx < 6 || dx < dy) return;  // vertical : le navigateur fait défiler la colonne
          depart.attente = false;
          souris(el, 'mousemove', depart.x, depart.y);
          souris(el, 'mousedown', depart.x, depart.y);
        }
        if (e.cancelable) e.preventDefault();
        if (pincement) { if (e.touches.length === 2) pince(e.touches[0], e.touches[1]); return; }
        var t = e.touches[0];
        if (depart && Math.hypot(t.clientX - depart.x, t.clientY - depart.y) > 8) depart.bouge = true;
        souris(el, 'mousemove', t.clientX, t.clientY);
      }, { passive: false });
      var fin = function (e) {
        e.stopPropagation();
        if (e.touches.length || pincement || !depart) return;
        var t = e.changedTouches[0];
        if (e.cancelable) e.preventDefault();
        if (depart.attente) {
          if (e.type !== 'touchend') { depart = null; return; }      // la colonne a défilé
          souris(el, 'mousemove', t.clientX, t.clientY);
          souris(el, 'mousedown', t.clientX, t.clientY);
        }
        souris(el, 'mouseup', t.clientX, t.clientY);
        if (!depart.bouge && e.type === 'touchend') {
          souris(el, 'click', t.clientX, t.clientY);
          toucher(t.clientX, t.clientY);
        }
        depart = null;
      };
      el.addEventListener('touchend', fin);
      el.addEventListener('touchcancel', fin);
      // La valeur lue reste affichée, doigt levé, jusqu'au toucher suivant ailleurs
      document.addEventListener('touchstart', function (e) {
        if (!el.contains(e.target)) souris(el, 'mouseleave', -1, -1);
      }, { passive: true, capture: true });
      return;
    }

    /* ── Page qui suit déjà le doigt (pointer events) : le deuxième doigt
          interrompt le glisser et passe au zoom ── */
    var doigts = new Map(), bloque = false, touche = null;
    function ecoute(type, f) { window.addEventListener(type, f, { capture: true }); }
    ecoute('pointerdown', function (e) {
      if (e.pointerType !== 'touch' || !el.contains(e.target)) return;
      doigts.set(e.pointerId, e);
      if (doigts.size === 1) { touche = { x: e.clientX, y: e.clientY }; return; }
      touche = null;
      e.stopImmediatePropagation();
      if (bloque) return;
      bloque = true;
      reste = 0;
      var l = Array.from(doigts.values());
      ecart = mesure(l[0], l[1]);
      el.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: l[0].pointerId,
        pointerType: 'touch', clientX: l[0].clientX, clientY: l[0].clientY }));
    });
    ecoute('pointermove', function (e) {
      if (!e.isTrusted || !doigts.has(e.pointerId)) return;
      doigts.set(e.pointerId, e);
      if (touche && Math.hypot(e.clientX - touche.x, e.clientY - touche.y) > 8) touche = null;
      if (!bloque) return;
      e.stopImmediatePropagation();
      if (doigts.size === 2) { var l = Array.from(doigts.values()); pince(l[0], l[1]); }
    });
    ['pointerup', 'pointercancel'].forEach(function (type) {
      ecoute(type, function (e) {
        if (!e.isTrusted || !doigts.delete(e.pointerId)) return;
        if (bloque) e.stopImmediatePropagation();
        else if (touche && type === 'pointerup') toucher(e.clientX, e.clientY);
        if (!doigts.size) bloque = false;
      });
    });
  }

  /* ══ Réglages propres à cette page ══ */
  gestes('#graph-intensity', { souris: true });
  gestes('#surf-canvas', { souris: true, zoom: 0.0015 });
  gestes('#scene-canvas', { cran: 1.2 });
  gestes('#left-splitter', { souris: true });
  gestes('#surf-splitter', { souris: true });
})();

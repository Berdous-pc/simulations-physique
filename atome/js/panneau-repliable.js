/* ══════════════════════════════════════════════════════════════════
   panneau-repliable.js
   La flèche du panneau (#btn-panneau) le replie, la flèche inverse
   (#btn-deplier), au même endroit, le rouvre.
   Auteur : Mathieu Berdous — berdouspc.com
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var main = document.getElementById('panel').parentElement;
  var replier = document.getElementById('btn-panneau'), rouvrir = document.getElementById('btn-deplier');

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
  }
  replier.addEventListener('click', basculer);
  rouvrir.addEventListener('click', basculer);
})();

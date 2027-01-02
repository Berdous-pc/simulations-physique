/* ══════════════════════════════════════════════════════════════════
   defilement.js
   Téléphone couché : barre de défilement au bon endroit.
   Safari (iPhone) décale ses barres de défilement de la largeur de
   l'encoche, même du côté où la page va jusqu'au bord : elles tombent
   alors au milieu du panneau. La feuille de style les masque donc dans
   ce cas (html[data-encoche], voir « IPHONE ET TACTILE »), et ce script
   dessine à leur place une barre fine, au bord de la zone qui défile.
   Comme celles du téléphone, elle ne sert qu'à se repérer et s'efface
   quand le défilement s'arrête. Sans effet ailleurs.
   Auteur : Mathieu Berdous — berdouspc.com
   ══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var barre = document.createElement('div'), fin = 0;
  barre.id = 'barre-defilement';
  document.body.appendChild(barre);

  // `scroll` ne remonte pas dans la page : on l'écoute à la descente (true)
  document.addEventListener('scroll', function (e) {
    var z = e.target;
    if (!document.documentElement.dataset.encoche || !z.getBoundingClientRect) return;
    var visible = z.clientHeight, total = z.scrollHeight;
    if (total <= visible + 1) return;                       // défilement horizontal
    var r = z.getBoundingClientRect(), course = visible - 6;
    var h = Math.max(24, course * visible / total);
    // Safari dépasse un instant les extrémités (effet élastique) : on borne
    var part = Math.min(1, Math.max(0, z.scrollTop / (total - visible)));
    barre.style.height = h + 'px';
    barre.style.left = (r.right - 6) + 'px';
    barre.style.top = (r.top + 3 + part * (course - h)) + 'px';
    barre.classList.add('visible');
    clearTimeout(fin);
    fin = setTimeout(function () { barre.classList.remove('visible'); }, 800);
  }, { capture: true, passive: true });
})();

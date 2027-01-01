// ══════════════════════════════════════════════════════════════════════
//  scene-compacte.js
//  Petite scène : la colonne de gauche (chronomètre et box source) devient
//  une barre en haut de la scène, à taille normale, et les boutons du haut
//  se rangent dans un menu « Outils ».
//
//  Deux classes sur #anim-area, posées par majModeScene() :
//    .compact      barre « Activer, Source ▾, chronomètre ». Même règle dans
//                  les trois onglets, pour que rien n'y change de place ;
//    .outils-menu  menu « Outils ▾ » : toujours en compact, et dès que les
//                  boutons ne tiennent plus sur une ligne.
//  Auteur : Mathieu Berdous — berdouspc.com
// ══════════════════════════════════════════════════════════════════════

var COMPACT_FENETRE = 500;   // px : téléphone, tenu droit (largeur) ou couché (hauteur)
var COMPACT_SCENE_H = 340;   // px : en dessous, la colonne deviendrait trop petite à lire

/** Choisit la présentation selon la place. Renvoie true si elle a changé. */
function majModeScene() {
    var scene = document.getElementById('anim-area');
    var h     = scene.clientHeight;
    if (h <= 0) return false;   // scène escamotée : on garde l'état courant

    var avant   = scene.classList.contains('compact') + '|' + scene.classList.contains('outils-menu');
    var compact = window.innerWidth <= COMPACT_FENETRE || window.innerHeight <= COMPACT_FENETRE ||
                  h < COMPACT_SCENE_H;
    scene.classList.toggle('compact', compact);

    // Largeur des boutons, mesurée hors du menu
    scene.classList.remove('outils-menu');
    var menu = compact || !_boutonsTiennent(scene);
    scene.classList.toggle('outils-menu', menu);

    if (compact + '|' + menu === avant) return false;
    fermerMenusScene();
    return true;
}

function _boutonsTiennent(scene) {
    var bande = document.getElementById('tube-top-btns');
    var style = getComputedStyle(bande);
    var place = scene.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    // Vagues : la bande est posée sur le bassin, la colonne source ne la gêne pas
    if (scene.classList.contains('vagues-layout')) place -= parseFloat(style.right) || 0;
    else place -= document.getElementById('anim-source-spacer').offsetWidth;

    var besoin = 0;
    document.querySelectorAll('#outils-liste .btn-tube-top').forEach(function(b) {
        if (b.offsetWidth) besoin += b.offsetWidth + 5;   // 5 px : gap de #tube-top-btns
    });
    return besoin - 5 <= place;
}

// ── Menus : 'outils', 'source' et 'chrono' (classe menu-… sur #anim-area) ──
var MENUS_SCENE = { outils: 'btn-outils', source: 'btn-source-menu', chrono: null };

/** Ferme les menus ouverts. Renvoie true s'il y en avait un. */
function fermerMenusScene() {
    var scene = document.getElementById('anim-area'), ouvert = false;
    Object.keys(MENUS_SCENE).forEach(function(nom) {
        if (scene.classList.contains('menu-' + nom)) ouvert = true;
        scene.classList.remove('menu-' + nom);
    });
    document.querySelectorAll('#anim-area [aria-expanded]').forEach(function(b) {
        b.setAttribute('aria-expanded', 'false');
    });
    return ouvert;
}

function basculerMenuSceneOndes(nom) {
    var scene = document.getElementById('anim-area');
    // Colonne complète : les réglages du chronomètre sont déjà affichés
    if (nom === 'chrono' && !scene.classList.contains('compact')) return;
    var dejaOuvert = scene.classList.contains('menu-' + nom);
    fermerMenusScene();
    if (dejaOuvert) return;
    scene.classList.add('menu-' + nom);
    var bouton = MENUS_SCENE[nom] ? '#' + MENUS_SCENE[nom] : '#chrono-' + activeTab + ' .chrono-plus';
    document.querySelector(bouton).setAttribute('aria-expanded', 'true');
}

// Un appui ailleurs ferme le menu. Ceux de la source et du chronomètre restent
// ouverts pendant qu'on touche à la barre : régler, activer, regarder l'onde.
document.addEventListener('pointerdown', function(e) {
    if (!e.target.closest('#source-col, #tube-top-btns')) fermerMenusScene();
}, true);
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') fermerMenusScene();
});

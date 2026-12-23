# Simulation pédagogique — Mathieu Berdous — CC BY-NC 4.0
"""Contrôle d'une page dans les deux langues (outil local, jamais chargé par le site).

    python i18n/controler.py <page> [page…] [--images dossier]

Ouvre la page française puis l'anglaise dans Chrome sans fenêtre, parcourt les onglets
et l'aide, lance toutes les notions, et affiche :
  - les erreurs JavaScript et les fichiers introuvables ;
  - les notions qui échouent ;
  - sur la page anglaise, les textes qui semblent restés en français (à juger : il y a
    de fausses alertes, comme « 1,000 dice »).
--images : enregistre aussi <page>-fr.png et <page>-en.png dans ce dossier.
Ne voit ni les débordements de boutons ni les modes test : les regarder à la main.
"""
import sys, os, re, json, base64, time
from concurrent.futures import ThreadPoolExecutor
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/') + '/'
sys.path.insert(0, RACINE + 'aide'); sys.stdout.reconfigure(encoding='utf-8')
import captures

# Posé avant les scripts de la page : note les erreurs et les textes dessinés sur les canvas
ESPION = """window.__erreurs = []; window.__textes = new Set();
addEventListener('error', e => __erreurs.push(e.message || 'introuvable : ' + (e.target.src || e.target.href || '')), true);
addEventListener('unhandledrejection', e => __erreurs.push('promesse : ' + (e.reason && e.reason.message || e.reason)));
{ const f = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function (t) { __textes.add(String(t)); return f.apply(this, arguments); }; }"""

PARCOURS = """(() => {
  let r = document.body.innerText + '\\n';
  r += [...document.querySelectorAll('[title],[aria-label],[placeholder]')].map(e => [e.title, e.ariaLabel, e.placeholder].join('\\n')).join('\\n');
  const aide = () => {
    if (typeof Aide === 'undefined') return;
    Aide.ouvrir();
    for (const b of [...document.querySelectorAll('.aide-item')]) { b.click(); r += '\\n' + document.querySelector('.aide-contenu').innerText; }
    Aide.fermer();
  };
  const onglets = [...document.querySelectorAll('.panel-main-tab')];
  if (onglets.length) onglets.forEach(o => { o.click(); r += '\\n' + document.body.innerText; aide(); }); else aide();
  return r;
})()"""

NOTIONS = """typeof NOTIONS_AIDE === 'undefined' ? '[]' : JSON.stringify(NOTIONS_AIDE.map(n => {
  try {
    const o = n.onglets && document.getElementById('tab-' + n.onglets[0]); if (o) o.click();
    n.illustrer(); return null;
  } catch (e) { return n.id + ' : ' + e.message; }
}))"""

FRANCAIS = re.compile(r"\b(le|la|les|des|du|une|est|avec|dans|sur|pour|par|et|un|en|non|oui|aucun)\b|[éèêàçùôîÉ]|\d,\d", re.I)
NORMAL = {'EN', 'Version française'}      # bouton de langue

def controler(page, langue, chemin, images):
    p = captures.Page('file:///' + RACINE + chemin + '/index.html')
    try:
        p.cmd('Page.addScriptToEvaluateOnNewDocument', source=ESPION)
        p.charger('0'); time.sleep(.5)
        if images:
            with open(os.path.join(images, '%s-%s.png' % (page, langue)), 'wb') as f:
                f.write(base64.b64decode(p.cmd('Page.captureScreenshot', format='png')['data']))
        textes = p.js(PARCOURS)
        notions = json.loads(p.js(NOTIONS)); time.sleep(.6)
        textes += '\n' + p.js("[...__textes].join('\\n')")
        erreurs = [e for e in json.loads(p.js('JSON.stringify([...new Set(__erreurs)])')) if 'goatcounter' not in e and 'gc.zgo' not in e]
    finally:
        p.fermer()
    r = ['  %s : %d notion(s) lancée(s), %d erreur(s)' % (langue, len(notions), len(erreurs))]
    r += ['    ERREUR ' + e for e in erreurs] + ['    NOTION EN ÉCHEC ' + n for n in notions if n]
    if langue != 'fr':
        lignes = dict.fromkeys(l.strip() for l in textes.split('\n') if FRANCAIS.search(l))
        r += ['    français ? « %s »' % l for l in lignes if l not in NORMAL]
    return '\n'.join(r)

def main():
    args = sys.argv[1:]; images = None
    if '--images' in args:
        i = args.index('--images'); images = args[i + 1]; del args[i:i + 2]; os.makedirs(images, exist_ok=True)
    pages = json.load(open(RACINE + 'i18n/pages.json', encoding='utf-8'))
    inconnues = [a for a in args if a not in pages]
    if not args or inconnues:
        sys.exit(__doc__ + '\nPages : ' + ', '.join(pages) + ('\nInconnue(s) : ' + ', '.join(inconnues) if inconnues else ''))
    travaux = [(p, l, c) for p in args for l, c in [('fr', p)] + [(l, l + '/' + a) for l, a in pages[p].items()]]
    with ThreadPoolExecutor(3) as ex:
        for (p, l, _), r in zip(travaux, ex.map(lambda t: controler(*t, images), travaux)):
            if l == 'fr': print('== ' + p)
            print(r, flush=True)

if __name__ == '__main__': main()

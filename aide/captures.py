# ═══════════════════════════════════════════════════════════════════════
#  Simulation pédagogique — Physique-Chimie Lycée
#  Auteur  : Mathieu Berdous
#  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
# ═══════════════════════════════════════════════════════════════════════
"""Images fléchées du mode d'emploi (outil local, jamais chargé par le site).

    python aide/captures.py radioactivite            toutes les images
    python aide/captures.py radioactivite outils-c   une seule
    python aide/captures.py refraction --langue en   celles de la page anglaise (i18n/)

Lit <page>/aide-captures.js, ouvre la page dans Chrome sans fenêtre, la met
dans l'état voulu, découpe la zone, dessine les flèches numérotées et écrit
<page>/images/aide/<id>.webp en double définition. À relancer après toute
modification visible de la page. Demande Chrome, Pillow et websocket-client.

Une capture : { id, preparer() (peut être async), attente (ms), cadre, marge, largeur, fleches }
  cadre    élément, sélecteur ou liste (rectangle qui les contient tous),
           ou fonction qui rend { x, y, w, h }
  panneau  à la place de cadre : titres des sections concernées, ou sélecteur d'une
           commande si la section n'a pas de titre. L'image montre
           tout le panneau, ces sections dépliées, les autres pliées et pâlies
  souris   fonction qui rend { x, y } : place la souris là avant la capture
  haut     hauteur de la fenêtre pour cette image (760 par défaut)
  coupe    avec panneau : ne garder que les sections concernées et le bord de
           leurs voisines (panneau trop long, comme celui de pression) ;
           un nombre au lieu de true : marge du bas, en px
  largeur  largeur affichée au plus, en px (sinon taille réelle). L'image
           est de toute façon limitée, flèches comprises : 700 × 440 px si elle
           est au moins 1,35 fois plus large que haute (placée au-dessus du texte),
           sinon 410 x 500 px (placée à côté)
  fleches  [numéro, cible, côté, longueur] : la cible est un élément, un
           sélecteur ou une fonction qui rend { x, y } ; le numéro se place
           du côté 'gauche', 'droite', 'haut' ou 'bas', à la longueur donnée,
           sinon juste à l'extérieur du cadre
"""
import base64, io, json, math, os, shutil, subprocess, sys, tempfile, time, urllib.request
import websocket
from PIL import Image, ImageDraw, ImageFont

CHROME = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
FENETRE = (1280, 760)
HAUT_PANNEAU = 1400                  # fenêtre assez haute pour ne jamais défiler
PANNEAU_MAX, PANNEAU_ECH = 520, 0.75 # hauteur visée d'un panneau, réduction au plus
ROUGE, BLANC = (208, 52, 44, 255), (255, 255, 255, 255)
RAYON, DEHORS, BORD = 11, 30, 4      # pastille, distance au cadre, bord de l'image
COTE = (410, 500)                    # taille maximale d'une image placée à côté du texte
DESSUS, GRAND = 1.35, (700, 440)     # placée au-dessus : largeur / hauteur minimale, taille maximale

OUTILS_JS = r'''
// Hasard toujours identique : relancer le script redonne la même image
{ let g = 12345; Math.random = () => (g = (g * 1103515245 + 12345) % 2147483648) / 2147483648; }
window.elAide = c => typeof c === 'string' ? document.querySelector(c) : c;
// Titres de section écrits en français dans aide-captures.js, page traduite comprise
window.titreAide = x => typeof trad === 'function' ? trad(x) : x;
window.sectionAide = titre => {
  const t = [...document.querySelectorAll('#panel-body .section-title')]
    .find(t => t.textContent.trim() === titreAide(titre) && t.getClientRects().length);
  const b = t.querySelector('.section-toggle');
  if (b && b.getAttribute('aria-expanded') === 'false') b.click();
  return t.closest('.panel-section');
};
// Ligne d'une commande (.param-row), et point d'un élément en fractions de sa taille
window.ligneAide = c => elAide(c).closest('.param-row');
window.pointAide = (c, fx, fy) => {
  const b = elAide(c).getBoundingClientRect();
  return { x: b.left + fx * b.width, y: b.top + fy * b.height };
};
// Panneau entier : déplie les sections voulues, plie et pâlit les autres
// (une section sans titre se désigne par le sélecteur d'une de ses commandes)
window.preparerPanneauAide = titres => {
  const trouves = new Set();
  for (const s of document.querySelectorAll('#panel-body .panel-section')) {
    if (!s.getClientRects().length || s.querySelector('.panel-section')) continue;
    const t = [...s.querySelectorAll('.section-title')].find(t => t.getClientRects().length);
    const noms = titres.filter(x => (t && t.textContent.trim() === titreAide(x)) || (/^[.#]/.test(x) && s.querySelector(x)));
    noms.forEach(x => trouves.add(x));
    const b = t && t.querySelector('.section-toggle');
    if (b && (b.getAttribute('aria-expanded') === 'true') !== noms.length > 0) b.click();
    if (!noms.length) s.style.opacity = 0.4;
  }
  const absents = titres.filter(x => !trouves.has(x));
  if (absents.length) throw new Error('Section absente : ' + absents.join(', '));
};
// Du haut du panneau (onglets compris) au bas de la dernière section
window.rectPanneauAide = () => {
  const p = document.getElementById('panel').getBoundingClientRect();
  const bas = Math.max(...[...document.querySelectorAll('#panel-body .panel-section')]
    .map(s => s.getBoundingClientRect().bottom));
  return { x: p.left, y: p.top, w: p.width, h: bas + 10 - p.top };
};
// Sections concernées seules, avec le bord pâli de leurs voisines
window.rectCoupeAide = bas => {
  const p = rectPanneauAide(), v = [...document.querySelectorAll('#panel-body .panel-section')]
    .filter(s => s.getClientRects().length && !s.querySelector('.panel-section') && s.style.opacity !== '0.4')
    .map(s => s.getBoundingClientRect());
  const y = Math.max(p.y, Math.min(...v.map(b => b.top)) - 34);
  return { x: p.x, y, w: p.w, h: Math.min(p.y + p.h, Math.max(...v.map(b => b.bottom)) + bas) - y };
};
window.mesurerAide = c => {
  const r = x => { const e = elAide(x), b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
  let k = c.panneau ? (c.coupe ? rectCoupeAide(c.coupe === true ? 34 : c.coupe) : rectPanneauAide()) : typeof c.cadre === 'function' ? c.cadre() : c.cadre;
  if (k.w) k = [k.x, k.y, k.x + k.w, k.y + k.h];
  else {
    const t = (Array.isArray(k) ? k : [k]).map(r), m = c.marge === undefined ? 6 : c.marge;
    k = [Math.min(...t.map(a => a[0])) - m, Math.min(...t.map(a => a[1])) - m,
         Math.max(...t.map(a => a[2])) + m, Math.max(...t.map(a => a[3])) + m];
  }
  const f = c.fleches.map(([n, cible, cote, l]) => {
    const e = typeof cible === 'function' ? cible() : cible;
    if (typeof e !== 'string' && !(e instanceof Element)) return { n, cote, l, x: e.x, y: e.y };
    const [g, h, d, b] = r(e);
    return { n, cote, l, x: cote === 'gauche' ? g : cote === 'droite' ? d : (g + d) / 2,
                         y: cote === 'haut' ? h : cote === 'bas' ? b : (h + b) / 2 };
  });
  return JSON.stringify({ cadre: k, fleches: f, largeur: c.largeur || 0, panneau: !!c.panneau });
};
'''


class Page:
    def __init__(self, url):
        self.profil = tempfile.mkdtemp(prefix='captures-')
        self.proc = subprocess.Popen([
            CHROME, '--headless=new', '--remote-debugging-port=0', '--remote-allow-origins=*',
            '--user-data-dir=' + self.profil, '--allow-file-access-from-files', '--no-first-run',
            '--hide-scrollbars', 'about:blank'],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        f = os.path.join(self.profil, 'DevToolsActivePort')
        for _ in range(100):
            if os.path.exists(f) and open(f).read().count('\n'): break
            time.sleep(0.1)
        port = open(f).readline().strip()
        onglets = json.load(urllib.request.urlopen('http://127.0.0.1:%s/json' % port))
        cible = next(o for o in onglets if o['type'] == 'page')
        self.ws = websocket.create_connection(cible['webSocketDebuggerUrl'], timeout=20)
        self.n, self.url = 0, url
        self.cmd('Page.enable'); self.cmd('Network.enable')
        self.cmd('Network.setBlockedURLs', urls=['http://*', 'https://*'])   # ni statistiques ni réseau

    def cmd(self, methode, **p):
        self.n += 1
        self.ws.send(json.dumps({'id': self.n, 'method': methode, 'params': p}))
        while True:
            m = json.loads(self.ws.recv())
            if m.get('id') == self.n:
                if 'error' in m: raise RuntimeError(m['error'])
                return m['result']

    def js(self, code):
        r = self.cmd('Runtime.evaluate', expression=code, awaitPromise=True)
        if 'exceptionDetails' in r: raise RuntimeError(r['exceptionDetails'])
        return r['result'].get('value')

    def charger(self, config, hauteur=FENETRE[1]):
        self.cmd('Emulation.setDeviceMetricsOverride', width=FENETRE[0], height=hauteur,
                 deviceScaleFactor=2, mobile=False)
        self.cmd('Page.navigate', url=self.url)
        for _ in range(100):
            time.sleep(0.1)
            if self.js("location.href !== 'about:blank' && document.readyState === 'complete'"): break
        time.sleep(0.3)
        self.js("document.querySelector('.aide-invitation')?.remove()")   # message de première visite
        self.js(OUTILS_JS); self.js(config)

    def fermer(self):
        try: self.cmd('Browser.close')
        except Exception: pass
        try: self.proc.wait(10)
        except Exception: self.proc.kill()
        shutil.rmtree(self.profil, ignore_errors=True)


def placer_fleches(m, ech):
    """Flèches à cette échelle, coin haut gauche, taille de la page réduite, taille de l'image."""
    g, h, d, b = m['cadre']
    L, H = round((d - g) * ech), round((b - h) * ech)
    fl = []
    for f in m['fleches']:
        x, y, l, c = (f['x'] - g) * ech, (f['y'] - h) * ech, f.get('l'), f['cote']
        px, py = x, y
        if   c == 'gauche': px = x - l if l else -DEHORS
        elif c == 'droite': px = x + l if l else L + DEHORS
        elif c == 'haut':   py = y - l if l else -DEHORS
        else:               py = y + l if l else H + DEHORS
        fl.append((f['n'], px, py, x, y))
    r = RAYON + BORD
    x0, y0 = min([0] + [f[1] - r for f in fl]), min([0] + [f[2] - r for f in fl])
    x1, y1 = max([L] + [f[1] + r for f in fl]), max([H] + [f[2] + r for f in fl])
    return fl, (x0, y0), (L, H), (math.ceil(x1 - x0), math.ceil(y1 - y0))


def flecher(img, m):
    """Dessine les flèches sur l'image du cadre. Tout est dessiné en x4 puis réduit."""
    g, h, d, b = m['cadre']
    ech = min(1, m['largeur'] / (d - g)) if m['largeur'] else 1       # px affichés par px de page
    if m['panneau']: ech = max(PANNEAU_ECH, min(1, PANNEAU_MAX / (b - h)))
    else:
        def reduire(e, lmax, hmax):
            while True:
                l, k = placer_fleches(m, e)[3]
                if l <= lmax and k <= hmax: return e, l, k
                e *= 0.995
        e, l, k = reduire(ech, 1e9, 1e9)
        if l > 420 and l >= DESSUS * k: e, l, k = reduire(1, *GRAND)
        if l <= 420 or l < DESSUS * k: e, l, k = reduire(ech, *COTE)
        ech = e
    fl, (x0, y0), (L, H), T = placer_fleches(m, ech)
    Z = 4
    fond = Image.new('RGBA', (T[0] * Z, T[1] * Z), (0, 0, 0, 0))
    ox, oy = round(-x0 * Z), round(-y0 * Z)
    fond.paste(img.convert('RGBA').resize((L * Z, H * Z), Image.LANCZOS), (ox, oy))
    t = ImageDraw.Draw(fond)
    t.rectangle([ox, oy, ox + L * Z - 1, oy + H * Z - 1], outline=(176, 168, 152, 255), width=Z)
    police = ImageFont.truetype(r'C:\Windows\Fonts\segoeuib.ttf', 15 * Z)
    P = lambda x, y: ((x - x0) * Z, (y - y0) * Z)
    for passe in (0, 1):                       # liseré blanc, puis flèche rouge
        e, coul = (2, BLANC) if passe == 0 else (0, ROUGE)
        for n, px, py, x, y in fl:
            lg = math.hypot(x - px, y - py); ux, uy = (x - px) / lg, (y - py) / lg
            bx, by = x - 10 * ux, y - 10 * uy          # base de la pointe
            t.line([P(px, py), P(bx, by)], fill=coul, width=round((2.6 + 2 * e) * Z))
            k = 6 + 1.5 * e
            t.polygon([P(x + e * ux * 1.5, y + e * uy * 1.5),
                       P(bx - e * ux - k * uy, by - e * uy + k * ux),
                       P(bx - e * ux + k * uy, by - e * uy - k * ux)], fill=coul)
            cx, cy = P(px, py); R = (RAYON + e) * Z
            t.ellipse([cx - R, cy - R, cx + R, cy + R], fill=coul)
            if passe: t.text((cx, cy), str(n), fill=BLANC, font=police, anchor='mm')
    return fond.resize((T[0] * 2, T[1] * 2), Image.LANCZOS)


def main():
    args, langue = sys.argv[1:], None
    if '--langue' in args:
        i = args.index('--langue'); langue = args[i + 1]; del args[i:i + 2]
    page, voulus = args[0].strip('/\\'), args[1:]
    racine = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    dossier = vue = os.path.join(racine, page)
    if langue:                                 # page fabriquée par i18n/generer.py
        with open(os.path.join(racine, 'i18n', 'pages.json'), encoding='utf-8') as f:
            vue = os.path.join(racine, langue, json.load(f)[page][langue])
    config = open(os.path.join(dossier, 'aide-captures.js'), encoding='utf-8').read()
    sortie = os.path.join(vue, 'images', 'aide'); os.makedirs(sortie, exist_ok=True)
    p = Page('file:///' + os.path.join(vue, 'index.html').replace('\\', '/'))
    rate = False
    try:
        p.charger(config)
        ids = json.loads(p.js('JSON.stringify(CAPTURES_AIDE.map(c => [c.id, !!c.panneau, c.haut || 0]))'))
        for i, (ident, panneau, haut) in enumerate(ids):
            if voulus and ident not in voulus: continue
            try:
                p.charger(config, haut or (HAUT_PANNEAU if panneau else FENETRE[1]))   # page neuve pour chaque image
                att = p.js('(async c => { if (c.preparer) await c.preparer(); if (c.panneau) preparerPanneauAide(c.panneau); return c.attente || 0; })(CAPTURES_AIDE[%d])' % i)
                time.sleep(0.25 + att / 1000)
                sou = p.js('(c => c.souris ? JSON.stringify(c.souris()) : "")(CAPTURES_AIDE[%d])' % i)
                if sou:
                    sou = json.loads(sou)
                    for d in (3, 0):               # deux mouvements : entrée puis arrêt
                        p.cmd('Input.dispatchMouseEvent', type='mouseMoved', x=sou['x'] + d, y=sou['y'])
                    time.sleep(0.25)
                m = json.loads(p.js('mesurerAide(CAPTURES_AIDE[%d])' % i))
                g, h, d, b = m['cadre']
                png = base64.b64decode(p.cmd('Page.captureScreenshot', format='png', captureBeyondViewport=False,
                                             clip=dict(x=g, y=h, width=d - g, height=b - h, scale=1))['data'])
                img = flecher(Image.open(io.BytesIO(png)), m)
                f = os.path.join(sortie, ident + '.webp')
                img.save(f, 'WEBP', quality=88, method=6)
                print('%-16s %4d x %-4d %3d ko' % (ident, img.width // 2, img.height // 2, os.path.getsize(f) // 1024))
            except Exception as e:             # une image ratée n'arrête pas les autres
                print('ÉCHEC', ident, str(e)[:400]); rate = True
    finally:
        p.fermer()
    sys.exit(1 if rate else 0)


if __name__ == '__main__':
    main()

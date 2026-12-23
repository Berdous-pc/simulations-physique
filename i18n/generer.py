# ═══════════════════════════════════════════════════════════════════════
#  Simulation pédagogique — Physique-Chimie Lycée
#  Auteur  : Mathieu Berdous
#  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
# ═══════════════════════════════════════════════════════════════════════
"""Pages traduites (outil local, jamais chargé par le site). Voir i18n/METHODE.md.

    python i18n/generer.py                toutes les pages de i18n/pages.json
    python i18n/generer.py refraction     une seule
    python i18n/generer.py --verifier     ne rien écrire, seulement contrôler

Lit <page>/index.html et les dictionnaires, écrit <langue>/<adresse>/index.html
avec les textes déjà traduits. Puis liste, pour chaque page :
  - les textes sans traduction (ils s'affichent en français) ;
  - les traductions qui ne servent plus (leur texte français a changé) ;
  - les images d'aide à refaire, et les balises oubliées dans la page française.
Code de sortie 1 s'il reste quelque chose à faire. Python seul, sans module.
"""
import html, json, os, posixpath, re, sys

SITE = 'https://berdouspc.com/'
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ATTRIBUTS = ('title', 'aria-label', 'placeholder', 'alt')
# Infobulle du bouton de langue de la page traduite : retour au français
RETOUR = {'en': 'Version française'}


def lire(*chemin):
    with open(os.path.join(RACINE, *chemin), encoding='utf-8') as f: return f.read()

def cle(s): return re.sub(r'\s+', ' ', s).strip()

def a_traduire(s):
    """Vrai si le texte contient des mots (ni nombre avec unité, ni symbole seul)."""
    return re.search(r'[^\W\d_]{2}', re.sub(r'[\d,.]+\s*(nm|cm|mm|m|s|ms|Hz|kHz|V|A|K|Pa|kPa|mol|L|mL|g|kg)\b', '', s)) is not None

def dictionnaire(*chemin):
    """Objet JSON donné à I18n.ajouter({ … }) ; les lignes de commentaire // sont permises."""
    brut = lire(*chemin)
    corps = brut[brut.index('I18n.ajouter(') + len('I18n.ajouter('):brut.rindex(')')]
    corps = re.sub(r'(?m)^\s*//.*$', '', corps)
    def objet(paires):
        d = {}
        for k, v in paires:
            if cle(k) in d: sys.exit('%s : clé en double « %s »' % ('/'.join(chemin), k))
            d[cle(k)] = v
        return d
    try: return json.loads(corps, object_pairs_hook=objet)
    except json.JSONDecodeError as e: sys.exit('%s : %s' % ('/'.join(chemin), e))


# ── Textes des scripts ────────────────────────────────────────────────
CHAINE = r"""'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`"""

def valeur(litteral):
    return re.sub(r'\\(u[0-9a-fA-F]{4}|.)', lambda m: chr(int(m[1][1:], 16)) if len(m[1]) == 5
                  else {'n': '\n', 't': '\t'}.get(m[1], m[1]), litteral[1:-1])

def textes_js(code, nom='trad'):
    """Arguments littéraux de trad('…')"""
    return [valeur(m[1]) for m in re.finditer(r'\b' + nom + r'\(\s*(' + CHAINE + ')', code)]

def textes_aide(code):
    """Champs de js/aide-contenu.js que aide.js traduit lui-même."""
    r = textes_js(code)
    r += [valeur(m[1]) for m in re.finditer(r'\b(?:titre|resume|note|motsCles|famille)\s*:\s*(' + CHAINE + ')', code)]
    for m in re.finditer(r'\b(?:parametres|reglages|sections)\s*:\s*\[((?:\s*(?:' + CHAINE + r')\s*,?)*)\s*\]', code):
        r += [valeur(x) for x in re.findall(CHAINE, m[1])]
    for m in re.finditer(r'\bhtml\s*:\s*(' + CHAINE + ')', code):
        r += [p for _, p in re.findall(r'<(p|td|th)\b[^>]*>(.*?)</\1>', valeur(m[1]), re.S)]
    return r


# ── Page HTML ─────────────────────────────────────────────────────────
def traduire_page(page, langue, adresse, d, vus):
    """Page traduite ; les textes rencontrés sont ajoutés à vus."""
    def T(s):
        k = cle(s)
        if re.fullmatch(r'\W*\d+,\d+\W*', k): return s.replace(',', '.')
        if not a_traduire(k): return s
        vus.append(k)
        return d.get(k, k)

    def texte(s):
        m = re.fullmatch(r'(\s*)(.*?)(\s*)', s, re.S)
        if not m[2]: return s
        k = html.unescape(m[2])
        return m[1] + html.escape(T(k), quote=False) + m[3]

    def chemin(u):
        if re.match(r'([a-z]+:|//|#)', u) or not u: return u
        if u == '../': return '../../'      # accueil français, tant que l'accueil n'est pas traduit
        r = posixpath.normpath(posixpath.join(page, u))
        return '../../' + r + ('/' if u.endswith('/') else '')

    url_fr, url = SITE + page + '/', '%s%s/%s/' % (SITE, langue, adresse)

    def balise(b):
        if b.startswith('<html'): return b.replace('lang="fr"', 'lang="%s"' % langue)
        if 'rel="canonical"' in b: return b.replace(url_fr, url)
        if 'panel-pied-langue' in b:        # bouton de langue : vers la page française
            return ('<a class="panel-pied-btn panel-pied-langue" href="../../%s/" hreflang="fr" lang="fr" title="%s">'
                    % (page, RETOUR[langue]))
        def attribut(m):
            nom, v = m[1], html.unescape(m[2])
            if nom in ATTRIBUTS and 'hreflang' not in b: v = T(v)
            elif nom == 'content' and 'name="description"' in b: v = T(v)
            elif nom in ('src', 'href'): v = chemin(v)
            else: return m[0]
            return '%s="%s"' % (nom, html.escape(v, quote=True).replace('&#x27;', "'"))
        return re.sub(r'(?<![\w-])([a-z-]+)="([^"]*)"', attribut, b)

    source = lire(page, 'index.html')
    # Le contenu du bouton de langue est remplacé d'un bloc
    source = re.sub(r'(<a [^>]*panel-pied-langue[^>]*>).*?</a>', r'\1@@0@@</a>', source, flags=re.S)
    source = re.sub(r'\s*<!--(?:(?!-->|Licence).)*-->', '', source, flags=re.S)    # commentaires, sauf la signature
    sortie, dans_script = [], False
    for m in re.finditer(r'<!--.*?-->|<!DOCTYPE[^>]*>|</?[a-zA-Z](?:[^>"\']|"[^"]*"|\'[^\']*\')*>|[^<]+|<', source, re.S):
        b = m[0]
        if b.startswith('<!'): sortie.append(b)
        elif re.match(r'</?[a-zA-Z]', b):
            sortie.append(balise(b))
            if re.match(r'<(script|style)\b', b): dans_script = True
            if re.match(r'</(script|style)', b): dans_script = False
        else: sortie.append(b if dans_script else texte(b))
    s = ''.join(sortie).replace('@@0@@', DRAPEAUX[langue])
    s = s.replace('<html ', '<!-- Page fabriquée par i18n/generer.py à partir de %s/index.html : ne pas la modifier. -->\n<html ' % page, 1)
    # Dictionnaires, juste après le socle
    socle = '<script src="../../i18n/i18n.js"></script>'
    s = s.replace(socle, '\n'.join([socle, '<script src="../../i18n/%s.js"></script>' % langue,
                                    '<script src="../../%s/i18n/%s.js"></script>' % (page, langue)]), 1)
    return s

# Bouton de langue : drapeau et code de la langue AFFICHÉE (la page française porte les siens)
DRAPEAUX = {'en': '<svg viewBox="0 0 60 40" aria-hidden="true"><rect width="60" height="40" fill="#012169"/><path d="M0 0 60 40M60 0 0 40" stroke="#fff" stroke-width="8"/><path d="M0 0 60 40M60 0 0 40" stroke="#C8102E" stroke-width="4"/><path d="M30 0V40M0 20H60" stroke="#fff" stroke-width="13"/><path d="M30 0V40M0 20H60" stroke="#C8102E" stroke-width="7"/></svg>EN'}


def controler_source(page, langues):
    """Ce que la page française doit contenir pour être reliée à ses traductions."""
    s, plan, r = lire(page, 'index.html'), lire('sitemap.xml'), []
    scripts = re.findall(r'<script src="([^"]*)"', s)
    if not scripts or scripts[0] != '../i18n/i18n.js': r.append('../i18n/i18n.js doit être le premier script')
    if 'panel-pied-langue' not in s: r.append('bouton de langue absent')
    urls = {'fr': SITE + page + '/'}
    urls.update({l: '%s%s/%s/' % (SITE, l, a) for l, a in langues.items()})
    urls['x-default'] = urls.get('en', urls['fr'])
    for l, u in urls.items():
        b = '<link rel="alternate" hreflang="%s" href="%s">' % (l, u)
        if b not in s: r.append('à ajouter dans <head> : ' + b)
        if '<loc>%s</loc>' % u not in plan: r.append('absent de sitemap.xml : ' + u)
    return r


def main():
    verifier = '--verifier' in sys.argv
    voulues = [a.strip('/\\') for a in sys.argv[1:] if not a.startswith('--')]
    pages = json.loads(lire('i18n', 'pages.json'))
    inconnues = [p for p in voulues if p not in pages]
    if inconnues: sys.exit('Absent de i18n/pages.json : ' + ', '.join(inconnues))
    reste = 0

    def signaler(titre, lignes):
        nonlocal reste
        if not lignes: return
        reste += len(lignes)
        print('  %s (%d)' % (titre, len(lignes)))
        for l in lignes: print('    · ' + l)

    for page, langues in pages.items():
        if voulues and page not in voulues: continue
        signaler_source = controler_source(page, langues)
        js = os.path.join(RACINE, page, 'js')
        for langue, adresse in langues.items():
            print('%s → %s/%s/' % (page, langue, adresse))
            signaler('Page française', signaler_source)
            commun, propre = dictionnaire('i18n', langue + '.js'), dictionnaire(page, 'i18n', langue + '.js')
            vus = []
            s = traduire_page(page, langue, adresse, {**commun, **propre}, vus)
            for f in sorted(os.listdir(js)):
                if f.endswith('.js'):
                    code = lire(page, 'js', f)
                    vus += textes_aide(code) if f == 'aide-contenu.js' else textes_js(code)
            vus = list(dict.fromkeys(cle(v) for v in vus))
            signaler('Sans traduction', [v for v in vus if a_traduire(v) and v not in commun and v not in propre])
            signaler('Traductions inutiles', [k for k in propre if k not in vus])

            fr, tr = os.path.join(RACINE, page, 'images', 'aide'), os.path.join(RACINE, langue, adresse, 'images', 'aide')
            if os.path.isdir(fr):
                signaler('Images à faire : python aide/captures.py %s --langue %s' % (page, langue),
                         [f for f in sorted(os.listdir(fr)) if not os.path.exists(os.path.join(tr, f))])

            cible = os.path.join(RACINE, langue, adresse, 'index.html')
            ancien = lire(langue, adresse, 'index.html') if os.path.exists(cible) else None
            if ancien == s: print('  page à jour')
            elif verifier: signaler('Page à refaire', ['relancer sans --verifier'])
            else:
                os.makedirs(os.path.dirname(cible), exist_ok=True)
                with open(cible, 'w', encoding='utf-8') as f: f.write(s)
                print('  page écrite')

    # Textes du menu d'aide et des sections repliables, traduits dans i18n/<langue>.js
    if not voulues:
        for langue in sorted({l for x in pages.values() for l in x}):
            communs = lire('aide', 'aide.js') + lire('refraction', 'js', 'sections-repliables.js')
            d = dictionnaire('i18n', langue + '.js')
            signaler('Aide commune, sans traduction (%s)' % langue, [v for v in dict.fromkeys(textes_js(communs, 'T')) if cle(v) not in d])
    print('Rien à signaler.' if not reste else '%d point(s) à traiter.' % reste)
    sys.exit(1 if reste else 0)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()

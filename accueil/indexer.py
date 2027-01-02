# ═══════════════════════════════════════════════════════════════════════
#  Simulation pédagogique — Physique-Chimie Lycée
#  Auteur  : Mathieu Berdous
#  Licence : CC BY-NC 4.0 — https://creativecommons.org/licenses/by-nc/4.0/
# ═══════════════════════════════════════════════════════════════════════
"""Index de la recherche de l'accueil (outil local, jamais chargé par le site).

    python accueil/indexer.py                 toutes les pages
    python accueil/indexer.py refraction      une ou plusieurs pages, les autres sont gardées
    python accueil/indexer.py --verifier      ne rien écrire, seulement contrôler

Ouvre chaque page dans Chrome sans fenêtre, lit ses notions (js/aide-contenu.js) dans
la langue de la page, et écrit accueil/notions-<langue>.js. À relancer après toute
modification d'une notion ou de sa traduction. Code de sortie 1 si --verifier trouve
un index qui n'est plus à jour.
"""
import json, os, re, sys, time
from concurrent.futures import ThreadPoolExecutor
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\', '/') + '/'
sys.path.insert(0, RACINE + 'aide'); sys.stdout.reconfigure(encoding='utf-8')
import captures

ENTETE = '''// Simulation pédagogique — Mathieu Berdous — CC BY-NC 4.0
// Fichier fabriqué par accueil/indexer.py : ne pas le modifier.
// Notions de l'aide trouvées par la recherche de l'accueil, chargées au premier usage.
'''

# Les pages sans notion donnent les mots-clés de leur mode d'emploi, rattachés à leurs cartes
LIRE = """JSON.stringify({
  notions: (typeof NOTIONS_AIDE === 'undefined' ? [] : NOTIONS_AIDE).map(n => ({
    id: n.id, idEn: n.idEn, onglet: (n.onglets || [''])[0], titre: n.titre, niveaux: n.niveaux || [],
    mots: [n.famille, n.motsCles].filter(Boolean).join(' '), resume: n.resume || '' })),
  rubriques: (typeof RUBRIQUES_AIDE === 'undefined' ? [] : RUBRIQUES_AIDE).map(r => ({ onglets: r.onglets || [], mots: r.motsCles || '' }))
})"""


def lire(chemin):
    with open(RACINE + chemin, encoding='utf-8') as f: return f.read()

def cartes(page):
    """Cartes de la page sur l'accueil : onglet → adresse (« » pour une carte sans onglet)."""
    return {m[2] or '': m[1] for m in re.finditer(r'href="(%s/(?:#|\?tab=)?([\w-]*))"' % page, lire('index.html'))}

def lire_page(p, chemin):
    p.url = 'file:///' + RACINE + chemin + '/index.html'
    p.cmd('Page.navigate', url=p.url)
    for _ in range(150):
        time.sleep(0.1)
        if p.js("location.pathname.endsWith(%s) && document.readyState === 'complete'" % json.dumps('/' + chemin + '/index.html')): break
    else: raise RuntimeError('page non chargée : ' + chemin)
    return json.loads(p.js(LIRE))

def indexer(travail):
    """Notions et mots-clés d'une page dans une langue."""
    p, page, langue, adresse = travail
    d = lire_page(p, page if langue == 'fr' else langue + '/' + adresse)
    dispo, notions, mots = cartes(page), [], {}
    traduire = lambda href: adresse + href[len(page):]
    for n in d['notions']:
        href = dispo.get(n['onglet'], dispo.get(''))
        if href is None: sys.exit('%s : pas de carte pour la notion « %s »' % (page, n['id']))
        lien = '%s/?notion=%s' % (adresse, n['id']) if langue == 'fr' else '%s/?topic=%s' % (adresse, n['idEn'])
        e = {'lien': lien, 'carte': traduire(href), 'titre': n['titre'], 'mots': n['mots'], 'resume': n['resume']}
        if n['niveaux']: e['niveaux'] = n['niveaux']
        notions.append(e)
    if not notions:
        for onglet, href in dispo.items():
            m = ' '.join(r['mots'] for r in d['rubriques'] if not onglet or not r['onglets'] or onglet in r['onglets'])
            mots[traduire(href)] = ' '.join(dict.fromkeys(m.split()))
    return notions, mots

def ancien(langue):
    f = 'accueil/notions-%s.js' % langue
    if not os.path.exists(RACINE + f): return {'notions': [], 'cartes': {}}
    s = lire(f)
    return json.loads(s[s.index('= ') + 2:s.rindex(';')])

def main():
    verifier = '--verifier' in sys.argv
    voulues = [a.strip('/\\') for a in sys.argv[1:] if not a.startswith('--')]
    pages = json.loads(lire('i18n/pages.json'))
    inconnues = [p for p in voulues if p not in pages]
    if inconnues: sys.exit('Absent de i18n/pages.json : ' + ', '.join(inconnues))
    travaux = [(p, l, a) for p in pages if not voulues or p in voulues for l, a in [('fr', p), *pages[p].items()]]

    # Quatre Chrome au plus, réutilisés d'une page à l'autre
    nb = min(4, len(travaux))
    def lot(i):
        nav = captures.Page('about:blank')
        try: return {t: indexer((nav, *t)) for t in travaux[i::nb]}
        finally: nav.fermer()
    lus = {}
    with ThreadPoolExecutor(nb) as ex:
        for r in ex.map(lot, range(nb)): lus.update(r)

    perimes = 0
    for langue in ['fr', *sorted({l for x in pages.values() for l in x})]:
        avant, notions, mots = ancien(langue), [], {}
        for p in pages:
            a = p if langue == 'fr' else pages[p].get(langue)
            if a is None: continue
            if (p, langue, a) in lus: n, m = lus[p, langue, a]
            else:
                n = [e for e in avant['notions'] if e['lien'].startswith(a + '/')]
                m = {c: v for c, v in avant['cartes'].items() if c.startswith(a + '/')}
            notions += n; mots.update(m)
        lignes = lambda x: ',\n    '.join(x)
        j = lambda x: json.dumps(x, ensure_ascii=False)
        s = ENTETE + 'const INDEX_ACCUEIL = {\n  "notions": [\n    %s\n  ],\n  "cartes": {\n    %s\n  }\n};\n' % (
            lignes(map(j, notions)), lignes('%s: %s' % (j(c), j(v)) for c, v in mots.items()))
        f = 'accueil/notions-%s.js' % langue
        a_jour = os.path.exists(RACINE + f) and lire(f) == s
        if not a_jour and not verifier:
            with open(RACINE + f, 'w', encoding='utf-8') as x: x.write(s)
        perimes += not a_jour
        print('%s : %d notions, %d Ko, %s' % (f, len(notions), len(s.encode()) // 1024,
              'à jour' if a_jour else 'à refaire' if verifier else 'écrit'))
    sys.exit(1 if verifier and perimes else 0)


if __name__ == '__main__': main()

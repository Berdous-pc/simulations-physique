# Simulation pédagogique — Mathieu Berdous — CC BY-NC 4.0
"""Aperçus anglais des cartes de l'accueil (outil local, jamais chargé par le site).

    python i18n/apercus.py [nom…]     écrit assets/previews/en/<nom>.jpg

Même taille que l'aperçu français. Un aperçu sans texte n'a pas besoin d'y être :
generer.py reprend alors l'image française. Ajouter une ligne à L par carte.
"""
import sys,base64,io,time
import os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace('\\','/')+'/'
sys.path.insert(0,R+'aide'); sys.stdout.reconfigure(encoding='utf-8')
import captures as c
from PIL import Image
os.makedirs(R+'assets/previews/en',exist_ok=True)
# nom, page anglaise, canvas à cadrer, réglages, attente (s)
L=[('refraction-snell','refraction','canvas-snell',"setMainTab('snell-descartes')",.5),
('refraction-prisme','refraction','canvas-prisme',"setMainTab('prisme')",.5),
('lentille','converging-lens','cv',"reglerLentilleAide({ecranAuto:true,f:sim.f||10,AB:sim.h*0.65});setZoom(0.85);applyScale();compute();draw()",.8),
('doppler-principe','doppler-effect','canvas-profil',"setMainTab('demonstration');setModeD('demo');setRendu('vague');allerA(5.3)",.8),
('doppler-effet','doppler-effect','canvas-dessus',"setMainTab('vue-de-dessus');reglerDessusAide({vE:150,fE:500,ralenti:4,calibre:1,scopeE:true,scopeR:true,E:[2,0],R:[8,0]});vdBasculerLecture()",7.3),
('interferences-1d','wave-interference','prin',"setMainTab('principe');NOTIONS_AIDE[0].illustrer();setPrinRepresentation('signal');curseurAide('sl-lambda-prin',0.6);_prinSetDragPos('M',2.6,true);togglePausePrincipe()",2.4)]
for n,p,cv,js,att in L:
    if len(sys.argv)>1 and n not in sys.argv[1:]: continue
    w,h=Image.open(R+'assets/previews/%s.jpg'%n).size
    g=c.Page('file:///'+R+'en/'+p+'/index.html')
    try:
        g.charger('0'); B="(e=>{const b=(e||document.querySelector('canvas')).getBoundingClientRect();return [b.left,b.top,b.width,b.height].join()})(document.getElementById('%s')||[...document.querySelectorAll('canvas')].filter(x=>x.getBoundingClientRect().width>200).pop())"%cv
        W,H=1080,760
        for _ in range(3):
            g.cmd('Emulation.setDeviceMetricsOverride',width=int(W),height=int(H),deviceScaleFactor=2,mobile=False); time.sleep(.3)
            if _==0: g.js(js.split(';')[0]); time.sleep(.2)
            b=[float(x) for x in g.js(B).split(',')]; W+=w-b[2]; H+=h-b[3]
        g.js(js); time.sleep(att); b=[float(x) for x in g.js(B).split(',')]
        d=g.cmd('Page.captureScreenshot',format='png',clip=dict(x=b[0],y=b[1],width=b[2],height=b[3],scale=1))['data']
        Image.open(io.BytesIO(base64.b64decode(d))).convert('RGB').resize((w,h),Image.LANCZOS).save(R+'assets/previews/en/%s.jpg'%n,quality=82); print(n,w,h,b)
    except Exception as e: print(n,'ÉCHEC',str(e)[:300])
    finally: g.fermer()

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
# Champ uniforme : cache les commandes posées sur la scène
SCENE_SEULE="document.head.insertAdjacentHTML('beforeend','<style>#scene-outils,#anim-area>*:not(#anim-canvas){opacity:0!important}</style>');"
# nom, page anglaise, canvas (id) ou sélecteur CSS à cadrer, réglages, attente (s), page française
# (facultatif : son aide-captures.js est chargé, pour ses fonctions de mise en place). La première
# instruction des réglages est jouée deux fois (choix de l'onglet) : pas de bouton à bascule en premier.
L=[('refraction-snell','refraction','canvas-snell',"setMainTab('snell-descartes')",.5),
('refraction-prisme','refraction','canvas-prisme',"setMainTab('prisme')",.5),
('lentille','converging-lens','cv',"reglerLentilleAide({ecranAuto:true,f:sim.f||10,AB:sim.h*0.65});setZoom(0.85);applyScale();compute();draw()",.8),
('doppler-principe','doppler-effect','canvas-profil',"setMainTab('demonstration');setModeD('demo');setRendu('vague');allerA(5.3)",.8),
('doppler-effet','doppler-effect','canvas-dessus',"setMainTab('vue-de-dessus');reglerDessusAide({vE:150,fE:500,ralenti:4,calibre:1,scopeE:true,scopeR:true,E:[2,0],R:[8,0]});vdBasculerLecture()",7.3),
('interferences-1d','wave-interference','prin',"setMainTab('principe');NOTIONS_AIDE[0].illustrer();setPrinRepresentation('signal');curseurAide('sl-lambda-prin',0.6);_prinSetDragPos('M',2.6,true);togglePausePrincipe()",2.4),
('derivee','derivative','canvas-courbe',"0;NOTIONS_AIDE[0].illustrer()",.6),
('titrage-principe','titration','#sim-area',"setOnglet('principe');document.getElementById('equation-row').style.zoom=.92;reglerPrincipeAide({rxn:5,n:10,comparaison:2});curseurAide('speed-slider',3);avancerStep()",1.2,'titrage'),
('titrage-titrage','titration','#titrage-charts-zone',"setOnglet('titrage');document.head.insertAdjacentHTML('beforeend','<style>.zoom-badge{display:none!important}</style>');reglerTitrageAide({...PH,zoom:true,especes:true});verserVite(14)",8,'titrage'),
('courant','electric-current','scene-canvas',"0;toggleCircuit()",1.5),
('cinematique','motion-graphs','#left-col',"0;courseA(1.97)",.8,'cinematique'),
('champ_electrique','projectile-motion','anim-canvas',"setMainTab('champ-electrique');reglerElectriqueAide({E:-3.5e4,vitesse:2e-9,vit:true,acc:true});document.getElementById('btn-zoom-armatures').click();"+SCENE_SEULE+"(async()=>{togglePauseE();while(simE.t<3.3e-9)await new Promise(requestAnimationFrame);togglePauseE()})()",.5),
('mecanique_pesanteur','projectile-motion','anim-canvas',"setMainTab('champ-pesanteur');reglerPesanteurAide({alpha:50,vit:true,acc:true});"+SCENE_SEULE+"(async()=>{togglePause();while(sim.t<1.67)await new Promise(requestAnimationFrame);togglePause()})()",.5),
('kepler-loi1','keplers-laws','canvas-loi1',"setMainTab('premiere-loi');lancer(1)",3,'kepler'),
('kepler-loi2','keplers-laws','canvas-loi2',"setMainTab('deuxieme-loi');reglerLoi2Aide({e:0.6,rayon:true,vitesse:true,accel:true});sim2.aires=[-0.3,1.4,2.85,4.3].map((m,i)=>({E0:solveKepler(m,0.6),E1:solveKepler(m+0.6,0.6),aire:0,colorIdx:i,tStart:0,tEnd:0}));sim2.M=7.17;sim2.t=417;drawLoi2()",.5),
('kepler-loi3','keplers-laws','canvas-sys3',"setMainTab('troisieme-loi')",.8),
('radioactivite-continu','radioactive-decay','#left-col',"0;NOTIONS_AIDE.find(n=>n.id==='loi-decroissance').illustrer();setModePrincipal('continu');reglerNoyauAide('c14',5);tracerContinuAide()",1),
('mecanisme_dissolution','dissolving','#anim-area',"setMainTab('mecanisme');seekTo(39000)",.6),
('dissolution-dissolution','dissolving','#diss-scene-wrap',"setMainTab('dissolution');dissoudre(5)",5,'dissolution'),
('pression-transformations','ideal-gas','#tf-left-col',"setMainTab('transformations');NOTIONS_AIDE.find(n=>n.id==='cycle-carnot').illustrer();tfCyTout&&tfCyTout()",6),
('cinetique','reaction-kinetics','cinetique-chart-1',"0;reglerAide([{T:35,A:50,B:75,cata:3,rayon:false}]);document.getElementById('btn-playpause').click()",12),
('reaction-equilibrage','chemical-reactions','#sim-area',"setOnglet('equilibrage');choisir('equilibrage','3 H₂ + N₂ → 2 NH₃');[3,1,2].forEach((c,i)=>{state.coeffsUser[i]=c});buildEquationUI('eq');fixAndRedraw('eq')",1,'reaction'),
('reaction-limitant','chemical-reactions','#sim-area',"setOnglet('limitant');limitant([6,4]);vitesse('speed-slider',3);clearStatus()",1,'reaction'),
('equilibre','chemical-equilibrium','.frise-block',"0;reglerAide({vue:'frise',sims:[{n:[60,60,70,75],p:[50,20]},{n:[60,60,70,75],p:[50,20]}]});setSimCount(1)",1),
('oxydoreduction','electrochemistry','#left-col',"setMainTab('oxydoreduction');togglePlonger()",9),
('pile-electrolyse','electrochemistry','#left-col',"setMainTab('pile-electrolyse');pileAide({});toggleInterrupteur()",5,'electrochimie')]
for n,p,cv,js,att,*fr in L:
    if len(sys.argv)>1 and n not in sys.argv[1:]: continue
    w,h=Image.open(R+'assets/previews/%s.jpg'%n).size
    g=c.Page('file:///'+R+'en/'+p+'/index.html')
    try:
        g.charger('0')
        if fr: g.js(open(R+fr[0]+'/aide-captures.js',encoding='utf-8').read()+';0')
        B="(e=>{const b=(e||document.querySelector('canvas')).getBoundingClientRect();return [b.left,b.top,b.width,b.height].join()})(document.querySelector('%s')||[...document.querySelectorAll('canvas')].filter(x=>x.getBoundingClientRect().width>200).pop())"%(cv if cv[0] in '#.' else '#'+cv)
        W,H=1080,760
        for _ in range(3):
            g.cmd('Emulation.setDeviceMetricsOverride',width=int(W),height=int(H),deviceScaleFactor=2,mobile=False); time.sleep(.3)
            if _==0: g.js(js.split(';')[0]); time.sleep(.2)
            b=[float(x) for x in g.js(B).split(',')]; W+=w-b[2]; H+=h-b[3]
        g.js(js); time.sleep(att); b=[float(x) for x in g.js(B).split(',')]
        r=b[2]*h/(b[3]*w); marge=not .85<r<1.18      # trop loin du format de l'aperçu français : marges au lieu de rogner
        if not marge:
            if r>1: x=b[3]*w/h; b[0]+=(b[2]-x)/2; b[2]=x
            else: x=b[2]*h/w; b[1]+=(b[3]-x)/2; b[3]=x
        d=g.cmd('Page.captureScreenshot',format='png',clip=dict(x=b[0],y=b[1],width=b[2],height=b[3],scale=1))['data']
        im=Image.open(io.BytesIO(base64.b64decode(d))).convert('RGB')
        if marge:
            k=min(w/im.width,h/im.height); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
            fond=Image.new('RGB',(w,h),im.getpixel((2,2))); fond.paste(im,((w-im.width)//2,(h-im.height)//2)); im=fond
        else: im=im.resize((w,h),Image.LANCZOS)
        im.save(R+'assets/previews/en/%s.jpg'%n,quality=82); print(n,w,h,b)
    except Exception as e: print(n,'ÉCHEC',str(e)[:300])
    finally: g.fermer()

"""Dice3D (three.js, bundle du prototype, commit aabaf63) recoloré pour la DA crème/rouille.
Lit le bundle d'origine dans l'historique git et écrit js/vendor/dice3d.bundle.js.
Usage : python3 tools/art/dice3d-da.py"""
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
src = subprocess.run(['git', 'show', 'aabaf63:js/vendor/dice3d.bundle.js'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
PATCHES = [
    # face « os » -> carton crème de la maquette, points brun encre
    ('g=[233/255,219/255+f*.5,188/255+f],_=[44/255,27/255,18/255]', 'g=[244/255,229/255,203/255],_=[59/255,26/255,18/255]'),
    # style dessin : ombrage en 3 aplats (cel shading), sans tone mapping, presque sans relief de matière
    ('(()=>{var vu=0,', '(()=>{var Kcel=s=>{s.fragmentShader=s.fragmentShader.replace("#include <opaque_fragment>","{float kd=max(dot(diffuseColor.rgb,vec3(.299,.587,.114)),.02);float kr=dot(outgoingLight,vec3(.299,.587,.114))/kd;float kb=kr>.78?1.:(kr>.4?.78:.62);outgoingLight=diffuseColor.rgb*kb+totalEmissiveRadiance;}\\n#include <opaque_fragment>")};var vu=0,'),
    ('normalScale:new he(1.1,1.1),', 'normalScale:new he(0,0),toneMapped:!1,'),
    ('emissiveIntensity:0})),q=new Ri,nt=new Ze(M,z);nt.castShadow=!0,nt.receiveShadow=!0,q.add(nt);',
     'emissiveIntensity:0})).map(m=>(m.onBeforeCompile=Kcel,m.customProgramCacheKey=()=>"kcel",m)),q=new Ri,nt=new Ze(M,z);nt.castShadow=!0,nt.receiveShadow=!1,q.add(nt);'
     'let Kol=new Ze(M,new ti({color:3873298,side:ln}));Kol.scale.setScalar(1.055);Kol.onBeforeRender=()=>{Kol.material.opacity=z[0].opacity,Kol.material.transparent=z[0].transparent};nt.add(Kol);'),
    # teinte par dé : presque neutre (le crème vient de la face)
    ('new Zt().setHSL(.11+(Math.random()-.5)*.015,.25,.93+(Math.random()-.5)*.04)', 'new Zt().setHSL(.1,.2,.97+(Math.random()-.5)*.02)'),
    # dé ordinaire (« bone ») : la face crème unie ci-dessus, pas la texture d'os granuleuse
    ('function et(S){if(!U[S])return null;', 'function et(S){if(S==="bone"||!U[S])return null;'),
    # coins plus ronds, comme sur la maquette
    ('M=new po(1,1,1,4,.1),y=new po(1,1,1,3,.14)', 'M=new po(1,1,1,5,.18),y=new po(1,1,1,4,.22)'),
    # points plus gros (maquette)
    ('c=s===1?.112:.083', 'c=s===1?.13:.098'),
    # pas de craquelures, grain discret
    ('u=3+Math.floor($n(s,7,e)*4)', 'u=0'),
    ('C=1-(A-.5)*.1-Math.max(0,k-.52)*.55-(N-.5)*.05-U*.16-L*.12', 'C=1-U*.05'),
    ('Y=(A-.5)*.004+(N-.5)*.0012', 'Y=0'),
    ('W=.52+(A-.5)*.12+U*.12', 'W=.95'),
    # lumière moins jaune : ivoire et non os vieilli
    ('new Jr(16770754,5904400,.85)', 'new Jr(16775404,5904400,.9)'),
    ('new rr(16765596,3.1)', 'new rr(16774114,3)'),
    # ombre portée sur le tapis rouille : brun rouge profond
    ('new qr({color:1836803,opacity:.58,depthWrite:!1})', 'new qr({color:3803140,opacity:.55,depthWrite:!1})'),
    # lancer depuis un coin bas du tapis (globalThis.__d3c : 3 = bas gauche, 2 = bas droite ; js/ui/dice3d.js),
    # au ras du tapis (caméra inclinée : un dé haut paraît au milieu), en arc, plus vite, plus tourné, et visé au-delà du centre pour traverser le tapis
    ('else{let U=t[0];h=U[0]+(a[0]-U[0])*.16,d=U[1]+(a[1]-U[1])*.16,u=a[0]+(e()-.3)*l*.45,f=a[1]+(e()-.35)*l*.35}',
     'else{let U=t[globalThis.__d3c??0],sx=Math.sign(a[0]-U[0])||1,sz=Math.sign(a[1]-U[1])||1;h=U[0]+(a[0]-U[0])*.1,d=U[1]+(a[1]-U[1])*.1,u=a[0]+sx*(.1+e()*.4)*l*.5,f=a[1]+sz*(.3+e()*.45)*l*.6}'),
    ('O.position.set(L,(n.from==="bottom"?n.spawnYBottom:1.3)+B+e()*.4,C)', 'O.position.set(L,(n.from==="bottom"?n.spawnYBottom:.56)+B+e()*.1,C)'),
    ('let K=()=>(e()<.5?-1:1)*(9+e()*14)', 'let K=()=>(e()<.5?-1:1)*(11+e()*12)'),
    ('O.velocity.set(Y*et+(e()-.5)*1.5,.5+e()*1.8,W*et+(e()-.5)*1.5)', 'O.velocity.set(Y*et+(e()-.5)*1.5,(n.from==="top-left"?3.2+e()*1.6:.5+e()*1.8),W*et+(e()-.5)*1.5)'),
    ('linearDamping:.12,angularDamping:.14,maxTime:2.8,minTime:1.35', 'linearDamping:.08,angularDamping:.1,maxTime:3.4,minTime:1.7'),
    ('launchSpeed:[1.25,1.65]', 'launchSpeed:[3,3.6]'),
    # gravité moins écrasante et tapis moins collant : les dés volent puis roulent sur tout le tapis
    ('uf={gravity:-62,dieFloor:{friction:.55,restitution:.32}', 'uf={gravity:-36,dieFloor:{friction:.3,restitution:.42}'),
    # coin : 3 dés au sol au plus près du coin, les autres empilés dessus (une poignée, pas un étalage)
    ('if(Mo(t,L,C)<n.spawnClear)continue;let B=L-h', 'if(Mo(t,L,C)<(n.from==="top-left"?.56:n.spawnClear))continue;let B=L-h'),
    ('for(let U=0;U<4&&v.length<s;U++){let L=n.spawnSep*(1-U*.08);for(let C of w){if(v.length>=s)break;',
     'let Kn=n.from==="top-left"?Math.min(s,3):s;for(let U=0;U<4&&v.length<Kn;U++){let L=n.spawnSep*(1-U*.08);for(let C of w){if(v.length>=Kn)break;'),
    ('for(let U=v.length,L=1;U<s;U++,L++)v.push([a[0]+(e()-.5)*.4,a[1]+(e()-.5)*.4,1.2*L]);',
     'for(let U=v.length,L=1,K0=v.length;U<s;U++,L++)v.push(n.from==="top-left"&&K0?[v[(U-K0)%K0][0]+(e()-.5)*.15,v[(U-K0)%K0][1]+(e()-.5)*.15,1.12*(1+Math.floor((U-K0)/K0))]:[a[0]+(e()-.5)*.4,a[1]+(e()-.5)*.4,1.2*L]);'),
    # netteté : faces en 512 px aussi sur mobile (256 px y paraissait pixelisé)
    ('let m=Math.min(window.innerWidth,window.innerHeight)<600?256:512,', 'let m=512,'),
    # points nets : bord franc (ni encre baveuse ni halo), encre unie (pas de grain pixel par pixel)
    ('let tt=(bf(b*90,M*90,i+21)-.5)*.12,dt=1-vr(.84+tt,.97+tt,xt),Nt=1-vr(.9,1,xt)*(1-vr(1,1.22,xt))*.18;',
     'let dt=1-vr(.94,.985,xt),Nt=1;'),
    ('B=B*Nt*(1-dt)+_[0]*dt*(.85+N*.3),O=O*Nt*(1-dt)+_[1]*dt*(.85+N*.3),G=G*Nt*(1-dt)+_[2]*dt*(.85+N*.3)',
     'B=B*(1-dt)+_[0]*dt,O=O*(1-dt)+_[1]*dt,G=G*(1-dt)+_[2]*dt'),
]
for a, b in PATCHES:
    if src.count(a) != 1:
        raise SystemExit(f'motif introuvable ou multiple : {a[:60]}')
    src = src.replace(a, b)
(ROOT / 'js/vendor/dice3d.bundle.js').write_text(src)
print('js/vendor/dice3d.bundle.js', len(src))

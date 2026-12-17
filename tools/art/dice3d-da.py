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
]
for a, b in PATCHES:
    if src.count(a) != 1:
        raise SystemExit(f'motif introuvable ou multiple : {a[:60]}')
    src = src.replace(a, b)
(ROOT / 'js/vendor/dice3d.bundle.js').write_text(src)
print('js/vendor/dice3d.bundle.js', len(src))

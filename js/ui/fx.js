// Effets animés autour des armoiries (halo, braises, flammes, arcanes, éclairs) : un seul contexte WebGL,
// partagé, dessine chaque effet visible puis le recopie dans sa toile 2D (pas de limite de contextes).
//
//   fxHtml(kind, cls)   emplacement <canvas data-fx> (taille donnée par le CSS, derrière les armoiries)
//   mountFx(root)       anime les emplacements de root ; ceux qui quittent la page sont oubliés
//
// Sans WebGL : l'emplacement garde un dégradé CSS (.fx-static). Mouvement réduit : une image fixe.

const KINDS = { halo: 1, braises: 2, flammes: 3, arcane: 4, eclairs: 5 };
export const FX_KINDS = Object.keys(KINDS);

export const fxHtml = (kind, cls = '') => (KINDS[kind] ? `<canvas class="fx fx-${kind}${cls ? ` ${cls}` : ''}" data-fx="${kind}" aria-hidden="true"></canvas>` : '');

const VERT = `attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}`;

const FRAG = `precision highp float;
varying vec2 v;
uniform float t;
uniform int k;
uniform vec2 res;
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*nz(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
vec4 halo(vec2 p){
  float r=length(p),a=atan(p.y,p.x);
  float rays=pow(.5+.5*sin(a*14.+t*.9),6.)*.75+pow(.5+.5*sin(a*7.-t*.6+1.3),8.)*.5;
  float fall=smoothstep(1.05,.35,r);
  float glow=exp(-pow((r-.52)*4.2,2.))*(.75+.25*sin(t*2.2));
  float core=exp(-r*r*3.2)*.55;
  float i=(rays*fall*.9+glow+core)*smoothstep(1.,.85,r);
  vec3 c=mix(vec3(1.,.72,.25),vec3(1.,.95,.7),clamp(glow+core,0.,1.));
  return vec4(c*i,clamp(i,0.,1.));
}
vec4 braises(vec2 p){
  vec3 c=vec3(0.);float al=0.;
  for(int L=0;L<3;L++){
    float fl=float(L);
    float sc=5.+fl*3.;
    vec2 q=p*sc;q.y-=t*(.9+fl*.35)*sc*.2;q.x+=sin(q.y*.4+fl*2.+t*.7)*.5;
    vec2 id=floor(q),f=fract(q)-.5;
    float rnd=h2(id+fl*13.);
    vec2 o=vec2(h2(id+3.1)-.5,h2(id+7.7)-.5)*.5;
    float d=length(f-o);
    float tw=.6+.4*sin(t*(3.+rnd*5.)+rnd*20.);
    float core=smoothstep(.11-fl*.02,.0,d);
    float glo=smoothstep(.32,.0,d)*.35;
    float on=step(.42,rnd)*tw;
    float ring=length(p*vec2(1.,.85));
    float fade=smoothstep(1.,.55,ring)*smoothstep(.25,.5,ring)+smoothstep(.0,.9,-p.y)*.4*smoothstep(1.,.6,ring);
    vec3 col=mix(vec3(.85,.22,.02),vec3(1.,.8,.3),rnd);
    c+=col*(core*1.3+glo)*on*fade;al+=(core+glo)*on*fade;
  }
  float g=exp(-pow((length(p*vec2(1.,.82))-.55)*3.2,2.))*.4;
  c+=vec3(.8,.2,.03)*g;al+=g;
  return vec4(c,clamp(al,0.,1.));
}
vec4 flammes(vec2 p){
  vec2 q=p;
  vec2 w=vec2(fbm(q*2.5+vec2(0.,-t*.8)),fbm(q*2.5+vec2(5.2,-t*.9)))-.5;
  float n=fbm(vec2(q.x*4.2,q.y*1.5-t*2.3)+w*1.1);
  float ring=length(q*vec2(1.,.78));
  float base=smoothstep(.34,.55,ring);
  float reach=.62+.42*smoothstep(-.6,.9,q.y)*0.+.25*(1.-smoothstep(-.9,.9,q.y));
  float up=smoothstep(-.2,.95,q.y);
  float lim=mix(.95,.72,up);
  float shape=base*smoothstep(lim,lim-.3,ring-(n-.5)*.5);
  float i=clamp(shape*(n*1.9-.35),0.,1.);
  i*=smoothstep(1.,.82,length(q));
  vec3 c=mix(vec3(.6,.06,.02),vec3(.98,.36,.04),smoothstep(.0,.45,i));
  c=mix(c,vec3(1.,.84,.38),smoothstep(.55,1.,i));
  return vec4(c*min(1.,i*1.7),clamp(i*1.7,0.,1.));
}
vec4 arcane(vec2 p){
  float r=length(p),a=atan(p.y,p.x);
  float sw=sin(a*3.+r*9.-t*2.4)*.5+.5;
  float band=exp(-pow((r-.6)*5.,2.));
  float runes=step(.55,fract((a+t*.35)/6.2832*12.))*exp(-pow((r-.86)*22.,2.))*.9;
  float inner=exp(-pow((r-.6)*12.,2.))*(.6+.4*sin(a*8.+t*3.));
  float sp=0.;
  for(int j=0;j<6;j++){float fj=float(j);float an=t*(.7+fj*.11)+fj*1.047;float rr=.6+.18*sin(t*1.3+fj);
    sp+=smoothstep(.06,0.,length(p-vec2(cos(an),sin(an))*rr));}
  float i=band*sw*.85+runes+inner*.8+sp;
  i*=smoothstep(1.,.9,r);
  vec3 c=mix(vec3(.38,.2,.85),vec3(.55,.85,1.),sw);
  c=mix(c,vec3(1.),clamp(sp+inner*.4,0.,1.));
  return vec4(c*i,clamp(i,0.,1.));
}
vec4 eclairs(vec2 p){
  float r=length(p),a=atan(p.y,p.x);
  float st=floor(t*7.);
  float c=0.;
  for(int j=0;j<5;j++){
    float fj=float(j);
    float on=step(.45,h1(st*1.7+fj*9.3));
    float base=h1(fj*3.1+floor(t*1.3+fj*.37)*5.7)*6.2832;
    float jag=(fbm(vec2(r*7.+fj*3.,st*.37+fj))-.5)*.9;
    float da=abs(mod(a-base-jag+3.1416,6.2832)-3.1416);
    float w=.008/max(r,.05);
    c+=on*smoothstep(w*3.,0.,da*r)*smoothstep(.42,.55,r)*smoothstep(1.,.75,r);
    c+=on*.25*smoothstep(w*16.,0.,da*r)*smoothstep(.42,.6,r)*smoothstep(1.,.7,r);
  }
  float glow=exp(-pow((r-.55)*4.,2.))*(.35+.25*h1(st));
  vec3 col=mix(vec3(.35,.6,1.),vec3(.95,.98,1.),clamp(c,0.,1.));
  float i=c+glow;
  return vec4(col*i,clamp(i,0.,1.));
}
void main(){
  vec2 p=v;p.x*=res.x/res.y;
  vec4 o=vec4(0.);
  if(k==1)o=halo(p);else if(k==2)o=braises(p);else if(k==3)o=flammes(p);else if(k==4)o=arcane(p);else if(k==5)o=eclairs(p);
  gl_FragColor=o;
}`;

let gl = null;
let glCanvas = null;
let prog = null;
let uT;
let uK;
let uRes;
let broken = false;
const items = new Set(); // { el, kind, ctx, seen }
let raf = 0;
let io = null;
const t0 = performance.now();
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function setup() {
  if (gl || broken) return !!gl;
  try {
    glCanvas = document.createElement('canvas');
    glCanvas.width = 512;
    glCanvas.height = 512;
    gl = glCanvas.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error('webgl');
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uT = gl.getUniformLocation(prog, 't');
    uK = gl.getUniformLocation(prog, 'k');
    uRes = gl.getUniformLocation(prog, 'res');
    return true;
  } catch (e) {
    console.warn('[effets]', e.message);
    broken = true;
    gl = null;
    return false;
  }
}

function draw(it, time) {
  const el = it.el;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = Math.min(512, Math.round(el.clientWidth * dpr));
  const h = Math.min(512, Math.round(el.clientHeight * dpr));
  if (!w || !h) return;
  if (el.width !== w || el.height !== h) {
    el.width = w;
    el.height = h;
  }
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(uT, time + it.phase);
  gl.uniform1i(uK, KINDS[it.kind]);
  gl.uniform2f(uRes, w, h);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  it.ctx.clearRect(0, 0, w, h);
  it.ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
}

function loop(now) {
  raf = 0;
  const time = reduced() ? 2.2 : (now - t0) / 1000;
  for (const it of items) {
    if (!it.el.isConnected) {
      items.delete(it);
      io?.unobserve(it.el);
      continue;
    }
    if (it.seen && (!reduced() || !it.done)) {
      draw(it, time);
      it.done = true;
    }
  }
  if (items.size && !reduced()) raf = requestAnimationFrame(loop);
  else if (items.size) setTimeout(() => !raf && (raf = requestAnimationFrame(loop)), 500);
}

/** Anime les effets posés dans root (à rappeler après chaque rendu : les toiles déjà suivies sont gardées). */
export function mountFx(root) {
  const els = root?.querySelectorAll?.('canvas[data-fx]') ?? [];
  if (!els.length) return;
  if (!setup()) {
    els.forEach((el) => el.classList.add('fx-static'));
    return;
  }
  io ??= new IntersectionObserver((es) => {
    for (const e of es) for (const it of items) if (it.el === e.target) it.seen = e.isIntersecting;
  });
  for (const el of els) {
    if ([...items].some((it) => it.el === el && it.kind === el.dataset.fx)) continue;
    for (const it of items) if (it.el === el) items.delete(it);
    const ctx = el.getContext('2d');
    if (!ctx) continue;
    items.add({ el, kind: el.dataset.fx, ctx, seen: true, done: false, phase: Math.random() * 20 });
    io.observe(el);
  }
  if (!raf) raf = requestAnimationFrame(loop);
}

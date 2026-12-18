// Effets animés autour du cadre d'une bannière (halo d'or, flammes, braises, arcanes, éclairs) : une traînée
// discrète qui fait le tour du cadre. Un seul contexte WebGL, partagé, dessine chaque effet visible puis le recopie
// dans sa toile 2D (pas de limite de contextes).
//
//   fxHtml(kind, cls)   emplacement <canvas data-fx> posé sur la bannière, qui déborde un peu de son cadre
//   mountFx(root)       anime les emplacements de root ; ceux qui quittent la page sont oubliés
//
// Le cadre est le rectangle du parent (.plate) : sa demi-taille (box) et l'échelle (sc : 1 = 1 % de sa hauteur)
// sont passées au shader, en pixels de la toile. Sans WebGL : rien. Mouvement réduit : une image fixe.

const KINDS = { halo: 1, braises: 2, flammes: 3, arcane: 4, eclairs: 5 };
export const FX_KINDS = Object.keys(KINDS);

export const fxHtml = (kind, cls = '') => (KINDS[kind] ? `<canvas class="fx fx-${kind}${cls ? ` ${cls}` : ''}" data-fx="${kind}" aria-hidden="true"></canvas>` : '');

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG = `precision highp float;
uniform float t;
uniform int k;
uniform vec2 res;
uniform vec2 box;
uniform float sc;
float h1(float n){return fract(sin(n*127.1+.7)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*nz(p);p=p*2.07+vec2(1.7,9.2);a*=.5;}return s;}
float sdBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float P(){return 4.*(box.x+box.y);}
// position le long du cadre (0..1), sens inverse des aiguilles d'une montre depuis le bas du bord droit
float perim(vec2 p){vec2 b=box,a=abs(p);float s;
  if(b.x-a.x<b.y-a.y) s=p.x>0.?b.y+p.y:2.*b.y+2.*b.x+(b.y-p.y);
  else s=p.y>0.?2.*b.y+(b.x-p.x):4.*b.y+2.*b.x+(p.x+b.x);
  return s/P();}
vec2 edgePt(float s){vec2 b=box;float L=fract(s)*P();
  if(L<2.*b.y)return vec2(b.x,L-b.y);L-=2.*b.y;
  if(L<2.*b.x)return vec2(b.x-L,b.y);L-=2.*b.x;
  if(L<2.*b.y)return vec2(-b.x,b.y-L);L-=2.*b.y;
  return vec2(L-b.x,-b.y);}
vec2 edgeN(float s){vec2 b=box;float L=fract(s)*P();
  if(L<2.*b.y)return vec2(1.,0.);L-=2.*b.y;
  if(L<2.*b.x)return vec2(0.,1.);L-=2.*b.x;
  if(L<2.*b.y)return vec2(-1.,0.);return vec2(0.,-1.);}
// halo d'or : deux filets de lumière qui tournent autour du cadre, queue qui s'évase, paillettes
vec4 halo(vec2 p,float d,float s){
  float c=0.,core=0.,sp=0.;
  for(int j=0;j<2;j++){float fj=float(j);
    float head=fract(t*.075+fj*.5);
    float u=fract(head-s);
    float wob=sin(s*70.+t*2.4+fj*3.)*sc*1.6*min(u*6.,1.);
    float w=(.9+u*16.)*sc;
    c+=exp(-u*7.)*exp(-pow((d-wob-.5*sc)/w,2.))*.55;
    core+=exp(-u*45.)*exp(-pow((d-.5*sc)/(1.*sc),2.));
    for(int q=0;q<6;q++){float fq=float(q)+fj*7.;
      float ph=fract(t*.6+h1(fq));
      vec2 at=edgePt(head-h1(fq+2.)*.06)+edgeN(head-h1(fq+2.)*.06)*(h1(fq+5.)-.35)*9.*sc*ph;
      sp+=smoothstep(1.4*sc,0.,length(p-at))*(1.-ph);}
  }
  float base=.07*exp(-abs(d)/(2.5*sc))*(.75+.25*sin(t*1.3));
  float i=c+core*1.3+sp*.9+base;
  vec3 col=mix(vec3(1.,.64,.16),vec3(1.,.97,.8),clamp(core+sp+c*.3,0.,1.));
  return vec4(col*i,clamp(i,0.,1.));
}
// flammes : une flambée qui court sur le cadre, de petites langues tout autour
vec4 flammes(vec2 p,float d,float s){
  float head=fract(t*.06);
  float u=fract(head-s);
  float z=exp(-u*3.2)+.12;
  float n=fbm(vec2(s*P()/(6.*sc),d/sc*.16-t*2.6));
  float hgt=(2.+11.*z)*sc*(.4+n);
  float lick=step(-1.*sc,d)*smoothstep(hgt,0.,d)*smoothstep(.25,.75,n);
  float edge=exp(-abs(d)/(1.2*sc))*.5;
  float i=clamp((lick*1.5+edge)*z,0.,1.);
  vec3 col=mix(vec3(.7,.1,.02),vec3(1.,.5,.08),smoothstep(.05,.45,i));
  col=mix(col,vec3(1.,.88,.55),smoothstep(.55,1.,i));
  return vec4(col*i,i);
}
// braises : des escarbilles se détachent du cadre et montent, une lueur rougeoie au passage
vec4 braises(vec2 p,float d,float s){
  float head=fract(t*.05);
  float u=fract(head-s);
  float glow=exp(-abs(d)/(1.6*sc))*(.1+.45*exp(-u*4.));
  float e=0.;
  for(int j=0;j<26;j++){float fj=float(j);
    float s0=h1(fj*1.31);
    float ph=fract(t*(.16+h1(fj+.5)*.14)+h1(fj*7.3));
    vec2 n=edgeN(s0);
    vec2 at=edgePt(s0)+n*ph*7.*sc+vec2(sin(ph*7.+fj)*2.5*sc,ph*ph*16.*sc);
    float r=(1.5-ph)*.9*sc;
    float tw=.6+.4*sin(t*9.+fj*3.);
    e+=smoothstep(r*2.2,r*.2,length(p-at))*(1.-ph)*tw;}
  float i=clamp(glow+e,0.,1.);
  vec3 col=mix(vec3(.85,.22,.03),vec3(1.,.78,.35),clamp(e,0.,1.));
  return vec4(col*i,i);
}
// arcanes : un ruban violet tourne, des signes défilent juste au-dehors du cadre
vec4 arcane(vec2 p,float d,float s){
  float head=fract(t*.07);
  float u=fract(head-s);
  float zone=exp(-u*3.5);
  float rib=exp(-pow((d-(1.+sin(s*40.-t*3.)*1.5)*sc)/(1.1*sc),2.))*zone;
  float zm=exp(-u*6.);
  float g=fract(s*P()/(7.*sc)-t*.8);
  float marks=smoothstep(.5,.62,g)*smoothstep(.95,.8,g)*exp(-pow((d-5.*sc)/(.9*sc),2.))*zm;
  float line=exp(-abs(d)/(1.4*sc))*(.06+.04*sin(t*2.))+exp(-abs(d)/(.8*sc))*zone*.4;
  float i=clamp(rib*1.1+marks*.7+line,0.,1.);
  vec3 col=mix(vec3(.45,.25,.9),vec3(.7,.9,1.),clamp(rib,0.,1.));
  return vec4(col*i,i);
}
// éclairs : un arc électrique rampe sur le cadre, crépite et se ramifie
vec4 eclairs(vec2 p,float d,float s){
  float head=fract(t*.09);
  float u=fract(head-s);
  float zone=exp(-u*9.);
  float st=floor(t*18.);
  float off=(fbm(vec2(s*P()/(3.*sc),st*.71))-.5)*8.*sc;
  float arc=exp(-pow((d-off)/(.55*sc),2.));
  float gl=exp(-pow((d-off)/(4.*sc),2.))*.3;
  float i=(arc+gl)*zone*(.7+.3*h1(st))+.05*exp(-abs(d)/(2.*sc));
  i=clamp(i,0.,1.);
  vec3 col=mix(vec3(.35,.6,1.),vec3(.95,.98,1.),clamp(arc*zone,0.,1.));
  return vec4(col*i,i);
}
void main(){
  vec2 p=gl_FragCoord.xy-res*.5;
  float d=sdBox(p,box,3.*sc);
  float s=perim(p);
  vec4 o=vec4(0.);
  if(k==1)o=halo(p,d,s);else if(k==2)o=braises(p,d,s);else if(k==3)o=flammes(p,d,s);else if(k==4)o=arcane(p,d,s);else if(k==5)o=eclairs(p,d,s);
  gl_FragColor=o;
}`;

let gl = null;
let glCanvas = null;
let prog = null;
let uT;
let uK;
let uRes;
let uBox;
let uSc;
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
    glCanvas.width = 1024;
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
    uBox = gl.getUniformLocation(prog, 'box');
    uSc = gl.getUniformLocation(prog, 'sc');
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
  const host = el.parentElement;
  if (!host) return;
  const cw = el.clientWidth;
  const ch = el.clientHeight;
  if (!cw || !ch) return;
  const dpr = Math.min(2, devicePixelRatio || 1, 1024 / cw, 512 / ch);
  const w = Math.round(cw * dpr);
  const h = Math.round(ch * dpr);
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
  gl.uniform2f(uBox, (host.clientWidth / 2) * dpr, (host.clientHeight / 2) * dpr);
  gl.uniform1f(uSc, (host.clientHeight / 100) * dpr);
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

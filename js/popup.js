
const PW = 900, PH = 1273, HH = PH / 2, Z = 24, D = 4600;
const STRIP = 90;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * t * (t * (6 * t - 15) + 10);
const span = (x, a, b) => clamp((x - a) / (b - a));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => mul(a, 1 / Math.hypot(a[0], a[1], a[2]));
const page = y => HH - y;
const SPREAD = [[-PW, HH, Z], [PW, HH, Z], [-PW, -HH, 0], [PW, -HH, 0]], COVER = [[0, HH, Z], [PW, HH, Z], [0, -HH, 0], [PW, -HH, 0]];
export const VIEW = {
  spread: [
    { t: [450, 0], p: 63, b: -11, see: COVER },
    { t: [0, 0], p: 80, b: 0, see: SPREAD },
    { t: [0, 0], p: 52, b: 9, see: SPREAD, pop: 1 },
    { t: [0, 0], p: 80, b: 0, see: SPREAD },
    { t: [0, 0], p: 50, b: 8, see: SPREAD, pop: 1 },
    { t: [0, 0], p: 50, b: 0, see: SPREAD, pop: 1, at: [.5, 1] } ],
  one: [
    { t: [450, 0], p: 63, b: -11, see: COVER },
    { t: [-450, 0], p: 80, b: 0, see: [[-PW, HH, Z], [-PW, -HH, 0], [34, HH, Z], [34, -HH, 0]], at: [1, .5], full: 1 },
    { t: [450, 0], p: 53, b: 12, see: [[-6, HH, Z], [-6, -HH, 0], [PW, HH, Z], [PW, -HH, 0]], pop: 1, at: [0, .5], full: 1 },
    { t: [0, 0], p: 80, b: 0, see: SPREAD },
    { t: [0, 0], p: 50, b: 8, see: SPREAD, pop: 1 },
    { t: [0, 0], p: 50, b: 0, see: SPREAD, pop: 1 } ]
};
const STOP = [0, 1, 1, 2, 2, 3], HOME = [0, 2, 4, 5];
const STEPS = [.09, .13, .10, .09, .12, .14, .08, .09, .12, .13, .03];
const FLAT = 250, RISE = 450, HOLD = 350;
const isFlat = b => b === 1 || b === 3;
const TOWER = { tex: 'tower', w: 920, h: 1644, base: 1584, print: [378, 326, 502 / 920], s: .68, x: 520, y: page(1130), sun: { x: 471, y: 432, r: 398, at: 1400 }, layers: [
  { at: 1424, poly: [[0,0],[920,0],[920,1644],[0,1644]] },
  { at: 1476, poly: [[105,600],[118,520],[172,476],[262,478],[330,540],[346,600],[330,650],[330,948],[296,968],[214,1000],[214,1128],[100,1122],[100,1048],[58,1018],[38,960],[42,945],[105,935]] },
  { at: 1500, poly: [[88,338],[182,292],[182,128],[366,128],[366,300],[492,402],[492,438],[340,477],[88,370]] },
  { at: 1508, poly: [[584,330],[586,240],[642,220],[704,240],[738,282],[776,254],[820,312],[808,368],[762,368],[738,330],[700,322],[660,338]] },
  { at: 1524, poly: [[461,812],[506,790],[506,588],[570,574],[719,634],[719,1040],[510,1006],[510,838],[461,822]] },
  { at: 1583, poly: [[68,1584],[68,1536],[108,1504],[112,1420],[114,1290],[104,1262],[104,1234],[118,1230],[118,1110],[160,1112],[214,1142],[302,1206],[382,1254],[456,1306],[547,1350],[547,1392],[518,1420],[456,1452],[456,1548],[388,1552],[352,1584]] }
] };
const COURT = { tex: 'court', w: 1376, h: 936, base: 905, print: [-538, 252, 1], s: 1.04, x: -432, y: page(1168), sun: { x: 475, y: 116, r: 86, at: 690 }, layers: [
  { at: 0, behind: 1, poly: [[20,700],[1352,700],[1352,936],[20,936]] },
  { at: 724, behind: 1, poly: [[236,185],[285,188],[400,262],[590,262],[590,225],[685,225],[685,168],[858,168],[886,104],[1024,104],[1024,160],[1055,133],[1170,133],[1184,180],[1184,474],[1066,474],[1066,724],[372,724],[372,500],[236,500]] },
  { at: 792, tree: 1, poly: [[655,375],[995,375],[995,800],[655,800]] },
  { at: 830, poly: [[672,741],[677,747],[663,767],[656,776],[656,790],[658,802],[656,812],[663,822],[669,826],[665,832],[652,830],[650,815],[640,806],[632,813],[624,816],[622,828],[615,827],[615,811],[629,805],[636,797],[633,787],[627,786],[624,780],[635,767],[639,761],[639,747],[645,741],[655,741],[660,750],[657,758],[667,749]] },
  { at: 857, behind: 1, poly: [[893,801],[937,773],[972,759],[922,724],[922,700],[944,690],[944,482],[1010,482],[1058,468],[1052,360],[1100,360],[1100,440],[1138,440],[1138,390],[1160,325],[1200,325],[1206,430],[1262,425],[1300,480],[1300,857],[1180,857],[1180,872],[1042,872],[1036,857],[915,857]] },
  { at: 857, poly: [[96,857],[96,521],[128,521],[128,433],[163,433],[163,370],[246,370],[246,433],[376,433],[376,489],[438,489],[458,489],[458,560],[498,600],[498,617],[513,617],[513,628],[528,628],[528,638],[542,638],[542,649],[557,649],[557,660],[572,660],[572,671],[588,671],[588,681],[604,681],[604,691],[620,691],[620,701],[621,737],[573,738],[518,857]] }
] };
const HAND = { tex: 'hand', w: 323, h: 913, base: 908, print: [-84, 372, .52], s: .56, x: -94, y: page(836), sun: { x: 232, y: -190, r: 224, at: 900, front: 1 }, layers: [{ at: 908, poly: [[0,0],[323,0],[323,908],[0,908]] }] };
const PRINTS = { 1: TOWER, 2: COURT, 3: HAND };
const PEEK = [-874, 100, .49];
const TAG = [1210, 640];
const PLAN = { s: .78, up: 1.3 };
const arc = (cx, cy, r, a0, a1, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const arch = (cx, w, y0, h) => [[cx - w / 2, y0], ...arc(cx, y0 + h - w / 2, w / 2, 180, 0), [cx + w / 2, y0]];
const box = (a, b, c, d) => [[a, b], [a, d], [c, d], [c, b]];
function drawing() {
  const jali = [], x0 = 262, y0 = 318, n = 5, m = 3, c = 38;
  for (let i = 0; i <= n; i++) jali.push([[x0 + i * c, y0], [x0 + i * c, y0 + m * c]]);
  for (let j = 0; j <= m; j++) jali.push([[x0, y0 + j * c], [x0 + n * c, y0 + j * c]]);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) jali.push(arc(x0 + (i + .5) * c, y0 + (j + .5) * c, c / 2 - 3, 0, 360, 14));
  const steps = [[-170, 0]]; for (let i = 0; i < 6; i++) steps.push([-170 + 24 * i, 22 * (i + 1)], [-170 + 24 * (i + 1), 22 * (i + 1)]);
  const right = steps.map(([x, y]) => [-x, y]);
  const climb = [[122, 610]]; for (let i = 0; i < 7; i++) climb.push([122 + 24 * (i + 1), 610 - 22 * i], [122 + 24 * (i + 1), 610 - 22 * (i + 1)]);
  return [
    { back: 270, fill: [[-116, 0], [-116, 690], [122, 690], [122, 610], [290, 456], [290, 0]], lines: [
      [[-116, 0], [-116, 690], [122, 690], [122, 0]], [[-130, 690], [-130, 708], [136, 708], [136, 690], [-130, 690]], arch(3, 104, 500, 146), arch(3, 84, 500, 136), climb ], folds: [[[0, 0], [0, 708]]] },
    { back: 130, fill: [[-500, 0], [-500, 560], [-84, 560], [-84, 0], [96, 0], [96, 470], [540, 470], [540, 0]], lines: [
      [[-500, 0], [-500, 560], [-84, 560], [-84, 0]], [[-512, 560], [-512, 578], [-72, 578], [-72, 560], [-512, 560]], arch(-415, 74, 392, 128), arch(-292, 74, 392, 128), arch(-169, 74, 392, 128), [[-500, 376], [-84, 376]],
      [[96, 0], [96, 470], [540, 470], [540, 0]], ...jali, box(500, 470, 526, 516), [[96, 470], [96, 500], [500, 500]] ], folds: [] },
    { back: 0, fill: [[-610, 0], [-610, 330], [-170, 330], [-170, 0], [170, 0], [170, 290], [620, 290], [620, 0]], lines: [
      [[-610, 0], [-610, 330], [-170, 330], [-170, 0]], arch(-385, 170, 0, 262), arch(-385, 142, 0, 248), [[-610, 306], [-170, 306]],
      [[170, 0], [170, 290], [620, 290], [620, 0]], arch(385, 170, 0, 262), arch(385, 142, 0, 248), steps, right, [[-26, 132], [26, 132]] ], folds: [[[0, 0], [0, 132]]] }
  ];
}
const HEAD = '#version 300 es\nprecision highp float;\n';
const SHEET = `uniform vec2 LF,RF;vec3 sheet(float x,float y,float l,out vec3 n){vec2 f=x<0.?LF:RF;float s=abs(x)/${PW}.,h=f.x+f.y*s,m=x<0.?-1.:1.;
vec2 p=abs(f.y)<1e-3?vec2(cos(f.x),sin(f.x))*s*${PW}.:vec2(sin(h)-sin(f.x),cos(f.x)-cos(h))*${PW}./f.y;n=vec3(-sin(h),0.,cos(h))*m;return vec3(p.x,y,p.y+${Z}.)+n*l;}`;
const PLACE = SHEET + `uniform float r,rx,lift;uniform vec2 hb,low;vec3 place(vec3 a,vec3 b){if(r<1e-4){vec3 n;return sheet(a.x,a.y,lift-(a.x<0.?low.x:low.y),n);}float x=mix(a.x,b.x,rx),z=${Z}.+lift;if(a.z<.5)return vec3(x,mix(a.y,b.y,r),z);float l=mix(a.y-hb.x,b.z,r*r*r),t=r*1.5707963;return vec3(x,mix(hb.x,hb.y,r)+l*cos(t),z+l*sin(t));}`;
const VPAGE = HEAD + SHEET + 'in vec2 q;uniform mat4 M;uniform float side,lift;uniform vec4 R;out vec2 uv,vq;out vec3 N;void main(){vec3 P=sheet(side*max(q.x,1e-5)*'+PW+'.,(q.y-.5)*'+PH+'.,lift,N);P.x-=q.x>0.?0.:side*.8;uv=mix(R.xy,R.zw,q);vq=q;gl_Position=M*vec4(P,1.);}';
const FPAGE = HEAD + `in vec2 uv,vq;in vec3 N;uniform sampler2D X;uniform vec3 L;uniform float bias;out vec4 o;
void main(){vec3 c=texture(X,uv,bias).rgb;c*=1.-.20*exp(-vq.x*30.)-.07*exp(-vq.x*7.);float l=clamp(dot(normalize(N),L)/L.z,0.,1.2);o=vec4(c*mix(.72,1.,min(l,1.)),1.);}`;
const VQUAD = HEAD + 'in vec2 q;uniform mat4 M;uniform vec3 O,A,B;out vec2 vq;void main(){vq=q;gl_Position=M*vec4(O+q.x*A+q.y*B,1.);}';
const FEDGE = HEAD + 'in vec2 vq;uniform float shade;out vec4 o;void main(){o=vec4(mix(vec3(.76,.71,.63),vec3(.94,.91,.85),vq.y)*shade,1.);}';
const FSHADE = HEAD + `in vec2 vq;uniform sampler2D X;uniform vec3 tone,pick;uniform float amt;uniform vec2 px;out vec4 o;
void main(){float a=0.;for(int i=0;i<16;i++){float r=sqrt((float(i)+.5)/16.),t=float(i)*2.39996;a+=dot(texture(X,vq+vec2(cos(t),sin(t))*r*px).rgb,pick);}a*=amt/16.;o=vec4(tone*a,a);}`;
const FGROUND = HEAD + `in vec2 vq;uniform sampler2D X;uniform vec2 px;out vec4 o;
void main(){float a=0.,b=0.;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),t=float(i)*2.39996;vec2 d=vec2(cos(t),sin(t))*r;a+=textureLod(X,vq+d*px*14.,2.4).r;b+=textureLod(X,vq+d*px*44.,4.6).g;}
float s=1.-(1.-a/12.*.24)*(1.-b/12.*.30);o=vec4(vec3(.23,.15,.09)*s,s);}`;
const VL = HEAD + PLACE + 'in vec3 a,b,t;uniform mat4 M;out vec2 uv;out float hv,hgt;void main(){vec3 P=place(a,b);uv=t.xy;hv=t.z;hgt=P.z-'+Z+'.;gl_Position=M*vec4(P,1.);}';
const PIC = `uniform sampler2D X,K,N;uniform vec4 crop;uniform int kind;
vec4 pic(vec2 u,float l){vec4 c=textureLod(X,u,l);if(kind>0){vec2 k=(u-crop.xy)/crop.zw;bool in1=all(greaterThan(k,vec2(0.)))&&all(lessThan(k,vec2(1.)));
if(kind==1){if(in1){vec4 n=textureLod(N,k,l);c=vec4(mix(c.rgb,n.rgb/max(n.a,.004)*c.a,n.a),c.a);}}else{float m=in1?textureLod(K,k,l).r:0.;c*=m;}}return c;}`;
const FLAYER = HEAD + PIC + `in vec2 uv;in float hv,hgt;uniform sampler2D I;uniform float dev,shade,foot,ink;uniform vec2 px;out vec4 o;
void main(){float lod=max(0.,log2(max(length(dFdx(uv)/px),length(dFdy(uv)/px))));vec4 c=pic(uv,lod-.4);c.rgb*=shade*mix(foot,1.,smoothstep(0.,80.,hgt));
if(dev<1.){float d=smoothstep(0.,.05,dev*1.06-hv),k=ink>.5?clamp(textureLod(I,uv,max(0.,lod-1.1)).r*1.15,0.,1.):0.;vec4 w=ink>.5?mix(vec4(.9647,.9451,.9059,1.)*c.a,vec4(.08,.075,.07,1.),k):vec4(0.);c=mix(w,c,d);}
if(c.a<.004)discard;o=c;}`;
const THROW = `uniform vec3 Fo,e1,e2,n,L;uniform vec4 fit;out float far;vec4 thrown(vec3 P){float t=max(0.,dot(P-Fo,n)/dot(L,n));vec3 Q=P-L*t-Fo;far=t;return vec4((vec2(dot(Q,e1),dot(Q,e2))-fit.xy)*fit.zw-1.,0.,1.);}`;
const VLCAST = HEAD + PLACE + THROW + 'in vec3 a,b,t;out vec2 uv;void main(){uv=t.xy;gl_Position=thrown(place(a,b));}';
const FLCAST = HEAD + PIC + 'in vec2 uv;in float far;uniform float amt;out vec4 o;void main(){o=vec4(pic(uv,clamp(log2(1.+far*.05),1.,5.5)).a*amt);}';
const VPCAST = HEAD + SHEET + THROW + 'in vec2 q;uniform float side,lift;void main(){vec3 k;gl_Position=thrown(sheet(side*max(q.x,1e-5)*'+PW+'.,(q.y-.5)*'+PH+'.,lift,k));}';
const FSOLID = HEAD + 'uniform float amt;out vec4 o;void main(){o=vec4(amt);}';
const VLINE = HEAD + PLACE.replace('vec3 place', 'uniform vec2 plan;uniform float Ys;vec3 place') + `in vec3 a,b,e;uniform mat4 M;uniform vec2 S;uniform float w;out float d,l;out vec3 P;out float sideX;
vec3 spot(vec3 v){return place(vec3(v.x*plan.x,hb.x+v.y*plan.x,1.),vec3(v.x,Ys,v.y*plan.y));}
void main(){vec3 A=spot(a),B=spot(b);P=e.x<.5?A:B;vec4 p=M*vec4(A,1.),q=M*vec4(B,1.);vec2 s=(q.xy/q.w-p.xy/p.w)*S;s/=max(length(s),1e-4);vec4 c=e.x<.5?p:q;vec2 o=vec2(-s.y,s.x)*e.y*(w*.5+1.)+s*(e.x*2.-1.)*w*.5;
c.xy+=o*2./S*c.w;d=e.y*(w*.5+1.);l=e.z;sideX=e.x<.5?a.x:b.x;gl_Position=c;}`;
const FLINE = HEAD + `in float d,l,sideX;in vec3 P;uniform float w,dash;uniform vec3 eye;out vec4 o;
void main(){if(dash>.5){float m=mod(l,46.);if(m>26.&&m<32.||m>38.)discard;}
float a=clamp(w*.5+.5-abs(d),0.,1.);vec3 c=vec3(.078,.075,.07);
if(sideX>0.){float t=(${Z}.-P.z)/(P.z-eye.z);vec3 h=P+(P-eye)*t;bool on=t>=-.01&&h.x>-2.&&h.x<${PW}.&&abs(h.y)<${HH.toFixed(1)};c=on?vec3(.965,.945,.905):vec3(.122,.282,.722);}
o=vec4(c*a,a);}`;
const VMASK = HEAD + PLACE + 'in vec3 a,b,t;uniform mat4 M;void main(){gl_Position=M*vec4(place(a,b),1.);}';
function triangulate(P) {
  const area = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const V = P.map((_, i) => i); if (area < 0) V.reverse(); const out = [];
  const X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let guard = 4000;
  while (V.length > 3 && guard--) {
    let cut = false;
    for (let i = 0; i < V.length; i++) {
      const a = P[V[(i + V.length - 1) % V.length]], b = P[V[i]], c = P[V[(i + 1) % V.length]], x = X(a, b, c);
      if (x <= 0) { if (x === 0) { V.splice(i, 1); cut = true; break; } continue; }
      if (V.some(k => { const p = P[k]; return p !== a && p !== b && p !== c && X(a, b, p) >= 0 && X(b, c, p) >= 0 && X(c, a, p) >= 0; })) continue;
      out.push([a, b, c]); V.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (V.length === 3) out.push(V.map(k => P[k]));
  return out;
}
const clip = (P, f) => { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); } } return out; };
const slabs = (P, axis, cuts) => { let rest = P; const out = []; for (const c of cuts) { const a = clip(rest, p => c - p[axis]); if (a.length > 2) out.push(a); rest = clip(rest, p => p[axis] - c); if (rest.length < 3) return out; } out.push(rest); return out; };
const fan = P => { const o = []; for (let i = 2; i < P.length; i++) o.push(P[0], P[i - 1], P[i]); return o; };
function lay(p, w, h) {
  const [[a, b], [c, d], [e, f], [g, i]] = p, x1 = c - e, x2 = g - e, x3 = a - c + e - g, y1 = d - f, y2 = i - f, y3 = b - d + f - i, n = x1 * y2 - x2 * y1, u = (x3 * y2 - x2 * y3) / n, v = (x1 * y3 - x3 * y1) / n;
  return `matrix3d(${[(c - a + u * c) / w, (d - b + u * d) / w, 0, u / w, (g - a + v * g) / h, (i - b + v * i) / h, 0, v / h, 0, 0, 1, 0, a, b, 0, 1].map(q => q.toFixed(7)).join(',')})`;
}
const live = new WeakMap();
export function destroy(root) { const s = live.get(root); if (s) s.destroy(); }
export function init(root, opt = {}) {
  if (live.has(root)) { destroy(root); root.classList.add('is-live'); }
  if (!root || !root.classList.contains('is-live')) return { destroy() {} };
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const walk = $('.sp-walk'), stage = $('.sp-stage'), canvas = $('.sp-canvas'), tag = $('.sp-tag'), peek = $('.sp-peek'), hits = $$('.sp-hits a');
  const stops = $$('.sp-stop'), boxes = stops.map(s => s.querySelector('.sp-still')), base = canvas.dataset.kit, art = canvas.dataset.art;
  const off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  let slow = 0, cap = 2, q = 0, shown = 0, stop = -1, near = false, dead = false, raf = 0, last = 0, moved = 0, W = 1, HT = 1, dpr = 1, ready = false, first = true;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  let gl = null, eng = null;
  const sum = STEPS.reduce((a, b) => a + b), edge = STEPS.reduce((a, s) => (a.push(a[a.length - 1] + s / sum), a), [0]);
  const read = () => { const r = walk.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - stage.clientHeight)); };
  const beat = q => { for (let i = 0; i < STEPS.length; i++) if (q <= edge[i + 1] || i === STEPS.length - 1) return i & 1 ? (i - 1) / 2 + span(q, edge[i], edge[i + 1]) : i / 2; };
  const drift = q => { const i = up || Math.round(beat(q)), a = edge[2 * i], b = edge[2 * i + (up ? 3 : 1)]; return clamp((q - (a + b) / 2) / (b - a) * 2, -1, 1); };
  function mark(n) { if (n === stop) return; stop = n; stops.forEach((s, i) => s.classList.toggle('is-on', i === n)); root.dataset.stop = n; }
  let up = 0, u = 0, from = 0, seen = 0, stood = 0, held = 0, roam = 0;
  function aim(b, still, dt) {
    const i = Math.floor(b), k = Math.round(b);
    seen = isFlat(Math.round(shown)) && Math.abs(shown - Math.round(shown)) < .02 ? seen + dt : 0;
    if (up && (b <= up - 1 || b > up + 1 || (still && k < up && shown === up - 1))) up = u = 0;
    const z = isFlat(i) ? i : k; if (!up && isFlat(z) && shown > z + .98) { up = z; from = Math.min(b, z); u = 1; }
    if (!up) { if (still && isFlat(i) && b - i > .12) { up = from = i; u = clamp(shown - i); } else if (isFlat(k) && seen > FLAT && (still || b === k)) { up = k; from = Math.min(b, k); u = 0; } }
    if (up) u = Math.min(1, u + dt / RISE);
    if (still) b = k;
    if (!up) return b;
    if (b >= from) return Math.max(b, up + u);
    const s = (b - up + 1) / (from - up + 1), fold = .4 * u;
    return s > 1 - fold ? up + u * (1 - (1 - s) / fold) : up - 1 + s / (1 - fold);
  }
  function wait(goal, b, dt) {
    const k = Math.round(shown) > 2 ? 4 : 2, by = goal > shown ? shown < k + .02 && goal > k : shown > k - .02 && goal < k;
    stood = Math.abs(shown - k) < .02 ? stood + dt : 0;
    held = by && stood < HOLD && b > 0 && b < 5 && Math.abs(goal - shown) < 2.2 ? k : 0;
    return held || goal;
  }
  function wake() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } }
  function onScroll() { q = read(); moved = performance.now(); mark(STOP[held || Math.round(beat(q))]); if (near) wake(); }
  function frame(now) {
    raf = 0; if (dead) return;
    const gap = last ? now - last : 16.7, dt = Math.min(50, gap); last = now;
    slow += ((gap > 24 && gap < 400 ? 1 : 0) - slow) * .08;
    if (ready && slow > .6 && cap > 1.25) { cap = Math.max(1.25, dpr - .25); slow = 0; sharp(); eng.size(); }
    const still = now - moved > 130, b = beat(q), aimed = aim(b, still, dt), goal = ready ? wait(aimed, b, dt) : (held = 0, aimed), side = drift(q);
    mark(STOP[held || Math.round(b)]);
    shown += (goal - shown) * (1 - Math.exp(-dt / (still && !held ? 170 : 55))); if (Math.abs(goal - shown) < .003) shown = goal;
    lean.x += (lean.tx - lean.x) * (1 - Math.exp(-dt / 260)); lean.y += (lean.ty - lean.y) * (1 - Math.exp(-dt / 260));
    roam += (side - roam) * (1 - Math.exp(-dt / 240)); if (Math.abs(side - roam) < .002) roam = side;
    const settled = still && !held && shown === goal && goal % 1 === 0 && !isFlat(goal) && roam === side && Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) < .002;
    root.classList.toggle('is-turning', [0, 2, 4].some(i => shown > i + .3 && shown < i + .8));
    tag.classList.toggle('is-on', ready && goal === 4 && Math.abs(shown - 4) < .02);
    if (ready) eng.draw(shown, roam, lean);
    if (!settled) raf = requestAnimationFrame(frame);
  }
  function sharp() { dpr = Math.min(window.devicePixelRatio || 1, cap, W >= 900 && W * HT > 1.9e6 ? 1.5 : 2); }
  function measure() {
    W = stage.clientWidth; HT = stage.clientHeight; sharp();
    q = read(); if (first) { const b = beat(q); shown = Math.round(b); if (isFlat(shown)) { up = shown++; u = 1; from = Math.min(b, up); } roam = drift(q); first = false; } mark(STOP[Math.round(beat(q))]);
    if (eng) { eng.size(); if (near) wake(); }
  }
  const io = new IntersectionObserver(es => { near = es[es.length - 1].isIntersecting; if (near) { start(); onScroll(); } }, { rootMargin: '160% 0px' });
  io.observe(root); off.push(() => io.disconnect());
  let started = false;
  async function start() {
    if (started || opt.stills) return; started = true;
    try {
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance', stencil: false });
      if (!gl) return;
      eng = engine(); await eng.load(); if (dead) return;
      eng.size(); ready = true; eng.draw(shown, roam, lean); eng.draw(shown, roam, lean);
      root.classList.add('is-gl'); wake();
    } catch (e) { ready = false; root.classList.remove('is-gl'); if (!dead) console.info('sample section: still pictures', e.message); }
  }
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); ready = false; root.classList.remove('is-gl'); });
  on(canvas, 'webglcontextrestored', () => { started = false; start(); });
  on(window, 'scroll', onScroll, { passive: true });
  on(window, 'resize', measure);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    on(stage, 'pointermove', e => { lean.tx = e.clientX / W * 2 - 1; lean.ty = e.clientY / HT * 2 - 1; if (near) wake(); });
    on(stage, 'pointerleave', () => { lean.tx = lean.ty = 0; if (near) wake(); });
  }
  const calm = matchMedia('(prefers-reduced-motion:reduce)'); on(calm, 'change', () => { if (calm.matches) api.destroy(); });
  const show = e => { const a = e.target.closest && e.target.closest('[data-peek]'), src = a && base + a.dataset.peek; if (src && peek.getAttribute('src') !== src) peek.src = src; peek.classList.toggle('is-on', !!src); };
  if (peek) { on(root, 'pointerover', e => { if (e.pointerType === 'mouse') show(e); }); on(root, 'pointerleave', () => peek.classList.remove('is-on')); on(root, 'focusin', e => { if (e.target.matches(':focus-visible')) show(e); }); on(root, 'focusout', () => peek.classList.remove('is-on')); }
  const goTo = i => { const r = walk.getBoundingClientRect(), b = HOME[i], at = i === 0 ? 0 : i === 3 ? 1 : (edge[2 * b] + edge[2 * b + 1]) / 2; window.scrollTo({ top: window.scrollY + r.top + (r.height - stage.clientHeight) * at, behavior: 'instant' }); };
  on(root, 'focusin', e => { if (!e.target.matches(':focus-visible')) return; const s = e.target.closest('.sp-stop'); if (s) { const i = stops.indexOf(s); if (i !== stop) goTo(i); } });
  function engine() {
    const G = gl, aniso = G.getExtension('EXT_texture_filter_anisotropic');
    const progs = {}, tex = {}; let set = null, cams = null, spreads = null, lineSet = null, fboG = null, tagAt = null; const pageFbo = [], cuts = new Map();
    const prog = (name, vs, fs, attr) => {
      const p = G.createProgram();
      for (const [t, s] of [[G.VERTEX_SHADER, vs], [G.FRAGMENT_SHADER, fs]]) { const o = G.createShader(t); G.shaderSource(o, s); G.compileShader(o); if (!G.getShaderParameter(o, G.COMPILE_STATUS) && !G.isContextLost()) throw new Error(name + ': ' + G.getShaderInfoLog(o)); G.attachShader(p, o); }
      attr.forEach((a, i) => G.bindAttribLocation(p, i, a)); G.linkProgram(p); if (!G.getProgramParameter(p, G.LINK_STATUS) && !G.isContextLost()) throw new Error(name + ': ' + G.getProgramInfoLog(p));
      const u = {}, n = G.getProgramParameter(p, G.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = G.getActiveUniform(p, i); u[a.name] = [G.getUniformLocation(p, a.name), a.type]; }
      return progs[name] = { p, u };
    };
    prog('page', VPAGE, FPAGE, ['q']); prog('edge', VQUAD, FEDGE, ['q']); prog('shade', VQUAD, FSHADE, ['q']); prog('ground', VQUAD, FGROUND, ['q']);
    prog('layer', VL, FLAYER, ['a', 'b', 't']); prog('lcast', VLCAST, FLCAST, ['a', 'b', 't']); prog('pcast', VPCAST, FSOLID, ['q']); prog('mask', VMASK, FSOLID, ['a', 'b', 't']); prog('line', VLINE, FLINE, ['a', 'b', 'e']);
    const use = (name, ...sets) => { const { p, u } = progs[name]; G.useProgram(p); for (const vals of sets) for (const k in vals) { const l = u[k]; if (!l) continue; const v = vals[k]; switch (l[1]) { case G.FLOAT: G.uniform1f(l[0], v); break; case G.INT: case G.SAMPLER_2D: G.uniform1i(l[0], v); break; case G.FLOAT_VEC2: G.uniform2fv(l[0], v); break; case G.FLOAT_VEC3: G.uniform3fv(l[0], v); break; case G.FLOAT_VEC4: G.uniform4fv(l[0], v); break; case G.FLOAT_MAT4: G.uniformMatrix4fv(l[0], false, v); break; } } };
    const vao = (data, sizes) => { const v = G.createVertexArray(), b = G.createBuffer(), st = sizes.reduce((a, c) => a + c) * 4; G.bindVertexArray(v); G.bindBuffer(G.ARRAY_BUFFER, b); G.bufferData(G.ARRAY_BUFFER, new Float32Array(data), G.STATIC_DRAW); let o = 0; sizes.forEach((s, i) => { G.enableVertexAttribArray(i); G.vertexAttribPointer(i, s, G.FLOAT, false, st, o); o += s * 4; }); G.bindVertexArray(null); return { v, b, n: data.length * 4 / st }; };
    const free = o => { G.deleteVertexArray(o.v); G.deleteBuffer(o.b); };
    const tris = m => { G.bindVertexArray(m.v); G.drawArrays(G.TRIANGLES, 0, m.n); };
    const unit = vao([0, 0, 1, 0, 0, 1, 1, 1], [2]), quad = () => { G.bindVertexArray(unit.v); G.drawArrays(G.TRIANGLE_STRIP, 0, 4); };
    const leafMesh = vao(Array.from({ length: PW / STRIP + 1 }, (_, i) => [i * STRIP / PW, 0, i * STRIP / PW, 1]).flat(), [2]), strip = () => { G.bindVertexArray(leafMesh.v); G.drawArrays(G.TRIANGLE_STRIP, 0, leafMesh.n); };
    const bind = (i, t) => { G.activeTexture(G.TEXTURE0 + i); G.bindTexture(G.TEXTURE_2D, t); };
    const target = (w, h) => { const t = G.createTexture(), f = G.createFramebuffer(); bind(0, t); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA8, w, h, 0, G.RGBA, G.UNSIGNED_BYTE, null); for (const [k, v] of [[G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, k, v); G.bindFramebuffer(G.FRAMEBUFFER, f); G.framebufferTexture2D(G.FRAMEBUFFER, G.COLOR_ATTACHMENT0, G.TEXTURE_2D, t, 0); G.bindFramebuffer(G.FRAMEBUFFER, null); return { t, f, w, h }; };
    async function load() {
      const list = { cover: base + 'face-01.webp', p03: base + 'face-03.webp', p04: base + 'plates/plate-04.webp', ink: art + 'tower-ink.webp', tower: base + 'layers/tower-no-sun.webp', sun: base + 'layers/sun.webp', p56: base + 'plates/plate-05-06.webp', court: base + 'layers/courtyard-no-sun.webp', mask: art + 'tree-mask.webp', behind: art + 'tree-behind.webp', yours: art + 'yours.webp', hand: base + 'layers/figure-curator.webp' };
      const got = Object.entries(list).map(async ([k, url]) => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return [k, await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })]; });
      for (const p of got) p.catch(() => {});
      for (const p of got) {
        const [k, bmp] = await p; if (dead) return; await new Promise(r => requestAnimationFrame(r)); if (dead) return;
        const t = G.createTexture(); bind(0, t); G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA8, G.RGBA, G.UNSIGNED_BYTE, bmp); G.generateMipmap(G.TEXTURE_2D);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE); if (aniso) G.texParameterf(G.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        tex[k] = { t, w: bmp.width, h: bmp.height }; bmp.close();
      }
      if (!fboG) { fboG = target(1024, 760); bind(0, fboG.t); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR); G.generateMipmap(G.TEXTURE_2D); for (let i = 0; i < 2; i++) pageFbo.push(target(420, 594)); }
    }
    function basis(c) {
      const p = c.p * Math.PI / 180, b = c.b * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p), cb = Math.cos(b), sb = Math.sin(b);
      const r = [cb, -sb, 0], u = [sb * sp, cb * sp, cp], k = [-sb * cp, -cb * cp, sp], T = [c.t[0], c.t[1], Z];
      return { r, u, k, T, eye: add(T, k, D), flat: P => { const v = add(P, T, -1), w = D - dot(k, v); return [D * dot(r, v) / w, -D * dot(u, v) / w]; } };
    }
    function camera(c) {
      const B = basis(c), n = 500, f = 14000, a = c.k * D / (W / 2), d = c.k * D / (HT / 2), ox = c.sx / (W / 2) - 1, oy = 1 - c.sy / (HT / 2), C = -(f + n) / (f - n), E = -2 * f * n / (f - n);
      const row = (i, v) => [a * B.r[i] - ox * B.k[i], d * B.u[i] - oy * B.k[i], C * B.k[i], -B.k[i]];
      const tr = [-dot(B.r, B.T), -dot(B.u, B.T), -dot(B.k, B.T) - D];
      const M = new Float32Array([...row(0), ...row(1), ...row(2), a * tr[0] - ox * tr[2], d * tr[1] - oy * tr[2], C * tr[2] + E, -tr[2]]);
      return { M, eye: B.eye, put: P => { const s = B.flat(P); return [c.sx + s[0] * c.k, c.sy + s[1] * c.k]; } };
    }
    function cut(P, B) {
      const E = B.eye, [px, py, ps] = P.print, ref = (x, y) => add([P.x + x * P.s, P.y, Z], B.u, (P.base - y) * P.s);
      const hit = (x, y, axis, v) => { const p = ref(x, y), t = (v - E[axis]) / (p[axis] - E[axis]); return add(E, add(p, E, -1), t); };
      const flat = (x, y) => [px + x * ps, page(py + y * ps)];
      const make = (poly, at, extra, mid = P.w / 2, uvOf = (x, y) => [x / P.w, y / P.h]) => {
        const Ys = at ? hit(mid, at, 2, Z)[1] : 0, out = []; let top = 0;
        const vert = (x, y, wall, side) => { const f = flat(x, y); let s; if (Math.abs(f[0]) < .01) f[0] = side; if (wall) { s = hit(x, y, 1, Ys); s = [s[0], Ys, Math.max(0, s[2] - Z)]; } else { s = hit(x, Math.min(y, P.base + 26), 2, Z); s = [s[0], s[1], 0]; } top = Math.max(top, s[2]); const uv = uvOf(x, y); out.push(f[0], f[1], wall ? 1 : 0, ...s, uv[0], uv[1], 1 - y / P.h); };
        const xs = []; for (let i = -10; i <= 10; i++) xs.push((i * STRIP - px) / ps); const ys = []; for (let y = -480; y < P.h; y += 120) ys.push(y);
        for (const t of triangulate(poly)) for (const wall of at ? [1, 0] : [0]) { const h = at ? clip(t, p => wall ? at - p[1] : p[1] - at) : t; if (h.length < 3) continue; for (const a of slabs(h, 0, xs)) for (const b of slabs(a, 1, ys)) { const side = flat(b.reduce((n, p) => n + p[0], 0) / b.length, 0)[0] < 0 ? -1e-3 : 1e-3; for (const v of fan(b)) vert(v[0], v[1], wall, side); } }
        return { mesh: vao(out, [3, 3, 3]), hb: [page(py + at * ps), Ys], Ys, top, ...extra };
      };
      const list = P.layers.map((l, i) => make(l.poly, l.at, { kind: l.tree ? 2 : l.behind ? 1 : 0, at: l.at, tex: P.tex, i }));
      const s = P.sun, disc = make(box(s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r), s.at, { kind: 0, at: s.at, tex: 'sun', sun: 1 }, s.x, (x, y) => [(x - s.x + s.r) / s.r / 2, (y - s.y + s.r) / s.r / 2]);
      const out = s.front ? [...list, disc] : [disc, ...list]; out.hit = hit;
      return out;
    }
    function cutLines() {
      return drawing().map((D, i) => {
        const Y = page(620) + D.back, tri = [], seg = [], fold = [], cutsX = []; for (let j = -10; j <= 10; j++) cutsX.push(j * STRIP / PLAN.s);
        for (const t of triangulate(D.fill)) for (const a of slabs(t, 0, cutsX)) for (const p of fan(a)) tri.push(Math.abs(p[0]) < .01 ? Math.sign(a.reduce((n, p) => n + p[0], 0)) * 1e-3 : p[0] * PLAN.s, page(620) + p[1] * PLAN.s, 1, p[0], Y, p[1] * PLAN.up, 0, 0, 0);
        const stroke = (P, out) => { let l = 0; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], at = [0, 1]; for (const c of cutsX) { const t = (c - A[0]) / (B[0] - A[0]); if (t > .001 && t < .999) at.push(t); } at.sort((a, b) => a - b);
          for (let j = 1; j < at.length; j++) { const a = [mix(A[0], B[0], at[j - 1]), mix(A[1], B[1], at[j - 1])], b = [mix(A[0], B[0], at[j]), mix(A[1], B[1], at[j])], m = (a[0] + b[0]) / 2, side = m < 0 ? -1e-3 : 1e-3; if (Math.abs(a[0]) < 1e-2) a[0] = side; if (Math.abs(b[0]) < 1e-2) b[0] = side; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const [e, s] of [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]]) out.push(a[0], a[1], 0, b[0], b[1], 0, e, s, l + e * d); l += d; } } };
        D.lines.forEach(p => stroke(p, seg)); D.folds.forEach(p => stroke(p, fold));
        return { fill: vao(tri, [3, 3, 3]), line: vao(seg, [3, 3, 3]), fold: fold.length ? vao(fold, [3, 3, 3]) : null, Y, hb: [page(620), Y], i };
      });
    }
    function size() {
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(HT * dpr);
      set = W < 600 ? VIEW.one : VIEW.spread;
      if (!cuts.has(set)) cuts.set(set, { 1: cut(TOWER, basis(set[2])), 2: cut(COURT, basis(set[4])), 3: cut(HAND, basis(set[5])) });
      spreads = cuts.get(set); if (!lineSet) lineSet = cutLines();
      cams = set.map((c, i) => {
        const e = boxes[STOP[i]], B = basis(c), pts = c.see.map(B.flat);
        if (c.pop) { const P = PRINTS[STOP[i]], S = P.sun, r = (x, y) => B.flat(add([P.x + x * P.s, P.y, Z], B.u, (P.base - y) * P.s)); if (P !== HAND) for (const [x, y] of P === TOWER ? [[88, 300], [740, 60], [850, 900]] : [[96, 370], [1024, 104], [1352, 870]]) pts.push(r(x, y)); pts.push(r(S.x, S.y - S.r)); if (P === HAND) pts.push(B.flat([0, page(620) + 270, 708 * PLAN.up])); }
        const [ax, ay] = c.at || [.5, .5], x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
        const L = c.full ? 0 : e.offsetLeft, w = c.full ? W - (c.pop ? 10 : 0) : e.offsetWidth, k = Math.min(w / (x1 - x0), e.offsetHeight / (y1 - y0));
        return { ...c, k, sx: L + (w - k * (x1 - x0)) * ax - k * x0, sy: e.offsetTop + (e.offsetHeight - k * (y1 - y0)) * ay - k * y0, box: [x0, y0, x1, y1] };
      });
      const l = spreads[2].filter(l => l.kind === 1 && l.at === 857)[0]; tagAt = spreads[2].hit(TAG[0], TAG[1], 1, l.Ys);
    }
    function at(s) { const i = Math.min(4, Math.floor(s)), a = cams[i], b = cams[i + 1], u = s - i, t = ease(u), m = 4 * t * (1 - t), l = k => mix(a[k], b[k], t); return { t: [mix(a.t[0], b.t[0], t), mix(a.t[1], b.t[1], t)], p: l('p') + (i === 0 || i === 2 || i === 4 ? 4 * m : 0), b: l('b'), k: l('k') * (1 - (i & 1 ? 0 : .05) * m), sx: l('sx'), sy: l('sy') }; }
    function draw(s, wander, lean) {
      if (!cams) return;
      const c = at(clamp(s, 0, 4.99999)), up = Math.abs(s - Math.round(s)); c.b += (wander * 1.4 + lean.x * 1.6) * (1 - up); c.p += -lean.y * 1.2;
      const cam = camera(c), M = cam.M, eye = cam.eye;
      const cb = Math.cos(c.b * Math.PI / 180), sb = Math.sin(c.b * Math.PI / 180), Lw = norm([.34, .56, .92]), L = [cb * Lw[0] + sb * Lw[1], -sb * Lw[0] + cb * Lw[1], Lw[2]];
      const turn = [span(s, .02, .98), span(s, 2.33, 3), span(s, 4.25, 4.74)].map(ease), rise = [0, s < 2 ? span(s, 1, 2) : 1 - span(s, 2, 2.32), s < 4 ? span(s, 3, 4) : 1 - span(s, 4, 4.24), span(s, 4.75, 5)];
      const T = turn.findIndex(t => t > 0 && t < 1), R = T >= 0 ? T + 1 : turn.filter(t => t === 1).length, over = T >= 0 ? span(turn[T], .3, .7) : 0, give = T < 0 ? [0, 0] : [3.4 * over, 3.4 * (1 - over)];
      const sheetOf = i => { const a = Math.PI * (i > 2 ? 0 : turn[i]), g = .5 * Math.sin(a); return [a - .7 * g, 2 * g]; }, frame = k => ({ LF: k ? sheetOf(k - 1) : [Math.PI, 0], RF: sheetOf(k), low: T < 0 ? [0, 0] : k === T ? [give[0], 0] : [0, give[1]] });
      const left = R > 0 && T !== 0 ? 1 : T === 0 ? ease(span(turn[0], .8, .99)) : 0, zl = Z * left;
      const open = T >= 0 ? [T, T + 1].filter(k => k > 0) : R > 0 ? [R] : [];
      const pose = (k, l) => { const b = ease(span(rise[k], 0, .8)), r = l.sun && k < 3 ? ease(span(rise[k], .32, 1)) : b; return { hb: l.hb, r: Math.max(r, b > 0 ? 2e-4 : 0), rx: b * (2 - b), lift: 1.4 + (k === 3 ? .9 : 0) + (l.i || 0) * .12, kind: l.kind, crop: [610 / COURT.w, 370 / COURT.h, 400 / COURT.w, 470 / COURT.h] }; };
      const paint = l => { const t = tex[l.tex]; bind(0, t.t); if (l.kind) { bind(1, tex.mask.t); bind(2, tex.behind.t); } return t; };
      G.disable(G.DEPTH_TEST); G.enable(G.BLEND); G.blendFunc(G.ONE, G.ONE); G.blendEquation(G.MAX);
      const pics = (to, amt, low = 0) => { for (const k of open) for (const l of spreads[k]) { if (l.sun || !l.at) continue; const u = pose(k, l); if (T >= 0 && u.r < 1e-4) continue; paint(l); use('lcast', to, frame(k), u, { lift: u.lift + low * (1 - u.r), amt, X: 0, K: 1, N: 2 }); tris(l.mesh); } };
      const sheet = (to, i, amt) => { const f = sheetOf(i); use('pcast', to, { RF: f, LF: f, side: 1, lift: 0, amt }); strip(); };
      for (const side of [0, 1]) {
        const F = pageFbo[side], to = { Fo: [0, 0, Z], e1: [side ? 1 : -1, 0, 0], e2: [0, 1, 0], n: [0, 0, 1], L, fit: [0, -HH, 2 / PW, 2 / PH] };
        G.bindFramebuffer(G.FRAMEBUFFER, F.f); G.viewport(0, 0, F.w, F.h); G.clearColor(0, 0, 0, 0); G.clear(G.COLOR_BUFFER_BIT);
        if (T >= 0) { G.colorMask(true, false, false, false); sheet(to, T, 1); }
        G.colorMask(false, true, false, false); pics(to, 1, R === 2 ? 22 : 0); G.colorMask(true, true, true, true);
      }
      const GX = [-2100, -1900, 4200, 3300], gu = { Fo: [0, 0, 0], e1: [1, 0, 0], e2: [0, 1, 0], n: [0, 0, 1], L, fit: [GX[0], GX[1], 2 / GX[2], 2 / GX[3]] };
      G.bindFramebuffer(G.FRAMEBUFFER, fboG.f); G.viewport(0, 0, fboG.w, fboG.h); G.clearColor(0, 0, 0, 0); G.clear(G.COLOR_BUFFER_BIT);
      for (const [mask, to, amt] of [[0, gu, 1], [1, { ...gu, L: [0, 0, 1] }, 1]]) {
        G.colorMask(!mask, !!mask, false, false); if (!mask) pics(to, 1);
        use('pcast', to, { RF: [0, 0], LF: [Math.PI, 0], side: 1, lift: 0, amt }); strip(); if (left > .02) { use('pcast', { side: -1, amt: amt * left }); strip(); }
        if (T >= 0) sheet(to, T, mask ? .35 : 1);
      }
      G.colorMask(true, true, true, true); G.blendEquation(G.FUNC_ADD); G.blendFunc(G.ONE, G.ONE_MINUS_SRC_ALPHA); bind(0, fboG.t); G.generateMipmap(G.TEXTURE_2D);
      G.bindFramebuffer(G.FRAMEBUFFER, null); G.viewport(0, 0, canvas.width, canvas.height); G.clearColor(0, 0, 0, 0); G.clearDepth(1); G.clear(G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT);
      G.enable(G.DEPTH_TEST); G.depthFunc(G.LEQUAL); G.depthMask(false);
      use('ground', { M, O: [GX[0], GX[1], 0], A: [GX[2], 0, 0], B: [0, GX[3], 0], X: 0, px: [1 / fboG.w, 1 / fboG.h] }); quad();
      G.depthMask(true); G.disable(G.BLEND);
      const FACE = [['cover', 0, 1], ['p04', 0, 1], ['p56', .5, 1], ['yours', .5, 1]], BACK = [['p03', 1, 0], ['p56', .5, 0], ['yours', .5, 0]], bias = -.6;
      const block = (x, z) => { for (const [O, A, sh] of [[[Math.min(0, x), -HH, 0], [PW, 0, 0], .97], [[x, -HH, 0], [0, PH, 0], .88], [[Math.min(0, x), HH, 0], [PW, 0, 0], .8]]) { use('edge', { M, O, A, B: [0, 0, z - 3.6], shade: sh }); quad(); } use('edge', { M, O: [x, -HH, z - 3.6], A: [0, PH, 0], B: [-x, 0, 0], shade: .97 }); quad(); };
      block(PW, Z); if (zl > .5) block(-PW, zl);
      const front = (i, f, low = 0) => { const [k, a, b] = FACE[i]; bind(0, tex[k].t); use('page', { M, L, X: 0, bias, LF: f, RF: f, side: 1, lift: .7 - low, R: [a, 1, b, 0] }); strip(); };
      const back = (i, f, low = 0) => { const [k, a, b] = BACK[i]; bind(0, tex[k].t); use('page', { M, L, X: 0, bias, LF: f, RF: f, side: -1, lift: .7 - low, R: [a, 1, b, 0] }); strip(); };
      front(R, [0, 0], give[1]); if (R > (T >= 0 ? 1 : 0)) back(R - (T >= 0 ? 2 : 1), [Math.PI, 0], give[0]);
      if (T >= 0) { const f = sheetOf(T); front(T, f); back(T, f); }
      G.enable(G.BLEND); G.depthMask(false);
      const lies = R > (T >= 0 ? 1 : 0), fall = (pick, amt, blur, z) => { for (const side of [0, 1]) { if (!side && !lies) continue; const F = pageFbo[side]; bind(0, F.t); use('shade', { M, O: [0, -HH, Z + z], A: [side ? PW : -PW, 0, 0], B: [0, PH, 0], X: 0, tone: [.13, .06, .04], pick, amt, px: [blur / F.w, blur / F.h] }); quad(); } };
      const layer = (k, l) => { const t = paint(l), u = pose(k, l); bind(3, tex.ink.t); use('layer', { M, ...u, X: 0, K: 1, N: 2, I: 3, px: [1 / t.w, 1 / t.h], ink: l.sun ? 0 : 1, dev: k === 1 ? (s < 2 ? ease(span(s, 1.04, 1.86)) : 1) : 1, foot: l.at && !l.sun ? .88 : 1, shade: 1 }, frame(k)); tris(l.mesh); };
      if (T < 0) fall([0, 1, 0], mix(.34, .46, rise[R] || 0), mix(9, 3, rise[R] || 0), .9);
      for (const k of open) {
        if (k === 3) {
          const w = clamp(1.5 * c.k / .44, 1.2, 1.9) * dpr, common = l => ({ M, ...frame(3), hb: l.hb, r: ease(span(rise[3], 0, .85)), rx: ease(span(rise[3], 0, .85)), Ys: l.Y, plan: [PLAN.s, PLAN.up] });
          G.depthMask(true); G.colorMask(false, false, false, false); G.enable(G.POLYGON_OFFSET_FILL); G.polygonOffset(1, 2); for (const l of lineSet) { use('mask', common(l), { lift: 1.2 + l.i * .5, amt: 0 }); tris(l.fill); } G.disable(G.POLYGON_OFFSET_FILL); G.colorMask(true, true, true, true); G.depthMask(false);
          for (const l of lineSet) for (const [m, d] of [[l.line, 0], [l.fold, 1]]) if (m) { use('line', common(l), { lift: 1.4 + l.i * .5, S: [canvas.width, canvas.height], w: d ? w * .8 : w, dash: d, eye }); tris(m); }
        }
        for (const l of spreads[k]) layer(k, l);
      }
      if (T >= 0) fall([1, 0, 0], .40 * span(turn[T], 0, .1) * (1 - span(turn[T], .9, 1)), 8, 3.4);
      G.depthMask(true);
      overlay(s, cam);
    }
    function overlay(s, cam) {
      const r = Math.round(s), calm = Math.abs(s - r) < .02, quadOf = (a, b) => [[a, HH], [b, HH], [b, -HH], [a, -HH]].map(p => cam.put([p[0], p[1], Z]).map(v => v.toFixed(1)).join(',')).join(' ');
      hits.forEach(h => { const [k, side] = h.dataset.at.split(' '), onp = calm && +k === STOP[r]; h.style.display = onp ? '' : 'none'; if (onp) h.firstElementChild.setAttribute('points', side === 'L' ? quadOf(-PW, 0) : quadOf(0, PW)); });
      const p = cam.put(tagAt); tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
      if (peek && STOP[r] === 2) { const [x, y, z] = PEEK, w = PW * z, h = PH * z; peek.style.transform = lay([[x, y], [x + w, y], [x + w, y - h], [x, y - h]].map(p => cam.put([p[0], p[1], Z + 3])), 450, 637); }
    }
    function kill() { Object.values(tex).forEach(t => G.deleteTexture(t.t)); [fboG, ...pageFbo].forEach(f => { if (f) { G.deleteTexture(f.t); G.deleteFramebuffer(f.f); } }); cuts.forEach(c => Object.values(c).forEach(l => l.forEach(x => free(x.mesh)))); if (lineSet) lineSet.forEach(l => { free(l.fill); free(l.line); if (l.fold) free(l.fold); }); free(unit); free(leafMesh); Object.values(progs).forEach(p => G.deleteProgram(p.p)); }
    return { load, size, draw, kill, get cams() { return cams; } };
  }
  measure(); onScroll(); if (document.fonts) document.fonts.ready.then(() => { if (!dead) measure(); });
  const api = {
    destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); off.forEach(f => f()); if (eng) eng.kill(); root.classList.remove('is-gl', 'is-turning', 'is-live'); delete root.dataset.stop; live.delete(root); },
    hold(s) { if (ready) { cancelAnimationFrame(raf); raf = 1; eng.draw(s, 0, { x: 0, y: 0 }); } }, get ready() { return ready; }, get at() { return shown; }, get dpr() { return dpr; }, get cams() { return eng && eng.cams; }, get edge() { return edge; }
  };
  live.set(root, api);
  return api;
}

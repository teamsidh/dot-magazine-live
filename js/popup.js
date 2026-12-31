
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
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const page = y => HH - y;
const SPREAD = [[-PW, HH, Z], [PW, HH, Z], [-PW, -HH, 0], [PW, -HH, 0]], COVER = [[0, HH, Z], [PW, HH, Z], [0, -HH, 0], [PW, -HH, 0]], LEFT = [[-PW, HH, Z], [-PW, -HH, 0], [0, HH, Z], [0, -HH, 0]];
export const VIEW = {
  spread: [
    { t: [450, 0], p: 63, b: -11, see: COVER },
    { t: [0, 0], p: 80, b: 0, see: SPREAD },
    { t: [0, 0], p: 52, b: 9, see: SPREAD, pop: 1 },
    { t: [0, 0], p: 80, b: 0, see: SPREAD },
    { t: [0, 0], p: 50, b: 8, see: SPREAD, pop: 1 },
    { t: [0, 0], p: 80, b: 0, see: SPREAD },
    { t: [0, 0], p: 50, b: -3, see: SPREAD, cards: 'wide', near: 1, at: [.5, 1] },
    { t: [0, 0], p: 55, b: 6, see: SPREAD, pop: 1, at: [.5, .8] },
    { t: [0, 0], p: 50, b: 0, see: SPREAD, pop: 1, at: [.5, .8] } ],
  one: [
    { t: [450, 0], p: 63, b: -11, see: COVER },
    { t: [-450, 0], p: 80, b: 0, see: LEFT, at: [.06, .5] },
    { t: [0, 0], p: 50, b: 5, see: SPREAD, pop: 1, full: 1 },
    { t: [0, 0], p: 80, b: 0, see: SPREAD },
    { t: [0, 0], p: 55, b: 8, see: [[-455, HH, Z], [PW, HH, Z], [-455, -HH, 0], [PW, -HH, 0]], pop: 1, full: 1 },
    { t: [-450, 0], p: 80, b: 0, see: LEFT, at: [.06, .5] },
    { t: [0, 0], p: 46, b: -3, see: SPREAD, cards: 'tall', near: 1.3, at: [.5, .578] },
    { t: [0, 0], p: 55, b: 5, see: SPREAD, pop: 1 },
    { t: [0, 0], p: 50, b: 0, see: SPREAD, pop: 1 } ]
};
const HIGH = { 2: 64, 4: 66, 6: 56, 7: 60, 8: 64 }; VIEW.high = VIEW.one.map((c, i) => HIGH[i] ? { ...c, p: HIGH[i], at: [.5, i === 6 ? .45 : .36] } : c);
const STOP = [0, 1, 1, 2, 2, 3, 3, 4, 4];
const HUSH = { 0: [.1, .36, .64, .9], 2: [.2, .5, .76, .98], 4: [.2, .5, .76, .98], 6: [.1, .28, .64, .92], cut: [.04, .3, .72, 1] };
const HOME = [0, 2, 4, 6, 8], LAST = 8, SHARE = 5;
const WHEEL = [60, 150, 40, 160, 200, 150, 40, 160, 200, 150, 200, 190, 200, 230, 30, 230, 200], FINGER = [20, 170, 40, 190, 380, 150, 40, 180, 440, 100, 50, 150, 350, 50, 20, 40, 30];
const finger = window.matchMedia('(max-width: 899px), (hover: none) and (pointer: coarse)');
let STEPS, edge; const share = () => { STEPS = finger.matches ? FINGER : WHEEL; const sum = STEPS.reduce((a, b) => a + b); edge = STEPS.reduce((a, s) => (a.push(a[a.length - 1] + s / sum), a), [0]); }; share(); finger.addEventListener?.('change', share);
const MOVE = [.42, .46, .4, .46, .4, 1.9, 1, 1], STAY = { 1: 180, 2: 420, 3: 180, 4: 420, 5: 700, 6: 1000, 7: 120 }, READ = { 1: 800, 3: 650, 5: 800, 7: 300 };
const SEEN = 320, UNFOLD = .55, FAREWELL = 1, HURRY = 3.4, LEAF = .6, CUT = .6, PAGED = 1800;
const beat = q => { for (let i = 0; i < STEPS.length; i++) if (q <= edge[i + 1] || i === STEPS.length - 1) return i & 1 ? (i - 1) / 2 + span(q, edge[i], edge[i + 1]) : i / 2; };
const later = b => HOME.find(h => h >= b - 1e-6), sooner = b => HOME.findLast(h => h <= b + 1e-6);
const need = (s, stood = 0) => { let t = 0; MOVE.forEach((m, i) => t += m * clamp(i + 1 - s)); for (const k in STAY) if (+k >= s) t += Math.max(0, Math.min(STAY[k], +k === SHARE ? 320 : 1e4) - (+k === s ? stood : 0)) / 1000; return t; };
export function pace(S, y, len, dt) {
  const step = y - S.y, x = clamp(y, 0, len), sec = dt / 1000, leap = Math.abs(step) > 1200, now = leap ? 0 : step / sec; S.y = y;
  S.since += dt; if (Math.abs(step) > 500 && !leap) S.paged = PAGED;
  if (S.paged === PAGED && S.since > 200) { S.every = S.since < 3000 ? S.since : 1200; S.since = 0; } if (S.paged > 0) S.paged -= dt;
  S.quiet = step ? 0 : S.quiet + dt; const still = S.quiet > 100;
  S.v += (now - S.v) * (1 - Math.exp(-dt / 520)); S.now += (now - S.now) * (1 - Math.exp(-dt / 80)); S.mean += (now - S.mean) * (1 - Math.exp(-dt / 1200));
  if (S.quiet > 1200) S.tempo = S.mass = 0; else { const k = 1 - Math.exp(-dt / 2500); S.tempo += (now - S.tempo) * k; S.mass += (1 - S.mass) * k; }
  if ((y - S.turn) * S.way > 0) S.turn = y; else if ((S.turn - y) * S.way > 40) { S.way = -S.way; S.turn = y; }
  if (S.mem && Math.abs(step) > 200 && Math.abs(y - S.mem.y) < 3) { S.hold = S.mem.stop; S.held = y; } if (S.fresh > 0) { S.fresh -= dt; S.held = y; } if (Math.abs(y - S.held) > 24) S.hold = -1;
  if (leap) S.mem = { y: y - step, stop: S.rest };
  const down = S.way > 0, b = beat(x / len), held = S.hold >= 0, rest = S.rest = held ? S.hold : down ? later(b) : sooner(b), rush = Math.max(1, Math.min(Math.abs(S.v), Math.abs(S.mean) * 1.1), S.paged > 0 ? S.tall * 875 / S.every : 0), tempo = S.way * S.tempo / Math.max(.3, S.mass), speed = Math.max(rush, tempo * 1.25);
  if (S.lead && (b >= S.lead || !down || S.quiet > 450)) S.lead = 0; const front = Math.max(rest, S.lead);
  const want = held ? rest : still ? (down ? front : rest) : down ? Math.max(b, Math.min(S.shown, front)) : Math.min(b, Math.max(S.shown, rest));
  if (y > len + S.tall || y < -S.tall) return Object.assign(S, { shown: y < 0 ? 0 : LAST, goal: y < 0 ? 0 : LAST, cut: null, lead: 0, stood: 0, rests: true });
  let hurry = 1; if (speed > 150) hurry = clamp(down ? (need(S.shown, S.stood) + FAREWELL) / (Math.max(1, len - x) / speed) : (need(0) - need(S.shown) + .3) / (Math.max(1, x) / speed), 1, S.paged > 0 ? 3 : HURRY);
  if (down && !(S.paged > 0) && rest - S.shown > 2.1) hurry = Math.max(hurry, rest - S.shown > 4.1 ? 2.2 : 1.6);
  const time = (len + S.tall * .3 - x) / Math.max(1, S.now), leaves = down && !(S.paged > 0) && x + S.now * .25 > len && time < 1.6; if (leaves) hurry = S.shown > 6 ? HURRY * 1.6 : HURRY; else if (!down && !(S.paged > 0) && x + S.now * .25 < 0) hurry = HURRY * 1.6;
  if (S.cut) { const c = S.cut; c.u = Math.min(1, c.u + sec / Math.max(leaves ? .22 : .28, CUT * (c.to & 1 ? 1 : 1.3) / hurry)); S.goal = c.to; S.rests = false; if (c.u === 1) { S.shown = c.to; S.cut = null; } return S; }
  const turn = to => { S.cut = { from: S.shown, to, u: 0 }; S.stood = 0; S.rests = false; if (down) S.lead = later(to); return S; };
  const lies = S.shown % 2 < 1e-6 || Math.abs(S.shown - 5) < .02 || (S.shown >= 1 && S.shown <= 2) || (S.shown >= 3 && S.shown <= 4) || S.shown >= 7;
  if (lies) {
    const behind = Math.abs(rest - S.shown);
    if (still && down && S.shown - front > 1.9) return turn(front);
    if (leap && behind > 2.1) return turn(rest ? rest - 1 : 0);
    if (behind > 4.1 && !down && !(S.paged > 0)) return turn(rest ? rest - 1 : 0);
    if (down && !held && !(S.paged > 0) && (S.shown % 2 || !S.shown || S.stood >= SEEN)) {
      const to = leaves ? LAST : rest, next = HOME.find(h => h > S.shown + .02), takes = h => (LAST - h) / 2 * LEAF + .65;
      if (to >= next) { let h = next; while (leaves && h < LAST && takes(h) > time) h += 2; if (h > next || (S.shown < 7 && Math.abs(S.shown - SHARE) > .5 && h > 4 && (leaves || hurry > 2.6 || rest - S.shown > 2.1))) return turn(h); }
    }
  }
  const way = Math.sign(want - S.shown), stay = k => still && down && READ[k] && rest === k + 1 && !(S.paged > 0 && hurry > 1.4) ? READ[k] / hurry ** 1.3 : S.paged > 0 && !READ[k] ? STAY[k] * (down && rest === LAST ? mix(.9, 1.9, span(S.every, 900, 1600)) : 1.3) / hurry : k === SHARE && S.paged > 0 ? Math.max(STAY[k] / hurry ** 3, 800 * span(S.every, 800, 2400)) : Math.max(k === 2 || k === 4 || k === 6 ? SEEN : 0, STAY[k] / hurry ** (k === 6 ? 1 : k === SHARE ? 1.3 : 2)); let goal = want;
  if (lies && down && S.shown === 6 && S.paged > 0 && hurry > 2 && b > 6.3 && S.stood >= stay(6)) return turn(LAST);
  if (way) for (let k = way > 0 ? Math.ceil(S.shown) : Math.floor(S.shown); (want - k) * way > 0; k += way) if (STAY[k] && !(k === S.shown && S.stood >= stay(k))) { goal = k; break; }
  const far = Math.abs(goal - S.shown), leg = clamp(Math.floor(goal > S.shown ? S.shown + 1e-6 : S.shown - 1e-6), 0, LAST - 1);
  const most = sec / Math.max(MOVE[leg] / hurry * (way < 0 && leg === 5 ? .6 : 1), leg === 5 ? UNFOLD : 0), least = goal === Math.round(goal) ? sec * hurry * (leg === 5 ? .5 : 1) : 0;
  const go = Math.min(far, most, Math.max(far * (1 - Math.exp(-dt / (!still ? 55 : S.paged > 0 ? 170 / Math.max(1, hurry * .6) : 170))), least)), was = S.shown;
  S.shown = far - go < .002 ? goal : S.shown + way * go; S.stood = S.shown === was ? S.stood + dt : 0; S.goal = goal; S.rests = still && S.shown === want; S.hurry = hurry;
  return S;
}
const TOWER = { tex: 'tower', w: 920, h: 1644, base: 1584, print: [378, 326, 502 / 920], s: .62, x: 439, y: page(1212), sun: { x: 471, y: 432, r: 398, at: 1400 }, layers: [
  { at: 1424, poly: [[0,0],[920,0],[920,1644],[0,1644]] },
  { at: 1476, poly: [[105,600],[118,520],[172,476],[262,478],[330,540],[346,600],[330,650],[330,948],[296,968],[214,1000],[214,1128],[100,1122],[100,1048],[58,1018],[38,960],[42,945],[105,935]] },
  { at: 1500, poly: [[88,338],[182,292],[182,128],[366,128],[366,300],[492,402],[492,438],[340,477],[88,370]] },
  { at: 1508, poly: [[584,330],[586,240],[642,220],[704,240],[738,282],[776,254],[820,312],[808,368],[762,368],[738,330],[700,322],[660,338]] },
  { at: 1524, poly: [[461,812],[506,790],[506,588],[570,574],[719,634],[719,1040],[510,1006],[510,838],[461,822]] },
  { at: 1540, poly: [[68,1584],[68,1536],[108,1504],[112,1420],[114,1290],[104,1262],[104,1234],[118,1230],[118,1110],[160,1112],[214,1142],[302,1206],[382,1254],[456,1306],[547,1350],[547,1392],[518,1420],[456,1452],[456,1548],[388,1552],[352,1584]] }
] };
const COURT = { tex: 'court', w: 1800, h: 1273, base: 1262, print: [-900, 0, 1], s: .98, x: -882, y: page(1222), layers: [
  { at: 0, behind: 1, poly: [[0,1000],[1800,1000],[1800,1273],[0,1273]] },
  { at: 830, behind: 1, poly: [[284,180],[800,180],[800,1022],[284,1022]] },
  { at: 1018, poly: [[278,73],[1362,73],[1362,195],[1706,195],[1706,653],[775,653],[775,215],[310,215],[278,195]] },
  { at: 1018, poly: [[775,650],[1138,650],[1138,770],[775,770]] },
  { at: 1018, poly: [[1250,650],[1706,650],[1706,770],[1250,770]] },
  { at: 1018, poly: [[775,768],[1706,768],[1706,888],[1800,888],[1800,1030],[820,1021],[820,1015],[775,1015]] },
  { at: 1034, behind: 1, poly: [[0,0],[30,0],[140,73],[278,73],[278,195],[310,215],[310,1002],[0,1087]] },
  { at: 1060, tex: 'words', poly: [[60,216],[720,216],[720,486],[60,486]] },
  { at: 1060, tex: 'words', poly: [[930,216],[1740,216],[1740,486],[930,486]] },
  { at: 1130, tree: 1, steps: 1, poly: [[0,740],[520,740],[520,1168],[0,1168]] }
] };
const BLOCK = { tex: 'block', w: 800, h: 790, base: 778, on: [1486, 1216], high: 452, tag: [430, 44], cell: [1138, 653, 112], layers: [{ at: 772, steps: 1, poly: [[0,0],[800,0],[800,790],[0,790]] }] };
const GATE = { tex: 'gate', ink: 'gateInk', w: 1280, h: 770, base: 760, print: [-595, 143, .93], s: 1.36, x: -870.4, y: page(850), dot: { x: 640, y: 481, r: 158, low: 712, at: 704 }, layers: [
  { at: 698, poly: [[0,0],[1280,0],[1280,770],[0,770]] },
  { at: 716, poly: [[142,33],[305,33],[341,123],[339,175],[308,175],[308,390],[145,390],[145,333],[115,333],[115,281],[145,281]] },
  { at: 714, poly: [[963,90],[1037,34],[1132,50],[1154,133],[1154,234],[1132,238],[1132,301],[1081,301],[1081,288],[993,283],[960,280],[955,220],[906,193],[906,133],[963,133]] },
  { at: 720, poly: [[1017,513],[1133,530],[1133,722],[1017,728]] },
  { at: 725, poly: [[991,283],[1081,288],[1083,303],[1153,303],[1153,320],[1181,320],[1188,373],[1188,408],[1133,430],[1133,473],[1170,473],[1175,508],[1156,513],[1156,571],[1136,571],[1136,530],[1017,510],[970,490],[940,410],[970,393],[963,333]] },
  { at: 732, poly: [[100,510],[115,460],[180,460],[190,493],[313,400],[313,387],[373,387],[373,440],[368,640],[440,713],[440,733],[101,733],[101,600],[95,597],[95,581],[102,581]] },
  { at: 734, poly: [[800,560],[824,560],[841,513],[880,460],[930,453],[930,513],[990,501],[1017,508],[1017,673],[1013,740],[987,740],[800,721],[800,628],[791,627],[791,617],[800,615]] }
] };
const HAND = { tex: 'hand', w: 323, h: 913, base: 908, s: .39, layers: [{ at: 908, poly: [[0,0],[323,0],[323,908],[0,908]] }] };
const NEAR = { ...TOWER, s: .9, x: 205, y: page(1190) };
const PRINTS = { 1: TOWER, 2: COURT, 4: GATE };
const REACH = 1240;
const ROOM = { sheet: [860, 618], sun: { from: [438.9, -61.6, 755.1, 755.1], d: 14 }, parts: [
  { from: [296, 366, 692, 300], on: [514, 270, 346, 150], d: 58, by: 2 },
  { from: [968, 238, 448, 696], on: [0, 270, 224, 348], d: 112, by: 3 },
  { from: [304, 168, 556, 470], on: [230, 270, 278, 235], d: 156, by: 3 },
  { from: [140, 564, 1320, 528], on: [0, 0, 660, 264], d: 232 } ] };
export const CARDS = [
  { tex: 'cardStory', w: 404, h: 718, pic: [-30.26, 142.69, .2868], up: [30, 30, 30, 30, 24] },
  { tex: 'cardPost', w: 480, h: 600, pic: [-24.92, 41.08, .3271], up: [30, 34, 34, 34, 28] },
  { tex: 'cardLand', w: 800, h: 420, pic: [-35.35, 38.65, .3087], up: [40, 60, 60, 60, 56], cut: .53 } ];
const LATE = [.4, .26, .18, .1, 0];
const LAID = [432 - PW, page(424 + 718)];
export const DEAL = {
  wide: { shape: 1.15, lean: 32, a: [-7, 5, [-7, 9]], tip: 34, deep: 1.15 },
  tall: { shape: 1.12, lean: 28, a: [-5, 5, [-6, 8]], tip: 34, deep: 1.1 }
};
const PEEK = [-874, 100, .49];
const box = (a, b, c, d) => [[a, b], [a, d], [c, d], [c, b]];
const HEAD = '#version 300 es\nprecision highp float;\n';
const SHEET = `uniform vec2 LF,RF;vec3 sheet(float x,float y,float l,out vec3 n){vec2 f=x<0.?LF:RF;float s=abs(x)/${PW}.,h=f.x+f.y*s,m=x<0.?-1.:1.;
vec2 p=abs(f.y)<1e-3?vec2(cos(f.x),sin(f.x))*s*${PW}.:vec2(sin(h)-sin(f.x),cos(f.x)-cos(h))*${PW}./f.y;n=vec3(-sin(h),0.,cos(h))*m;return vec3(p.x,y,p.y+${Z}.)+n*l;}`;
const PLACE = SHEET + `uniform float r,rx,lift;uniform vec2 hb,low;vec3 place(vec3 a,vec3 b){if(r<1e-4){vec3 n;return sheet(a.x,a.y,lift-(a.x<0.?low.x:low.y),n);}float x=mix(a.x,b.x,rx),z=${Z}.+lift;if(a.z<.5)return vec3(x,mix(a.y,b.y,r),z);float l=mix(a.y-hb.x,b.z,r*r*r),t=r*1.5707963;return vec3(x,mix(hb.x,hb.y,r)+l*cos(t),z+l*sin(t));}`;
const VPAGE = HEAD + SHEET + 'in vec2 q;uniform mat4 M;uniform float side,lift;uniform vec4 R;out vec2 uv,vq;out vec3 N,at;void main(){vec3 P=sheet(side*max(q.x,1e-5)*'+PW+'.,(q.y-.5)*'+PH+'.,lift,N);P.x-=q.x>0.?0.:side*.8;uv=mix(R.xy,R.zw,q);vq=q;at=P;gl_Position=M*vec4(P,1.);}';
const RIM = 'vec3 rimmed(vec3 c,float b,float on){return on>0.?mix(c,vec3(.91,.286,.059),on*(1.-smoothstep(1.6,2.6,b/max(fwidth(b),1e-4)))):c;}';
const FPAGE = HEAD + RIM + `in vec2 uv,vq;in vec3 N,at;uniform sampler2D X,B;uniform vec3 L;uniform vec2 from;uniform float bias,band,wave,away,rim;uniform vec4 tone,keep;out vec4 o;
void main(){vec3 c=texture(X,uv,bias).rgb;if(wave<1.)c=mix(texture(B,uv,bias).rgb,c,smoothstep(0.,.035,wave*1.04-distance(at.xy,from)/${REACH}.));
if(tone.a>0.){bool k=uv.x>keep.x&&uv.x<keep.z&&uv.y>keep.y&&uv.y<keep.w;c=mix(c,tone.rgb,k?0.:(away>0.?smoothstep(0.,.09,tone.a*1.09-distance(at.xy,from)/away):tone.a)*smoothstep(band-.004,band+.004,uv.y));}
c*=1.-.20*exp(-vq.x*30.)-.07*exp(-vq.x*7.);vec2 e=min(vq,1.-vq)*vec2(${PW}.,${PH}.);c=rimmed(c,min(e.x,e.y),rim);float l=clamp(dot(normalize(N),L)/L.z,0.,1.2);o=vec4(c*mix(.72,1.,min(l,1.)),1.);}`;
const VQUAD = HEAD + 'in vec2 q;uniform mat4 M;uniform vec3 O,A,B;out vec2 vq;void main(){vq=q;gl_Position=M*vec4(O+q.x*A+q.y*B,1.);}';
const FEDGE = HEAD + 'in vec2 vq;uniform float shade;out vec4 o;void main(){o=vec4(mix(vec3(.76,.71,.63),vec3(.94,.91,.85),vq.y)*shade,1.);}';
const FSHADE = HEAD + `in vec2 vq;uniform sampler2D X;uniform vec3 tone,pick;uniform float amt;uniform vec2 px;out vec4 o;
void main(){float a=0.;for(int i=0;i<16;i++){float r=sqrt((float(i)+.5)/16.),t=float(i)*2.39996;a+=dot(texture(X,vq+vec2(cos(t),sin(t))*r*px).rgb,pick);}a*=amt/16.;o=vec4(tone*a,a);}`;
const FGROUND = HEAD + `in vec2 vq;uniform sampler2D X;uniform vec2 px;uniform float soft;out vec4 o;
void main(){float a=0.,b=0.;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.),t=float(i)*2.39996;vec2 d=vec2(cos(t),sin(t))*r;a+=textureLod(X,vq+d*px*14.,2.4).r;b+=textureLod(X,vq+d*px*44.,4.6).g;}
float s=(1.-(1.-a/12.*.24)*(1.-b/12.*.30))*smoothstep(0.,soft,gl_FragCoord.y);o=vec4(vec3(.23,.15,.09)*s,s);}`;
const VL = HEAD + PLACE + 'in vec3 a,b,t;uniform mat4 M;out vec2 uv;out float hv,hgt,fx;void main(){vec3 P=place(a,b);fx=abs(P.x)/'+PW+'.;uv=t.xy;hv=t.z;hgt=P.z-'+Z+'.;gl_Position=M*vec4(P,1.);}';
const PIC = `uniform sampler2D X,K,N;uniform vec4 crop;uniform int kind;
vec4 pic(vec2 u,float l){vec4 c=textureLod(X,u,l);if(kind>0){vec2 k=(u-crop.xy)/crop.zw;bool in1=all(greaterThan(k,vec2(0.)))&&all(lessThan(k,vec2(1.)));
if(kind==1){if(in1){vec4 n=textureLod(N,k,l);c=vec4(mix(c.rgb,n.rgb/max(n.a,.004)*c.a,n.a),c.a);}}else{float m=in1?textureLod(K,k,l).r:0.;c*=m;}}return c;}`;
const FLAYER = HEAD + PIC + `in vec2 uv;in float hv,hgt,fx;uniform sampler2D I;uniform float dev,shade,foot,ink,crease;uniform vec2 px;out vec4 o;
void main(){float lod=max(0.,log2(max(length(dFdx(uv)/px),length(dFdy(uv)/px))));vec4 c=pic(uv,lod-.4);c.rgb*=shade*mix(foot,1.,smoothstep(0.,80.,hgt))*(1.-crease*(.20*exp(-fx*30.)+.07*exp(-fx*7.)));
if(dev<1.){float d=smoothstep(0.,.035,dev*1.04-hv),k=ink>.5?clamp(textureLod(I,uv,max(0.,lod-1.1)).r*1.15,0.,1.):0.;vec4 w=ink>.5?mix(vec4(.9647,.9451,.9059,1.)*c.a,vec4(.08,.075,.07,1.),k):vec4(0.);c=mix(w,c,d);}
if(c.a<.004)discard;o=c;}`;
const THROW = `uniform vec3 Fo,e1,e2,n,L;uniform vec4 fit;out float far;vec4 thrown(vec3 P){float t=max(0.,dot(P-Fo,n)/dot(L,n));vec3 Q=P-L*t-Fo;far=t;return vec4((vec2(dot(Q,e1),dot(Q,e2))-fit.xy)*fit.zw-1.,0.,1.);}`;
const VLCAST = HEAD + PLACE + THROW + 'in vec3 a,b,t;out vec2 uv;void main(){uv=t.xy;gl_Position=thrown(place(a,b));}';
const FLCAST = HEAD + PIC + 'in vec2 uv;in float far;uniform float amt,near;out vec4 o;void main(){o=vec4(pic(uv,clamp(log2(1.+far*.05*(1.+near)),1.,5.5)).a*amt*(1.-near*.55*(1.-exp(-far/150.))));}';
const VPCAST = HEAD + SHEET + THROW + 'in vec2 q;uniform float side,lift;void main(){vec3 k;gl_Position=thrown(sheet(side*max(q.x,1e-5)*'+PW+'.,(q.y-.5)*'+PH+'.,lift,k));}';
const FSOLID = HEAD + 'uniform float amt;out vec4 o;void main(){o=vec4(amt);}';
const ROOMS = `uniform sampler2D A;uniform vec4 F[4],G[4];float room(int j,vec2 p,float l){vec2 k=(p-F[j].xy)/F[j].zw;return all(greaterThan(k,vec2(0.)))&&all(lessThan(k,vec2(1.)))?textureLod(A,mix(G[j].xy,G[j].zw,k),l).a:0.;}
float dusk(int j,vec2 p,float r,float l){float a=0.;for(int i=0;i<8;i++){float q=sqrt((float(i)+.5)/8.),t=float(i)*2.39996;a+=room(j,p+vec2(cos(t),sin(t))*q*r,l);}return a/8.;}`;
const VCARD = HEAD + 'in vec2 q;uniform mat4 M;uniform vec3 O,A3,B3;uniform vec4 R,W;out vec2 uv,vq,vp;void main(){vq=q;uv=mix(R.xy,R.zw,q);vp=W.xy+W.zw*q;gl_Position=M*vec4(O+q.x*A3+q.y*B3,1.);}';
const FCARD = HEAD + ROOMS + RIM + `in vec2 uv,vq,vp;uniform sampler2D X;uniform vec2 size,fold;uniform float back,shade,open,bias,rim;out vec4 o;
void main(){vec3 c=back>.5?vec3(.93,.905,.855):texture(X,uv,bias).rgb;vec2 e=min(vq,1.-vq)*size;
c*=1.-fold.x*(.10*exp(-vq.x*size.x/46.)+.10*exp(-vq.x*size.x/7.))-fold.y*(.10*exp(-(1.-vq.x)*size.x/46.)+.10*exp(-(1.-vq.x)*size.x/7.));
if(open>0.&&back<.5){float s=max(dusk(3,vp+vec2(34.,-30.)*open,46.*open+4.,2.),max(dusk(1,vp+vec2(24.,-22.)*open,30.*open+4.,1.6),dusk(2,vp+vec2(24.,-22.)*open,34.*open+4.,2.)));c*=1.-vec3(.38,.43,.50)*s*min(1.,open*1.5);}
c*=1.-.09*(1.-smoothstep(0.,1.6,min(e.x,e.y)));vec2 d=vec2(fold.x>.2?(1.-vq.x)*size.x:fold.y>.2?vq.x*size.x:e.x,e.y);c=rimmed(c,min(d.x,d.y),rim);o=vec4(c*(1.-(1.-shade)*vec3(.8,1.,1.4)),1.);}`;
const FROOM = HEAD + ROOMS + `in vec2 uv,vq,vp;uniform sampler2D X;uniform vec3 crop;uniform float shade,open;uniform int by;out vec4 o;
void main(){vec4 c=texture(X,uv,-.5);if(by>0&&open>0.){float s=dusk(by,vp+vec2(20.,-10.)*open,24.*open+3.,1.4);c.rgb*=1.-.34*s*open;}
float w=fwidth(vp.x);c*=clamp((vp.x-crop.x)/w+.5,0.,1.)*clamp((crop.y-vp.x)/w+.5,0.,1.)*clamp((vp.y-crop.z)/w+.5,0.,1.);if(c.a<.004)discard;o=vec4(c.rgb*shade,c.a);}`;
const FSOFT = HEAD + `in vec2 vq;uniform vec2 size,half_;uniform float sig,amt;out vec4 o;float g(float x){float t=1./(1.+.3275911*abs(x)),e=1.-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*exp(-x*x);return x<0.?-e:e;}
void main(){vec2 p=(vq-.5)*size;vec2 a=vec2(g((p.x+half_.x)/sig)-g((p.x-half_.x)/sig),g((p.y+half_.y)/sig)-g((p.y-half_.y)/sig))*.5;float s=a.x*a.y*amt;o=vec4(vec3(.235,.157,.04)*s,s);}`;
const VCCAST = HEAD + THROW + 'in vec2 q;uniform vec3 O,A3,B3;void main(){gl_Position=thrown(O+q.x*A3+q.y*B3);}';
const FDISC = HEAD + 'in vec2 vq;uniform sampler2D X;out vec4 o;void main(){o=texture(X,vec2(vq.x,1.-vq.y));if(o.a<.004)discard;}';
const RAD = Math.PI / 180, turned = a => [Math.cos(a * RAD), Math.sin(a * RAD), 0], stand = (lean, r = 1) => { const f = r * (90 - lean) * RAD; return [0, Math.cos(f), Math.sin(f)]; };
export function deal(t, set, away) {
  const L = DEAL[set ? set.how : 'wide'], out = [], c = 1 - t, e = (a, b) => ease(span(t, a, b)), z = (a, b) => 1 - ease(span(c, a, b));
  const on = away ? { rise: z(.3, 1), go: z(.25, 1), solo: 0, post: z(0, .62), land: z(0, .62), fold: z(0, .4), out: [z(0, .4), z(0, .3), z(0, .3)] }
    : { rise: e(.02, .27), go: e(.03, .36), solo: 1 - e(.47, .68), post: e(.48, .76), land: e(.57, .87), fold: e(.70, .94), out: [span(t, .16, .46), span(t, .64, .90), span(t, .78, 1)] };
  const V = stand(L.lean, on.rise), put = (card, O, a, k, u0, u1, open, more) => { const R = turned(a), C = CARDS[card], w = C.w * k * (u1 - u0); out.push({ card, O, R, V, n: norm(cross(R, V)), w, h: C.h * k, k, u0, u1, a, open, ...more }); return add(O, R, w); };
  const spot = (A, B, f) => [mix(A[0], B[0], f), mix(A[1], B[1], f), Z + 1.6];
  const [hero, post, land, solo] = set ? set.places : [0, 0, 0, 0].map(() => ({ O: LAID, k: 1 })), a0 = L.a[0] * on.go;
  const edge0 = put(0, spot(LAID, spot(hero.O, solo.O, on.solo), on.go), a0, mix(1, mix(hero.k, solo.k, on.solo), on.go), 0, 1, on.out[0], { fold: [0, 0], lies: 1 - on.rise });
  if (on.post > 0) put(1, spot(edge0, post.O, ease(span(on.post, .15, 1))), mix(a0 + 176, L.a[1], on.post), post.k * mix(.86, 1, on.post), 0, 1, on.out[1], { fold: [0, 0] });
  if (on.land > 0) {
    const a = mix(a0 + 174, L.a[2][0], on.land), k = land.k * mix(.86, 1, on.land), mid = put(2, spot(edge0, land.O, ease(span(on.land, .15, 1))), a, k, 0, CARDS[2].cut, on.out[2], { fold: [0, .35 + .3 * (1 - on.fold)] });
    put(2, mid, mix(a + 177, L.a[2][1], on.fold), k, CARDS[2].cut, 1, 0, { fold: [.35 + .3 * (1 - on.fold), 0] });
  }
  return out;
}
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
export const FITS = '(min-width:900px) and (min-height:561px),(min-height:541px) and (orientation:portrait),(min-width:560px) and (min-height:300px)';
const live = new WeakMap();
export function destroy(root) { const s = live.get(root); if (s) s.destroy(); }
export function init(root, opt = {}) {
  if (live.has(root)) { destroy(root); root.classList.add('is-live'); }
  if (!root || !root.classList.contains('is-live')) return { destroy() {} };
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const walk = $('.sp-walk'), stage = $('.sp-stage'), canvas = $('.sp-canvas'), tag = $('.sp-tag'), names = $$('.sp-name'), peek = $('.sp-peek'), hits = $$('.sp-hits a');
  const stops = $$('.sp-stop'), boxes = stops.map(s => s.querySelector('.sp-still')), base = canvas.dataset.kit, art = canvas.dataset.art;
  const off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  const kept0 = (() => { try { const p = history.state.dotSample; return location.hash === '#sample' && Array.isArray(p) && +p[0] > 0 && HOME[p[1]] != null ? HOME[p[1]] : -1; } catch { return -1; } })();
  let cap = 2, q = 0, shown = 0, stop = -1, near = false, dead = false, raf = 0, last = 0, seen = 0, W = 1, HT = 1, dpr = 1, ready = false, first = true;
  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const aim = { at: null, of: null, on: 0, x: -1, y: -1 }, lit = k => aim.of === k ? aim.on : 0;
  let gl = null, eng = null;
  const S = { shown: 0, goal: 0, stood: 0, quiet: 0, v: 0, now: 0, mean: 0, tempo: 0, mass: 0, way: 1, y: 0, turn: 0, cut: null, lead: 0, paged: 0, since: 1e4, every: 1200, rests: false, tall: 1, hold: -1, held: 0, fresh: 0, rest: 0, mem: null }; let y = 0, len = 1, roam = 0, own = false;
  const read = () => { const r = walk.getBoundingClientRect(); len = Math.max(1, r.height - stage.clientHeight); y = -r.top; return q = clamp(y / len); };
  const drift = () => { const i = Math.round(S.shown), a = i ? edge[2 * i - 1] : 0, b = edge[2 * i + 1]; return clamp((q - (a + b) / 2) / (b - a) * 2, -1, 1); };
  const resting = () => S.hold >= 0 ? S.hold : S.way > 0 ? later(beat(q)) : sooner(beat(q));
  const words = () => { if (S.cut) return STOP[Math.round(S.cut.u < .5 ? S.cut.from : S.cut.to)]; const i = Math.floor(S.shown), h = HUSH[i]; return STOP[!h || S.shown - i < (h[1] + h[2]) / 2 ? i : i + 1]; };
  const voice = () => { const i = Math.floor(S.shown), h = S.cut ? HUSH.cut : HUSH[i], f = S.cut ? S.cut.u : S.shown - i; return h ? Math.max(1 - span(f, h[0], h[1]), span(f, h[2], h[3])) : 1; };
  const copies = stops.map(s => s.querySelector('.sp-copy')); const acts = $('.sp-stage>.sp-acts'); let said = 1, handing = false;
  const link = acts.querySelector('.sp-link'), plainWay = ['#join', 'Go to Take part '], WAY = { 1: ['#featured', 'Get featured '], 2: ['#brands', 'Request to join '] };
  const lead = n => { const [to, say] = WAY[n] || plainWay; link.setAttribute('href', to); link.firstChild.data = say; };
  off.push(() => { lead(0); link.style.opacity = ''; });
  const row = n => n === STOP[LAST] ? 2 : W < 900 && (n === 1 || n === 2) ? 1 : 0;
  function speak(dt) {
    const v = voice(), i = Math.floor(S.shown), [from, to] = S.cut ? [Math.round(S.cut.from), S.cut.to] : [i, Math.min(LAST, S.shown > i ? i + 1 : i)], end = row(STOP[from]) !== row(STOP[to]); said = Math.min(v, said + dt / 240); if (end) handing = true; else if (said === 1) handing = false;
    copies.forEach((c, i) => { c.style.opacity = ready && i === stop ? said.toFixed(3) : ''; }); link.style.opacity = said.toFixed(3); acts.style.opacity = !ready ? '' : stop === STOP[LAST] ? 0 : handing ? said.toFixed(3) : 1; return said === v;
  }
  function mark(n) { if (n === stop) return; if (row(n) !== row(stop)) handing = true; said = stop < 0 && stops[n].classList.contains('is-on') ? 1 : 0; link.style.opacity = said.toFixed(3); stop = n; stops.forEach((s, i) => s.classList.toggle('is-on', i === n)); root.dataset.stop = n; lead(n); }
  function wake() { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } }
  function onScroll() { read(); aim.at = null; if (!ready) { if (S.way < 0 && y - S.turn > 40) S.way = 1; mark(STOP[resting()]); } if (near) wake(); }
  function frame(now) {
    raf = 0; if (dead) return;
    const woke = !last, gap = woke ? 16.7 : now - last, dt = clamp(gap, 4, 50); last = now; if (ready) spare(gap);
    if (woke && seen) { const z = Math.max(0, now - seen); S.v *= Math.exp(-z / 800); S.mean *= Math.exp(-z / 1300); if (z > 1200) S.tempo = S.mass = 0; else { S.tempo *= Math.exp(-z / 2500); S.mass = 1 - (1 - S.mass) * Math.exp(-z / 2500); } } seen = now;
    if (ready) pace(S, y, len, dt); else { if (S.fresh > 0) { S.fresh -= dt; S.held = y; } if (Math.abs(y - S.held) > 24) S.hold = -1; const r = resting(); Object.assign(S, { shown: r, goal: r, y, turn: S.way < 0 ? Math.min(S.turn, y) : y, v: 0, mean: 0, tempo: 0, mass: 0, stood: 0, cut: null, lead: 0, rests: true }); }
    shown = S.shown;
    mark(ready ? words() : STOP[shown]); const spoken = speak(dt);
    lean.x += (lean.tx - lean.x) * (1 - Math.exp(-dt / 260)); lean.y += (lean.ty - lean.y) * (1 - Math.exp(-dt / 260));
    if (aim.at !== aim.of && aim.on < .03) aim.of = aim.at; const rim = aim.at && aim.at === aim.of ? 1 : 0; aim.on += (rim - aim.on) * (1 - Math.exp(-dt / 70)); if (Math.abs(rim - aim.on) < .02) aim.on = rim;
    const side = own ? drift() : 0; roam += (side - roam) * (1 - Math.exp(-dt / 240)); if (Math.abs(side - roam) < .002) roam = side;
    tag.classList.toggle('is-on', ready && !S.cut && Math.abs(shown - 4) < .02);
    if (ready) eng.draw(shown, roam, lean, S.cut);
    if (!(S.rests && spoken && aim.at === aim.of && aim.on === rim && roam === side && Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) < .002)) raf = requestAnimationFrame(frame);
  }
  const load = { slow: 0, usual: 16.7, gaps: [], tried: 0, over: false };
  function clock(n, was, gaps = []) { if (!dead && !ready) requestAnimationFrame(t => { if (was) gaps.push(t - was); if (n) clock(n - 1, t, gaps); else load.usual = clamp(gaps.sort((a, b) => a - b)[gaps.length >> 1], 16.7, 50); }); }
  function spare(gap) {
    if (load.over || gap > 400) return;
    if (load.tried) {
      load.gaps.push(gap); if (load.gaps.length < 24) return;
      const now = load.gaps.slice(4).sort((a, b) => a - b)[10]; load.gaps = [];
      if (now > load.tried * .85) { cap = load.cap; load.over = true; sharp(); eng.size(); } load.tried = 0; load.slow = 0; return;
    }
    load.slow += ((gap > load.usual * 1.45 ? 1 : 0) - load.slow) * .08; load.mean = (load.mean || gap) + (gap - (load.mean || gap)) * .1;
    if (load.slow > .6 && dpr > 1.25) { load.cap = cap; load.tried = load.mean; cap = Math.max(1.25, dpr - .5); load.slow = 0; sharp(); eng.size(); }
  }
  function sharp() { dpr = Math.min(window.devicePixelRatio || 1, cap, W >= 900 && W * HT > 1.9e6 ? 1.5 : 2); }
  function measure() {
    W = stage.clientWidth; HT = stage.clientHeight; sharp();
    read(); S.tall = HT; const kept = HOME.find(h => h >= (S.cut ? S.cut.to : S.shown) - .5);
    if (first) { if (S.mem && Math.abs(y - S.mem.y) < 3) { S.hold = S.mem.stop; S.held = y; } else if (kept0 >= 0 && kept0 !== resting()) { if (kept0 === sooner(beat(q))) S.way = -1; else { S.hold = kept0; S.held = y; } } }   else if (y > 0 && y < len && resting() !== kept) { S.hold = kept; S.held = y; S.fresh = 500; }
    if (first) { S.shown = S.goal = shown = resting(); first = false; } S.y = S.turn = y; if (!ready) mark(STOP[resting()]);
    if (eng) eng.size(); if (near) wake();
  }
  const io = new IntersectionObserver(es => { near = es[es.length - 1].isIntersecting; if (near) { start(); onScroll(); } }, { rootMargin: '200% 0px' });
  io.observe(root); off.push(() => io.disconnect());
  const still = i => new Promise(done => { const m = boxes[i].querySelector('img'); m.loading = 'eager'; if (m.complete && m.naturalWidth) return done(); m.addEventListener('load', done, { once: true }); m.addEventListener('error', done, { once: true }); });
  let started = false, turn = 0;
  async function start() {
    if (started || opt.stills) return; started = true; const mine = ++turn, stale = () => dead || mine !== turn;
    try {
      const quick = await Promise.race([still(Math.max(0, stop)).then(() => true), new Promise(r => setTimeout(r, 300, false))]); if (stale()) return;
      const had = performance.getEntriesByName(boxes[Math.max(0, stop)].querySelector('img').currentSrc).pop();
      gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'high-performance', stencil: false });
      if (!gl || !quick || (had && had.duration > 450)) for (const i of stops.keys()) { await still(i); if (stale()) return; }
      if (!gl) return;
      clock(20); const fresh = engine(); await fresh.load(stale); if (stale()) return; eng = fresh;
      eng.size(); ready = true; said = 1; speak(0); eng.draw(shown, roam, lean); eng.draw(shown, roam, lean);
      root.classList.add('is-gl'); eng.size(); eng.draw(shown, roam, lean); setTimeout(() => { if (ready) { own = true; root.classList.add('is-own'); wake(); } }, 420); wake();
    } catch (e) { if (stale()) return; ready = own = false; root.classList.remove('is-gl', 'is-own'); if (!dead) console.info('sample section: still pictures', e.message); }
  }
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); turn++; ready = own = false; eng = null; roam = 0; root.classList.remove('is-gl', 'is-own'); speak(0); });
  on(canvas, 'webglcontextrestored', () => { started = false; start(); });
  try { const [a, b] = history.state.popup; if (HOME.includes(b)) S.mem = { y: a, stop: b }; } catch {}
  on(root, 'click', e => { if (!e.target.closest('a')) return; S.mem = { y, stop: resting() }; try { history.replaceState({ ...history.state, popup: [y, S.mem.stop] }, ''); } catch {} });
  on(window, 'scroll', onScroll, { passive: true });
  on(window, 'resize', measure);
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    on(stage, 'pointermove', e => { if (e.clientX === aim.x && e.clientY === aim.y) return; aim.x = e.clientX; aim.y = e.clientY; const a = S.quiet > 150 && e.target.closest('.sp-hits a'); aim.at = a ? a.dataset.at : null; lean.tx = e.clientX / W * 2 - 1; lean.ty = e.clientY / HT * 2 - 1; if (near) wake(); });
    on(stage, 'pointerleave', () => { lean.tx = lean.ty = 0; aim.at = null; if (near) wake(); });
  }
  const calm = matchMedia('(prefers-reduced-motion:reduce)'); on(calm, 'change', () => { if (calm.matches) api.destroy(); });
  const room = matchMedia(FITS); on(room, 'change', () => {
    if (room.matches) return; api.destroy();
    const back = () => { if (!room.matches) return; asleep.destroy(); if (!calm.matches) { root.classList.add('is-live'); init(root, opt); } }, asleep = { destroy() { room.removeEventListener('change', back); live.delete(root); } };
    live.set(root, asleep); room.addEventListener('change', back);
  });
  const show = e => { const a = e.target.closest && e.target.closest('[data-peek]'), src = a && base + a.dataset.peek; if (src && peek.getAttribute('src') !== src) peek.src = src; peek.classList.toggle('is-on', !!src); };
  if (peek) { on(root, 'pointerover', e => { if (e.pointerType === 'mouse') show(e); }); on(root, 'pointerleave', () => peek.classList.remove('is-on')); on(root, 'focusin', e => { if (e.target.matches(':focus-visible')) show(e); }); on(root, 'focusout', () => peek.classList.remove('is-on')); }
  let again = null; on(window, 'focus', () => { again = document.activeElement; setTimeout(() => { again = null; }); });
  const goTo = i => { const r = walk.getBoundingClientRect(), b = HOME[i], at = i === 0 ? 0 : b === LAST ? 1 : (edge[2 * b] + edge[2 * b + 1]) / 2; window.scrollTo({ top: window.scrollY + r.top + (r.height - stage.clientHeight) * at, behavior: 'instant' }); };
  on(root, 'focusin', e => { if (e.target === again || e.target.tabIndex < 0 || !e.target.matches(':focus-visible')) return; const s = e.target.closest('.sp-stop'); if (s) { const i = stops.indexOf(s); if (i !== STOP[resting()]) return goTo(i); } else if (y < -1) return goTo(0);
    const top = stage.contains(e.target) ? stage.getBoundingClientRect().top : 0; if (Math.abs(top) > 1) window.scrollBy({ top, behavior: 'instant' }); });
  on(window, 'keydown', e => { if ((e.key === ' ' || e.key === 'PageDown' || e.key === 'PageUp') && !e.repeat) S.paged = PAGED; }, { passive: true });
  function engine() {
    const G = gl, aniso = G.getExtension('EXT_texture_filter_anisotropic');
    const progs = {}, tex = {}; let set = null, cams = null, slip = [], spreads = null, table = null, narrow = false, fboG = null, tagAt = null; const pageFbo = [], cuts = new Map();
    const prog = (name, vs, fs, attr) => {
      const p = G.createProgram();
      for (const [t, s] of [[G.VERTEX_SHADER, vs], [G.FRAGMENT_SHADER, fs]]) { const o = G.createShader(t); G.shaderSource(o, s); G.compileShader(o); if (!G.getShaderParameter(o, G.COMPILE_STATUS) && !G.isContextLost()) throw new Error(name + ': ' + G.getShaderInfoLog(o)); G.attachShader(p, o); }
      attr.forEach((a, i) => G.bindAttribLocation(p, i, a)); G.linkProgram(p); if (!G.getProgramParameter(p, G.LINK_STATUS) && !G.isContextLost()) throw new Error(name + ': ' + G.getProgramInfoLog(p));
      const u = {}, n = G.getProgramParameter(p, G.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = G.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = [G.getUniformLocation(p, a.name), a.type]; }
      return progs[name] = { p, u };
    };
    prog('page', VPAGE, FPAGE, ['q']); prog('edge', VQUAD, FEDGE, ['q']); prog('shade', VQUAD, FSHADE, ['q']); prog('ground', VQUAD, FGROUND, ['q']);
    prog('layer', VL, FLAYER, ['a', 'b', 't']); prog('lcast', VLCAST, FLCAST, ['a', 'b', 't']); prog('pcast', VPCAST, FSOLID, ['q']); prog('disc', VQUAD, FDISC, ['q']);
    prog('card', VCARD, FCARD, ['q']); prog('room', VCARD, FROOM, ['q']); prog('soft', VQUAD, FSOFT, ['q']); prog('ccast', VCCAST, FSOLID, ['q']);
    const use = (name, ...sets) => { const { p, u } = progs[name]; G.useProgram(p); for (const vals of sets) for (const k in vals) { const l = u[k]; if (!l) continue; const v = vals[k]; switch (l[1]) { case G.FLOAT: G.uniform1f(l[0], v); break; case G.INT: case G.SAMPLER_2D: G.uniform1i(l[0], v); break; case G.FLOAT_VEC2: G.uniform2fv(l[0], v); break; case G.FLOAT_VEC3: G.uniform3fv(l[0], v); break; case G.FLOAT_VEC4: G.uniform4fv(l[0], v); break; case G.FLOAT_MAT4: G.uniformMatrix4fv(l[0], false, v); break; } } };
    const vao = (data, sizes) => { const v = G.createVertexArray(), b = G.createBuffer(), st = sizes.reduce((a, c) => a + c) * 4; G.bindVertexArray(v); G.bindBuffer(G.ARRAY_BUFFER, b); G.bufferData(G.ARRAY_BUFFER, new Float32Array(data), G.STATIC_DRAW); let o = 0; sizes.forEach((s, i) => { G.enableVertexAttribArray(i); G.vertexAttribPointer(i, s, G.FLOAT, false, st, o); o += s * 4; }); G.bindVertexArray(null); return { v, b, n: data.length * 4 / st }; };
    const free = o => { G.deleteVertexArray(o.v); G.deleteBuffer(o.b); };
    const tris = m => { G.bindVertexArray(m.v); G.drawArrays(G.TRIANGLES, 0, m.n); };
    const unit = vao([0, 0, 1, 0, 0, 1, 1, 1], [2]), quad = () => { G.bindVertexArray(unit.v); G.drawArrays(G.TRIANGLE_STRIP, 0, 4); };
    const leafMesh = vao(Array.from({ length: PW / STRIP + 1 }, (_, i) => [i * STRIP / PW, 0, i * STRIP / PW, 1]).flat(), [2]), strip = () => { G.bindVertexArray(leafMesh.v); G.drawArrays(G.TRIANGLE_STRIP, 0, leafMesh.n); };
    const bind = (i, t) => { G.activeTexture(G.TEXTURE0 + i); G.bindTexture(G.TEXTURE_2D, t); };
    const target = (w, h) => { const t = G.createTexture(), f = G.createFramebuffer(); bind(0, t); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA8, w, h, 0, G.RGBA, G.UNSIGNED_BYTE, null); for (const [k, v] of [[G.TEXTURE_MIN_FILTER, G.LINEAR], [G.TEXTURE_MAG_FILTER, G.LINEAR], [G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE], [G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE]]) G.texParameteri(G.TEXTURE_2D, k, v); G.bindFramebuffer(G.FRAMEBUFFER, f); G.framebufferTexture2D(G.FRAMEBUFFER, G.COLOR_ATTACHMENT0, G.TEXTURE_2D, t, 0); G.bindFramebuffer(G.FRAMEBUFFER, null); return { t, f, w, h }; };
    async function load(stale) {
      const list = { cover: base + 'face-01.webp', p03: art + 'p03.webp', p04: base + 'plates/plate-04.webp', ink: art + 'tower-ink.webp', tower: art + 'tower.webp', sun: base + 'layers/sun.webp', court: art + 'court-photo.webp', words: art + 'court-words.webp', block: art + 'clay-block.webp', mask: art + 'chair-mask.webp', behind: art + 'chair-behind.webp', p09: art + 'p09.webp', cardStory: art + 'card-story.webp', room: art + 'school.webp', cardPost: art + 'card-post.webp', cardLand: art + 'card-land.webp', yours: art + 'yours.webp', blank: art + 'yours-blank.webp', gate: art + 'gate.webp', gateInk: art + 'gate-ink.webp', hand: base + 'layers/figure-curator.webp' };
      const got = Object.entries(list).map(async ([k, url]) => { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return [k, await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' })]; });
      for (const p of got) p.catch(() => {});
      for (const p of got) {
        const [k, bmp] = await p; if (stale()) return; await new Promise(r => requestAnimationFrame(r)); if (stale()) return;
        const t = G.createTexture(); bind(0, t); G.pixelStorei(G.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); G.texImage2D(G.TEXTURE_2D, 0, G.RGBA8, G.RGBA, G.UNSIGNED_BYTE, bmp); G.generateMipmap(G.TEXTURE_2D);
        G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_S, G.CLAMP_TO_EDGE); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_WRAP_T, G.CLAMP_TO_EDGE); if (aniso) G.texParameterf(G.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        tex[k] = { t, w: bmp.width, h: bmp.height }; bmp.close();
      }
      if (!fboG) { fboG = target(1024, 760); bind(0, fboG.t); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR); G.generateMipmap(G.TEXTURE_2D); for (let i = 0; i < 2; i++) pageFbo.push(target(420, 594)); }
      print09(); print56();
    }
    const A4 = ROOM.parts.flatMap(p => p.from), B4 = ROOM.parts.flatMap(p => [p.on[0] / ROOM.sheet[0], p.on[1] / ROOM.sheet[1], (p.on[0] + p.on[2]) / ROOM.sheet[0], (p.on[1] + p.on[3]) / ROOM.sheet[1]]);
    const facet = p => p.lies === undefined ? .962 + .075 * p.n[0] : mix(.92 + .075 * p.n[0], 1, p.lies);
    function paper(p, M, eye) {
      const C = CARDS[p.card], [ax, ay, k] = C.pic, t = tex[C.tex]; bind(0, t.t); bind(1, tex.room.t);
      use('card', { M, X: 0, A: 1, F: A4, G: B4, O: p.O, A3: mul(p.R, p.w), B3: mul(p.V, p.h), R: [p.u0, 1, p.u1, 0], W: [(C.w * p.u0 - ax) / k, (C.h - ay) / k, C.w * (p.u1 - p.u0) / k, -C.h / k], size: [p.w, p.h], fold: p.fold, back: eye && dot(p.n, add(eye, p.O, -1)) < 0 ? 1 : 0, shade: facet(p), rim: lit('3 ' + p.card), open: ease(p.open), bias: -.5 }); quad();
    }
    function rooms(p, M, up, deep = 1) {
      const C = CARDS[p.card], [ax, ay, k] = C.pic, z = k * p.k, o = ease(p.open), wide = 260 * o, crop = [(-ax) / k - wide, (C.w - ax) / k + wide, (-ay) / k - wide];
      [ROOM.sun, ...ROOM.parts].forEach((r, i) => {
        const [x, y, w, h] = r.from, step = ease(span(p.open, LATE[i], LATE[i] + .6)), d = r.d * z * step * deep, O = add(add(add(p.O, p.R, (ax + x * k) * p.k), p.V, (C.h - ay - (y + h) * k) * p.k + d * up + C.up[i] * z * step), p.n, d + .25 + i * .22), u = i ? B4.slice(i * 4 - 4, i * 4) : [0, 0, 1, 1];
        bind(0, i ? tex.room.t : tex.sun.t); bind(1, tex.room.t);
        use('room', { M, X: 0, A: 1, F: A4, G: B4, O, A3: mul(p.R, w * z), B3: mul(p.V, h * z), R: [u[0], u[3], u[2], u[1]], W: [x, y + h, w, -h], crop, shade: mix(1, facet(p), .6), open: o, by: r.by || 0 }); quad();
      });
    }
    const bed = (p, M, amt) => { const W = p.w + 200, H2 = p.h + 200; use('soft', { M, O: [p.O[0] - 100, p.O[1] - 130, p.O[2] - .4], A: [W, 0, 0], B: [0, H2, 0], size: [W, H2], half_: [p.w / 2 - 10, p.h / 2 - 10], sig: 34, amt }); quad(); };
    function print56() {
      const w = 1800, h = PH, F = target(w, h), M = new Float32Array([1 / PW, 0, 0, 0, 0, -2 / PH, 0, 0, 0, 0, -.001, 0, 0, 0, 0, 1]);
      G.bindFramebuffer(G.FRAMEBUFFER, F.f); G.viewport(0, 0, w, h); G.disable(G.DEPTH_TEST); G.enable(G.BLEND); G.blendEquation(G.FUNC_ADD); G.blendFunc(G.ONE, G.ONE_MINUS_SRC_ALPHA); G.clearColor(1, 1, 1, 1); G.clear(G.COLOR_BUFFER_BIT);
      for (const k of ['court', 'words']) { bind(0, tex[k].t); use('disc', { M, X: 0, O: [-PW, -HH, 0], A: [2 * PW, 0, 0], B: [0, PH, 0] }); quad(); } G.bindFramebuffer(G.FRAMEBUFFER, null);
      bind(0, F.t); G.generateMipmap(G.TEXTURE_2D); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR); if (aniso) G.texParameterf(G.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      if (tex.p56) G.deleteTexture(tex.p56.t); G.deleteFramebuffer(F.f); tex.p56 = { t: F.t, w, h };
    }
    function print09() {
      const w = 1200, h = Math.round(w * PH / PW), F = target(w, h), M = new Float32Array([2 / PW, 0, 0, 0, 0, -2 / PH, 0, 0, 0, 0, -.001, 0, 1, 0, 0, 1]), p = deal(0)[0];
      G.bindFramebuffer(G.FRAMEBUFFER, F.f); G.viewport(0, 0, w, h); G.disable(G.DEPTH_TEST); G.enable(G.BLEND); G.blendEquation(G.FUNC_ADD); G.blendFunc(G.ONE, G.ONE_MINUS_SRC_ALPHA); G.clearColor(1, 1, 1, 1); G.clear(G.COLOR_BUFFER_BIT);
      bind(0, tex.p09.t); bind(1, tex.room.t); use('card', { M, X: 0, A: 1, F: A4, G: B4, O: [-PW, -HH, 0], A3: [PW, 0, 0], B3: [0, PH, 0], R: [0, 1, 1, 0], W: [0, 0, 1, 1], size: [1e6, 1e6], fold: [0, 0], back: 0, shade: 1, open: 0, bias: -.6 }); quad();
      bed(p, M, .34); paper(p, M); rooms(p, M, 0); G.bindFramebuffer(G.FRAMEBUFFER, null);
      bind(0, F.t); G.generateMipmap(G.TEXTURE_2D); G.texParameteri(G.TEXTURE_2D, G.TEXTURE_MIN_FILTER, G.LINEAR_MIPMAP_LINEAR); if (aniso) G.texParameterf(G.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      if (tex.p09full) G.deleteTexture(tex.p09full.t); G.deleteFramebuffer(F.f); tex.p09full = { t: F.t, w, h };
    }
    function basis(c) {
      const p = c.p * Math.PI / 180, b = c.b * Math.PI / 180, cp = Math.cos(p), sp = Math.sin(p), cb = Math.cos(b), sb = Math.sin(b);
      const r = [cb, -sb, 0], u = [sb * sp, cb * sp, cp], k = [-sb * cp, -cb * cp, sp], T = [c.t[0], c.t[1], Z];
      return { r, u, k, T, eye: add(T, k, D), flat: P => { const v = add(P, T, -1), w = D - dot(k, v); return [D * dot(r, v) / w, -D * dot(u, v) / w]; } };
    }
    const lens = (B, c) => ({ put: P => { const s = B.flat(P); return [c.sx + s[0] * c.k, c.sy + s[1] * c.k]; }, ground: (X, Y, z) => { const p = add(add(B.T, B.r, (X - c.sx) / c.k), B.u, (c.sy - Y) / c.k); return add(B.eye, add(p, B.eye, -1), (z - B.eye[2]) / (p[2] - B.eye[2])); } });
    function camera(c) {
      const B = basis(c), n = 500, f = 14000, a = c.k * D / (W / 2), d = c.k * D / (HT / 2), ox = c.sx / (W / 2) - 1, oy = 1 - c.sy / (HT / 2), C = -(f + n) / (f - n), E = -2 * f * n / (f - n);
      const row = (i, v) => [a * B.r[i] - ox * B.k[i], d * B.u[i] - oy * B.k[i], C * B.k[i], -B.k[i]];
      const tr = [-dot(B.r, B.T), -dot(B.u, B.T), -dot(B.k, B.T) - D];
      const M = new Float32Array([...row(0), ...row(1), ...row(2), a * tr[0] - ox * tr[2], d * tr[1] - oy * tr[2], C * tr[2] + E, -tr[2]]);
      return { M, eye: B.eye, ...lens(B, c) };
    }
    function cut(P, B) {
      const E = B.eye, [px, py, ps] = P.print, ref = (x, y) => add([P.x + x * P.s, P.y, Z], B.u, (P.base - y) * P.s);
      const hit = (x, y, axis, v) => { const p = ref(x, y), t = (v - E[axis]) / (p[axis] - E[axis]); return add(E, add(p, E, -1), t); };
      const flat = (x, y) => [px + x * ps, page(py + y * ps)];
      const make = (poly, at, extra, mid = P.w / 2, uvOf = (x, y) => [x / P.w, y / P.h]) => {
        const Ys = at ? hit(mid, at, 2, Z)[1] : 0, out = []; let top = 0;
        const vert = (x, y, wall, side) => { const f = flat(x, y); let s; if (Math.abs(f[0]) < .01) f[0] = side; if (wall) { s = hit(x, y, 1, Ys); s = [s[0], Ys, Math.max(0, s[2] - Z)]; } else { s = hit(x, Math.min(y, P.base + 26), 2, Z); s = [s[0], s[1], 0]; } top = Math.max(top, s[2]); const uv = uvOf(x, y); out.push(f[0], f[1], wall ? 1 : 0, ...s, uv[0], uv[1], P.dot ? Math.hypot(x - P.dot.x, y - P.dot.y) * P.s / REACH : 1 - y / P.h); };
        const xs = []; for (let i = -10; i <= 10; i++) xs.push((i * STRIP - px) / ps); const ys = []; for (let y = -480; y < P.h; y += 120) ys.push(y);
        for (const t of triangulate(poly)) for (const wall of at ? [1, 0] : [0]) { const h = at ? clip(t, p => wall ? at - p[1] : p[1] - at) : t; if (h.length < 3) continue; for (const a of slabs(h, 0, xs)) for (const b of slabs(a, 1, ys)) { const side = flat(b.reduce((n, p) => n + p[0], 0) / b.length, 0)[0] < 0 ? -1e-3 : 1e-3; for (const v of fan(b)) vert(v[0], v[1], wall, side); } }
        return { mesh: vao(out, [3, 3, 3]), hb: [page(py + at * ps), Ys], Ys, top, ...extra };
      };
      const list = P.layers.map((l, i) => make(l.poly, l.at, { kind: l.tree ? 2 : l.behind ? 1 : 0, at: l.at, tex: l.tex || P.tex, pen: P.ink || 'ink', steps: l.steps, i })); list.hit = hit; if (!P.sun) return list;
      const s = P.sun, disc = make(box(s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r), s.at, { kind: 0, at: s.at, tex: 'sun', sun: 1 }, s.x, (x, y) => [(x - s.x + s.r) / s.r / 2, (y - s.y + s.r) / s.r / 2]);
      const out = s.front ? [...list, disc] : [disc, ...list]; out.hit = hit;
      return out;
    }
    function arrange(c, B, X, Y, w, h) {
      const L = DEAL[c.cards], V = stand(L.lean), eyeglass = lens(B, c), low = slip.map(s => Math.max(s[1] + 3, h * (c.cards === 'wide' ? .064 : .097)));
      const fit = (i, x, foot, tall) => {
        const C = CARDS[i], as = [L.a[i]].flat(), us = C.cut && as[1] !== undefined ? [C.cut, 1 - C.cut] : [1]; let O = eyeglass.ground(x, foot, Z + 1.6), k = tall / C.h / c.k;
        for (let n = 0; n < 9; n++) {
          const pts = []; let P = O; us.forEach((u, j) => { const Q = add(P, turned(as[j]), C.w * k * u); for (const q of [P, Q]) pts.push(eyeglass.put(q), eyeglass.put(add(q, V, C.h * k))); P = Q; });
          const x0 = Math.min(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1])), at = eyeglass.put(O);
          k *= tall / (y1 - y0); O = eyeglass.ground(at[0] + x - x0, at[1] + foot - y1, Z + 1.6);
        }
        return { O, k };
      };
      const tall = Math.min(h - low[0] - 6, w * (c.cards === 'wide' ? .72 : .8), c.cards === 'wide' ? h * .8 : 1e4), wide = tall * .5627, foot = Y + h - low[0] - Math.max(0, h - low[0] - 6 - tall) * .42;
      const left = X + wide * (c.cards === 'wide' ? .215 : .14), col = left + wide * 1.17 + 6, room = X + w - col, lh = Math.min(room * .51, (tall - low[1] - 8) * .43), gap = 8 + lh * .13, ph = Math.min(tall - lh - gap - low[1], room), pw = ph * .8;
      const solo = Math.min(h - low[0] - 6, tall * 1.1, w * 1.1), alone = Math.max(solo, c.cards === 'tall' ? Math.min(h - low[0] - 6, w * 1.12) : 0);
      return { how: c.cards, places: [fit(0, left, foot, tall), fit(1, col + (room - pw) * .5, foot - lh - gap - low[1], ph), fit(2, col + (room - lh / .525) * .4, foot, lh), fit(0, X + w * .5 - alone * .28, foot + (alone - tall) * .4, alone)] };
    }
    function courtyard(B) {
      const list = cut(COURT, B), [x, y] = BLOCK.on, foot = list.hit(x, y, 2, Z), k = BLOCK.high / 764 * COURT.s, [cx, cy, cw] = BLOCK.cell, q = cw / 723;
      const block = cut({ ...BLOCK, s: k, x: foot[0] - BLOCK.w / 2 * k, y: foot[1], print: [cx - PW - 62 * q, cy - 14 * q, q] }, B);
      return Object.assign([...list, ...block], { hit: list.hit, tag: block.hit(...BLOCK.tag, 1, block[0].Ys) });
    }
    function size() {
      slip = names.map(e => [e.offsetWidth, e.offsetHeight]);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(HT * dpr);
      narrow = W < 600 && HT > W; set = !narrow ? VIEW.spread : HT >= W * 2 ? VIEW.high : VIEW.one;
      if (!cuts.has(set)) {
        const B = basis(set[LAST]), gate = cut(GATE, B), at = [640, 740], [px, py, ps] = GATE.print, k = ps / GATE.s * HAND.s, hand = cut({ ...HAND, x: -196 * HAND.s, y: gate.hit(...at, 2, Z)[1], print: [px + at[0] * ps - 196 * k, py + at[1] * ps - HAND.base * k, k] }, B);
        hand.forEach(l => { l.hand = true; }); cuts.set(set, { 1: cut(narrow ? NEAR : TOWER, basis(set[2])), 2: courtyard(basis(set[4])), 4: Object.assign([...gate, ...hand], { hit: gate.hit }) });
      }
      spreads = cuts.get(set);
      cams = set.map((c, i) => {
        const e = boxes[STOP[i]], B = basis(c); let pts = c.see.map(B.flat);
        if (c.see === LEFT) { const all = SPREAD.map(B.flat), size = P => Math.min(e.offsetWidth / (Math.max(...P.map(p => p[0])) - Math.min(...P.map(p => p[0]))), e.offsetHeight / (Math.max(...P.map(p => p[1])) - Math.min(...P.map(p => p[1])))); if (size(pts) < 1.5 * size(all)) { pts = all; c = { ...c, at: [.5, .5] }; } }
        if (c.pop) { const P = narrow && i === 2 ? NEAR : PRINTS[STOP[i]], S = P.sun, r = (x, y) => B.flat(add([P.x + x * P.s, P.y, Z], B.u, (P.base - y) * P.s)); for (const [x, y] of i === 2 ? [[88, 300], [740, 60], [850, 900]] : i === 4 ? [[0, 0], [0, 1262], [1800, 73], [1800, 1262]] : [[30, 750], [145, 33], [1160, 33], [1255, 750]]) pts.push(r(x, y)); if (S) pts.push(r(S.x, S.y - S.r)); }
        const [ax, ay] = c.at || [.5, .5], x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), y0 = Math.min(...pts.map(p => p[1])), y1 = Math.max(...pts.map(p => p[1]));
        let L = c.full ? 5 : e.offsetLeft, top = e.offsetTop, w = c.full ? W - 10 : e.offsetWidth, tall = e.offsetHeight;
        if (c.cards) { const f = DEAL[c.cards].shape, fw = Math.min(w, tall * f); L += (w - fw) * ax; top += (tall - fw / f) * ay; w = fw; tall = fw / f; }
        const k = Math.min(w / (x1 - x0), tall / (y1 - y0)) * (c.near || 1);
        const cam = { ...c, k, sx: L + (w - k * (x1 - x0)) * ax - k * x0, sy: top + (tall - k * (y1 - y0)) * ay - k * y0, box: [x0, y0, x1, y1] };
        if (c.cards) {
          cam.sx = L + (w - k * (x0 + x1)) / 2; cam.sy = top + tall + 4 - k * y1; table = arrange(cam, B, L, top, w, tall); const P = deal(1, table).flatMap(p => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([u, v]) => B.flat(add(add(p.O, p.R, u * p.w), p.V, v * p.h))));
          cam.box = [Math.min(x0, ...P.map(p => p[0])), Math.min(y0, ...P.map(p => p[1])), Math.max(x1, ...P.map(p => p[0])), Math.max(y1, ...P.map(p => p[1]))];
        }
        return cam;
      });
      tagAt = spreads[2].tag;
    }
    const between = (a, b, t, lift, back) => { const m = 4 * t * (1 - t), l = k => mix(a[k], b[k], t); return { t: [mix(a.t[0], b.t[0], t), mix(a.t[1], b.t[1], t)], p: l('p') + lift * m, b: l('b'), k: l('k') * (1 - back * m), sx: l('sx'), sy: l('sy') }; };
    function at(s) { const i = Math.min(LAST - 1, Math.floor(s)), u = s - i, turns = !(i & 1); return between(cams[i], cams[i + 1], ease(i === 5 ? Math.min(1, u * 2.4) : u), turns ? 4 : 0, turns ? .05 : 0); }
    const TURNS = [[.02, .98], [2.33, 3], [4.32, 5], [6.3, 6.74]];
    function scene(s) {
      const i = TURNS.findIndex(([a, b]) => s > a && s < b), R = TURNS.filter(t => s >= t[1]).length;
      return { lo: i < 0 ? R : i, hi: i < 0 ? R : i + 1, t: i < 0 ? 0 : ease(span(s, ...TURNS[i])), last: span(s, 6.4, 7), dev: s < 2 ? ease(span(s, 1.04, 1.86)) : 1, dot: span(s, 7, 8), quiet: s < 6 ? span(s, 5.03, 5.32) : 1, away: s > 6,
        rise: [0, s < 2 ? span(s, 1, 2) : 1 - span(s, 2, 2.32), s < 4 ? span(s, 3, 4) : 1 - span(s, 4, 4.31), s < 6 ? span(s, 5, 6) : 1 - span(s, 6, 6.3), span(s, 6.68, 7)] };
    }
    function leap({ from, to, u }) {
      const a = scene(from), b = scene(to), on = b.hi > a.hi, k = ease(span(u, .22, .9)), fall = 1 - span(u, 0, .3), up = span(u, .55, 1), late = u > .5;
      if (a.hi === b.hi) return { ...b, lo: b.hi, t: 0, rise: a.rise.map((r, i) => mix(r, b.rise[i], ease(u))) };
      return { lo: Math.min(a.hi, b.hi), hi: Math.max(a.hi, b.hi), t: on ? k : 1 - k, last: mix(a.last, b.last, k), dot: b.hi === 4 ? b.dot : a.dot, dev: a.hi === 1 ? a.dev : b.hi === 1 ? b.dev : 1, quiet: b.hi === 3 ? b.quiet * up : a.quiet, away: a.rise[3] > 0 && !late, rise: a.rise.map((r, i) => i === a.hi ? r * fall : i === b.hi ? b.rise[i] * up : 0) };
    }
    function draw(s, wander, lean, cutting) {
      if (!cams) return;
      const c = cutting ? between(at(clamp(cutting.from, 0, LAST - 1e-5)), at(clamp(cutting.to, 0, LAST - 1e-5)), ease(cutting.u), 3, .05) : at(clamp(s, 0, LAST - 1e-5)), up = cutting ? 1 : Math.abs(s - Math.round(s));
      c.b += (wander * (Math.round(s) === 6 || s > 7.5 ? 2.6 : 1.4) + lean.x * 1.6) * (1 - up); c.p += -lean.y * 1.2;
      const cam = camera(c), M = cam.M, eye = cam.eye, { lo, hi, t, last, dot, dev: drawn, quiet, away, rise } = cutting ? leap(cutting) : scene(s), turning = lo !== hi;
      const cb = Math.cos(c.b * RAD), sb = Math.sin(c.b * RAD), Lw = norm([mix(.34, .26, last), mix(.56, .13, last), .92]), L = [cb * Lw[0] + sb * Lw[1], -sb * Lw[0] + cb * Lw[1], Lw[2]];
      const strip9 = rise[3] > 0 ? deal(rise[3], table, away) : null, over = turning ? span(t, .3, .7) : 0, give = turning ? [3.4 * over, 3.4 * (1 - over)] : [0, 0];
      const a = Math.PI * t, bend = .5 * Math.sin(a), LEAF = [a - .7 * bend, 2 * bend], FLAT = [0, 0], OVER = [Math.PI, 0], frame = k => ({ LF: turning && k === hi ? LEAF : OVER, RF: turning && k === lo ? LEAF : FLAT, low: turning ? (k === lo ? [give[0], 0] : [0, give[1]]) : [0, 0] });
      const left = lo > 0 ? 1 : hi > 0 ? ease(span(t, .8, .99)) : 0, zl = Z * left;
      const open = [...new Set([lo, hi])].filter(k => k > 0);
      const pose = (k, l) => { const b = ease(span(rise[k], 0, .8)), r = l.sun ? ease(span(rise[k], .32, 1)) : b; return { hb: l.hb, r: Math.max(r, b > 0 ? 2e-4 : 0), rx: b * (2 - b), lift: 1.4 + (l.hand ? 1.6 : 0) + (l.i || 0) * .12, kind: l.kind, crop: [0, 740 / COURT.h, 520 / COURT.w, 430 / COURT.h] }; };
      const paint = l => { const t = tex[l.tex]; bind(0, t.t); if (l.kind) { bind(1, tex.mask.t); bind(2, tex.behind.t); } return t; };
      const lifted = ease(span(dot, 0, .44)), wave = dot >= 1 ? 1 : 1 - Math.pow(1 - span(dot, .42, 1), 1.5);
      G.disable(G.DEPTH_TEST); G.enable(G.BLEND); G.blendFunc(G.ONE, G.ONE); G.blendEquation(G.MAX);
      const pics = (to, amt, low = 0, near = 0, only) => { for (const k of open) if (k === 3) { if (strip9) for (const p of strip9) if (p.lies !== 1) { use('ccast', to, { O: p.O, A3: mul(p.R, p.w), B3: mul(p.V, p.h), amt }); quad(); } } else for (const l of spreads[k]) { if (l.sun || !l.at || (only && !l[only])) continue; const u = pose(k, l); if ((turning || k === 4 || k === 2) && u.r < 1e-4) continue; paint(l); use('lcast', to, frame(k), u, { lift: u.lift + low * (1 - u.r), amt, near: near * u.r, X: 0, K: 1, N: 2 }); tris(l.mesh); } };
      const sheet = (to, amt) => { use('pcast', to, { RF: LEAF, LF: LEAF, side: 1, lift: 0, amt }); strip(); };
      for (const side of [0, 1]) {
        const F = pageFbo[side], to = { Fo: [0, 0, Z], e1: [side ? 1 : -1, 0, 0], e2: [0, 1, 0], n: [0, 0, 1], L, fit: [0, -HH, 2 / PW, 2 / PH] };
        G.bindFramebuffer(G.FRAMEBUFFER, F.f); G.viewport(0, 0, F.w, F.h); G.clearColor(0, 0, 0, 0); G.clear(G.COLOR_BUFFER_BIT);
        if (turning) { G.colorMask(true, false, false, false); sheet(to, 1); } else if (hi === 2) { G.colorMask(true, false, false, false); pics(to, 1, 0, .4, 'steps'); }
        G.colorMask(false, true, false, false); pics(to, 1, hi === 2 ? 22 : 0, 1); if (!turning && hi !== 3) { G.colorMask(false, false, true, false); pics({ ...to, L: [0, 0, 1] }, 1); } G.colorMask(true, true, true, true);
      }
      const GX = [-2100, -1900, 4200, 3300], gu = { Fo: [0, 0, 0], e1: [1, 0, 0], e2: [0, 1, 0], n: [0, 0, 1], L, fit: [GX[0], GX[1], 2 / GX[2], 2 / GX[3]] };
      G.bindFramebuffer(G.FRAMEBUFFER, fboG.f); G.viewport(0, 0, fboG.w, fboG.h); G.clearColor(0, 0, 0, 0); G.clear(G.COLOR_BUFFER_BIT);
      for (const [mask, to, amt] of [[0, gu, 1], [1, { ...gu, L: [0, 0, 1] }, 1]]) {
        G.colorMask(!mask, !!mask, false, false); if (!mask) pics(to, hi === 3 ? .62 : 1);
        use('pcast', to, { RF: FLAT, LF: OVER, side: 1, lift: 0, amt }); strip(); if (left > .02) { use('pcast', { side: -1, amt: amt * left }); strip(); }
        if (turning) sheet(to, mask ? .35 : 1);
      }
      G.colorMask(true, true, true, true); G.blendEquation(G.FUNC_ADD); G.blendFunc(G.ONE, G.ONE_MINUS_SRC_ALPHA); bind(0, fboG.t); G.generateMipmap(G.TEXTURE_2D);
      G.bindFramebuffer(G.FRAMEBUFFER, null); G.viewport(0, 0, canvas.width, canvas.height); G.clearColor(0, 0, 0, 0); G.clearDepth(1); G.clear(G.COLOR_BUFFER_BIT | G.DEPTH_BUFFER_BIT);
      G.enable(G.DEPTH_TEST); G.depthFunc(G.LEQUAL); G.depthMask(false);
      use('ground', { M, O: [GX[0], GX[1], 0], A: [GX[2], 0, 0], B: [0, GX[3], 0], X: 0, px: [1 / fboG.w, 1 / fboG.h], soft: 64 * dpr }); quad();
      G.depthMask(true); G.disable(G.BLEND);
      const PLAIN = [.9647, .9451, .9059], NONE = [0, 0, 0, 0], low1 = narrow ? ease(span(rise[1], .1, .6)) : 0, TERRA = [.5608, .2039, .0941], low2 = ease(span(rise[2], .04, .5));
      const FACE = [['cover', 0, 1], ['p04', 0, 1, [...PLAIN, low1], 0, [0, .28, 1, 1]], ['p56', .5, 1, [...TERRA, low2]], ['p09', 0, 1, [...PLAIN, 1]], ['yours', .5, 1]], BACK = [['p03', 1, 0], ['p56', .5, 0, [...TERRA, low2]], [strip9 ? 'p09' : 'p09full', 1, 0, [...PLAIN, quiet]], ['yours', .5, 0]], bias = -.6;
      const block = (x, z) => { for (const [O, A, sh] of [[[Math.min(0, x), -HH, 0], [PW, 0, 0], .97], [[x, -HH, 0], [0, PH, 0], .88], [[Math.min(0, x), HH, 0], [PW, 0, 0], .8]]) { use('edge', { M, O, A, B: [0, 0, z - 3.6], shade: sh }); quad(); } use('edge', { M, O: [x, -HH, z - 3.6], A: [0, PH, 0], B: [-x, 0, 0], shade: .97 }); quad(); };
      block(PW, Z); if (zl > .5) block(-PW, zl);
      const dotAt = spreads[4].hit(GATE.dot.x, GATE.dot.at, 2, Z), side = (of, i, f, side, lift) => { const [k, a, b, tone, band, keep] = of[i]; bind(0, tex[k].t); bind(1, tex.blank.t); use('page', { M, L, X: 0, B: 1, bias, tone: tone || NONE, band: band || -1, keep: keep || NONE, wave: k === 'yours' ? wave : 1, rim: lit(of === FACE ? i + ' R' : i + 1 + ' L'), away: tone && tone[0] === PLAIN[0] ? 1500 : 0, from: k === 'yours' ? [0, dotAt[1]] : [-266, page(790)], LF: f, RF: f, side, lift, R: [a, 1, b, 0] }); strip(); };
      const front = (i, f, low = 0) => side(FACE, i, f, 1, .7 - low), back = (i, f, low = 0) => side(BACK, i - 1, f, -1, .5 - low);
      front(hi, FLAT, give[1]); if (lo > 0) back(lo, OVER, give[0]);
      if (turning) { front(lo, LEAF); back(hi, LEAF); }
      G.enable(G.BLEND); G.depthMask(false);
      const fall = (pick, amt, blur, z) => { for (const side of [0, 1]) { if (!side && !lo) continue; const F = pageFbo[side]; bind(0, F.t); use('shade', { M, O: [0, -HH, Z + z], A: [side ? PW : -PW, 0, 0], B: [0, PH, 0], X: 0, tone: [.13, .06, .04], pick, amt, px: [blur / F.w, blur / F.h] }); quad(); } };
      const layer = (k, l) => { const t = paint(l), u = pose(k, l), dev = k === 1 ? drawn : k === 4 && !l.hand ? wave : 1; bind(3, tex[l.pen || 'ink'].t); use('layer', { M, ...u, X: 0, K: 1, N: 2, I: 3, px: [1 / t.w, 1 / t.h], ink: l.sun ? 0 : 1, dev, foot: l.at && !l.sun ? k === 2 ? 1 - .12 * u.r : .88 : 1, crease: k === 2 ? l.at ? 1 - u.r : 1 : 0, shade: 1 }, frame(k)); tris(l.mesh); };
      if (!turning && hi && hi !== 3) fall([0, 0, 1], .42 * rise[hi], 9, .8);
      if (!turning) fall([0, 1, 0], hi === 3 ? .4 : mix(.34, hi === 4 ? .4 : .46, rise[hi] || 0), hi === 3 ? 8 : mix(9, 3, rise[hi] || 0), .9);
      for (const k of open) {
        if (k === 3) { if (strip9) cards(strip9, M, eye, c); continue; }
        for (const l of spreads[k]) { if (k === 2 && !rise[2]) break; if (k === 2 && !l.at) { layer(k, l); if (!turning) fall([1, 0, 0], .5 * rise[2], 4, .9); continue; } if (l.hand && rise[4] > 0) disc(M, lifted, dot, rise[4]); layer(k, l); }
      }
      if (turning) fall([1, 0, 0], .40 * span(t, 0, .1) * (1 - span(t, .9, 1)), 8, 3.4);
      G.depthMask(true);
      overlay(s, cam, strip9, c, cutting, away);
    }
    function disc(M, lifted, dot, up) {
      const { x, y, r, low, at } = GATE.dot, hit = spreads[4].hit, Y = hit(x, at, 2, Z)[1], cy = mix(low + r * 1.2 * (1 - ease(up)), y, lifted), R = r * (1 + .05 * Math.sin(Math.PI * span(dot, .40, .62)));
      const O = hit(x - R, cy + R, 1, Y); bind(0, tex.sun.t); use('disc', { M, X: 0, O, A: add(hit(x + R, cy + R, 1, Y), O, -1), B: add(hit(x - R, cy - R, 1, Y), O, -1) }); quad();
    }
    function cards(list, M, eye, c) {
      const first = list[0], { lean, deep } = DEAL[table.how], up = Math.tan((c.p - lean) * RAD) * .8, away = p => { const m = add(add(p.O, p.R, p.w / 2), eye, -1); return -dot(m, m); };
      if (first.lies > 0) bed(first, M, .34 * first.lies * first.lies * first.lies);
      G.depthMask(true); for (const p of list) paper(p, M, eye); G.depthMask(false);
      for (const p of list.filter(p => !p.u0 && (p.card === 0 || p.open > 0 || dot(p.n, add(eye, p.O, -1)) > 0)).sort((a, b) => away(a) - away(b))) rooms(p, M, up, 1 + (deep - 1) * (1 - (p.lies || 0)));
    }
    function overlay(s, cam, strip, c, cutting, away) {
      const r = Math.round(s), calm = !cutting && Math.abs(s - r) < .02, quadOf = (a, b) => [[a, HH], [b, HH], [b, -HH], [a, -HH]].map(p => cam.put([p[0], p[1], Z]).map(v => v.toFixed(1)).join(',')).join(' ');
      hits.forEach(h => { const [k, side] = h.dataset.at.split(' '), onp = calm && +k === STOP[r]; h.style.display = onp ? '' : 'none'; if (!onp) return;
        if (side >= '0' && side <= '2') { const c = strip && r === 6 ? strip.filter(p => p.card === +side) : r === 5 && side === '0' ? deal(0) : [], e = c[c.length - 1], q = e ? [c[0].O, add(e.O, e.R, e.w), add(add(e.O, e.R, e.w), e.V, e.h), add(c[0].O, c[0].V, c[0].h)] : []; h.firstElementChild.setAttribute('points', q.map(v => cam.put(v).map(n => n.toFixed(1)).join(',')).join(' ')); }
        else h.firstElementChild.setAttribute('points', side === 'L' ? quadOf(-PW, 0) : quadOf(0, PW)); });
      const tip = 90 - DEAL[table.how].tip;
      names.forEach((e, i) => {
        const a = strip ? strip.filter(p => p.card === i) : [], up = a.length ? away ? 1 - (cutting ? span(cutting.u, 0, .06) : span(s, 6, 6.045)) : ease(span(a[0].open, .45, 1)) : 0;
        e.style.opacity = clamp(up * 2).toFixed(2); e.style.visibility = up > 0 ? 'visible' : ''; e.style.pointerEvents = up > .9 ? 'auto' : ''; if (!up) return;
        const b = a[a.length - 1], [w, h] = slip[i], A = cam.put(a[0].O), B = cam.put(add(b.O, b.R, b.w)), rest = W < 600 ? 20 : 6, free = i || !narrow ? W : W - rest - slip[2][0] / 2 - .57 * (slip[2][0] + w) - 3, X = Math.min(clamp((A[0] + B[0]) / 2, w / 2 + rest, W - w / 2 - rest), free), Y = Math.max(A[1], B[1], cam.put(b.O)[1]) + 5 + h, g = up * tip * RAD, k = 1 / c.k, V = [0, Math.cos(g) * h * k, Math.sin(g) * h * k], O = add(cam.ground(X, Y, Z), [-w * k / 2, 0, 0]);
        e.style.transform = lay([add(O, V), add(add(O, V), [w * k, 0, 0]), add(O, [w * k, 0, 0]), O].map(cam.put), w, h);
      });
      const p = cam.put(tagAt); tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
      if (peek && STOP[r] === 2) { const [x, y, z] = PEEK, w = PW * z, h = PH * z; peek.style.transform = lay([[x, y], [x + w, y], [x + w, y - h], [x, y - h]].map(p => cam.put([p[0], p[1], Z + 3])), 450, 637); }
    }
    function kill() { Object.values(tex).forEach(t => G.deleteTexture(t.t)); [fboG, ...pageFbo].forEach(f => { if (f) { G.deleteTexture(f.t); G.deleteFramebuffer(f.f); } }); cuts.forEach(c => Object.values(c).forEach(l => l.forEach(x => free(x.mesh)))); free(unit); free(leafMesh); Object.values(progs).forEach(p => G.deleteProgram(p.p)); }
    return { load, size, draw, kill, get cams() { return cams; } };
  }
  measure(); onScroll(); if (document.fonts) document.fonts.ready.then(() => { if (!dead) measure(); });
  const api = {
    get rest() { return STOP[resting()]; },
    destroy() { if (dead) { const s = live.get(root); if (s && s !== api) s.destroy(); return; } dead = true; cancelAnimationFrame(raf); off.forEach(f => f()); if (eng) eng.kill(); root.classList.remove('is-gl', 'is-own', 'is-live'); [...copies, acts].forEach(c => { c.style.opacity = ''; }); delete root.dataset.stop; live.delete(root); },
    hold(s) { if (ready) { cancelAnimationFrame(raf); raf = 1; S.cut = null; S.shown = s; mark(words()); said = 1; speak(0); eng.draw(s, 0, { x: 0, y: 0 }); } }, get ready() { return ready; }, get at() { return shown; }, get dpr() { return dpr; }, get cams() { return eng && eng.cams; }, get edge() { return edge; }, get still() { return !raf; }, get cut() { return S.cut; }
  };
  live.set(root, api);
  return api;
}

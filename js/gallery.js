
const PAGE_W = 2.1, PAGE_H = 2.97;
const PX = PAGE_W / 900;
const EYE = 1.55;
const NEAR = 0.2, FAR = 90;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const mixC = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const C = {
  paper: hex('#F6F1E7'), lit: hex('#FBF7EF'), shade: hex('#ECE3D3'), shade2: hex('#E4D8C4'), hall: hex('#DFD1B9'),
  reveal: hex('#D8C8AF'), revealLit: hex('#EFE5D5'), floor: hex('#E9DECC'), floorFar: hex('#F0E2CD'),
  ink: hex('#141312'), sun: hex('#FFFBF2'), warm: hex('#5A3A18'), umber: hex('#24170B'), board: hex('#BFA986')
};
const WALK = .95, LEAST = .4, STAY = .14;
const OUT = 1.4;
const WIDE = {
  size: [1368, 760], focal: 1000, gap: 0.46, hang: 0.35, ajar: 46, plan: 'plan-wide',
  rooms: [
    { z: 8, turn: 31, len: 5.6, left: '04', right: '08' },
    { z: 18.4, turn: 30, len: 6.6, left: null, right: '05' },
    { z: 33.4, turn: 16, len: 13, hall: 1 }
  ],
  end: 40.4, sun: { back: [2.12, 1.68], end: [2.42, 1.5] },
  page: { x: -4.86, z: 24.7, turn: 13, stand: [1330, 1268, 1060, .62], away: -4 },
  cards: { h: [4.1, 3.3, 2.4], from: [-4.7, 27.4], turn: [9, -8, 6], gap: .1, wait: [[-3.3, 31], [-1.75, 31]], size: [2.35, 1.9, .98] },
  stops: [
    { id: 'title', p: [0, .0206], z: -5.05, go: .1, x: 1230, y: 384, at: .84 },
    { via: .5, z: -.6, x: 900, y: 372, at: .1 },
    { id: 'pair', p: [.1195, .1642], z: 8 - 6.8, go: .4, x: 684, y: 350 },
    { via: .5, z: 7.4, x: 640, y: 356 },
    { id: 'spread', p: [.2579, .3027], z: 18.4 - 7.9, go: .4, x: 296, y: 366 },
    { via: .23, z: 12.8, x: 640, y: 366 },
    { via: .46, z: 17.4, x: 830, y: 340 },
    { id: 'page', p: [.399, .4402], z: 19.15, go: .1, x: 985, y: 280, stay: .4 },
    { via: .35, z: 19.26, x: 690, y: 366 },
    { id: 'cards', p: [.5365, .5812], z: 19.35, go: .1, x: 684, y: 368, walk: 2.1, least: 1.2, hurry: .9, stay: .85 },
    { via: .3, z: 24, x: 684, y: 362 }, { via: .5, z: 25.4, x: 684, y: 360 }, { via: .72, z: 28.2, x: 684, y: 360 }, { via: .9, z: 32.8, x: 684, y: 372 },
    { id: 'back', p: [.6879, .7265], z: 40.4 - 6, go: .16, x: 684, y: 387, walk: 2.4, least: 1.6, hurry: .6 },
    { id: 'end', p: [.8211, 1], z: 40.4 - 6.35, go: 0, x: 950, y: 392, walk: 1.2, least: .45 }
  ],
  works: { '04': 'pair', '08': 'pair', '05': 'spread', '09': 'page', cards: 'cards', '10': 'back', yp: 'end', ya: 'end' }, inset: { '05': .5, '10': .6 },
  people: [{ who: 'architect', x: 1.25, d: 1.8, room: 1, h: 1.74, by: '05' }, { who: 'visitor', x: .4, d: 5.5, room: 2, h: 1.36, aside: [2.3, 2.4] }, { who: 'architect', x: 5.3, d: 5.1, room: 2, h: 1.3, flip: 1, comes: 1 }]
};
const TALL = {
  size: [390, 650], focal: 700, gap: 0.56, hang: 0.42, ajar: 46, first: 690, plan: 'plan-tall',
  rooms: [
    { z: 8, turn: 27, len: 5.2, left: '04', right: '08' },
    { z: 18, turn: 34, len: 6, left: null, right: '05' },
    { z: 31, turn: 12, len: 9, hall: 1 }
  ],
  end: 41, sun: { back: [1.52, 2.1], end: [2.32, 1.9] },
  stand: { '04': [384, 1424, .62], '08': [-38, 1188, .765], '05': [110, 1500, 1.2] },
  page: { x: -1.08, z: 24.2, turn: 6, stand: [656, 1236, 872, .32], away: -3.6, enter: -3.6, bare: 1 },
  cards: { h: [2.58, 1.98, 1.72], from: [-.74, 26.4], turn: [6, -6, 0], gap: .12, third: 'up', wait: [[-1.6, 29.7], [1.72, 29.6]], size: [1.8, 1.48, .8] },
  stops: [
    { id: 'title', p: [0, .0214], z: -5.1, go: .1, x: 311, y: 450, at: .86, first: 1 },
    { via: .5, z: -.6, x: 230, y: 335, at: .1 },
    { id: 'left', p: [.0875, .1295], z: 8 - 5.75, go: .1, fit: ['04', 31], y: 279 },
    { id: 'right', p: [.1902, .2321], z: 8 - 5.6, go: .1, fit: ['08', 360], y: 279 },
    { via: .28, z: 4.2, x: 140, y: 305 },
    { via: .5, z: 7.2, x: 140, y: 312 }, { via: .7, z: 8.5, x: 170, y: 306, at: .7 },
    { id: 'spread', p: [.3152, .3571], z: 9.5, go: .2, at: 3.4, fit: ['05', 372], y: 300, wide: 40 },
    { via: .21, z: 12, x: 230, y: 305, at: 1.9 },
    { via: .45, z: 17.4, x: 240, y: 300 },
    { id: 'page', p: [.4375, .4759], z: 19.65, go: .04, x: 195, y: 252, stay: .4 },
    { via: .37, z: 19.68, x: 105, y: 330, as: 'cards' },
    { id: 'cards', p: [.5893, .6357], z: 19.72, go: .04, x: 105, y: 330, walk: 2.1, least: 1.2, hurry: .9, stay: .85 },
    { via: .3, z: 20.7, x: 195, y: 330 }, { via: .56, z: 21.6, x: 195, y: 330 }, { via: .75, z: 25.6, x: 195, y: 330 }, { via: .91, z: 31.6, x: 195, y: 330 },
    { id: 'back', p: [.7429, .7812], z: 41 - 5.9, go: .1, x: 199, y: 333, walk: 2.4, least: 1.6, hurry: .6 },
    { id: 'end', p: [.8527, 1], z: 41 - 9.2, go: 0, x: 209, y: 377, wide: 100, walk: 1.2, least: .45 }
  ],
  works: { '04': 'left', '08': 'right', '05': 'spread', '09': 'page', cards: 'cards', '10': 'back', yp: 'end', ya: 'end' }, inset: { '05': .5, '10': .6 },
  people: [{ who: 'architect', x: 2.2, d: 2.3, room: 1, h: 1.6, by: '05' }, { who: 'visitor', x: 2.86, d: 3.75, room: 2, h: .84 }]
};
const LESS = {
  left: { zoom: .77, fit: ['04', 48], y: 226 }, right: { zoom: .77, fit: ['08', 340], y: 228 }, spread: { zoom: .84, fit: ['05', 352], y: 246, wide: 0 },
  page: { zoom: .71, y: 169, x: 214 }, cards: { y: 182 }, back: { zoom: .8, y: 252 }, end: { zoom: .84, y: 300, wide: 0 }
};
const LOW = {
  ...TALL, size: [390, 508],
  cards: { ...TALL.cards, h: [2.72, 1.54, .9], from: [-.88, 26.4], turn: [5, -5, -3], third: 'side' },
  stops: TALL.stops.map(s => s.first ? s : s.via ? { ...s, y: s.as ? LESS[s.as].y : s.y - 71 } : { ...s, ...LESS[s.id] })
};
const ART = {
  cover: '#F6F1E7', p04: '#F6F1E7', p05: '#8F3418', p08: '#1F48B8', p09: '#F6F1E7', p10: '#141312', yours: '#F6F1E7',
  'card-story': '#F6F1E7', 'card-post': '#F6F1E7', 'card-land': '#F6F1E7',
  sun: 0, tower: 0, ink: 0, room: 0, court: 0, tree: 0, facade: 0, plan: 0, curator: 0, architect: 0, visitor: 0
};
const FIRST = ['sun', 'cover'], ORDER = ['sun', 'cover', 'p04', 'p08', 'ink', 'tower', 'room', 'architect', 'p05', 'court', 'tree', 'p09', 'card-story', 'card-post', 'card-land', 'visitor', 'p10', 'facade', 'yours', 'plan', 'curator'];
const KID = [[672,741],[677,747],[663,767],[656,776],[656,790],[658,802],[656,812],[663,822],[669,826],[665,832],[652,830],[650,815],[640,806],[632,813],[624,816],[622,828],[615,827],[615,811],[629,805],[636,797],[633,787],[627,786],[624,780],[635,767],[639,761],[639,747],[645,741],[655,741],[660,750],[657,758],[667,749]];
const TOWER_CUT = [
  { l: 0, poly: [[0,0],[920,0],[920,1644],[0,1644]] },
  { l: .3, poly: [[105,600],[118,520],[172,476],[262,478],[330,540],[346,600],[330,650],[330,948],[296,968],[214,1000],[214,1128],[100,1122],[100,1048],[58,1018],[38,960],[42,945],[105,935]] },
  { l: .5, poly: [[88,338],[182,292],[182,128],[366,128],[366,300],[492,402],[492,438],[340,477],[88,370]] },
  { l: .55, poly: [[584,330],[586,240],[642,220],[704,240],[738,282],[776,254],[820,312],[808,368],[762,368],[738,330],[700,322],[660,338]] },
  { l: .7, poly: [[461,812],[506,790],[506,588],[570,574],[719,634],[719,1040],[510,1006],[510,838],[461,822]] },
  { l: 1, poly: [[68,1584],[68,1536],[108,1504],[112,1420],[114,1290],[104,1262],[104,1234],[118,1230],[118,1110],[160,1112],[214,1142],[302,1206],[382,1254],[456,1306],[547,1350],[547,1392],[518,1420],[456,1452],[456,1548],[388,1552],[352,1584]] }
];
const BUILD = {
  '04': { tex: 'tower', ink: 'ink', w: 920, h: 1644, print: [378, 326, 502 / 920], stand: [470, 1306, .575], lift: [.4, .8], cut: TOWER_CUT, sun: [471, 432, 398, .16], tone: '#3A2408' },
  '08': { tex: 'room', w: 1280, h: 936, print: [14, 490, 872 / 1280], stand: [-78, 1196, .83], lift: [.36, .95], sun: [221, 148, 120, .14], tone: '#120E12', cut: [
    { l: 0, poly: [[0,0],[1280,0],[1280,936],[0,936]] },
    { l: .45, poly: [[78,556],[214,556],[214,650],[250,664],[234,786],[150,776],[100,772],[100,690],[78,676]] },
    { l: .55, poly: [[242,146],[272,146],[424,182],[424,214],[416,216],[416,682],[444,686],[444,745],[284,792],[234,786],[234,704],[250,704],[250,186],[242,184]] },
    { l: .7, poly: [[808,108],[856,104],[1018,178],[1018,340],[1060,350],[1060,468],[1000,470],[1000,505],[948,505],[948,752],[860,850],[808,842],[808,775],[905,745],[905,508],[808,505]] },
    { l: .8, poly: [[950,786],[968,764],[982,732],[1000,705],[1014,680],[1028,658],[1042,634],[1055,612],[1100,606],[1100,440],[1215,440],[1215,770],[1160,772],[1056,826],[952,814]] },
    { l: 1, poly: [[18,781],[190,798],[480,824],[650,846],[790,862],[952,880],[1100,820],[1262,757],[1262,790],[1262,936],[18,936]] }
  ] },
  '05': { tex: 'court', w: 1376, h: 936, print: [362, 252, 1], stand: [392, 1262, 1.1], lift: [.4, 1.25], sun: [475, 116, 86, .16], tone: '#280A00', dot: [1216, 600, .62], cut: [
    { l: 0, poly: [[0,0],[1376,0],[1376,936],[0,936]] },
    { l: .42, poly: [[96,857],[96,521],[128,521],[128,433],[163,433],[163,370],[246,370],[246,433],[376,433],[376,489],[438,489],[458,489],[458,560],[498,600],[498,617],[513,617],[513,628],[528,628],[528,638],[542,638],[542,649],[557,649],[557,660],[572,660],[572,671],[588,671],[588,681],[604,681],[604,691],[620,691],[620,701],[621,737],[573,738],[518,857]] },
    { l: .5, tex: 'tree', at: [610, 370, 400, 470], poly: [[668,370],[1010,370],[1010,840],[700,840],[700,735],[690,700],[640,700],[640,560]] },
    { l: .62, poly: [[893,801],[937,773],[972,759],[922,724],[922,700],[944,690],[944,482],[1010,482],[1058,468],[1052,360],[1100,360],[1100,440],[1138,440],[1138,390],[1160,325],[1200,325],[1206,430],[1262,425],[1300,480],[1300,857],[1180,857],[1180,872],[1042,872],[1036,857],[915,857]] },
    { l: .72, tex: 'tree', at: [610, 370, 400, 470], poly: KID },
    { l: 1, poly: [[20,866],[1354,866],[1354,936],[20,936]] }
  ] },
  '10': { tex: 'facade', w: 1280, h: 1008, print: [16, 104, 868 / 1280], stand: [-34, 820, .757], lift: [.14, .55], sun: [824, 400, 300, .05], tone: '#000000', cut: [
    { l: 0, poly: [[0,0],[1280,0],[1280,1008],[0,1008]] },
    { l: .4, poly: [[100,645],[215,570],[272,570],[272,680],[312,684],[312,760],[396,764],[582,918],[582,946],[118,946]] },
    { l: .6, poly: [[530,714],[650,714],[650,630],[878,630],[878,850],[912,850],[912,946],[745,940],[530,938]] },
    { l: .75, poly: [[592,262],[640,262],[720,240],[800,240],[842,262],[842,36],[980,36],[980,230],[970,300],[972,408],[800,434],[600,438],[592,400]] },
    { l: 1, poly: [[20,958],[1258,958],[1258,1008],[20,1008]] }
  ] }
};
const CARDS = [
  { key: 'story', w: 1080, h: 1920, tower: [196, 96, 1230], sun: [160, 200, 760] },
  { key: 'post', w: 1080, h: 1350, tower: [309, 46, 826], sun: [260, 110, 560] },
  { key: 'land', w: 1200, h: 630, tower: [146, 28, 574], sun: [92, 66, 430] }
];
const SLOT = [432, 424, 404];
const PLAN = { half: 900, up: 800, down: 10, ground: 620 };
function triangulate(P) {
  const area = P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), V = P.map((_, i) => i), out = []; if (area < 0) V.reverse();
  const X = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = 4000; V.length > 3 && guard--;) {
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
const pose = (o, turn, s = 1, tip = 0) => { const a = turn * Math.PI / 180, b = tip * Math.PI / 180, c = Math.cos(a), d = Math.sin(a), e = Math.cos(b), f = Math.sin(b); return [c * s, 0, d * s, 0, -d * f * s, e * s, c * f * s, 0, d * e * s, f * s, -c * e * s, 0, o[0], o[1], o[2], 1]; };
const place = (M, p) => [M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14]];
const within = (M, W) => { const d = [W[0] - M[12], W[1] - M[13], W[2] - M[14]], q = M[0] * M[0] + M[1] * M[1] + M[2] * M[2]; return [0, 4, 8].map(i => (M[i] * d[0] + M[i + 1] * d[1] + M[i + 2] * d[2]) / q); };
const pinned = (turn, s, p, W, tip = 0) => { const M = pose([0, 0, 0], turn, s, tip), q = place(M, p); M[12] = W[0] - q[0]; M[13] = W[1] - q[1]; M[14] = W[2] - q[2]; return M; };
const ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aTo; layout(location=2) in vec2 aUv; layout(location=3) in float aSide;
uniform vec4 uProj; uniform vec3 uCam; uniform vec2 uRes; uniform vec3 uOff; uniform vec4 uTurn; uniform float uGrow,uRise; uniform mat4 uM;
out vec2 vUv; out float vLit;
vec4 proj(vec3 p){ float Z=p.z-uCam.z; return vec4((p.x-uCam.x)*uProj.x+Z*uProj.z,(p.y-uCam.y)*uProj.y+Z*uProj.w,(Z*${((FAR + NEAR) / (FAR - NEAR)).toFixed(6)}-${(2 * FAR * NEAR / (FAR - NEAR)).toFixed(6)}),Z); }
void main(){
  vUv=aUv; vLit=1.;
  vec3 p=aSide==0.?mix(aPos,aTo,uRise):aPos;   // printed flat, or standing in the room
  if(uTurn.w>0.){ // a leaf turns about an upright hinge: x angle, y bend for each metre, z where the hinge stands
    float l=p.x-uTurn.z,a=uTurn.x,b=uTurn.y,e=a+b*l; vec2 q=abs(b)<.001?l*vec2(cos(a),sin(a)):vec2(sin(e)-sin(a),cos(a)-cos(e))/b;
    p.x=uTurn.z+q.x; p.z-=q.y; vLit=abs(cos(e)); }
  p.xy*=uGrow; p=(uM*vec4(p+uOff,1.)).xyz;
  if(aSide==0.){ gl_Position=proj(p); return; }
  vec3 q=(uM*vec4(aTo+uOff,1.)).xyz; float n=uCam.z+${(NEAR * 1.2).toFixed(3)};
  if(p.z<n&&q.z>n) p=mix(p,q,(n-p.z)/(q.z-p.z)); if(q.z<n&&p.z>n) q=mix(q,p,(n-q.z)/(p.z-q.z));
  vec4 a=proj(p),b=proj(q); vec2 d=(b.xy/b.w-a.xy/a.w)*uRes; d=normalize(d+vec2(1e-6,0.));
  a.xy+=vec2(-d.y,d.x)/uRes*aSide*a.w; gl_Position=a;
}`;
const FS = `#version 300 es
precision highp float;
in vec2 vUv; in float vLit; out vec4 o;
uniform int uMode; uniform vec4 uCol,uCol2,uPar; uniform sampler2D uT0,uT1; uniform float uHas;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){
  vec4 c;
  if(uMode==0){ c=mix(uCol,uCol2,smoothstep(0.,1.,vUv.x)); c.rgb*=c.a; }
  else if(uMode==1){ c=mix(vec4(uCol.rgb*uCol.a,uCol.a),texture(uT0,vUv,uPar.x),uHas)*uPar.w; }
  else if(uMode==2){ vec2 d=abs(vUv)-uPar.xy; float s=length(max(d,0.))+min(max(d.x,d.y),0.); float a=1.-smoothstep(-uPar.z,uPar.z,s); c=vec4(uCol.rgb,1.)*uCol.a*a*a; }
  else if(uMode==3){ vec2 e=smoothstep(vec2(0.),uPar.xy,vUv)*smoothstep(vec2(0.),uPar.zw,1.-vUv); c=vec4(uCol.rgb,1.)*uCol.a*e.x*e.y; }
  else if(uMode==4){ float r=length(vUv*2.-1.),w=fwidth(r); c=vec4(uCol.rgb,1.)*uCol.a*(1.-smoothstep(1.-1.5*w,1.,r)); }
  else if(uMode==5){ // a layer of a building: first a line drawing on paper, then colour that comes up from the ground
    c=texture(uT0,vUv,-.4); if(uPar.x<1.){ float k=clamp(texture(uT1,vUv,-1.1).r*1.2,0.,1.),y=1.-vUv.y,w=.012; vec4 d=mix(vec4(.965,.945,.906,1.)*c.a,vec4(.08,.075,.07,1.),k); c=mix(d,c,smoothstep(y-w,y+w,uPar.x*1.04-.02)); } c*=uHas; }
  else if(uMode==6){ float r=length(vUv*2.-1.); float a=pow(max(0.,1.-r*r),1.4); c=vec4(uCol.rgb,1.)*uCol.a*a; }
  else if(uMode==8){ vec4 t=texture(uT0,vUv,.4); c=vec4(mix(t.rgb*.62,uCol.rgb*t.a,uPar.y),t.a)*uHas; }   // the thickness of a layer
  else if(uMode==9){ float a=0.; for(int i=0;i<12;i++){ float r=sqrt((float(i)+.5)/12.),t=float(i)*2.39996; a+=textureLod(uT0,vUv+vec2(cos(t),sin(t))*r*uPar.yz,uPar.x).a; } c=vec4(uCol.rgb,1.)*uCol.a*a/12.*uHas; }   // the soft shadow of a building
  else { // a turning leaf: one page in front, another on its back
    bool back=!gl_FrontFacing; vec2 t=back?vec2(1.-vUv.x,vUv.y):vUv; if(back)t.x=t.x*uPar.w;
    c=back?mix(vec4(uCol2.rgb,1.),texture(uT1,t),uHas):mix(vec4(uCol.rgb,1.),texture(uT0,t),uHas);
    c.rgb*=mix(uPar.x,1.,vLit)*(1.-uPar.y*exp(-vUv.x*uPar.z)); }
  c.rgb+=(h(gl_FragCoord.xy)-.5)*(1.6/255.)*c.a;
  o=c;
}`;
function buildScene(L) {
  const verts = [], items = [];
  const item = (o, list) => { const first = verts.length / 9; for (const v of list) verts.push(...v); const it = Object.assign({ first, count: list.length, par: [0, 0, 0, 0], end: o.m || o.f ? 1e9 : Math.max(...list.map(v => Math.max(v[2], v[5]))) }, o); items.push(it); return it; };
  const quad = (o, a, b, c, d, uv = [0, 1, 1, 0], to = [a, b, c, d]) => { if (o.mode === 1) o.par = [0, 0, 0, 1];
    const [u0, v0, u1, v1] = uv, P = [a, b, c, d], V = (i, u, v) => [...P[i], ...to[i], u, v, 0];
    return item(o, [V(0, u0, v0), V(1, u1, v0), V(2, u1, v1), V(0, u0, v0), V(2, u1, v1), V(3, u0, v1)]);
  };
  const line = (a, b, w = 1, alpha = 1, o = {}) => {
    const V = (p, q, s) => [...p, ...q, 0, 0, s];
    return item({ mode: 0, col: [...(o.tone || C.ink), alpha], line: w, ...o }, [V(a, b, w), V(b, a, -w), V(b, a, w), V(a, b, w), V(b, a, w), V(a, b, -w)]);
  };
  const flat = (col, a, b, c, d, col2) => quad({ mode: 0, col: [...col, 1], col2: [...(col2 || col), 1] }, a, b, c, d);
  const box = (x, y, w, h, z) => [[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]];
  const TOP = 11, o = PAGE_W / 2, works = {}, base = k => hex(ART[k]);
  const eyeAt = key => { const s = L.stops.find(s => s.id === L.works[key]); return [s.at || 0, EYE, s.z]; };
  const leaf = (w, side) => {
    const t = w.turn * Math.PI / 180, U = [side * Math.cos(t), 0, -Math.sin(t)], N = [-side * Math.sin(t), 0, -Math.cos(t)], O = [side * o, 0, w.z];
    return { side, N, O, at: (s, y, off = 0) => add([O[0] + U[0] * s, y, O[2] + U[2] * s], N, off) };
  };
  const onLeaf = (lf, s, y, w, h, off) => { const [a, b] = lf.side > 0 ? [s, s + w] : [s + w, s]; return [lf.at(a, y, off), lf.at(b, y, off), lf.at(b, y + h, off), lf.at(a, y + h, off)]; };
  const fold = (lf, s, y, w, h, off, alpha, tone = C.umber) => { const q = [lf.at(s, y, off), lf.at(s + w, y, off), lf.at(s + w, y + h, off), lf.at(s, y + h, off)]; quad({ mode: 0, col: [...tone, alpha], col2: [...tone, 0] }, ...q); };
  const building = (B, at, { eye, N, O, up, wipe, day, f, m, sunM, wide, off: OFF = .056, print, shade }) => {
    const [px, py, ps] = B.print, [sx, sf, ss] = B.stand, [l0, l1] = B.lift, sy = sf - B.h * ss;
    const printed = (x, y) => at(px + x * ps, py + y * ps, OFF);
    const stands = (x, y, l) => { const P = at(sx + x * ss, sy + y * ss, l0); if (!eye) return at(sx + x * ss, sy + y * ss, l); const e = dot(add(eye, O, -1), N), p = dot(add(P, O, -1), N); return add(eye, add(P, eye, -1), (l - e) / (p - e)); };
    const run = (k, more) => (S, u) => { if (f) f(S, u); u.rise = S[k]; if (wipe) u.par0 = S[wipe]; if (more) more(S, u); };
    const G = 90, sh = [[-G, B.h + G], [B.w + G, B.h + G], [B.w + G, -G], [-G, -G]], uv = [-G / B.w, 1 + G / B.h, 1 + G / B.w, -G / B.h], M = m ? { m } : {};
    const drop = (dx, dy, k) => sh.map(([x, y]) => at(sx + (x + dx) * ss * k, sy + (y + dy) * ss * k, OFF + .001));
    quad({ mode: 9, tex: B.tex, col: [...hex(B.tone), .5], par: [4, .035, .035 * B.w / B.h, 0], f: run(up, (S, u) => { u.par0 = 4; u.alpha *= S[up] * (shade ? S[shade] : 1); }), ...M }, ...sh.map(([x, y]) => at(px + x * ps, py + y * ps, OFF)), uv, drop(B.w * (wide || .05), B.h * .055, 1));
    if (B.sun) { const [cx, cy, r, l] = B.sun, c = at(px + cx * ps, py + cy * ps, OFF), q = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
      const e = q.map(([a, b]) => stands(cx + a * r, cy + b * r, l)), sd = q.map(([a, b]) => at(sx + (cx + a * r * 1.12) * ss, sy + (cy + b * r * 1.12) * ss + 14, OFF + .002));
      const M = sunM ? { m: sunM } : m ? { m } : {};
      quad({ mode: 6, col: [...hex(B.tone), .42], f: run(day, (S, u) => { u.alpha *= S[day]; }), ...M }, ...sd);
      quad({ mode: 1, tex: 'sun', f: run(day, (S, u) => { u.par0 = 0; if (!print && S[day] <= 0) u.skip = true; }), ...M }, ...(print ? q.map(([a, b]) => at(px + (cx + a * r) * ps, py + (cy + b * r) * ps, OFF)) : [c, c, c, c]), undefined, e); }
    for (const c of B.cut) {
      const l = mix(l0, l1, c.l), tex = c.tex || B.tex, [tx, ty, tw, th] = c.at || [0, 0, B.w, B.h], P = triangulate(c.poly).flat();
      const V = d => P.map(([x, y]) => [...printed(x, y), ...stands(x, y, l - d), (x - tx) / tw, (y - ty) / th, 0]), thick = .05 * (l1 - l0) + .012;
      for (let i = 3; i > 0; i--) item({ mode: 8, tex, col: [...C.board, 1], par: [0, .5, 0, 0], f: run(up, (S, u) => { if (S[up] < .02) u.skip = true; }), ...M }, V(thick * i / 3));
      item({ mode: 5, tex, tex2: B.ink, par: [1, 0, 0, 0], f: run(up), ...M }, V(0));
    }
    return { stands };
  };
  const work = (lf, key) => {
    const wide = key === '05', W = wide ? PAGE_W * 2 : PAGE_W, s0 = L.gap, y0 = L.hang, off = .05, dx = lf.side > 0 ? .1 : -.06, soft = (g, dx, dy, a) =>
      quad({ mode: 2, col: [...C.warm, a], par: [W / 2, PAGE_H / 2, g, 0] }, ...onLeaf(lf, s0 + dx - g, y0 + dy - g, W + 2 * g, PAGE_H + 2 * g, .004), [-W / 2 - g, -PAGE_H / 2 - g, W / 2 + g, PAGE_H / 2 + g]);
    soft(.36, dx + .05, -.15, .34); soft(.06, .04, -.03, .36);
    for (let i = 4; i > 0; i--) {
      const s = s0 + W + i * .021, y = y0 + i * .004;
      quad({ mode: 0, col: [...mixC(C.lit, C.shade2, i % 2 ? .1 : .75), 1] }, ...onLeaf(lf, s - .06, y, .06, PAGE_H - i * .008, off - i * .006));
      line(lf.at(s, y, off - i * .006), lf.at(s, y + PAGE_H - i * .008, off - i * .006), .8, .3);
    }
    const q = onLeaf(lf, s0, y0, W, PAGE_H, off);
    quad({ mode: 1, tex: 'p' + key, base: base('p' + key) }, ...q);
    fold(lf, s0, y0, .62, PAGE_H, off + .002, .22);
    if (wide) for (const d of [-1, 1]) fold(lf, s0 + PAGE_W, y0, d * .34, PAGE_H, off + .002, .24);
    const at = (x, y, l) => lf.at(s0 + (lf.side > 0 ? x * PX : W - x * PX), y0 + PAGE_H - y * PX, l), B = { ...BUILD[key], ...(L.stand && L.stand[key] ? { stand: L.stand[key] } : {}) };
    const { stands } = building(B, at, { eye: eyeAt(key), N: lf.N, O: lf.O, up: 'up' + key, wipe: key === '04' ? 'wipe' : null, day: 'day' + key });
    works[key] = { corners: q, foot: stands(B.w / 2, B.h, mix(B.lift[0], B.lift[1], 1)), box: [[0, 0], [B.w, 0], [B.w, B.h], [0, B.h]].map(([x, y]) => stands(x, y, B.lift[0])) };
    if (B.dot) { const [x, y, l] = B.dot, c = stands(x, y, mix(B.lift[0], B.lift[1], l) + .06); works.dot = { point: c };
      const e = (r, d) => box(-r, -r, 2 * r, 2 * r, 0).map(p => add(add(c, [p[0], p[1], 0]), [0, 0, d]));
      const f = (S, u) => { u.alpha = S.dot; }; quad({ mode: 6, col: [...C.umber, .7], f }, ...e(.17, .01).map(p => [p[0] + .02, p[1] - .04, p[2]])); quad({ mode: 4, col: [...C.paper, 1], f }, ...e(.105, 0)); quad({ mode: 4, col: [...hex('#E8490F'), 1], f }, ...e(.07, -.005)); }
  };
  const person = (tex, ratio, x, z, h, g, flip) => {
    const w = h * ratio, f = (S, u) => { if (g) g(S, u); u.alpha *= clamp((z + u.oz - S.z - 1.1) / 1.4); };
    quad({ mode: 6, col: [...C.warm, .5], f }, [x - w * .95, .004, z + .16], [x + w * .95, .004, z + .16], [x + w * .95, .004, z - .3], [x - w * .95, .004, z - .3]);
    quad({ mode: 1, tex, f }, ...box(x - w / 2, 0, w, h, z), flip ? [1, 1, 0, 0] : undefined);
  };
  const RATIO = { architect: 231 / 494, visitor: 85 / 304, curator: 323 / 913 };
  const daylight = (at, x, z, dx, dz, w, a = .8, gap = .16) => { const px = w / 2, s = L.stops.find(s => s.id === at), noon = at === 'title' ? 0 : (s.p[0] + s.p[1]) / 2, f = (S, u) => { u.ox = (S.p - noon) * 9; };
    for (const off of [0, px + gap]) quad({ mode: 3, col: [...C.sun, a], par: [.05, .03, .05, .03], f }, [x + off, .002, z], [x + off + px, .002, z], [x + off + px + dx, .002, z + dz], [x + off + dx, .002, z + dz]); };
  works.rest = rested(L);
  const cards = far => CARDS.map((c, i) => [c, i]).reverse().forEach(([c, i]) => {
    const { k, w, h, M, hinge } = works.rest[i], m = 'c' + i, P = (x, y, l) => [x * k, h - y * k, l], q = [[0, c.h], [c.w, c.h], [c.w, 0], [0, 0]], g = .24, gap = L.cards.gap;
    const gone = (S, u) => { const s = S.card[i]; if (s.far !== far || s.hide) u.skip = true; else u.alpha = s.alpha; }, face = (S, u) => { gone(S, u); if (S.card[i].back) u.skip = true; };
    const tower = i ? face : (S, u) => { const s = S.card[0]; if (s.far !== far || s.none) u.skip = true; else u.alpha = s.alpha; };
    if (!far) quad({ mode: 2, col: [...C.warm, .5], par: [w / 2, .05, .22, 0], m, f: (S, u) => { gone(S, u); u.alpha *= S.card[i].floor; } }, [-.22, .004, -.45], [w + .22, .004, -.45], [w + .22, .004, .2], [-.22, .004, .2], [-w / 2 - .22, -.27, w / 2 + .22, .27]);
    quad({ mode: 2, col: [...C.warm, 1], par: [w / 2, h / 2, g, 0], m, f: (S, u) => { gone(S, u); u.alpha *= S.card[i].soft; } }, [-g, -g - .06, -.12], [w + g, -g - .06, -.12], [w + g, h + g - .06, -.12], [-g, h + g - .06, -.12], [-w / 2 - g, -h / 2 - g, w / 2 + g, h / 2 + g]);
    if (hinge && !far) for (const t of hinge.at) {
      const f = (S, u) => { gone(S, u); u.alpha *= S.held; }, e = .13, a = t - e / 2, b = t + e / 2, o = .02, mid = gap / 2, strip = (col, p, r, z) => quad({ mode: 0, col: [...col, 1], m, f }, ...(hinge.up ? [[a, p, z], [b, p, z], [b, r, z], [a, r, z]] : [[p, a, z], [r, a, z], [r, b, z], [p, b, z]]));
      strip(C.board, -gap - o, -mid, -.03); strip(C.reveal, -mid, o, -.03); }
    for (let j = 3; j > 0; j--) quad({ mode: 0, col: [...mixC(C.reveal, C.board, .3 * j), 1], m, f: gone }, ...q.map(([x, y]) => P(x, y, -.018 * j)));
    quad({ mode: 0, col: [...C.shade2, 1], m, f: (S, u) => { gone(S, u); if (!S.card[i].back) u.skip = true; } }, ...q.map(([x, y]) => P(x, y, -.06)));
    quad({ mode: 1, tex: 'card-' + c.key, base: base('card-' + c.key), m, f: face }, ...q.map(([x, y]) => P(x, y, 0)));
    const s = c.tower[2] / 1644, r = c.sun[2] / 2, sun = [(c.sun[0] + r - c.tower[0]) / s, (c.sun[1] + r - c.tower[1]) / s, r / s, .07];
    building({ tex: 'tower', w: 920, h: 1644, print: [c.tower[0], c.tower[1], s], stand: standOf(c), lift: [.22, .6], cut: TOWER_CUT, sun, tone: '#3A2408' }, P,
      { eye: within(M, eyeAt('cards')), N: [0, 0, 1], O: [0, 0, 0], off: .006, print: 1, up: 'pop' + i, day: 'pop' + i, f: tower, m: 't' + i, sunM: i ? m : null, wide: .07, shade: i ? null : 'shade' });
  });
  const zE = L.end, X = 24;
  flat(C.paper, [-X, 0, zE], [X, 0, zE], [X, TOP + 3, zE], [-X, TOP + 3, zE]);
  quad({ mode: 1, tex: 'sun', f: (S, u) => { const a = L.sun.back, b = L.sun.end; u.grow = mix(mix(.78, a[0], S.sun), b[0], S.turn); u.oy = mix(mix(EYE, a[1], S.sun), b[1], S.turn); } }, ...box(-1, -1, 2, 2, zE - .01));
  flat(C.floor, [-30, 0, -14], [-30, 0, zE], [30, 0, zE], [30, 0, -14], C.floorFar);
  for (const w of L.rooms) if (w.hall) { daylight('cards', -8, w.z - 11, 6, 7.4, 2.6); daylight('cards', 3.4, w.z - 11.5, 6, 7.4, 2.6); } else daylight(L.works[w.right], w.right === '05' ? -7.2 : -3.6, w.z - 6.2, 4.4, 5.2, 1.7);
  daylight('end', -3.4, zE - 6.4, 4.2, 5, 2.1); daylight('title', -5.4, -4.6, 3.8, 3.9, 2.2, .7);
  line([-X, 0, zE - .012], [X, 0, zE - .012], 2.4);
  cards(true);
  {
    const y = L.hang, z = zE - .09, slide = (S, u) => { u.ox = 4.4 * (1 - S.hung) - PAGE_W / 2 * (1 - S.turn); if (S.hung <= 0) u.skip = true; }, landed = (S, u) => { slide(S, u); u.alpha = smooth(S.turn, .86, 1); };
    const soft = (x, f) => { const g = .32; quad({ mode: 2, f, col: [...hex('#4A1600'), .46], par: [PAGE_W / 2, PAGE_H / 2, g, 0] }, ...box(x - g, y - g - .13, PAGE_W + 2 * g, PAGE_H + 2 * g, z + .06), [-PAGE_W / 2 - g, -PAGE_H / 2 - g, PAGE_W / 2 + g, PAGE_H / 2 + g]); };
    soft(0, slide); soft(-PAGE_W, landed);
    for (const [d, f] of [[1, slide], [-1, landed]]) for (let i = 4; i > 0; i--) { const e = d * (PAGE_W + i * .021), h = PAGE_H - i * .008, yy = y + i * .004, zz = z + i * .004;
      quad({ mode: 0, f, col: [...mixC(C.lit, C.shade2, i % 2 ? .1 : .75), 1] }, ...box(Math.min(e, e - d * .06), yy, .06, h, zz)); line([e, yy, zz], [e, yy + h, zz], .8, .3, { f }); }
    quad({ mode: 1, tex: 'yours', base: hex('#1F48B8'), f: slide }, ...box(0, y, PAGE_W, PAGE_H, z), [.5, 1, 1, 0]);
    quad({ mode: 0, f: (S, u) => { slide(S, u); u.alpha = 1 - S.turn; }, col: [...C.ink, .5] }, ...box(0, y, PAGE_W, PAGE_H, z - .001));
    quad({ mode: 0, f: slide, col: [...C.ink, .3], col2: [...C.ink, 0] }, ...box(0, y, .42, PAGE_H, z - .002));
    const him = front => (S, u) => { u.ox = 4.4 * (1 - S.hung) - (PAGE_W / 2) * smooth(S.turn, 0, .7); u.skip = S.hung <= 0 || front !== (S.turn < .02 || S.turn > .93); };
    const hx = -PAGE_W / 2 - .06;
    person('curator', RATIO.curator, hx, zE - .55, 2.02, him(false));
    const n = 24, list = [], V = (u, v) => { const p = [u * PAGE_W, y + (1 - v) * PAGE_H, z - .004]; return [...p, ...p, u, v, 0]; };
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; list.push(V(a, 1), V(b, 1), V(b, 0), V(a, 1), V(b, 0), V(a, 0)); }
    item({ mode: 7, tex: 'p10', tex2: 'yours', base: base('p10'), col2: [...base('yours'), 1], par: [.72, 0, 1, .5], f: (S, u) => { slide(S, u); const a = Math.PI * S.turn; u.turn = [a, -.34 * Math.sin(a), 0, 1]; } }, list);
    for (const flat of ['sun', 'facade']) {
      const B = BUILD['10'], [px, py, ps] = B.print, r = B.sun[2] * ps, [x0, y0, w, h] = flat === 'sun' ? [px + B.sun[0] * ps - r, py + B.sun[1] * ps - r, 2 * r, 2 * r] : [px, py, B.w * ps, B.h * ps], m = 12, Q = [];
      const W = (a, b) => { const p = [(x0 + a * w) * PX, y + PAGE_H - (y0 + b * h) * PX, z - .008]; return [...p, ...p, a, b, 0]; };
      for (let i = 0; i < m; i++) { const a = i / m, b = (i + 1) / m; Q.push(W(a, 1), W(b, 1), W(b, 0), W(a, 1), W(b, 0), W(a, 0)); }
      item({ mode: 1, tex: flat, par: [0, 0, 0, 1], f: (S, u) => { slide(S, u); const a = Math.PI * S.turn; u.turn = [a, -.34 * Math.sin(a), 0, 1]; if (a > 1.45 || S.turn <= 0) u.skip = true; } }, Q);
    }
    quad({ mode: 0, col: [...C.umber, .26], col2: [...C.umber, 0], f: landed }, [0, y, z - .006], [-.42, y, z - .006], [-.42, y + PAGE_H, z - .006], [0, y + PAGE_H, z - .006]);
    const { stands: front } = building(BUILD['10'], (x, yy, l) => [x * PX, y + PAGE_H - yy * PX, z - .004 - l], { eye: add(eyeAt('10'), [PAGE_W / 2, 0, 0]), N: [0, 0, -1], O: [0, 0, z - .004], off: .004, print: 1, up: 'up10', day: 'day10', f: (S, u) => { slide(S, u); if (S.turn > 0) u.skip = true; } });
    works.ground = y + PAGE_H - PLAN.ground * PX;
    quad({ mode: 1, tex: 'plan', m: 'yours', f: (S, u) => { u.par0 = -.3; if (S.yours <= .001) u.skip = true; } }, ...box(-PLAN.half * PX, -PLAN.down * PX, 2 * PLAN.half * PX, (PLAN.up + PLAN.down) * PX, z - .06));
    person('curator', RATIO.curator, hx, zE - .55, 2.02, him(true));
    works['10'] = { corners: box(-PAGE_W / 2, y, PAGE_W, PAGE_H, z), box: [[0, 0], [1280, 0], [1280, 1008], [0, 1008]].map(([x, yy]) => add(front(x, yy, .3), [-PAGE_W / 2, 0, 0])) };
    works.yp = { corners: box(-PAGE_W, y, PAGE_W, PAGE_H, z) }; works.ya = { corners: box(0, y, PAGE_W, PAGE_H, z) };
  }
  const jambs = (z, th) => {
    flat(C.reveal, [-o, 0, z], [-o, 0, z + th], [-o, PAGE_H, z + th], [-o, PAGE_H, z]);
    flat(C.revealLit, [o, 0, z + th], [o, 0, z], [o, PAGE_H, z], [o, PAGE_H, z + th]);
    flat(C.reveal, [-o, PAGE_H, z], [o, PAGE_H, z], [o, PAGE_H, z + th], [-o, PAGE_H, z + th]);
    line([-o, 0, z], [-o, 0, z + th], 2); line([o, 0, z], [o, 0, z + th], 2);
  };
  const first = .12;
  for (let i = L.rooms.length - 1; i >= 0; i--) {
    const w = L.rooms[i], back = i ? L.rooms[i - 1].z + .42 : first, S = w.len, lf = leaf(w, -1), rt = leaf(w, 1);
    jambs(w.z, .42);
    const tones = w.hall ? [[C.hall, C.shade2], [C.shade2, C.shade]] : [[C.shade2, C.shade], [C.paper, C.lit]];
    for (const [l, [a, b]] of [[lf, tones[0]], [rt, tones[1]]]) {
      quad({ mode: 0, col: [...a, 1], col2: [...b, 1] }, l.at(0, 0), l.at(S, 0), l.at(S, TOP), l.at(0, TOP));
      if (!w.hall) fold(l, 0, 0, 1.5, TOP, .001, .17, C.warm);
      const e = l.at(S, 0); flat(b, e, [e[0], 0, back], [e[0], TOP, back], [e[0], TOP, e[2]]);
      line(l.at(0, 0, .002), l.at(S, 0, .002), 2.4); line(e, [e[0], 0, back], 2.4);
      line(l.at(0, 0, .002), l.at(0, PAGE_H, .002), 1, .55); line(l.at(0, PAGE_H, .002), l.at(0, TOP, .002), 1, .16);
    }
    const over = w.hall ? [C.hall, C.shade2] : [mixC(C.shade2, C.shade, .5), mixC(C.shade, C.paper, .5)];
    quad({ mode: 0, col: [...over[0], 1], col2: [...over[1], 1] }, [-o, PAGE_H, w.z], [o, PAGE_H, w.z], [o, TOP, w.z], [-o, TOP, w.z]);
    line([-o, PAGE_H, w.z - .002], [o, PAGE_H, w.z - .002], 1, .55);
    if (w.left) work(lf, w.left); if (w.right) work(rt, w.right);
    if (w.hall) hall();
    for (const q of L.people) if (q.room === i) person(q.who, RATIO[q.who], q.x, w.z - q.d, q.h, (S, u) => { u.skip = S.door < .4 || (q.comes && S.guest >= 3.6); if (q.comes) u.ox = S.guest; if (q.aside) { u.ox = q.aside[0] * S.aside; u.oz = q.aside[1] * S.aside; } }, q.flip);
  }
  function hall() {
    const g = L.page, M = pose([g.x, 0, g.z], g.turn), P = (x, y, l) => place(M, [x * PX, PAGE_H - y * PX, l]), q = [[0, 1273], [900, 1273], [900, 0], [0, 0]], f = (S, u) => { u.ox = L.page.away * S.away + S.enter; if (S.away >= 1 || S.none) u.skip = true; };
    quad({ mode: 2, col: [...C.warm, .55], par: [PAGE_W / 2, .04, .3, 0], f }, place(M, [-.3, .004, -.6]), place(M, [PAGE_W + .3, .004, -.6]), place(M, [PAGE_W + .3, .004, .3]), place(M, [-.3, .004, .3]), [-PAGE_W / 2 - .3, -.34, PAGE_W / 2 + .3, .34]);
    for (let i = 5; i > 0; i--) quad({ mode: 0, col: [...mixC(C.lit, C.reveal, i % 2 ? .25 : .9), 1], f }, ...q.map(([x, y]) => P(x + i * 5, y, -i * .02)));
    quad({ mode: 1, tex: 'p09', base: base('p09'), f }, ...q.map(([x, y]) => P(x, y, 0)));
    {
      const t = towerOut(L, works.rest), eye = eyeAt('09'), lay = p => { const W = place(t.M, p), k = EYE / (EYE - W[1]); return add(eye, add(W, eye, -1), k); };
      const [a, b] = [[60, 1584], [790, 1524]].map(([x, y]) => lay(t.own(x, y))), d = Math.hypot(b[0] - a[0], b[2] - a[2]), U = [(b[0] - a[0]) / d, 0, (b[2] - a[2]) / d], V = [-U[2], 0, U[0]];
      for (const [e, w, g, c] of [[.06, .02, .12, .75], [.02, .1, .34, .6]]) { const at = (s, n) => { const p = add(add(a, U, s), V, n); return [p[0], .005, p[2]]; }, m = d / 2 + e;
        quad({ mode: 2, col: [...C.umber, c], par: [m, w, g, 0], f: (S, u) => { u.ox = S.enter; u.alpha = S.stood; } }, at(-e - g, w * .5 - w - g), at(d + e + g, w * .5 - w - g), at(d + e + g, w * 1.5 + g), at(-e - g, w * 1.5 + g), [-m - g, -w - g, m + g, w + g]); } }
    { const [x, y, w] = SLOT, h = w * 16 / 9, e = [[x, y + h], [x + w, y + h], [x + w, y], [x, y]].map(([a, b]) => P(a, b, .004)), left = (S, u) => { f(S, u); u.alpha = S.left; };
      quad({ mode: 0, col: [...mixC(C.paper, C.shade, .75), 1], f: left }, ...e); for (let i = 0; i < 4; i++) line(e[i], e[(i + 1) % 4], 1, .16, { f: left }); }
    { const t = towerOut(L, works.rest); works['09'] = { corners: q.map(([x, y]) => P(x, y, 0)), box: [[-20, 0], [1000, 0], [1000, 1600], [-20, 1600]].map(([x, y]) => place(t.M, t.own(x, y))) }; }
    cards(false);
  }
  {
    const X = 26, H = TOP + 5, y = .012;
    const list = [], V = (u, v) => { const p = [-o + u * PAGE_W, y + (1 - v) * (PAGE_H - y), first]; return [...p, ...p, u, v, 0]; }; list.push(V(0, 1), V(1, 1), V(1, 0), V(0, 1), V(1, 0), V(0, 0));
    item({ mode: 7, tex: 'cover', base: base('cover'), col2: [...C.shade, 1], par: [.93, .16, 26, 0], f: (S, u) => { u.turn = [-mix(L.ajar, 118, S.door) * Math.PI / 180, 0, -o, 1]; } }, list);
    jambs(0, first);
    flat(C.paper, [-X, 0, 0], [-o, 0, 0], [-o, H, 0], [-X, H, 0]); flat(C.paper, [o, 0, 0], [X, 0, 0], [X, H, 0], [o, H, 0]); flat(C.paper, [-o, PAGE_H, 0], [o, PAGE_H, 0], [o, H, 0], [-o, H, 0]);
    line([-X, 0, -.002], [-o, 0, -.002], 2.4); line([o, 0, -.002], [X, 0, -.002], 2.4);
    for (const x of [-o, o]) line([x, 0, -.002], [x, PAGE_H, -.002], 1.4);
    line([-o, PAGE_H, -.002], [o, PAGE_H, -.002], 1.4);
    works['01'] = { corners: box(-o, 0, PAGE_W, PAGE_H, 0) };
  }
  { const all = works.rest.flatMap(r => [[0, 0, 0], [r.w, 0, 0], [r.w, r.h, 0], [0, r.h, 0]].map(p => place(r.M, p))), xs = all.map(p => p[0]), ys = all.map(p => p[1]), z = L.cards.from[1];
    works.cards = { corners: box(Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), z) }; }
  return { data: new Float32Array(verts), items, works };
}
const standOf = c => { const s = c.tower[2] / 1644; return [c.tower[0] - 23 * s, c.tower[1] + c.tower[2] + 4 * s, s * 1.05]; };
const footOf = (r, i) => { const [x, y, s] = standOf(CARDS[i]); return [(x + 460 * s) * r.k, r.h - y * r.k, 0]; };
const LABEL = .34;
const OPEN = [[.02, .36], [.32, .6], [.6, .87]], RISE = [0, [.5, .74], [.78, 1]];
function rested(L) {
  const { h: H, from, turn, gap, third } = L.cards, out = [];
  CARDS.forEach((c, i) => {
    const h = H[i], k = h / c.h, w = c.w * k, on = i === 2 && third ? 0 : i - 1, p = out[on], up = i === 2 && third === 'up';
    const at = p && (up ? [0, p.h] : [p.w, i === 2 && third ? H[1] + LABEL : 0]), shift = up ? [0, gap, 0] : [gap, 0, 0], o = p ? place(pose(place(p.M, [...at, 0]), turn[i]), shift) : [from[0], 0, from[1]];
    out.push({ M: pose(o, turn[i]), o, turn: turn[i], w, h, k, on, up, at, shift, hinge: p && { up, at: up ? [p.w * .2, p.w * .8] : [h * .24, h * .76] } });
  });
  return out;
}
function towerOut(L, R) {
  if (R.out) return R.out;
  const g = L.page, r = R[0], [x, y, s] = standOf(CARDS[0]), foot = footOf(r, 0), z = id => L.stops.find(s => s.id === id).z;
  const F = place(pose([g.x, 0, g.z], g.turn), [g.stand[0] * PX, PAGE_H - g.stand[1] * PX, g.stand[3]]), E = place(r.M, foot), size = g.stand[2] * PX / (1644 * s * r.k);
  const turn = r.turn + (Math.atan2(E[0], E[2] - z('cards')) - Math.atan2(F[0], F[2] - z('page'))) * 180 / Math.PI;
  return R.out = { F, E, foot, size, turn, M: pinned(turn, size, foot, F), own: (a, b) => [(x + a * s) * r.k, r.h - (y - (1644 - b) * s) * r.k, .22] };
}
function shared(L, R, n, u, v, cam) {
  u = clamp((u - .05) / .95); v = clamp((v - .05) / .95);
  const g = L.page, out = towerOut(L, R), enter = (g.enter || 0) * (1 - smooth(n, .3, .72)), sheet = pose([g.x + enter, 0, g.z], g.turn), slot = place(sheet, [SLOT[0] * PX, PAGE_H - (SLOT[1] + SLOT[2] * 16 / 9) * PX, .012]), s0 = SLOT[2] * PX / R[0].w;
  const zD = L.rooms[L.rooms.length - 1].z, ease = t => t * t * t * (t * (6 * t - 15) + 10), span = (x, a, b) => ease(clamp((x - a) / (b - a)));
  const laid = .7 * smooth(v, 0, .14), step = smooth(n, .66, .98), rise = i => span(u, ...RISE[i]);
  const S = { card: [], M: {}, enter, guest: 3.6 * (1 - span(u, .54, .9)), none: g.enter ? n <= .3 : 0, stood: step * (1 - span(u, 0, .2)), shade: span(u, .12, .36), left: g.bare ? Math.max(step, u > 0 ? 1 : 0) : span(u, 0, .12), away: span(u, .1, .42), held: 1 - smooth(v, 0, .05), aside: smooth(v, 0, .32),
    pop0: step * (1 - laid), pop1: rise(1) * (1 - laid), pop2: rise(2) * (1 - laid) };
  const now = [];
  R.forEach((r, i) => {
    const t = span(u, ...OPEN[i]); let M, B, s = 1, turn = r.turn, hide = u < OPEN[i][0], alpha = 1, gone = false;
    if (i === 0) {
      const a = Math.sin(Math.PI * t), m0 = pose(slot, g.turn, s0), f0 = place(m0, out.foot), F = add(out.F, [enter, 0, 0]); s = mix(s0, 1, t); turn = mix(g.turn, r.turn, t);
      M = pose([mix(slot[0], r.o[0], t), mix(slot[1], r.o[1], t) + a * .25, mix(slot[2], r.o[2], t) - a * .3], turn, s); hide = u <= 0;
      B = u > 0 ? pinned(mix(out.turn, r.turn, t), mix(out.size, 1, t), out.foot, mixC(F, out.E, t)) : pinned(mix(g.turn, out.turn, step), mix(s0, out.size, step), out.foot, mixC(f0, F, step)); }
    else {
      const q = R[r.on], Q = now[r.on], from = mix(-.07, 0, t); s = Q.s * mix(Math.min(1, q.w / r.w * .97), 1, t); turn = r.up ? mix(Q.turn, r.turn, t) : Q.turn + mix(180, r.turn - q.turn, t);
      M = pose(place(Q.M, [r.at[0], r.at[1], from]), turn, s, r.up ? 180 * (1 - t) : 0); const o = place(M, r.shift); M[12] = o[0]; M[13] = o[1]; M[14] = o[2]; }
    now.push({ M, s, turn });
    if (v > 0) { const go = way(L, r, i), p = go(v); M = pinned(p.turn, p.k, [r.w / 2, r.h / 2, 0], [p.x, p.y, p.z]); alpha = 1 - smooth(v, go.end - .05, go.end); gone = v >= go.end; hide = hide || gone; }
    if (i || v > 0) B = M;
    if (i && v <= 0) { const y = mix(.03, 1, rise(i)), f = footOf(r, i)[1] * (1 - y); B = M.slice(); for (let j = 0; j < 3; j++) { B[12 + j] += M[4 + j] * f; B[4 + j] *= y; } }
    const N = [M[8], M[9], M[10]], O = [M[12], M[13], M[14]];
    S.M['c' + i] = M; S.M['t' + i] = B; S.card.push({ hide, none: gone || S.none, alpha, far: O[2] > zD - .1, back: dot(add([cam.at, EYE, cam.z], O, -1), N) < 0, soft: i ? .42 * t : Math.max(.8 * clamp(u * 40) * (1 - span(u, .2, .36)), .42 * span(u, .2, .4)), floor: clamp(1 - O[1] * 2.5) * (v > 0 ? 1 - smooth(v, 0, .12) : 1) });
  });
  return S;
}
const ways = new WeakMap();
function way(L, r, i) {
  let g = ways.get(r); if (g) return g;
  const zD = L.rooms[L.rooms.length - 1].z, zE = L.end, m = place(r.M, [r.w / 2, r.h / 2, 0]), k = L.cards.size[i] / r.h, W = L.cards.wait[i], T = [[.03, .24, .39, .6, .72, .84, .95], [.03, .2, .28, .37, .49, .6, .7], [.03, .23, .34, .44, .54]][i], f = {}, high = L.cards.third, over = high === 'side' ? 3.02 : mix(m[1], 1.55, high ? .35 : .7);
  const next = L.cards.wait[i - 1], door = !W && L.cards.third ? -.1 : 0, side = next ? -Math.sign(next[0]) * .55 : 0;
  const V = W ? { x: [m[0], W[0], W[0], i || high ? W[0] : W[0] * .62, 0, side, 0], y: [m[1], 1.55, 1.55, 1.55, 1.5, 2.2, 1.8], z: [m[2], W[1], W[1], W[1] + .1, zD + .3, zD + 4, zE - .3], k: [1, k, k, k, k, k * .55, k * .06], turn: [r.turn, ...[1, 1, .8].map(t => W[0] < 0 ? -10 * t : 10 * t), 0, 0, 0] }
    : { x: [m[0], high ? door : m[0] * .3, door, side, 0], y: [m[1], over, 1.5, 2.2, 1.8], z: [m[2], zD - 2.6, zD + .3, zD + 4, zE - .3], k: [1, k * (high ? 1 : 1.1), k, k * .55, k * .06], turn: [r.turn, 6, 0, 0, 0] };
  for (const n in V) f[n] = curve(T, V[n]);
  g = v => { const o = {}; for (const n in f) o[n] = f[n](v); return o; }; g.end = T[T.length - 1];
  ways.set(r, g); return g;
}
function curve(xs, ys) {
  const n = xs.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) { if (d[i - 1] * d[i] <= 0) m[i] = 0; else { const h0 = xs[i] - xs[i - 1], h1 = xs[i + 1] - xs[i], a = 2 * h1 + h0, b = h1 + 2 * h0; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); } }
  return x => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}
function walk(L, works, zoomFirst, zoomWide) {
  const P = [], K = { z: [], x: [], y: [], at: [], f: [] }, put = (p, s, z) => { P.push(p); K.z.push(z); K.x.push(s.cx); K.y.push(s.via ? s.y : s.cy); K.at.push(s.at || 0); K.f.push(L.focal * s.k); };
  L.stops.forEach((s, i) => {
    s.k = s.first ? zoomFirst : (s.zoom || 1) * (s.wide ? zoomWide : 1); s.cx = s.x;
    if (s.via) { const a = L.stops.findLast((q, j) => j < i && q.p).p[1], b = L.stops.find((q, j) => j > i && q.p).p[0]; put(mix(a, b, s.via), s, s.z); return; }
    if (s.fit) { const c = works[s.fit[0]].corners, m = L.size[0] / 2, e = s.fit[1] < m ? c[0] : c[1]; s.cx = m + (s.fit[1] - m) * s.k - L.focal * s.k * (e[0] - (s.at || 0)) / (e[2] - s.z); }
    if (s.first) s.cx = L.size[0] / 2 + (s.x - L.size[0] / 2) * s.k;
    s.cy = s.first ? L.size[1] / 2 + (s.y - L.first / 2) * s.k : s.y + (s.wide ? (s.k - 1) * s.wide : 0);
    put(s.p[0], s, s.z - s.go / 2); put(s.p[1], s, s.z + s.go / 2);
    const next = L.stops.find((q, j) => j > i && q.p); if (next) put(mix(s.p[1], next.p[0], .07), s, s.z + s.go / 2 + .01);
  });
  const f = {}; for (const k in K) f[k] = curve(P, K[k]);
  return p => ({ z: f.z(p), x: f.x(p), y: f.y(p), at: f.at(p), f: f.f(p) });
}
async function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  const side = gl.getExtension('KHR_parallel_shader_compile');
  if (side) for (let i = 0; i < 90 && !gl.isContextLost() && !gl.getProgramParameter(pr, side.COMPLETION_STATUS_KHR); i++) await new Promise(r => setTimeout(r, 33));
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const U = {}; for (const n of ['uProj', 'uCam', 'uRes', 'uOff', 'uTurn', 'uGrow', 'uRise', 'uM', 'uMode', 'uCol', 'uCol2', 'uPar', 'uT0', 'uT1', 'uHas']) U[n] = gl.getUniformLocation(pr, n);
  gl.uniform1i(U.uT0, 0); gl.uniform1i(U.uT1, 1);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), maxA = aniso ? Math.min(8, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
  const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  let vao = null, vbo = null, scene = null; const tex = {}, since = {}, NONE = [0, 0, 0, 0], u = {};
  return {
    setScene(s) {
      scene = s; if (vao) { gl.deleteVertexArray(vao); gl.deleteBuffer(vbo); }
      vao = gl.createVertexArray(); vbo = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, s.data, gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 1, 32]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 36, o); });
    },
    upload(name, src, at) {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(typeof ImageBitmap !== 'undefined' && src instanceof ImageBitmap && src.__pre));
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (maxA) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, maxA);
      tex[name] = t; since[name] = at;
    },
    draw(cam, W, H, S, now) {
      let fading = false;
      const has = n => { if (!tex[n]) return 0; const a = clamp((now - since[n]) / 320); if (a < 1) fading = true; return a; };
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(...C.floor, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(U.uProj, 2 * cam.f / W, 2 * cam.f / H, cam.cx / W * 2 - 1, 1 - cam.cy / H * 2);
      gl.uniform3f(U.uCam, cam.at, EYE, cam.z); gl.uniform2f(U.uRes, W, H);
      gl.bindVertexArray(vao);
      let model = null; gl.uniformMatrix4fv(U.uM, false, ONE);
      for (const it of scene.items) {
        if (it.end < cam.z + NEAR) continue;
        u.ox = u.oy = u.oz = u.rise = 0; u.grow = u.alpha = 1; u.turn = NONE; u.par0 = it.par[0]; u.skip = false; if (it.f) it.f(S, u);
        if (u.skip || u.alpha <= 0) continue;
        const base = it.base, col = it.col || (base ? [...base, 1] : NONE), c2 = it.col2 || col; let h = 0;
        if (it.tex) {
          h = it.tex2 && it.mode === 7 ? Math.min(has(it.tex), has(it.tex2)) : has(it.tex); if (!h && !base) continue;
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex[it.tex2] || blank); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex[it.tex] || blank);
        }
        gl.uniform1i(U.uMode, it.mode); gl.uniform1f(U.uHas, h); gl.uniform1f(U.uGrow, u.grow); gl.uniform3f(U.uOff, u.ox, u.oy, u.oz); gl.uniform1f(U.uRise, u.rise);
        const M = it.m ? S.M[it.m] : null; if (M !== model) { model = M; gl.uniformMatrix4fv(U.uM, false, M || ONE); }
        gl.uniform4f(U.uTurn, ...u.turn);
        gl.uniform4f(U.uCol, col[0], col[1], col[2], col[3] * u.alpha); gl.uniform4f(U.uCol2, c2[0], c2[1], c2[2], c2[3] * u.alpha);
        gl.uniform4f(U.uPar, u.par0, it.par[1], it.par[2], it.mode === 1 ? u.alpha : it.par[3]);
        gl.drawArrays(gl.TRIANGLES, it.first, it.count);
      }
      return fading;
    },
    free() { for (const k in tex) gl.deleteTexture(tex[k]); gl.deleteTexture(blank); gl.deleteBuffer(vbo); gl.deleteVertexArray(vao); gl.deleteProgram(pr); }
  };
}
const REST = 170;
const FOLLOW = 15, SETTLE = 10.5;
const ON = 12;
export function init(root, options = {}) {
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const stage = $('.s-stage'), canvas = $('.s-canvas'), bar = $('.s-bar'), tag = $('.s-tag'), made = $('.s-made'), make = $('.is-share>.s-cap'), names = $$('.s-names>span');
  const art = options.kit || root.dataset.kit || 'art/', sample = new URL(options.sample || root.dataset.sample, document.baseURI);
  for (const a of $$('[data-to]')) a.href = new URL(a.dataset.to, sample).href;
  const mq = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 520px)');
  const off = [], on = (t, e, f, o) => { t.addEventListener(e, f, o); off.push(() => t.removeEventListener(e, f, o)); };
  const loaded = new Set();
  let L = null, stops = [], path = null, scene = null, R = null, W = 0, H = 0, Hc = 0, T = 0, room = 0, u = 1, quality = 1;
  let raf = 0, dead = false, near = false, started = false, starting = false, drawn = 0, gone = 0, used = null, dirty = true, shown = -1, speed = 0, cap = 0, last = 0, scrolled = -1e4, was = 0, way = 0, rest = { q: 0, s: 0 }, held = null, hop = 0;
  const last10 = $('[data-work="10"]'), wide05 = $('[data-work="05"]'), list = last10.parentNode;
  const side = matchMedia('(min-width: 740px) and (max-height: 519px)');
  const order = () => (root.classList.contains('has-js') && mq.matches) || side.matches ? list.append(last10) : list.insertBefore(last10, wide05);
  const still = () => { root.classList.remove('has-js', 'is-live', 'is-back'); order(); };
  const give = () => { if (dead) return; const go = () => api.destroy(); options.change ? options.change(go) : go(); };
  const through = (r = root.getBoundingClientRect()) => -r.top / Math.max(1, r.height - H), progress = () => clamp(through());
  const stopOf = id => stops.find(s => s.id === id), mid = s => (s.p[0] + s.p[1]) / 2;
  const restAt = (q, way) => {
    const i = stops.findIndex(s => q <= s.p[1]), s = stops[i]; if (!s || q >= s.p[0]) return q;
    const a = stops[i - 1].p[1], b = s.p[0], few = Math.min(ON / Math.max(1, root.offsetHeight - H), (b - a) / 2); return (way > 0 ? q - a > few : way < 0 ? b - q < few : q - a > b - q) ? b : a;
  };
  const follow = q => {
    const { q: q0, s: s0 } = rest; if (q0 === s0 || q === q0) return q === q0 ? s0 : q;
    const edges = stops.flatMap(s => s.p), on = q > q0, A = on ? edges.find(e => e > Math.max(q0, s0) + 1e-6) ?? 1 : edges.findLast(e => e < Math.min(q0, s0) - 1e-6) ?? 0;
    return on ? (q >= A ? q : s0 + (q - q0) * (A - s0) / (A - q0)) : (q <= A ? q : s0 + (q - q0) * (s0 - A) / (q0 - A));
  };
  const topAt = (q, alone, goal, out) => {
    let i = stops.findIndex(s => q < s.p[1]); if (i < 0) i = stops.length - 1;
    const s = stops[i], a = i ? stops[i - 1].p[1] : 0, up = goal < q, last = !up && goal >= stops[stops.length - 1].p[0], least = out ? OUT : 0;
    if (q >= s.p[0] - 1e-6) return Math.max(least, (s.p[1] - s.p[0]) / (up && goal < s.p[0] - 1e-4 ? STAY : s.stay ? s.stay * (last ? .7 : 1) : alone ? .3 : STAY));
    const past = up ? i > 0 && goal < stops[i - 1].p[0] - 1e-4 : goal > s.p[1] + 1e-4;
    return Math.max(least, (s.p[0] - a) / (alone ? s.walk || WALK : past ? Math.min(s.least || LEAST, up ? .5 : s.hurry || 9) : s.least || LEAST));
  };
  const camera = p => { const c = path(p); return { z: c.z, at: c.at, cx: W / 2 + (c.x - L.size[0] / 2) * u, cy: T + room / 2 + (c.y - L.size[1] / 2) * u, f: c.f * u }; };
  const state = (p, cam = camera(p)) => {
    const gapTo = id => { const i = stops.findIndex(s => s.id === id), a = stops[i - 1].p[1], b = stops[i].p[0]; return (t0, t1) => smooth(p, mix(a, b, t0), mix(a, b, t1)); };
    const line = id => { const i = stops.findIndex(s => s.id === id), a = stops[i - 1].p[1]; return clamp((p - a) / (stops[i].p[0] - a)); };
    const after = id => gapTo(stops[stops.findIndex(s => s.id === id) + 1].id), flat = id => 1 - after(id)(.05, .42);
    const first = gapTo(stops[1].id), a = gapTo(L.works['04']), b = gapTo(L.works['08']), c = gapTo('spread'), k = gapTo('back'), e = gapTo('end'), tall = L.works['04'] !== L.works['08'], d4 = flat(L.works['04']), d8 = flat(L.works['08']), d5 = flat('spread'), d10 = 1 - e(0, .14);
    const S = shared(L, scene.works.rest, line('page'), line('cards'), line('back'), cam);
    return Object.assign(S, { p, z: cam.z, door: first(0, .55), up04: a(.5, .86) * d4, wipe: a(.7, .96), day04: a(.78, 1) * d4, up08: (tall ? b(.1, .8) : b(.62, .97)) * d8, day08: (tall ? b(.55, 1) : b(.8, 1)) * d8, up05: c(.45, .95) * d5, day05: c(.7, 1) * d5, dot: c(.8, 1) * d5,
      sun: k(.3, .92), hung: k(.84, .98), up10: k(.9, 1) * d10, day10: k(.9, 1) * d10, turn: e(.14, .8), yours: e(.7, 1), M: { ...S.M, yours: [1, 0, 0, 0, 0, Math.sin(e(.7, 1) * Math.PI / 2), 0, 0, 0, 0, 1, 0, 0, scene.works.ground, 0, 1] } });
  };
  function measure() {
    const cs = getComputedStyle(root);
    W = stage.offsetWidth; H = stage.offsetHeight; Hc = Math.max(H, canvas.offsetHeight); T = parseFloat(cs.getPropertyValue('--bar')) || 0; room = H - T - bar.offsetHeight;
    const next = !matchMedia('(max-aspect-ratio: 11/10)').matches ? WIDE : room / W < 1.48 ? LOW : TALL;
    if (next !== L) { L = next; scene = buildScene(L); if (R) R.setScene(scene); }
    u = Math.min(W / L.size[0], room / L.size[1]);
    path = walk(L, scene.works, L.first ? Math.min(W / L.size[0], room / L.first) / u : 1, clamp(W / L.size[0] / u, 1, 1.3)); stops = L.stops.filter(s => s.id);
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (W * Hc))) * quality;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(Hc * dpr);
    layWords(); redraw();
  }
  const matrixFor = (cam, q, w, h) => {
    const [a, b, , d] = q, X = add(b, a, -1).map(v => v / w), Y = add(a, d, -1).map(v => v / h), Z0 = d[2] - cam.z;
    const col = (v, z) => [cam.cx * z + cam.f * v[0], cam.cy * z - cam.f * v[1], 0, z], n = v => v.map(x => x / Z0);
    return `matrix3d(${[...n(col(X, X[2])), ...n(col(Y, Y[2])), 0, 0, 1, 0, ...n(col([d[0] - cam.at, d[1] - EYE, 0], Z0))].map(x => x.toFixed(7)).join(',')})`;
  };
  const at = (cam, v) => { const Z = v[2] - cam.z; return [cam.cx + cam.f * (v[0] - cam.at) / Z, cam.cy - cam.f * (v[1] - EYE) / Z]; };
  function layWords() {
    const put = (el, corners, cam, wide, key) => {
      const t = (L.inset[key] || 0) / Math.hypot(corners[1][0] - corners[0][0], corners[1][2] - corners[0][2]), e = add(corners[0], add(corners[1], corners[0], -1), t), a = at(cam, [e[0], 0, e[2]]), b = at(cam, [corners[1][0], 0, corners[1][2]]), floor = x => a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0])), who = L.people.find(q => q.by === key), step = scene.works[key] && scene.works[key].foot, feet = Math.max(who ? at(cam, [who.x, 0, L.rooms[who.room].z - who.d])[1] : 0, step ? at(cam, step)[1] : 0);
      el.style.setProperty('--x', Math.round(a[0]) + 'px'); el.style.setProperty('--w', Math.round(b[0] - a[0]) + 'px'); el.style.setProperty('--y', Math.round(Math.max(floor(a[0]), floor(a[0] + wide), feet - 6)) + 'px');
    };
    for (const el of $$('[data-work]')) put(el.querySelector('.s-cap'), scene.works[el.dataset.work].corners, camera(mid(stopOf(L.works[el.dataset.work]))), 330 * Math.min(1, u), el.dataset.work);
    for (const el of $$('[data-print]')) {
      const { corners: [a, b, , d], box } = scene.works[el.dataset.print]; if (!box) continue;
      const s = stopOf(L.works[el.dataset.print]), eye = [s.at || 0, EYE, s.z], X = add(b, a, -1), Y = add(a, d, -1), N = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], w = el.offsetWidth, h = el.offsetHeight;
      const at = box.map(p => { const r = add(p, eye, -1), q = add(eye, r, dot(add(a, eye, -1), N) / dot(r, N)), v = add(q, d, -1); return [dot(v, X) / dot(X, X) * w, dot(v, Y) / dot(Y, Y) * h]; }), xs = at.map(p => p[0]), ys = at.map(p => p[1]);
      el.style.setProperty('--over', [Math.min(0, ...ys), Math.min(0, w - Math.max(...xs)), Math.min(0, h - Math.max(...ys)), Math.min(0, ...xs)].map(v => Math.round(v) + 'px').join(' '));
    }
    root.style.setProperty('--k', u.toFixed(4) + 'px');
    for (const el of $$('[data-work]:not(.is-share) .s-cap')) { const y = parseFloat(el.style.getPropertyValue('--y')), low = el.offsetTop - y + el.offsetHeight; el.style.setProperty('--y', Math.min(y, Math.floor(T + room - 14 - low)) + 'px'); }
    { const c = camera(mid(stopOf('cards'))); names.forEach((el, i) => { const r = scene.works.rest[i], p = at(c, place(r.M, [0, 0, 0])), q = at(c, place(r.M, [r.w, 0, 0])); el.style.setProperty('--x', Math.round(p[0]) + 'px'); el.style.setProperty('--y', Math.round(Math.max(p[1], q[1])) + 'px'); if (r.up) el.style.setProperty('--x', Math.round(at(c, place(scene.works.rest[1].M, [0, 0, 0]))[0]) + 'px'); const li = el.closest('li').style; li.setProperty('--x' + i, Math.round(p[0]) + 'px'); if (!i) li.setProperty('--foot', Math.round(p[1]) + 'px'); }); }
    { const y = names.map(el => parseFloat(el.style.getPropertyValue('--y'))); names.forEach((el, i) => el.style.setProperty('--y', Math.max(...y.filter(v => Math.abs(v - y[i]) < 5)) + 'px')); }
    if (L.stand) { const c = camera(mid(stopOf('spread'))), p = at(c, scene.works.dot.point), [, , b, d] = scene.works['05'].corners, t = (scene.works.dot.point[0] - d[0]) / (b[0] - d[0]), y = at(c, add(d, add(b, d, -1), t)); tag.style.setProperty('--h', Math.round(Math.min(p[1] - y[1] + 14 * u, p[1] - T - 10 - tag.firstElementChild.offsetHeight)) + 'px'); }
    for (const el of $$('[data-under]')) put(el, scene.works[el.dataset.under].corners.map(c => [c[0], c[1], L.end]), camera(1), 0);
    if (L.stand) {
      for (const el of $$('[data-work]:not(.is-share) .s-cap')) el.style.setProperty('--x', Math.max(16, Math.min(parseFloat(el.style.getPropertyValue('--x')), W - 16 - el.offsetWidth)) + 'px');
      const [a, b] = $$('[data-under]'), x = parseFloat(a.style.getPropertyValue('--x')) + a.offsetWidth + 24; if (parseFloat(b.style.getPropertyValue('--x')) < x) b.style.setProperty('--x', Math.round(x) + 'px');
    }
  }
  let slow = 0, seen = 0;
  function pace(d) {
    if (d > 90 || quality < .6) return;
    seen++; if (d > 21) slow++; if (seen < 40) return;
    if (slow > 16) { quality *= .78; requestAnimationFrame(measure); }
    seen = slow = 0;
  }
  function frame(now) {
    raf = 0; if (dead || !R || !near) { last = 0; return; }
    const d = last ? now - last : 0; last = now;
    if (held !== null) { shown = held; paint(now); last = 0; return; }
    const q = progress(), resting = now - scrolled > REST, from = shown, place = (shown < 0 || now < hop) && kept(), back = place && Math.abs(clamp(place[0]) - q) < .004, box = root.getBoundingClientRect(), away = box.bottom <= 0 || box.top >= H, leap = back || Math.abs(q - was) > .31 || away;
    if (d && !away && drawn) pace(d);
    if (Math.abs(q - was) > .0008) { way = Math.sign(q - was); was = q; }
    const goal = resting && rest.q !== q ? restAt(follow(q), way) : follow(q);
    const stopped = resting && rest.q !== q; if (resting) rest = { q, s: goal };
    if (stopped && !away && shown >= 0) keep();
    if (shown < 0 || leap) { if (back) hop = 0; shown = back ? place[1] : restAt(q, 0); rest = { q, s: shown }; speed = 0; }
    else {
      const w = resting ? SETTLE : FOLLOW, t = Math.min(d || 16, 50) / 1000, x = shown - goal, c = speed + w * x, k = Math.exp(-w * t);
      let v = (speed - w * c * t) * k, s = goal + (x + c * t) * k; const top = topAt(shown, resting && !stops.some(r => Math.min(shown, goal) < r.p[0] - 1e-4 && Math.max(shown, goal) > r.p[1] + 1e-4), goal, Math.abs(through(box) - .5) > .502);
      cap = cap ? cap + (top - cap) * (1 - Math.exp(-t * 14)) : top; const lim = resting ? Math.min(cap, Math.abs(speed) + cap * t * 5) : cap, most = lim * t;
      if (Math.abs(s - shown) > most) { s = shown + Math.sign(s - shown) * most; v = Math.sign(v) * lim; }
      shown = s; speed = v;
      if (Math.abs(shown - goal) < 2e-5 && Math.abs(speed) < 4e-4) { shown = goal; speed = 0; }
    }
    let more = shown !== rest.s || !resting;
    if ((dirty || shown !== from) && (!away || drawn < (loaded.size < ORDER.length ? 1 : 2))) { dirty = false; drawn = loaded.size < ORDER.length ? 1 : 2; if (paint(now)) more = dirty = true; } else if (shown !== from) dirty = true;
    if (more && !(away && resting)) ask(); else { last = 0; if (!more && !away) keep(); }
  }
  function paint(now) {
    const cam = camera(shown), fading = R.draw(cam, W, Hc, state(shown, cam), now);
    for (const el of $$('[data-stop]')) {
      const s = stopOf(el.dataset.stop), first = s === stops[0];
      if (here(el, first ? cam.z < -.7 : shown >= s.p[0] - .012)) el.style.transform = onWall(cam, first);
      if (first) el.classList.toggle('is-past', shown > s.p[1] + .01);
    }
    for (const el of $$('[data-work]')) {
      const s = stopOf(L.works[el.dataset.work]); here(el, shown >= s.p[0] - .009 && shown <= s.p[1] + .002);
    }
    for (const el of $$('[data-print]')) {
      const k = el.dataset.print, s = stopOf(L.works[k]), on = shown >= s.p[0] - .009 && shown <= s.p[1] + .002; el.parentNode.classList.toggle('is-near', on);
      if (on) el.style.transform = matrixFor(cam, scene.works[k].corners, el.offsetWidth, el.offsetHeight);
    }
    { const a = stopOf('page'), b = stopOf('cards'), t = (shown - a.p[1]) / (b.p[0] - a.p[1]); for (const el of [made, make]) here(el, shown >= a.p[0] - .009 && shown <= b.p[1] + .002); names.forEach((el, i) => here(el, t >= [.38, .64, .9][i] && shown <= b.p[1] + .002)); }
    { const s = stopOf('spread'); if (shown > s.p[0] - .02 && shown < s.p[1] + .02) { const p = at(cam, scene.works.dot.point); tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; } }
    return fading;
  }
  function onWall(cam, first) {
    const c = camera(first ? 0 : 1), wall = first ? 0 : L.end, k = (wall - c.z) / (wall - cam.z) * cam.f / c.f;
    return Math.abs(k - 1) < 1e-4 ? 'none' : `translate(${(cam.cx - c.cx * k + cam.f * (c.at - cam.at) / (wall - cam.z)).toFixed(2)}px,${(cam.cy - c.cy * k).toFixed(2)}px) scale(${k.toFixed(5)})`;
  }
  const here = (el, is) => { if (el.__is !== is) { el.__is = is; el.classList.toggle('is-here', is); } return is; };
  const ask = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
  const redraw = () => { dirty = true; ask(); };
  const files = new Map(), addressOf = name => art + (name === 'plan' ? L.plan : name) + '.webp';
  const file = (url, priority) => files.get(url) || files.set(url, fetch(url, { priority }).then(r => { if (!r.ok) throw new Error(url); return r.blob(); })).get(url);
  async function warm() { for (const n of ORDER) { if (dead || started || starting || !L) return; try { await file(addressOf(n), 'low'); } catch (e) { files.delete(addressOf(n)); } } }
  async function picture(name) {
    const url = addressOf(name);
    try { const b = await file(url, 'auto'); files.delete(url); const im = await createImageBitmap(b, { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' }); im.__pre = true; return im; }
    catch (e) { const im = new Image(); im.src = url; await im.decode(); return im; }
  }
  const NEAR = { title: FIRST, pair: ['sun', 'p04', 'p08', 'ink', 'tower', 'room'], left: ['sun', 'p04', 'ink', 'tower'], right: ['sun', 'p08', 'room'], spread: ['sun', 'p05', 'court', 'tree', 'architect'], page: ['sun', 'p09', 'tower', 'visitor'],
    cards: ['sun', 'tower', 'card-story', 'card-post', 'card-land', 'visitor', 'architect'], back: ['sun', 'p10', 'facade', 'curator'], end: ['sun', 'yours', 'plan', 'curator', 'p10'] };
  const nearest = () => { const p = kept(), q = p ? clamp(p[1]) : progress(); return stops.length ? NEAR[stops.reduce((a, b) => Math.abs(mid(b) - q) < Math.abs(mid(a) - q) ? b : a).id] || FIRST : FIRST; };
  async function load(first) {
    const list = [...first, ...ORDER.filter(n => !first.includes(n))].filter(n => !loaded.has(n));
    const go = async () => { while (list.length && !dead) { const n = list.shift(); try { const im = await picture(n); if (dead) return; const now = await new Promise(r => requestAnimationFrame(r)); if (dead || !R) return; R.upload(n, im, started ? now : 0); im.close && im.close(); loaded.add(n); redraw(); } catch (e) {   } } };
    await Promise.all([go(), go(), go()]);
  }
  async function start() {
    if (started || starting || R || dead) return;
    starting = true; let made = null;
    try { made = await createRenderer(canvas); } catch (e) { made = null; }
    starting = false; if (dead) { if (made) made.free(); return; }
    if (!made) { give(); return; }
    R = made; R.setScene(scene); measure();
    const back = root.classList.contains('is-back'), first = back ? nearest() : FIRST, all = load(first);
    await Promise.race([Promise.all(first.map(waitFor)), all, new Promise(r => setTimeout(r, back ? 3000 : 6000))]);
    if (dead || !R) return; started = true; shown = -1; drawn = 0; redraw();
    requestAnimationFrame(() => requestAnimationFrame(() => { if (dead || !R) return; root.classList.add('is-live'); root.classList.remove('is-back'); awake.splice(0).forEach(f => f()); }));
  }
  const awake = [];
  const waitFor = n => new Promise(r => { const t = () => loaded.has(n) || dead ? r() : setTimeout(t, 40); t(); });
  const kept = () => { const p = history.state && history.state.dotSample; return Array.isArray(p) && p.every(Number.isFinite) ? p : null; };
  let later = 0;
  function keep(sure) {
    const r = root.getBoundingClientRect(); if (dead || shown < 0 || !H || r.top > H * .5 || r.bottom < H * .5) return;
    if (sure !== true && location.hash !== '#sample') { if (!later) later = setTimeout(() => { keep(); later = 0; }, 700); return; }
    const q = progress(), p = [+through(r).toFixed(5), +clamp(restAt(follow(q), way)).toFixed(5)], k = kept();
    if (k && location.hash === '#sample' && Math.abs(k[0] - p[0]) < 1e-4 && Math.abs(k[1] - p[1]) < 1e-4) return;
    try { history.replaceState({ ...history.state, dotSample: p }, '', location.pathname + location.search + '#sample'); } catch (e) {   }
  }
  const hopping = () => { hop = performance.now() + 2000; if (near) ask(); };
  on(window, 'popstate', hopping); on(window, 'pageshow', e => { if (e.persisted) hopping(); });
  on(window, 'pagehide', () => keep());
  on(root, 'click', e => { const a = e.target.closest('a'); if (a) { used = a; keep(true); } }, true);
  const goTo = (s, smoothly) => { const r = root.getBoundingClientRect(), p = s === stops[0] ? 0 : s === stops[stops.length - 1] ? 1 : mid(s); scrollTo({ top: scrollY + r.top + p * (r.height - H), behavior: smoothly ? 'smooth' : 'instant' }); };
  on(root, 'focusin', e => {
    if (!mq.matches || !L || !root.classList.contains('is-live') || (options.quiet && options.quiet()) || e.target.tabIndex < 0 || !e.target.matches(':focus-visible')) return;
    if (e.target.closest('.s-bar')) { const r = root.getBoundingClientRect(); if (r.top > 1) goTo(stops[0], false); return; }
    const p = e.target.querySelector('[data-print]'), w = e.target.closest('[data-work]'), b = e.target.closest('[data-stop]'), s = stopOf(p ? L.works[p.dataset.print] : w ? L.works[w.dataset.work] : b ? b.dataset.stop : '');
    if (s) goTo(s, Math.abs(progress() - mid(s)) < .45);
  });
  const io = new IntersectionObserver(es => { near = es[es.length - 1].isIntersecting; if (near) { if (mq.matches) start(); redraw(); } }, { rootMargin: '120% 0px 120% 0px' });
  const ro = new ResizeObserver(() => { if (mq.matches) measure(); });
  on(window, 'scroll', () => { scrolled = performance.now(); ask(); }, { passive: true });
  const wait = () => { clearTimeout(gone); gone = setTimeout(() => { if (dead || R) return; if (document.hidden) wait(); else give(); }, 2500); };
  on(canvas, 'webglcontextlost', e => { e.preventDefault(); if (dead) return; root.classList.toggle('is-back', shown > stops[0].p[1]); root.classList.remove('is-live'); R = null; loaded.clear(); started = false; wait(); });
  on(canvas, 'webglcontextrestored', () => { clearTimeout(gone); start(); });
  on(side, 'change', order);
  on(mq, 'change', () => { if (!mq.matches) give(); });
  order(); if (mq.matches) measure();
  io.observe(root); ro.observe(stage); ro.observe(bar);
  const hereEl = () => { if (shown < 0 || !stops.length) return $('.s-title'); const to = clamp(restAt(follow(progress()), way)), s = stops.reduce((a, b) => Math.abs(mid(b) - to) < Math.abs(mid(a) - to) ? b : a); return $(`[data-stop="${s.id}"]`) || $(`[data-work="${s.id === 'page' ? 'cards' : Object.keys(L.works).find(k => L.works[k] === s.id && $(`[data-work="${k}"]`))}"]`) || $('.s-title'); };
  const api = {
    keep, warm,
    get el() { return hereEl(); }, get link() { const e = hereEl(); return used && e.contains(used) ? used : e.querySelector('a[href]:not([tabindex="-1"])'); },
    seen: ms => root.classList.contains('is-live') || dead ? Promise.resolve() : new Promise(r => { awake.push(r); setTimeout(r, ms); }),
    destroy() { if (dead) return; dead = true; clearTimeout(gone); awake.splice(0).forEach(f => f()); cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); off.forEach(f => f()); if (R) R.free(); still(); $$('[style]').forEach(e => e.removeAttribute('style')); $$('.is-here,.is-past').forEach(e => e.classList.remove('is-here', 'is-past')); },
    hold(p) { held = p; if (p === null) { rest = { q: progress(), s: shown }; scrolled = performance.now(); } redraw(); },
    goTo: id => { const s = stopOf(id); if (s) goTo(s, false); },
    get stops() { return stops.map(s => ({ id: s.id, p: s.p })); }, get shown() { return shown; }, get ready() { return started; }, get resting() { return !raf; }, get loaded() { return loaded.size; }, get total() { return ORDER.length; }
  };
  return api;
}

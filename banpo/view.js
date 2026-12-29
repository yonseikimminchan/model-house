// 화면 그리기: 움직일 때는 가볍게, 멈추면 빛을 여러 방향에서 누적해 부드러운 그림자를 만든다.
import * as THREE from '../lib/three.module.min.js';
import { H } from './build.js';
export { THREE };

const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const R = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const speck = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() > .5 ? '255,255,255' : '0,0,0'},${R() * a})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); } };
function planks(base, rows, cols, gap, vary) { // 가로결 마루
  return cv(1024, 1024, (g, w, h) => {
    const rh = h / rows; for (let r = 0; r < rows; r++) { const off = R() * w; for (let c = 0; c < cols; c++) { const x = off + c * w / cols, L = w / cols, t = (R() - .5) * vary; for (const o of [0, -w]) { g.save(); g.beginPath(); g.rect(x + o, r * rh, L, rh); g.clip(); g.fillStyle = `rgb(${base.map(v => v + t * 255 | 0)})`; g.fillRect(x + o, r * rh, L, rh); const s = R; for (let k = 0; k < 16; k++) { g.strokeStyle = `rgba(${base.map(v => v * .55 | 0)},${.04 + s() * .1})`; g.lineWidth = .6 + s() * 1.4; g.beginPath(); const y = r * rh + s() * rh, a = s() * 5; g.moveTo(x + o, y); g.bezierCurveTo(x + o + L * .3, y + a, x + o + L * .6, y - a, x + o + L, y + a * .5); g.stroke(); } g.restore(); g.fillStyle = gap; g.fillRect(x + o, r * rh, 1.5, rh); } } g.fillStyle = gap; g.fillRect(0, r * rh, w, 1.6); }
  });
}
const tiles = (base, n, m, gap, vary, sp = 1500) => cv(1024, 1024, (g, w, h) => { const a = w / n, b = h / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const t = (R() - .5) * vary; g.fillStyle = `rgb(${base.map(v => v + t * 255 | 0)})`; g.fillRect(i * a, j * b, a, b); } speck(g, w, h, sp, .05); g.fillStyle = gap; for (let i = 0; i < n; i++) g.fillRect(i * a, 0, 3, h); for (let j = 0; j < m; j++) g.fillRect(0, j * b, w, 3); });
const parquet = base => cv(1024, 1024, (g, w) => { const n = 8, a = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < 4; k++) { const t = (R() - .5) * 26; g.fillStyle = `rgb(${base.map(v => v + t | 0)})`; (i + j) % 2 ? g.fillRect(i * a, j * a + k * a / 4, a, a / 4) : g.fillRect(i * a + k * a / 4, j * a, a / 4, a); g.strokeStyle = 'rgba(80,50,25,.35)'; g.lineWidth = 1.5; (i + j) % 2 ? g.strokeRect(i * a, j * a + k * a / 4, a, a / 4) : g.strokeRect(i * a + k * a / 4, j * a, a / 4, a); } });

// 대리석: 옅은 구름무늬 위에 굵고 가는 결. n>0이면 n×n장으로 줄눈을 낸다
const marble = (base, vein, k, n = 0) => cv(1024, 1024, (g, w, h) => {
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 60 + R() * 200, q = g.createRadialGradient(x, y, 0, x, y, r), a = R() > .5 ? '255,255,255' : vein.join(); q.addColorStop(0, `rgba(${a},.07)`); q.addColorStop(1, `rgba(${a},0)`); g.fillStyle = q; for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { g.save(); g.translate(ox, oy); g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); } }
  const line = (x, y, a, L, wd, al) => { const P = [[x, y]]; for (let i = 0; i < L; i++) { a += (R() - .5) * .5; x += Math.cos(a) * 13; y += Math.sin(a) * 13; P.push([x, y]); } for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0] + ox, p[1] + oy) : g.moveTo(p[0] + ox, p[1] + oy)); g.strokeStyle = `rgba(${vein},${al})`; g.lineWidth = wd; g.lineJoin = 'round'; g.stroke(); } return P; };
  for (let i = 0; i < k; i++) { const a = .6 + (R() - .5) * .7, x = R() * w, y = R() * h; g.filter = 'blur(5px)'; const P = line(x, y, a, 60, 14, .1); g.filter = 'none'; line(x, y, a, 60, 1.6, .42); for (let j = 0; j < 4; j++) { const q = P[R() * P.length | 0]; line(q[0], q[1], a + (R() - .5) * 1.6, 14 + R() * 20, .9, .26); } }
  if (n) { g.fillStyle = `rgba(${vein.map(v => v * .8 | 0)},.55)`; for (let i = 0; i < n; i++) { g.fillRect(i * w / n, 0, 2, h); g.fillRect(0, i * h / n, w, 2); } } speck(g, w, h, 2500, .03);
});

export class View {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = true;
    this.phone = Math.min(screen.width, screen.height) < 700;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, .1, 600);
    const S = this.phone ? 1536 : 2560, sh = l => { l.castShadow = true; l.shadow.mapSize.set(S, S); l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.autoUpdate = false; this.scene.add(l, l.target); return l; };
    this.sun = sh(new THREE.DirectionalLight(0xffffff, 3)); this.sky = sh(new THREE.DirectionalLight(0xffffff, 1));
    this.amb = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); this.scene.add(this.amb); this.fill = new THREE.DirectionalLight(0xfff6ea, 0); this.fill.position.set(60, 55, 120); this.scene.add(this.fill, this.fill.target); // 북쪽에서 비출 때 남측 입면이 묻히지 않게 하는 보조광(그림자 없음)
    this.root = new THREE.Group(); this.scene.add(this.root); this.world = false; this.sunOn = false; this.center = new THREE.Vector3();
    this.scene.fog = null; this.skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: new THREE.Vector3(0, 1, 0) }, g: { value: 0 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(3800, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}', fragmentShader: 'varying vec3 d;uniform vec3 a,b,s;uniform float g;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(b,a,pow(smoothstep(0.,.75,y),.7));vec2 q=v.xz/(y+.16)*1.5;float f=n(q)*.5+n(q*2.1+3.)*.3+n(q*4.3)*.2;c=mix(c,mix(b,vec3(1.),.6),smoothstep(.5,.85,f)*.55*smoothstep(.02,.25,y));c+=g*vec3(1.,.72,.42)*pow(max(dot(v,normalize(s)),0.),24.)*.5;gl_FragColor=vec4(c,1.);}' })); this.dome.frustumCulled = false; this.dome.renderOrder = -9; this.dome.visible = false; this.scene.add(this.dome);
    this.u = { ao: { value: null }, aoM: { value: new THREE.Vector4() }, k: { value: 1 } };
    this.mats = this.materials(); this.env();
    const pm = (f, un) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false });
    this.blend = pm('varying vec2 v;uniform sampler2D a,b;uniform float w;void main(){gl_FragColor=mix(texture2D(a,v),min(texture2D(b,v),vec4(24.)),w);}', { a: { value: null }, b: { value: null }, w: { value: 1 } });
    this.out = pm(`varying vec2 v;uniform sampler2D a,b;uniform float m,e;
      vec3 tm(vec3 x){x*=e;const float s=.76,d=.15;float k=min(x.r,min(x.g,x.b));float o=k<.08?k-6.25*k*k:.04;x-=o;float p=max(x.r,max(x.g,x.b));if(p<s)return x;float n=1.-s;float q=1.-n*n/(p+n-s);x*=q/p;float g=1.-1./(d*(p-q)+1.);return mix(x,vec3(q),g);}
      void main(){vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,m);c=tm(max(c,0.));c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.09);c=mix(c,c*c*(3.-2.*c),.18);float d=length(v-.5);c*=1.-.16*smoothstep(.42,.86,d);
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { a: { value: null }, b: { value: null }, m: { value: 0 }, e: { value: 1 } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.out); this.qs = new THREE.Scene(); this.qs.add(this.quad); this.quad.frustumCulled = false; this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.n = 0; this.max = this.phone ? 48 : 72; this.walk = false; this.hour = 14; this.season = 1; this.night = false; this.R = 20; this.dirty = true; this.shadowDirty = true;
    this.pick = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xf08a1c, transparent: true, opacity: .34, depthWrite: false })); this.pick.visible = false; this.pick.renderOrder = 5; this.root.add(this.pick);
  }
  tex(c, sx, sy = sx) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / sx, 1 / sy); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  materials() {
    const m = {}, std = (k, o, floor) => { const t = m[k] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, ...o }); t.onBeforeCompile = s => this.patch(s, floor); t.customProgramCacheKey = () => floor ? 'f' : 'g'; return t; };
    std('wall', { color: 0xf5f1ea, roughness: .94 }); std('cap', { color: 0x4b4f50, roughness: .9 }); std('shaft', { color: 0xa9aca9, roughness: .95 }); std('conc', { color: 0xc9c8c2, roughness: .95 });
    std('fac', { color: 0xeeece6, roughness: .8 }); std('panel', { roughness: .5 }); std('matte', { roughness: .8 }); std('oak', { roughness: .55, map: this.tex(planks([236, 226, 212], 6, 1, 'rgba(120,90,60,.0)', .05), 1.2) });
    std('cloth', { roughness: .98, map: this.tex(cv(256, 256, (g, w, h) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 128; i++) { g.fillStyle = `rgba(0,0,0,${R() * .07})`; g.fillRect(i * 2, 0, 1, h); g.fillRect(0, i * 2, w, 1); } speck(g, w, h, 4000, .06); }), .35) });
    std('rug', { roughness: 1, map: this.tex(cv(512, 512, (g, w, h) => { g.fillStyle = '#f2f0ec'; g.fillRect(0, 0, w, h); speck(g, w, h, 26000, .16); g.strokeStyle = 'rgba(90,80,70,.22)'; g.lineWidth = 5; for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { g.beginPath(); g.moveTo(i * 128 + 64, j * 128); g.lineTo(i * 128 + 128, j * 128 + 64); g.lineTo(i * 128 + 64, j * 128 + 128); g.lineTo(i * 128, j * 128 + 64); g.closePath(); g.stroke(); } }), 1.6) });
    std('metal', { roughness: .34, metalness: .55 }); std('gloss', { roughness: .12, metalness: .1 }); std('ceramic', { roughness: .16 }); std('stone2', { roughness: .3, map: this.tex(tiles([246, 244, 240], 1, 1, 'rgba(0,0,0,0)', 0, 9000), 1.4) });
    std('leaf', { roughness: .95, map: this.tex(cv(256, 256, (g, w, h) => { g.fillStyle = '#a9b39a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const x = R() * w, y = R() * h, a = R() * 6.3, l = 5 + R() * 8, v = 90 + R() * 165 | 0; for (const ox of [0, w, -w]) for (const oy of [0, h, -h]) { if (x + ox < -14 || x + ox > w + 14 || y + oy < -14 || y + oy > h + 14) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = `rgb(${v},${Math.min(255, v + 8)},${v * .86 | 0})`; g.beginPath(); g.ellipse(0, 0, l, l * .42, 0, 0, 6.3); g.fill(); g.restore(); } } }), 1) }); std('soil', { roughness: 1 }); std('sinkin', { roughness: .3, metalness: .4 }); std('marb', { roughness: .16, map: this.tex(marble([240, 237, 231], [150, 140, 128], 8), 2.4) }); std('mirror', { roughness: .04, metalness: 1 }); std('winx', { color: 0x55676f, roughness: .1, metalness: .3 });
    std('water', { color: 0x59bcd2, transparent: true, opacity: .5, roughness: .04, metalness: .15, depthWrite: false }); m.water.noShadow = 1; std('ice', { color: 0xe6f1f6, roughness: .07, metalness: .05 }); std('turf', { roughness: 1, color: 0x8fae5c }); std('aqua', { roughness: .3, map: this.tex(tiles([196, 226, 232], 10, 10, 'rgba(235,246,248,.9)', .04, 800), 2.5) }); std('f_lane', { roughness: .12, map: this.tex(planks([222, 186, 136], 26, 1, 'rgba(120,80,40,.35)', .08), 1.05) }, 1); std('f_court', { roughness: .55 }, 1); std('f_dark', { roughness: .8, color: 0x5a5652 }, 1); std('lamp', { emissive: 0xffd9a0, emissiveIntensity: .9 }); std('ceil', { color: 0xffffff, roughness: 1, emissive: 0xfffaf4, emissiveIntensity: .34 }); std('lite', { emissive: 0xfff1dc, emissiveIntensity: 2.2 });
    m.glass = new THREE.MeshStandardMaterial({ color: 0xcfe2e4, roughness: .03, metalness: .1, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide }); m.glass.noShadow = 1;
    const tileT = tiles([206, 208, 206], 4, 4, 'rgba(150,150,146,.9)', .03); std('tile', { roughness: .4, map: this.tex(tileT, 1.2) }); std('f_tile', { roughness: .36, map: this.tex(tileT, 1.2) }, 1);
    this.woodT = this.tex(planks([201, 178, 148], 8, 1, 'rgba(92,70,50,.5)', .06), 1.44); this.porcT = this.tex(marble([224, 218, 207], [178, 166, 150], 5, 2), 1.2); this.marbT = this.tex(marble([238, 235, 229], [158, 146, 132], 7, 2), 1.6); std('f_wood', { roughness: .42, map: this.woodT }, 1);
    std('f_stone', { roughness: .14, map: this.marbT }, 1); std('f_cream', { roughness: .5, map: this.tex(tiles([221, 213, 197], 2, 4, 'rgba(176,164,142,.8)', .025, 5000), 1.2, 2.4) }, 1);
    std('f_deck', { roughness: .8, map: this.tex(planks([198, 142, 88], 8, 1, 'rgba(60,34,16,.85)', .1), 1.12) }, 1); std('f_dtile', { roughness: .8, map: this.tex(parquet([204, 158, 122]), 2.4) }, 1);
    std('f_btile', { roughness: .3, map: this.tex(marble([214, 207, 196], [170, 158, 142], 6, 2), 1.2) }, 1); std('f_lounge', { roughness: .6, map: this.tex(tiles([214, 212, 204], 2, 2, 'rgba(160,158,150,.8)', .02, 16000), 1.6) }, 1);
    std('f_plaza', { roughness: .9, map: this.tex(tiles([190, 190, 184], 4, 8, 'rgba(120,120,114,.9)', .07, 5000), 2.4) }, 1);
    std('f_pave', { roughness: .85, map: this.tex(tiles([222, 209, 182], 4, 8, 'rgba(150,134,104,.55)', .07, 5000), 2.4) }, 1);
    std('f_asph', { roughness: .95, color: 0x8b8f92, map: this.tex(cv(512, 512, (g, w, h) => { g.fillStyle = '#8f9294'; g.fillRect(0, 0, w, h); speck(g, w, h, 30000, .16); }), 2.6) }, 1); std('f_conc2', { roughness: .7, map: this.tex(cv(512, 512, (g, w, h) => { g.fillStyle = '#c3c5c3'; g.fillRect(0, 0, w, h); speck(g, w, h, 16000, .07); }), 3) }, 1);
    std('f_grass', { roughness: 1, map: this.tex(cv(512, 512, (g, w, h) => { g.fillStyle = '#8fa35a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = R(); g.fillStyle = `rgba(${70 + v * 90 | 0},${100 + v * 80 | 0},${40 + v * 50 | 0},.5)`; g.fillRect(R() * w, R() * h, 2, 5); } }), 1.6) }, 1);
    this.white = this.tex(cv(4, 4, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); }), 1);
    this.brick = this.tex(cv(1024, 1024, (g, w, h) => { g.fillStyle = '#8d8378'; g.fillRect(0, 0, w, h); const r = 20, c = 8, a = w / c, b = h / r; for (let j = 0; j < r; j++) for (let i = -1; i < c; i++) { const t = (R() - .5) * 34; g.fillStyle = `rgb(${156 + t | 0},${98 + t * .8 | 0},${70 + t * .6 | 0})`; g.fillRect(i * a + (j % 2) * a / 2 + 3, j * b + 3, a - 5, b - 5); } speck(g, w, h, 16000, .12); }), 1.68, 1.4);
    this.panelT = this.tex(cv(512, 512, (g, w, h) => { g.fillStyle = '#fdfdfd'; g.fillRect(0, 0, w, h); speck(g, w, h, 7000, .035); g.fillStyle = 'rgba(70,70,70,.35)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }), 1.2, 1.5);
    return m;
  }
  patch(s, floor) { // 바닥·벽 밑동 음영(실시간용). 누적 중에는 k=0으로 꺼진다
    Object.assign(s.uniforms, { aoT: this.u.ao, aoM: this.u.aoM, aoK: this.u.k });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <project_vertex>', '#include <project_vertex>\nwP=transformed;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;uniform sampler2D aoT;uniform vec4 aoM;uniform float aoK;').replace('#include <color_fragment>', '#include <color_fragment>\n' + (floor ? 'if(wP.y>-.5&&wP.y<2.6){float q=texture2D(aoT,(wP.xz+aoM.xy)*aoM.zw).r;diffuseColor.rgb*=mix(1.,q,aoK);}' : 'if(wP.y>-.01)diffuseColor.rgb*=mix(1.,mix(.72,1.,smoothstep(0.,.7,wP.y)),aoK*.8);'));
  }
  env() { const s = new THREE.Scene(); s.background = new THREE.Color(.62, .66, .7); const b = (c, i, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); }; b(0xffffff, 3, 0, 9, 0, 14, .2, 14); b(0xfff0dd, 2.4, 9, 3, 3, .2, 5, 9); b(0x8f8a80, .5, 0, -5, 0, 30, .2, 30); const p = new THREE.PMREMGenerator(this.r); this.scene.environment = p.fromScene(s, .035).texture; this.scene.environmentIntensity = .22; p.dispose(); }
  skyEnv() { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){vec3 v=normalize(d);vec3 c=v.y>0.?mix(vec3(.95,1.02,1.08),vec3(.34,.56,.88),smoothstep(0.,.7,v.y)):mix(vec3(.52,.53,.5),vec3(.2,.22,.18),smoothstep(0.,.5,-v.y));gl_FragColor=vec4(c,1.);}' })); s.add(m); const p = new THREE.PMREMGenerator(this.r), t = p.fromScene(s, .02).texture; p.dispose(); return t; }
  size() {
    const c = this.r.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1, d = Math.min(devicePixelRatio || 1, this.phone ? 2 : 1.75) * (this.q || 1);
    if (w === this.w && h === this.h && d === this.d) return; Object.assign(this, { w, h, d });
    this.r.setPixelRatio(d); this.r.setSize(w, h, false); const W = Math.round(w * d), X = Math.round(h * d);
    for (const t of [this.rt, this.a0, this.a1]) t?.dispose(); const o = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(W, X, { ...o, samples: 4 }); this.a0 = new THREE.WebGLRenderTarget(W, X, { ...o, depthBuffer: false }); this.a1 = new THREE.WebGLRenderTarget(W, X, { ...o, depthBuffer: false });
    this.cam.aspect = w / h; this.dirty = true;
  }
  facade(kind) { kind = { 101: 'white', 102: 'white', PD: 'white', metal: 'white', ceramic: 'white', stoneG: 'gray', stoneD: 'gray', stoneR: 'gray', stoneB: 'beige', wood: 'band', annex: 'beige', poly: 'white' }[kind] || kind; const [c, t] = { white: [0xf1f2ee, 0], gray: [0xc9ccca, 0], warm: [0xd9d3c8, 0], beige: [0xe3d3ae, 0], brick: [0xffffff, 1], band: [0xe9dcc0, 0] }[kind] || [0xf2f1ec, 0]; const m = this.mats.fac; m.color.set(c); m.map = t ? this.brick : this.panelT; m.needsUpdate = true; }
  show(built, plate, facade, at = {}) {
    this.plate = plate; const wd = !!at.world; this.root.position.set(at.x || 0, at.y || 0, at.z || 0); this.root.rotation.y = at.rot || 0;
    this.clear();
    this.facade(facade); const mk = (g, name) => { const G = new THREE.Group(); G.name = name; for (const k in g) { const s = g[k], B = new THREE.BufferGeometry(); B.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); B.setAttribute('normal', new THREE.Float32BufferAttribute(s.n, 3)); B.setAttribute('uv', new THREE.Float32BufferAttribute(s.u, 2)); B.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3)); B.setIndex(s.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(s.i, 1) : new THREE.Uint16BufferAttribute(s.i, 1)); if (!this.mats[k]) console.warn('재질 없음', k); const M = new THREE.Mesh(B, this.mats[k] || this.mats.matte); M.castShadow = !this.mats[k]?.noShadow; M.receiveShadow = true; M.name = k; if (k === 'glass') M.renderOrder = 3; G.add(M); } this.root.add(G); return G; };
    this.arch = mk(built.arch, 'arch'); this.furn = mk(built.furn, 'furn'); this.top = mk(built.top, 'top'); this.doors = built.doors.map(d => { const o = { d, t: 1, G: mk(d.g, 'door') }; o.G.position.set(d.x, d.y || 0, d.z); this.poseDoor(o); return o; });
    for (const m of this.top.children) { m.onBeforeShadow = (a, b, c, sc, g) => { if (sc === this.sky.shadow.camera) g.setDrawRange(0, 0); }; m.onAfterShadow = (a, b, c, sc, g) => g.setDrawRange(0, Infinity); }
    const y = -.29;
    this.ensureGround();
    const bb = plate.bb || [0, 0, plate.w * 100, plate.h * 100], cx = (bb[0] + bb[2]) / 200, cz = (bb[1] + bb[3]) / 200, Rr = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 200 + 2.5; this.ground.scale.setScalar(Rr * 3.2); this.ground.position.set(cx, y, cz); this.ground.visible = !wd;
    this.u.ao.value?.dispose(); const { gw, gh, G, px, pz } = built.grid, T = new THREE.DataTexture(built.ao, gw, gh, THREE.RedFormat); T.magFilter = T.minFilter = THREE.LinearFilter; T.unpackAlignment = 1; T.needsUpdate = true; this.u.ao.value = T; this.u.aoM.value.set(px / 100, pz / 100, 100 / (gw * G), 100 / (gh * G));
    this.root.updateMatrixWorld(); const c = this.root.localToWorld(new THREE.Vector3(cx, 0, cz)); this.pick.visible = false; this.root.add(this.pick); this.root.visible = true;
    if (!at.keep) { this.setWorld(wd); this.fit(c, Rr); }
  }
  ensureGround() { if (!this.ground) { const t = new THREE.CanvasTexture(cv(512, 512, (g) => { const q = g.createRadialGradient(256, 256, 60, 256, 256, 256); q.addColorStop(0, '#fff'); q.addColorStop(.55, '#fff'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); })); this.ground = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ roughness: 1, alphaMap: t, transparent: true })); this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true; this.ground.renderOrder = -1; this.scene.add(this.ground); } }
  // 문: t=1 열림, 0 닫힘
  poseDoor(o) { const t = o.t; if (o.d.vis) o.G.visible = (o.d.vis === 'open') === t > .5; else if (o.d.sl) { const k = t * t * (3 - 2 * t); o.G.position.x = o.d.x + o.d.sl[0] * k; o.G.position.z = o.d.z + o.d.sl[1] * k; } else o.G.rotation.y = o.d.a * t * t * (3 - 2 * t); }
  doorsTo(t) { for (const o of this.doors || []) { o.t = t; o.near = 0; this.poseDoor(o); } this.invalidate(1); }
  doorStep(dt, want) { let mv = false, end = false; for (const o of this.doors || []) { const g = want(o) ? 1 : 0; if (o.t === g) continue; mv = true; o.t = g > o.t ? Math.min(g, o.t + dt * 2.8) : Math.max(g, o.t - dt * 2.8); end ||= o.t === g; this.poseDoor(o); } if (mv) this.invalidate(end); return mv; }
  clear() { for (const o of [...this.root.children]) { if (o === this.pick) continue; o.traverse(x => x.geometry?.dispose()); this.root.remove(o); } }
  setWorld(w) { this.world = w; this.dome.visible = w; this.scene.fog = w ? this.fog || (this.fog = new THREE.Fog(0xdfe6ea, 1300, 6200)) : null; if (this.ground) this.ground.visible = !w; }
  fit(c, R) { // 그림자가 덮는 범위
    this.center.copy(c); this.R = R; this.dist = Math.max(70, R * 1.7); for (const l of [this.sun, this.sky]) { const k = l.shadow.camera; k.left = k.bottom = -R; k.right = k.top = R; k.near = 1; k.far = this.dist + R * 2 + 140; k.updateProjectionMatrix(); l.shadow.normalBias = R > 200 ? .5 : R > 60 ? .16 : .02; l.shadow.bias = R > 60 ? -.0004 : -.0006; l.target.position.copy(c); l.target.updateMatrixWorld(); }
    this.lights(); this.invalidate(1);
  }
  sunDir() { // 서울(북위 37.5°)의 태양 위치. 이 모형의 축은 정북에서 13.9° 돌아 있다(x=동북동, z=남남동)
    const D = [23.4, 0, -23.4][this.season] * Math.PI / 180, L = 37.5 * Math.PI / 180, h = (this.hour - 12.5) * 15 * Math.PI / 180, alt = Math.asin(Math.sin(L) * Math.sin(D) + Math.cos(L) * Math.cos(D) * Math.cos(h)), az = Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(L) - Math.tan(D) * Math.cos(L)); // az: 남쪽 0, 서쪽 +
    const a = Math.max(alt, .05), N = [.2407, -.9706], E = [.9706, .2407], s = -Math.cos(az), w = Math.sin(az); // 북 성분 s, 서 성분 w
    return { v: new THREE.Vector3((N[0] * s - E[0] * w) * Math.cos(a), Math.sin(a), (N[1] * s - E[1] * w) * Math.cos(a)), alt };
  }
  lights() { // 햇빛 끔: 시각과 상관없는 고정 조명 / 켬: 계절·시각의 실제 태양
    const on = this.sunOn, q = this.sunDir(), alt = on ? q.alt : .8, t = Math.min(1, Math.max(0, alt / .6)), day = Math.min(1, Math.max(0, (alt + .02) / .14)), W = this.world, k = this.walk;
    this.sv = on ? q.v : (W && !k ? new THREE.Vector3(-.62, .78, this.sunN ? -.5 : .55) : new THREE.Vector3(-.7, .95, .5)).normalize(); this.day = .4 + .6 * day; const lit = this.lit = 1 - Math.min(1, Math.max(0, (alt - .04) / .22));
    this.sunI = on ? 3.5 * day * (.55 + .45 * t) : k ? .5 : W ? 3 : 1.7; on ? this.sun.color.setRGB(1, .79 + .185 * t, .57 + .34 * t) : this.sun.color.setRGB(1, .975, .94);
    this.skyI = (k ? 1.75 : on ? 1.25 : W ? 1.05 : 1.75) * this.day; this.ambI = (k ? 1.45 : W ? 1.12 : on ? 1.1 : 1.2) * this.day; this.jit = on ? .02 : .16; this.sun.shadow.radius = on ? 1.6 : 4; this.sky.shadow.radius = 5;
    const c = this.skyU, mx = (o, a, b, f) => o.setRGB(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f); mx(c.a.value, [.2, .42, .74], [.09, .1, .22], lit); mx(c.b.value, [.74, .83, .9], [.86, .5, .34], lit * day + lit * (1 - day) * .35); if (lit > .9 && day < .4) mx(c.b.value, [.5, .3, .26], [.1, .11, .2], 1 - day); c.s.value.copy(this.sv); c.g.value = on ? 1 : .25; if (this.fog) this.fog.color.copy(c.b.value);
    if (this.wu) { this.wu.uDay.value = this.day; this.wu.uLit.value = on ? lit : .12; }
    this.scene.background = W ? null : this.night ? new THREE.Color(0x23292b) : new THREE.Color(0xd2d1cc); if (this.ground) this.ground.material.color.set(this.night ? 0x2e3537 : 0xbcbab4);
    this.rest(); this.dirty = true; this.n = 0;
  }
  place(l, d) { l.position.copy(this.center).addScaledVector(d, this.dist || 70); l.updateMatrixWorld(); l.shadow.needsUpdate = true; }
  rest() { // 움직일 때와 멈췄을 때 같은 밝기를 쓴다(확대·축소 때 빛이 튀지 않게)
    const k = this.walk; this.place(this.sun, this.sv); this.sun.intensity = this.sunI; this.sky.color.setRGB(...(k ? [1, .985, .955] : [.9, .95, 1])); this.place(this.sky, new THREE.Vector3(-.28, 1, .34).normalize()); this.sky.intensity = this.skyI;
    this.amb.color.setRGB(...(k ? [1, .985, .96] : [.93, .96, 1])); this.amb.groundColor.setRGB(...(k ? [.9, .88, .84] : [.8, .77, .71])); this.amb.intensity = this.ambI; this.fill.intensity = !k && !this.sunOn && this.sunN ? 1.25 : 0; this.u.k.value = 1; this.resting = true;
  }
  sample(i) { // 멈춘 뒤 누적: 그림자 가장자리만 부드러워지고 밝기는 그대로
    const s = this.jit, q = this.sv.clone(); q.x += (((i * .618) % 1) - .5) * s * 2; q.y += (((i * .414) % 1) - .5) * s; q.z += (((i * .732) % 1) - .5) * s * 2; this.place(this.sun, q.normalize());
    const r = .75 * Math.sqrt((.5 + .7548776 * i) % 1), p = ((.5 + .5698403 * i) % 1) * Math.PI * 2, d = new THREE.Vector3(-.12 + r * Math.cos(p), 1, .15 + r * Math.sin(p)).normalize(); this.place(this.sky, d); this.sky.intensity = this.skyI * .913 / d.y; this.resting = false;
  }
  invalidate(shadow) { this.dirty = true; this.n = 0; if (shadow) this.sun.shadow.needsUpdate = this.sky.shadow.needsUpdate = true; }
  frame(moving) { // true를 돌려주면 다음 프레임이 더 필요하다는 뜻
    this.size(); const r = this.r, q = this.quad;
    if (moving || this.dirty) { if (!this.resting) this.rest(); this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); r.setRenderTarget(this.rt); r.render(this.scene, this.cam); this.n = 0; this.dirty = false; this.still = performance.now(); this.present(0); return true; }
    const mx = this.world ? this.phone ? 20 : 36 : this.max; if (this.n >= mx) return false;
    if (performance.now() - this.still < 260) return true;
    if (this.n === 0) { r.setRenderTarget(this.a1); this.blend.uniforms.a.value = this.rt.texture; this.blend.uniforms.b.value = this.rt.texture; this.blend.uniforms.w.value = 1; q.material = this.blend; r.render(this.qs, this.qc); if (!this.base || this.base.width !== this.rt.width || this.base.height !== this.rt.height) { this.base?.dispose(); this.base = this.a1.clone(); } r.setRenderTarget(this.base); r.render(this.qs, this.qc); }
    const i = this.n, W = this.rt.width, X = this.rt.height; this.sample(i); this.cam.setViewOffset(W, X, ((i * .7549) % 1) - .5, ((i * .5698) % 1) - .5, W, X);
    r.setRenderTarget(this.rt); r.render(this.scene, this.cam);
    const [src, dst] = i % 2 ? [this.a1, this.a0] : [this.a0, this.a1]; this.blend.uniforms.a.value = src.texture; this.blend.uniforms.b.value = this.rt.texture; this.blend.uniforms.w.value = 1 / (i + 1); q.material = this.blend; r.setRenderTarget(dst); r.render(this.qs, this.qc); this.acc = dst; this.n++;
    this.present(Math.min(1, Math.max(0, (this.n - 3) / (this.world && !this.walk ? 12 : 20)))); if (this.n >= mx) this.cam.clearViewOffset(); return this.n < mx;
  }
  present(m) { const u = this.out.uniforms; u.a.value = m > 0 ? this.base.texture : this.rt.texture; u.b.value = m > 0 ? this.acc.texture : this.rt.texture; u.m.value = m * m * (3 - 2 * m); u.e.value = this.walk ? 1.12 : this.world ? .86 : .92; this.quad.material = this.out; this.r.setRenderTarget(null); this.r.render(this.qs, this.qc); this.after?.(); }
  highlight(rects, y0 = 0) { this.pick.position.y = y0; const p = [], ix = []; for (const [x, y, w, h] of rects) { const s = p.length / 3; p.push(x / 100, .035, y / 100, x / 100, .035, (y + h) / 100, (x + w) / 100, .035, (y + h) / 100, (x + w) / 100, .035, y / 100); ix.push(s, s + 1, s + 2, s, s + 2, s + 3); } this.pick.geometry.dispose(); const g = this.pick.geometry = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); this.pick.visible = rects.length > 0; this.invalidate(); }
}

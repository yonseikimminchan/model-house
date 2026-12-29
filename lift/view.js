// 화면 그리기: 움직일 때는 가볍게, 멈추면 빛을 여러 방향에서 누적해 부드러운 그림자를 만든다.
import * as THREE from '../lib/three.module.min.js';
export { THREE };

export class View {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = true;
    this.phone = Math.min(screen.width, screen.height) < 700;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, .1, 600);
    const S = this.phone ? 1536 : 2560, sh = l => { l.castShadow = true; l.shadow.mapSize.set(S, S); l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.autoUpdate = false; this.scene.add(l, l.target); return l; };
    this.sun = sh(new THREE.DirectionalLight(0xffffff, 3)); this.sky = sh(new THREE.DirectionalLight(0xffffff, 1));
    this.amb = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); this.scene.add(this.amb); 
    this.root = new THREE.Group(); this.scene.add(this.root); this.world = false; this.sunOn = false; this.center = new THREE.Vector3();
    this.env();
    const pm = (f, un) => new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false });
    this.blend = pm('varying vec2 v;uniform sampler2D a,b;uniform float w;void main(){gl_FragColor=mix(texture2D(a,v),min(texture2D(b,v),vec4(24.)),w);}', { a: { value: null }, b: { value: null }, w: { value: 1 } });
    this.out = pm(`varying vec2 v;uniform sampler2D a,b;uniform float m,e;
      vec3 tm(vec3 x){x*=e;const float s=.76,d=.15;float k=min(x.r,min(x.g,x.b));float o=k<.08?k-6.25*k*k:.04;x-=o;float p=max(x.r,max(x.g,x.b));if(p<s)return x;float n=1.-s;float q=1.-n*n/(p+n-s);x*=q/p;float g=1.-1./(d*(p-q)+1.);return mix(x,vec3(q),g);}
      void main(){vec3 c=mix(texture2D(a,v).rgb,texture2D(b,v).rgb,m);c=tm(max(c,0.));c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
      float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.09);c=mix(c,c*c*(3.-2.*c),.18);float d=length(v-.5);c*=1.-.16*smoothstep(.42,.86,d);
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=vec4(c,1.);}`, { a: { value: null }, b: { value: null }, m: { value: 0 }, e: { value: 1 } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.out); this.qs = new THREE.Scene(); this.qs.add(this.quad); this.quad.frustumCulled = false; this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.n = 0; this.max = this.phone ? 48 : 72; this.walk = true; this.R = 6; this.dirty = true; this.shadowDirty = true;
  }
  tex(c, sx, sy = sx) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / sx, 1 / sy); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  env() { const s = new THREE.Scene(); s.background = new THREE.Color(.62, .66, .7); const b = (c, i, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); s.add(m); }; b(0xffffff, 3, 0, 9, 0, 14, .2, 14); b(0xfff0dd, 2.4, 9, 3, 3, .2, 5, 9); b(0x8f8a80, .5, 0, -5, 0, 30, .2, 30); const p = new THREE.PMREMGenerator(this.r); this.scene.environment = p.fromScene(s, .035).texture; this.scene.environmentIntensity = .22; p.dispose(); }
  size() {
    const c = this.r.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1, d = Math.min(devicePixelRatio || 1, this.phone ? 2 : 1.75);
    if (w === this.w && h === this.h && d === this.d) return; Object.assign(this, { w, h, d });
    this.r.setPixelRatio(d); this.r.setSize(w, h, false); const W = Math.round(w * d), X = Math.round(h * d);
    for (const t of [this.rt, this.a0, this.a1]) t?.dispose(); const o = { type: THREE.HalfFloatType, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(W, X, { ...o, samples: 4 }); this.a0 = new THREE.WebGLRenderTarget(W, X, { ...o, depthBuffer: false }); this.a1 = new THREE.WebGLRenderTarget(W, X, { ...o, depthBuffer: false });
    this.cam.aspect = w / h; this.dirty = true;
  }
  stage(G, c, R) { // 한 공간을 세운다. 천장은 위에서 내리는 빛을 막지 않게 그림자에서 뺀다
    for (const o of [...this.root.children]) this.root.remove(o); this.root.add(G); G.traverse(m => { if (!m.isMesh || !m.userData.top) return; m.onBeforeShadow = (a, b, k, sc, g) => { if (sc === this.sky.shadow.camera) g.setDrawRange(0, 0); }; m.onAfterShadow = (a, b, k, sc, g) => g.setDrawRange(0, Infinity); }); this.fit(c, R);
  }
  fit(c, R) { // 그림자가 덮는 범위
    this.center.copy(c); this.R = R; this.dist = Math.max(70, R * 1.7); for (const l of [this.sun, this.sky]) { const k = l.shadow.camera; k.left = k.bottom = -R; k.right = k.top = R; k.near = 1; k.far = this.dist + R * 2 + 40; k.updateProjectionMatrix(); l.shadow.normalBias = R > 60 ? .16 : .02; l.shadow.bias = R > 60 ? -.0004 : -.0006; l.target.position.copy(c); l.target.updateMatrixWorld(); }
    this.lights(); this.invalidate(1);
  }
  lights() { // 시각과 상관없는 실내 조명
    this.sv = new THREE.Vector3(-.7, .95, .5).normalize(); this.sunI = .5; this.skyI = 1.75; this.ambI = 1.45; this.jit = .16; this.sun.color.setRGB(1, .975, .94); this.sun.shadow.radius = 4; this.sky.shadow.radius = 5; this.scene.background = new THREE.Color(0x1a1613); this.rest(); this.dirty = true; this.n = 0;
  }
  place(l, d) { l.position.copy(this.center).addScaledVector(d, this.dist || 70); l.updateMatrixWorld(); l.shadow.needsUpdate = true; }
  rest() { // 움직일 때와 멈췄을 때 같은 밝기를 쓴다(확대·축소 때 빛이 튀지 않게)
    const k = this.walk; this.place(this.sun, this.sv); this.sun.intensity = this.sunI; this.sky.color.setRGB(...(k ? [1, .985, .955] : [.9, .95, 1])); this.place(this.sky, new THREE.Vector3(-.28, 1, .34).normalize()); this.sky.intensity = this.skyI;
    this.amb.color.setRGB(...(k ? [1, .985, .96] : [.93, .96, 1])); this.amb.groundColor.setRGB(...(k ? [.9, .88, .84] : [.8, .77, .71])); this.amb.intensity = this.ambI; this.resting = true;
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
  present(m) { const u = this.out.uniforms; u.a.value = m > 0 ? this.base.texture : this.rt.texture; u.b.value = m > 0 ? this.acc.texture : this.rt.texture; u.m.value = m * m * (3 - 2 * m); u.e.value = this.walk ? 1.12 : this.world ? .86 : .92; this.quad.material = this.out; this.r.setRenderTarget(null); this.r.render(this.qs, this.qc); }
}

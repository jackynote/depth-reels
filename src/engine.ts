import { W, H, type Scene, type PhotoScene, type ClipScene } from './config';
export type Meta = { w: number; h: number; dw: number; dh: number; S: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; out vec4 o; const vec2 R=vec2(${W}.,${H}.);`;
// 3D camera: ray-marches the depth map. Convention: the first framebuffer row is the top of the image.
const PHOTO = `${HEAD}
uniform sampler2D I0,I1,I2,Q,M,F0,F1,A0,A1; uniform vec2 size,dsize,C,piv; uniform float S,roll,fq,dof,t,ripple; uniform vec3 cam; uniform bool layer,water;
vec2 uv(vec2 X){ return (X+.5)/size; } float dep(vec2 X){ return texture(Q,(X*dsize.x/size.x+.5)/dsize).r; }
vec2 at(vec2 u,float q){ return C+(u*(1.-cam.z*q)+cam.xy*q+piv)*S; }
void main(){ vec2 a=(gl_FragCoord.xy-.5-R*.5)/R.y; float c=cos(roll),s=sin(roll); vec2 u=vec2(a.x*c-a.y*s,a.x*s+a.y*c)-piv;
 float q=1.,pq=1.,ps=0.; vec2 X=C; const int N=30;
 for(int k=0;k<=N;k++){ q=1.-.96*float(k)/float(N); X=at(u,q); float g=dep(X)-q; if(g>=0.){ if(k>0){ float z=clamp(ps/(ps-g+1e-6),0.,1.); float qq=mix(pq,q,z); for(int r=0;r<2;r++){ X=at(u,qq); float d=dep(X); if(d>=q&&d<=pq) qq=d; } q=qq; } break; } ps=g; pq=q; }
 if(water){ float m=texture(M,uv(X)).r; float yy=X.y/size.y,sc=.25+q,f1=yy*95./sc,f2=X.x/size.x*24./sc;
  X+=ripple*m*sc*vec2(sin(f1-t*3.1+f2*.6)+.6*sin(f1*1.9+t*2.3-f2),.55*(sin(f2*1.3+f1*.5+t*2.7)+.5*sin(f1*1.4-t*3.7+f2))); }
 float co=min(abs(q-fq)*dof,2.); vec2 v=uv(X); vec3 b=texture(I1,v).rgb; vec3 col=co<=1.?mix(texture(I0,v).rgb,b,co):mix(b,texture(I2,v).rgb,co-1.);
 if(layer){ vec2 w=uv(at(u,.72)); float k=min(abs(.72-fq)*dof,1.); float al=mix(texture(A0,w).r,texture(A1,w).r,k); col=mix(col,mix(texture(F0,w).rgb,texture(F1,w).rgb,k),al); }
 o=vec4(col,.25); }`;
const CLIP = `${HEAD}
uniform sampler2D I0; uniform vec2 C; uniform float k,roll; uniform vec2 size;
void main(){ vec2 d=(gl_FragCoord.xy-.5-R*.5)/k; float c=cos(roll),s=sin(roll); vec2 X=C+vec2(c*d.x+s*d.y,-s*d.x+c*d.y); o=vec4(texture(I0,(X+.5)/size).rgb,.25); }`;
const DOWN = `${HEAD} uniform sampler2D T; uniform vec2 px; uniform float th; void main(){ vec2 v=gl_FragCoord.xy*px; vec3 c=vec3(0.); for(int i=0;i<4;i++) c+=texture(T,v+(vec2(i&1,i>>1)-.5)*px*.5).rgb; o=vec4(max(c*.25-th,0.),1.); }`;
const BLUR = `${HEAD} uniform sampler2D T; uniform vec2 px,dir; uniform float sg; void main(){ vec2 v=gl_FragCoord.xy*px; vec3 c=vec3(0.); float w=0.; int n=int(ceil(sg*3.)); for(int i=-n;i<=n;i++){ float g=exp(-float(i*i)/(2.*sg*sg)); c+=texture(T,v+dir*px*float(i)).rgb*g; w+=g; } o=vec4(c/w,1.); }`;
const GRADE = `${HEAD}
uniform sampler2D T,B1,B2; uniform float gain,bloom,sat,con,flash,seed,fade; uniform vec3 sh,hi;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),v=px/R; vec3 c=min(texture(T,v).rgb*gain,1.); vec3 b=texture(B1,v).rgb*1.3+texture(B2,v).rgb*1.6; c=1.-(1.-c)*(1.-min(b*bloom,1.));
 vec2 d=(px-R*.5)/R.y; float l=dot(c,vec3(.299,.587,.114)); c=l+(c-l)*sat; c+=con*(c-.5)*4.*l*(1.-l); c+=sh*(1.-l)*(1.-l)+hi*l*l; c*=1.-.95*(d.x*d.x*1.5+d.y*d.y);
 c+=(h(px+seed*17.)-.5)*.028+flash*vec3(1.,.8,.55); o=vec4(clamp(c*fade,0.,1.),1.); }`;
const PVS = `#version 300 es
in vec4 a; in vec4 b; out vec4 vc; out float vr; void main(){ gl_Position=vec4(a.xy*2.-1.,0.,1.); vr=a.z*2.; gl_PointSize=vr*2.+44.; vc=b; }`;
const PFS = `#version 300 es
precision highp float; in vec4 vc; in float vr; out vec4 o; void main(){ float s=vr*2.+44.; float r=length(gl_PointCoord-.5)*s; float core=smoothstep(vr+1.,vr-1.,r),glow=2.*vr*vr/(98.)*exp(-r*r/98.); o=vec4(vc.rgb*(core+min(glow,.9))*vc.a,1.); }`;

type FBO = { t: WebGLTexture; f: WebGLFramebuffer; w: number; h: number };
export class Engine {
  gl: WebGL2RenderingContext; private pr: Record<string, WebGLProgram> = {}; private tex: Record<string, WebGLTexture> = {}; private fb: Record<string, FBO> = {}; private quad: WebGLBuffer; private pb: WebGLBuffer; private vid?: WebGLTexture;
  constructor(cv: HTMLCanvasElement) {
    const gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false }); if (!gl) throw new Error('This browser does not support WebGL2'); this.gl = gl; gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
    this.quad = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); this.pb = gl.createBuffer()!;
    const mk = (n: string, v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(n + ': ' + gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); this.pr[n] = p; };
    mk('photo', VS, PHOTO); mk('clip', VS, CLIP); mk('down', VS, DOWN); mk('blur', VS, BLUR); mk('grade', VS, GRADE); mk('dots', PVS, PFS);
    const fb = (n: string, w: number, h: number) => { const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); this.params(false); const f = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.fb[n] = { t, f, w, h }; };
    fb('main', W, H); for (const n of ['a', 'a2']) fb(n, W / 4, H / 4); for (const n of ['b', 'b2']) fb(n, W / 16 | 0, H / 16);
  }
  private params(mirror: boolean) { const g = this.gl, w = mirror ? g.MIRRORED_REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w); }
  async image(n: string, url: string) { const g = this.gl; const bmp = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); const t = this.tex[n] = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, bmp); this.params(true); bmp.close(); }
  async depth(url: string, w: number, h: number) { const g = this.gl; const d = new Float32Array(await (await fetch(url)).arrayBuffer()); const t = this.tex.Q = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.R32F, w, h, 0, g.RED, g.FLOAT, d); this.params(false); }
  private use(n: string, to: FBO | null) { const g = this.gl, p = this.pr[n]; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, to ? to.f : null); g.viewport(0, 0, to ? to.w : W, to ? to.h : H); let unit = 0; const L = (k: string) => g.getUniformLocation(p, k); return { f: (k: string, ...v: number[]) => { const l = L(k); v.length === 1 ? g.uniform1f(l, v[0]) : v.length === 2 ? g.uniform2f(l, v[0], v[1]) : g.uniform3f(l, v[0], v[1], v[2]); }, b: (k: string, v: boolean) => g.uniform1i(L(k), +v), t: (k: string, t?: WebGLTexture) => { if (!t) return; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(L(k), unit++); }, go: () => { const a = g.getAttribLocation(p, 'p'); g.bindBuffer(g.ARRAY_BUFFER, this.quad); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3); g.disableVertexAttribArray(a); } }; }
  private photo(s: PhotoScene, m: Meta, t: number) {
    const e = t / s.d, k = e * .75 + .25 * e * e * (3 - 2 * e); const c = s.from.map((a, i) => lerp(a, s.to[i], k)); if (!s.soft) c[2] += -.16 * Math.max(0, 1 - t / .42) ** 3 + (s.end ? 0 : .22 * Math.max(0, 1 - (s.d - t) / .26) ** 2.5);
    const u = this.use('photo', this.fb.main); for (const n of ['I0', 'I1', 'I2', 'Q', 'M', 'F0', 'F1', 'A0', 'A1']) u.t(n, this.tex[n] ?? this.tex.I0);
    u.f('size', m.w, m.h); u.f('dsize', m.dw, m.dh); u.f('C', s.center[0] * m.w, s.center[1] * m.h); u.f('piv', ...s.pivot); u.f('S', m.S); u.f('cam', c[0], c[1], c[2]); u.f('roll', .006 * Math.sin(t * .8 + s.seed)); u.f('fq', s.focus); u.f('dof', s.dof * (1 + (s.soft ? 0 : 1.6) * Math.max(0, 1 - t / .7))); u.f('t', t); u.f('ripple', s.ripple ?? 0); u.b('water', !!s.water); u.b('layer', !!s.foliageLayer); u.go();
  }
  private clip(s: ClipScene, t: number, w: number, h: number) {
    const e = t / s.d, z = lerp(s.z0 ?? 1, s.z1 ?? 1.07, e) + (s.first || s.soft ? 0 : .16 * Math.max(0, 1 - t / .42) ** 3) + (s.soft ? 0 : .28) * Math.max(0, 1 - (s.d - t) / .26) ** 2.5;
    const u = this.use('clip', this.fb.main); u.t('I0', this.vid); u.f('size', w, h); u.f('C', w * ((s.px ?? .5) + (s.pan ?? 0) * (e - .5) * .5), h * .5); u.f('k', H / h * 1.02 * z); u.f('roll', .004 * Math.sin(t * .9 + s.seed)); u.go();
  }
  draw(s: Scene, t: number, m?: Meta, frame?: CanvasImageSource) {
    const g = this.gl, q = this.fb; let vw = 0, vh = 0;
    if (frame) { const im = frame as HTMLImageElement; vw = im.naturalWidth || (frame as HTMLVideoElement).videoWidth || im.width; vh = im.naturalHeight || (frame as HTMLVideoElement).videoHeight || im.height; this.vid ??= g.createTexture()!; g.bindTexture(g.TEXTURE_2D, this.vid); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, frame as TexImageSource); this.params(true); }
    const one = (x: number) => s.kind === 'photo' ? this.photo(s, m!, x) : this.clip(s, x, vw, vh);
    const fast = !s.soft && ((t < .2 && !s.first) || (t > s.d - .2 && !s.end)); g.bindFramebuffer(g.FRAMEBUFFER, q.main.f); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT);
    if (fast) { g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE); for (let j = 0; j < 4; j++) one(t + j / 30 / 4 * .9); g.disable(g.BLEND); } else one(t);
    if (s.particles) this.dots(s.particles, t);
    let u = this.use('down', q.a); u.t('T', q.main.t); u.f('px', 4 / W, 4 / H); u.f('th', 150 / 255); u.go(); u = this.use('down', q.b); u.t('T', q.a.t); u.f('px', 1 / q.b.w, 1 / q.b.h); u.f('th', 0); u.go();
    for (const [a, b, sg] of [['a', 'a2', 7], ['b', 'b2', 6.5]] as const) for (const [x, y, d] of [[a, b, [1, 0]], [b, a, [0, 1]]] as const) { u = this.use('blur', q[y]); u.t('T', q[x].t); u.f('px', 1 / q[x].w, 1 / q[x].h); u.f('dir', d[0], d[1]); u.f('sg', sg); u.go(); }
    const L = s.look, fk = .5 * Math.sin(t * 17) + .3 * Math.sin(t * 29 + 1) + .2 * Math.sin(t * 43), em = s.particles === 'embers', gl = s.particles === 'glow'; const sm = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    u = this.use('grade', null); u.t('T', q.main.t); u.t('B1', q.a.t); u.t('B2', q.b.t); u.f('gain', (L.gain ?? 1) + (em ? .05 * fk : 0)); u.f('bloom', (L.bloom ?? .3) * (1 + (em ? .35 * fk : gl ? .12 * Math.sin(t * 3.1) : 0))); u.f('sat', L.sat); u.f('con', L.con ?? .13); u.f('sh', ...L.shadows); u.f('hi', ...L.highlights); u.f('flash', s.first || s.soft ? 0 : .34 * Math.max(0, 1 - t / .3) ** 2); u.f('seed', Math.round(t * 30) % 251 + s.seed); u.f('fade', 1); u.go(); g.finish();
  }
  private dots(kind: 'embers' | 'glow' | 'dust', t: number) {
    const g = this.gl, d: number[] = []; let n = 0; const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; const mod = (x: number) => x - Math.floor(x);
    for (let i = 0; i < 90; i++) { const a = [0, 1, 2, 3, 4, 5].map(k => rnd(i + 1, k + 1)); let x, y, r, al, c; if (kind === 'embers') { const u = mod(t / (1.6 + a[3]) + a[0]); x = .36 + (a[1] - .5) * .12 + u * (a[4] - .35) * .75; y = .3 + (a[5] - .6) * .08 + u * (a[2] - .35) * .45 + u * u * .1; r = 1 + 1.8 * a[3]; al = (1 - u) * Math.min(1, u * 8) * .95; c = [1, .43, .08]; } else { const q = .25 + .75 * a[2], G = kind === 'glow'; x = mod(a[0] + (.02 + .03 * a[3]) * t + .02 * Math.sin(t * .9 + a[4] * 9)); y = mod(a[1] - (.03 + .03 * a[5]) * t * (G ? 1 : .5)); r = .8 + (G ? 2.3 : 1.8) * q * a[3]; al = (.35 + .5 * Math.sin(t * 2 + a[4] * 20)) * .75 * (.4 + .6 * q); c = G ? [1, .59, .27] : [1, .84, .59]; } if (al > 0) { d.push(x, y, r, 0, c[0], c[1], c[2], al); n++; } }
    const p = this.pr.dots; g.useProgram(p); g.bindFramebuffer(g.FRAMEBUFFER, this.fb.main.f); g.viewport(0, 0, W, H); g.bindBuffer(g.ARRAY_BUFFER, this.pb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.DYNAMIC_DRAW); const A = ['a', 'b'].map(k => g.getAttribLocation(p, k)); A.forEach((l, i) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 4, g.FLOAT, false, 32, i * 16); }); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.drawArrays(g.POINTS, 0, n); g.disable(g.BLEND); A.forEach(l => g.disableVertexAttribArray(l));
  }
  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}

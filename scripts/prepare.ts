// npm run assets -- <project> [folder with source photos/clips, default assets/<project>]   → depth maps, layers and trimmed clips in public/assets/<project>
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import sharp from 'sharp'; import * as ort from 'onnxruntime-node';
import { FPS, type ClipScene, type PhotoScene } from '../src/config'; import { MAX_SECONDS, toScenes } from '../src/schema'; import { die, loadProject, requireProject } from './project';
const args = process.argv.slice(2), KEEP = args.includes('--keep'), [ID = '', FROM] = args.filter(x => x !== '--keep'); // --keep: do not delete media of earlier settings
requireProject(ID, 'Usage: npm run assets -- <project> [source folder]');
const { scenes, music } = await loadProject(ID), SCENES = toScenes(scenes);
const SRC = FROM ?? `assets/${ID}`, OUT = `public/assets/${ID}`, MODEL = 'models/depth_anything_v2_vits.onnx', URL_ = 'https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vits.onnx';
if (!fs.existsSync(SRC)) die(`Source folder not found: ${SRC}`);
const names = fs.readdirSync(SRC), nfc = (x: string) => x.normalize('NFC'), lookup = (id: string) => id ? names.find(x => nfc(x) === nfc(id)) ?? names.find(x => nfc(x).includes(nfc(id))) : undefined, find = (id: string) => path.join(SRC, lookup(id)!);
type F = Float32Array<ArrayBufferLike>; const smooth = (x: number) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
function resize(a: F, w: number, h: number, W: number, H: number): F { const o = new Float32Array(W * H); for (let y = 0; y < H; y++) { const v = Math.min(h - 1.001, Math.max(0, (y + .5) * h / H - .5)), j = v | 0, b = v - j; for (let x = 0; x < W; x++) { const u = Math.min(w - 1.001, Math.max(0, (x + .5) * w / W - .5)), i = u | 0, c = u - i, p = j * w + i; o[y * W + x] = (a[p] * (1 - c) + a[p + 1] * c) * (1 - b) + (a[p + w] * (1 - c) + a[p + w + 1] * c) * b; } } return o; }
function box(a: F, w: number, h: number, r: number): F { const t = new Float32Array(w * h), o = new Float32Array(w * h); for (let y = 0; y < h; y++) { let s = 0; const g = (x: number) => a[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = -r; x <= r; x++) s += g(x); for (let x = 0; x < w; x++) { t[y * w + x] = s / (2 * r + 1); s += g(x + r + 1) - g(x - r); } } for (let x = 0; x < w; x++) { let s = 0; const g = (y: number) => t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = -r; y <= r; y++) s += g(y); for (let y = 0; y < h; y++) { o[y * w + x] = s / (2 * r + 1); s += g(y + r + 1) - g(y - r); } } return o; }
const blur = (a: F, w: number, h: number, sg: number): F => { const r = Math.max(1, Math.round((Math.sqrt(4 * sg * sg + 1) - 1) / 2)); return box(box(box(a, w, h, r), w, h, r), w, h, r); };
function dilate(a: F, w: number, h: number, r: number): F { const t = new Float32Array(w * h), o = new Float32Array(w * h); const run = (src: F, dst: F, n: number, m: number, sn: number, sm: number) => { for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { let v = 0; for (let k = Math.max(0, i - r); k <= Math.min(n - 1, i + r); k++) v = Math.max(v, src[j * sm + k * sn]); dst[j * sm + i * sn] = v; } }; run(a, t, w, h, 1, w); run(t, o, h, w, w, 1); return o; }
function guided(I: F, p: F, w: number, h: number, r: number, eps: number): F { const B = (x: F) => box(x, w, h, r), mul = (a: F, b: F) => a.map((v, i) => v * b[i]) as F; const mI = B(I), mp = B(p), cII = B(mul(I, I)), cIp = B(mul(I, p)); const a = new Float32Array(w * h), b = new Float32Array(w * h); for (let i = 0; i < a.length; i++) { a[i] = (cIp[i] - mI[i] * mp[i]) / (cII[i] - mI[i] * mI[i] + eps); b[i] = mp[i] - a[i] * mI[i]; } const A = B(a), C = B(b); return I.map((v, i) => Math.min(1, Math.max(0, A[i] * v + C[i]))) as F; }
/** Fills masked areas with a pull-push pyramid (a light inpainting substitute) */
function fill(rgb: F[], hole: F, w: number, h: number): F[] { if (w < 3 || h < 3) return rgb; const W = Math.ceil(w / 2), H = Math.ceil(h / 2), c = rgb.map(() => new Float32Array(W * H)), k = new Float32Array(W * H); let miss = false; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const X = 2 * x + a, Y = 2 * y + b; if (X < w && Y < h && !hole[Y * w + X]) { n++; rgb.forEach((q, i) => c[i][y * W + x] += q[Y * w + X]); } } if (n) c.forEach(q => q[y * W + x] /= n); else { k[y * W + x] = 1; miss = true; } } const f = miss ? fill(c, k, W, H) : c; return rgb.map((q, i) => { const up = resize(f[i], W, H, w, h); return q.map((v, j) => hole[j] ? up[j] : v) as F; }); }
const png1 = (a: F, w: number, h: number) => sharp(Uint8Array.from(a, v => Math.min(1, Math.max(0, v)) * 255 + .5), { raw: { width: w, height: h, channels: 1 } }).png();

/** sharp cannot decode the HEIC photos phones take, ffmpeg can (and turns them upright) */
function readPhoto(f: string): string | Buffer {
  if (!/\.hei[cf]$/i.test(f)) return f;
  const png = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', f, '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', '-'], { maxBuffer: 1 << 30 });
  if (png.readUInt32BE(16) <= 512 && png.readUInt32BE(20) <= 512) throw new Error('this ffmpeg cannot read HEIC photos. Update to FFmpeg 7.1 or newer, or convert the photo to JPG');
  return png;
}
async function photo(s: PhotoScene, net?: ort.InferenceSession) {
  const dir = path.join(OUT, s.id); fs.mkdirSync(dir, { recursive: true }); const base = sharp(await sharp(readPhoto(find(s.src))).rotate().removeAlpha().toBuffer()), md = await base.metadata(), W0 = md.width!, H0 = md.height!;
  // 1. depth
  const g = 900 / Math.min(W0, H0), dw = Math.floor(W0 * g), dh = Math.floor(H0 * g); let sharpD: F = new Float32Array(dw * dh).fill(.5), dep = sharpD; // without the model: one flat plane
  if (net) { const N = 518, raw = await base.clone().resize(N, N, { fit: 'fill' }).raw().toBuffer(), x = new Float32Array(3 * N * N), mean = [.485, .456, .406], std = [.229, .224, .225]; for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) x[c * N * N + i] = (raw[i * 3 + c] / 255 - mean[c]) / std[c];
  const out = await net.run({ [net.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, N, N]) }); let d = out[net.outputNames[0]].data as F; let lo = Infinity, hi = -Infinity; for (const v of d) { lo = Math.min(lo, v); hi = Math.max(hi, v); } d = d.map(v => (v - lo) / (hi - lo)) as F;
  const gray = Float32Array.from(await base.clone().resize(dw, dh, { fit: 'fill' }).toColourspace('b-w').raw().toBuffer(), v => v / 255); sharpD = guided(gray, resize(d, N, N, dw, dh), dw, dh, 10, 1e-4); dep = blur(dilate(sharpD, dw, dh, 2), dw, dh, 1.1); }
  // 2. source image + two blur levels for depth of field
  let S = (W0 / H0 >= 9 / 16 ? H0 : W0 * 16 / 9) / s.zoom; const k = Math.min(1, 1920 * 1.3 / S), w = Math.round(W0 * k), h = Math.round(H0 * k); S *= k; let img = base.clone().resize(w, h); if (s.denoise) img = sharp(await img.toBuffer()).median(3); let buf = await img.raw().toBuffer(); const R = { raw: { width: w, height: h, channels: 3 as const } }; const J = { quality: 95, chromaSubsampling: '4:4:4' };
  if (s.foliageLayer) { // split foreground foliage into its own layer, then fill the background
    const n = w * h, reg = blur(dilate(resize(sharpD, dw, dh, w, h).map(v => +(v > .3)) as F, w, h, 20), w, h, 6), blue = blur(Float32Array.from({ length: n }, (_, i) => buf[i * 3 + 2]), w, h, .8), a0 = new Float32Array(n); for (let i = 0; i < n; i++) a0[i] = (1 - smooth((blue[i] - 105) / 85)) * reg[i];
    const lab = new Uint8Array(n), keep = new Float32Array(n), st: number[] = []; for (let i = 0; i < n; i++) if (a0[i] > .12 && !lab[i]) { const comp = [i]; st.push(i); lab[i] = 1; while (st.length) { const p = st.pop()!, X = p % w; for (const q of [X ? p - 1 : -1, X < w - 1 ? p + 1 : -1, p - w, p + w]) if (q >= 0 && q < n && !lab[q] && a0[q] > .12) { lab[q] = 1; st.push(q); comp.push(q); } } if (comp.length > 6000) for (const q of comp) keep[q] = 1; }
    const kp = blur(dilate(keep, w, h, 3), w, h, 1.5), al = a0.map((v, i) => v * kp[i]) as F; await sharp(buf, R).jpeg(J).toFile(`${dir}/f0.jpg`); await sharp(buf, R).blur(3.2).jpeg(J).toFile(`${dir}/f1.jpg`); await png1(al, w, h).toFile(`${dir}/a0.png`); await png1(blur(al, w, h, 3.2), w, h).toFile(`${dir}/a1.png`);
    const w4 = w >> 2, h4 = h >> 2, hole = dilate(resize(blur(a0, w, h, 1.5), w, h, w4, h4).map(v => +(v > .03)) as F, w4, h4, 4), sm = await sharp(buf, R).resize(w4, h4, { fit: 'fill' }).raw().toBuffer(), ch = fill([0, 1, 2].map(c => Float32Array.from({ length: w4 * h4 }, (_, i) => sm[i * 3 + c])), hole, w4, h4).map(c => blur(resize(c, w4, h4, w, h), w, h, 5)), mm = blur(dilate(a0.map(v => +(v > .02)) as F, w, h, 10), w, h, 3); const o = Buffer.alloc(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) o[i * 3 + c] = buf[i * 3 + c] * (1 - mm[i]) + ch[c][i] * mm[i]; buf = o; dep = blur(dep.map(v => Math.min(v, .2)) as F, dw, dh, 14);
  } else if (s.depthBlur) dep = blur(dep, dw, dh, s.depthBlur);
  await sharp(buf, R).jpeg(J).toFile(`${dir}/i0.jpg`); await sharp(buf, R).blur(3.2).jpeg(J).toFile(`${dir}/i1.jpg`); await sharp(buf, R).blur(8.5).jpeg(J).toFile(`${dir}/i2.jpg`);
  fs.writeFileSync(`${dir}/depth.f32`, Buffer.from(Float32Array.from(dep, v => .04 + .96 * Math.min(1, Math.max(0, v)) ** .85).buffer)); if (s.water) await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${dw}" height="${dh}"><rect width="100%" height="100%"/><polygon fill="#fff" points="${s.water.map(([a, b]) => `${a * dw},${b * dh}`).join(' ')}"/></svg>`)).blur(11).png().toFile(`${dir}/mask.png`);
  fs.writeFileSync(`${dir}/meta.json`, JSON.stringify({ w, h, dw, dh, S }));
}
/** Size as displayed: phones store upright clips sideways with a rotation flag, which ffmpeg applies when decoding */
function clipSize(f: string): [number, number] {
  const v = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:stream_side_data=rotation', '-of', 'json', f]).toString()).streams[0];
  const turn = (v.side_data_list ?? []).find((x: { rotation?: number }) => x.rotation !== undefined)?.rotation ?? 0; return Math.abs(turn) % 180 === 90 ? [v.height, v.width] : [v.width, v.height];
}
function clip(s: ClipScene) {
  const f = find(s.src), [w, h] = clipSize(f), cw = Math.floor(Math.min(w, h * 9 / 16) / 2) * 2, x = Math.round(Math.max(0, Math.min(w - cw, (s.cx ?? .5) * w - cw / 2))), n = MAX_SECONDS * FPS + 4, tmp = `${OUT}/${s.id}.part.mp4`;
  // play every source frame at 30 fps to avoid judder; a short clip holds its last frame
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(s.start), '-i', f, '-an', '-vf', `crop=${cw}:${h}:${x}:0,scale=1188:2112:flags=lanczos${s.sharpen ? `,unsharp=5:5:${s.sharpen}` : ''},setpts=N/${FPS}/TB,tpad=stop_mode=clone:stop=${n}`, '-r', String(FPS), '-frames:v', String(n), '-c:v', 'libx264', '-crf', '12', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', tmp]);
  const made = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', tmp]).toString().trim(); if (!parseInt(made)) { fs.rmSync(tmp); throw new Error(`startAt ${s.start} is past the end of the clip`); }
  fs.renameSync(tmp, `${OUT}/${s.id}.mp4`);
}

const t0 = Date.now(), problems: string[] = []; fs.mkdirSync(OUT, { recursive: true });
if (!music && !fs.existsSync('public/music.wav')) { console.log('Creating the default soundtrack…'); await import('./music'); }
const sources = [...new Map(SCENES.map(s => [s.id, s])).values()], missing = [...new Set([...SCENES.map(s => s.src), ...(music ? [music] : [])].filter(x => !lookup(x)))];
if (missing.length) problems.push(`Missing in ${SRC}: ${missing.map(x => x || '(a scene without a file name)').join(', ')}`);
if (music && lookup(music)) fs.copyFileSync(find(music), path.join(OUT, music));
// skip media that is already prepared with these settings and newer than its source
const done = (s: (typeof SCENES)[number]) => `${OUT}/${s.id}${s.kind === 'clip' ? '.mp4' : '/meta.json'}`;
const todo = sources.filter(s => lookup(s.src) && !(fs.existsSync(done(s)) && fs.statSync(done(s)).mtimeMs >= fs.statSync(find(s.src)).mtimeMs)).sort((a, b) => a.kind.localeCompare(b.kind));
let net: ort.InferenceSession | undefined;
for (const s of todo) {
  const t = Date.now();
  if (s.kind === 'photo' && !s.flat && !net) { // only photos with the 3D effect need the depth model
    fs.mkdirSync('models', { recursive: true });
    if (!fs.existsSync(MODEL)) { console.log('Downloading depth model (~99 MB)…'); const r = await fetch(URL_); if (!r.ok) throw new Error('Model download failed: ' + r.status); fs.writeFileSync(`${MODEL}.part`, Buffer.from(await r.arrayBuffer())); fs.renameSync(`${MODEL}.part`, MODEL); }
    net = await ort.InferenceSession.create(MODEL);
  }
  try { if (s.kind === 'photo') await photo(s, s.flat ? undefined : net); else clip(s); console.log(`Ready: ${s.src} (${Date.now() - t} ms)`); } catch (e) { problems.push(`${s.src}: ${(e as Error).message}`); }
}
if (!KEEP) { const used = new Set([...sources.flatMap(s => [s.id, `${s.id}.mp4`]), music]); for (const x of fs.readdirSync(OUT)) if (!used.has(x)) fs.rmSync(path.join(OUT, x), { recursive: true }); }
if (problems.length) die(problems.join('\n'));
console.log(`Media ready (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

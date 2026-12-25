import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AbsoluteFill, Audio, OffthreadVideo, Sequence, cancelRender, continueRender, delayRender, getRemotionEnvironment, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from 'remotion';
import { FPS, H, W, type Ending, type Scene } from './config';
import { frames, toScenes, type Project } from './schema';
import { Engine, type Meta } from './engine';
const ss = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

const SceneCanvas: React.FC<{ s: Scene; dir: string }> = ({ s, dir }) => {
  const f = useCurrentFrame(), host = useRef<HTMLDivElement>(null), en = useRef<Engine>(undefined), meta = useRef<Meta>(undefined); const [ready, setReady] = useState(false);
  const [boot] = useState(() => delayRender(`loading ${s.id}`)); const wait = useRef<{ f: number; h: number }>(undefined), last = useRef<CanvasImageSource>(undefined);
  // The studio hides scenes instead of unmounting them, then runs this again when they return.
  // A disposed canvas can never draw again, so every run gets a new one.
  useEffect(() => { let dead = false; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.style.position = 'absolute'; host.current!.append(cv); let e: Engine | undefined; (async () => {
    e = new Engine(cv);
    if (s.kind === 'photo') { const u = (x: string) => staticFile(`${dir}/${s.id}/${x}`); const m: Meta = await (await fetch(u('meta.json'))).json(); meta.current = m; const im: [string, string][] = [['I0', 'i0.jpg'], ['I1', 'i1.jpg'], ['I2', 'i2.jpg']]; if (s.water) im.push(['M', 'mask.png']); if (s.foliageLayer) im.push(['F0', 'f0.jpg'], ['F1', 'f1.jpg'], ['A0', 'a0.png'], ['A1', 'a1.png']); await Promise.all([e.depth(u('depth.f32'), m.dw, m.dh), ...im.map(([n, x]) => e!.image(n, u(x)))]); }
    if (!dead) { en.current = e; setReady(true); } })().catch(x => { if (!dead) cancelRender(x); }); return () => { dead = true; en.current = undefined; setReady(false); e?.dispose(); cv.remove(); }; }, []); // <Media> remounts this when the media changes
  useLayoutEffect(() => { if (s.kind === 'photo' && ready && en.current) { en.current.draw(s, f / FPS, meta.current); continueRender(boot); } }, [f, ready, s, boot]);
  useLayoutEffect(() => { if (s.kind !== 'clip' || !ready) return; const h = delayRender(`frame ${s.id} ${f}`); wait.current = { f, h }; if (last.current && getRemotionEnvironment().isStudio) en.current?.draw(s, f / FPS, undefined, last.current); return () => continueRender(h); }, [f, ready, s]);
  const onFrame = useCallback((im: CanvasImageSource) => { last.current = im; en.current?.draw(s, f / FPS, undefined, im); if (wait.current) continueRender(wait.current.h); continueRender(boot); }, [f, s, boot]);
  return <AbsoluteFill>{s.kind === 'clip' && ready ? <OffthreadVideo muted src={staticFile(`${dir}/${s.id}.mp4`)} onVideoFrame={onFrame} style={{ opacity: 0, position: 'absolute' }} /> : null}<div ref={host} /></AbsoluteFill>;
};

/** Shows the scene once its media is prepared. The studio waits for it; a render stops with a clear error. */
const Media: React.FC<{ s: Scene; dir: string }> = ({ s, dir }) => {
  const url = staticFile(`${dir}/${s.id}${s.kind === 'clip' ? '.mp4' : '/meta.json'}`), [ready, setReady] = useState(''), [missing, setMissing] = useState(false), [h] = useState(() => delayRender(`checking ${s.src}`));
  useEffect(() => { let timer: ReturnType<typeof setTimeout>, dead = false; const check = async () => {
    const ok = await fetch(url, { method: 'HEAD', cache: 'no-store' }).then(r => r.ok, () => false); if (dead) return;
    if (ok) { setMissing(false); setReady(url); } else if (getRemotionEnvironment().isStudio) { setMissing(true); timer = setTimeout(check, 1500); } else cancelRender(new Error(`"${s.src}" is not prepared. Run: npm run assets -- ${dir.split('/')[1]}`));
  }; check(); return () => { dead = true; clearTimeout(timer); }; }, [url, s.src, dir]);
  useEffect(() => { if (ready === url || missing) continueRender(h); }, [ready, url, missing, h]);
  if (ready === url) return <SceneCanvas key={url} s={s} dir={dir} />;
  return missing ? <AbsoluteFill style={{ background: '#1c2230', color: '#fff6e6', fontFamily: 'Montserrat', fontSize: 40, lineHeight: 1.5, alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 90 }}><div style={{ fontSize: 56, fontWeight: 600 }}>Đang chờ media / Waiting for media</div><div style={{ margin: '30px 0', wordBreak: 'break-word' }}>{s.src || '(chưa có tên file / no file name)'}</div><div style={{ opacity: .7 }}>File cần nằm trong {dir}/<br />The file belongs in {dir}/</div></AbsoluteFill> : null;
};

const Text: React.FC<{ txt: string; y: number; size: number; font: 'Lora' | 'Montserrat'; weight?: number; sp: number; t: number; t0: number; st: number; dy: number; alpha: number }> = ({ txt, y, size, font, weight = 600, sp, t, t0, st, dy, alpha }) =>
  <div style={{ position: 'absolute', top: y - size * (font === 'Lora' ? .867 : .8585), width: W, textAlign: 'center', fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1, color: '#fff6e6', whiteSpace: 'pre', textShadow: '0 0 26px rgba(0,0,0,.6),0 0 13px rgba(0,0,0,.3)', marginLeft: sp / 2 }}>
    {[...txt.normalize('NFC')].map((c, i) => { const k = ss(0, .7, t - t0 - i * st); return <span key={i} style={{ display: 'inline-block', marginRight: sp, opacity: k * alpha, transform: `translateY(${(1 - k) * dy}px)` }}>{c}</span>; })}</div>;
const Line: React.FC<{ y: number; k: number; alpha: number }> = ({ y, k, alpha }) => <div style={{ position: 'absolute', top: y, left: W / 2 - 110 * k, width: 220 * k, height: 3, background: '#fff6e6', opacity: .85 * alpha }} />;

const Titles: React.FC<{ s: Scene; ending?: Ending }> = ({ s, ending }) => { const t = useCurrentFrame() / FPS;
  if (s.end && ending) return <AbsoluteFill><Text txt={ending.kicker} y={262} size={33} font="Montserrat" sp={3} t={t} t0={1.2} st={.016} dy={10} alpha={1} />{ending.lines.map((l, i) => <Text key={l} txt={l} y={405 + 135 * i} size={124} font="Lora" sp={3} t={t} t0={1.5 + .4 * i} st={.05} dy={24} alpha={1} />)}<Line y={584} k={ss(2.4, 3.1, t)} alpha={1} /><Text txt={ending.bye} y={652} size={38} weight={500} font="Montserrat" sp={1.5} t={t} t0={2.7} st={.02} dy={10} alpha={1} /></AbsoluteFill>;
  if (!s.title) return null; const y = s.title.y ?? 440, z = s.title.size ?? 124, al = 1 - ss(s.d - .42, s.d - .12, t);
  return <AbsoluteFill><Text txt={s.title.small.toUpperCase()} y={y - z * 1.27} size={34} font="Montserrat" sp={6} t={t} t0={.3} st={.012} dy={10} alpha={al} /><Text txt={s.title.big} y={y} size={z} font="Lora" sp={4} t={t} t0={.4} st={.035} dy={24} alpha={al} /><Line y={y + 44} k={ss(.8, 1.4, t)} alpha={al} /></AbsoluteFill>; };
/** Length of the soft dissolve in seconds. The earlier scene keeps playing below the new one. */
const DISSOLVE = .8;
const Dissolve: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) => { const t = useCurrentFrame() / FPS; return <AbsoluteFill style={{ opacity: on ? ss(0, DISSOLVE, t) : 1 }}>{children}</AbsoluteFill>; };
const Fade: React.FC<{ s: Scene }> = ({ s }) => { const t = useCurrentFrame() / FPS; const k = s.first ? 1 - ss(0, .8, t) : s.end ? ss(s.d - 1, s.d - .08, t) : 0; return k > 0 ? <AbsoluteFill style={{ background: '#000', opacity: k }} /> : null; };

export const calculateMetadata: CalculateMetadataFunction<Project> = ({ props }) => ({ durationInFrames: Math.max(1, props.scenes.reduce((n, s) => n + frames({ d: s.seconds }), 0)) });
export const Film: React.FC<Project> = p => {
  const dir = `assets/${useVideoConfig().id}`, scenes = useMemo(() => toScenes(p.scenes, p.transition), [p.scenes, p.transition]);
  const [h] = useState(() => delayRender('fonts')); useEffect(() => { Promise.all([['Lora', 'lora.ttf', '400 700'], ['Montserrat', 'montserrat.ttf', '100 900']].map(async ([n, u, weight]) => { const f = new FontFace(n, `url(${staticFile(u)})`, { weight }); document.fonts.add(await f.load()); })).then(() => continueRender(h)).catch(cancelRender); }, [h]);
  let at = 0; return <AbsoluteFill style={{ background: '#000' }}><Audio src={staticFile(p.music ? `${dir}/${p.music}` : 'music.wav')} volume={p.musicVolume} />{scenes.map((s, i) => { const from = at; at += frames(s); return <Sequence key={i} from={from} durationInFrames={frames(s) + (s.soft && !s.end ? Math.round(DISSOLVE * FPS) : 0)} name={s.src}><Dissolve on={!!s.soft && !s.first}><Media s={s} dir={dir} /></Dissolve><Titles s={s} ending={p.ending} /><Fade s={s} /></Sequence>; })}</AbsoluteFill>;
};

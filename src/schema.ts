// The settings shown in the studio panel, and how they map to the engine.
import { z } from 'zod';
import { FPS, type Look, type Scene } from './config';

/** Longest scene. Clips are always prepared at this length, so `seconds` can change without preparing again. */
export const MAX_SECONDS = 10;

// Descriptions appear next to each field (Vietnamese / English). Defaults fill in a scene added with "+".
const num = (min: number, max: number, step: number, def: number, text: string) => z.number().min(min).max(max).multipleOf(step).describe(text).default(def).describe(text);
const str = (def: string, text: string) => z.string().describe(text).default(def).describe(text);
const bool = (text: string) => z.boolean().describe(text).default(false).describe(text);
const tint = (r: number, g: number, b: number, text: string) => z.object({ r: num(-.3, .3, .005, r, 'Đỏ / Red'), g: num(-.3, .3, .005, g, 'Lục / Green'), b: num(-.3, .3, .005, b, 'Lam / Blue') }).describe(text);
const position = (text: string, x: number, y: number, forward: number) => z.object({
  x: num(-.1, .1, .005, x, 'Ngang / Sideways'), y: num(-.1, .1, .005, y, 'Dọc / Vertical'),
  forward: num(0, .4, .005, forward, 'Tiến vào, nên ≤ 0.3 / Forward, best ≤ 0.3'),
}).describe(text);

const start = { file: str('', 'Tên file trong assets/<project>/ / File name in assets/<project>/'), seconds: num(.1, MAX_SECONDS, .1, 3.2, 'Thời lượng cảnh, 1.6 hoặc 3.2 khớp nhịp nhạc / Scene length; 1.6 or 3.2 fits the beat') };
const text = {
  title: str('', 'Chữ lớn, để trống nếu không cần / Large text, empty for none'),
  subtitle: str('', 'Chữ nhỏ phía trên / Small text above it'),
  titleSize: num(40, 240, 1, 124, 'Cỡ chữ lớn / Large text size'),
  titleY: num(200, 1800, 5, 440, 'Vị trí chữ: 440 trên, 1450 dưới / Text position: 440 top, 1450 bottom'),
};
const style = {
  look: z.object({
    brightness: num(.2, 3, .01, 1, 'Độ sáng / Brightness'),
    contrast: num(0, 1, .01, .13, 'Tương phản / Contrast'),
    saturation: num(0, 2, .01, 1.1, 'Độ rực màu / Color intensity'),
    warmth: num(-1, 1, .05, 0, 'Lạnh (-1) đến ấm (1) / Cool (-1) to warm (1)'),
    glow: num(0, 1, .01, .3, 'Quầng sáng / Glow'),
    shadowTint: tint(0, .005, .03, 'Ám màu vùng tối / Tint of dark areas'),
    highlightTint: tint(.045, .015, -.02, 'Ám màu vùng sáng / Tint of bright areas'),
  }).describe('Màu sắc / Color'),
  particles: z.enum(['none', 'embers', 'glow', 'dust']).describe('Hạt bay: không, tàn lửa, đốm sáng, bụi / Floating particles').default('none').describe('Hạt bay: không, tàn lửa, đốm sáng, bụi / Floating particles'),
  seed: num(0, 9999, 1, 1, 'Số ngẫu nhiên cho rung nhẹ và hạt phim / Random number for sway and film grain'),
};

const clip = z.object({
  type: z.literal('clip'), ...start,
  startAt: num(0, 36000, .1, 0, 'Bắt đầu lấy từ giây thứ mấy của clip / Second of the clip to start from'),
  cropX: num(0, 1, .005, .5, 'Phần giữ lại của clip ngang: 0 trái, 1 phải / Part of a wide clip to keep: 0 left, 1 right'),
  sharpen: num(0, 1.5, .1, 0, 'Làm nét / Sharpen'),
  ...text,
  zoomStart: num(1, 2, .01, 1, 'Độ phóng đầu cảnh / Zoom at the start'),
  zoomEnd: num(1, 2, .01, 1.07, 'Độ phóng cuối cảnh / Zoom at the end'),
  panX: num(0, 1, .01, .5, 'Tâm khung hình theo chiều ngang / Horizontal center'),
  drift: num(-.2, .2, .01, 0, 'Trôi ngang trong cảnh / Sideways drift'),
  ...style,
}).describe('Video / Clip');

const photo = z.object({
  type: z.literal('photo'), ...start,
  centerX: num(0, 1, .005, .5, 'Tâm ảnh theo chiều ngang / Horizontal center of the photo'),
  centerY: num(0, 1, .005, .5, 'Tâm ảnh theo chiều dọc / Vertical center of the photo'),
  zoom: num(1, 2, .01, 1.06, 'Phóng ảnh / Zoom'),
  depth: bool('Hiệu ứng 3D theo chiều sâu, lần đầu tải model ~99 MB / 3D depth effect, downloads a ~99 MB model once'),
  ...text,
  cameraFrom: position('Vị trí máy quay đầu cảnh / Camera position at the start', -.045, .02, 0),
  cameraTo: position('Vị trí máy quay cuối cảnh / Camera position at the end', .045, -.01, .25),
  pivot: z.object({ x: num(-.5, .5, .01, 0, 'Ngang / Horizontal'), y: num(-.5, .5, .01, 0, 'Dọc / Vertical') }).describe('Điểm máy quay xoay quanh / Point the camera turns around'),
  focus: num(0, 1, .01, .25, 'Lấy nét: 0 xa, 1 gần / Focus: 0 far, 1 near'),
  blur: num(0, 2, .05, .6, 'Độ mờ ngoài vùng nét, cần bật depth / Blur outside the focus, needs depth'),
  denoise: bool('Khử nhiễu ảnh tối / Clean up a noisy photo'),
  foliage: bool('Tách tán lá tối trên nền trời xanh, cần bật depth / Dark leaves against a blue sky, needs depth'),
  depthSmoothing: num(0, 30, 1, 0, 'Làm mịn chiều sâu nếu viền bị méo / Smooth the depth if edges bend'),
  waterline: num(0, 1, .01, 1, 'Mặt nước từ đây xuống đáy, 1 là không có / Water from here down, 1 for none'),
  ripple: num(0, 10, .1, 3, 'Độ gợn sóng / Ripple strength'),
  ...style,
}).describe('Ảnh / Photo');

export const schema = z.object({
  scenes: z.array(z.discriminatedUnion('type', [clip, photo])).describe('Các cảnh theo thứ tự / Scenes in order'),
  ending: z.object({
    kicker: str('', 'Dòng nhỏ / Small line'),
    lines: z.array(z.string()).describe('Chữ lớn / Large lines'),
    bye: str('', 'Lời chào / Goodbye line'),
  }).describe('Chữ ở cảnh cuối / Text over the last scene'),
  transition: z.enum(['punch', 'soft']).describe('Chuyển cảnh: punch nhanh mạnh, soft mờ chồng chậm rãi / Scene changes: punch is fast, soft is a slow dissolve').default('punch').describe('Chuyển cảnh: punch nhanh mạnh, soft mờ chồng chậm rãi / Scene changes: punch is fast, soft is a slow dissolve'),
  music: str('', 'File nhạc trong assets/<project>/, để trống dùng nhạc mặc định / Music file in assets/<project>/, empty for the default'),
  musicVolume: num(0, 1, .05, 1, 'Âm lượng nhạc / Music volume'),
});
export type Project = z.infer<typeof schema>;
type Settings = Project['scenes'][number];

/** Name of the prepared media. It changes with every setting that needs preparing again. */
export function mediaKey(s: Settings): string {
  const v = s.type === 'clip' ? [s.file, s.startAt, s.cropX, s.sharpen] : [s.file, s.zoom, s.depth, s.denoise, s.foliage, s.depthSmoothing, s.waterline];
  let h = 2166136261; for (const c of JSON.stringify(v)) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return `${s.file.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'scene'}-${(h >>> 0).toString(16)}`;
}

const rgb = (c: { r: number; g: number; b: number }) => [c.r, c.g, c.b] as [number, number, number];
export const toScenes = (scenes: Settings[], transition: Project['transition'] = 'punch'): Scene[] => scenes.map((s, i) => {
  const l = s.look, hi = rgb(l.highlightTint), w = l.warmth;
  const look: Look = { sat: l.saturation, con: l.contrast, gain: l.brightness, bloom: l.glow, shadows: rgb(l.shadowTint), highlights: [hi[0] + .3 * w, hi[1] + .06 * w, hi[2] - .25 * w] };
  const common = {
    id: mediaKey(s), src: s.file, d: s.seconds, seed: s.seed, look, first: i === 0, end: i > 0 && i === scenes.length - 1, soft: transition === 'soft',
    title: s.title || s.subtitle ? { big: s.title, small: s.subtitle, size: s.titleSize, y: s.titleY } : undefined,
    particles: s.particles === 'none' ? undefined : s.particles,
  };
  if (s.type === 'clip') return { ...common, kind: 'clip', start: s.startAt, cx: s.cropX, sharpen: s.sharpen, z0: s.zoomStart, z1: s.zoomEnd, px: s.panX, pan: s.drift };
  const y = s.waterline, at = (p: { x: number; y: number; forward: number }) => [p.x, p.y, p.forward] as [number, number, number];
  return {
    ...common, kind: 'photo', center: [s.centerX, s.centerY], zoom: s.zoom, from: at(s.cameraFrom), to: at(s.cameraTo), pivot: [s.pivot.x, s.pivot.y], focus: s.focus, dof: s.depth ? s.blur : 0, flat: !s.depth,
    denoise: s.denoise, foliageLayer: s.depth && s.foliage, depthBlur: s.depthSmoothing, water: y < 1 ? [[0, y], [1, y], [1, 1], [0, 1]] : undefined, ripple: y < 1 ? s.ripple : 0,
  };
});
export const frames = (s: { d: number }) => Math.max(1, Math.round(s.d * FPS));

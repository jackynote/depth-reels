// The whole film script lives here: scenes, titles, camera moves and color.
export const W = 1080, H = 1920, FPS = 30;
type V2 = [number, number]; export type V3 = [number, number, number];
type Look = { sat: number; con?: number; gain?: number; bloom?: number; shadows: V3; highlights: V3 };
type Title = { big: string; small: string; size?: number; y?: number };
type Common = { id: string; d: number; title?: Title; look: Look; first?: boolean; end?: boolean; particles?: 'embers' | 'glow' | 'dust' };
export type PhotoScene = Common & {
  kind: 'photo'; src: string; seed: number; center: V2; zoom: number;
  from: V3; to: V3; pivot: V2; focus: number; dof: number;
  water?: V2[]; ripple?: number; depthBlur?: number; foliageLayer?: boolean; denoise?: boolean;
};
export type ClipScene = Common & {
  kind: 'clip'; src: string; seed: number; start: number; cx?: number; z0?: number; z1?: number; pan?: number; px?: number; sharpen?: number;
};
export type Scene = PhotoScene | ClipScene;

// colors: [R, G, B]
const look = (o: Partial<Look> = {}): Look => ({ sat: 1.1, shadows: [0, .005, .03], highlights: [.045, .015, -.02], ...o });
const clip = (o: Omit<ClipScene, 'kind'>): ClipScene => ({ kind: 'clip', ...o });
const photo = (o: Omit<PhotoScene, 'kind'>): PhotoScene => ({ kind: 'photo', ...o });

export const SCENES: Scene[] = [
  clip({ id: 'beach', src: '19957788', seed: 101, d: 3.2, start: 31, cx: .475, first: true, sharpen: .5, look: look({ sat: 1.18, gain: 1.05 }), title: { big: 'ĐÀ NẴNG', small: 'Bình minh biển Mỹ Khê', size: 158 } }),
  photo({ id: 'linhung', src: 'eVIBhAasONo', seed: 2, d: 3.2, center: [.5, .5], zoom: 1.07, from: [-.045, .03, 0], to: [.05, -.02, .3], pivot: [.05, -.05], focus: .18, dof: .8, foliageLayer: true, look: look({ sat: 1.05, shadows: [0, .01, .03], highlights: [.06, .02, -.03] }), title: { big: 'Chùa Linh Ứng', small: 'Bán đảo Sơn Trà', y: 1450 } }),
  clip({ id: 'moto', src: '15693483', seed: 102, d: 1.6, start: 6, cx: .56, sharpen: .5, pan: .03, look: look({ bloom: .45, gain: 1.25 }) }),
  clip({ id: 'aerial', src: '18069356', seed: 103, d: 1.6, start: 14, cx: .47, z1: 1.1, look: look({ bloom: .55, gain: 1.35 }) }),
  photo({ id: 'dragon', src: 'l6QYsDtPmxY', seed: 3, d: 3.2, center: [.355, .5], zoom: 1.07, from: [-.05, .02, 0], to: [.035, -.01, .27], pivot: [0, -.12], focus: .2, dof: .55, denoise: true, particles: 'embers', look: look({ sat: 1.12, bloom: .5, shadows: [0, 0, .03], highlights: [.05, .02, 0] }), title: { big: 'Cầu Rồng', small: 'Phun lửa bên sông Hàn' } }),
  clip({ id: 'gold', src: '19135704', seed: 104, d: 1.6, start: .6, cx: .63, sharpen: .5, look: look({ sat: 1.25, con: .35, gain: 1.06 }) }),
  photo({ id: 'hand', src: 'pXiXeosLOAk', seed: 4, d: 3.2, center: [.52, .5], zoom: 1.06, from: [.05, .05, 0], to: [-.045, -.01, .3], pivot: [.02, .05], focus: .25, dof: .7, look: look({ highlights: [.055, .02, -.02] }), title: { big: 'Cầu Vàng', small: 'Bà Nà Hills' } }),
  clip({ id: 'hat', src: '16157360', seed: 105, d: 1.6, start: .1, sharpen: .4, px: .63, z0: 1.36, z1: 1.42, look: look({ sat: 1.12, con: .3 }) }),
  clip({ id: 'boats', src: '12690265', seed: 106, d: 3.2, start: 2, cx: .42, pan: -.05, look: look({ sat: 1.2, con: .3 }), title: { big: 'HỘI AN', small: 'Phố cổ bên sông Hoài', size: 158 } }),
  clip({ id: 'cyclo', src: '15815833', seed: 107, d: 1.6, start: .2, cx: .33, look: look({ gain: 1.18, sat: 1.18 }) }),
  photo({ id: 'street', src: '-OYTuLwzoiY', seed: 7, d: 3.2, center: [.52, .5], zoom: 1.06, from: [-.05, .02, 0], to: [.045, -.01, .31], pivot: [.02, .03], focus: .28, dof: .9, particles: 'dust', look: look({ shadows: [0, .005, .035], highlights: [.07, .025, -.03] }), title: { big: 'Nắng phố cổ', small: 'Đạp xe qua giàn hoa giấy' } }),
  clip({ id: 'basket', src: '13333181', seed: 108, d: 3.2, start: 20.5, sharpen: .2, look: look({ sat: 1.2, con: .3, gain: 1.05 }), title: { big: 'Rừng dừa nước', small: 'Chòng chành thúng chai', size: 112 } }),
  clip({ id: 'lantern', src: '17703046', seed: 109, d: 1.6, start: 1, z0: 1.08, z1: 1, look: look({ bloom: .5, gain: 1.25 }) }),
  clip({ id: 'canal', src: '12737212', seed: 110, d: 3.2, start: 12.5, look: look({ bloom: .45, gain: 1.2 }), title: { big: 'Lên đèn', small: 'Khi phố cổ vào đêm' } }),
  photo({ id: 'ending', src: '1H-PD9S4WWc', seed: 10, d: 6.4, center: [.48, .375], zoom: 1.05, from: [-.035, .05, 0], to: [.035, 0, .24], pivot: [0, 0], focus: .2, dof: .35, denoise: true, water: [[0, .6], [1, .6], [1, 1], [0, 1]], ripple: 3.2, end: true, particles: 'glow', look: look({ bloom: .5, shadows: [.02, .01, .05], highlights: [.03, .01, 0] }) }),
];
export const ENDING = { kicker: 'MỘT HÀNH TRÌNH, HAI MIỀN ÁNH SÁNG', lines: ['Đà Nẵng', 'Hội An'], bye: 'Hẹn gặp bạn ở miền Trung' };
export const frames = (s: Scene) => Math.round(s.d * FPS);
export const TOTAL = SCENES.reduce((n, s) => n + frames(s), 0);

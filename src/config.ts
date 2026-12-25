// Video format and the scene types the engine draws. Film scripts live in projects/<name>/config.tsx.
export const W = 1080, H = 1920, FPS = 30;
type V2 = [number, number]; export type V3 = [number, number, number];
// colors: [R, G, B]
export type Look = { sat: number; con?: number; gain?: number; bloom?: number; shadows: V3; highlights: V3 };
type Title = { big: string; small: string; size?: number; y?: number };
type Common = { id: string; d: number; title?: Title; look: Look; first?: boolean; end?: boolean; soft?: boolean; particles?: 'embers' | 'glow' | 'dust' };
export type PhotoScene = Common & {
  kind: 'photo'; src: string; seed: number; center: V2; zoom: number;
  from: V3; to: V3; pivot: V2; focus: number; dof: number;
  water?: V2[]; ripple?: number; depthBlur?: number; foliageLayer?: boolean; denoise?: boolean; flat?: boolean;
};
export type ClipScene = Common & {
  kind: 'clip'; src: string; seed: number; start: number; cx?: number; z0?: number; z1?: number; pan?: number; px?: number; sharpen?: number;
};
export type Scene = PhotoScene | ClipScene;
export type Ending = { kicker: string; lines: string[]; bye: string };

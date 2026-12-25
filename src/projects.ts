// Every projects/<name>/config.tsx registers its own composition.
import type { FC } from 'react';
type Context = { keys(): string[]; (key: string): { default: FC } };
const ctx = (import.meta as unknown as { webpackContext(dir: string, o: { recursive: boolean; regExp: RegExp }): Context }).webpackContext('../projects', { recursive: true, regExp: /^\.\/[^/]+\/config\.tsx$/ });
export const PROJECTS = ctx.keys().sort().map(k => ({ name: k.split('/')[1], Project: ctx(k).default }));

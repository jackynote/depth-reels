// Shared by the scripts: finding, reading and writing projects.
import fs from 'node:fs';
import type { ReactElement } from 'react';
import { schema, type Project } from '../src/schema';

export const die = (m: string): never => { console.error(m); process.exit(1); };
export const configFile = (id: string) => `projects/${id}/config.tsx`;
export const listProjects = () => fs.readdirSync('projects').filter(id => fs.existsSync(configFile(id)));
export function requireProject(id: string, usage: string) {
  if (!listProjects().includes(id)) die(`${id ? `Project not found: ${id}` : usage}\nProjects: ${listProjects().join(', ')}\nTo create one: npm run new -- <project>`);
}
export async function loadProject(id: string): Promise<Project> {
  const element = (await import(`../${configFile(id)}`)).default() as ReactElement<{ id: string; defaultProps: unknown }>;
  if (element.props.id !== id) die(`${configFile(id)}: change id="${element.props.id}" to id="${id}"`);
  const r = schema.safeParse(element.props.defaultProps);
  if (!r.success) die(`${configFile(id)} has invalid settings:\n${r.error.issues.map(i => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
  return r.data!;
}

const literal = (v: unknown, pad: string): string => {
  if (typeof v === 'string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
  if (v === null || typeof v !== 'object') return String(v);
  const inner = `${pad}  `, items = Array.isArray(v) ? v.map(x => literal(x, inner)) : Object.entries(v).map(([k, x]) => `${k}: ${literal(x, inner)}`), [a, b] = Array.isArray(v) ? '[]' : '{}';
  const line = Array.isArray(v) ? `[${items.join(', ')}]` : `{ ${items.join(', ')} }`;
  return line.length < 90 && !line.includes('\n') ? line : `${a}\n${items.map(x => `${inner}${x},`).join('\n')}\n${pad}${b}`;
};
export const projectSource = (id: string, p: Project) => `// Edit this video in the studio: npm run studio -- ${id}
// The studio saves your changes here, so keep plain values only (no variables or function calls).
import React from 'react';
import { Composition } from 'remotion';
import { Film, calculateMetadata } from '../../src/Film';
import { schema } from '../../src/schema';

export default () => <Composition
  id="${id}"
  component={Film}
  schema={schema}
  calculateMetadata={calculateMetadata}
  width={1080}
  height={1920}
  fps={30}
  defaultProps={${literal(p, '  ')}}
/>;
`;

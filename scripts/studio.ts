// npm run studio               → every project
// npm run studio -- <project>  → only that project, in a studio of its own; its media is prepared again when needed
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { requireProject } from './project';

const args = process.argv.slice(2), id = args[0] && !args[0].startsWith('-') ? args.shift()! : '';
if (id) requireProject(id, '');

const require = createRequire(import.meta.url), cli = path.join(path.dirname(require.resolve('@remotion/cli/package.json')), 'remotion-cli.js');
// remotion.config.ts reads STUDIO_PROJECT. --force-new: do not reuse a studio that shows other projects
const studio = spawn(process.execPath, [cli, 'studio', 'src/index.tsx', ...(id ? ['--force-new'] : []), ...args], { stdio: 'inherit', env: { ...process.env, STUDIO_PROJECT: id } });

let preparing: ChildProcess | undefined;
if (id) {
  let again = false, timer: NodeJS.Timeout;
  const prepare = () => {
    if (preparing) { again = true; return; }
    preparing = spawn(process.execPath, [...process.execArgv, 'scripts/prepare.ts', id, '--keep'], { stdio: 'inherit' });
    preparing.on('exit', () => { preparing = undefined; if (again) { again = false; prepare(); } });
  };
  fs.mkdirSync(`assets/${id}`, { recursive: true });
  for (const dir of [`projects/${id}`, `assets/${id}`]) fs.watch(dir, () => { clearTimeout(timer); timer = setTimeout(prepare, 700); });
  prepare();
}
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) process.on(s, () => { preparing?.kill(s); studio.kill(s); });
studio.on('exit', code => { preparing?.kill(); process.exit(code ?? 0); });

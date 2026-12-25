// npm run new -- <project>   → writes projects/<project>/config.tsx with one scene per file in assets/<project>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { schema } from '../src/schema';
import { configFile, die, projectSource } from './project';

const id = process.argv[2] ?? '';
if (!/^[a-zA-Z0-9-]+$/.test(id)) die('Usage: npm run new -- <project>\nUse only letters, digits and hyphens in the name, e.g. da-lat-ep01');
const media = `assets/${id}`, file = configFile(id);
if (fs.existsSync(file)) die(`${file} already exists`);

fs.mkdirSync(media, { recursive: true });
const PHOTO = /\.(jpe?g|png|webp|avif|tiff?|hei[cf])$/i, CLIP = /\.(mp4|mov|m4v|webm|mkv)$/i;
const all = fs.readdirSync(media).filter(x => !x.startsWith('.')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
const files = all.filter(x => PHOTO.test(x) || CLIP.test(x)), skipped = all.filter(x => !files.includes(x));
if (skipped.length) console.log(`Skipped (not a supported photo or clip): ${skipped.join(', ')}`);
if (!files.length) { console.log(`Put your photos and clips in ${media}/, then run this command again.`); process.exit(0); }

/** Scene length in seconds: one bar of the soundtrack (3.2), half a bar, or whatever a very short clip has */
function clipLength(name: string): number {
  const out = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=avg_frame_rate:format=duration', '-of', 'json', path.join(media, name)]).toString();
  const j = JSON.parse(out), [a, b] = String(j.streams[0].avg_frame_rate).split('/').map(Number);
  const s = Number(j.format.duration) * (a / b) / 30; // every source frame plays at 30 fps
  return s >= 3.2 ? 3.2 : s >= 1.6 ? 1.6 : Math.max(.1, Math.floor(s * 10) / 10);
}

// the schema fills in every other setting
const scenes = files.map((name, i) => {
  const head = { file: name, seed: i + 1, ...(i ? {} : { title: id, subtitle: 'Episode title' }) };
  if (CLIP.test(name)) return { type: 'clip', ...head, seconds: clipLength(name) };
  const x = i % 2 ? .045 : -.045; // alternate the camera direction
  return { type: 'photo', ...head, cameraFrom: { x }, cameraTo: { x: -x }, pivot: {} };
}).map((s, i, all) => ({ ...s, ...(i && i === all.length - 1 ? { seconds: 4.8 } : {}), /* time to read the ending */ look: { shadowTint: {}, highlightTint: {} } }));

fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, projectSource(id, schema.parse({ scenes, ending: { kicker: 'THANKS FOR WATCHING', lines: ['See you'], bye: 'in the next episode' } })));
console.log(`Created ${file} with ${files.length} scenes.\nNext: npm run studio -- ${id}`);

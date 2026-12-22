# depth-reels

[Tiếng Việt](README.vi.md)

Turn real photos and footage into cinematic vertical (9:16) videos, in TypeScript. You bring the material (travel, food, real estate, products, events); this repo handles the camera moves, color, titles and cutting. Photos get a real 3D camera move driven by a depth map; clips are trimmed, regraded and cut to the beat. Built with [Remotion](https://www.remotion.dev) and WebGL2.

> **No footage, just an idea or a script?** Use the sister project [script-reels](https://github.com/jackynote/script-reels), which draws narrated videos entirely in code.

<p align="center"><a href="docs/demo.mp4?raw=true"><img src="docs/preview.webp" width="300" alt="Preview of the sample film"></a></p>

[Download the full demo with sound (MP4, 42 s, 9 MB)](docs/demo.mp4?raw=true), rendered with this repo and compressed to 720p.

The included sample is a 41.6-second travel film about Đà Nẵng and Hội An, Vietnam (15 scenes, 1080×1920, 30 fps).

## Requirements

- Node.js 20 or newer
- FFmpeg, including `ffprobe` (macOS: `brew install ffmpeg`)

## Quick start

1. Download the photos and clips listed under [Sample media](#sample-media) into one folder.
2. Run:

```bash
npm install
npm run assets -- ~/Downloads   # depth maps, layers, trimmed clips
npm run music                   # writes public/music.wav
npm run studio                  # preview and tweak
npm run render                  # writes out/film.mp4
```

The first `assets` run downloads the depth model (~99 MB) from GitHub. `render` uses the GPU (`--gl=angle`); on a machine without one, change it to `--gl=swangle` in `package.json`.

## Make your own film

Edit `src/config.ts`: scene order, durations, titles, camera moves and color.

- `src` is any part of the source file name, such as an Unsplash or Pexels ID.
- `from` / `to` are camera positions `[sideways, vertical, forward]`. Keep `forward` at 0.3 or below, or object edges start to stretch.
- `foliageLayer` only suits dark leaves against a blue sky.
- The soundtrack is fixed at 41.6 s and 75 BPM (3.2 s per bar). For another length, edit `scripts/music.ts` or replace `public/music.wav`.

## How it works

| File | Role |
|---|---|
| `src/config.ts` | Film script |
| `src/engine.ts` | WebGL shaders: 3D camera, depth of field, bloom, color grade |
| `src/Film.tsx` | Scene assembly, titles, transitions |
| `scripts/prepare.ts` | Depth estimation (Depth Anything V2 Small), foliage layering, clip trimming |
| `scripts/music.ts` | Synthesized soundtrack |

## Sample media

Source files are not included; download them from the original pages. The "File ID" is what `src/config.ts` looks for in the file name.

| Scene | File ID | Source |
|---|---|---|
| beach | 19957788 | [Pexels](https://www.pexels.com/video/bi-n-m-khe-da-n-ng-19957788/) |
| linhung | eVIBhAasONo | [Unsplash](https://unsplash.com/photos/eVIBhAasONo) |
| moto | 15693483 | [Pexels](https://www.pexels.com/video/a-group-of-people-riding-motorcycles-on-the-bridge-at-night-15693483/) |
| aerial | 18069356 | [Pexels](https://www.pexels.com/video/kham-pha-v-d-p-k-di-u-c-a-c-u-r-ng-cung-pixepay-18069356/) |
| dragon | l6QYsDtPmxY | [Unsplash](https://unsplash.com/photos/l6QYsDtPmxY) |
| gold | 19135704 | [Pexels](https://www.pexels.com/video/golden-bridge-19135704/) |
| hand | pXiXeosLOAk | [Unsplash](https://unsplash.com/photos/pXiXeosLOAk) |
| hat | 16157360 | [Pexels](https://www.pexels.com/video/woman-in-traditional-hat-on-golden-bridge-38061652/) |
| boats | 12690265 | [Pexels](https://www.pexels.com/video/crowd-of-people-on-a-bridge-and-in-boats-during-an-asian-festival-12690265/) |
| cyclo | 15815833 | [Pexels](https://www.pexels.com/video/people-walking-down-a-street-with-rickshaws-and-bicycles-15815833/) |
| street | -OYTuLwzoiY | [Unsplash](https://unsplash.com/photos/-OYTuLwzoiY) |
| basket | 13333181 | [Pexels](https://www.pexels.com/video/traditional-basket-boat-ride-in-vietnamese-river-31214041/) |
| lantern | 17703046 | [Pexels](https://www.pexels.com/video/vibrant-asian-night-market-lanterns-41305486/) |
| canal | 12737212 | [Pexels](https://www.pexels.com/video/canal-in-city-at-night-12737212/) |
| ending | 1H-PD9S4WWc | [Unsplash](https://unsplash.com/photos/1H-PD9S4WWc) |

Some Pexels downloads carry a different ID from their page. If `assets` cannot find a file, use the ID in your file name.

## Third-party licenses

- Photos and clips: Unsplash License and Pexels License. Check both before redistributing originals.
- Remotion has its own license; companies may need a paid one. See [remotion.dev/license](https://www.remotion.dev/license).
- Lora and Montserrat fonts: SIL Open Font License 1.1.

## License

The code is released under the [MIT License](LICENSE). The third-party items above keep their own licenses.

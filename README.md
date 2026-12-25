# depth-reels

[Tiếng Việt](README.vi.md)

Turn real photos and footage into cinematic vertical (9:16) videos, in TypeScript. You bring the material (travel, food, real estate, products, events); this repo handles the camera moves, color, titles and cutting. Photos get a real 3D camera move driven by a depth map; clips are trimmed, regraded and cut to the beat. Built with [Remotion](https://www.remotion.dev) and WebGL2.

> **No footage, just an idea or a script?** Use the sister project [script-reels](https://github.com/jackynote/script-reels), which draws narrated videos entirely in code.

<p align="center"><a href="docs/demo.mp4?raw=true"><img src="docs/preview.webp" width="300" alt="Preview of the sample film"></a></p>

[Download the full demo with sound (MP4, 42 s, 9 MB)](docs/demo.mp4?raw=true), rendered with this repo and compressed to 720p.

The included sample is a 41.6-second travel film about Đà Nẵng and Hội An, Vietnam (15 scenes, 1080×1920, 30 fps).

## Requirements

- Node.js 20 or newer
- FFmpeg, including `ffprobe` (macOS: `brew install ffmpeg`). HEIC photos from phones need FFmpeg 7.1 or newer

## Quick start

1. Download the photos and clips listed under [Sample media](#sample-media) into `assets/da-nang-sample/`.
2. Run:

```bash
npm install
npm run assets -- da-nang-sample   # depth maps, layers, trimmed clips
npm run music                      # writes public/music.wav
npm run studio                     # preview and tweak
npm run render -- da-nang-sample   # writes out/da-nang-sample.mp4
```

To read the media from another folder, add it at the end: `npm run assets -- da-nang-sample ~/Downloads`. The sample's photos use the 3D effect, so the first run downloads the depth model (~99 MB) from GitHub. `render` uses the GPU (`--gl=angle`); on a machine without one, change it to `--gl=swangle` in `package.json`.

## Make your own film

Each video is a project with its own script, media and output. For a series, give the episodes a common prefix, such as `da-lat-ep01` and `da-lat-ep02`.

### 1. Create a project

Put your photos and clips in `assets/da-lat-ep01/`. Scenes follow the file name order, so names like `01-road.mp4`, `02-market.jpg` help. Then run:

```bash
npm run new -- da-lat-ep01      # writes projects/da-lat-ep01/config.tsx, one scene per file
```

Use only letters, digits and hyphens in the name.

### 2. Edit in the studio, no code needed

```bash
npm run studio -- da-lat-ep01
```

The browser opens with the preview in the middle and the settings on the right, under **Default Props**. The studio prepares the media for you; a scene shows "Waiting for media" until it is ready.

| To | Do this in the panel |
|---|---|
| Change a title | Type in `title` and `subtitle` |
| Make a scene longer or shorter | Change `seconds` (1.6 and 3.2 fit the beat) |
| Start later in a clip | Change `startAt` |
| Make it brighter, warmer, more vivid | Change `look`: `brightness`, `warmth`, `saturation` |
| Give a photo the 3D effect | Tick `depth`. The first time, this downloads a ~99 MB model from GitHub; without it, photos pan and zoom flat |
| Change the camera move of a photo | Change `cameraFrom` and `cameraTo` |
| Dissolve slowly between scenes | Set `transition` to `soft` |
| Add or remove a scene | Click **+** below the scenes, or **×** next to one |
| Use your own music | Put the file in `assets/da-lat-ep01/` and type its name in `music` |

Drag a blue number, or click it and type. The ⓘ next to each setting explains it. Every change is saved to the project file, and Cmd+Z (Ctrl+Z) undoes it. To reorder scenes, move their blocks in `projects/da-lat-ep01/config.tsx`.

`npm run studio` without a name lists every project. In that mode, run `npm run assets -- <name>` yourself after changing `file`, `startAt`, `cropX`, `sharpen`, a photo's `zoom`, `depth`, `denoise`, `foliage`, `depthSmoothing`, `waterline` or `music`.

### 3. Export

```bash
npm run render -- da-lat-ep01   # writes out/da-lat-ep01.mp4
```

### Share a project

Git ignores `assets/` and every project except the sample, so your own videos stay on your computer. To commit a script, add a `!/projects/<name>/` line to `.gitignore`. Media files are never committed.

### Config notes

- `file` can be any part of the source file name, such as an Unsplash or Pexels ID.
- In `cameraFrom` / `cameraTo`, keep `forward` at 0.3 or below, or object edges start to stretch.
- `foliage` only suits dark leaves against a blue sky.
- The file holds plain values only. With variables or function calls in it, the studio can no longer save.
- The soundtrack is fixed at 41.6 s and 75 BPM (3.2 s per bar). For another length, edit `scripts/music.ts` or replace `public/music.wav`. For a track of its own, put the file in `assets/<name>/` and type its name in `music`.

## How it works

| File | Role |
|---|---|
| `projects/<name>/config.tsx` | Film script |
| `src/schema.ts` | Settings shown in the studio panel |
| `src/config.ts` | Video format and engine types |
| `src/projects.ts` | Finds the projects |
| `src/engine.ts` | WebGL shaders: 3D camera, depth of field, bloom, color grade |
| `src/Film.tsx` | Scene assembly, titles, transitions |
| `scripts/new.ts` | Creates a project from a media folder |
| `scripts/studio.ts` | Opens the studio and prepares media as you edit |
| `scripts/prepare.ts` | Depth estimation (Depth Anything V2 Small), foliage layering, clip trimming |
| `scripts/music.ts` | Synthesized soundtrack |

## Sample media

Source files are not included; download them from the original pages. The "File ID" is what the sample config looks for in the file name.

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

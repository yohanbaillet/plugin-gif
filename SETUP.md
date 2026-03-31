# GIF Recorder — Logitech Plugin Setup Guide

## Prerequisites

1. **Logi Options+** (v1.97 or later) installed and running
2. **Node.js** (v18 or later) — https://nodejs.org
3. **Logi Plugin Tool** CLI:
   ```
   npm install -g @logitech/plugin-toolkit
   ```

---

## Install & Build

```bash
# From the GifRecorder folder:
npm install
npm run build
```

---

## Link to Logi Plugin Service (for development)

```bash
npm run link
```

This tells the Logi Plugin Service to load your plugin from the local `dist/` folder.
You should see "GIF Recorder" appear in the Logi Options+ action picker.

To unlink when done:
```bash
npm run unlink
```

---

## Assign to a Button

1. Open **Logi Options+** (or Loupedeck)
2. Navigate to your device's button layout
3. Find **GIF Recorder → Record GIF** in the action picker
4. Drag it onto any button

---

## Using the Plugin

| Press | What Happens |
|-------|-------------|
| 1st press | Screen recording starts (capturing at 8 fps) |
| 2nd press | Recording stops → GIF is encoded → saved to `~/Pictures/GifRecorder/` → copied to clipboard → folder opens |

---

## Output Settings (in `src/recorder/ScreenRecorder.ts`)

| Setting | Default | Description |
|---------|---------|-------------|
| `fps` | 8 | Frames per second (lower = smaller file) |
| `maxWidth` | 1280 | Max GIF width in pixels |
| `quality` | 10 | 1 = best quality, 30 = smallest file |
| `outputDir` | `~/Pictures/GifRecorder/` | Where GIFs are saved |

---

## Package for Distribution

Once ready to share on the Logitech Marketplace:
```bash
npm run build:pack
```
This produces `GifRecorder.lplug4` which you can submit at:
https://marketplace.logi.com/contribute

---

## Troubleshooting

- **Plugin not showing in Options+** — make sure `npm run link` ran successfully and Logi Options+ is open
- **Recording captures blank frames** — ensure the app has screen recording permissions (macOS: System Settings → Privacy → Screen Recording)
- **Clipboard paste not working** — GIF clipboard support varies by app; try pasting into Slack, Discord, or Finder/Explorer
- **Large file sizes** — reduce `fps` or `maxWidth` in `ScreenRecorder.ts`

---

## Project Structure

```
GifRecorder/
├── metadata/
│   └── LoupedeckPackage.yaml   ← Plugin manifest
├── src/
│   ├── index.ts                ← Entry point, registers actions
│   ├── actions/
│   │   └── RecordAction.ts     ← Button toggle logic
│   └── recorder/
│       └── ScreenRecorder.ts   ← Screenshot capture + GIF encoding
├── package.json
├── tsconfig.json
└── SETUP.md                    ← You are here
```

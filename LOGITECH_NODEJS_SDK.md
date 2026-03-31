# Logitech Actions SDK — Node.js Plugin Reference

> Complete reference for building Logitech device plugins with the Node.js SDK.
> Source: https://logitech.github.io/actions-sdk-docs/
> Last updated: March 2026

---

## Table of Contents

1. [Overview](#1-overview)
2. [Supported Devices](#2-supported-devices)
3. [Plugin Package Structure](#3-plugin-package-structure)
4. [Plugin Manifest (LoupedeckPackage.yaml)](#4-plugin-manifest-loupedeckpackageyaml)
5. [SDK Classes & API](#5-sdk-classes--api)
6. [Action Types](#6-action-types)
7. [Project Setup & Tooling](#7-project-setup--tooling)
8. [Development Workflow](#8-development-workflow)
9. [Packaging & Distribution](#9-packaging--distribution)
10. [Advanced Features](#10-advanced-features)
11. [Marketplace Guidelines](#11-marketplace-guidelines)
12. [Known Limitations (Alpha)](#12-known-limitations-alpha)

---

## 1. Overview

The **Logi Actions SDK** lets developers build plugins that extend Logitech device functionality. Plugins are loaded and managed by the **Logi Plugin Service (LPS)**, a background process bundled with **Logi Options+** and **Loupedeck** desktop apps.

Each Node.js plugin runs as a **separate Node.js process** and communicates with LPS via **IPC (Inter-Process Communication)**. The `@logitech/plugin-toolkit` handles all IPC automatically.

The SDK is currently in **alpha**, Windows-only. macOS support is planned.

**Minimum requirements:**
- Logi Options+ v1.97+ or Loupedeck v6.2.4+
- Plugin API version: 6.2.3+
- Node.js v18+

---

## 2. Supported Devices

| Device | Type |
|--------|------|
| MX Creative Console (Keypad + Dialpad) | Touch buttons + dials |
| Actions Ring | Virtual on-screen controller (MX devices) |
| Loupedeck CT | Touch screen + rotary encoders + buttons + wheel |
| Loupedeck Live | LCD touch buttons + rotary dials |
| Loupedeck Live S | LCD touch buttons + dials (streamlined) |
| Loupedeck+ | Analog dials + buttons |
| MX Master 4 (haptics only) | Haptic feedback only |

---

## 3. Plugin Package Structure

A plugin is distributed as a `.lplug4` file — a **ZIP archive** with this folder structure:

```
MyPlugin/
├── metadata/                        ← REQUIRED
│   ├── LoupedeckPackage.yaml        ← Plugin manifest (mandatory)
│   ├── Icon256x256.png              ← Plugin icon (256×256 px)
│   └── DefaultIconTemplate.ict      ← Optional default button branding
│
├── win/                             ← Windows binaries (Node.js build output)
├── mac/                             ← macOS binaries (if applicable)
│
├── actionicons/                     ← Auto-discovered button icons
│   ├── my-icon.png                  ← PNG or SVG, named to match action
│   └── my-icon.svg
│
├── icontemplates/                   ← Per-action icon templates (.ict)
├── actionsymbols/                   ← SVG icons for action picker UI
├── profiles/                        ← Default device profiles (.lp5 files)
├── localization/                    ← XLIFF translation files
└── events/                          ← Event definition files
```

**During development**, the `dist/` folder from your TypeScript build is what `logiplugintool link` points to. For production, `logiplugintool pack` bundles everything into `.lplug4`.

---

## 4. Plugin Manifest (LoupedeckPackage.yaml)

Located at `metadata/LoupedeckPackage.yaml`. All fields are case-sensitive.

```yaml
# ── REQUIRED ──────────────────────────────────────────────────────────────────
type: plugin4                         # Always "plugin4"
name: my-plugin                       # Unique ID: Latin letters, digits, underscore, dash only.
                                      # Must NOT end in "Plugin". Used internally.
displayName: My Plugin                # Human-readable name shown in Marketplace & UI
version: 1.0.0                        # Semver: Major.minor[.build]
author: Your Name                     # Shown on Marketplace
supportPageUrl: mailto:you@email.com  # Support URL or mailto link

# ── OPTIONAL ──────────────────────────────────────────────────────────────────
copyright: "© 2026 Your Name"
homePageUrl: https://yoursite.com

# Colors in ARGB hex format (#AARRGGBB)
backgroundColor: "#FF1a1a2e"
foregroundColor: "#FFe94560"
textColor: "#FFFFFFFF"

# Restrict to specific devices (omit to support all)
supportedDevices:
  - LoupedeckCt
  - LoupedeckLive

minimumLoupedeckVersion: "6.2.4"

# License: MIT or Apache 2.0 only (no GPL)
license: MIT
```

---

## 5. SDK Classes & API

### Installation

```bash
npm install @logitech/actions-sdk
```

### Core Imports

```typescript
import {
  PluginSDK,
  CommandAction,
  AdjustmentAction,
  LoggerLevel,
  ActionType,
  ASSETS_PATH
} from '@logitech/actions-sdk';
```

---

### `PluginSDK`

The main class that manages the plugin lifecycle and IPC connection to LPS.

```typescript
const pluginSDK = new PluginSDK({ loggerLevel: LoggerLevel.DEBUG });

pluginSDK.registerAction(new MyAction());   // Register before connecting
await pluginSDK.connect();                  // Start IPC connection to LPS
```

**Constructor options:**

| Option | Type | Description |
|--------|------|-------------|
| `loggerLevel` | `LoggerLevel` | `DEBUG`, `WARN`, or `ERROR` |

**Methods:**

| Method | Description |
|--------|-------------|
| `registerAction(action)` | Register an action class instance |
| `connect(): Promise<void>` | Connect to Logi Plugin Service |

---

### `CommandAction` (abstract)

Base class for **press actions** — discrete operations triggered by a single button press.

```typescript
import { CommandAction } from '@logitech/actions-sdk';

class MyAction extends CommandAction {
  // ── Required properties ────────────────────────────────────────────────────
  get name(): string { return 'my-action'; }           // Unique action ID (kebab-case)
  get displayName(): string { return 'My Action'; }    // Shown in action picker
  get description(): string { return 'Does X'; }      // Shown in action picker tooltip

  // ── Optional properties ────────────────────────────────────────────────────
  get groupName(): string { return 'My Group'; }       // Groups actions in the picker
  // Nested groups: 'Level1###Level2###Level3' (max 3 levels)

  // ── Event handler ──────────────────────────────────────────────────────────
  onKeyDown(): void | Promise<void> {
    // Called when the user presses the assigned button
  }
}
```

---

### `AdjustmentAction` (abstract)

Base class for **rotation/dial actions** — continuous incremental changes.

```typescript
import { AdjustmentAction } from '@logitech/actions-sdk';

class VolumeAction extends AdjustmentAction {
  get name(): string { return 'volume-adjust'; }
  get displayName(): string { return 'Volume'; }
  get description(): string { return 'Adjust system volume'; }
  get groupName(): string { return 'Audio'; }

  get hasReset(): boolean { return true; }  // Shows reset option in UI

  execute(event: { tick: number }): void | Promise<void> {
    // event.tick: positive = clockwise, negative = counter-clockwise
    // Magnitude of tick = rotation speed/amount
    const delta = event.tick; // e.g. +1, -1, +3
  }
}
```

---

### `LoggerLevel` enum

```typescript
enum LoggerLevel {
  DEBUG = 'debug',
  WARN  = 'warn',
  ERROR = 'error'
}
```

---

### `ActionType` enum

```typescript
enum ActionType {
  Command = 'command',
  None    = 'none'      // Used internally by AdjustmentAction
}
```

---

### `ASSETS_PATH` constant

Path to the plugin's bundled assets folder (e.g., `actionicons/`). Use this to reference icons or other resources at runtime.

```typescript
import { ASSETS_PATH } from '@logitech/actions-sdk';
import * as path from 'path';

const iconPath = path.join(ASSETS_PATH, 'my-icon.png');
```

---

## 6. Action Types

### CommandAction — Button Press

Use for any discrete, one-shot operation:
- Toggle mute
- Take screenshot
- Open application
- Trigger keyboard shortcut

Key override: `onKeyDown()`

### AdjustmentAction — Dial/Encoder Rotation

Use for continuous, ranged adjustments:
- Volume control
- Scroll
- Zoom in/out
- Timeline scrubbing

Key override: `execute(event: { tick: number })`

### Action Groups

Use `groupName` with `###` separators to create nested groups in the action picker:

```typescript
get groupName(): string {
  return 'Media###Audio';        // Creates: Media > Audio
  // return 'Media###Audio###EQ'; // Three levels: Media > Audio > EQ
}
```

Maximum depth: **3 levels**.

---

## 7. Project Setup & Tooling

### First-time Setup

```bash
# 1. Install the Logi CLI globally
npm install -g @logitech/plugin-toolkit

# 2. Scaffold a new plugin (generates boilerplate)
npx @logitech/plugin-toolkit create my-plugin-name

# 3. Enter the project and install dependencies
cd my-plugin-name
npm install
```

The scaffold generates a TypeScript project by default. Add `--javascript` flag for plain JS.

### Recommended `package.json` Scripts

```json
{
  "scripts": {
    "build":      "tsc",
    "watch":      "tsc --watch",
    "link":       "logiplugintool link ./dist/",
    "unlink":     "logiplugintool unlink",
    "build:pack": "tsc && logiplugintool pack ./dist/ ./MyPlugin.lplug4"
  }
}
```

### Recommended `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "CommonJS",
    "moduleResolution": "node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "skipLibCheck": true,
    "declaration": true,
    "sourceMap": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## 8. Development Workflow

### Recommended `src/index.ts` Entry Point

```typescript
import { PluginSDK, LoggerLevel } from '@logitech/actions-sdk';
import { MyAction } from './actions/MyAction';

const pluginSDK = new PluginSDK({ loggerLevel: LoggerLevel.DEBUG });

pluginSDK.registerAction(new MyAction(pluginSDK));
// Register more actions here...

pluginSDK.connect().catch((err: Error) => {
  console.error('[Plugin] Failed to connect to Logi Plugin Service:', err);
  process.exit(1);
});
```

### Hot Reload During Development

```bash
npm run watch   # Watches TypeScript files and recompiles automatically
npm run link    # Links dist/ to LPS so changes are picked up live
```

LPS automatically reloads the plugin when `dist/` changes.

### Linking & Unlinking

```bash
logiplugintool link ./dist/     # Register plugin with LPS for local testing
logiplugintool unlink           # Remove registration
```

After linking, the action(s) appear in **Logi Options+** action picker under the plugin's `displayName`.

### Log Files

Plugin logs are written to:
- **Windows:** `%APPDATA%\LogiPluginService\Logs\plugin_logs\`
- **macOS:** `~/Library/Logs/LogiPluginService/plugin_logs/`

Use `console.log`, `console.warn`, `console.error` — they're captured by LPS.

---

## 9. Packaging & Distribution

### Build & Pack

```bash
npm run build:pack
# → Compiles TypeScript
# → Runs: logiplugintool pack ./dist/ ./MyPlugin.lplug4
```

### Verify Package

```bash
logiplugintool verify ./MyPlugin.lplug4
```

### Naming Convention

```
pluginName_version.lplug4
# e.g. gif-recorder_1.0.0.lplug4
```

### Submit to Marketplace

1. Sign the [Logitech Marketplace Developer Agreement](https://marketplace.logi.com)
2. Run `logiplugintool verify` — ensure no errors
3. Submit at: https://marketplace.logitech.com/contribute
4. Wait ~10 working days for manual review

---

## 10. Advanced Features

### Button Icon Templates (`.ict` files)

Icon templates define the visual layout of a button's display (image + text + background). Place `.ict` files in `icontemplates/` and reference them by name.

### Action Icons (auto-discovery)

PNG or SVG files placed in `actionicons/` are automatically associated with actions if named to match the action's `name` property.

```
actionicons/
├── record-gif.png       ← Matches action with name: 'record-gif'
└── record-gif-active.svg
```

### Default Device Profiles (`.lp5` files)

Pre-configure button layouts for the user on first install. Place `.lp5` profile files in `profiles/`. Users can override these.

### Localization

Support multiple languages with XLIFF files in `localization/`:

```
localization/
├── en.xliff
├── fr.xliff
└── de.xliff
```

### Plugin Settings (Persistent Storage)

> Note: This is a C# SDK feature. In Node.js, use the filesystem (`fs`) or a local JSON file for persistent storage.

### External API / Cloud Integration

Plugins can make HTTP requests to external services using `fetch` or `axios`:

```typescript
import axios from 'axios';

async function callMyApi(token: string) {
  const res = await axios.get('https://api.myservice.com/data', {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data;
}
```

### Account / OAuth Authentication

> This feature is documented in the C# SDK. For Node.js, implement OAuth manually using a local HTTP server (e.g. `express`) to handle the redirect callback, then store tokens in a local JSON file.

---

## 11. Marketplace Guidelines

| Requirement | Detail |
|-------------|--------|
| Icon | `metadata/Icon256x256.png` must exist |
| Manifest | `LoupedeckPackage.yaml` must be valid |
| Name | `name` field: Latin chars, digits, `-`, `_` only. No "Plugin" suffix. |
| Version | Semver format: `Major.minor[.build]` |
| License | MIT or Apache 2.0 only. **No GPL2/GPL3.** |
| Links | All URLs in manifest must be reachable |
| Privacy | Must have a privacy policy if collecting user data |
| EULA | Must provide your own end-user license agreement |
| Testing | Must be tested on real supported hardware |
| Review time | ~10 business days |

---

## 12. Known Limitations (Alpha)

- **Windows only** — macOS support is in progress
- **Not marketplace-ready** — Alpha plugins cannot be published to the Logitech Marketplace yet
- **Button image/state API** — No documented method in Node.js SDK (as of March 2026) to dynamically update button text or image from within an action at runtime. This is available in the C# SDK. Watch for SDK updates.
- **Haptics** — Only MX Master 4 supports haptic feedback. No Node.js API documented for it yet.
- **Multi-display screenshots** — `screenshot-desktop` captures the primary display by default. Pass `{ screen: screenId }` to target a specific monitor.

---

## Quick Reference: Minimal Plugin

```
MyPlugin/
├── metadata/
│   ├── LoupedeckPackage.yaml
│   └── Icon256x256.png
├── src/
│   ├── index.ts
│   └── actions/
│       └── MyAction.ts
├── package.json
└── tsconfig.json
```

**`src/actions/MyAction.ts`**
```typescript
import { CommandAction } from '@logitech/actions-sdk';

export class MyAction extends CommandAction {
  get name() { return 'my-action'; }
  get displayName() { return 'My Action'; }
  get description() { return 'Press to do something'; }
  get groupName() { return 'My Plugin'; }

  onKeyDown() {
    console.log('Button pressed!');
  }
}
```

**`src/index.ts`**
```typescript
import { PluginSDK, LoggerLevel } from '@logitech/actions-sdk';
import { MyAction } from './actions/MyAction';

const sdk = new PluginSDK({ loggerLevel: LoggerLevel.DEBUG });
sdk.registerAction(new MyAction());
sdk.connect();
```

**`metadata/LoupedeckPackage.yaml`**
```yaml
type: plugin4
name: my-plugin
displayName: My Plugin
version: 1.0.0
author: Your Name
supportPageUrl: mailto:you@email.com
```

---

## Useful Links

| Resource | URL |
|----------|-----|
| Official docs | https://logitech.github.io/actions-sdk-docs/ |
| GitHub | https://github.com/Logitech/actions-sdk |
| Marketplace | https://marketplace.logi.com |
| Submit plugin | https://marketplace.logitech.com/contribute |
| Community Discord | https://discord.gg/ptV2BfHCmm |
| Free course | Codecademy: "Build Plugins for Logitech Devices with Actions SDK" |

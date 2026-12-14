<p align="center">
  <img src="assets/icon.png" width="84" height="84" alt="Klipr logo" />
</p>

<h1 align="center">Klipr</h1>

<p align="center">
  A fast, lightweight, open-source screenshot and screen recording desktop app built with <strong>Rust</strong>, <strong>Tauri v2</strong>, and <strong>React</strong>.
</p>

<p align="center">
  <a href="https://github.com/esm234/klipr/actions/workflows/ci.yml"><img src="https://github.com/esm234/klipr/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-5865F2.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/tauri-v2-24C8DB.svg" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/rust-stable-orange.svg" alt="Rust" />
</p>

<p align="center">
  <img src="assets/screenshots/demo.gif" alt="Klipr walkthrough" width="880" />
</p>

---

## Screenshots

| Light Mode | Dark Mode |
| --- | --- |
| ![Klipr Library Light Mode](assets/screenshots/library-light.png) | ![Klipr Library Dark Mode](assets/screenshots/library-dark.png) |

<details>
<summary>Shortcuts &amp; Capture Settings</summary>
<br />
<img src="assets/screenshots/shortcuts-light.png" alt="Klipr Shortcuts Settings" width="820" />
</details>

## Features

- **Instant Region & Fullscreen Capture:** Press `Alt+S` (fully customizable) to freeze the screen via an in-memory BMP pipeline and select any region or fullscreen with live pixel dimensions.
- **Post-Capture Quick Preview & Annotation:** Pops up right after capturing with fast dual-layer canvas tools (**Rectangle**, **Arrow**, **Pen**, **Text**, **Blur/Pixelate**, **Crop**, **Undo/Redo**), one-click **Copy**, **Save**, and **Delete** (toggleable in Settings).
- **FFmpeg Screen Recording:** Record any selected region or fullscreen to H.264 MP4 (`30`/`60 fps`, configurable quality) with automatic thumbnail generation and a draggable floating recording pill (`Alt+R`).
- **Floating Quick Dock:** Compact, draggable always-on-top dock excluded from OS screen capture (`WDA_EXCLUDEFROMCAPTURE` on Windows) for one-click screenshot, video, library, and settings access (toggleable in Settings & Tray).
- **Local Media Library:** Browse, search, preview, edit, copy to clipboard, reveal in folder, or safely delete saved captures.
- **Clean Native UI:** Minimal light, dark, and system themes with instant auto-saving settings and System Tray integration.

## Architecture

```text
klipr/
├── .github/workflows/ci.yml   # TypeScript, ESLint, Vite, rustfmt, Clippy, cargo test
├── src/                       # React 19 + TypeScript + Tailwind v4 frontend
│   ├── components/
│   │   ├── editor/            # Dual-layer HTML5 canvas image editor
│   │   ├── icons/             # Unified stroke SVG icon component
│   │   ├── layout/            # Sidebar, PageHeader, SettingsCard, SettingsRow
│   │   ├── library/           # CaptureGrid, memoized CaptureCard, Lightbox preview
│   │   ├── overlay/           # CaptureToolbar for the fullscreen selector
│   │   ├── ui/                # KbdBadge, ShortcutRecorder, ToggleSwitch, SegmentedControl
│   │   └── views/             # Shortcuts, Capture & Video, Storage, Preferences, About
│   ├── hooks/                 # useCaptures, useSettings, useTheme
│   ├── lib/                   # Typed Tauri IPC wrappers & formatters
│   ├── App.tsx                # Main library & settings window
│   ├── OverlayApp.tsx         # Pre-warmed rAF region selector overlay
│   ├── PreviewApp.tsx         # Post-capture quick preview & annotation window
│   ├── RecordingPillApp.tsx   # Draggable floating recording status pill
│   └── DockApp.tsx            # Draggable floating quick-access dock
└── src-tauri/                 # Rust native backend
    └── src/
        ├── commands/          # Tauri IPC handlers (capture, library, recorder, settings, windows)
        ├── core/              # capture.rs, recorder.rs, library.rs, config.rs
        ├── shortcuts.rs       # Live global hotkey registration
        └── tray.rs            # System tray icon & menu
```

## Getting Started

### Prerequisites

- **Node.js** 20+ & **pnpm**
- **Rust** stable toolchain (`rustup`)
- **Tauri v2** OS prerequisites ([guide](https://v2.tauri.app/start/prerequisites/))
- **FFmpeg** on `PATH` (used for screen recording & video thumbnails)

### Run Locally

```bash
git clone https://github.com/esm234/klipr.git
cd klipr
pnpm install
pnpm tauri dev
```

### Build Release Installer

```bash
pnpm tauri build
```

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

Licensed under the [MIT License](LICENSE).

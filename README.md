<p align="center">
  <img src="assets/icon.png" width="84" height="84" alt="Klipr logo" />
</p>

<h1 align="center">Klipr</h1>

<p align="center">
  A fast, lightweight, open-source screenshot and screen recording desktop app built with <strong>Rust</strong>, <strong>Tauri v2</strong>, and <strong>React</strong>.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-4F46E5.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/tauri-v2-24C8DB.svg" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/rust-stable-orange.svg" alt="Rust" />
</p>

---

## Features & Roadmap

- [x] Tauri v2 + Rust + React + TypeScript project foundation & CI
- [x] Clean, native-inspired UI shell with customizable settings & shortcuts
- [x] Local media library for screenshots and recordings (preview, copy, delete)
- [x] System tray integration & customizable global capture shortcut (e.g. `Alt+S`)
- [x] Region and fullscreen capture overlay for screenshots
- [x] Region and fullscreen screen recording with floating status pill
- [x] Built-in quick image editor (crop, arrows, shapes, text, blur)

## Architecture

```text
klipr/
├── src/                    # React + TypeScript + Tailwind frontend
│   ├── components/         # UI primitives, icons, library, editor, overlay
│   ├── lib/                # Typed Tauri IPC command wrappers
│   ├── styles/             # Design tokens and global CSS
│   └── types/              # Shared frontend types
└── src-tauri/              # Rust native backend
    └── src/
        ├── commands/       # Tauri IPC handlers
        └── core/           # Capture, recording, storage, and config modules
```

## Getting Started

### Prerequisites

- **Node.js** 20+ & **pnpm**
- **Rust** stable toolchain (`rustup`)
- **Tauri v2** OS prerequisites ([guide](https://v2.tauri.app/start/prerequisites/))
- **FFmpeg** on `PATH` (used for screen recording)

### Run Locally

```bash
git clone https://github.com/esm234/klipr.git
cd klipr
pnpm install
pnpm tauri dev
```

### Build

```bash
pnpm tauri build
```

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## License

Licensed under the [MIT License](LICENSE).

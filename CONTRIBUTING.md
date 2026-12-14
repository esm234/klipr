# Contributing to Klipr

Thank you for your interest in contributing to **Klipr**! Whether it's a bug fix, UI refinement, or new capture feature, contributions are welcome.

## Development Prerequisites

- [Node.js](https://nodejs.org/) v20+ and [pnpm](https://pnpm.io/)
- [Rust](https://www.rust-lang.org/tools/install) (stable toolchain)
- Platform prerequisites for [Tauri v2](https://v2.tauri.app/start/prerequisites/)
- [FFmpeg](https://ffmpeg.org/) installed and available on `PATH` (for screen recording)

## Local Setup

```bash
git clone https://github.com/esm234/klipr.git
cd klipr
pnpm install
pnpm tauri dev
```

## Code Quality Checks

Before opening a pull request, please make sure all checks pass locally:

```bash
pnpm typecheck
pnpm lint
pnpm build
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml -- -D warnings
```

## Commit & Pull Request Guidelines

- Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `ci:`).
- Keep pull requests focused on a single feature or fix.
- Include screenshots or short screen recordings for UI changes.

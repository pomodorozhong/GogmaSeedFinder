# Gogma Seed Finder

This is a static browser app backed by a Rust/WASM RNG engine. Browser modules,
styles, and translations live in `web/`; Rust sources and golden fixtures live
in `crates/` and `tests/fixtures/`. Start with `docs/README.md` for architecture
and the planner's behavior.

## Development checks

- Use `npm install` to install local web tooling, then `npm run check`, `npm test`, and `npm run build` for UI changes.
- Run `npm run serve` for the loopback-only preview at `http://127.0.0.1:4341`. The app needs HTTP for modules, workers, and WASM.
- UI-only changes use the tracked `web/pkg` package. Rebuild WASM only when Rust APIs change.
- For Rust changes, run `cargo test --workspace --all-targets` and `cargo clippy --workspace --all-targets -- -D warnings`; report an unavailable toolchain rather than claiming these ran.
- Keep build output, browser state, screenshots, and dependency folders out of commits.
- Preserve independent Gogma bonus/skill counters and separate base Artian counters. A reference-result match must never update saved counters; only explicit confirmation of a saved game step may do so.

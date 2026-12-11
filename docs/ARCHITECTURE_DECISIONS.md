# Architecture decisions
- ADR 001: Modular monolith with frontend and optional Python API. Avoid empty package scaffolding and unnecessary services.
- ADR 002: Browser persistence first to keep the milestone immediately usable; separate SQL evidence API is available, integration pending.
- ADR 003: Internal Z-up robotics coordinates map to Y-up Three via Rx(-π/2). Colour remains X red, Y green, Z blue.
- ADR 004: Use Python 3.11 for scientific wheels; host default 3.15 is outside the tested range.
- ADR 005: Webpack build/dev: Turbopack PostCSS worker hit local process restrictions. Next CLI documents --webpack.
- ADR 006: Port 3100 avoids an existing unrelated service on 3000.
- ADR 007: No arbitrary Python execution until an isolated, resource-limited runner exists.
- ADR 008: Source images contain malformed equations; use validated derivations rather than transcription as authority.
- ADR 009: ROS remains separate; Jazzy/Harmonic is still an officially recommended pairing.

- ADR 010: No Docker/vector database in milestone 1; browser and Python environments suffice. Add isolated execution containers when a secure runner has a concrete deployment target.
- ADR 011: Optional API uses port 8100 because an unrelated service already uses 8000.

- ADR 012 (2026-12-11): Extend the existing academy with a dedicated spatial module, not a replacement application. Previous routing had only frame/2R scenes and generic lesson metadata; the upgrade requires experiments that distinguish moving an object from moving its reference. Reuse the existing R3F stack and framePose convention while isolating shared spatial math, reusable vector/frame/rigid-body primitives, bounded numeric controls, a normalized timeline and additive evidence. Reusing one unrelated robot scene was rejected because it obscures the concept.
- ADR 013 (2026-12-11): Keep spatial labels inside WebGL as locally generated canvas-texture sprites. The initial Drei Html-label approach produced a reproducible React DOM removeChild error when switching projection and hiding axes. Considered omitting labels (educationally inadequate), using remote font-loaded text (unnecessary network dependency), and WebGL sprites. Sprites preserve labels and remove DOM portal teardown and external font requests. Camera/overlay/animation browser regressions verify the selected approach.
- ADR 014 (2026-12-11): Add `academy-spatial-v1` and additive `spatial` data to existing v3 progress exports. No migration or overwrite of lesson, workshop, bookmarks or experiment records. Spatial numerical checks remain formative; explanation/code drafts are explicitly ungraded, and the slice awards no global mastery or delayed-retention credit.

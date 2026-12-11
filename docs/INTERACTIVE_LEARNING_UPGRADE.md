# Interactive learning upgrade

## Baseline and inspection — 2026-12-11
This upgrades the existing Next.js/React/Three.js/R3F application on port 3100, not a new site. Reviewed AGENTS.md, the original master prompt, architecture, curriculum, prerequisite graph, progress, implementation plan, mathematical conventions, AI specifications, API, deterministic math and scene engines, lesson UI and tests.

Existing: 50 ADEPT-structured first-edition readings, the deeply expanded single-link velocity introduction, 104 videos and 13 playlists, frame/2R scenes, FK/IK/Jacobian/singularity workshop, isolated opt-in Docker Python exercises, local notes/evidence, spaced retrieval, exports, optional FastAPI/SQLite, and regression tests. Existing AI professor is explicitly local/deterministic; the nine ADK specialists are specifications rather than active agents. No external model calls are needed or made for this upgrade.

Baseline: 88 frontend tests passed; 109 Python tests passed with 12 optional real-Docker tests skipped and one existing Starlette/httpx deprecation warning. Browser baseline: 11 passed, with the optional live-Docker browser check skipped.

## Missing reference
`resources/robotics_spatial_lab.html` and the `resources` directory are absent. Searched repository file inventory including spatial filenames; the original Robotics_Kinematics resources remain intact. Exact behavioural comparison with the reference HTML is unavailable. The numbered specifications in MASTER_INTERACTIVE_UPGRADE_PROMPT.md are the implementation reference; do not claim the absent reference was inspected or validated.

## First working vertical slice
Implement spatial labs 1–4: coordinates/origin/basis, handedness/cross products, position/orientation/pose with centre/external pivot, and stationary-object coordinate changes. These support later transformation, joint and Jacobian laboratories. Use real R3F 3D rendering, shared pure matrix/vector operations and the existing conventions. Add contextual links in the existing curriculum and navigation.

Each lab receives W–A–D–E–P–T–I–M teaching, an engineering relevance panel, a concrete calculated example, progressive sections, independent numerical transfer, prediction/observation, explanation notes, misconception-specific feedback and persistent evidence. Include code reconstruction as ungraded implementation evidence, not a claim of tested code or automatic semantic mastery. Controls remain immediately beneath the visual they change.

## Architecture and educational decisions
- Deterministic pure spatial model is numerical authority. A single evaluated model supplies frames, object transforms, point vectors, matrices, diagnostics, the local coach and captured assessment context.
- Reuse React/Three/R3F/Drei and LabBoundary; introduce reusable 3D axis/vector/frame/geometry primitives and a normalized time transport. No new framework or rendering service.
- Z-up robotics coordinates, column vectors, R=Rz(yaw)Ry(pitch)Rx(roll); the renderer uses the existing proper rotation (x,y,z)→(x,z,−y). Matrices enter Three via Matrix4.set(row-major arguments), never guessed Euler conventions.
- Camera, projection, precision and overlays are view state and cannot change model values. Reflection is explicitly improper, not misrepresented as a rigid-body rotation.
- Keep original evidence and lesson records unchanged. Add one versioned local-storage key; extend exports additively with validated records. No destructive migrations or database changes.
- Local coaching uses typed preset actions and model diagnostics. It is not represented as a connected AI provider. Never evaluate generated JavaScript.

## Dependencies and acceptance
Math and known-case/property tests → reusable 3D primitives → timeline/state controls → four topic-specific scenes → teaching/evidence → existing-app integration → browser/visual regression.
Acceptance: unchanged world position when moving the measuring frame; correct local-coordinate round trip; proper rotation determinant/orthogonality; cross-product order reversal and single-axis reflection; centre rotation vs external-pivot motion; rendered/math matrix parity; play/pause/reset/step/scrub; orthographic/perspective and camera independence; persistent prediction/transfer/explanation records; normal-zoom mobile adjacency; previous curriculum/video/2R/velocity flows preserved.

## Risks and remaining programme
Risk: renderer/matrix ordering, camera conventions, reflection normals, time-state divergence, accidental mastery credit, and storage/export regression. Mitigate with analytical/property tests, Three matrix/geometry parity, browser state checks and additive persistence.
The remaining spatial labs 5–20, joint-anatomy collection, calculus expansion, full J1–J8 module, connected AI agents, general insights knowledge base/dependency graph, cross-device persistence and full competency assessment are subsequent slices. Existing related features do not imply the entire specification is implemented. This slice does not claim demonstrated learner mastery.

## Shipped first slice
The existing navigation now includes Spatial laboratories (`?view=spatial`), with direct lesson links from lessons 1, 3, 8 and 9. Labs 1–4 are implemented with progressive W/A, experiment, derivation and evidence stages. Added live 4×4 frame/body matrices with labelled blocks, 3D original/transformed body comparison, fixed-world-point invariance, full orthogonal-basis metrics, normalized animation transport, camera/view overlays and directly adjacent exact/range controls. Transfer cases have their own evaluated state and snapshot; reading and simulation interaction never award mastery. Spatial attempts, notes, draft code and insight bookmarks persist separately and appear in both local and combined exports.

The initial DOM-portal labels failed a browser teardown test; local WebGL sprites fixed it. Labels maintain readable screen size, and camera presets frame the default experiments more closely. The full regression initially exposed an old broad navigation selector matching the new label; kept the old lab entry first and anchored the test to its exact name. Neither defect was ignored or counted as a passing check.

## Actual validation results
- Frontend: 97 unit tests passed (baseline 88). Numerical checks include known examples and independent Three geometry/Euler parity, 3D frame round trips, norm/rigidity preservation, reflection/order reversal and clock invariants.
- Existing Python baseline: 109 passed; 12 optional Docker integration tests skipped; one existing Starlette/httpx deprecation warning. No backend changes were required for this slice.
- Full browser regression: 15 passed, one optional live-Docker test skipped. Four spatial acceptance tests passed again after the final scene HUD and transfer-context refinements.
- Production webpack build, strict TypeScript and static generation passed. Actual desktop/mobile WebGL rendering inspected; zero page errors and no document overflow on the final mobile check.
- Preserved existing learner lesson notes in an isolated browser test while writing new spatial evidence, then verified both in the combined export. Camera and projection changes did not modify numerical state.

## Next slice order
1. Reuse the new spatial primitives for linear transforms, rotation/translation/scaling/shear/reflection and matrix-column/orthogonality experiments (5–12).
2. Implement rotation-order/gimbal/quaternion/SLERP and homogeneous-coordinate/composition experiments (13–20), with independent mathematical checks.
3. Expand calculus and the complete J1–J8 module, including acceleration and differential IK residuals.
4. Upgrade typed tutor context/adapters, the general insights/dependency graph, and spatial retention/competency workflows. No paid provider activation is implied.

## Subsequent spatial collections and retrieval shipped — 2026-12-11
The earlier remaining-work paragraphs describe the first checkpoint. Spatial labs 5–20 are now implemented and verified in the same academy, with dedicated matrix, orientation and frame-chain families. All 20 topics also have a separate numerical delayed-retrieval workflow. See PROGRESS.md for actual tests and limitations and GOAL_REQUIREMENTS.md for the current full-scope ledger. Current validation: 127 frontend tests; 29 full browser checks passed plus one optional Docker skip before retrieval, followed by 8 focused advanced/retrieval checks passed; production build and strict TypeScript passed. These results establish software behaviour, not learner mastery. Spatial explanations/code drafts remain ungraded. General competency, expanded joint/calculus, J1–J12, searchable insights/dependency graph and benchmark-depth expansion of the remaining core curriculum are still pending. The learner deferred the model connection; no provider activation is implied.

## Remaining named collections implemented; provider activation pending — 2026-12-11
Implemented the six-mechanism collection, four calculus bridges, J1–J12 (including 3D manipulability, visible position-IK trace, virtual work and independent capstone), shared 50-concept dependency graph, searchable personal handbook, expanded core-course reconstruction and dimension-specific evidence. The experiment guides explicitly state what to notice, change and take away. A guarded scene-aware professor adapter is ready for the learner-selected Kimi provider; server-only model/key configuration and live verification remain pending. This is not deployment of all nine planned ADK agents or automatic grading of explanations. Detailed evidence and limitations are in PROGRESS.md and GOAL_REQUIREMENTS.md.

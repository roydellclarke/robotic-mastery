# Robotics Mastery Academy

Study 50 first-edition robotics lessons, each with physical explanations, a technical walkthrough, a worked example, a misconception check, practice with solutions and reference code. Two matching 3D labs connect coordinate transforms and two-link kinematics to deterministic numerical state. No AI credentials required.

## Launch

Requires Node.js 22+ (tested with 25.6) and npm. The optional API uses Python 3.11 (tested with 3.11.17) and uv.

```bash
./bootstrap.sh
./start-academy
```

Open **http://127.0.0.1:3100**. Pass a different port with `./start-academy 3110` and open that port instead. The script works from any directory when called by its full path. To install the `start-academy` command for your terminal, run `./start-academy --install-global` from the repository root and ensure `~/.local/bin` is on your `PATH` (for zsh, add `export PATH="$HOME/.local/bin:$PATH"` to `~/.zshrc`). Stop the server with Ctrl+C. To install only the web app: `npm ci --prefix apps/web` then `npm run dev`. No environment variables or AI keys required. Network access is needed during dependency/browser installation, not normal lab use.

Optional API (from repository root):

```bash
uv venv --python 3.11 .venv
uv pip sync --python .venv/bin/python apps/api/requirements.lock
.venv/bin/python -m alembic -c apps/api/alembic.ini upgrade head
.venv/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8100
```

API docs: http://127.0.0.1:8100/docs . `DATABASE_URL` optionally overrides local SQLite. Web records remain browser-local; the API is tested separately and sync is pending. `.env.example` lists future AI settings, which are currently unused. Never put keys in frontend variables.

## Verify

```bash
npm test
npm run build
apps/web/node_modules/.bin/playwright install chromium
npm run test:e2e
.venv/bin/python -m pytest tests/test_api.py tests/test_course_references.py -q
```

Browser checks start their own academy server and refuse to reuse an occupied port. Stop your development server first, or select a free port with `ACADEMY_E2E_PORT=3110 npm run test:e2e`.

Production: `npm run build` then `npm --prefix apps/web start` on port 3100. Webpack is used because the local Turbopack/PostCSS worker was restricted. Dependencies are pinned by package-lock.json and requirements.lock.

## Explore

- `/?view=planning`: standard/Craig-modified DH, independent space POE, planar 3R workspace and sampled 2R joint/Cartesian trajectory validation.
- `/?view=pose`: six-axis full-pose IK, compatible orientation-error derivatives and geometric versus analytical Euler Jacobians.
- `/?view=dynamics`: coupled uniform-rod Lagrange/Newton–Euler, inverse/forward dynamics and sampled model-based control.
- `/?view=team`: selective ADK specialists with local authored support. Optional setup: `bash scripts/setup-agent-team.sh`; see [agent configuration](docs/AI_AGENT_SPECIFICATIONS.md). No provider is enabled by installation.
- `/?view=path`: evidence-based repair/retrieval/prerequisite recommendations. Projects include saved evidence workspaces and reported review histories; neither feature awards mastery for reading.

- Video library: http://127.0.0.1:3100/?view=videos . Contains 97 Modern Robotics videos, 13 chapter playlists and 7 supplemental robotics videos. Search/filter by chapter or source, play on demand, save bookmarks and open matching lessons. Historical Foxy tutorials are labelled.

- Two-link lab: change joint angles/link lengths; compare hand position and the homogeneous transform. Show the workspace annulus or straighten the arm.
- Coordinate lab: change roll, pitch, yaw and translation; compare coloured world/local axes and the matrix.
- Experiment tab: predict X, manipulate, compare and record. My progress retains browser evidence and exports JSON. No mastery is awarded for these practice records.
- Lesson 7: a verified Modern Robotics Chapter 2 source guide, original independent-constraint calculator and diagnostic questions. Open http://127.0.0.1:3100/?lesson=7 .
- Curriculum: 50 substantive first-edition lessons across eight phases. Read the physical explanation, follow the derivation, work a numerical example, answer a practice problem and save your own explanation.
- Python exercises: a 50-entry programming workbook. Assessments: 50 practice questions with feedback and worked solutions. Knowledge review: retrieval questions with comparison explanations.
- Projects: seven briefs with deliverables, verification checklists and diagnostic faults.
- Read lesson and Interactive lab are separate views. Lessons 9 and 19 have matching live labs; the remaining lab implementations are planned.
- Progress export includes experiment evidence, lesson practice records and notes.

## Scope and limitations

The reading curriculum is a first edition, not a substitute for independently validated mastery or a complete simulation suite. Advanced lessons introduce their topic with a worked case; additional depth, exercises and full projects will be developed incrementally. AI is a deterministic mock; ADK/LiteLLM/Kimi and nine specialists are specified only. Independent mastery grading, scheduled review, isolated learner-code execution, advanced labs and ROS integration remain planned. The browser does not execute code. Checked-in author reference snippets are executed only by the repository tests. Core use needs WebGL for the visual lab. Desktop supports collapsing the professor; general panel resizing remains planned.

Six source files were found in Robotics_Kinematics. PDFs were rendered/OCR-reviewed and diagrams inspected; audio has a local, unverified machine transcript. Known mathematical problems and authoritative references are recorded in [source validation](docs/SOURCE_VALIDATION.md).

See [progress](docs/PROGRESS.md), [architecture](docs/ARCHITECTURE.md), [conventions](docs/MATHEMATICAL_CONVENTIONS.md) and the preserved [full specification](MASTER_BUILD_PROMPT.md).

Refresh the official video metadata catalogue with `.venv/bin/python scripts/crawl_modern_robotics.py --refresh`. The crawler respects robots.txt, rate-limits requests and caches source HTML under ignored tmp/crawl. Published JSON contains titles, verified media IDs, source links, transcript availability and source-listed running times; it does not contain full transcript bodies. Supplemental entries are curated separately. Playback availability has not been checked for every video.

## Mastery workshop
Open http://127.0.0.1:3100/?view=mastery or choose **Mastery workshop** in the sidebar.
The 2R sequence covers FK, both analytical IK branches and reachability, Jacobian velocity mapping, and position singularities. Each stage includes original teaching, a worked example, a live diagnostic plot, intermediate-value/unit checks, self-explanation notes, a numerical transfer challenge, a fault/regression exercise and separate evidence records. Simulation-aware coaching is deterministic and local; an external AI tutor is not connected.

Retrieval uses 1/3/7/14/30-day intervals. Early retries do not advance the schedule; a retained result requires at least 24 hours since the first successful evidence. Page views earn no mastery. Explanations are saved but require human review. Numerical and code checks are formative, not a certification of independent understanding. Workshop records persist in this browser and export separately or with the main progress JSON (v3).

### Isolated Python practice
Python exercises require the optional API and Docker Desktop/Engine. They never fall back to executing learner code on the host.

```sh
bash scripts/prepare_python_runner.sh
ACADEMY_CODE_RUNNER=1 .venv/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8100
```

The web app forwards to this fixed local service. Containers use a trusted, locally installed Python image, `--pull=never`, no network or host mounts, read-only root, UID 10001, dropped capabilities, no-new-privileges, bounded output and an 8-second execution wall limit, 128 MiB memory, one CPU, 32 PIDs and one concurrent run. A container is removed after completion or failure. API disconnects signal cancellation. Keep the API bound to loopback; this personal learning runner is not a multi-user execution service. `ACADEMY_RUNNER_IMAGE` is administrator configuration for a trusted image, not learner input. No AI credentials are needed.

Validation including Docker: `ACADEMY_TEST_DOCKER=1 .venv/bin/python -m pytest tests -q` and, with the enabled API running, `ACADEMY_TEST_DOCKER=1 npm run test:e2e`. Normal browser tests skip the live-Docker test and still verify the unavailable-service path.

## Spatial foundations (interactive upgrade)
Use the existing web launch (`npm run dev`, port 3100), then open http://127.0.0.1:3100/?view=spatial or choose **Spatial laboratories**. Labs 1–4 cover coordinates/basis vectors, handedness/cross-product order/reflection, pose with centre/world pivots, and fixed-world-point coordinate changes. Direct example: `/?view=spatial&lab=frame-change`.

These use real Three.js/R3F 3D scenes, immediately adjacent exact/range controls, play/pause/reset/step/scrub, view/projection options, live matrices, ADEPT+ teaching, predictions and transfer checks. Spatial notes/code drafts/bookmarks and numerical evidence are browser-local and exportable; main progress exports include them additively. No new credentials, paid usage, API or physical hardware is required. Python drafts for spatial tasks are not graded by the existing Docker runner. The remaining upgrade programme and missing reference HTML are documented in `docs/INTERACTIVE_LEARNING_UPGRADE.md`.

In the spatial and robot/frame 3D labs, choose **Hide 3D controls** to expand the scene for orbiting, panning and zooming. Choose **Show 3D controls** to restore the sliders and playback tools. The experiment and saved learner progress are preserved.

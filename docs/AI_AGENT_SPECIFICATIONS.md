# AI agent specifications
The optional nine-role Google ADK / LiteLLM team is implemented in `apps/api/agent_team.py`: a custom deterministic ADK orchestrator with eight selectively invoked LlmAgents. `?view=team` provides its learner interface and an authored local fallback. The legacy `/api/tutor` remains a deterministic mock. The separate scene-aware professor remains the direct scene adapter described in SCENE_TUTOR.md; the ADK team currently accepts the original planar 2R snapshot, not every spatial/engineering scene. Kimi model/key configuration and a live-provider check remain pending. Framework behaviour is tested with fake models; do not call this a verified live deployment.
|Agent|Responsibility|
|---|---|
|Master orchestrator|Lesson context, prerequisites and selective routing|
|Curriculum architect|Dependency graph, sequencing and review|
|First-principles professor|ADEPT explanation and derivation|
|Mathematics|Deterministic tools, units and convention checks|
|Visualization|Schema-approved changes to existing labs|
|Socratic specialist|Predictions, diagnosis and remediation|
|Simulation/coding|Exercises, simulation and ROS diagnostics|
|Assessment|Evidence rubrics and delayed retrieval|
|Research/QA|Provenance, source validation and claim review|
No paid external calls have been made. The optional lock pins google-adk 2.16.1 and litellm 1.113.2. Run `bash scripts/setup-agent-team.sh` to install `.venv-ai` independently of the core backend. It does not enable a provider. Start that environment's uvicorn on loopback port 8100. Server environment needs `ACADEMY_AGENTS_ENABLED=1`, actual `KIMI_BASE_URL`, `KIMI_MODEL`, `KIMI_API_KEY` (or the shared ACADEMY_LLM aliases). Per-role `ACADEMY_AGENT_MODEL_<ROLE>` overrides are optional. A loopback compatible provider can use ACADEMY_LLM_LOCAL=1. Never put credentials in frontend variables or learner text.

The API recomputes the supported pose/Jacobian, retrieves authored lesson/provenance, creates an isolated ephemeral session and routes a primary specialist with optional research review. A read-only mathematical tool exposes only that recomputed state. No code, shell, browser, file-write or mastery tool is registered. Responses use a bounded schema and learner-clicked lesson/experiment actions. The deterministic output is returned separately from model advice. Failed model calls never modify evidence.

Limits: four model calls and 60 seconds per question, one active question, four requests/minute/process, no automatic retries, 1600 output tokens per model call, bounded input and a 32-entry/five-minute exact-request cache. These are local-process controls, not a distributed billing quota. Sessions are deleted after completion/cancellation; the interface preserves the question on failure. Semantic explanations remain advisory and ungraded.

Implementation references checked: [ADK custom agents](https://adk.dev/agents/custom-agents/), [ADK LiteLLM](https://adk.dev/agents/models/litellm/), [LiteLLM compatible endpoints](https://docs.litellm.ai/docs/providers/openai_compatible). Actual installed source and fake-model Runner tests verify the used interfaces. Core API startup and authored teaching do not require ADK imports.

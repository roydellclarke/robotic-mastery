# AI agent specifications
The original nine-specialist Google ADK / LiteLLM deployment remains PLANNED. The legacy Python tutor endpoint remains a deterministic mock. A separate implemented scene-aware professor now has a guarded server-side Kimi-compatible adapter and a question UI; see SCENE_TUTOR.md. It receives validated mathematical state and can suggest a predefined learner-clicked demonstration. Kimi was selected, but its local API key and model ID are still required for activation. Do not describe all nine agents as deployed.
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
No paid external calls have been made. Provider-specific configuration and token budgets must be verified against current ADK/LiteLLM docs before integration.

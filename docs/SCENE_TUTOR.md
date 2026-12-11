# Ask about the live 3D view

The Experiment tabs now include a guided observation and a question panel for spatial, mechanism, calculus and Jacobian laboratories, plus the original frame/2R scene. The guide is local authored teaching and works without a model. A question captures the actual current mathematical state, overlays, camera preset, relevant prediction and selected explanation. The server validates the state and recomputes its numerical results using the same pure robotics model before sending the context to the configured provider. No screenshot or raw camera pixels are sent; the UI states this explicitly.

The LLM adds contextual explanation, alternative analogies, missing conceptual bridges, questions and targeted demonstrations. It cannot execute arbitrary code, change the numerical authority, infer mastery or silently manipulate the scene. Its only accepted action is a learner-clicked, predefined concept demonstration. Replies retain their captured lab/state and show a stale-state notice when the learner changes the scene. Provider failures preserve the question and experiment. Recent conversation is scoped to the same lab and bounded to four exchanges. Conversations currently stay in memory and are not part of mastery records.

## Server configuration

Connection remains deferred until a provider is chosen and configured. No model downloads or paid API calls were made during implementation or validation. Tests use explicit mock providers, never the user's key.

Create `apps/web/.env.local` (ignored by Git) and restart the web server. Use the actual chat-completions endpoint base and model identifier supplied by your provider:

```dotenv
ACADEMY_LLM_ENABLED=1
ACADEMY_LLM_BASE_URL=https://your-provider.example/v1
ACADEMY_LLM_MODEL=your-configured-model-id
ACADEMY_LLM_API_KEY=your-server-only-key
```

The server also accepts existing `KIMI_BASE_URL`, `KIMI_MODEL` and `KIMI_API_KEY` names. Model names are deliberately not assumed. Kimi's documented protocol is POST /v1/chat/completions with a bearer key and model: https://platform.kimi.ai/docs/api/chat . The adapter uses this chat-completions protocol and makes requests only when the learner presses Ask. Configuring an endpoint does not trigger a test request. Provider billing depends on that account; enabling it is an explicit deployment/configuration step.

For an already running local chat-completions-compatible model, use a loopback HTTP base, configured model, `ACADEMY_LLM_LOCAL=1` and `ACADEMY_LLM_ENABLED=1`; no key is required in that local mode. This does not install or start a model. Remote endpoints require HTTPS. Keep credentials server-only; never use NEXT_PUBLIC variables for keys. The root environment template is documentation; Next.js reads the web app's environment files.

## Boundary and verification

GET /api/scene-tutor reports configuration without contacting the provider or exposing credentials. POST requires same origin, bounded JSON, a supported scene and finite parameters. The server recomputes the results, bounds history/output, uses a 45-second timeout and limits requests to four per minute per running server process. It does not accept a provider URL, key, generated JavaScript or arbitrary action from the browser. This local-process limit is not a distributed production quota.

Tests cover missing configuration, invalid origin/state, finite bounds, deterministic recomputation for all scene families, key isolation, declared-action filtering, mock provider forwarding, exact browser state capture, stale answers, guided demonstrations and mobile overflow. They do not establish real-provider latency or answer quality. A live provider smoke test remains pending configuration.

The existing Python `/api/tutor` deterministic mock remains separate. This scene question feature is a functioning provider adapter and guarded UI, not a claim that all nine planned ADK specialists are deployed. Automatic semantic grading and screenshot-based visual understanding are not implemented by this feature.

The learner selected Kimi/Moonshot on 2026-12-11. `apps/web/.env.example` now prepares its verified base URL; copy to `.env.local` and supply the model ID available to the account and its API key locally. The example remains disabled and contains no credential. A provider choice alone is not a successful live connection.

On this working computer, `apps/web/.env.local` has already been prepared with the Kimi base URL, empty key/model fields and `ACADEMY_LLM_ENABLED=0`. Fill `KIMI_MODEL` and `KIMI_API_KEY` locally, set the enable flag to 1 when ready, then restart the web server. The file is ignored by Git; the checked-in example is for new clones. Do not paste credentials into the learner conversation.

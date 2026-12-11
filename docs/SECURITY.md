# Security boundaries
Bind development servers to 127.0.0.1. No accounts or authorization: do not expose this milestone as a public service. CORS allows local academy origins only.
All future API keys must remain backend environment variables; never NEXT_PUBLIC secrets. No model calls or secret values are bundled. .env is ignored.
Learner code editor is text-only; no eval, subprocess or host execution endpoint. A future runner requires disposable isolation, no network, readonly base FS, dropped capabilities, memory/CPU/output/time bounds and no host mounts.
Validated Pydantic inputs reject extras, invalid ranges and nonfinite numbers. API actual results are recomputed. Logs contain event IDs, not secrets or learner prose.
Local progress can be exported. Basic invalid-record validation handles unreadable progress without crashing. A full progress-schema migration and recovery strategy is pending. npm audit after upgrades: zero advisories at installation time; rerun for future releases.

# Agent workflows
Target workflow: retrieve learner → identify objective → check prerequisites → select lesson → explain → validate mathematics → configure visualization → predict → experiment → compare → diagnose → remediate → assess independently → store evidence → recommend next.
Current workflow: select lab → deterministic explanation → adjust parameters → calculate → record prediction error → export. No agent fan-out or model calls.
Future routing should invoke only relevant specialists. Cache explanatory content by lesson/state digest, bound tokens and time, and allow only validated lab-action schemas. Never accept arbitrary JS, shell or code execution instructions from model output.

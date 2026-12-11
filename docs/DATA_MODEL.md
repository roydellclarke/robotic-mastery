# Data model
Web: academy-evidence-v1 localStorage array. Evidence: date (ISO), prediction/actual/error (metres), RobotState (q1/q2 radians; l1/l2 metres). Records also include lab identity and optional FrameState (roll/pitch/yaw radians, XYZ metres). Data remains in this browser and can be exported to JSON.
API: evidence(id PK, created_at ISO UTC, payload JSON text), provisioned by Alembic 0001. Server recomputes numerical observations, avoiding untrusted client actual values. API records are separate from local web data.
Planned learner entities: attempts, assessment answers, skills, misconceptions, remediation, review dates, confidence, prerequisites and projects. No user accounts/authentication or cross-device synchronization in this local-only milestone.

Lesson records: academy-lesson-v1-{id} stores notes, attempts, latest response and latest correctness. Correctness describes a reference practice answer only. Progress export v2 contains evidence plus a lessons object keyed by lesson ID. No independent mastery is inferred, and browser/API synchronization remains pending.

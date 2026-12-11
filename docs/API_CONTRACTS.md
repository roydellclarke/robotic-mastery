# API contracts
Local API: http://127.0.0.1:8100, OpenAPI /docs.
- GET /health → status/local mode, ai_connected=false, ros=mock.
- POST /api/math/fk: {q1,q2,l1,l2} → position, orientation_z, matrix. q±π rad; links [.2,3] m; extra/nonfinite values rejected.
- POST /api/experiments: {state,prediction_x} → 201 id, recomputed actual_x/error and mastery_status=not_assessed.
- GET /api/experiments → ordered API evidence records.
- POST /api/tutor: {state,question} → explicitly deterministic explanation and numerical_state, no model call/actions.
LabAction model is an initial schema only; execution endpoint is not exposed. Browser currently computes locally and does not call this API.

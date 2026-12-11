# Acceptance tests
- Mathematical: known FK, positive-determinant orthogonal rotations, inverse/composition identity, both IK branches, unreachable targets, finite-difference Jacobian and singular straight arm.
- Python: Hypothesis pose/IK invariants, numerical Jacobian, reachability and validated evidence endpoint.
- Browser: Canvas loads; slider changes numbers; prediction records persist across reload; coordinate tab/camera work; 390px layout has no horizontal overflow.
- Build: Next.js production compile and strict TS.
- Manual visual: inspect desktop/mobile screenshots for clipping and meaningful 3D rendering.
Unsupported features (quaternions, trajectories, dynamics, ROS and grading) are not counted as passing. Actual command results are recorded in PROGRESS.md.

Course checks: all 50 formula strings render with strict KaTeX; 47 numerical practice answers agree with independently written reference calculations; conceptual checks distinguish ROS interface/configuration choices. All 50 checked-in reference snippets compile and execute in the test environment (ROS commands remain comments). Browser checks visit all 50 reading pages and verify substantive explanations, worked results and code. Practice feedback, saved notes, reading/lab switching and workbook section navigation are exercised.

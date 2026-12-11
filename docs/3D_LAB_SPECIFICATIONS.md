# Laboratory specifications
## 01 Coordinate frames — implemented
World and local triads, cube, orbit camera, roll/pitch/yaw and XYZ translation. Equations pW=R pL+t, live 4×4 matrix. Predict axis movement under one rotation; check orthogonality and compare world versus local axes. Reset supported.
## 12 Two-link FK — implemented
Hierarchical joints/links, ±180° joint sliders, 0.2–3 m lengths, reachable annulus, world/tool frames, four camera presets, animated joint, step/reset, position/orientation readouts and equations. Predict hand X position, compare and record. No mastery grade.
## Remaining 26 — planned
Vectors/trigonometry/dot-cross; matrix/local-frame/rotation/Euler/gimbal/quaternion/homogeneous variants; prismatic and 3-link; DH, 6-axis, analytical and numerical IK; Jacobian/singularity/workspace; trajectories/cubic/quintic; inertia/gravity/Lagrange/Newton–Euler/PID and full stack. Each needs objectives, equations, controls, constraints, prediction, reset, assessment and tests before release.

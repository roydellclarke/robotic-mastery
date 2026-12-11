# Core curriculum

Status: all 50 lessons have substantive first-edition instructional materials, equations/technical walkthroughs, worked cases, misconception notes, practice with explained solutions and reference code. Source data: apps/web/lib/course-materials.json, authored by scripts/content/author_materials.py. Independent mastery rubrics and most dedicated simulations remain planned.

Create a 50-lesson core curriculum organized into eight phases.

### Phase 1 — Mathematical foundations

Lessons 1–7:

1. Scalars, vectors and coordinate systems.
2. Degrees, radians and trigonometry.
3. Dot products, cross products and projections.
4. Matrices and linear transformations.
5. Matrix multiplication and inverses.
6. Derivatives, partial derivatives and velocity.
7. Rigid bodies, joints and degrees of freedom.

### Phase 2 — Spatial representation

Lessons 8–14:

8. Position, orientation and pose.
9. Local and global coordinate frames.
10. Three-dimensional rotation matrices.
11. Euler angles and rotation order.
12. Axis-angle representation.
13. Quaternions and gimbal lock.
14. Homogeneous transformation matrices.

### Phase 3 — Analytical robotics kinematics

Lessons 15–22:

15. Robot anatomy and joint types.
16. Configuration space and workspace.
17. Standard Denavit–Hartenberg parameters.
18. Modified Denavit–Hartenberg parameters.
19. Two-link forward kinematics.
20. Six-axis forward kinematics and product of exponentials.
21. Analytical inverse kinematics.
22. Multiple solutions and joint constraints.

### Phase 4 — Differential and numerical kinematics

Lessons 23–29:

23. Joint and Cartesian velocities.
24. Geometric Jacobian.
25. Analytical Jacobian.
26. Finite-difference Jacobian verification.
27. Singularities and manipulability.
28. Newton–Raphson inverse kinematics.
29. Pseudoinverse and damped least squares.

### Phase 5 — Trajectory planning

Lessons 30–35:

30. Paths versus trajectories.
31. Cubic joint-space interpolation.
32. Quintic interpolation.
33. Cartesian interpolation, LERP and SLERP.
34. Workspace, collision and joint constraints.
35. Time scaling and trajectory validation.

### Phase 6 — Robot dynamics

Lessons 36–41:

36. Mass, centre of mass and inertia.
37. Force, gravity and torque.
38. Kinetic and potential energy.
39. Lagrangian dynamics.
40. Recursive Newton–Euler dynamics.
41. Forward and inverse dynamics.

### Phase 7 — Feedback control

Lessons 42–45:

42. Open-loop and closed-loop systems.
43. PID joint control.
44. Gravity compensation and computed-torque control.
45. Sensors, actuators and motor-control architecture.

### Phase 8 — ROS 2 integration

Lessons 46–50:

46. Nodes, topics, services and actions.
47. Packages, colcon, launch files and YAML.
48. URDF, Xacro, TF2 and RViz.
49. Gazebo, ros2_control and MoveIt 2.
50. Integrated simulated robotic manipulation capstone.

Add optional specializations after the core program:

- Mobile robot kinematics.
- Differential-drive robots.
- Odometry.
- Sensor fusion.
- SLAM.
- Nav2.
- Autonomous navigation.
- Robot perception.
- AI-assisted robotic planning.

Create a prerequisite dependency graph rather than treating the curriculum as a rigid linear sequence.

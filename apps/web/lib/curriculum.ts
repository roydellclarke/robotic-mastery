import { conceptPrerequisites } from "./concept-dependencies";
export const phases = [
  {
    name: "Mathematical foundations",
    titles: [
      "Scalars, vectors & coordinate systems",
      "Degrees, radians & trigonometry",
      "Dot products, cross products & projections",
      "Matrices & linear transformations",
      "Matrix multiplication & inverses",
      "Derivatives, partial derivatives & velocity",
      "Rigid bodies, joints & degrees of freedom",
    ],
  },
  {
    name: "Spatial representation",
    titles: [
      "Position, orientation & pose",
      "Local & global coordinate frames",
      "3D rotation matrices",
      "Euler angles & rotation order",
      "Axis-angle representation",
      "Quaternions & gimbal lock",
      "Homogeneous transformation matrices",
    ],
  },
  {
    name: "Analytical kinematics",
    titles: [
      "Robot anatomy & joint types",
      "Configuration space & workspace",
      "Standard DH parameters",
      "Modified DH parameters",
      "Two-link forward kinematics",
      "Six-axis kinematics & product of exponentials",
      "Analytical inverse kinematics",
      "Multiple solutions & joint constraints",
    ],
  },
  {
    name: "Differential & numerical kinematics",
    titles: [
      "Joint & Cartesian velocities",
      "Geometric Jacobian",
      "Analytical Jacobian",
      "Finite-difference Jacobian verification",
      "Singularities & manipulability",
      "Newton–Raphson inverse kinematics",
      "Pseudoinverse & damped least squares",
    ],
  },
  {
    name: "Trajectory planning",
    titles: [
      "Paths versus trajectories",
      "Cubic joint-space interpolation",
      "Quintic interpolation",
      "Cartesian interpolation, LERP & SLERP",
      "Workspace, collision & joint constraints",
      "Time scaling & trajectory validation",
    ],
  },
  {
    name: "Robot dynamics",
    titles: [
      "Mass, centre of mass & inertia",
      "Force, gravity & torque",
      "Kinetic & potential energy",
      "Lagrangian dynamics",
      "Recursive Newton–Euler dynamics",
      "Forward & inverse dynamics",
    ],
  },
  {
    name: "Feedback control",
    titles: [
      "Open-loop & closed-loop systems",
      "PID joint control",
      "Gravity compensation & computed-torque control",
      "Sensors, actuators & motor-control architecture",
    ],
  },
  {
    name: "ROS 2 integration",
    titles: [
      "Nodes, topics, services & actions",
      "Packages, colcon, launch files & YAML",
      "URDF, Xacro, TF2 & RViz",
      "Gazebo, ros2_control & MoveIt 2",
      "Integrated simulated manipulation capstone",
    ],
  },
];
let n = 0;
export const lessons = phases.flatMap((p, phase) =>
  p.titles.map((title) => ({
    id: ++n,
    title,
    phase,
    available: [9, 19].includes(n),
    lab: n === 9 ? "frames" : n === 19 ? "robot" : null,
    prerequisites: conceptPrerequisites[n] || [],
  })),
);

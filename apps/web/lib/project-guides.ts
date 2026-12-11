export const projectGuides = [
  {
    title: "Coordinate transformation explorer",
    lessons: [1, 4, 5, 8, 9, 10, 14],
    brief:
      "Build and explain a chain of world, base and tool frames. Your program should map a point in tool coordinates into world coordinates and recover the original point with an inverse transform.",
    deliverables: [
      "Declare column vectors, frame names, metres and radians.",
      "Implement transform composition and inversion, with a numerical example.",
      "Record predictions before changing a rotation or translation in the coordinate-frame lab.",
    ],
    checks: [
      "Verify every rotation has RᵀR≈I and det(R)≈1.",
      "Check T⁻¹(Tp)≈p for multiple points.",
      "Change transformation order and explain why the result changes.",
    ],
    fault:
      "Introduce a translation in the wrong frame. Explain the position error and demonstrate the corrected multiplication order.",
  },
  {
    title: "Two-link forward and inverse kinematics",
    lessons: [16, 19, 21, 22, 26],
    brief:
      "Implement planar two-link FK from projections, then solve a target position with both elbow branches. Separate algebraic reachability from joint-limit feasibility.",
    deliverables: [
      "Derive x, y and tool orientation from joint angles.",
      "Implement IK with unreachable-target handling and branch enumeration.",
      "Compare your FK results against the existing two-link lab at at least five configurations.",
    ],
    checks: [
      "Use straight, right-angle and folded configurations with independently known results.",
      "Verify each IK candidate by reconstructing its target with FK.",
      "Test a target outside the outer radius and one inside the inner radius.",
    ],
    fault:
      "Replace q₁+q₂ with q₂ in link 2. Predict which cases conceal the bug and choose a case that exposes it.",
  },
  {
    title: "A three-dimensional robot with DH parameters",
    lessons: [7, 10, 14, 15, 17, 18],
    brief:
      "Describe a simple 3D serial mechanism using one explicitly declared DH convention. Explain the placement of every frame and distinguish kinematic transforms from visual mesh offsets.",
    deliverables: [
      "Draw axes and declare standard or Craig modified DH with exact transform order.",
      "Build a parameter table and compute the full chain.",
      "Document joint types, zero configuration, fixed tool offset and units.",
    ],
    checks: [
      "Compare individual rows against one-parameter special cases.",
      "Check the zero-pose tool location by direct geometry.",
      "Verify every resulting transform has a proper rotation block and invertible rigid-body form.",
    ],
    fault:
      "Use a modified DH row with standard multiplication order. Show the changed endpoint and explain the convention mismatch.",
  },
  {
    title: "Six-axis manipulator and numerical IK",
    lessons: [20, 23, 24, 25, 26, 28, 29],
    brief:
      "Use a documented six-axis model to compute pose and solve a constrained target numerically. Keep the residual, Jacobian and frame conventions compatible.",
    deliverables: [
      "Document the home pose, screw axes or DH model and joint bounds.",
      "Implement bounded iterations with explicit residual, step size, iteration limit and failure reason.",
      "Compare multiple initial guesses and report different successful branches where found.",
    ],
    checks: [
      "Verify Jacobians against finite differences over several configurations.",
      "Reconstruct converged target poses with FK.",
      "Report residuals for failures instead of labelling every failure unreachable.",
    ],
    fault:
      "Reverse the residual sign while leaving the update unchanged. Explain the diverging behaviour and repair it.",
  },
  {
    title: "Singularity-aware trajectory planner",
    lessons: [27, 29, 30, 31, 32, 33, 34, 35],
    brief:
      "Construct a timed joint trajectory and measure how close it comes to a kinematic singularity. Validate geometry and timing separately.",
    deliverables: [
      "Implement cubic and quintic progress functions with boundary derivatives.",
      "Track joint bounds, rate limits, acceleration limits and the smallest singular value.",
      "Compare uniform time scaling with damping or replanning near a weak task direction.",
    ],
    checks: [
      "Verify endpoint position, velocity and the intended acceleration conditions.",
      "Show that doubling duration halves rates and quarters accelerations.",
      "Check intermediate states rather than only start and goal.",
    ],
    fault:
      "Supply reachable endpoints with an invalid intermediate waypoint. Show why endpoint checks alone passed and how your validator catches it.",
  },
  {
    title: "Dynamics and simulated feedback controller",
    lessons: [36, 37, 38, 39, 40, 41, 42, 43, 44, 45],
    brief:
      "Simulate a single joint or pendulum before extending to a coupled arm. Compare open-loop, feedback and model-compensated responses with clearly declared assumptions.",
    deliverables: [
      "Derive the inertia and gravity terms with an explicit angle reference.",
      "Integrate forward dynamics with a recorded time step.",
      "Compare PID with gravity compensation under load changes and actuator saturation.",
    ],
    checks: [
      "Check a known static holding torque and a zero-gravity acceleration case.",
      "Repeat with a smaller integration time step and compare results.",
      "Measure tracking error, overshoot and actuator saturation; test integral anti-windup.",
    ],
    fault:
      "Double the payload while retaining the original gravity model. Explain the residual error and show how feedback and model correction differ.",
  },
  {
    title: "ROS 2 simulated pick-and-place",
    lessons: [46, 47, 48, 49, 50],
    brief:
      "In a separate Linux simulation environment, connect the robot description, state feedback, motion planner and simulated controller into a reproducible manipulation task.",
    deliverables: [
      "Record ROS, Gazebo and package versions and provide reproducible launch/configuration files.",
      "Verify the world-to-tool frame chain and a known zero-pose result.",
      "Log a simulated approach, grasp, retreat and placement sequence with explicit success criteria.",
    ],
    checks: [
      "Inspect action results and timestamp-aligned tracking error, not just animation.",
      "Measure placement and orientation error against declared tolerances.",
      "Demonstrate cancellation and diagnose a deliberately wrong tool offset.",
    ],
    fault:
      "Offset the tool frame by a known amount. Locate the error using numerical transforms and simulated feedback before rerunning the task.",
  },
];

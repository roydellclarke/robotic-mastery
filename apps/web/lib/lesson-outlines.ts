/** Author-written lesson planning notes. These are not completed lessons or assessments. */
export const lessonOutlines: Record<
  number,
  { objective: string; experiment: string; question: string }
> = Object.fromEntries(
  [
    [
      "Distinguish a scalar from a vector and express a vector in a named coordinate frame.",
      "Move a vector endpoint and compare its components and magnitude.",
      "Why can the same physical vector have different coordinate components?",
    ],
    [
      "Convert between degrees and radians using arc length divided by radius.",
      "Move a point around a unit circle and compare angle, sine and cosine.",
      "Why does one complete turn equal 2π radians?",
    ],
    [
      "Use dot products for projection and cross products for perpendicular direction.",
      "Vary the angle between two vectors and compare their dot and cross products.",
      "What happens to each product when the vectors are parallel?",
    ],
    [
      "Interpret matrix columns as transformed basis vectors.",
      "Transform a grid and compare rotations, scaling and shear.",
      "Which transformations preserve both lengths and angles?",
    ],
    [
      "Compose transformations in the correct order and undo them with inverses.",
      "Apply two transformations in opposite orders and compare the results.",
      "Why is the inverse of AB equal to B⁻¹A⁻¹?",
    ],
    [
      "Relate derivatives to instantaneous velocity and partial derivatives to one changing input.",
      "Compare a tangent slope with progressively smaller finite differences.",
      "Why must other independent variables stay fixed in a partial derivative?",
    ],
    [
      "Count independent joint coordinates and distinguish rigid links from joints.",
      "Assemble revolute and prismatic joints and inspect allowed motions.",
      "Does adding a joint always add an independent end-effector direction?",
    ],
    [
      "Distinguish position, orientation and their combined pose.",
      "Translate and rotate a body independently and inspect which pose terms change.",
      "Can two bodies have the same position but different poses?",
    ],
    [
      "Express a local frame pose in world coordinates.",
      "Rotate and translate the local triad while inspecting its homogeneous transform.",
      "Which matrix entries move the origin, and which orient the axes?",
    ],
    [
      "Build a proper 3D rotation matrix from orthonormal axes.",
      "Rotate basis vectors and verify RᵀR = I and det(R) = +1.",
      "Why is an orthogonal matrix with determinant −1 not a proper rotation?",
    ],
    [
      "Declare fixed or moving axes and track rotation order explicitly.",
      "Compare RzRyRx with RxRyRz using the same angles.",
      "Why do rotations about different axes generally fail to commute?",
    ],
    [
      "Describe orientation using a unit axis and a rotation angle.",
      "Vary an arbitrary rotation axis and compare the result with Rodrigues’ formula.",
      "Why must the rotation axis be normalized?",
    ],
    [
      "Separate Euler chart singularities from physical manipulator singularities.",
      "Compare Euler angle changes and quaternion interpolation near pitch ±90°.",
      "Do quaternions remove a robot’s physical kinematic singularities?",
    ],
    [
      "Compose rotation and translation using a 4×4 homogeneous transform.",
      "Chain two coordinate frames, then apply the inverse transform.",
      "Why does the inverse translation equal −Rᵀt rather than simply −t?",
    ],
    [
      "Identify links, revolute joints and prismatic joints in a serial robot.",
      "Compare a joint that rotates with one that translates.",
      "How do the units of revolute and prismatic joint coordinates differ?",
    ],
    [
      "Distinguish joint configurations from reachable positions in task space.",
      "Sample configurations and plot their end-effector positions.",
      "Can two different configurations reach the same point?",
    ],
    [
      "Assign frames and apply one explicitly declared standard DH convention.",
      "Edit a, α, d and θ and inspect Rz(θ)Tz(d)Tx(a)Rx(α).",
      "Why must a DH table be accompanied by its convention and indexing?",
    ],
    [
      "Apply Craig modified DH without substituting standard DH multiplication order.",
      "Compare modified Rx(αᵢ₋₁)Tx(aᵢ₋₁)Rz(θᵢ)Tz(dᵢ) with standard DH.",
      "Why can identical-looking parameter tables describe different chains?",
    ],
    [
      "Derive planar two-link tool position from link projections.",
      "Change each joint angle and compare the shared 3D and numerical state.",
      "Why is the second link’s world angle q₁ + q₂?",
    ],
    [
      "Compute a six-axis pose using a serial transform chain or product of exponentials.",
      "Change one screw-axis coordinate and inspect the resulting tool pose.",
      "What information is encoded by the home pose and screw axes?",
    ],
    [
      "Solve supported inverse kinematics geometrically and verify solutions with FK.",
      "Move a planar target and compare elbow-up and elbow-down branches.",
      "How does the cosine rule reveal unreachable targets?",
    ],
    [
      "Select valid IK branches under joint bounds and continuity requirements.",
      "Move a target through a path and compare valid solution branches.",
      "Why can a reachable Cartesian point still violate joint constraints?",
    ],
    [
      "Map joint rates into instantaneous Cartesian motion.",
      "Command one joint rate at a time and inspect the tool velocity vector.",
      "Why can the same joint rates yield different tool velocities at different poses?",
    ],
    [
      "Derive geometric Jacobian columns from joint axes and lever arms.",
      "Display each joint’s linear and angular velocity contribution.",
      "Why is a revolute joint’s linear column z × (p_tool − p_joint)?",
    ],
    [
      "Relate joint rates to rates of chosen orientation coordinates.",
      "Compare angular velocity with Euler angle rates at the same pose.",
      "Why are angular velocity and Euler angle rates generally different?",
    ],
    [
      "Verify an analytical Jacobian using finite differences.",
      "Sweep the perturbation size and compare truncation and rounding errors.",
      "Why can making the perturbation extremely small worsen the estimate?",
    ],
    [
      "Identify loss of task-space velocity directions through rank and singular values.",
      "Straighten a planar arm and inspect its velocity ellipse and smallest singular value.",
      "Why is determinant alone insufficient for a nonsquare Jacobian?",
    ],
    [
      "Use a compatible residual and Jacobian for iterative IK root finding.",
      "Change the initial guess and observe convergence, failure and branch selection.",
      "Why does the update sign depend on the definition of pose error?",
    ],
    [
      "Compare minimum-norm pseudoinverse steps with damped least squares.",
      "Approach a singular pose and vary damping while tracking residual and joint step size.",
      "What accuracy-versus-step-size tradeoff does damping introduce?",
    ],
    [
      "Separate the geometric path from the timing used to traverse it.",
      "Apply different time scalings to the same geometric path.",
      "Can two motions share a path but have different velocities?",
    ],
    [
      "Derive a cubic interpolant from endpoint position and velocity constraints.",
      "Vary motion duration and plot position, velocity and acceleration.",
      "Does a cubic with zero endpoint velocity also guarantee zero endpoint acceleration?",
    ],
    [
      "Derive a quintic interpolant with endpoint position, velocity and acceleration constraints.",
      "Compare cubic and quintic boundary behaviour using matched endpoints.",
      "Why are six coefficients needed for six independent boundary conditions?",
    ],
    [
      "Interpolate translation with LERP and orientation with quaternion SLERP.",
      "Compare shortest-path SLERP with normalized linear quaternion interpolation.",
      "Why should quaternion endpoint signs be checked before interpolation?",
    ],
    [
      "Validate trajectories against reachability, joint limits and collisions.",
      "Place an obstacle between reachable endpoints and inspect the intermediate path.",
      "Why do reachable endpoints not guarantee a feasible path?",
    ],
    [
      "Adjust trajectory timing while checking rate and acceleration bounds.",
      "Stretch trajectory duration and compare peak joint velocity and acceleration.",
      "How do velocity and acceleration scale when duration doubles?",
    ],
    [
      "Distinguish mass, centre of mass and inertia about a specified frame.",
      "Move a mass away from an axis and compare rotational inertia.",
      "Why does inertia depend on both mass distribution and the reference axis?",
    ],
    [
      "Calculate torque from a force and a lever arm in a consistent frame.",
      "Change the load direction and lever-arm angle while inspecting r × F.",
      "When can a large force produce zero torque about a joint?",
    ],
    [
      "Calculate kinetic and gravitational potential energy for a robot model.",
      "Change link speed and height while tracking energy contributions.",
      "Why does translational kinetic energy depend on speed squared?",
    ],
    [
      "Derive equations of motion from L = K − V using generalized coordinates.",
      "Compare Euler–Lagrange terms with the motion of a simple pendulum.",
      "Why does differentiating energy lead to equations for joint torque?",
    ],
    [
      "Propagate link motion outward and forces and torques inward.",
      "Trace a Newton–Euler recursion on a simple serial chain.",
      "Why must the inward force pass start at the tool end?",
    ],
    [
      "Distinguish computing acceleration from torque and torque from prescribed motion.",
      "Compare forward and inverse dynamics under the same declared model.",
      "Which quantities are inputs in each direction of the dynamics problem?",
    ],
    [
      "Explain how feedback changes a system’s response to disturbances.",
      "Compare open-loop and closed-loop responses to the same simulated disturbance.",
      "Why can a correct open-loop command still miss its target?",
    ],
    [
      "Interpret proportional, integral and derivative feedback terms.",
      "Tune a simulated joint controller and compare overshoot, settling and steady-state error.",
      "Why can integral action cause windup when an actuator saturates?",
    ],
    [
      "Separate gravity compensation from model-based computed-torque feedback.",
      "Compare tracking with and without model compensation under parameter mismatch.",
      "Why does an inaccurate model affect a computed-torque controller?",
    ],
    [
      "Trace sensing, actuation and control timing through the motor-control stack.",
      "Introduce simulated sensor noise, actuator saturation and delay.",
      "How can a delayed measurement destabilize otherwise reasonable feedback?",
    ],
    [
      "Choose ROS 2 topics, services or actions for a communication requirement.",
      "Inspect a simulated publisher, request-response service and long-running action.",
      "Why is an action suitable for a task that needs cancellation and feedback?",
    ],
    [
      "Organize a ROS workspace into packages, builds, launch files and parameters.",
      "Trace how a launch file starts nodes and supplies YAML parameters.",
      "How do package source files differ from generated build and install outputs?",
    ],
    [
      "Describe a robot with URDF/Xacro and inspect its frame tree in RViz.",
      "Compare visual geometry, collision geometry, inertial data and TF transforms.",
      "Why can a robot look correct while its TF tree is still wrong?",
    ],
    [
      "Explain the boundaries between physics, controllers and motion planning.",
      "Trace a planned trajectory through MoveIt 2, ros2_control and simulated joint feedback.",
      "Which component plans motion, and which applies simulated control commands?",
    ],
    [
      "Integrate planning, simulation, control and verification in a manipulation task.",
      "Plan and diagnose a simulated pick-and-place sequence with explicit success checks.",
      "What evidence demonstrates correct execution beyond a successful-looking animation?",
    ],
  ].map(([objective, experiment, question], index) => [
    index + 1,
    { objective, experiment, question },
  ]),
);

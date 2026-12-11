import { spatialLessons } from "./spatial-lessons";
import { transformLessons } from "./transform-lessons";
import { advancedLessons } from "./advanced-spatial-lessons";
import { engineeringLessons } from "./engineering-lessons";
export type DeepCourse = {
  question: string;
  bridges: string[];
  worked: string[];
  limits: string[];
  insight: string;
  experiment: string;
};
export const deepCourse: Record<number, DeepCourse> = {};
for (const l of Object.values(spatialLessons))
  deepCourse[l.course] = {
    question: l.why.problem,
    bridges: [...l.steps, ...l.technical],
    worked: l.example,
    limits: [l.limit, l.repair],
    insight: l.insight,
    experiment:
      "Launch the linked spatial experiment. Predict the effect before changing one input; compare the calculated coordinates with the actual scene.",
  };
for (const l of [
  ...Object.values(transformLessons),
  ...Object.values(advancedLessons),
]) {
  if (!deepCourse[l.course])
    deepCourse[l.course] = {
      question: l.why,
      bridges: [...l.steps, ...l.technical],
      worked: l.example,
      limits: [l.boundary, l.repair],
      insight: l.insight,
      experiment: l.animation,
    };
}
const engineeringMap: Record<number, string> = {
  6: "derivative",
  7: "revolute",
  15: "rrp",
  19: "planar2",
  20: "six-axis",
  23: "chain",
  24: "j5",
  26: "j2",
  27: "j8",
  28: "j10",
  29: "j7",
  37: "j11",
};
for (const [id, key] of Object.entries(engineeringMap)) {
  const l = engineeringLessons[key];
  deepCourse[+id] = {
    question: l.why,
    bridges: [...l.steps, ...l.technical],
    worked: l.example,
    limits: [l.limit, l.repair],
    insight: l.insight,
    experiment: l.notice,
  };
}
function add(
  id: number,
  question: string,
  bridges: string[],
  worked: string[],
  limits: string[],
  insight: string,
  experiment: string,
) {
  deepCourse[id] = { question, bridges, worked, limits, insight, experiment };
}
add(
  2,
  "Why must the derivative of a rotating link use radians?",
  [
    "An angle can be measured by arc length s divided by circle radius r: θ=s/r. If you double both lengths, the ratio stays fixed. Radians therefore measure the geometry of the turn independently of circle size.",
    "A complete circumference is 2πr, so one revolution is 2π radians and also 360 degrees. Divide both descriptions by 360: 1°=π/180 rad. Convert the number before applying a trigonometric function.",
    "The limit sin h/h=1 assumes h is in radians. If input d is in degrees, q=(π/180)d and dx/dd=(dx/dq)(π/180). Omitting this factor makes a sensitivity about 57.3 times too large.",
  ],
  [
    "For a 2 m link at 90°, convert q=90π/180=π/2 rad. Its X projection is 2 cos(π/2)=0 m.",
    "For a 1° perturbation, h=π/180≈0.0174533 rad. The predicted X change is (−2 m/rad)(0.0174533 rad)=−0.0349066 m. The exact value 2 cos(91°)≈−0.0349048 m is close.",
    "Using h=1 directly as radians would predict −2 m, a completely different experiment.",
  ],
  [
    "At zero angle, sine is zero and cosine one. A full 2π turn returns to the same orientation.",
    "Degree fields are a presentation choice; the numerical engine stores radians.",
  ],
  "Changing angle units changes the numerical scale of a derivative, not the physical motion.",
  "Use the derivative lab to compare a 1° increment with 0.0174533 rad.",
);
add(
  16,
  "How can a point be in the workspace but still fail a requested orientation?",
  [
    "A configuration is the complete vector of independent joint coordinates. A workspace is the set of task outputs obtained by mapping allowed configurations through forward kinematics. They are different sets with different units and dimensions.",
    "For a two-link planar arm with unrestricted revolute angles, the base-to-tool distance r follows the triangle inequality: |L₁−L₂|≤r≤L₁+L₂. The upper boundary comes from aligned links; the lower boundary from folded links.",
    "A reachable-position workspace asks whether at least one configuration reaches a point. A dexterous workspace additionally demands a declared set of orientations at that point. Two joints cannot generally satisfy independent X,Y and tool-angle demands.",
  ],
  [
    "With L₁=1.2 m and L₂=0.8 m, the unrestricted radial interval is [0.4,2.0] m. A target 1 m from the base is position-reachable.",
    "At target (2,0) m, both links must align with +X. Their final orientation is constrained to 0° modulo a turn; a separately requested 90° tool angle is impossible.",
    "A target at the base has r=0<0.4 m and is unreachable even though it lies inside the outer reach circle.",
  ],
  [
    "Joint limits, obstacles and orientation constraints shrink feasible outputs. The simple annulus assumes none of these additional restrictions.",
    "A point cloud is only a sampled approximation; missing samples are not a proof of unreachability.",
  ],
  "Task feasibility depends on the exact task and constraints, not just the number of motors.",
  "Use the 2R workshop to request a point outside the outer radius and inspect the explicit unreachable result.",
);
add(
  17,
  "Where do the four standard DH parameters enter a rigid transform?",
  [
    "Choose each joint axis as a Z axis and a common normal as X. A frame convention is a modelling decision; record it before writing a matrix. Standard DH uses the ordered local sequence Rz(θ) Tz(d) Tx(a) Rx(α).",
    "For column vectors, the composed matrix is A=Rz(θ)Tz(d)Tx(a)Rx(α). It maps the next-frame coordinates into the preceding frame. Its rotation is Rz(θ)Rx(α) and its origin is [a cos θ,a sin θ,d].",
    "θ is rotation about predecessor Z, d is translation along it, a is common-normal distance and α is twist about the resulting X. θ/α are radians and a/d metres.",
    "A revolute joint varies θ while its fixed structural dimensions stay fixed. A prismatic joint varies d. Multiply A₁A₂… in chain order; do not add translations expressed in different frames.",
  ],
  [
    "Take θ=90°,d=0.3 m,a=1 m,α=0. The origin is [0,1,0.3] m and the rotation is a +90° Z turn.",
    "The homogeneous matrix has rows [0,−1,0,0],[1,0,0,1],[0,0,1,0.3],[0,0,0,1]. Apply it to next-frame [1,0,0,1]: output is [0,2,0.3,1].",
    "The output contains both the transformed local offset and the frame origin. It is not obtained by simply copying a into world X.",
  ],
  [
    "Parallel or intersecting axes can leave frame-placement choices; document them rather than implying DH frames are unique.",
    "A parameter table is valid only with its declared transform convention.",
  ],
  "A DH table is a compact declared frame construction, not a replacement for understanding frame composition.",
  "Reproduce the example in homogeneous composition, rotating the child offset before adding it.",
);
add(
  18,
  "Why can two correct DH tables for one robot look different?",
  [
    "Modified DH attaches frames differently and changes factor order. One common modified convention is Rx(αᵢ₋₁) Tx(aᵢ₋₁) Rz(θᵢ) Tz(dᵢ). State this exact convention instead of using the word modified alone.",
    "The a and α subscripts refer to the preceding link in this convention. Moving a factor across a rotation generally changes the transform; matrices do not commute.",
    "To compare models, compute the same physical base-to-tool pose with any necessary fixed base/tool frame transforms. Individual intermediate matrices need not match if their attached frames differ.",
  ],
  [
    "Set a=1 m,α=0,θ=90°,d=0. Standard order gives frame origin [0,1,0] m because its X offset is rotated by θ.",
    "The stated modified order Tx(1)Rz(90°) gives origin [1,0,0] m. This is expected for these differently placed frames; the same parameter numbers do not describe identical transforms.",
    "Write both ordered factors and map a known point. If you change a table convention, rebuild frame placement and indices rather than only renaming the table.",
  ],
  [
    "Some texts use different modified conventions. The factor sequence and frame drawing are the actual specification.",
    "A final pose comparison must include the same physical tool and base.",
  ],
  "Equivalent robot models can have different internal frame descriptions; compare physical outputs under a declared conversion.",
  "Use the frame-chain lab to reverse rotation and translation order and inspect the changed origin.",
);
add(
  21,
  "How do geometry and branch choices produce inverse kinematics?",
  [
    "Forward kinematics maps known angles to position. Inverse kinematics starts with position and seeks angles satisfying the same equations; there may be zero, one or several solutions.",
    "For the planar triangle, r²=L₁²+L₂²+2L₁L₂cos q₂. Solve c₂=(x²+y²−L₁²−L₂²)/(2L₁L₂). If |c₂|>1 beyond numerical tolerance, no real elbow angle exists.",
    "Choose q₂=±acos c₂ for elbow branches. Then q₁=atan2(y,x)−atan2(L₂sin q₂,L₁+L₂cos q₂). The second term removes the triangle’s internal offset from the target bearing.",
  ],
  [
    "With unit links and target (1,1) m, c₂=(2−1−1)/2=0. Thus q₂=±90°.",
    "For +90°, q₁=45°−45°=0°. For −90°, q₁=45°−(−45°)=90°. Forward substitution gives (1,1) m for both branches.",
    "Target (3,0) m gives c₂=(9−2)/2=3.5, outside [−1,1]. Clamping it to 1 would disguise a genuinely unreachable target.",
  ],
  [
    "Small tolerance clamping corrects floating-point drift at a boundary, not arbitrary unreachability.",
    "At equal-link folding to the base, a family of shoulder angles may reach the same point; atan2(0,0) alone does not characterize the family.",
  ],
  "An inverse answer is a candidate that must be verified through forward kinematics and constraints.",
  "Use the IK workshop to compare both branches and their forward residuals.",
);
add(
  22,
  "Why is a mathematically valid IK solution sometimes unusable?",
  [
    "The inverse equations describe geometry. A usable configuration must also satisfy joint limits, collision constraints and a consistent angle representation.",
    "Angles differing by 2π have the same orientation but may represent different cable winding or physical joint travel. Choose a representative compatible with declared limits.",
    "Evaluate every branch, reject violating configurations and verify the remaining forward residual. For a sequence of targets, continuity matters: switching branches can create a large joint jump even for a small tool displacement.",
  ],
  [
    "For unit links at (1,1), solutions are [0°,90°] and [90°,−90°]. Suppose the elbow limit is [0°,150°].",
    "The second branch violates the negative elbow bound and is rejected despite its zero position error. The first branch remains feasible under that bound.",
    "If the shoulder is also limited to [20°,80°], neither listed solution is allowed. A zero-residual unconstrained answer must not be labelled a feasible plan.",
  ],
  [
    "Collision feasibility requires geometry and environment information; joint limits alone cannot establish it.",
    "A numerical solver ending inside bounds still needs a residual check.",
  ],
  "Geometric solution, constraint feasibility and continuous motion are separate checks.",
  "Inspect both IK branches, then write a limit test that rejects the negative elbow branch.",
);
add(
  25,
  "Why are Euler angle rates different from angular velocity?",
  [
    "A geometric Jacobian maps joint rates to a physical twist: linear velocity v and angular velocity ω, both expressed in a declared frame. An analytical Jacobian maps to derivatives of chosen pose coordinates.",
    "For ZYX Euler angles, ω=B(roll,pitch,yaw)[yaẇ,pitcḣ,roll̇]. The columns are the current physical axes for each angle rate. They generally are not the fixed unit basis.",
    "To obtain Euler rates from ω, solve B ṙ=ω only where B is invertible. At pitch ±90°, yaw and roll axes align, so B loses rank even if the robot itself retains motion freedom.",
    "Therefore the analytical orientation rows involve B⁻¹ times the geometric angular rows. A representation singularity and a manipulator task singularity are different failures.",
  ],
  [
    "At roll=pitch=yaw=0, the yaw/pitch/roll axes are Z/Y/X. A pure yaw rate 0.5 rad/s produces ω=[0,0,0.5] rad/s.",
    "At pitch=90°, the roll axis aligns opposite the yaw axis for this convention. Equal positive yaw and roll rates can cancel their physical contribution.",
    "No inverse B can recover unique three-angle rates at that alignment. A quaternion representation can avoid this Euler-coordinate failure, but cannot repair a robot’s lost physical task direction.",
  ],
  [
    "Pose-coordinate order and world/body expression must be declared before comparing Jacobians.",
    "A quaternion has four constrained components, so its component derivative map is not simply a 3×3 Euler map.",
  ],
  "A physical twist and a vector of orientation-coordinate rates are related but distinct mathematical objects.",
  "Open gimbal lock and compare the rate-map rank with the six-axis robot’s geometric position and angular columns.",
);
add(
  30,
  "What does adding time change about a geometric path?",
  [
    "A path is a curve q(s) or p(s) indexed by a dimensionless path parameter s. A trajectory chooses s(t), assigning a time to each location on that curve.",
    "For one joint q(s)=q₀+(qf−q₀)s, the chain rule gives q̇=(qf−q₀)ṡ and q̈=(qf−q₀)s̈. More general curved paths add a qss ṡ² acceleration term.",
    "The same geometric curve can be traversed slowly, rapidly, with a pause, or in reverse. Its reachable positions stay the same while velocity, acceleration and torque requirements change.",
  ],
  [
    "Turn a link from 0 to π/2 rad using s=t/T. At T=2 s the constant rate is (π/2)/2=π/4≈0.7854 rad/s.",
    "With T=4 s the same angles are visited at half the rate. A stationary hold joined to the linear law creates an instantaneous rate jump at its endpoints.",
    "A smooth time law can remove selected endpoint jumps without changing the path. It does not automatically avoid collisions along that path.",
  ],
  [
    "Timing cannot make a geometrically colliding path collision-free unless a changing environment is explicitly modelled.",
    "Linear time scaling has zero interior acceleration but discontinuous endpoint rates when joined to rest.",
  ],
  "Path is where; trajectory is where at what time, with physical rate consequences.",
  "Change T at fixed normalized time. Inspect unchanged position and changed joint rate.",
);
add(
  31,
  "How do endpoint constraints determine a cubic trajectory?",
  [
    "Choose s(u)=a₀+a₁u+a₂u²+a₃u³, where u=t/T. Four coefficients allow four scalar constraints.",
    "Rest-to-rest endpoints require s(0)=0,s(1)=1 and ds/du at both endpoints zero. The first two starting conditions give a₀=a₁=0. The remaining equations are a₂+a₃=1 and 2a₂+3a₃=0.",
    "Subtract twice the first from the second: a₃=−2 and a₂=3. Thus s=3u²−2u³. Convert normalized derivatives using du/dt=1/T: ṡ=(6u−6u²)/T and s̈=(6−12u)/T².",
  ],
  [
    "For q₀=0,qf=π/2,T=2 s,u=0.5, s=0.5 and q=π/4 rad.",
    "ṡ=(3−1.5)/2=0.75 s⁻¹, so q̇=(π/2)(0.75)=1.1781 rad/s. s̈=0 at the midpoint.",
    "At u=0, q̇=0 but q̈=(π/2)(6/4)=2.3562 rad/s². Cubic rest-to-rest does not mean zero endpoint acceleration.",
  ],
  [
    "Four constraints determine four coefficients. Adding zero acceleration at both ends generally needs a higher degree.",
    "A smooth polynomial can still exceed joint-rate or torque bounds.",
  ],
  "Boundary conditions determine polynomial coefficients; smooth-looking motion is not a substitute for checking derivatives.",
  "Compare the cubic endpoint acceleration with its midpoint and with quintic scaling.",
);
add(
  32,
  "Why does quintic scaling need six coefficients?",
  [
    "A quintic has six coefficients. Add zero acceleration at both ends to the four cubic boundary conditions.",
    "Write s=a₀+a₁u+a₂u²+a₃u³+a₄u⁴+a₅u⁵. Starting position, rate and acceleration conditions give a₀=a₁=a₂=0.",
    "At u=1, solve a₃+a₄+a₅=1, 3a₃+4a₄+5a₅=0 and 6a₃+12a₄+20a₅=0. The solution is 10,−15,6.",
    "Differentiate with respect to u, then divide by T for rate and T² for acceleration: ṡ=(30u²−60u³+30u⁴)/T and s̈=(60u−180u²+120u³)/T².",
  ],
  [
    "At u=0.5, s=0.5. For T=2 s, ṡ=1.875/2=0.9375 s⁻¹ and a π/2 move has peak midpoint rate 1.4726 rad/s.",
    "At either endpoint, ṡ=s̈=0. This joins a stationary hold without velocity or acceleration jumps.",
    "The quintic midpoint speed exceeds the cubic midpoint speed for the same displacement and duration. Extra endpoint smoothness does not mean every rate is smaller.",
  ],
  [
    "Jerk is a third time derivative; these six conditions do not force zero endpoint jerk.",
    "Increasing duration reduces rates and accelerations while leaving the normalized path unchanged.",
  ],
  "More endpoint constraints require more degrees of freedom in the time law and explicit derivative checks.",
  "Select cubic and quintic at the same T and u, then inspect endpoint acceleration and midpoint speed.",
);
add(
  33,
  "Why do Cartesian and joint interpolation produce different paths?",
  [
    "Linear Cartesian interpolation is p(s)=(1−s)p₀+s pf. It follows a straight line in the declared position frame. Joint interpolation applies the same formula to q, then forward kinematics maps the resulting configurations. A nonlinear position map generally bends the Cartesian path.",
    "For a rotating link of fixed length, a joint-angle interpolation follows an arc. A straight chord between its endpoints would change the radial distance and cannot be achieved by that single fixed-length link.",
    "Orientation requires its own geometry. Component-wise quaternion interpolation can leave the unit sphere; SLERP follows a shortest great-circle orientation path after hemisphere handling. Position LERP and orientation SLERP can share the same time parameter without becoming the same operation.",
  ],
  [
    "A 1 m link turns from 0° to 90°. Halfway in angle, its tip is [√0.5,√0.5]≈[0.7071,0.7071] m.",
    "The Cartesian chord midpoint is [0.5,0.5] m with radius √0.5≈0.7071 m. It is unreachable by this single 1 m link.",
    "SLERP from identity to 120° about Z gives 60° at s=0.5 on the chosen shortest path; the quaternion sign must be chosen consistently.",
  ],
  [
    "A Cartesian interpolation may require IK at every sample and may pass through unreachable or singular poses.",
    "q and −q describe the same orientation; raw component distance is not the orientation distance.",
  ],
  "Choose interpolation space according to the task and validate the resulting physical motion.",
  "Compare the timing panel with the dedicated SLERP/NLERP lab; reproduce the arc-versus-chord midpoint calculation.",
);
add(
  34,
  "Why are valid endpoints insufficient to validate a motion?",
  [
    "Constraints apply along the entire continuous path, not only at its start and finish. A straight segment between two free positions can pass through an obstacle.",
    "A joint limit constrains configuration; a workspace limit constrains task output; a collision constraint depends on full robot and environment geometry. These cannot be substituted for each other.",
    "Sampling helps detect violations but can miss a narrow obstacle between samples. A reliable validator uses adequate resolution or conservative continuous checks for its declared geometry.",
  ],
  [
    "Take a tool path from (−1,0) to (1,0) m and a circular obstacle of radius 0.2 m centred at zero. Both endpoints are clear, but the midpoint is at the obstacle centre.",
    "For an ideal point tool, distance from the path segment to the centre is zero, less than 0.2 m, so the path collides. A finite tool radius would enlarge the required clearance.",
    "A collision-free tool path still does not prove the elbow or another link avoids the obstacle. Full-link geometry is a separate requirement.",
  ],
  [
    "The trajectory timing panel is not a collision checker. No physical safety claim follows from its smooth curve.",
    "Joint bounds, collisions and velocity limits must be reported as distinct checks.",
  ],
  "Validate the complete declared robot motion, not just attractive endpoint poses.",
  "Construct an endpoint-valid but midpoint-colliding path on paper, then identify which robot geometry the test omitted.",
);
add(
  35,
  "How does slowing a trajectory affect velocity and acceleration?",
  [
    "Keep normalized path q(u) fixed and set u=t/T. The chain rule gives q̇=qᵤ/T and q̈=qᵤᵤ/T².",
    "Doubling T halves every rate at corresponding normalized times and quarters every acceleration. A maximum-rate constraint can therefore give a minimum duration; acceleration gives another bound.",
    "For a general dynamic robot, lower acceleration reduces inertial effort but does not remove gravity torque. Check dynamics and constraints after timing changes instead of assuming slower always solves every problem.",
  ],
  [
    "For a π/2 rad cubic move, peak normalized sᵤ is 1.5. With T=2 s, peak rate is (π/2)(1.5)/2=1.1781 rad/s.",
    "A rate limit of 1 rad/s requires T≥(π/2)(1.5)=2.3562 s for this law. This bound says nothing yet about acceleration.",
    "At T=4 s, the peak rate is 0.5890 rad/s and endpoint acceleration magnitude is (π/2)(6/16)=0.5890 rad/s².",
  ],
  [
    "Time scaling does not repair an unreachable or colliding geometric path.",
    "Verify actual extrema, not just evenly spaced samples, where an analytic bound is available.",
  ],
  "Time is a design variable with predictable derivative scaling and separate geometric constraints.",
  "Double T at several u values and verify the 1/T and 1/T² relationships numerically.",
);
add(
  36,
  "Why do equal masses require different torque when distributed differently?",
  [
    "Mass measures total amount; rotational inertia measures resistance to angular acceleration about a specified axis. Each small mass contributes distance squared: I=∫r² dm.",
    "For a uniform slender rod of length L pivoted at one end, dm=(m/L)dr. Integrate (m/L)∫₀ᴸr²dr=mL²/3. The centre is at L/2, but concentrating all mass there would give mL²/4, a different inertia.",
    "The centre of mass locates the resultant gravitational force in uniform gravity; it does not fully determine rotational inertia.",
  ],
  [
    "For m=1 kg,L=1 m, the rod pivot inertia is 1/3 kg·m². A 1 N·m net torque gives angular acceleration τ/I=3 rad/s² if other torque terms are zero.",
    "Double L while keeping m fixed: I becomes 4/3 kg·m², four times larger. The same net torque now gives 0.75 rad/s².",
    "The centre distance doubles, so gravitational moment scales by 2, not by 4. Different effects depend on different powers of length.",
  ],
  [
    "The model is a uniform slender rigid rod about an end axis. Other shapes and axes require different inertia calculations.",
    "A physical 3D body uses an inertia tensor; a single scalar applies to the declared fixed-axis motion.",
  ],
  "Where mass is located matters; mass, centre of mass and inertia answer different questions.",
  "Change rod mass and length separately. Compare the displayed centre, inertia and gravity torque.",
);
add(
  38,
  "How do energy expressions encode geometry and motion?",
  [
    "Kinetic energy of a rigid rod rotating about a fixed pivot is K=½Iq̇². Rate is squared, so reversing motion leaves K unchanged.",
    "With q measured from horizontal and centre height y=(L/2)sin q, choose zero potential at pivot height: V=mg(L/2)sin q. Potential can be negative relative to that reference.",
    "The derivative dV/dq=mg(L/2)cos q is the gravity term on the left side of the dynamics equation. Actual gravitational torque is its negative for positive counterclockwise q.",
  ],
  [
    "For m=L=1, I=1/3 and q̇=0.5 rad/s, K=½(1/3)(0.25)=0.041667 J. At q̇=−0.5, K is unchanged.",
    "At q=90°, the centre height is 0.5 m and V=4.905 J. At q=−90°, V=−4.905 J for this reference.",
    "At q=90°, dV/dq=0 despite maximum V: the vertical rod has no gravitational lever arm about this axis at that instant.",
  ],
  [
    "A chosen zero of potential changes V by a constant but does not change its derivative or physical gravity torque.",
    "Energy conservation needs accounting for actuator work and dissipative effects.",
  ],
  "Energy links position, mass distribution and motion without confusing energy with force or torque.",
  "Change q and q̇ independently; compare V, K and the sign of the gravity torque.",
);
add(
  39,
  "How does Lagrange’s equation recover the rod dynamics?",
  [
    "Construct the Lagrangian ℒ=K−V, not their sum. For this rod, ℒ=½Iq̇²−mgc sin q with c=L/2 and constant I.",
    "The generalized-coordinate equation is d/dt(∂ℒ/∂q̇)−∂ℒ/∂q=τ for an applied nonconservative joint torque.",
    "Compute ∂ℒ/∂q̇=Iq̇, so its time derivative is Iq̈. Also ∂ℒ/∂q=−mgc cos q. Subtracting this negative term gives Iq̈+mgc cos q=τ.",
    "Every term is torque. I in kg·m² times angular acceleration gives N·m; mgc is force times lever arm.",
  ],
  [
    "For m=L=1,q=0,q̈=0, required torque is 4.905 N·m to hold the rod horizontal.",
    "At q=90°, the cosine term vanishes. Request q̈=0.3 rad/s²: τ=(1/3)(0.3)=0.1 N·m.",
    "At q=0 with zero applied torque, q̈=−4.905/(1/3)=−14.715 rad/s²: gravity initially accelerates clockwise.",
  ],
  [
    "For multi-joint systems, inertia depends on configuration and Coriolis/centrifugal terms appear; this single-link equation is not a general constant-mass-matrix formula.",
    "Friction or external tool loads must be added with compatible signs and coordinates.",
  ],
  "A dynamic equation can be reconstructed by differentiating physically defined energies.",
  "Verify holding torque, vertical zero lever arm and free acceleration in the dynamics panel.",
);
add(
  40,
  "What does recursive Newton–Euler propagate along a chain?",
  [
    "Newton–Euler balances linear force and angular moment on each rigid body. A forward pass propagates angular velocity, angular acceleration and centre acceleration from parent motion.",
    "For each body, compute inertial force m aCOM and inertial moment Iα+ω×(Iω), expressed in compatible frames. A backward pass adds descendant forces and their lever-arm moments.",
    "Project the resulting moment onto a revolute axis to obtain joint torque, or force onto a prismatic axis to obtain generalized joint force. Base acceleration can incorporate gravity in a declared convention.",
    "For one fixed-axis rod, the recursion reduces to the same Iq̈+mgc cos q relation as the energy derivation. Agreement between independent methods is a valuable check.",
  ],
  [
    "For the 1 kg,1 m rod held horizontal in the XZ elevation plane, gravity force is [0,0,−9.81] N at centre [0.5,0,0] m. The moment r×F is [0,4.905,0] N·m; projecting onto the positive elevation axis −Y gives generalized gravity torque −4.905 N·m.",
    "The actuator must apply +4.905 N·m for static balance. For an additional +0.3 rad/s² acceleration, add Iq̈=0.1 N·m, giving +5.005 N·m.",
    "A force at the pivot has zero lever-arm moment but can still produce a pivot reaction. Joint torque is not identical to net Cartesian force.",
  ],
  [
    "The live rod panel checks the one-link reduction; it is not a full multi-body Newton–Euler implementation.",
    "Rotating a vector and translating its moment reference require distinct operations.",
  ],
  "Dynamics is local body balance plus consistent propagation of forces, moments and motion.",
  "Compare the rod inverse-dynamics result with the cross-product moment calculation.",
);
add(
  41,
  "What changes between forward and inverse dynamics?",
  [
    "The same equation Iq̈+g(q)=τ can be solved for different unknowns. Inverse dynamics takes the desired motion and computes required torque. Forward dynamics takes applied torque and computes acceleration.",
    "For the rod, inverse is τ=Iq̈+mgc cos q. Forward is q̈=(τ−mgc cos q)/I. The sign before gravity changes because that known term is moved across the equation.",
    "A general robot uses M(q)q̈+C(q,q̇)q̇+g(q)=τ. Solve a linear system for q̈ rather than forming a numerical matrix inverse unnecessarily.",
  ],
  [
    "At horizontal q=0,m=L=1, desired q̈=0 requires τ=4.905 N·m.",
    "Apply only 4 N·m: q̈=(4−4.905)/(1/3)=−2.715 rad/s². A positive torque is insufficient to prevent clockwise acceleration.",
    "Apply 5.005 N·m: q̈=0.3 rad/s². Substitution into inverse dynamics returns the same torque.",
  ],
  [
    "An inverse dynamics calculation does not establish that an actuator can deliver the result. Check torque limits and model assumptions.",
    "Acceleration prediction requires integration to obtain future position and velocity.",
  ],
  "Forward and inverse dynamics share a physical model but exchange the known and unknown quantities.",
  "Enter a desired acceleration, copy the required torque into applied torque, and compare the forward result.",
);
add(
  42,
  "Why does feedback change the response to a disturbance or modelling error?",
  [
    "An open-loop command is chosen without using the measured output to correct the current error. In the panel it is a constant Kp q* torque, not a position guarantee.",
    "A closed loop measures q, forms error e=q*−qmeasured and changes torque according to that error. The plant converts torque into acceleration, then velocity and position; the sensor closes the information path.",
    "A command equal to a desired angle is not itself a physical angle. The actuator and plant determine how that command affects motion. Delays and saturation can make a feedback loop perform poorly or become unstable.",
  ],
  [
    "With gravity disabled and a target of 1 rad, constant positive open-loop torque initially accelerates the rod and can continue driving past the target. There is no error correction.",
    "With proportional feedback, torque decreases as the rod approaches the target and reverses after overshoot. Derivative feedback opposes measured motion and can reduce oscillation.",
    "Enable gravity. Without compensation or sufficient integral action, a steady error may be needed for proportional torque to balance the load.",
  ],
  [
    "The simulation uses an ideal one-link plant, 5 ms sampled control and deterministic integration. It is not an installed robot controller.",
    "Feedback is a structural property of using measurements, not a guarantee of accuracy or stability.",
  ],
  "A closed loop acts on the difference between desired and measured behaviour through a real plant.",
  "Toggle feedback while keeping the same target and compare the complete four-second response.",
);
add(
  43,
  "What distinct roles do P, I and D play?",
  [
    "Proportional effort Kp e responds to present error. Integral effort Ki∫e dt accumulates persistent error. Derivative effort −Kd q̇measured opposes measured motion for a constant target.",
    "The plant has inertia: torque changes acceleration rather than instantly setting position. High proportional gain without enough damping can produce oscillation.",
    "Actuator limits clip requested torque. If integral effort keeps accumulating during clipping, the stored integral can cause prolonged overshoot. Conditional anti-windup pauses integration when saturation and error would drive it farther into the limit.",
  ],
  [
    "For target 1 rad and measured q=0.8 rad, e=0.2 rad. With Kp=8 N·m/rad, the proportional term is 1.6 N·m.",
    "If integral is 0.1 rad·s and Ki=2 N·m/(rad·s), add 0.2 N·m. If measured rate is 0.3 rad/s and Kd=3 N·m·s/rad, subtract 0.9 N·m. Total is 0.9 N·m before compensation and saturation.",
    "A 0.5 N·m actuator limit clips that request to 0.5. The requested and applied torques must both be displayed; they are not interchangeable.",
  ],
  [
    "Derivative action can amplify measurement noise. The ideal simulation exposes quantization and delay but is not a complete sensor-noise model.",
    "Zero steady error, small overshoot and fast settling can conflict under finite actuator limits.",
  ],
  "PID is a sum of differently dimensioned gains acting on present, accumulated and changing error.",
  "Change one gain at a time. Then lower the torque limit and inspect requested versus applied effort.",
);
add(
  44,
  "Why combine a physical model with feedback?",
  [
    "Gravity compensation predicts the holding torque mgc cos q from the model. Adding it to the feedback request lets feedback focus on residual error instead of supplying the entire steady load through an error.",
    "For this ideal rod, τ=Iq̈desired+mgc cos q can supply a feedforward acceleration and gravity term. A general computed-torque controller also uses configuration-dependent inertia and velocity terms.",
    "A model is imperfect in practice. Incorrect mass, inertia, friction or sensor state leaves residual error; feedback remains necessary. A feedforward request beyond the actuator limit cannot be delivered.",
  ],
  [
    "At horizontal q=0,m=L=1, gravity compensation is +4.905 N·m. With zero desired acceleration, that balances gravity in the ideal model.",
    "At q=90°, cos q=0 and compensation becomes zero because the centre is vertically above the pivot. This does not mean the rod has no mass.",
    "At an intermediate target, compare final error with compensation disabled and enabled. Keep gains and mass fixed so the intervention isolates the compensation term.",
  ],
  [
    "The panel implements gravity compensation with PID, not a full multi-link computed-torque controller.",
    "Compensation must use compatible units, frame conventions and current state; it cannot cure actuator saturation.",
  ],
  "A physical prediction and an error correction solve different parts of the control problem.",
  "Enable gravity, compare compensation at identical gains, then reduce the actuator torque limit.",
);
add(
  45,
  "How do sensor and actuator details alter the mathematical loop?",
  [
    "A controller sees a measurement rather than the exact physical state. Quantization rounds angle to a discrete resolution; delay reports a past state. Both can change the command even when the plant equations are unchanged.",
    "An actuator receives a requested torque, clips it to its available bound and applies the resulting effort. The control software must distinguish request, saturation and actual plant input.",
    "A real architecture also has sample clocks, communication delays, motor electronics, transmissions and calibration. A kinematic display is not proof these layers are operating correctly.",
  ],
  [
    "A sensor resolution of 0.05 rad rounds 0.98 rad to 1.00 rad. At a 1 rad target, the measured error may be zero while the true position error remains 0.02 rad.",
    "A 0.1 s delay in a moving system means the controller reacts to a past configuration. Increasing gain can amplify the consequence rather than removing the delay.",
    "A requested 8 N·m with a 2 N·m bound produces only 2 N·m. Computing acceleration from 8 would contradict the simulated plant.",
  ],
  [
    "The panel is a deterministic sensor/actuator teaching model, not a driver, communications benchmark or physical calibration.",
    "Never infer a real actuator limit or safe gain from these educational defaults.",
  ],
  "The complete control loop includes measurement and effort interfaces, not only a feedback equation.",
  "Change quantization, delay and effort limit separately and compare measured, requested and actual values.",
);
add(
  46,
  "Which communication pattern fits a robotic task?",
  [
    "A ROS node is a participant with a focused responsibility. A topic carries a stream of typed messages, a service provides a request and response, and an action supports a longer goal with feedback and a final result.",
    "Choose the pattern from task semantics. Joint states are a continuing stream. A short configuration query can be a service. A multi-second motion benefits from goal feedback and cancellation through an action.",
    "A message still needs physical interpretation: frame, timestamp, units and validity. Receiving three numbers does not prove they are a current position in the base frame.",
  ],
  [
    "A joint-state publisher sends current angle samples; a state consumer uses each sample to update forward kinematics. A stale timestamp should not be silently treated as current.",
    "A motion goal takes several seconds. The client needs progress and may cancel, so an action expresses the lifecycle better than an indefinitely blocking service.",
    "A topic can have multiple publishers/subscribers. The graph of communication is not the same object as the robot TF frame tree.",
  ],
  [
    "Reading a diagram does not start ROS nodes. The academy remains usable without a ROS installation.",
    "Quality-of-service and interface compatibility must be checked in the actual ROS environment.",
  ],
  "Choose communication by interaction semantics and preserve meaning across the boundary.",
  "In the interface simulator, switch message pattern and inspect which feedback and cancellation capabilities are represented.",
);
add(
  47,
  "Why can correct source code fail to launch reproducibly?",
  [
    "A package declares source, build rules, interfaces and dependencies. A workspace collects packages; colcon orchestrates their builds. Building is different from starting runtime processes.",
    "A launch description assembles nodes with arguments, remappings and parameters. YAML stores structured configuration; its names and types must match what the launched node expects.",
    "A reproducible workflow records distribution, package versions, dependencies and environment setup. A shell that happens to have stale sourced paths can hide missing declarations.",
  ],
  [
    "Suppose a controller expects a numeric gain named kp. A YAML string under a different node namespace does not become the requested numeric parameter merely because the file exists.",
    "A package may build successfully while launch still fails because the installed executable or configuration path is wrong. Diagnose build, discovery and runtime separately.",
    "Keep a clean configuration record and compare the actual node parameters after launch rather than assuming the intended file was loaded.",
  ],
  [
    "The academy shows commands and configuration exercises but does not claim a successful ROS build unless the isolated integration actually ran.",
    "Do not mix distribution-specific instructions without verifying compatibility.",
  ],
  "Packaging, configuration and process startup are separate reproducibility boundaries.",
  "Change the declared versus expected parameter type in the interface simulator and diagnose the mismatch.",
);
add(
  48,
  "How do URDF joints and TF describe the same robot consistently?",
  [
    "URDF describes links and joints, including fixed geometry and each joint axis. Joint state values supply the variable coordinates. A state-publishing process combines the model and values into transforms.",
    "TF stores time-indexed relationships between named frames. To express a tool point in the base, compose transforms along the connecting path at a compatible time.",
    "RViz visualizes supplied descriptions and transforms. A convincing visual can still hide an incorrect axis, stale transform or different model convention; validate a known point numerically.",
  ],
  [
    "A 1 m link rotates +90° about base Z. A tool-frame point at its origin should be at [0,1,0] m if the fixed X offset follows the rotation.",
    "If the joint axis was accidentally declared X, changing that joint produces a different transform. A mesh may still render, but the known-point check fails.",
    "A missing base-to-camera connection prevents a valid camera-to-tool coordinate conversion. Inventing an identity transform would conceal the missing calibration.",
  ],
  [
    "A TF tree describes frame relationships, not communication topics or forces.",
    "URDF visual geometry, collision geometry and inertial properties serve different consumers and must be checked separately.",
  ],
  "A robot description becomes useful when its variable joint state and named transforms agree numerically.",
  "Use spatial composition to reproduce a known URDF joint transform and compare its expected endpoint.",
);
add(
  49,
  "What connects planning, simulation and joint control?",
  [
    "MoveIt plans with robot and scene information; Gazebo simulates physical state; ros2_control supplies standardized controller and hardware interfaces. Their responsibilities overlap at interfaces but are not interchangeable.",
    "A planned trajectory is sent to an appropriate controller. The controller samples desired state, compares with measured state and issues effort or another declared command interface. Simulation must return state through the matching interface.",
    "For the Jazzy reference path, the documented gz_ros2_control plugin connects Gazebo simulation to ros2_control. Use the distribution-specific configuration and verify controller activation and joint names.",
  ],
  [
    "A valid plan can fail to execute if the action name or joint list does not match the active trajectory controller. This is an interface failure, not necessarily a planning failure.",
    "A controller can be loaded but inactive. Treating that as “running” hides why commands do not move the model.",
    "A moving simulator with missing feedback can still give the planner a stale start state. Inspect the full state→plan→command→state cycle.",
  ],
  [
    "The local educational plots are not a live Gazebo or MoveIt session. Integration success requires actual environment checks.",
    "The referenced documentation is distribution-specific; preserve the configured simulation isolation.",
  ],
  "End-to-end integration is agreement between models, names, interfaces, timing and actual process state.",
  "In the interface simulator, compare an inactive controller with an activated controller and inspect the resulting command path.",
);
add(
  50,
  "What evidence makes an integrated manipulation result trustworthy?",
  [
    "Begin with an explicit task: target pose, frame, tolerances, obstacles, limits and success observation. A screenshot of a tool near a target is not an acceptance criterion.",
    "Validate in layers: coordinate transforms, FK/IK residual, path constraints, timing bounds, controller tracking and final task state. Preserve failures at the layer where they occurred.",
    "Record configuration and versions, input state, numerical results, solver status and measured outcome. Explain why a changed target or arm configuration should still satisfy the method rather than relying on one memorized run.",
  ],
  [
    "For a simulated point target, declare a 1 mm position tolerance and the reference frame. A 2 mm residual fails even if the plot marker looks close.",
    "A 0.5 mm final residual passes only that position criterion; it says nothing about orientation, collision clearance, torque limits or whether the gripper achieved its task.",
    "Repeat with a changed start posture and a difficult target. An explicit unreachable or stalled result is better evidence than silently altering the task or stretching the model.",
  ],
  [
    "Software acceptance tests validate implemented behaviour, not the learner’s independent understanding.",
    "A real physical robot requires additional hardware-specific validation beyond this simulation academy.",
  ],
  "A capstone is a reproducible argument from task definition through independent measurements, not a decorative final animation.",
  "Use J12, the Python workshop, delayed retrieval and a saved project record to assemble separate evidence for each claim.",
);
add(
  12,
  "How can one axis and angle describe a spatial rotation?",
  [
    "A proper 3D rotation leaves an axis direction fixed. Split an input vector into its component parallel to that unit axis a and its perpendicular component. The parallel part stays unchanged; the perpendicular part rotates in its plane.",
    "For angle θ, the perpendicular part contributes cos θ times itself plus sin θ times its 90°-turned direction a×p. Reassembling both parts gives Rodrigues: Rp=p cos θ+(a×p)sin θ+a(a·p)(1−cos θ).",
    "The axis must have unit norm. Angle is in radians internally. Positive rotation follows the right-hand rule about the directed axis. Axis a with angle θ is equivalent to axis −a with angle −θ.",
  ],
  [
    "Use axis a=[0,0,1],θ=90° and p=[1,0,0] m. The parallel component is zero and a×p=[0,1,0].",
    "Since cos 90°=0 and sin 90°=1, Rp=[0,1,0] m. The Z component of any vector remains unchanged under this turn.",
    "For p=[1,0,2], the result is [0,1,2] m: the 2 m parallel component survives. At θ=0 every vector remains unchanged and the axis is not uniquely determined.",
  ],
  [
    "A unit quaternion stores the same axis with vector part a sin(θ/2) and scalar part cos(θ/2); it does not introduce a fourth physical axis.",
    "At identity any unit axis can describe a zero turn. At 180° the sign of the axis is ambiguous.",
  ],
  "A spatial rotation is an unchanged axial component plus a planar rotation of the perpendicular component.",
  "In the quaternion lab select axis-angle input, turn about Z, then compare with an X-axis turn of the same magnitude.",
);
add(
  3,
  "Why do dot and cross products answer different geometric questions?",
  [
    "A dot product measures alignment. Resolve b into the part along a and the part perpendicular to it. Only the parallel part contributes to a·b=|a||b|cos θ. In coordinates, this equals aₓbₓ+aᵧbᵧ+a_zb_z.",
    "To obtain the signed scalar projection of b onto a direction, first normalize a to â=a/|a|, then compute â·b. The projected vector is (â·b)â. Normalization matters: a raw dot product includes the magnitude of both inputs.",
    "A cross product measures oriented area and perpendicular direction. Its magnitude is |a||b|sin θ and its direction follows the right-hand rule. Swapping input order negates it, unlike the dot product.",
    "For a lever arm r and force F, τ=r×F is moment about the reference point. Parallel force produces no moment because the sine factor is zero, even when force magnitude is nonzero.",
  ],
  [
    "Let a=[3,4,0] and b=[2,0,0] m. |a|=5, so â=[0.6,0.8,0]. The signed scalar projection of b onto â is 0.6×2+0.8×0=1.2 m.",
    "The projected vector is 1.2[0.6,0.8,0]=[0.72,0.96,0] m. Its perpendicular remainder is [1.28,−0.96,0] m and its dot with â is zero.",
    "Separately, r=[1,0,0] m and F=[0,2,0] N give τ=[0,0,2] N·m. Reverse the force and the moment reverses. Reverse only cross-product order and you calculate the negative of the intended torque convention.",
  ],
  [
    "A zero vector cannot be normalized into a direction. A zero cross product occurs for parallel vectors or a zero input and does not define a unique normal.",
    "Dot and cross products have product units. A dimensionless unit direction dotted with displacement has displacement units; displacement crossed with force has moment units.",
  ],
  "Projection measures “how much along”; cross product measures an oriented perpendicular effect. Neither is a substitute for the other.",
  "Use the handedness experiment to reverse cross-product order, then verify the scalar projection example with a dot product.",
);
add(
  7,
  "How many independent coordinates does a rigid body or joint actually need?",
  [
    "A free point in 3D needs three independent location coordinates. A free rigid body additionally needs three independent orientation coordinates: six continuous degrees of freedom in total. Rigid distances between its material points are constraints, not extra coordinates.",
    "A revolute joint permits one relative turn around a specified axis while constraining the other five relative freedoms of neighbouring rigid bodies. A prismatic joint permits one slide along a specified axis with fixed relative orientation.",
    "Do not count representation components as freedoms. A 3×3 proper rotation matrix has nine entries constrained by orthogonality and determinant; a unit quaternion has four components constrained by unit norm. Both describe three continuous orientation freedoms.",
    "A robot configuration collects the independent joint coordinates. Closed loops or coupled joints can impose additional constraints, so simply counting visible joints is not a universal mobility formula.",
  ],
  [
    "A rigid plate lying freely on a frictionless plane needs X position, Y position and yaw: three planar freedoms. It cannot independently rise, roll or pitch under that planar constraint.",
    "A 2 m link pinned to a fixed Z axis needs only q. Its tip X and Y are dependent outputs x=2 cos q and y=2 sin q; they are not two independent joint freedoms.",
    "A two-revolute open planar chain has q₁ and q₂ as independent coordinates. At a straight singular posture it still has two joint coordinates, even though its instantaneous X/Y tool Jacobian has rank one.",
  ],
  [
    "Mobility of the mechanism, local task rank and representation singularity are distinct counts. State which object and which task you are counting.",
    "The one-axis and open-chain examples do not justify applying a simple joint count to every constrained mechanism.",
  ],
  "Degrees of freedom count independent physical coordinates after constraints, not displayed numbers or possible labels.",
  "Compare the revolute and prismatic explorers, then the straight 2R arm. Explain why joint-coordinate count and tool Jacobian rank differ.",
);
{
  const l = advancedLessons["homogeneous-transform"],
    row = advancedLessons["homogeneous-row"],
    chain = advancedLessons.composition;
  deepCourse[14] = {
    question: l.why,
    bridges: [...l.steps, ...l.technical, ...row.steps, ...chain.steps],
    worked: [...l.example, ...row.example, ...chain.example],
    limits: [l.boundary, row.boundary, chain.boundary],
    insight:
      "A homogeneous pose maps a point by Rp+t and preserves the bookkeeping coordinate needed to compose frame changes. Relative translations must be rotated before adding.",
    experiment:
      "Compare w=1 with w=0, highlight each 4×4 block, remove the homogeneous row, then rotate the parent frame before composing its child offset.",
  };
}
{
  const l = deepCourse[20];
  l.bridges.push(
    "Product of exponentials provides another declared chain model: T(q)=exp([S₁]q₁)…exp([Sₙ]qₙ)M for space screw axes measured in the home configuration and home tool pose M. The order follows the chain, with column-vector conventions.",
    "For a revolute unit direction ω through a point r, its space screw has angular part ω and linear part v=−ω×r. The bracket [S] is a 4×4 twist matrix with skew(ω) above v and a zero bottom row. A prismatic screw has ω=0 and unit translation direction v.",
    "The exponential of a revolute twist includes both rotation and the translation induced by an off-origin axis. It is not generally obtained by putting q directly in the translation column. A consistent screw model and local-link model should produce the same physical pose.",
  );
  l.worked.push(
    "For a single Z axis through the origin, S=(ω=[0,0,1],v=[0,0,0]) and M has a 1 m +X tool offset. exp([S]π/2)M places the tool at [0,1,0] m. The fixed tool offset rotates with the joint.",
  );
}

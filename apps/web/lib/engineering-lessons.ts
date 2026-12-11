export type EngineeringLesson = {
  title: string;
  course: number;
  why: string;
  analogy: string;
  limit: string;
  notice: string;
  steps: string[];
  example: string[];
  plain: string;
  technical: string[];
  insight: string;
  mistake: string;
  repair: string;
  check: { prompt: string; options: string[]; correct: number; reason: string };
};
const commonTechnical = [
  "All vectors are expressed in the fixed, right-handed world frame. X is red, Y green and Z blue. Metres and radians are used internally; the input fields convert displayed degrees into radians. A positive revolute coordinate turns counterclockwise when viewed from its positive axis.",
  "q is a joint coordinate: radians for a revolute joint and metres for a prismatic joint. q̇ means dq/dt; q̈ means d²q/dt². A dot is a time derivative. A partial derivative ∂p/∂q holds the other independent coordinates fixed. These operations answer different questions.",
  "The position Jacobian has three rows (world X, Y, Z) and one column per joint. A revolute column has units m/rad; a prismatic column has units m/m. Multiply each column by its matching joint rate before adding physical velocities in m/s. The bottom three rows of the geometric Jacobian describe angular velocity, not derivatives of Euler angles.",
];
function lesson(
  x: Omit<EngineeringLesson, "technical"> & { technical?: string[] },
): EngineeringLesson {
  return { ...x, technical: [...(x.technical || []), ...commonTechnical] };
}
const jointBase = {
  course: 15,
  limit:
    "The physical analogy describes permitted geometry only. It says nothing about motor force, friction or structural flexibility.",
  plain:
    "A joint changes the relative pose of neighbouring links. Moving an upstream joint carries the frames and links after it. Rigid offsets remain fixed; changing a joint coordinate does not stretch a rigid link.",
  technical: [
    "Each joint first rotates about, or translates along, its current local axis. Its fixed link offset is then expressed in that rotated frame. Composing these local operations produces the world pose.",
    "For a revolute axis z through origin o and tool point p, the position sensitivity is z×(p−o). For a prismatic joint it is z. These are geometry statements; rates are introduced separately.",
  ],
  check: {
    prompt: "Which change preserves rigid link dimensions?",
    options: [
      "Changing a revolute angle",
      "Scaling every vertex with the angle",
      "Changing the link length to reach the target",
    ],
    correct: 0,
    reason:
      "A rigid rotation changes direction and position while preserving distances between points on the same link.",
  },
};
export const engineeringLessons: Record<string, EngineeringLesson> = {
  revolute: lesson({
    ...jointBase,
    title: "Revolute joint: turn without stretching",
    why: "A shoulder motor rotates a link; a task usually cares where its tool moves. This lab connects the turning axis, angular position and linear tip motion before introducing a multi-joint chain.",
    analogy:
      "A clock hand turns on a pin. The pin is the joint axis, the hand is a rigid link and the tip is the tool.",
    notice:
      "The blue Z axis passes through the pivot. The teal link keeps its 2 m length. An orange arrow at the tip is velocity, not the direction the link points.",
    steps: [
      "Measure q from +X toward +Y around +Z. The right triangle has hypotenuse L, adjacent side x and opposite side y. Therefore x/L=cos q and y/L=sin q: p=[L cos q,L sin q,0].",
      "Change q by a small h while keeping L fixed. The difference p(q+h)−p(q) approaches a tangent as h shrinks. Differentiating gives ∂p/∂q=[−L sin q,L cos q,0].",
      "Now introduce time: q changes at q̇ rad/s. Multiplying sensitivity in m/rad by q̇ in rad/s gives velocity in m/s. Reverse q̇ and the velocity reverses while the posture stays unchanged.",
    ],
    example: [
      "Choose L=2 m and q=90°=π/2 rad. The tip is [2×0,2×1,0]=[0,2,0] m.",
      "The sensitivity is [−2×1,2×0,0]=[−2,0,0] m/rad. At q̇=0.5 rad/s, velocity is [−1,0,0] m/s: leftward despite a vertically pointing link.",
      "At q̇=0, the same sensitivity remains but velocity is zero. At q=0 with positive q̇, the tip instead moves upward.",
    ],
    insight:
      "Joint orientation and instantaneous movement direction are distinct: radial position and tangential velocity are perpendicular for a single rotating link.",
    mistake: "The tip must move along the link.",
    repair:
      "Set q=90° and a positive rate. Compare the radial position arrow with the leftward velocity arrow; then reverse only the rate.",
  }),
  prismatic: lesson({
    ...jointBase,
    title: "Prismatic joint: translate along an axis",
    why: "A lift or linear rail uses displacement rather than an angle. A mixed robot needs both kinds of coordinates with the correct units.",
    analogy:
      "A drawer slides on straight runners. The runners define an axis; the drawer retains its shape while its displacement changes.",
    notice:
      "The blue rail is the translation axis. Its extension is variable; the teal rigid bracket beyond the slider keeps its 0.8 m length.",
    steps: [
      "Let d be signed displacement along unit axis z. Every point fixed to the slider gains the same displacement d z. There is no orientation change from this joint.",
      "With fixed bracket r=[0.8,0,0] m and z=[0,0,1], the tool is p=r+d z=[0.8,0,d].",
      "Increasing d by h changes p by h z exactly. Therefore ∂p/∂d=z. Multiply this dimensionless direction by ḋ in m/s to obtain linear velocity.",
    ],
    example: [
      "At d=0.6 m, p=[0.8,0,0.6] m. Raising d to 0.9 m increases only Z by 0.3 m.",
      "At ḋ=0.2 m/s, v=[0,0,1]×0.2=[0,0,0.2] m/s. The bracket does not rotate.",
      "Set ḋ=0 and a nonzero displacement. The slider is raised but stationary. Position is not speed.",
    ],
    insight:
      "Prismatic sensitivity is an axis direction, not a lever arm. Its coordinate and rate have different units from a revolute joint.",
    mistake: "Every joint input is an angle.",
    repair:
      "Compare the m and m/s labels with the revolute rad and rad/s labels. Rotate no geometry when changing this slider.",
  }),
  planar2: lesson({
    ...jointBase,
    title: "Two revolute joints: relative angles accumulate",
    why: "An elbow angle is measured relative to the first link. Understanding this accumulation is essential before deriving the two-column Jacobian.",
    analogy:
      "Point your upper arm, then bend your elbow. The forearm direction includes both your shoulder turn and the additional elbow bend.",
    notice:
      "Frames F1 and F2 move with their links. Changing joint 1 carries both links; changing joint 2 leaves the first link in place.",
    steps: [
      "The first offset is L₁[cos q₁,sin q₁,0]. The second link rotates relative to frame 1, so its world angle is q₁+q₂.",
      "Express both offsets in the same world frame before adding: x=L₁cos q₁+L₂cos(q₁+q₂), y=L₁sin q₁+L₂sin(q₁+q₂).",
      "Hold q₂ fixed and vary q₁: both offsets turn. Hold q₁ fixed and vary q₂: only the second offset turns about the elbow. These two experiments create the two Jacobian columns.",
    ],
    example: [
      "Take L₁=1.2 m, L₂=0.8 m, q₁=90° and q₂=−90°. The second world angle is 0°.",
      "The elbow is [0,1.2,0] m. The second offset is [0.8,0,0] m, so the tip is [0.8,1.2,0] m.",
      "Using q₂ alone as a world angle would incorrectly put the second offset downward. Set q₂=0 instead: both links align and total reach is 2 m.",
    ],
    insight: "Relative joint angles accumulate; fixed link lengths do not.",
    mistake: "The second link world angle is q₂.",
    repair:
      "Keep q₂=0 and turn q₁. Both links remain collinear and rotate together.",
  }),
  rrp: lesson({
    ...jointBase,
    title: "RRP: combine turning and sliding coordinates",
    why: "A tabletop positioning robot can set planar reach with two turns and height with a linear slide. Its Jacobian mixes angular and linear input units.",
    analogy:
      "A two-link desk lamp carries a vertical sliding probe at its end. The arm aims the probe; the slider changes its height.",
    notice:
      "Two Z-axis rotations set X/Y. The final Z slide changes height without changing the first two rigid offsets.",
    steps: [
      "First compute the two-link planar tool position using accumulated angles. The revolute axes are parallel to world Z.",
      "The third joint translates along the carried local Z. Because the first two joints only yaw, their Z axes remain vertical: the displacement adds [0,0,d]. A fixed 0.2 m tool offset also adds height.",
      "The third Jacobian column is [0,0,1], with units m/m. Its rate is m/s. The first two columns retain m/rad and multiply angular rates.",
    ],
    example: [
      "At q₁=90°, q₂=−90°, d=0.5 m, the first two offsets produce [0.8,1.2,0] m. Add the slider and tool: p=[0.8,1.2,0.7] m.",
      "Changing d to 0.8 m moves only Z by 0.3 m. The first two link lengths remain 1.2 and 0.8 m.",
      "At ḋ=0.1 m/s and both angular rates zero, velocity is [0,0,0.1] m/s.",
    ],
    insight:
      "A mixed Jacobian is meaningful when each column is paired with the correct input units.",
    mistake: "Prismatic extension stretches the last rigid link.",
    repair:
      "Inspect the slider segment separately from the fixed 0.2 m tool bracket; change only displacement.",
  }),
  serial3: lesson({
    ...jointBase,
    title: "Spatial serial arm: carried axes change direction",
    why: "Real manipulators need motion outside one plane. A shoulder yaw followed by two pitch joints produces a genuinely three-dimensional position map.",
    analogy:
      "A rotating camera pedestal carries an elevating boom and an elbow. Turning the pedestal also turns the axes about which the upper joints pitch.",
    notice:
      "Joint axes are attached to predecessor frames. The two pitch axes are carried by the base yaw. The base pedestal stays 0.6 m tall.",
    steps: [
      "Joint 1 rotates about local Z and carries a 0.6 m vertical pedestal. Joint 2 rotates about its carried Y and carries a 1.2 m X offset. Joint 3 rotates about its carried Y and carries a 0.8 m X offset.",
      "To convert a local offset to world coordinates, multiply by the accumulated rotation. Then add it to the preceding world origin. Repeat rather than treating all joint axes as world-fixed.",
      "For positive Y pitch, an initially +X link moves toward −Z under the right-hand convention. The sign is a convention consequence, not a downward gravity effect.",
    ],
    example: [
      "At all zero angles, the tip is [2,0,0.6] m. The two arm offsets lie along +X.",
      "Set base yaw to 90° with other angles zero: the tip becomes [0,2,0.6] m. Lengths and pedestal height are unchanged.",
      "Return yaw to zero, set shoulder pitch to 90° and elbow to zero: both arm links point toward −Z, so the tip is [0,0,−1.4] m. This ideal geometry has no floor collision model.",
    ],
    insight:
      "A joint axis expressed in world coordinates generally changes when an earlier joint moves.",
    mistake: "All local Y axes are permanently the world Y axis.",
    repair:
      "Set a base yaw of 90° and inspect the green carried pitch axis. Compare a shoulder turn before and after the yaw.",
  }),
  "six-axis": lesson({
    ...jointBase,
    course: 20,
    title: "Six-axis arm: position and orientation together",
    why: "A gripper needs an orientation as well as a position. Six revolute joints supply candidate motions, but six joints do not guarantee full rank in every posture.",
    analogy:
      "A shoulder and elbow place your hand; a wrist changes how it faces. This educational chain separates these roles approximately.",
    limit:
      "This is a declared educational Z–Y–Y–X–Y–X chain with offset wrist links, not a manufacturer model or a collision-safe physical robot. Wrist motion can change position because the tool is offset.",
    notice:
      "Six numbered local frames and carried axes form one serial chain. Select a joint to isolate its position sensitivity and observe downstream motion.",
    steps: [
      "Compose each local rotation before applying its fixed offset. The chain has offsets 0.6 m vertical, then 1.0, 0.8, 0.3, 0.2 and 0.2 m along the successive local X directions.",
      "Every revolute joint contributes a position column zᵢ×(p−oᵢ) and an angular column zᵢ. Stack position above angular velocity to obtain a 6×6 geometric Jacobian.",
      "Do not interpret the bottom rows as roll, pitch and yaw rates: angular velocity is a physical vector; Euler rates are representation coordinates requiring an additional map.",
    ],
    example: [
      "At all zero coordinates, the tip is [2.5,0,0.6] m. Joint 1 axis is Z through the base, so its position column is [0,2.5,0] m/rad.",
      "At q̇₁=0.2 rad/s with other rates zero, its velocity is [0,0.5,0] m/s and angular velocity is [0,0,0.2] rad/s.",
      "A final X-axis joint whose remaining tool offset lies on X can rotate the tool orientation while giving zero position column. Zero translational effect does not mean no physical rotation.",
    ],
    insight:
      "Tool position and orientation impose different tasks; inspect the appropriate Jacobian rows and rank for the task.",
    mistake: "Six joints always give six independent task directions.",
    repair:
      "Set all angles to zero and compare coincident wrist axes. Inspect position columns separately from angular columns.",
  }),
  derivative: lesson({
    title: "From a secant to a tangent",
    course: 6,
    why: "A robot controller needs local sensitivity, not the average change over a large rotation. This lab makes the limiting operation visible.",
    analogy:
      "Average road gradient over a long hill differs from the gradient directly under your wheel. Shortening the interval focuses the measurement.",
    limit:
      "The graph is position against joint angle, not road height against distance and not position against time. Its slope is m/rad, not m/s.",
    notice:
      "The graph shows x(q)=2 cos q. The grey secant joins two actual positions; the purple tangent has the analytical slope at the starting angle.",
    steps: [
      "Project a length-L link onto world X: adjacent/hypotenuse=cos q, so x(q)=L cos q. A graph point is an angle-position pair (q,x), not the physical tip location.",
      "For finite angle h, subtract the two positions and divide by the input change: [x(q+h)−x(q)]/h. The numerator is metres; h is radians. This is an average sensitivity across the interval.",
      "Use cos(q+h)=cos q cos h−sin q sin h. Dividing the difference by h gives L cos q (cos h−1)/h−L sin q (sin h)/h.",
      "As h→0 in radians, (cos h−1)/h→0 and sin h/h→1. Therefore dx/dq=−L sin q. The limiting secant becomes the tangent, not another finite displacement.",
      "Very tiny h subtracts nearly equal floating-point numbers. Roundoff can eventually dominate. A smaller step is not automatically a more accurate computer estimate.",
    ],
    example: [
      "At L=2 m and q=90°=1.570796 rad, x=0 m to numerical precision. With h=10°=0.174533 rad, x(q+h)=−0.347296 m.",
      "The secant is −0.347296/0.174533=−1.989862 m/rad. It averages across a finite arc.",
      "With h=1°=0.0174533 rad, the secant is −0.0349048/0.0174533=−1.999898 m/rad. The limit −2 sin(π/2)=−2 m/rad is approached.",
      "This does not give −2 m/s. No elapsed time or joint rate has been specified.",
    ],
    plain:
      "A derivative describes local response per unit input change. It is the limit of average response across progressively smaller input intervals.",
    technical: [
      "The graph horizontal coordinate is q in radians; the vertical coordinate is x in metres. The tangent is x(q)+Jₓ(q)(s−q), where s denotes another graph angle.",
      "Finite-difference error is shown against the analytical derivative. Exact and approximate values are labelled separately.",
    ],
    insight:
      "A local sensitivity predicts sufficiently small changes; a finite-angle displacement requires the original position function.",
    mistake: "The quotient is exact for any angular increment.",
    repair:
      "Compare 30°, 1° and 0.01° increments at the same posture. Check the signed error rather than assuming the largest visible chord is tangent.",
    check: {
      prompt: "What are the units of dx/dq in this graph?",
      options: ["m/rad", "m/s", "rad/s"],
      correct: 0,
      reason:
        "The independent variable is angle, so divide position change by angular change. Time has not entered.",
    },
  }),
  partial: lesson({
    title: "Partial derivatives: change one input",
    course: 6,
    why: "A multi-joint robot has several independent coordinates. A Jacobian column must isolate one joint rather than accidentally moving the whole configuration.",
    analogy:
      "To learn what one mixer knob does, change that knob while leaving the others fixed.",
    limit:
      "The response is a vector position and the knobs are joint coordinates. The physical effects can couple even though the experiment holds other inputs constant.",
    notice:
      "The grey arm is the original posture; the translucent perturbed arm changes only the selected joint. The purple arrow is the analytical column; the finite quotient is computed from both tips.",
    steps: [
      "For two links, x=L₁ cos q₁+L₂ cos(q₁+q₂). There are two independent inputs even though q₁ appears twice.",
      "To find ∂x/∂q₁, hold q₂ constant. Differentiating the inner sum q₁+q₂ with respect to q₁ gives 1. Both link terms contribute: −L₁sin q₁−L₂sin(q₁+q₂).",
      "To find ∂x/∂q₂, hold q₁ constant. The first term is constant; only −L₂sin(q₁+q₂) remains. Repeat for Y to form each entire column.",
      "Numerically alter only the selected coordinate by h, evaluate both tips and divide their difference by h. Moving both coordinates would measure a directional combination, not one partial derivative.",
    ],
    example: [
      "At q₁=0,q₂=90°, L₁=1.2 m,L₂=0.8 m, the tip is [1.2,0.8] m.",
      "For joint 1, the column is [−0.8,1.2] m/rad because both offsets respond. For joint 2, the column is [−0.8,0] m/rad because only the second offset responds.",
      "A 0.01 rad elbow change predicts Δp≈[−0.008,0] m. Exact Y decreases slightly at second order; zero first derivative does not mean no finite change.",
    ],
    plain:
      "A partial derivative assigns one input its own local effect while holding every other independent input fixed.",
    technical: [
      "A selected revolute perturbation h has units rad. For prismatic coordinates the same quotient would use metres. The displayed error is the Euclidean difference between numerical and analytical columns.",
    ],
    insight:
      "The full Jacobian is assembled from controlled one-input experiments.",
    mistake: "Changing both joint angles still isolates one column.",
    repair:
      "Select the elbow, note the unchanged shoulder value and first-link frame, then decrease the perturbation.",
    check: {
      prompt: "When computing ∂p/∂q₂, what must be held constant?",
      options: [
        "q₁ and link dimensions",
        "The total q₁+q₂",
        "The tool position",
      ],
      correct: 0,
      reason:
        "Partial differentiation varies only the selected independent coordinate. The tool is allowed to respond.",
    },
  }),
  chain: lesson({
    title: "Chain rule: angle response becomes a time rate",
    course: 6,
    why: "Joint encoders report angular rates; tasks specify linear velocities. The chain rule supplies the missing physical connection.",
    analogy:
      "A conveyor moves packages past a scale: packages per metre times metres per second gives packages per second. Two rates connect through a shared intermediate quantity.",
    limit:
      "The robot transmission depends on posture and can have negative components. It is not a fixed gear ratio or a statement about motor torque.",
    notice:
      "The link moves with q(t). Its current sensitivity and actual velocity are shown separately. Pause stops the timeline, while the rate field remains the specified instantaneous mathematical rate.",
    steps: [
      "Start with position x(q)=L cos q from projection. Next specify a time law q(t)=q₀+q̇₀t+½q̈t². These are two maps: time→angle→position.",
      "For a tiny time interval, Δq≈q̇ Δt. For that tiny angular change, Δx≈(∂x/∂q)Δq. Substitute the first response into the second.",
      "Divide by Δt and take its limit: dx/dt=(∂x/∂q)(dq/dt). We multiply because angle change mediates the response; adding these quantities would have incompatible units.",
      "For X, vₓ=(−L sin q)q̇. For Y, vᵧ=(L cos q)q̇. Their signs describe motion along fixed world axes; speed is the nonnegative magnitude.",
    ],
    example: [
      "At L=2 m and q=90°, Jₓ=−2 m/rad. For q̇=0.5 rad/s, vₓ=(−2)(0.5)=−1 m/s; radians cancel.",
      "Jᵧ=0 at this posture, so vᵧ=0. The tip moves left at speed 1 m/s.",
      "Set q̇=−0.5 without moving the posture. J remains [−2,0], but v becomes [1,0] m/s. Set q̇=0 and velocity vanishes.",
    ],
    plain:
      "Position responds to angle, and angle responds to time. Multiplying the two local responses gives position response per second.",
    technical: [
      "For a vector output and multiple joints, ṗ=Σᵢ(∂p/∂qᵢ)q̇ᵢ=Jq̇. Every term is a world velocity vector in m/s.",
    ],
    insight:
      "The Jacobian becomes a physical velocity only after it is paired with actual joint rates.",
    mistake: "The Jacobian itself is the tool velocity.",
    repair:
      "Hold angle fixed and vary only the rate through zero. Observe unchanged J and a changing velocity.",
    check: {
      prompt: "At q=90°, L=2 m and q̇=0, which statement is correct?",
      options: [
        "Jₓ=−2 m/rad and vₓ=0",
        "Jₓ=0 and vₓ=0",
        "Jₓ=−2 m/s and vₓ=−2 m/s",
      ],
      correct: 0,
      reason:
        "The geometry still has sensitivity. A stationary joint supplies zero angle change per second.",
    },
  }),
  "second-order": lesson({
    title: "Second sensitivity is not automatically acceleration",
    course: 6,
    why: "A constant joint speed can still accelerate the tool. Controllers must distinguish changing speed from changing movement direction.",
    analogy:
      "A car going around a roundabout at constant speed still changes velocity because its direction changes.",
    limit:
      "This describes kinematics. Required tire force or motor torque needs mass and dynamics, which are not inferred from this geometric model.",
    notice:
      "The purple sensitivity, orange velocity and magenta acceleration arrows describe different quantities. Set joint acceleration to zero while keeping angular speed nonzero.",
    steps: [
      "Differentiate x=L cos q with respect to angle: Jₓ=−L sin q. Differentiate again with respect to angle: Hₓ=−L cos q. H is how sensitivity changes per radian, with units m/rad².",
      "Velocity is vₓ=Jₓ(q)q̇. Differentiate this product with respect to time: aₓ=Jₓq̈+(dJₓ/dt)q̇. Both factors can change.",
      "Apply the chain rule to Jₓ: dJₓ/dt=Hₓq̇. Thus aₓ=Jₓq̈+Hₓq̇². Similarly aᵧ=Jᵧq̈+Hᵧq̇².",
      "Jq̈ is tangential acceleration from changing joint speed. Hq̇² is centripetal for this circular path. It points inward even if q̈=0.",
    ],
    example: [
      "At L=2 m,q=0,q̇=0.5 rad/s,q̈=0, J=[0,2] m/rad and H=[−2,0] m/rad².",
      "Velocity is [0,1] m/s. Acceleration is [0,2]×0+[−2,0]×0.25=[−0.5,0] m/s². Constant speed still gives inward acceleration.",
      "At zero rate but q̈=0.2 rad/s², acceleration becomes [0,0.4] m/s². At zero rate and zero acceleration, H remains nonzero but actual acceleration is zero.",
    ],
    plain:
      "A second derivative with respect to angle measures changing geometric sensitivity. Time acceleration combines that sensitivity with both joint speed and joint acceleration.",
    technical: [
      "For many inputs, a=Jq̈+J̇q̇. J̇ means the time derivative of the whole Jacobian along the current motion, not another name for J or a Hessian.",
      "The single-link Hessian components are −L cos q and −L sin q. The square on q̇ is essential for the inward acceleration term.",
    ],
    insight:
      "The variable of differentiation determines the meaning and units of a derivative.",
    mistake: "Every second derivative is acceleration.",
    repair:
      "Set q̇=q̈=0. Compare nonzero H with zero actual acceleration, then restore nonzero speed only.",
    check: {
      prompt: "What causes acceleration when q̈=0 but q̇≠0 in circular motion?",
      options: [
        "The changing direction represented by J̇q̇",
        "The link grows longer",
        "Nothing; acceleration must be zero",
      ],
      correct: 0,
      reason:
        "Velocity is a vector. Its direction changes even when angular speed is constant.",
    },
  }),
};
const jacobianMeta = [
  [
    "Position versus movement direction",
    23,
    "A tool can point one way and move another. Predicting clearance requires the instantaneous movement direction.",
    "A clock hand points radially while its tip sweeps tangentially.",
    "Position locates the tip; velocity describes its time change. Their arrow directions need not agree.",
  ],
  [
    "Position sensitivity and finite perturbations",
    26,
    "A numerical Jacobian must approximate derivatives without silently treating a large displacement as local.",
    "Two nearby mile markers estimate a local slope as their separation shrinks.",
    "The finite quotient converges toward a derivative; excessive floating-point cancellation limits tiny steps.",
  ],
  [
    "Jacobian versus actual velocity",
    23,
    "A parked robot still has a geometry-dependent response to possible motion. A controller needs both posture and rate.",
    "A stationary bicycle has a gearing relationship even when the pedals stop.",
    "The mathematical transmission remains defined at zero input speed.",
  ],
  [
    "Jacobian versus acceleration",
    24,
    "Constant angular speed can accelerate a tool. Omitting J̇q̇ loses centripetal acceleration.",
    "A train bends around a curve while its speedometer stays constant.",
    "Acceleration tracks vector velocity, including changes of direction.",
  ],
  [
    "Build the two-joint Jacobian",
    24,
    "Cartesian tasks require predicting the effects of each shoulder and elbow input.",
    "Two knobs each contribute their own response to the same output.",
    "Rows name outputs; columns name independent input effects.",
  ],
  [
    "Isolate and combine Jacobian columns",
    24,
    "Independent joint contributions explain why two motor commands can reinforce or cancel.",
    "Two people pull the same object with weighted directional contributions.",
    "Weights here are joint rates, not forces.",
  ],
  [
    "Differential inverse kinematics",
    29,
    "Given a desired tool velocity, a controller must find feasible joint rates and report any residual.",
    "Resolve a desired arrow into available directions, like combining two conveyor motions.",
    "The available directions depend on posture; a request may be impossible at this instant.",
  ],
  [
    "Singularities and available directions",
    27,
    "Near straight configurations, a small Cartesian request can demand huge rates or become impossible.",
    "Two handles that pull in the same direction cannot independently steer in a second direction.",
    "Rank describes independent instantaneous effects, not the number of installed motors.",
  ],
  [
    "Manipulability ellipse and ellipsoid",
    27,
    "Some postures convert a bounded joint-speed budget into tool motion more efficiently in particular directions.",
    "A circular input budget is stretched into an output oval.",
    "This is a velocity budget map, not a reachable-position workspace or force limit.",
  ],
  [
    "Numerical IK: inspect every iteration",
    28,
    "A target solver must expose failed steps and convergence instead of teleporting the arm to a plausible answer.",
    "A hiker repeatedly uses a local map to choose a short step toward a destination.",
    "A local map does not guarantee a path to every destination.",
  ],
  [
    "Jacobian transpose and virtual work",
    37,
    "Simulated tool forces imply joint torques. The force map is related to velocity through conservation of power.",
    "A lever trades force against movement while balancing work.",
    "The relationship is quasi-static generalized force mapping, not a complete dynamic controller.",
  ],
  [
    "Integrated Jacobian capstone",
    29,
    "Reconstruct the entire position-to-motion chain before trusting a controller or solver.",
    "An engineering acceptance test checks each link of an argument rather than trusting the final display.",
    "Passing a numerical test is only one dimension; explanations and executed implementations remain separate evidence.",
  ],
] as const;
const derivation2 = [
  "Start from the elbow position [L₁ cos q₁,L₁ sin q₁]. The second offset has world angle q₁+q₂, because the elbow angle is relative. Adding world offsets gives x=L₁cos q₁+L₂cos(q₁+q₂) and y=L₁sin q₁+L₂sin(q₁+q₂).",
  "Hold q₂ fixed. Differentiating with respect to q₁ acts on both terms: J₁₁=−L₁sin q₁−L₂sin(q₁+q₂), J₂₁=L₁cos q₁+L₂cos(q₁+q₂). These form the shoulder column.",
  "Hold q₁ fixed. Only the second link responds: J₁₂=−L₂sin(q₁+q₂), J₂₂=L₂cos(q₁+q₂). The first row predicts X change; the second predicts Y change.",
  "Multiply columns by their rates and add: vₓ=J₁₁q̇₁+J₁₂q̇₂, vᵧ=J₂₁q̇₁+J₂₂q̇₂. The entries are m/rad, the rates rad/s and the result m/s.",
];
const example2 = [
  "Use L₁=1.2 m,L₂=0.8 m,q₁=0,q₂=90°. The tip is [1.2,0.8] m. Substituting sin 0=0,cos 0=1,sin 90°=1,cos 90°=0 gives J=[[-0.8,-0.8],[1.2,0]] m/rad.",
  "For q̇=[0.5,−0.25] rad/s, the shoulder contribution is [−0.4,0.6] m/s and the elbow contribution is [0.2,0] m/s. Their sum is [−0.2,0.6] m/s.",
  "Zero the shoulder rate: only the elbow column contributes. Zero both rates: the same nonzero matrix produces zero velocity. A negative rate reverses a contribution; it does not negate the geometry itself.",
];
for (let i = 1; i <= 12; i++) {
  const [title, course, why, analogy, limit] = jacobianMeta[i - 1];
  const source =
    i === 1
      ? "revolute"
      : i === 2
        ? "derivative"
        : i === 3
          ? "chain"
          : i === 4
            ? "second-order"
            : null;
  const base = source ? engineeringLessons[source] : null;
  engineeringLessons[`j${i}`] = lesson({
    title: `J${i} · ${title}`,
    course,
    why,
    analogy,
    limit,
    notice:
      base?.notice ||
      "The teal chain, labelled carried frames and live matrix use the same configuration. Purple arrows are sensitivity columns; orange arrows are rate-weighted velocity contributions. Read the legend and units before comparing lengths.",
    steps: base?.steps || derivation2,
    example: base?.example || example2,
    plain:
      base?.plain ||
      "The current geometry supplies independent sensitivity columns. Combine them using joint rates to obtain actual tool velocity; solve the inverse problem only within the available directions.",
    technical: base?.technical.slice(0, -3) || [],
    insight: limit,
    mistake:
      base?.mistake ||
      "Confusing the position map, its local derivative and the time response.",
    repair:
      base?.repair ||
      "Hold the configuration fixed. Activate one rate at a time, compare each column, then test zero rates and a straight-arm configuration.",
    check: base?.check || {
      prompt: "With q̇=0 and nonzero J, what is Cartesian velocity?",
      options: ["Zero", "Equal to J", "Undefined because the robot is parked"],
      correct: 0,
      reason:
        "J multiplies the rate vector. Geometry remains meaningful even when every rate is zero.",
    },
  });
}
function extend(id: string, patch: Partial<EngineeringLesson>) {
  engineeringLessons[id] = { ...engineeringLessons[id], ...patch };
}
extend("j6", {
  steps: [
    ...derivation2,
    "For column isolation, set q̇=[1,0] and then [0,1] rad/s. Each output equals the matching column numerically with velocity units. For general rates, draw both weighted arrows head to tail; their endpoint is the total velocity.",
  ],
  insight:
    "A column is an unweighted geometric sensitivity. Its contribution to actual velocity includes that joint’s signed rate.",
});
extend("j7", {
  steps: [
    ...derivation2,
    "Request a world velocity v*. Solve Jq̇≈v*. A direct inverse is allowed only for a full-rank square task matrix. At a singular configuration it is unavailable.",
    "The pseudoinverse chooses a least-squares, minimum-joint-norm solution. Decompose JJᵀ into orthogonal directions uᵢ with squared singular values σᵢ². Then q̇=Σ Jᵀuᵢ(uᵢ·v*)/σᵢ² for nonzero directions.",
    "Damped least squares replaces σᵢ² by σᵢ²+λ². This limits sensitivity to small singular values but deliberately permits tracking error. Inspect achieved velocity Jq̇ and residual v*−Jq̇ rather than judging rates alone.",
  ],
  example: [
    ...example2,
    "With that matrix, request v*=[−0.2,0.6] m/s. The Y equation 1.2q̇₁=0.6 gives q̇₁=0.5 rad/s. Then −0.8(0.5)−0.8q̇₂=−0.2 gives q̇₂=−0.25 rad/s. Residual is zero.",
    "At q₁=q₂=0, J=[[0,0],[2,0.8]]. An X request [1,0] m/s has no instantaneous solution. The pseudoinverse returns zero rates and a [1,0] residual; it must not claim success.",
  ],
  check: {
    prompt: "What does damping generally trade for smaller joint rates?",
    options: [
      "Some Cartesian tracking error",
      "A guaranteed exact solution everywhere",
      "Longer rigid links",
    ],
    correct: 0,
    reason:
      "The λ² term reduces amplification in weak singular directions and introduces bias.",
  },
});
extend("j8", {
  steps: [
    ...derivation2,
    "For the 2×2 position task, det J=L₁L₂ sin q₂. At q₂=0 or π, the determinant vanishes and the columns are dependent.",
    "Singular values are square roots of eigenvalues of JJᵀ. They give the stretch along orthogonal output directions. Rank counts nonzero singular values relative to the stated numerical tolerance.",
    "Condition number is σmax/σmin for full row rank and infinity when an output direction is lost. Near singularity, desired velocity along the weak direction requires increasingly large rates.",
  ],
  example: [
    "At the straight posture q₁=q₂=0, J=[[0,0],[2,0.8]] m/rad. Both columns lie along Y. Rank is 1; determinant is 0.",
    "JJᵀ=[[0,0],[0,4.64]], so singular values are √4.64≈2.1541 and 0 m/rad. X is lost instantaneously even though two motors remain installed.",
    "Bend the elbow slightly. The small singular value becomes positive; X velocity becomes locally possible but may require large rates. Finite motions can still reach X-displaced points by first changing posture.",
  ],
  insight:
    "An instantaneous singularity is a loss of independent local task motion, not a claim that the whole workspace has disappeared.",
  check: {
    prompt:
      "At a straight planar arm along +X, which instantaneous tool direction is unavailable?",
    options: ["X", "Y", "Both X and Y"],
    correct: 0,
    reason:
      "Both revolute columns are tangent to the arm, along Y. Their weighted sum cannot create X velocity at that instant.",
  },
});
extend("j9", {
  notice:
    "Choose planar or spatial mode. The ellipse or ellipsoid is centred on the current tool and represents velocity vectors, with a separate displayed scale. Singular directions are shown as principal axes.",
  steps: [
    ...derivation2,
    "Constrain the Euclidean norm of the revolute rate vector to at most 1 rad/s. Map that unit ball through the position Jacobian. Its boundary is a velocity ellipse in 2D or ellipsoid in 3D.",
    "The eigenvectors of JJᵀ give principal world directions; singular values give semiaxis lengths in m/s for the specified unit-rate budget. This does not bound each joint independently: a box budget would map to a different shape.",
    "A zero singular value collapses one semiaxis. In the spatial yaw–pitch–pitch robot, a posture with zero radial reach can also lose its yaw-produced translation direction.",
  ],
  example: [
    "For the planar straight arm, σ=[2.1541,0]. The unit-rate disk maps to a line segment on Y, not a filled 2D ellipse.",
    "The maximum Y speed is 2.1541 m/s under ‖q̇‖₂≤1 rad/s. Setting both rates to 1 would exceed that norm budget (√2 rad/s).",
    "In spatial mode at yaw=0, shoulder=0, elbow=90°, the translational singular values are about [1.5267,1.2,0.6288] m/rad. All three principal directions are available.",
  ],
  insight:
    "Manipulability is an instantaneous, budget-dependent velocity capability. It is different from position workspace and dynamic force capacity.",
  check: {
    prompt: "What input set defines this ellipsoid?",
    options: [
      "A unit Euclidean joint-rate ball",
      "All reachable joint positions",
      "Independent unlimited motor torques",
    ],
    correct: 0,
    reason:
      "The visualization maps ‖q̇‖₂≤1 through the current position Jacobian.",
  },
});
extend("j10", {
  steps: [
    ...derivation2,
    "Compute current error e=p*−p(q). It is a displacement in metres, not a desired pose suddenly applied to the robot.",
    "Use a damped local update Δq=Jᵀ(JJᵀ+λ²I)⁻¹e. Limit its Euclidean size to 0.25 rad to avoid treating a local linear approximation as a large exact map.",
    "Try step fractions α=1,1/2,…,1/128. Accept only a step that reduces actual nonlinear position error. Recompute J at the accepted configuration.",
    "Stop when error is below 10⁻⁵ m, at the iteration limit, or when no tested step reduces error. Scrub the recorded iterations to inspect the current J, proposed update, accepted fraction and next error.",
  ],
  example: [
    "Start at q=[0.6,0.8] rad and target [0.8,1,0] m with 1.2/0.8 m links. The initial tip is approximately [1.1264,1.4659,0] m; error magnitude is approximately 0.569 m.",
    "A local DLS update moves toward the target, but its proposed size is limited before evaluation. The accepted next tip is computed by forward kinematics, not by adding the predicted linear displacement to the drawing.",
    "Request [4,0,0] m from the straight 2 m arm. The solver stalls with nonzero error and reports it. It cannot manufacture longer links or conceal a failed iteration.",
  ],
  insight:
    "Numerical IK is a traceable sequence of local approximations with explicit stopping and failure conditions.",
  check: {
    prompt: "What should happen when no tested step reduces actual error?",
    options: [
      "Report a stalled solve",
      "Declare convergence because J was calculated",
      "Stretch links until the target is reached",
    ],
    correct: 0,
    reason:
      "A proposed linear update is not evidence of convergence. Check the nonlinear error and expose failure.",
  },
});
extend("j11", {
  notice:
    "A red force vector acts at the simulated tool. The panel displays JᵀF and both sides of the power identity. All forces and position columns use the same world frame.",
  steps: [
    ...derivation2,
    "For a small virtual joint displacement δq, the tool displacement is δp=Jδq. “Virtual” means an infinitesimal compatible hypothetical motion, not a new time simulation.",
    "Tool work is Fᵀδp. Substitute Jδq: FᵀJδq=(JᵀF)ᵀδq. Comparing this with joint work τᵀδq identifies generalized joint force τ=JᵀF.",
    "For actual compatible velocities, F·v=τ·q̇. A revolute generalized force is torque in N·m; a prismatic generalized force is force in N. Radian is dimensionless in SI energy accounting.",
    "This computes the joint loads corresponding to the stated tool force sign. Balancing an external force may require opposite actuator effort. Gravity, inertia and friction are additional terms.",
  ],
  example: [
    "At q=[0,90°], J=[[-0.8,-0.8],[1.2,0]] m/rad. Let F=[2,−3] N.",
    "Shoulder torque is (−0.8)(2)+(1.2)(−3)=−5.2 N·m. Elbow torque is (−0.8)(2)+0(−3)=−1.6 N·m.",
    "For q̇=[0.5,−0.25], joint power is (−5.2)(0.5)+(−1.6)(−0.25)=−2.2 W. Tool velocity [−0.2,0.6] gives F·v=2(−0.2)−3(0.6)=−2.2 W. Negative power means this applied force opposes net motion.",
  ],
  insight:
    "Velocity maps forward through J; compatible generalized forces map backward through Jᵀ because work must agree.",
  check: {
    prompt:
      "Which relationship maps a world tool force to joint generalized force?",
    options: ["τ=JᵀF", "τ=JF", "τ=Jq̇"],
    correct: 0,
    reason:
      "Transpose follows from equality of virtual work. Force and velocity mappings have distinct dimensions.",
  },
});
extend("j12", {
  steps: [
    ...derivation2,
    "Independently reconstruct position, all four planar Jacobian entries, a rate-weighted velocity, determinant/rank, a finite-difference check and a differential IK solution. Store each evidence dimension separately.",
    "Then diagnose a changed arm length or unfamiliar posture. Explain which quantities change and which assumptions remain. Use the linked Python workshop for actual isolated implementation tests; saved text alone is not executed evidence.",
  ],
  example: [
    ...example2,
    "Check det J=0.96 m²/rad² at this posture. The matrix has rank 2; the earlier desired velocity is feasible.",
    "Perturb only q₂ by h. Verify [p(q₁,q₂+h)−p(q₁,q₂)]/h approaches [−0.8,0] m/rad. This checks one column independently of a memorized matrix.",
    "Finally command a straight configuration and explain why the same inverse request may fail. A correct answer at one posture does not prove transfer or delayed retention.",
  ],
  insight:
    "Trust a chain of independent checks: geometry → derivative → velocity → feasible inverse → numerical validation → physical interpretation.",
});

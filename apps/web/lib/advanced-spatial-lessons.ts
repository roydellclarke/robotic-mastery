import type { AdvancedLab } from "./advanced-spatial";
import type { TransformLesson } from "./transform-lessons";
export const advancedLessons: Record<AdvancedLab, TransformLesson> = {
  "euler-order": {
    number: 13,
    title: "Euler angles and rotation order",
    course: 11,
    why: "A camera mount can have three angle readings yet face the wrong direction if its software assumes a different axis order or mistakes local-axis turns for world-axis turns.",
    role: "A rotation sequence specifies not just three numbers, but which axes are used at each step. Intermediate frames reveal where noncommutativity enters.",
    prior:
      "Rotation matrices carry basis directions. Matrix products act rightmost-first on column vectors; X, Y and Z name the reference axes.",
    next: "Euler representation singularities, quaternion conversions and multi-frame orientation composition depend on an explicit convention.",
    analogy:
      "Turn a book around one edge and then another. Repeating the same two angle amounts in the opposite order generally leaves a different edge facing you.",
    boundary:
      "The analogy must distinguish a room-fixed axis from an edge carried by the book. These are different rotation instructions, even if the axis letters match.",
    plain:
      "The order tells you which turn is applied first. Extrinsic turns use fixed world axes; intrinsic turns use axes carried by the already rotated object. Reversing a sequence generally changes its result.",
    steps: [
      "Assign roll to the X angle, pitch to Y and yaw to Z. In this lab the order string lists actual application order, not an unexplained library convention.",
      "For extrinsic XYZ, apply Rx first, then Ry, then Rz. The column-vector matrix is Rz Ry Rx because the rightmost operation acts first.",
      "After the first turn the basis is Rx. After the second it is Ry Rx. After the third it is Rz Ry Rx. Inspect these intermediate matrices and frame diagrams.",
      "For intrinsic XYZ, each next axis is body-attached, giving Rx Ry Rz. Intrinsic XYZ is equivalent to extrinsic ZYX with the same axis-angle values.",
      "The timeline animates each operation in sequence. Its current matrix uses the actual partial angles, while the completed-stage matrices show the planned sequence.",
    ],
    example: [
      "Start with p=[0,1,0]. Turn +90° about fixed X: the point becomes [0,0,1].",
      "Then turn +90° about fixed Y: [0,0,1] becomes [1,0,0]. Thus extrinsic XY gives [1,0,0].",
      "Reverse the order. Y +90° leaves [0,1,0] unchanged, then X +90° sends it to [0,0,1].",
      "The angle values did not change; the operation order did. Select intrinsic versus extrinsic and inspect the planned frames before comparing final results.",
    ],
    technical: [
      "Default: fixed-axis/extrinsic XYZ application order, R=Rz(yaw)Ry(pitch)Rx(roll), matching the existing academy. Internal angles are radians; displayed controls use degrees.",
      "Each rotation is a dimensionless 3×3 proper matrix. The point is a 3×1 column in metres. All intermediate matrices remain proper rotations.",
      "The small frame diagrams are projections of the actual computed 3D basis columns. The main scene is genuine 3D and uses the current timeline matrix, not a separate animation.",
      "A sequence convention is essential metadata. Three numbers alone are insufficient to identify a rotation convention.",
    ],
    insight:
      "Three angle values do not define an orientation convention: axis order and fixed-versus-moving axes are part of the mathematical instruction.",
    misconception: "Treats Euler rotation order as interchangeable",
    repair:
      "Load X=90°, Y=90°, Z=0 and compare extrinsic XYZ with YXZ; follow [0,1,0] through both sequences.",
    animation:
      "Three target turns are applied successively across the 8-second timeline.",
    python:
      'import math\ndef axis_rotation(axis,q):\n    c,s=math.cos(q),math.sin(q)\n    return {"X":[[1,0,0],[0,c,-s],[0,s,c]],"Y":[[c,0,s],[0,1,0],[-s,0,c]],"Z":[[c,-s,0],[s,c,0],[0,0,1]]}[axis]\ndef product(A,B):\n    return [[sum(A[i][k]*B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]',
  },
  "gimbal-lock": {
    number: 14,
    title: "Gimbal lock without losing physical rotation",
    course: 13,
    why: "A valid tool orientation can be represented by Euler angles near pitch 90°, but converting desired angular motion into independent Euler-angle rates becomes ambiguous or ill-conditioned.",
    role: "A genuine three-ring gimbal shows which parameter axes line up, so a representation singularity is not mistaken for a rigid body losing a physical degree of freedom.",
    prior:
      "Default ZYX Euler orientation means Rz(yaw)Ry(pitch)Rx(roll), equivalent to fixed-axis XYZ application order. A rate axis is the physical direction produced by changing one angle.",
    next: "Quaternion orientation representations avoid this Euler-coordinate singularity. A manipulator Jacobian singularity is a separate issue involving the robot’s task map.",
    analogy:
      "Imagine three nested rings carrying a camera. The outer yaw ring turns about world Z; the middle pitch ring is carried by yaw; the inner roll ring is carried by both.",
    boundary:
      "The rings illustrate the Euler parameter axes. The body still has three physical orientation degrees of freedom; the coordinate-rate description loses an independent direction at this configuration.",
    plain:
      "At pitch ±90°, the yaw and roll axes lie on the same line, possibly pointing opposite ways. Two angle controls then describe the same instantaneous rotational direction rather than three independent directions.",
    steps: [
      "The yaw-rate axis is world Z=[0,0,1]. The pitch-rate axis is the Y direction after yaw. The roll-rate axis is X after yaw and pitch.",
      "Put these three axes into columns ordered [yaw rate, pitch rate, roll rate]. Their weighted sum gives body angular velocity.",
      "At pitch +90°, the carried X axis becomes world −Z. Yaw and roll columns are opposite, so they are linearly dependent.",
      "Increase yaw and roll by the same small amount at +90° pitch. Their orientation effects cancel: the angle values change while the represented orientation can remain unchanged.",
      "Compare pitch 89° and 90°. The represented orientation stays a valid proper rotation in both cases; the angular-rate map changes rank only at the singular limit.",
    ],
    example: [
      "Set yaw=0°, pitch=90°, roll=0°. The three rate axes are [0,0,1], [0,1,0] and [0,0,−1].",
      "The first and third columns lie on one line. The Euler-rate map has rank 2, not 3.",
      "Apply yaw +10° and roll +10° together. At this pitch, Rz(10°)Ry(90°)Rx(10°) represents the same orientation as Ry(90°).",
      "The body rotation determinant remains +1. The singularity belongs to these Euler coordinates, not to physical 3D space disappearing.",
    ],
    technical: [
      "For rates ordered [yaẇ,pitcḣ,roll̇], the 3×3 axis map has determinant −cos(pitch). Rates have rad/s, and angular velocity has rad/s.",
      "A rate-map rank of 2 means only two independent angular-velocity directions are spanned by these coordinate-rate columns at the singular configuration.",
      "Ring geometry and axis arrows use the actual intermediate matrices Rz, RzRy and RzRyRx. Tick marks make rotations about a circular ring’s own axis visible.",
      "Do not label this a planar robot position singularity. That uses a different Jacobian and different task coordinates.",
    ],
    insight:
      "Gimbal lock is loss of independent Euler-rate coordinates; the rigid body’s physical ability to have three-dimensional orientation does not vanish.",
    misconception:
      "Confuses Euler representation singularity with physical loss of rotational freedom",
    repair:
      "Load pitch +90°, inspect the aligned rate axes, then apply the paired yaw/roll step and compare the unchanged orientation.",
    animation:
      "Pitch approaches +90° over 8 seconds; yaw and roll remain fixed.",
    python:
      "import math\ndef euler_rate_axes(yaw,pitch):\n    c,s=math.cos(yaw),math.sin(yaw)\n    cp,sp=math.cos(pitch),math.sin(pitch)\n    return [[0,-s,c*cp],[0,c,s*cp],[1,0,-sp]]",
  },
  quaternion: {
    number: 15,
    title: "Quaternion orientation and explicit normalization",
    course: 13,
    why: "A controller needs an orientation representation that can pass through Euler pitch 90° without the Euler-coordinate rate axes becoming ambiguous.",
    role: "Unit quaternions encode proper rotations with a norm constraint, support composition/interpolation, and expose a sign equivalence that must not be mistaken for different orientations.",
    prior:
      "A proper rotation has an axis and angle. Quaternion components are ordered x,y,z,w here; they are not Cartesian point coordinates.",
    next: "SLERP uses unit quaternions to interpolate orientation. Pose and trajectory algorithms must preserve normalization and handle the double representation.",
    analogy:
      "Two different map labels can identify the same physical place. Similarly, q and −q are two component descriptions of the same orientation.",
    boundary:
      "The four values do not describe a point in ordinary 3D space. They satisfy a unit-norm constraint, and changing all signs is a representation change, not a physical half turn.",
    plain:
      "A unit quaternion stores rotation using four constrained numbers. Its norm must be one before it is used as an orientation. The opposite quaternion describes exactly the same rotation.",
    steps: [
      "For a unit axis a and rotation angle θ, form vector components a sin(θ/2) and scalar component cos(θ/2). The half-angle is part of the definition.",
      "The squared norm is sin²(θ/2)||a||²+cos²(θ/2)=1, so normalized input lies on a unit sphere in four component coordinates.",
      "Four components minus one continuous norm constraint leave three continuous orientation degrees of freedom. The q/−q ambiguity is discrete and removes no additional continuous dimension.",
      "For independent component input, compute the raw norm and explicitly normalize. A zero quaternion cannot be normalized and must not be applied as an orientation.",
      "Compare q and −q matrices. Their entries involve squared components and pairwise products, so negating every component leaves the rotation unchanged.",
    ],
    example: [
      "For a +90° Z rotation, the unit axis is [0,0,1], θ/2=45°, and sin 45°=cos 45°=√0.5.",
      "The xyzw quaternion is [0,0,√0.5,√0.5]. Its norm is √(0.5+0.5)=1.",
      "Its matrix sends [1,0,0] to [0,1,0]. Negating all four components gives the same matrix and the same output.",
      "Enter a nonunit quaternion and inspect the warning. Normalize explicitly before rendering the active orientation; the norm-zero case remains invalid.",
    ],
    technical: [
      "The unit quaternion q=[x,y,z,w] has dimensionless components. Its equivalent rotation is a dimensionless 3×3 proper matrix.",
      "Axis-angle output is reported with a unit axis and an angle in radians. At identity rotation the axis is not unique; the display chooses X only as a convention and labels the ambiguity.",
      "Euler input uses RzRyRx. Independent quaternion input is rejected as an active orientation until its norm is within 10⁻⁶ of one; normalization is an explicit learner action.",
      "The interpolation parameter goes from the chosen start orientation to the target quaternion along a shortest orientation arc. The raw start quaternion and actual interpolated quaternion are shown separately.",
    ],
    insight:
      "Four quaternion components represent three rotational degrees of freedom through a unit-norm constraint, and q and −q represent the same orientation.",
    misconception:
      "Treats quaternion components as a free 4D physical position or treats −q as a different orientation",
    repair:
      "Load the +90° Z unit quaternion, negate its sign and verify that the matrix and transformed point remain identical.",
    animation:
      "The normalized parameter interpolates from the selected start orientation to the displayed target orientation.",
    python:
      'import math\ndef normalize(q):\n    n=math.sqrt(sum(x*x for x in q))\n    if n == 0: raise ValueError("zero quaternion")\n    return [x/n for x in q]\ndef axis_quaternion(axis,angle):\n    n=math.sqrt(sum(x*x for x in axis))\n    if n == 0: raise ValueError("zero axis")\n    return [x/n*math.sin(angle/2) for x in axis]+[math.cos(angle/2)]',
  },
  slerp: {
    number: 16,
    title: "SLERP versus normalized linear interpolation",
    course: 33,
    why: "A camera trajectory may need constant angular speed between two fixed orientations. Interpolating quaternion components and normalizing gives a valid rotation, but not generally uniform angular speed.",
    role: "Compare SLERP’s spherical path parameterization with NLERP using the same endpoints and parameter; geometry, angles and local rates must agree.",
    prior:
      "Unit quaternion normalization, q/−q equivalence and orientation angle are distinct from component-space distances.",
    next: "Cartesian pose trajectories combine orientation interpolation with separately chosen position interpolation and timing laws.",
    analogy:
      "Walking along a circular arc at a steady pace differs from walking along its chord and repeatedly projecting back to the circle. Both can share endpoints while progressing through angles differently.",
    boundary:
      "The sphere here is the unit-quaternion representation, not the robot’s physical workspace. The quaternion arc angle is half the physical orientation angle.",
    plain:
      "SLERP advances a fixed fraction of the orientation angle for a fixed fraction of its parameter. NLERP normalizes a straight component blend; it can change its angular pace even with the same start and finish.",
    steps: [
      "Normalize both endpoints. If their dot product is negative, negate one endpoint so equivalent quaternion signs do not select the unnecessarily long path.",
      "Let Ω=acos(q₀·q₁) after the sign correction. SLERP weights are sin((1−u)Ω)/sin Ω and sin(uΩ)/sin Ω.",
      "These weights trace the spherical arc. For fixed endpoints and uniformly changing u, physical angle travelled is u times the total orientation angle.",
      "NLERP instead normalizes (1−u)q₀+u q₁. This lies on the correct rotation sphere after normalization, but its angular progression is generally nonuniform.",
      "For endpoints that are almost identical, use a stable normalized blend rather than dividing by a sine very close to zero.",
    ],
    example: [
      "Start at identity [0,0,0,1] and end at a +120° Z rotation [0,0,sin 60°,cos 60°].",
      "At u=0.25, SLERP has travelled 0.25×120°=30°. At u=0.5 it has travelled 60°.",
      "NLERP at u=0.25 blends to [0,0,0.25 sin 60°,0.75+0.25 cos 60°] before normalization. Its resulting angle is about 27.7958°, not 30°.",
      "At the midpoint the methods coincide for these endpoints, so checking only u=0.5 would miss the different angular-speed behaviour.",
    ],
    technical: [
      "SLERP and NLERP inputs and outputs are unit xyzw quaternions. The normalized parameter u is dimensionless; orientation angle is in radians.",
      "The displayed local rates are radians per unit u. For a uniform 8-second playback at 1×, divide them by 8 to obtain rad/s; a different timing law changes physical angular speed.",
      "Shortest-path handling accounts for the q/−q double representation. At an exact 180° orientation separation, equally short arc choices exist; this is not a failure of normalization.",
      "The stable near-equal-endpoint fallback preserves endpoints and normalization. The displayed comparison uses the same shortest-path hemisphere correction in both methods.",
    ],
    insight:
      "Fixed endpoints and uniform SLERP parameter give constant angular speed; normalized component interpolation does not generally have that timing property.",
    misconception:
      "Assumes a normalized quaternion blend automatically has constant angular speed",
    repair:
      "Compare the methods at u=0.25 and u=0.75, not just at the midpoint; inspect both angle and local-rate readouts.",
    animation:
      "The interpolation parameter u increases uniformly from 0 to 1 over 8 seconds at 1× playback.",
    python:
      "import math\ndef slerp(q0,q1,u):\n    def unit(q): return [x/math.sqrt(sum(v*v for v in q)) for x in q]\n    a,b=unit(q0),unit(q1)\n    d=sum(x*y for x,y in zip(a,b))\n    if d<0: b=[-x for x in b]; d=-d\n    if d>.999999: return unit([(1-u)*x+u*y for x,y in zip(a,b)])\n    angle=math.acos(min(1,d))\n    return unit([(math.sin((1-u)*angle)*x+math.sin(u*angle)*y)/math.sin(angle) for x,y in zip(a,b)])",
  },
  "homogeneous-coordinates": {
    number: 17,
    title: "Homogeneous points and directions",
    course: 14,
    why: "A camera-to-base transform must move a measured point by the camera offset, but it must not add that offset to a free direction such as a tool approach direction.",
    role: "The last coordinate specifies whether translation participates, allowing a single matrix to handle two distinct geometric roles correctly.",
    prior:
      "A point has a position relative to an origin. A free direction is a difference between points and has no unique physical tail.",
    next: "Rigid 4×4 transforms, transform chaining and tool-vector conversion rely on preserving this point/direction distinction.",
    analogy:
      "An address changes when you move its origin, while the instruction “face north” does not acquire the distance from that origin. Both use coordinates, but only one is a location.",
    boundary:
      "The bookkeeping coordinate is not a fourth physical spatial dimension. Direction arrows are drawn from the origin only for comparison; a free direction has no absolute starting point.",
    plain:
      "Use w=1 for a point and w=0 for a direction. The translation column is multiplied by w, so it moves a point but contributes zero to a direction.",
    steps: [
      "Build T with a rotation R, translation t and bottom row [0,0,0,1]. Its input is [pₓ,pᵧ,p_z,w]ᵀ.",
      "Multiplying the top three rows gives Rp+t w. Multiplying the bottom row returns w unchanged.",
      "For w=1, this is Rp+t: the full point location changes with both orientation and origin offset.",
      "For w=0, the translation term disappears and only Rp remains. This agrees with subtracting two translated points, where their shared shift cancels.",
      "Move only the translation controls while w=0. The local frame can move, but the free direction’s world components do not respond to that shift.",
    ],
    example: [
      "Take R=I, t=[1,0,0] m and the coordinate triple [0,1,0].",
      "As a point, [0,1,0,1] maps to [1,1,0,1]. The translation adds one metre along X.",
      "As a direction, [0,1,0,0] maps to [0,1,0,0]. The same matrix adds no shift.",
      "A +90° Z rotation still turns both triples. The w switch suppresses translation, not rotation.",
    ],
    technical: [
      "T has dimensions 4×4. A homogeneous point/direction column has four entries but describes three physical spatial components plus one representation tag.",
      "R is dimensionless and t is in metres. Here the example direction is a displacement direction with metre-labelled components; unit direction vectors would instead be dimensionless.",
      "The output fourth coordinate equals the input w for these rigid affine transforms. We do not introduce projective division or perspective camera coordinates in this lab.",
      "The same R,t,w computation drives the scene, numerical readouts and prediction checks. Switching w changes the geometric role and rendering, not a hidden second calculation.",
    ],
    insight:
      "Homogeneous w=1 includes translation for points; w=0 excludes translation for directions without inventing another physical spatial axis.",
    misconception: "Adds an origin translation to a free direction",
    repair:
      "Switch to direction w=0, then vary translation X. Compare with the point case using the same triple.",
    animation:
      "Yaw advances by +90°; translation stays fixed so point and direction rotation can be compared.",
    python:
      "def homogeneous_map(R,t,p,w):\n    return [sum(R[i][j]*p[j] for j in range(3))+t[i]*w for i in range(3)]+[w]",
  },
  "homogeneous-transform": {
    number: 18,
    title: "The 4×4 rigid transformation matrix",
    course: 14,
    why: "A robot may need to express an object point through several translated and rotated frames. Handling orientation and origin shift consistently is essential for a correct world location.",
    role: "A homogeneous transform bundles rotation and translation into a matrix operation that can later be composed with other transforms.",
    prior:
      "The 3×3 rotation columns express local unit axes in the world frame; a translation locates the local origin; w separates points from directions.",
    next: "Frame-chain composition and multi-link forward kinematics multiply these transforms in a documented order.",
    analogy:
      "An instruction card can specify both how to face and where to start. The rotation block supplies the facing directions and the translation column supplies the starting location.",
    boundary:
      "Bundling the instructions does not make rotation and translation interchangeable. The matrix order and the reference frame of each translation still matter.",
    plain:
      "Rotate the local point into world directions, then add the world location of its local origin. The bottom row carries the bookkeeping coordinate through to the next operation.",
    steps: [
      "Write R as the upper-left 3×3 block, t as the top three entries of the last column, and [0,0,0,1] as the bottom row.",
      "Multiply a point [p,1]: the first three outputs are Rp+t and the final output is 1.",
      "Inspect the rotation block independently: its columns must remain unit and perpendicular, with determinant +1 for a proper rigid pose.",
      "Change only translation and verify that the body dimensions and orientation stay fixed. Change only rotation and inspect how the local point moves around its frame origin.",
      "During playback, the actual rotation follows a quaternion orientation interpolation and the origin follows a linear displacement interpolation. The live matrix is the transform actually rendered at that parameter.",
    ],
    example: [
      "Use +90° yaw and t=[1,0,0] m. The 4×4 rows are [0,−1,0,1], [1,0,0,0], [0,0,1,0], [0,0,0,1].",
      "For p=[1,0,0] m, the rotation gives [0,1,0] m. Adding the origin offset gives [1,1,0] m.",
      "The full matrix product returns [1,1,0,1]ᵀ. Each stage has the same meaning as the separate rotation-and-shift calculation.",
      "Switch w to zero: the same direction becomes [0,1,0,0]ᵀ because the last column no longer adds translation.",
    ],
    technical: [
      "T_WL maps local coordinates to world coordinates using column vectors. Its inverse is [[Rᵀ,−Rᵀt],[0,0,0,1]], not simply a transpose of the whole 4×4 matrix.",
      "The rotation block is dimensionless; translation entries carry metres. The bottom row is representation bookkeeping and does not describe a physical coordinate axis.",
      "Controls specify the target pose. The timeline parameter u=1 shows that target; playback begins at identity and zero translation and interpolates to it.",
      "Block highlighting identifies the rotation, translation and homogeneous row without altering the mathematical state.",
    ],
    insight:
      "A homogeneous matrix makes rotation and translation one composable operation while preserving their different geometric roles.",
    misconception:
      "Treats the translation column as a rotated basis axis or transposes the entire transform to invert it",
    repair:
      "Highlight each block, apply the worked point, and compare the rotated point with the separately added origin shift.",
    animation:
      "The identity pose interpolates to the selected target pose over 8 seconds; the matrix displays the actual current pose.",
    python:
      "def rigid_transform(R,t):\n    return [list(R[i])+[t[i]] for i in range(3)]+[[0,0,0,1]]",
  },
  "homogeneous-row": {
    number: 19,
    title: "Why the homogeneous row preserves chaining",
    course: 14,
    why: "A compact 2×3 matrix can rotate and translate a 2D point once, but its two-entry output no longer has the bookkeeping coordinate needed by the next 2×3 map.",
    role: "Removing the row lets you see the exact dimension mismatch instead of memorizing that homogeneous matrices need an extra row.",
    prior:
      "Matrix multiplication requires the left column count to match the right row count. A 2D point becomes a 3-entry homogeneous column by appending 1.",
    next: "Square homogeneous transforms close under ordinary multiplication, enabling robot frame chains without manual coordinate re-attachment.",
    analogy:
      "A relay form can calculate an answer while dropping an identification field needed by the next station. Preserving that field keeps the next operation well-formed.",
    boundary:
      "The missing field is mathematical bookkeeping, not an extra physical dimension. You could manually append 1 again or compose rotation and translation separately.",
    plain:
      "A rectangular augmented map still performs one rotation and translation. The extra row is what keeps the homogeneous coordinate in the output, making direct matrix chaining possible.",
    steps: [
      "In 2D, [R t] has dimensions 2×3 and multiplies [x,y,1]ᵀ of size 3×1, producing a valid 2×1 Cartesian result.",
      "A second 2×3 matrix expects a 3×1 input. It cannot directly multiply that 2×1 result: the inner dimensions 3 and 2 do not match.",
      "Appending [0,0,1] creates a 3×3 matrix. It returns [x′,y′,1]ᵀ, preserving the coordinate needed by the next operation.",
      "Two 3×3 homogeneous transforms multiply directly, and their product maps the original 3×1 homogeneous point to another such point.",
      "Rotation and translation could already be composed with separate R,t formulas. The row makes their combined form closed under ordinary matrix multiplication.",
    ],
    example: [
      "For +90° and translation [1,0], the rectangular rows are [0,−1,1] and [1,0,0]. Multiplying [1,0.5,1]ᵀ gives [0.5,1]ᵀ.",
      "That one operation worked. But attempting to multiply two 2×3 transforms is invalid because the inner dimensions are 3 and 2.",
      "Restore [0,0,1]. The same geometric point becomes [0.5,1,1]ᵀ; the first two coordinates did not change.",
      "Now the two 3×3 transforms compose. The added row preserves a representation coordinate, not a new physical height.",
    ],
    technical: [
      "This laboratory is deliberately 2D: ordinary points have two coordinates, homogeneous points three. The bookkeeping coordinate must not be confused with physical Z.",
      "The matrix checker reports incompatible dimensions instead of inventing a product or silently padding an output.",
      "For the frame-chain convention T02=T01T12, T12 acts first on the point and T01 acts second. The displayed matrices and composed result follow that order.",
      "Only rigid affine bottom rows are demonstrated. General projective transformations and nonunit output w are outside this experiment.",
    ],
    insight:
      "The homogeneous row preserves the extra coordinate so rotation-and-translation maps can chain by ordinary square-matrix multiplication.",
    misconception:
      "Thinks removing the homogeneous row prevents even one translation, or treats direct rectangular chaining as dimensionally valid",
    repair:
      "Remove the row: observe that one map still works while direct chaining is rejected. Restore it and inspect the unchanged 2D geometry and valid 3×3 product.",
    animation:
      "Yaw changes the first planar transform; the bottom-row toggle affects representation dimensions, not the one-step geometric result.",
    python:
      'def multiply(A,B):\n    if len(A[0]) != len(B):\n        raise ValueError("incompatible inner dimensions")\n    return [[sum(A[i][k]*B[k][j] for k in range(len(B))) for j in range(len(B[0]))] for i in range(len(A))]',
  },
  composition: {
    number: 20,
    title: "Compose frames and a fixed-link robot chain",
    course: 19,
    why: "A tool location can be described relative to a wrist, which is relative to a base. Simply adding translation triples ignores the directions in which a relative displacement was measured.",
    role: "Frame composition rotates a child translation into the parent’s reference before adding it, and multiplies the two orientations in the correct order.",
    prior:
      "T01 maps frame 1 to frame 0; T12 maps frame 2 to frame 1. A translation column belongs to its parent reference frame.",
    next: "Serial robot forward kinematics, tool offsets and sensor-frame fusion extend the same composition across longer chains.",
    analogy:
      "From a doorway, walk one metre forward. If the doorway faces left in the room, that local forward step is a room-left step, not another room-forward step.",
    boundary:
      "Directions must be expressed in a common frame before addition. In free-frame mode the connecting segments show origins, not fixed physical link lengths; the robot mode separately enforces link lengths.",
    plain:
      "Multiply the rotations, rotate the child displacement into the world directions, and only then add the parent origin. Upstream rotation changes where downstream offsets point.",
    steps: [
      "Write T01=[[R1,t1],[0,1]] and T12=[[R2,t2],[0,1]]. Their translation columns are expressed in different parent frames.",
      "Block multiplication gives combined rotation R1R2 and combined position t1+R1t2.",
      "R1t2 is necessary because t2 is measured along frame-1 axes. Adding t1+t2 would silently treat it as already measured in world directions.",
      "A frame-2 point maps by R1R2p+t1+R1t2. Applying T12 then T01 separately must give the same world point.",
      "In the fixed-link 2R mode, each child origin is a rotated local link-length displacement. Changing either joint angle preserves both physical link lengths.",
    ],
    example: [
      "Set frame 1 at [1,0,0] m with +90° yaw. Frame 2 is [1,0,0] m along frame 1’s X, with no additional rotation.",
      "Rotate that child offset: R1[1,0,0]=[0,1,0] m.",
      "Add the parent origin: [1,0,0]+[0,1,0]=[1,1,0] m. Naively adding the two original triples would give the wrong result [2,0,0].",
      "Enable the 2R chain and hold its lengths at 1.2 m and 0.8 m. Joint changes move the elbow/tool but never resize either link.",
    ],
    technical: [
      "Each T is 4×4, each R is 3×3, and each translation is a 3×1 column in metres. Products use column-vector order; the rightmost frame mapping acts first.",
      "The final matrix equals T01T12 numerically, including the rotated translation term. The scene uses those actual intermediate and final frame origins.",
      "Free-frame controls specify independent 3D relative poses. In robot mode, only planar revolute yaw joints and positive fixed link lengths are used; no six-axis model is implied.",
      "Robot-mode transforms use T01=[Rz(q1),Rz(q1)[L1,0,0]] and T12=[Rz(q2),Rz(q2)[L2,0,0]]. Their product reproduces the existing 2R forward-kinematics equations.",
    ],
    insight:
      "Translations can only be added after their reference directions agree: p02=p01+R01p12.",
    misconception:
      "Adds relative translations without rotating them into a common frame",
    repair:
      "Load the +90° parent example and compare the true [1,1,0] result with the naive [2,0,0] sum.",
    animation:
      "The parent yaw changes; child-relative coordinates stay fixed, exposing the upstream effect on the final frame.",
    python:
      "def product(A,B):\n    return [[sum(A[i][k]*B[k][j] for k in range(4)) for j in range(4)] for i in range(4)]\n# T02 = product(T01, T12); T12 acts first on a frame-2 point.",
  },
};

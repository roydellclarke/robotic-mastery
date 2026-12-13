export const planningIds = ["dh", "poe", "workspace", "trajectory"] as const;
export type PlanningLab = (typeof planningIds)[number];
type Lesson = {
  title: string;
  course: number;
  why: string;
  analogy: string;
  limit: string;
  notice: string;
  example: string[];
  plain: string;
  technical: string[];
  insight: string;
  prediction: string;
  diagnosis: string;
};
export const planningLessons: Record<PlanningLab, Lesson> = {
  dh: {
    title: "Standard and Craig modified DH",
    course: 17,
    why: "A robot description is a sequence of relative frames. A parameter table is meaningful only with its frame-placement convention and multiplication order. This laboratory builds on homogeneous transforms and supports robot modelling, geometric Jacobians and debugging a wrong tool pose.",
    analogy:
      "Imagine following directions on a floor: turn left, walk a metre, then take a lift. Walking before turning sends you to a different place. A DH row similarly records elementary turns and shifts relative to carried axes.",
    limit:
      "Directions describe the order of rigid motions, but do not choose the robot's DH frames for you. Joining displayed frame origins is a kinematic schematic, not a manufactured link mesh or a collision model.",
    notice:
      "Each labelled frame is computed by the cumulative matrix. Teal segments connect successive elementary translation stages. Changing the convention with the same numeric table intentionally changes the mechanism; it is not an automatic conversion of a physical robot between conventions. Select a row to change only its joint or a single fixed parameter.",
    example: [
      "Start with ONE revolute row: a=1 m, d=0.4 m, alpha=0 rad, theta=0 rad and q=pi/2 rad. The base axes are world X/Y/Z and the tool point initially has coordinates [0,0,0,1] in its own frame. This fixed example is separate from the three-row explorer.",
      "For standard DH, first describe a new frame turned 90 degrees about old +Z. Its X axis now points along world +Y. The Z displacement is 0.4 m. Its local X displacement of 1 m therefore contributes [0,1,0] m in world coordinates. Adding displacements gives [0,1,0.4] m. Positive Y is consistent with the right-hand turn from X toward Y.",
      "For modified DH using the SAME numbers, the 1 m X displacement comes before the Z turn. It remains [1,0,0] m. With alpha=0, the 0.4 m Z displacement remains world +Z. The resulting origin is [1,0,0.4] m. The two results differ by [-1,1,0] m even though both rotations are proper and both tables contain identical numbers.",
      "Why? A=[R,p;0,1] multiplies a column point as Rp+p_origin. In AB, B's displacement is expressed in A's basis: the composed translation is p_A+R_A p_B. In the standard example Rz(90 degrees)[1,0,0]=[0,1,0]. In the modified example the early Tx is already in the old frame. This bridge is why changing multiplication order moves the origin.",
      "Check limits: q=0 and alpha=0 make these one-row examples agree at [1,0,0.4] m. With a=0, alpha=0 they also agree at any q. These special cases can hide an order bug; use nonzero length and a nonzero angle to expose it. Neither case proves that arbitrary standard and modified tables are interchangeable.",
    ],
    plain:
      "A DH row is a compact recipe for constructing the next coordinate frame. The recipe fixes which carried axis each shift or turn uses. A revolute coordinate adds to the row's Z angle. A prismatic coordinate adds to its Z displacement. Fixed lengths and twists stay fixed while that joint moves.",
    technical: [
      "Standard A_i=Rz(theta_i) Tz(d_i) Tx(a_i) Rx(alpha_i). Craig modified A_i=Tx(a_(i-1)) Rx(alpha_(i-1)) Rz(theta_i) Tz(d_i). X translations and X rotations commute with each other, as do the two Z operations; the X and Z groups generally do not commute. These are frame maps; the rightmost factor acts first on a point column, while a frame recipe accumulates successive local operations by postmultiplication.",
      "a and d are distances in metres; alpha and theta are signed angles in radians. For an R row, theta=theta_offset+q and d is fixed; q is in radians. For a P row, d=d_offset+q and theta is fixed; q is in metres. A twist alpha turns about +X. A positive alpha=pi/2 carries old Y toward old Z, so a later local Z can point along world -Y. A negative coordinate is a signed displacement/turn, not a negative link length.",
      "T_world,tool=A_1 A_2 ... A_n. Read the subscripts as maps from the frame on the right to the frame on the left. Adjacent frame names cancel in composition. Each intermediate matrix in the readout is a cumulative world map. A proper rigid matrix has bottom row [0,0,0,1], R transpose R=I and det R=+1. A correct determinant alone cannot detect a wrong multiplication order.",
      "To model one physical robot in both conventions, place and document both sets of frames, derive each table and include any base/tool offsets. This experiment compares orders on one numeric table; it does not infer or certify those frame assignments. Its three free joint coordinates and row parameters are educational inputs without motor, cable or collision limits.",
    ],
    insight:
      "A frame convention is part of the data. Correct arithmetic on a table interpreted with the wrong convention can still produce a valid rigid matrix and a physically wrong robot.",
    prediction:
      "Hold the table and joint values fixed, then switch standard to modified. Predict which translated origins change. Next set all X lengths and twists to zero; explain why the two Z-only recipes agree.",
    diagnosis:
      "An endpoint test at all-zero angles concealed a convention bug. Reproduce the one-row 90-degree example and compare the direction of its 1 m displacement. A camera change cannot repair the table.",
  },
  poe: {
    title: "Product of exponentials and home screw axes",
    course: 20,
    why: "Space-form POE provides an independent way to calculate the same robot pose. Comparing it with carried local frames exposes order, axis and offset errors before those errors reach numerical IK. The model includes the existing educational six-axis arm and mixed RRP chain.",
    analogy:
      "Place a paper drawing on a turntable whose spindle is away from the page origin. Turning the table rotates the drawing AND moves its origin around the spindle. A revolute screw describes that entire rigid motion about a specified axis line.",
    limit:
      "This laboratory uses zero-pitch revolute joints and pure prismatic translations. It does not model a helical screw's translation per turn, friction, backlash or actuator dynamics. 'Screw' here names a mathematical rigid-motion generator.",
    notice:
      "Teal joints and tool axes use the carried-frame model. The magenta tool marker uses a separately evaluated POE product. They must coincide as you move every joint. The listed axes and M stay at the HOME configuration; they are not recalculated as current joint axes.",
    example: [
      "Use a planar arm with L1=1.2 m and L2=0.8 m. At home q=[0,0] rad both links point along +X, so the tool has position [2,0,0] m and identity orientation. This is M: its top-right column is [2,0,0] and its rotation block is I.",
      "Joint 2 turns around a +Z line through o2=[1.2,0,0] m. With q2=pi/2, rotate the tool's displacement FROM that line: p-o2=[0.8,0,0] m becomes [0,0.8,0] m. Add the fixed axis origin back: p_new=[1.2,0.8,0] m. This is different from rotating [2,0,0] around the world origin.",
      "Expand o2+R(p-o2)=Rp+(I-R)o2. Thus the exponential's translation is (I-R)o2=[1.2,-1.2,0] m at 90 degrees. Multiplying that rigid matrix by M produces R[2,0,0]+[1.2,-1.2,0]=[0,2,0]+[1.2,-1.2,0]=[1.2,0.8,0] m. Translation here is caused by an off-origin rotation; it is not link extension.",
      "The corresponding space screw has angular component omega2=[0,0,1] and linear component v2=-omega2 cross o2=[0,-1.2,0]. Under unit angular rate, that is the velocity of the space origin if the WHOLE space were turning around the axis, not the tool velocity. For an actual rate 0.5 rad/s, the tool offset [0.8,0,0] at home gives tool velocity [0,0.4,0] m/s instead.",
      "Now let joint 1 turn by 90 degrees as well. Its axis is through world zero, so its exponential has zero translation. Left-multiplying the previous result rotates [1.2,0.8,0] to [-0.8,1.2,0] m. Direct carried geometry agrees: link 1 points +Y and link 2 points -X. Setting all q to zero returns M because every exponential becomes identity.",
    ],
    plain:
      "Save the robot's axes and tool pose at zero coordinates. Each exponential describes a finite rigid movement about one of those home axes. Their ordered product acts on the home tool pose. You do not update the saved space axes after each change; the product already accounts for upstream motion.",
    technical: [
      "Space form: T(q)=exp([S1]q1)...exp([Sn]qn)M. M is the tool-to-world rigid map at q=0. S=[omega;v] uses ANGULAR components first, unlike this app's displayed geometric Jacobian which lists position velocity first. The bracket [S] is the 4x4 generator with skew(omega) in its rotation block and v in its translation column.",
      "For a unit revolute axis omega through o, v=-omega cross o and pitch is zero. Rodrigues rotation gives R=I+sin(q)[omega]+(1-cos(q))[omega]^2. The finite transform is [R,(I-R)o;0,1]. A prismatic S=[0;axis] gives R=I and p=q axis. Its q is in metres, while a revolute q is in radians. Multiplying a sensitivity by a joint rate introduces per-second motion; a screw by itself is not a measured joint speed.",
      "The existing chain definitions have cardinal axes at zero, so the exponential's Rodrigues rotation is evaluated with their exact X/Y/Z rotation matrices. POE and the carried-frame calculation share the declared physical model, but use different composition procedures. Randomized independent tests compare all six supported chains, including prismatic displacement.",
      "At q=0 all factors are I, leaving M. A revolute axis through the world origin has v=0, yet a remote tool can move. A prismatic joint has omega=0, yet its tool translates. These limiting cases distinguish the linear screw component from the tool's actual velocity and guard against mixing space screws with geometric tool Jacobian columns.",
    ],
    insight:
      "One robot can have several correct mathematical descriptions. Agreement between independently evaluated descriptions is stronger evidence than checking that a rendered arm merely looks plausible.",
    prediction:
      "Select joint 2 and vary it with joint 1 fixed. Predict the direction of the tool displacement and confirm the magenta POE marker remains on the teal tool. Compare the fixed home screw with the carried current joint axis.",
    diagnosis:
      "If POE matches at home but disagrees away from home, check the home offset M, factor order and the minus sign in v=-omega cross o before adjusting the drawing.",
  },
  workspace: {
    title: "Reachable versus dexterous planar workspace",
    course: 16,
    why: "A gripper can arrive at a point yet fail to point in the required direction. A task must specify position AND orientation. This planar 3R example connects analytical IK to tool offsets and explains why an apparently reachable pick may be infeasible.",
    analogy:
      "You may be able to touch a shelf with a screwdriver, but cannot necessarily turn its handle to every angle while keeping the tip fixed. Reaching the point and reaching it with a chosen direction are separate requirements.",
    limit:
      "The analogy suggests physical obstruction. Our calculation deliberately ignores collision and assumes unlimited rotation of three planar revolute joints. Dexterous here means every IN-PLANE angle, not arbitrary 3D orientation or a guarantee for a real robot.",
    notice:
      "The target is the red tool tip. The orange arrow shows its chosen pointing direction. Subtracting the final link along that arrow locates the wrist, marked purple. The first two links need only reach the wrist. The coloured map distinguishes all-angle, some-angle and unreachable positions; it is an exact radial test displayed on a finite grid.",
    example: [
      "Let L1=1.2 m, L2=0.8 m and final tool link L3=0.3 m. The first two links can reach wrist distances between |1.2-0.8|=0.4 m and 1.2+0.8=2 m. The inner hole comes from folding unequal links; the longer link cannot be cancelled completely by the shorter one.",
      "Request tool position p=[2.2,0] m with angle phi=0 rad, pointing +X. The final link contributes 0.3[cos0,sin0]=[0.3,0] m. Subtract it: wrist w=[2.2,0]-[0.3,0]=[1.9,0] m. Its radius 1.9 m lies inside [0.4,2], so two-link IK can reach the wrist. The third angle then enforces q3=phi-q1-q2.",
      "Keep that same tool point but reverse its direction to phi=pi rad. Now the final link contributes [-0.3,0] m, so w=[2.5,0] m. That exceeds the 2 m wrist maximum by 0.5 m. The point is reachable for SOME direction but not this one. No IK iteration count or slower motion can make a rigid 2 m wrist chain reach 2.5 m.",
      "At p=[1,0] m, changing phi moves the wrist around a circle of radius 0.3 m centred on p. Its distance from the base ranges from |1-0.3|=0.7 m to 1+0.3=1.3 m. The ENTIRE circle fits in the wrist annulus [0.4,2]. Therefore every planar orientation is attainable at this point under the declared unlimited-joint assumptions.",
      "At p=[0.3,0], the wrist circle passes through the base: its minimum radius is zero. Since zero is below 0.4 m, some orientations fail despite the point being close to the robot. Closer is not always easier. If L3=0, the wrist equals the target and the third zero-length joint can choose orientation freely wherever the two-link wrist is reachable.",
    ],
    plain:
      "For one requested direction, remove the final link from the task and solve for the wrist. For any direction, ask whether at least one point on that wrist circle is reachable. For every direction, require the whole circle to fit inside the first two links' reach annulus.",
    technical: [
      "Let rho=sqrt(x^2+y^2) be target distance, r_min=|L1-L2| and r_max=L1+L2. At orientation phi, w=[x-L3 cos(phi), y-L3 sin(phi)]. The requested pose is feasible exactly when r_min<=norm(w)<=r_max. All distances are in metres; phi and joint coordinates are radians with positive counterclockwise rotation around +Z.",
      "As phi varies, the wrist radius ranges CONTINUOUSLY from |rho-L3| to rho+L3. Position reach exists when this interval intersects [r_min,r_max]: rho+L3>=r_min and |rho-L3|<=r_max. Dexterity requires containment: |rho-L3|>=r_min AND rho+L3<=r_max. These tests include boundary singular configurations; feasibility does not imply useful velocity authority or safe margins.",
      "For an oriented feasible task, cos(q2)=(wx^2+wy^2-L1^2-L2^2)/(2 L1 L2). Numerator and denominator both have m^2, leaving a dimensionless cosine. Both plus/minus arccos branches are shown. q1=atan2(wy,wx)-atan2(L2 sin q2,L1+L2 cos q2), and q3=phi-q1-q2. Reconstructing each branch verifies the pose.",
      "The all-angle set may have more than one radial component when L3 is large. Do not replace |rho-L3| with rho-L3: that loses the inner component. Joint stops, obstacles, cable limits and a 3D orientation task need additional tests. The map and branch readout make no claim about those absent constraints.",
    ],
    insight:
      "Workspace belongs to a TASK and its assumptions. Position reach, one chosen orientation and all orientations are different questions with different feasible sets.",
    prediction:
      "Set target X=2.2 m, Y=0 and compare tool angle 0 with 180 degrees. Predict the wrist movement before changing the angle. Then move the target to X=1 m and try several orientations without moving the target.",
    diagnosis:
      "A solver fails at one orientation although the target is within 2.3 m. Subtract the tool offset in the requested direction and test the WRIST radius; checking only tool radius uses the wrong task.",
  },
  trajectory: {
    title: "Joint and Cartesian paths with timed validation",
    course: 34,
    why: "Reachable start and goal poses do not prove a motion can be executed. Planning must check intermediate geometry, joint limits and time-dependent rates. This laboratory compares two path choices before introducing actuator or collision claims.",
    analogy:
      "Two roads can connect the same places: one bends around a lake while the other goes straight through it. Changing driving speed cannot move the road out of the lake. Likewise geometry and timing repair different kinds of trajectory failure.",
    limit:
      "The disk is a deliberately simple 2D obstacle and the links are zero-thickness line segments. A real collision model needs geometry, clearance and continuous-time checks. Our finite sample validation can miss between-sample collisions; it is not a motion-safety certificate.",
    notice:
      "The teal arm is the selected instant. Purple dots trace its computed path; red crosses mark sampled unreachable Cartesian waypoints, never fabricated joint poses. The same evaluated q supplies the arm and derivative readouts. Scrub time directly below the diagram; choose a control group for endpoints, timing, limits or obstacle.",
    example: [
      "Take L1=1.2 m, L2=0.8 m and start q=[0,0.7] rad. Direct geometry gives p0=[1.2+0.8 cos0.7,0.8 sin0.7]=[1.811874,0.515374] m. Set the goal to [pi,0.7] rad. Both links rotate together by pi, so p1=-p0=[-1.811874,-0.515374] m. Both endpoints are reachable with exactly the same elbow bend.",
      "A straight Cartesian segment is p(s)=p0+s(p1-p0). At s=0.5, p=0. That is inside the two-link inner hole |1.2-0.8|=0.4 m, so no elbow branch can reach the midpoint. Slowing this path from 3 to 30 seconds does not change that zero midpoint. In contrast q(s)=[pi s,0.7] keeps a constant elbow bend and traces a circular arc around the hole.",
      "Now time the joint path with quintic s(u)=10u^3-15u^4+6u^5 and u=t/T. At halfway u=0.5: s=0.5, ds/du=30(0.5)^2-60(0.5)^3+30(0.5)^4=1.875, and d2s/du2=0. For T=3 s, ds/dt=1.875/3=0.625 per second. Shoulder rate is delta q1 ds/dt=pi*0.625=1.963495 rad/s; elbow rate is zero. This is a rate, not an angle sensitivity.",
      "Double T to 6 s. The same halfway posture remains q1=pi/2, but shoulder rate is 0.981748 rad/s. Every acceleration scales by 1/4 because two derivatives introduce two factors of 1/T. The halfway acceleration happens to be zero for either duration; compare away from the midpoint, such as u=0.25, to observe the nonzero acceleration scaling.",
      "Quintic has zero first and second derivatives at both endpoints. Cubic s=3u^2-2u^3 also has zero endpoint speed, but s_double_dot(0)=6/T^2 and s_double_dot(1)=-6/T^2. A smooth position curve is not enough to infer a smooth acceleration join. Linear interpolation is intentionally excluded from the timed comparison because a stopped-to-moving join would introduce an ideal velocity jump.",
    ],
    plain:
      "First choose where the robot passes, then choose how quickly it passes. Joint interpolation makes joint coordinates simple but usually bends the tool path. Cartesian interpolation makes the tool path straight, but requires a compatible IK branch at every point and may approach singularity. Slowing helps rate and acceleration limits; it cannot repair an unreachable point, joint-position violation or collision.",
    technical: [
      "s is dimensionless path progress, u=t/T is normalized time and T is duration in seconds. Joint motion q=q0+(q1-q0)s has q_dot=delta_q s_dot and q_double_dot=delta_q s_double_dot. In Cartesian mode p=p0+(p1-p0)s; solve the starting elbow branch, then J q_dot=delta_p s_dot. Differentiate again: J q_double_dot=delta_p s_double_dot-J_dot q_dot. This code evaluates that convective term analytically.",
      "For the planar arm, J rows are world X/Y and columns are shoulder/elbow. Its determinant is L1 L2 sin(q2) in m^2/rad^2. An inverse is rejected near zero determinant rather than returning invented infinite rates. Cartesian mode preserves the starting elbow sign, so it targets the goal POSITION; a separately specified goal on the other branch is not a request to switch branches continuously.",
      "Validation samples 201 equally spaced normalized instants. Every valid instant checks absolute joint angle, rate and acceleration against the declared symmetric bounds. Link-to-disk collision uses the closest point on each finite segment. Rejected IK instants stay rejected. A passing sample report establishes only these discrete checks for this declared model, not swept-volume clearance or hardware feasibility.",
      "At a fixed u, doubling duration leaves geometry unchanged and divides q_dot by two and q_double_dot by four. At a fixed clock time t, u also changes, so a naive same-t comparison does not isolate timing scale. Endpoint-only checks can conceal inner-hole crossings. A singular sample, an unreachable sample and an iteration failure are different diagnostic outcomes.",
    ],
    insight:
      "A trajectory has geometric feasibility AND temporal demands. Diagnose which layer failed before choosing slower timing, a different branch or an entirely different path.",
    prediction:
      "Use the inner-hole crossing preset, select Cartesian space and scrub halfway. Predict why the midpoint fails despite valid endpoints. Switch to joint space, then double duration and compare peak rates and accelerations while the tool path stays fixed.",
    diagnosis:
      "A planner verified only its endpoints and called the motion valid. Inspect the full sampled trace and locate the first rejected intermediate state. A slower run fixes only derivative violations, not geometry.",
  },
};

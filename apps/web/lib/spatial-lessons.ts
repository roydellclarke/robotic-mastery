import type { SpatialLab } from "./spatial";
export type SpatialLesson = {
  number: number;
  title: string;
  course: number;
  why: {
    problem: string;
    role: string;
    prior: string;
    next: string;
    risk: string;
  };
  analogy: string;
  limit: string;
  plain: string;
  insight: string;
  steps: string[];
  technical: string[];
  example: string[];
  misconception: string;
  diagnoses: string[];
  diagnosis: number;
  repair: string;
  python: string;
};
const coordinates: SpatialLesson = {
  number: 1,
  title: "Coordinates, origin and basis vectors",
  course: 1,
  why: {
    problem:
      "A camera sees a part at one set of coordinates, while the robot base uses another. The robot cannot act on the camera numbers until it knows what origin and axes those numbers use.",
    role: "A coordinate frame makes a location reproducible: an origin says where measurement begins, and basis vectors say which directions count as X, Y and Z.",
    prior:
      "Start with a displacement arrow and metres. A vector is a physical direction and amount; its three components are measurements, not three different physical objects.",
    next: "This is the prerequisite for changing frames, interpreting rotation-matrix columns, and locating tools with forward kinematics.",
    risk: "Sending a camera coordinate directly as a base coordinate can command the wrong destination even if all three numbers were copied correctly.",
  },
  analogy:
    "Describe a table using the corner of your room as a starting point, then describe it from a doorway while facing a different direction. The table is the same. Your starting point and measuring directions changed.",
  limit:
    "A coordinate frame is an ideal mathematical measuring grid; it is not a second object pushing the table. We use perpendicular unit axes and a common metre scale.",
  plain:
    "Coordinates answer “how far along each of these axes, measured from this origin?” Move or turn the measuring frame and the numbers can change while the point remains still.",
  insight:
    "Coordinates describe a physical quantity relative to a reference; they are not the physical quantity itself.",
  steps: [
    "Name the world frame W and the local measuring frame L. The fixed world point P has coordinates [2, 1, 0.5] metres.",
    "Subtract the local origin position p from P. This gives the displacement from that origin to the point, still described in world directions.",
    "Project this displacement onto each local unit axis. A projection is a dot product: multiply matching components and add them.",
    "Collect the three projections into a local coordinate column. Reconstruct the world point by multiplying by R and adding the local origin back.",
  ],
  technical: [
    "P_W is a 3×1 point-coordinate column in metres. p_W is the local origin in world coordinates, also 3×1 metres. R_WL is a dimensionless 3×3 proper rotation whose columns are the local unit axes expressed in world coordinates.",
    "P_L = R_WLᵀ(P_W − p_W). The superscript T means transpose: swap rows and columns. For perpendicular unit axes, transposing R performs the inverse orientation mapping.",
    "The reverse calculation is P_W = R_WL P_L + p_W. The norm of a displacement vector is rotation-invariant, but distances to two different origins need not be equal.",
    "We use a right-handed world with Z up and column vectors. Roll, pitch and yaw mean fixed-axis X, Y and Z turns with R=Rz(yaw)Ry(pitch)Rx(roll). No physical point motion is implied by editing the measuring frame.",
  ],
  example: [
    "Place the local origin at [1, 0, 0] m and turn it +90° about world Z. Its X axis points along world +Y and its Y axis along world −X.",
    "Subtract origins: [2,1,0.5] − [1,0,0] = [1,1,0.5] m.",
    "Local X projection: [0,1,0]·[1,1,0.5]=1 m. Local Y projection: [−1,0,0]·[1,1,0.5]=−1 m. Local Z projection is 0.5 m.",
    "Therefore P_L=[1,−1,0.5] m. The negative Y coordinate means the point is opposite the local +Y arrow; it does not mean a negative physical distance.",
    "Reconstruct: 1[0,1,0] + (−1)[−1,0,0] + 0.5[0,0,1] + [1,0,0] = [2,1,0.5] m.",
  ],
  misconception: "Confuses coordinate change with physical movement",
  diagnoses: [
    "The physical point moved when the measuring frame turned",
    "The same fixed point now has different measurements",
    "A negative component is an impossible distance",
  ],
  diagnosis: 1,
  repair:
    "Keep the yellow world point fixed. Turn the local frame, compare its changing local coordinates, then reconstruct the unchanged world coordinates.",
  python:
    "def local_coordinates(R, P, origin):\n    delta = [P[i] - origin[i] for i in range(3)]\n    return [sum(R[j][i] * delta[j] for j in range(3)) for i in range(3)]\n",
};
export const spatialLessons: Record<SpatialLab, SpatialLesson> = {
  coordinates,
  handedness: {
    number: 2,
    title: "Right-handed basis and cross products",
    course: 3,
    why: {
      problem:
        "A robot’s angular-velocity axis depends on the right-hand rule. An accidentally mirrored camera or model can reverse a rotation direction even when lengths still look correct.",
      role: "Cross products and determinants distinguish a proper rotation from a handedness-changing reflection.",
      prior:
        "A unit vector has length one. Perpendicular vectors have dot product zero. The three basis vectors are matrix columns, not rows.",
      next: "Rotation matrices must preserve both geometry and handedness. Later you use the same cross product for joint-velocity contributions and torque directions.",
      risk: "Checking only a determinant of +1 is insufficient to prove a rotation; a shear can also have that determinant. We also inspect lengths and dot products.",
    },
    analogy:
      "Use your right hand: point your index finger along X and turn toward Y; your thumb identifies the positive normal Z. Swapping the two directions reverses that normal.",
    limit:
      "The hand is a direction convention, not a source of physical motion. The cross product is ordered, and its length also depends on vector lengths and their angle.",
    plain:
      "A right-handed basis has X crossed with Y pointing toward its own positive Z. Reversing the order points the other way. Reflecting one axis reverses handedness while keeping lengths and right angles intact.",
    insight:
      "A proper rotation preserves handedness; one-axis reflection reverses it even though distances and angles stay unchanged.",
    steps: [
      "Start with X=[1,0,0], Y=[0,1,0], Z=[0,0,1]. Each has length one and every pair has dot product zero.",
      "Compute X×Y component by component. Its third component is 1×1−0×0=1; the first two components are zero.",
      "Reverse the inputs to get Y×X=[0,0,−1]. The geometric plane is the same, but the oriented normal changes sign.",
      "Reflect X to [−1,0,0]. Now X×Y=[0,0,−1] while the displayed basis Z remains [0,0,1]. The basis determinant is −1.",
    ],
    technical: [
      "For a=[aₓ,aᵧ,a_z] and b=[bₓ,bᵧ,b_z], a×b=[aᵧb_z−a_zbᵧ, a_zbₓ−aₓb_z, aₓbᵧ−aᵧbₓ]. Swapping a and b negates this vector.",
      "A=[X Y Z] is a 3×3 matrix of basis columns. det A = X·(Y×Z). For an orthonormal basis, determinant +1 is right-handed and −1 is left-handed.",
      "Unit-vector components, dot products and this determinant are dimensionless. A physical length vector would carry metres, and a cross product of two length vectors would carry square metres.",
      "Our reflection multiplies only the first basis column by −1. It is not stored as a quaternion or presented as a proper rigid-body orientation.",
    ],
    example: [
      "Reset the basis. X×Y=[0,0,1]; all column lengths are 1, pairwise dots are 0, determinant is +1.",
      "Reverse the cross-product order: only the purple normal becomes [0,0,−1]. The basis itself still has determinant +1.",
      "Restore order and reflect X: column X becomes [−1,0,0], the normal becomes [0,0,−1] and determinant becomes −1.",
      "Rotate the reflected basis by +90° about Z. Its lengths and dot products stay the same, and its determinant stays −1: rotation cannot repair a reflection.",
    ],
    misconception: "Confuses preserved distances with a proper rotation",
    diagnoses: [
      "If all axes have length one, every matrix must be a rotation",
      "Reversing cross-product order changes the basis determinant",
      "A one-axis reflection preserves lengths but reverses handedness",
    ],
    diagnosis: 2,
    repair:
      "Reset, compare all three column lengths and dots, then reflect one axis. The same rigid distances coexist with determinant −1.",
    python:
      "def cross(a, b):\n    return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]\n",
  },
  pose: {
    number: 3,
    title: "Position, orientation and rotation pivots",
    course: 8,
    why: {
      problem:
        "A gripper can face the right direction while its centre is at the wrong location. Tool calibration must distinguish the centre position, facing direction and point about which a turn is applied.",
      role: "Pose combines position and orientation, while a pivot determines whether a rotation also changes the selected centre position.",
      prior:
        "Position is a point measured in a frame. Orientation describes the directions of body-attached axes. Angles are in radians internally.",
      next: "These distinctions support tool frames, homogeneous transformations and full-pose inverse kinematics.",
      risk: "Applying a world-origin rotation when you intended a centre rotation makes the object orbit instead of merely changing its facing direction.",
    },
    analogy:
      "Turn a mug in your hand without moving its centre. Now carry the mug around a turntable centre: its own centre changes position as it turns around a different pivot.",
    limit:
      "The model is an ideal rigid body. We do not model forces, contact or the effort of holding a mug; the experiment specifies geometry only.",
    plain:
      "Changing orientation does not have to move the centre. Rotation about the object centre leaves that point fixed; rotation about an external origin sweeps it along a circular path.",
    insight:
      "Pose combines position and orientation, but a change in orientation does not necessarily change the chosen centre position.",
    steps: [
      "Define the initial centre c₀ as the reference centre [2,1,0.5] m plus the adjustable world offset. With the reset offset [1,0,0], c₀=[3,1,0.5] m.",
      "A body-fixed corner has an offset r from that centre. For a centre rotation, its world location is c₀+Rr. At r=0, the centre stays c₀ for every R.",
      "For rotation about the world origin, rotate both the centre and its corner offset: R(c₀+r). The new centre is Rc₀.",
      "Both cases use the same R and preserve distances between every pair of body points. Their centre paths differ because their pivots differ.",
    ],
    technical: [
      "A rigid pose maps body coordinates r to world coordinates c+Rr. R is 3×3 and dimensionless; c and r are 3×1 columns in metres.",
      "Centre pivot: c=c₀. World-origin pivot: c=Rc₀. The adjustable offset defines c₀ before the rotation, so it also rotates in the world-pivot case.",
      "R=Rz(yaw)Ry(pitch)Rx(roll), with fixed-world-axis roll/pitch/yaw. Three angles describe orientation locally; this lab does not teach Euler-rate inversion or gimbal-lock dynamics.",
      "The displayed 4×4 body-to-world matrix has R in the top-left block and the actual centre c in the translation column. Rotation changes neither the box dimensions nor distances between its corners.",
    ],
    example: [
      "With c₀=[3,1,0.5] m, load +90° yaw. A point [x,y,z] rotated about Z becomes [−y,x,z].",
      "Centre pivot gives c=[3,1,0.5] m. The yellow body direction now points along +Y, but the centre did not move.",
      "World-origin pivot gives c=R[3,1,0.5]=[−1,3,0.5] m. This is physical motion of the centre, not merely a coordinate relabelling.",
      "A corner offset [0.45,0.3,0.2] m rotates to [−0.3,0.45,0.2] m. Its length before and after is the same; the body remains rigid.",
    ],
    misconception:
      "Confuses centre rotation with rotation about the world origin",
    diagnoses: [
      "A rotation must always move the object centre",
      "The pivot determines whether the selected centre moves",
      "Changing camera angle changes the physical pose",
    ],
    diagnosis: 1,
    repair:
      "Load +90° yaw. Compare centre and world-origin pivot while watching the centre coordinates and the neutral-grey original geometry.",
    python:
      'def rotated_centre(R, initial_centre, pivot):\n    if pivot == "centre":\n        return initial_centre[:]\n    return [sum(R[i][j]*initial_centre[j] for j in range(3)) for i in range(3)]\n',
  },
  "frame-change": {
    ...coordinates,
    number: 4,
    title: "Change coordinates without moving the object",
    course: 9,
    why: {
      ...coordinates.why,
      problem:
        "A wrist camera moves while a part remains on the table. The camera-relative coordinates change, but the planner must recognize that the part did not physically move.",
      role: "An inverse frame transform removes the origin offset and expresses the remaining displacement along the camera’s axes.",
    },
    analogy:
      "Look at a fixed landmark from a moving train. Its position relative to you changes because your measuring frame moves; the landmark itself does not need to move.",
    limit:
      "We are changing the reference used to describe a stationary point. This is not an active transform that commands the object to a new world location.",
    insight:
      "A point’s coordinates can change even when its physical world position is unchanged.",
    steps: [
      ...coordinates.steps,
      "Move the local origin onto the fixed point. The displacement becomes zero, so all three local coordinates are zero for any frame orientation. The point is still [2,1,0.5] m in the world.",
    ],
    example: [
      ...coordinates.example,
      "Use “Origin onto object”. Now p_W=P_W. Subtracting gives [0,0,0] m; multiplying by any rotation leaves that zero vector unchanged.",
    ],
  },
};

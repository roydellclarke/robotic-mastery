import type { TransformLab } from "./transforms";
export type TransformLesson = {
  number: number;
  title: string;
  course: number;
  why: string;
  role: string;
  prior: string;
  next: string;
  analogy: string;
  boundary: string;
  plain: string;
  steps: string[];
  example: string[];
  technical: string[];
  insight: string;
  misconception: string;
  repair: string;
  animation: string;
  python: string;
};
export const transformLessons: Record<TransformLab, TransformLesson> = {
  linear: {
    number: 5,
    title: "Linear transformation explorer",
    course: 4,
    why: "A calibration program may stretch, mix or collapse measured coordinate directions. Before treating its matrix as a robot orientation, you need to see what that matrix actually does to geometry.",
    role: "A linear map tells us where every input vector goes. Testing its basis images exposes distortion that a plausible-looking matrix can hide.",
    prior:
      "Vectors, components, basis vectors and matrix rows versus columns. A column is a vertical list; the input here is a 3×1 column in metres.",
    next: "Rotation matrices are a special subset of linear maps. Scaling, shear, reflection and Jacobian sensitivity maps use the same matrix–vector operation.",
    analogy:
      "Imagine a transparent rubber grid. Specify where its three unit arrows go; every grid point follows the same rule by combining those arrows.",
    boundary:
      "A pure linear map cannot shift the origin. Rubber stretching is only a picture of coordinate mapping, not a model of material forces or an assumption that a rigid robot can deform.",
    plain:
      "The matrix mixes and scales vector components consistently. It preserves addition and scaling, but it need not preserve lengths, angles or independent directions.",
    steps: [
      "Write the input p as pₓeₓ+pᵧeᵧ+p_z e_z. The e symbols are the three coordinate-axis unit vectors.",
      "Because the map is linear, A p = pₓ(Aeₓ)+pᵧ(Aeᵧ)+p_z(Ae_z). Each unit-vector image is one matrix column.",
      "To calculate one output component, multiply an entire matrix row by the input components and add. Repeat for the three rows.",
      "Set p to zero: every weighted column becomes zero. Any nonzero output at the origin means an added translation or another non-linear-map operation is present.",
      "Inspect column lengths, dot products and determinant. These reveal stretching, angle changes and lost volume/directions that the multiplication alone does not explain.",
    ],
    example: [
      "Use A=[[1,0.5,0],[0,1,0],[0,0,1]] and p=[1,2,0] m. The first column stays [1,0,0]; the second becomes [0.5,1,0].",
      "The X row gives 1×1+0.5×2+0×0=2 m. The Y row gives 0×1+1×2+0×0=2 m. Z stays 0.",
      "Equivalently, 1[1,0,0]+2[0.5,1,0]=[2,2,0] m. Both views describe the same arithmetic.",
      "The origin remains [0,0,0]. The determinant is 1, but the transformed X and Y axes are no longer perpendicular. This is a shear, not a rotation.",
    ],
    technical: [
      "A is a dimensionless 3×3 map; p and A p are 3×1 vectors in metres. This experiment applies an active map in one fixed world frame, unlike moving the measuring frame in lab 4.",
      "The determinant is a signed volume multiplier. Zero determinant means at least one independent direction is collapsed; a general inverse then does not exist.",
      "Displayed point lengths are measured from the same origin. Axis angles and a second pair of diagonal directions are measured separately so preserved special angles do not conceal distortion.",
      "The box and sampled grid are transformed by this exact A. A singular preset can flatten them; that is a mathematical map, not permissible rigid robot motion.",
    ],
    insight:
      "A linear transformation is completely determined by its basis-vector images, and always keeps the zero vector fixed.",
    misconception: "Treats every 3×3 matrix as a rigid rotation",
    repair:
      "Load simple shear, compare the changed angle with determinant +1, then load identity and inspect the same diagnostics.",
    animation:
      "A₁₂ moves from its current value toward 1 over 8 seconds; all other entries are held.",
    python:
      "def matvec(A, p):\n    return [sum(A[i][j]*p[j] for j in range(3)) for i in range(3)]\nassert matvec([[1,.5,0],[0,1,0],[0,0,1]], [1,2,0]) == [2,2,0]",
  },
  rotation: {
    number: 6,
    title: "Rotation preserves rigid geometry",
    course: 10,
    why: "When converting a camera orientation into a robot frame, the object must turn without becoming stretched, skewed or mirrored. A matrix that merely moves the drawing is not enough.",
    role: "Proper rotations express orientation while preserving lengths, angles and handedness. These invariants let you validate an orientation estimate.",
    prior:
      "Unit axes, dot products, column-vector multiplication and positive counterclockwise Z turns viewed from +Z.",
    next: "Rigid poses, inverse frame transformations, Euler-angle order, quaternions and articulated robot chains all rely on valid rotations.",
    analogy:
      "Turn a transparent sheet carrying a printed shape. Its facing direction changes, but the ruler distances printed on the sheet do not.",
    boundary:
      "In 3D the axis and rotation order must be specified. This lab rotates about the world origin; an off-origin object centre can move even while its shape remains rigid.",
    plain:
      "A proper rotation changes directions without changing the geometry carried by those directions. Positive and negative angles turn opposite ways; neither introduces a reflection.",
    steps: [
      "For a Z turn, rotate the X unit vector to [cos θ,sin θ,0] and the Y unit vector to [−sin θ,cos θ,0]. Z stays [0,0,1].",
      "Put these unit-vector images into columns. This gives rows [cos θ,−sin θ,0], [sin θ,cos θ,0], [0,0,1].",
      "Use cos²θ+sin²θ=1 to check each column length. Their pairwise dot products cancel to zero.",
      "For any vectors u and v, (Ru)·(Rv)=uᵀRᵀRv=u·v because RᵀR=I. Their lengths and angle are therefore preserved.",
      "Check determinant +1 as well: orthogonality alone would also admit a reflection with determinant −1.",
    ],
    example: [
      "Turn p=[1,0.5,0.25] m by +90° about Z. Cosine is 0 and sine is 1, so R has rows [0,−1,0], [1,0,0], [0,0,1].",
      "The output is [−0.5,1,0.25] m. Its squared distance from the origin is 0.25+1+0.0625=1.3125 m², the same as before.",
      "Change yaw to −90°. The output becomes [0.5,−1,0.25] m. The sign changed the turn direction, not the dimensions.",
      "At either angle, column lengths are 1, pairwise dots are 0 and determinant is +1. Compare both with the grey original box.",
    ],
    technical: [
      "R is a dimensionless 3×3 matrix, RᵀR=I and det R=+1. The transpose symbol means swapping rows and columns; I is the identity map.",
      "Fixed-world-axis roll X, pitch Y and yaw Z are composed as Rz(yaw)Ry(pitch)Rx(roll). The rightmost operation acts first on a column vector.",
      "Controls display degrees for familiarity; the engine converts to radians before evaluating sine and cosine. The model and rendered vertices use the same R.",
      "The point and box rotate about world zero. Use the earlier pose/pivot lab to distinguish this from rotation about an object’s own centre.",
    ],
    insight:
      "A proper rotation changes orientation while preserving rigid geometry and handedness.",
    misconception: "Confuses negative rotation angle with reflection",
    repair:
      "Compare +90° and −90° yaw. Both have determinant +1; contrast that with the reflection laboratory.",
    animation:
      "Yaw advances by +90° over 8 seconds; roll and pitch remain fixed.",
    python:
      "import math\ndef rz(q):\n    c,s=math.cos(q),math.sin(q)\n    return [[c,-s,0],[s,c,0],[0,0,1]]",
  },
  translation: {
    number: 7,
    title: "Translation and the fixed-origin test",
    course: 14,
    why: "A camera mounted one metre from a robot base does not share the base origin. Rotation alone cannot account for that offset, even if both sets of axes point the same way.",
    role: "Translation changes where points are located while preserving object dimensions, orientation and differences between points.",
    prior:
      "A point is measured from an origin; a displacement describes the difference between two points. Their units can be the same while their roles differ.",
    next: "Homogeneous point/direction coordinates and composition of full rigid transforms extend this operation to many connected robot frames.",
    analogy:
      "Slide a rigid tray across a table without turning it. Every point on the tray receives the same shift, while spacing between the cups stays unchanged.",
    boundary:
      "The tray does not stretch or rotate. Translation is not the same as choosing a new measuring origin; this scene actively moves the geometry in a fixed world frame.",
    plain:
      "Add the same three-number displacement to every point. Differences between two points stay unchanged because that shared shift cancels when you subtract.",
    steps: [
      "Let p be the original point and t the translation vector, both 3×1 columns in metres. The new point is p′=p+t.",
      "For two points a and b, (a+t)−(b+t)=a−b. Lengths and directions between body points therefore stay the same.",
      "A pure linear map must send zero to zero. But f(0)=t for translation, which is nonzero whenever a genuine shift occurs.",
      "Append a bookkeeping coordinate 1 to a point. Multiplying by [[I,t],[0,0,0,1]] now produces [p+t,1].",
      "That fourth coordinate is not another physical direction. It is what allows the translation column to participate in ordinary matrix multiplication.",
    ],
    example: [
      "Take p=[1,0.5,0.25] m and t=[1,−0.5,0.2] m. Add components to obtain p′=[2,0,0.45] m.",
      "The original origin goes to [1,−0.5,0.2] m. This immediately shows that nonzero translation is not a pure 3×3 linear map.",
      "For a second point b=[0,0,0], the translated difference p′−b′ remains [1,0.5,0.25] m.",
      "The top-left homogeneous block remains identity. The three translation entries change, while the box edges and axis angles do not.",
    ],
    technical: [
      "The active affine map is f(p)=Ip+t. The homogeneous 4×4 matrix multiplies [pₓ,pᵧ,p_z,1]ᵀ to produce another 4×1 homogeneous point.",
      "The translation column carries metres; the identity block and bottom row are dimensionless. Input Cartesian coordinates remain metres.",
      "A direction uses the difference between two points and receives no net shift. A later dedicated homogeneous-coordinate lab makes the 1 versus 0 switch explicit.",
      "No collision, force, velocity or dynamics is implied by moving the translation controls. Timeline playback samples the stated geometric displacement.",
    ],
    insight:
      "Translation preserves rigid geometry but is not a pure linear map in ordinary Cartesian coordinates because it moves zero.",
    misconception:
      "Assumes every transformation can be represented by a 3×3 linear map",
    repair:
      "Move any translation component away from zero and inspect the displayed image of the origin.",
    animation:
      "Translation X moves from its current value toward 2 m over 8 seconds; Y and Z stay fixed.",
    python:
      "def translate(p, t):\n    return [p[i]+t[i] for i in range(3)]\nassert translate([1,.5,.25],[1,-.5,.2]) == [2,0,.45]",
  },
  scaling: {
    number: 8,
    title: "Uniform and nonuniform scaling",
    course: 4,
    why: "Changing a CAD model’s units can require a uniform scale, while a faulty calibration can stretch different directions by different amounts. Both change dimensions, but their angle behaviour differs.",
    role: "Scaling separates length, angle, area and volume effects so you can recognize a distorted model before using it as rigid geometry.",
    prior:
      "A diagonal matrix multiplies each coordinate by its matching diagonal entry. Areas have squared-length units; volumes have cubed-length units.",
    next: "This is a contrast case for rotation validation and a foundation for understanding determinant magnitude as volume change.",
    analogy:
      "Enlarging a photocopy uniformly preserves the shapes of its angles. Stretching only its width changes slanted corners while a horizontal–vertical corner can still remain square.",
    boundary:
      "The picture is a mathematical geometry map. Real rigid links do not change their dimensions because their joints move.",
    plain:
      "Uniform positive scaling changes all lengths by one factor and preserves angles. Nonuniform scaling changes different directions differently; some particular angles can stay unchanged while others change.",
    steps: [
      "For scale factors sₓ,sᵧ,s_z, use A=diag(sₓ,sᵧ,s_z). The output is [sₓpₓ,sᵧpᵧ,s_zp_z].",
      "If all factors equal k>0, dot products scale by k² and each vector length scales by k. Their ratio in the cosine-of-angle formula is unchanged.",
      "An area in the XY plane scales by sₓsᵧ; the volume multiplier is sₓsᵧs_z, which is the determinant.",
      "For unequal positive factors, X and Y axes are still perpendicular. That special preserved angle does not prove that every angle is preserved.",
      "Compare diagonal directions [1,1,0] and [1,0,1]. Their original angle is 60°; unequal coordinate factors can change it.",
    ],
    example: [
      "Set all factors to 2. Each unit edge becomes 2 units long, XY area multiplies by 4 and volume by 8. The diagonal angle remains 60°.",
      "Now set factors to [2,1,1]. The two diagonal directions become [2,1,0] and [2,0,1].",
      "Their dot product is 4 and each length is √5, so cos θ=4/5. The angle is about 36.8699°, rather than 60°.",
      "The coordinate X–Y angle is still 90°. Observe both angle readouts: nonuniform scaling can preserve one while changing the other.",
    ],
    technical: [
      "Scale factors and determinant are dimensionless. Transformed point and edge lengths retain metres; area/volume readouts here are dimensionless multipliers.",
      "Only positive scale controls are used in this lab, keeping reflection separate. Zero and negative diagonal entries can be explored in the general linear-map lab.",
      "A uniform scale with k≠1 is not a rotation even though it preserves all angles: it changes distances and its columns are not unit vectors.",
      "The displayed determinant equals the signed volume multiplier. With positive factors its magnitude is the positive volume multiplier.",
    ],
    insight:
      "Uniform positive scaling preserves angles, but only unit scale preserves distances; nonuniform scaling can preserve special angles without preserving them all.",
    misconception:
      "Treats one unchanged right angle as proof of a rigid transformation",
    repair:
      "Use [2,1,1] and compare the X–Y axis angle with the angle between the two diagonal directions.",
    animation:
      "Scale X moves toward 2; with uniform linking enabled all three factors move toward 2.",
    python:
      "def scale_point(p, factors):\n    return [p[i]*factors[i] for i in range(3)]\n# Uniform factor 2: area multiplier 4; volume multiplier 8.",
  },
  shear: {
    number: 9,
    title: "Shear, shape distortion and determinant",
    course: 4,
    why: "A calibration matrix can have determinant +1 and still skew the robot model. You need an example that preserves volume while visibly failing rigid-rotation tests.",
    role: "Shear makes the difference between volume preservation and full geometry preservation concrete.",
    prior:
      "A matrix column is a unit-vector image. Dot products measure whether those images stay perpendicular.",
    next: "This supplies the counterexample needed for proper-rotation validation and for understanding why transpose does not always undo a matrix.",
    analogy:
      "Push the top of a rectangular stack of cards sideways while the bottom stays put. Its sides slant, even when a simple shear preserves the enclosed volume.",
    boundary:
      "Real cards slide and contact each other; this lab only applies a coordinate map. Volume preservation alone does not mean rigid-body motion.",
    plain:
      "Shear adds a multiple of one coordinate into another. It can keep the origin and volume fixed while changing angles and some lengths.",
    steps: [
      "For an XY shear k, use x′=x+ky, y′=y, z′=z. Points with y=0 do not shift in X.",
      "The X unit vector remains [1,0,0], while the Y unit vector becomes [k,1,0]. Their dot product is k, so they are not perpendicular when k≠0.",
      "The new Y-column length is √(k²+1), which exceeds 1 for any nonzero k. Thus at least one original unit length changes.",
      "The matrix is upper triangular with diagonal entries all equal to 1, so its determinant is 1×1×1=1.",
      "Additional XZ and YZ upper-triangular shears retain this determinant. Their shape effects still need to be inspected, rather than inferred from volume alone.",
    ],
    example: [
      "Set XY shear to 1 and the other coefficients to zero. The Y unit vector [0,1,0] becomes [1,1,0].",
      "Its length grows from 1 to √2. The angle between the transformed X and Y directions is 45°, rather than 90°.",
      "The cube becomes slanted while determinant and volume multiplier remain +1. The zero point remains zero.",
      "The orthogonality residual is nonzero. That failing test explains why this volume-preserving matrix is not a rotation.",
    ],
    technical: [
      "A=[[1,k_xy,k_xz],[0,1,k_yz],[0,0,1]]. These dimensionless coefficients describe an upper-triangular shear family with determinant +1.",
      "Angles are computed with cos θ=(u·v)/(||u||||v||), after applying A to the relevant directions. When a vector collapses, its angle is undefined rather than fabricated as zero.",
      "The residual ||AᵀA−I||_F is the square root of the sum of squared matrix-entry errors. It is zero for orthogonal matrices and positive for a nonzero simple shear.",
      "A determinant of +1 is necessary for a proper rotation but is not sufficient. Unit mutually perpendicular columns must also be verified.",
    ],
    insight:
      "Determinant +1 can preserve volume while lengths and angles change; it does not by itself identify a rotation.",
    misconception:
      "Confuses determinant +1 with sufficient rotation conditions",
    repair:
      "Reset, set XY shear to 1, and compare determinant, column length, angle and orthogonality residual together.",
    animation:
      "XY shear moves toward 1 over 8 seconds; the other two shear coefficients remain fixed.",
    python:
      "def shear_xy(p, k):\n    x,y,z=p\n    return [x+k*y,y,z]\nassert shear_xy([0,1,0],1) == [1,1,0]",
  },
  reflection: {
    number: 10,
    title: "Reflection versus proper rotation",
    course: 10,
    why: "A mirrored image can preserve every distance and angle while reversing the handedness required by a robot’s coordinate and cross-product conventions.",
    role: "Reflection is the missing contrast case when orthogonality checks pass but a transformation is still not a valid rigid orientation.",
    prior:
      "Right-handed basis vectors, orthogonality, determinant sign and proper rotation.",
    next: "Quaternion and pose representations encode proper rotations, so a reflected calibration must be detected before using those representations.",
    analogy:
      "A mirror preserves the apparent spacing and angles of a shape, but reverses its handedness. A left glove does not become a right glove by merely turning it.",
    boundary:
      "The visual is a coordinate-plane reflection, not an optical simulation. Reflection is not a continuous rigid-body motion that a physical link can perform.",
    plain:
      "A single-plane reflection flips one perpendicular coordinate. It preserves rigid distances and angles but changes orientation handedness, unlike a proper rotation.",
    steps: [
      "For reflection across the YZ plane, keep Y and Z and negate X: F=diag(−1,1,1). The other planes negate their own perpendicular coordinate.",
      "Each column still has length 1, and pairwise dot products remain zero. Therefore FᵀF=I and all lengths and angles are preserved.",
      "The determinant is the product of diagonal entries: (−1)×1×1=−1. The reflected basis is left-handed.",
      "Compare with a +90° proper rotation, whose determinant is +1. Both are orthogonal, but only the latter preserves handedness.",
      "If a proper rotation R is applied after reflection, the result R F still has determinant −1 and remains an improper orthogonal map.",
    ],
    example: [
      "For p=[1,0.5,0.25] m, reflect across YZ. The output is [−1,0.5,0.25] m.",
      "Before and after, the squared norm is 1+0.25+0.0625=1.3125 m². The point changed side without changing its distance from the origin.",
      "The reflected X axis points toward world −X; Y and Z stay unchanged. X×Y points opposite the basis Z direction.",
      "Choose the proper-rotation comparison preset. The same point moves to [−0.5,1,0.25] m, and the determinant is now +1.",
    ],
    technical: [
      "A single reflection F is dimensionless 3×3, orthogonal, with det F=−1. Its inverse equals its transpose, but it is not a proper rotation.",
      "The lab’s reflected mode uses A=R F, where R is the optional displayed proper orientation. At reset R=I, so the operation is exactly a coordinate-plane reflection.",
      "Playback turns the already reflected geometry with a proper yaw; it does not pretend that a reflection itself is a physically realizable continuous rotation.",
      "The neutral-grey and teal boxes are active original/transformed geometry in the same fixed world frame. This is distinct from the passive frame change in lab 4.",
    ],
    insight:
      "Preserved lengths and angles identify an orthogonal map; determinant sign distinguishes a proper rotation from a reflection.",
    misconception: "Assumes orthogonality alone proves a proper rotation",
    repair:
      "Compare the reflection and proper-rotation presets. Inspect the determinant sign while lengths and angle metrics stay unchanged.",
    animation:
      "Reflected mode stays at determinant −1 during yaw playback; the proper-rotation comparison stays at +1.",
    python:
      "def reflect_yz(p):\n    x,y,z=p\n    return [-x,y,z]\n# The matrix determinant is -1, not +1.",
  },
  columns: {
    number: 11,
    title: "Rotation matrix columns as physical axes",
    course: 10,
    why: "A tool’s local X direction is already present in its orientation matrix. Reading the wrong row instead of its column sends a directional command along the wrong axis.",
    role: "Connect each matrix column directly to a displayed body axis, and construct a transformed vector by weighted column addition.",
    prior:
      "Column vectors, basis-vector images and proper rotations. The input components are weights on the coordinate axes.",
    next: "This interpretation supports local tool directions, frame transforms, Jacobian-column interpretation and force-coordinate conversion.",
    analogy:
      "A recipe combines fixed ingredients in chosen amounts. Matrix columns are the fixed directional ingredients; vector components are their signed amounts.",
    boundary:
      "The ingredients are vectors, so negative weights reverse direction. The weighted result is vector addition, not a separate rotation assigned to each component.",
    plain:
      "Column one tells you where the X unit vector goes; columns two and three do the same for Y and Z. Multiplying a vector by the matrix adds those columns using the vector’s components as weights.",
    steps: [
      "Write R=[c₁ c₂ c₃]. The c symbols are columns, each a 3-number direction in world coordinates.",
      "Multiplying by e₁=[1,0,0] selects c₁ because the other two weights are zero. Repeat for e₂ and e₃.",
      "For a general p=[a,b,c], matrix multiplication gives R p=a c₁+b c₂+c c₃.",
      "Draw the three weighted contributions head-to-tail. Their final endpoint must match the independently computed R p.",
      "Select a matrix column. Its highlighted entries and yellow axis-tip marker identify the same physical direction; selection does not change the rotation or the output.",
    ],
    example: [
      "At +90° yaw, c₁=[0,1,0], c₂=[−1,0,0], c₃=[0,0,1].",
      "For p=[1,0.5,0.25] m, the contributions are [0,1,0], [−0.5,0,0] and [0,0,0.25] m.",
      "Add them to obtain [−0.5,1,0.25] m. The head-to-tail path ends at the same point as the teal transformed position marker.",
      "Change only the first weight to 2. Only its contribution doubles; the orientation matrix and basis axes stay fixed.",
    ],
    technical: [
      "R has dimensions 3×3 and dimensionless entries. Input p is 3×1 metres, and the weighted column contributions and output are also in metres.",
      "Columns describe local axes in the reference frame for this active matrix convention. Rows instead participate in computing individual output components; do not silently swap those roles.",
      "This lab uses Rz(yaw)Ry(pitch)Rx(roll), with radians internally. Proper-rotation invariants are shown alongside the column interpretation.",
      "The coloured matrix columns match X red, Y green and Z blue. The yellow tip marker denotes selection, not a new mathematical direction.",
    ],
    insight:
      "A matrix–vector product is a weighted sum of matrix columns, each of which is the image of one basis vector.",
    misconception: "Confuses matrix rows with physical basis columns",
    repair:
      "Load +90° yaw, select column one and use input weights [1,0,0]. The output must coincide with the highlighted axis.",
    animation: "Yaw advances by +90° while the vector weights stay fixed.",
    python:
      "def weighted_columns(R, p):\n    columns=[[R[i][j] for i in range(3)] for j in range(3)]\n    return [sum(p[j]*columns[j][i] for j in range(3)) for i in range(3)]",
  },
  orthogonality: {
    number: 12,
    title: "When transpose undoes a transformation",
    course: 5,
    why: "Robot frame conversion often uses a transpose as an inverse. That shortcut is exact for an orthogonal orientation matrix, but applying it to a skewed calibration can return the wrong point.",
    role: "Validate the shortcut experimentally by applying a map and its transpose, then comparing the round trip with a genuine inverse.",
    prior:
      "Transpose swaps matrix rows and columns. An inverse undoes a map. These are different definitions even when a special matrix has both properties.",
    next: "This supports safe inverse rigid transforms, rotation validation, numerical error checks and later nonorthogonal Jacobian calculations.",
    analogy:
      "An accurately fitted key reverses a lock. A transpose is a particular rearrangement of the matrix; it acts as the right key only when the columns have the required perpendicular unit geometry.",
    boundary:
      "The analogy is not a proof. The condition is algebraic: AᵀA must equal identity. Some matrices are singular and have no inverse at all.",
    plain:
      "For a proper rotation, transposing reverses the orientation map. For a general matrix, transpose merely swaps rows and columns and may add further distortion instead of undoing the first map.",
    steps: [
      "Apply A to p to obtain q. Applying the transpose afterward gives p_return=Aᵀq=AᵀA p.",
      "A perfect return for every p requires AᵀA=I. Diagonal entries of this product are squared column lengths; off-diagonal entries are pairwise column dot products.",
      "For rotation columns of unit length and mutual perpendicularity, those entries are exactly the identity pattern: ones on the diagonal and zeros elsewhere.",
      "Switch to the nonorthogonal comparison A=R H, where H is a simple shear. Its determinant remains +1, but HᵀH is not identity.",
      "Compare transpose round-trip error with the true inverse error. The latter can remain near zero even when the transpose error is large.",
    ],
    example: [
      "Use A=[[1,0.8,0],[0,1,0],[0,0,1]] and p=[1,0,0]. First A p=[1,0,0].",
      "Now Aᵀ has rows [1,0,0], [0.8,1,0], [0,0,1]. Multiplying by [1,0,0] returns [1,0.8,0], not the original point.",
      "AᵀA has rows [1,0.8,0], [0.8,1.64,0], [0,0,1]. The dot products and length errors explain the failed round trip.",
      "The genuine inverse has shear coefficient −0.8. Applying it to A p returns [1,0,0]. Restoring pure rotation makes transpose and inverse agree again.",
    ],
    technical: [
      "The Frobenius residual ||AᵀA−I||_F is the square root of the sum of squared entry differences from identity; it is dimensionless.",
      "Round-trip errors compare 3×1 point vectors in metres. The scene toggle explicitly displays either A or AᵀA; both matrices remain available in the readout.",
      "For an orthogonal matrix, A⁻¹=Aᵀ. A proper rotation additionally requires determinant +1. Reflections are also orthogonal but have determinant −1.",
      "General inverse calculations use a determinant tolerance of 10⁻¹⁰. Below that threshold the inverse is reported unavailable, not replaced with a transpose or a fabricated answer.",
    ],
    insight:
      "Transpose is an inverse only for an orthogonal matrix; determinant +1 alone does not justify the shortcut.",
    misconception: "Uses transpose as the inverse of every matrix",
    repair:
      "Turn on the shear comparison and apply the transpose after A. Inspect the returned point, AᵀA and both round-trip errors.",
    animation:
      "Yaw advances by +90°; the optional nonorthogonal shear stays fixed.",
    python:
      "def transpose(A):\n    return [list(column) for column in zip(*A)]\n# Verify matmul(transpose(A), A) before treating transpose(A) as an inverse.",
  },
};

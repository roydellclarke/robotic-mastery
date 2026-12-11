import type { SceneContext } from "./scene-tutor";
const guides: Record<string, [string, string, string]> = {
  revolute: [
    "The teal link points radially; its orange tip-velocity arrow is tangent to the circle.",
    "Set q=90° and a positive rate, then change only the rate sign. Predict leftward versus rightward movement.",
    "The link can point up while its tip moves left. Position direction and velocity direction are different.",
  ],
  prismatic: [
    "The blue extension is the sliding coordinate; the teal bracket stays rigid.",
    "Increase displacement by 0.2 m, then change only linear velocity. Predict which world coordinate changes and whether orientation turns.",
    "A prismatic joint translates along its axis without rotating or stretching the fixed bracket.",
  ],
  planar2: [
    "Follow the shoulder, elbow and tool. The second angle is relative to link 1.",
    "Keep the elbow angle fixed and turn the shoulder, then turn only the elbow. Predict which links move in each experiment.",
    "Upstream joint motion carries downstream links; the second world angle is q₁+q₂.",
  ],
  rrp: [
    "Two turning joints set planar position; the vertical slide changes tool height.",
    "Hold both angles fixed and add 0.2 m to joint 3. Predict unchanged X/Y and a 0.2 m Z increase.",
    "Mixed joints have different coordinate units, but their weighted columns all produce velocity in m/s.",
  ],
  serial3: [
    "The shoulder and elbow pitch axes are carried by the base yaw frame.",
    "Turn the base yaw by 90°, then change shoulder pitch. Predict how the pitch axis direction differs from its original world direction.",
    "Local axes move with upstream frames. Reusing a permanently fixed world axis would give the wrong spatial motion.",
  ],
  "six-axis": [
    "Six local joint axes carry a tool with both position and orientation.",
    "Select the last wrist joint and change its angle. Compare position and angular rows of the geometric Jacobian.",
    "A wrist can change orientation with little or zero translation. Six installed joints do not guarantee six independent task directions.",
  ],
  derivative: [
    "The plot is X position versus angle: the grey secant uses two points and the purple tangent is local.",
    "Keep the starting angle fixed and reduce h from 0.1 to 0.001 rad. Predict convergence of the finite quotient to the tangent slope.",
    "This slope is sensitivity in m/rad, not velocity. Very tiny numerical differences can lose precision.",
  ],
  partial: [
    "The translucent arm changes only the selected coordinate; compare original and perturbed tip positions.",
    "Select the elbow, hold the shoulder fixed and reduce h. Then isolate the shoulder instead and compare the two columns.",
    "A partial derivative isolates one independent input while all other joint coordinates and link lengths stay fixed.",
  ],
  chain: [
    "Time changes angle; the geometry converts that angular rate into a tip velocity.",
    "At q=90°, vary the rate from +0.5 through zero to −0.5 rad/s without changing angle.",
    "The sensitivity remains the same while actual velocity changes sign or becomes zero: v=Jq̇.",
  ],
  "second-order": [
    "The magenta arrow is actual acceleration; the displayed second angle derivative is a different quantity.",
    "Set q=0, q̇=0.5 and q̈=0. Predict inward acceleration, then zero the rate too.",
    "Constant angular speed still gives centripetal acceleration. A second angle derivative is not itself a time acceleration.",
  ],
  j1: [
    "Compare the radial position vector with the tangential velocity arrow at the tip.",
    "Test q=0°,45°,90° at positive rate, then reverse only the rate.",
    "Instantaneous movement is tangent, not necessarily along the direction the link points.",
  ],
  j2: [
    "Original and perturbed tips define the finite difference; the purple column is analytical.",
    "Decrease h at one fixed posture and compare the finite quotient, analytical column and norm error.",
    "A local derivative is the limit of a finite quotient, with numerical precision limits.",
  ],
  j3: [
    "Inspect the nonzero Jacobian while the actual velocity readout is zero.",
    "Load the guided experiment, then change only joint rate from zero to +0.5 rad/s.",
    "Geometry defines a possible response even while the robot is parked. Actual rates activate that response.",
  ],
  j4: [
    "Compare Jq̈ and J̇q̇ separately with the magenta total acceleration arrow.",
    "Load q=0, q̇=0.5, q̈=0. Predict the inward −0.5 m/s² acceleration of the 2 m link.",
    "The changing direction of velocity contributes acceleration even at constant joint speed.",
  ],
  j5: [
    "Select a matrix entry; the highlighted cell and red component arrow refer to one input and one world output.",
    "Load the guided posture, choose J21 and predict the Y change from a +0.01 rad shoulder perturbation.",
    "Rows are outputs and columns are inputs. J21=1.2 m/rad predicts about +0.012 m in Y for that small shoulder change.",
  ],
  j6: [
    "Purple and orange rate-weighted column arrows join head to tail.",
    "Choose Shoulder only, Elbow only and Both joints. Predict the vector sum before each change.",
    "Each column is a sensitivity; multiply by its signed rate before summing actual velocities.",
  ],
  j7: [
    "Compare the red desired velocity with achieved velocity and the residual, not just the displayed joint rates.",
    "Load the straight-arm X request, then compare direct inverse with pseudoinverse and damping.",
    "An unavailable instantaneous direction leaves a residual. A solver must not label an impossible request an exact success.",
  ],
  j8: [
    "Watch the weak principal direction collapse as the arm straightens.",
    "Compare bent and straight presets while reading rank, singular values, determinant and condition number.",
    "The straight arm retains two joint coordinates but loses one independent instantaneous Cartesian direction.",
  ],
  j9: [
    "The ellipse or ellipsoid maps a unit Euclidean joint-rate budget through the current position Jacobian.",
    "Switch planar/spatial tasks and compare straight versus bent postures. Predict which semiaxis collapses.",
    "This shape describes instantaneous velocity capability under the stated norm budget, not reachable positions or force limits.",
  ],
  j10: [
    "The current arm is one recorded solver iteration. The target marker is a request, not a guaranteed reachable pose.",
    "Scrub accepted iterations, then load the unreachable target and inspect the final nonzero error and stopping reason.",
    "Numerical IK is a sequence of tested local steps. Failure is a meaningful result and must remain visible.",
  ],
  j11: [
    "A world force acts at the tool; the panel maps it to joint torques and compares both power expressions.",
    "Load the guided posture with F=[2,−3,0] N. Predict negative joint power, then reverse the force.",
    "For compatible frames, τ=JᵀF and F·v=τ·q̇. Force mapping differs from velocity mapping.",
  ],
  j12: [
    "Reconstruct the physical chain rather than memorizing a displayed matrix.",
    "Predict position, each Jacobian entry, velocity and inverse rates before opening the independent eleven-field checkpoint.",
    "Independent agreement between geometry, derivatives, finite changes and inverse solutions is stronger than one correct output.",
  ],

  "legacy-frames": [
    "The axes and matrix describe the chosen frame pose; the box is attached to that moving frame.",
    "Change yaw alone, then X translation alone. Predict which matrix block changes.",
    "Rotation changes the frame directions; translation changes its origin. These are separate parts of pose.",
  ],
  "legacy-2r": [
    "The elbow angle is relative to link 1; compare the tool position with the sum of the two rotated offsets.",
    "Hold q₂ fixed and turn q₁, then hold q₁ fixed and turn q₂. Predict which links move.",
    "The second world angle is q₁+q₂. Rigid link lengths remain fixed while upstream motion carries downstream links.",
  ],
  coordinates: [
    "The yellow world point stays fixed; the local axes are the measuring ruler. Read its local coordinates, not only its screen position.",
    "Predict which local coordinate changes when you move the frame origin +X, then change only that origin.",
    "Different coordinates can describe the same physical point. The world-point readout should remain fixed.",
  ],
  handedness: [
    "Compare the red/green basis arrows, their cross-product normal and the determinant.",
    "Reverse X×Y to Y×X first. Then separately reflect one axis. Predict which operation changes handedness.",
    "Cross-product order reverses the normal; reflecting one axis changes the basis determinant. These are distinct operations.",
  ],
  pose: [
    "Watch the centre marker, not just the facing direction of the box.",
    "Turn the body with the centre pivot, then repeat with the world-origin pivot. Predict whether the centre moves.",
    "Orientation can change with fixed centre; rotation about an external pivot also changes position.",
  ],
  "frame-change": [
    "Keep your eye on the stationary yellow point while the measuring frame turns.",
    "Predict local Y after a +90° frame yaw, then compare local coordinates and world coordinates.",
    "A coordinate transformation changes the description. It does not push the physical point around.",
  ],
  linear: [
    "The transformed grid and basis columns show exactly where the matrix sends directions.",
    "Change one off-diagonal matrix entry, predict which coordinate mixes into another, then inspect the mapped point.",
    "A general matrix may shear, stretch or collapse. It is not automatically a rigid rotation.",
  ],
  rotation: [
    "Compare distances and perpendicular axes before and after the box turns.",
    "Change only yaw; predict the new point direction while keeping its distance from zero fixed.",
    "A proper rotation preserves lengths, angles and determinant +1. A negative angle is not a reflection.",
  ],
  translation: [
    "Compare original and moved points and the unchanged basis directions.",
    "Add +1 m to translation X. Predict the same +1 m shift for every point.",
    "Translation moves the origin and position but does not turn or stretch the geometry.",
  ],
  scaling: [
    "Compare one-axis factors with the box proportions and volume multiplier.",
    "Set all factors to 2, then return Y/Z to 1. Predict which angles and dimensions survive.",
    "Uniform and nonuniform scaling have different geometric effects; neither is a rigid rotation unless every factor is 1.",
  ],
  shear: [
    "Notice the slanted grid and changed angle between basis columns.",
    "Increase XY shear while holding other parameters fixed. Predict whether determinant 1 guarantees a rotation.",
    "Shear can preserve volume while changing angles. Determinant +1 alone is insufficient for a proper rotation.",
  ],
  reflection: [
    "Inspect the mirrored box and the sign of the determinant, not just an apparent turn.",
    "Reflect one plane, then compare the proper-rotation option. Predict whether a rotation can reproduce handedness reversal.",
    "A single reflection has determinant −1 and reverses handedness; a proper rotation cannot.",
  ],
  columns: [
    "The coloured head-to-tail vectors are weighted matrix columns, not separate robot links.",
    "Select a column and change its matching input-point component. Predict which contribution changes.",
    "A p is the sum of input components times matrix columns. Columns are basis-vector images.",
  ],
  orthogonality: [
    "Compare AᵀAp with the original point and the orthogonality matrix AᵀA.",
    "Try transpose undo for a rotation and for the shear comparison. Predict which returns exactly.",
    "Transpose is inverse for orthogonal maps, not for every matrix. Inspect the residual rather than relying on appearance.",
  ],
  "euler-order": [
    "The stage diagrams show successive rotations. Compare the marked body direction with the final matrix.",
    "Use nonzero X and Y turns, then reverse their application order. Predict whether the final orientation stays the same.",
    "3D rotations generally do not commute. Always declare order and fixed versus moving axes.",
  ],
  "gimbal-lock": [
    "Look at yaw and roll axis arrows on the three rings; check whether they lie on the same line.",
    "Set pitch to +90°, then apply equal yaw/roll steps. Predict the rate-map rank and physical orientation change.",
    "Euler rate coordinates lose an independent direction at alignment. The body still has three physical orientation freedoms.",
  ],
  quaternion: [
    "The teal body is an orientation; xyzw values are constrained representation components, not a 4D physical position.",
    "Normalize a nonzero quaternion explicitly, then negate all four components. Predict whether the matrix changes.",
    "Unit norm is required. q and −q represent the same orientation. Zero cannot be normalized.",
  ],
  slerp: [
    "Compare the solid SLERP body with the wireframe NLERP body and their angle-travelled readouts.",
    "Scrub to u=0.25, 0.5 and 0.75. Predict equal SLERP angle increments and compare NLERP timing.",
    "SLERP has constant angular progression for a linear parameter on the chosen shortest arc. NLERP generally does not.",
  ],
  "homogeneous-coordinates": [
    "Compare a point (w=1) with a direction (w=0), particularly when translation is nonzero.",
    "Keep the first three input components fixed and switch w. Predict which output includes the translation.",
    "The last coordinate is bookkeeping: translation acts on points, not free directions. It is not an extra physical spatial axis.",
  ],
  "homogeneous-transform": [
    "Highlight rotation and translation blocks and compare each to the current pose.",
    "Set a nonzero target turn and translation, then scrub from u=0 to 1. Predict the original and completed point.",
    "The 4×4 matrix combines a rigid rotation and translation. The timeline displays an actual interpolated pose, not a visual-only effect.",
  ],
  "homogeneous-row": [
    "Look at output dimensions as well as the unchanged triangle geometry.",
    "Remove the bottom row. Predict whether one point mapping still works and whether two matrices can directly chain.",
    "A rectangular augmented map can map one homogeneous point; the extra row preserves the coordinate needed for direct composition.",
  ],
  composition: [
    "The child offset is expressed in its parent frame. Watch the actual world origin versus the naive translation sum.",
    "Turn frame 1 by +90° while keeping the child local X offset fixed. Predict the world direction of that offset.",
    "Rotate the child displacement into the parent/world directions before adding origins. In robot mode the fixed link lengths remain invariant.",
  ],
};
export function experimentGuidance(
  lab: string,
  fallback?: { notice: string; repair: string; insight: string },
): SceneContext["guidance"] {
  const g = guides[lab];
  return g
    ? { notice: g[0], change: g[1], takeaway: g[2] }
    : {
        notice:
          fallback?.notice ||
          "Compare the labelled geometry with its live numerical readout.",
        change:
          fallback?.repair ||
          "Change one independent input and predict the response before moving it.",
        takeaway:
          fallback?.insight ||
          "The visual and calculation must describe the same mathematical state.",
      };
}

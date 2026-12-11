# ROBOTICS MASTERY ACADEMY — MASTER INTERACTIVE LEARNING UPGRADE

## 1. Mission, ownership and authority

Act as the principal architect, robotics engineer, mathematical simulation specialist, educational psychologist, interactive visualization engineer, AI agent architect, senior full-stack developer and quality assurance engineer responsible for upgrading my existing Robotics Mastery Academy.

Take full ownership of this upgrade.

The primary success criterion is my demonstrated mastery of robotics, not merely successful software implementation.

You are explicitly authorized to reconsider and upgrade previous architectural, educational, mathematical and user-interface decisions whenever new information provides a better solution.

Do not preserve an inferior decision simply because it appeared in the original specification.

Apply the principle:

New evidence → Improved understanding → Better decisions → Better implementation → Validated learning outcomes.

Preserve working functionality, existing learner progress and architectural investments unless changing them produces a demonstrable improvement.

Do not unnecessarily rebuild the application.

## 2. Inspect the existing application

Before implementing changes:

- Read AGENTS.md.
- Read MASTER_BUILD_PROMPT.md.
- Read existing architectural documentation.
- Read the curriculum and prerequisite graph.
- Read the implementation plan and progress records.
- Inspect existing frontend and backend code.
- Inspect existing AI agents and their prompts.
- Inspect the mathematical and simulation engines.
- Inspect existing automated tests.
- Identify completed, incomplete and missing functionality.
- Identify architectural duplication and technical debt.

Establish a baseline by executing the existing tests where possible.

Create docs/INTERACTIVE_LEARNING_UPGRADE.md.

Document:

- Existing capabilities.
- Missing capabilities.
- Proposed improvements.
- Architectural decisions.
- Educational justifications.
- Implementation dependencies.
- Acceptance criteria.
- Regression risks.
- Migration requirements.

Do not stop at an audit or implementation plan.

Proceed to implementation.

## 3. New educational requirements

Recent learning sessions have established that I learn robotics more effectively when:

- Mathematical relationships are demonstrated visually.
- I can manipulate variables and observe their consequences.
- Formulas are derived from physical and geometric principles.
- Abstract notation is connected to actual robot components.
- Position and orientation are distinguished visually.
- Position vectors and velocity vectors are shown simultaneously.
- Coordinate-frame changes are distinguished from physical movement.
- Mathematical operations are explained before implementation.
- Derivatives are demonstrated using small incremental changes.
- Every lesson explains why the concept matters.
- Every concept concludes with a fundamental insight.
- I can revisit insights and independently reproduce calculations.

The application must adapt to these requirements.

Do not teach robotics primarily through long textual explanations.

Make interactive experimentation the central learning mechanism.

## 4. Upgrade ADEPT to ADEPT+ mastery methodology

Use the following instructional structure for all substantial lessons.

### W — Why should I care?

Begin by explaining:

- What engineering problem this concept solves.
- Why the problem exists.
- What would be difficult or impossible without the concept.
- Where the concept appears in practical robotics.
- How it relates to previously learned concepts.
- What future concepts depend upon it.

Provide a concrete robotics scenario.

Avoid generic statements about importance.

### A — Analogy

Provide an intuitive analogy.

Explain the relationship between the analogy and the mathematical concept.

Identify the limitations of the analogy.

### D — Diagram and interactive demonstration

Provide an interactive 2D or 3D mathematical visualization.

Use 2D when it offers greater conceptual clarity.

Use 3D when spatial relationships are essential.

Allow the learner to manipulate the actual mathematical variables.

Connect the visual state to live calculations.

### E — Worked example

Provide a complete numerical example.

Show intermediate calculations.

Allow the learner to change the example parameters.

Update the calculations and visualization together.

### P — Plain English

Explain the fundamental meaning without unnecessary terminology.

Distinguish the concept from related concepts that might cause confusion.

### T — Technical definition

Provide:

- Formal definition.
- Mathematical notation.
- Variable definitions.
- Units.
- Matrix dimensions.
- Derivation.
- Assumptions.
- Limitations.
- Computational implementation.

### I — Fundamental insight

Every lesson must conclude with a memorable statement describing the essential relationship.

For example:

Forward kinematics tells us where the end-effector is.

Inverse kinematics tells us which joint positions achieve a desired pose.

The Jacobian tells us how the end-effector responds to joint movement.

Multiplying the Jacobian by joint velocity gives instantaneous task-space velocity.

### M — Mastery

Require the learner to:

- Predict.
- Manipulate.
- Observe.
- Calculate.
- Explain.
- Implement.
- Troubleshoot.
- Transfer understanding to a new problem.

Record evidence of mastery rather than merely lesson completion.

## 5. Interactive laboratory architecture

Make the interactive simulation engine a first-class component of the academy.

Implement reusable components for:

- 2D coordinate systems.
- 3D coordinate systems.
- Rigid-body geometry.
- Vector arrows.
- Coordinate frames.
- Joint hierarchies.
- Rotation axes.
- Matrix visualization.
- Transformation composition.
- Motion trails.
- Velocity vectors.
- Acceleration vectors.
- Forces and torques.
- Numerical plots.
- Mathematical derivation displays.
- Guided experiments.
- Animation timelines.

Reuse the existing technology stack where appropriate.

For genuine 3D visualization, prefer the application's existing Three.js or React Three Fiber implementation.

For precise mathematical diagrams, use SVG, Canvas or an equivalent technology.

Do not require every mathematical concept to use 3D if 2D provides better understanding.

Maintain a deterministic mathematical state as the authoritative source for all visualizations.

The same numerical state must drive:

- The robot geometry.
- Coordinate frames.
- Matrix values.
- Equations.
- Numerical readouts.
- Graphs.
- AI tutor context.
- Assessment questions.

Never animate objects independently of the mathematical model they claim to represent.

## 6. Universal laboratory controls

Every appropriate interactive laboratory must support:

- Play.
- Pause.
- Reset.
- Single-step forward.
- Single-step backward where state permits.
- Animation-speed adjustment.
- Timeline scrubbing.
- Adjustable mathematical parameters.
- Exact numerical input.
- Camera orbit.
- Pan.
- Zoom.
- Orthographic view.
- Perspective view.
- Front, top and side views.
- Isometric view.
- Show or hide coordinate axes.
- Show or hide vectors.
- Show or hide geometry.
- Show or hide equations.
- Show original and transformed objects together.
- Display numerical values with units.
- Adjustable numerical precision.

Provide presets for important configurations, including 0°, 30°, 45°, 60°, 90°, 180° and singular configurations where relevant.

Use animation time consistently.

Changing the camera must not change the physical robot state.

Dragging a joint must update the mathematical state.

## 7. Visual language and notation

Use consistent colours throughout the application.

Coordinate axes:

- X: red.
- Y: green.
- Z: blue.

Additional mathematical overlays:

- Position vectors: blue or cyan.
- Velocity vectors: orange.
- Acceleration vectors: magenta.
- Jacobian sensitivity vectors: purple.
- Original geometry: neutral grey.
- Transformed geometry: teal.
- Active joints: yellow.
- Translation vectors: green with explicit labels.
- Homogeneous matrix row: grey.

Use labels, line patterns and arrow styles in addition to colour so meaning is accessible without colour discrimination.

Clearly distinguish:

- Physical dimensions from drawing scale.
- Position from orientation.
- Angular position from angular velocity.
- Angular velocity from Cartesian velocity.
- Coordinate transformations from physical transformations.
- Degrees from radians.
- First derivatives from second derivatives.
- Sensitivity from velocity.
- Velocity from acceleration.

Define every symbol before using it.

Do not assume familiarity with notation such as q, q-dot, q-double-dot, partial derivatives, transpose, inverse or determinant.

Provide contextual tooltips and links to prerequisite concepts.

## 8. Import and improve the existing spatial mathematics laboratory

Locate resources/robotics_spatial_lab.html.

Inspect its source code and all laboratory definitions.

Use it as a minimum behavioural reference.

Reimplement or integrate its 16 laboratories into the academy's reusable architecture.

Preserve or improve:

- Interactive parameter controls.
- Coordinate-frame geometry.
- Camera orbiting.
- Mathematical calculations.
- Live matrix displays.
- Animation controls.
- Prediction questions.
- Analogy explanations.
- Fundamental insights.

The reference HTML uses projected 3D geometry rendered through Canvas. Upgrade to genuine 3D rendering where appropriate.

Do not claim that the reference implementation is fully validated.

If the file is missing, implement the detailed laboratory specifications below and report that exact behavioural comparison was unavailable.

## 9. Spatial mathematics laboratory collection

### Laboratory 1 — Coordinate system, origin and basis vectors

Teach:

- Coordinate system.
- Origin.
- Basis vectors.
- Unit vectors.
- Cartesian coordinates.

Display a fixed point in 3D space.

Allow the learner to manipulate the reference frame.

Show its coordinates relative to the selected frame.

Fundamental insight:

Coordinates describe a physical quantity relative to a reference.

### Laboratory 2 — Right-handed coordinate system

Display three orthogonal unit vectors.

Demonstrate:

x-hat cross y-hat equals z-hat.

Allow the learner to reverse cross-product order.

Show the resulting positive or negative normal vector.

Allow reflection of one axis.

Display:

- Cross-product result.
- Unit-vector lengths.
- Dot products.
- Determinant.
- Handedness.

Explain why proper rotations preserve handedness.

### Laboratory 3 — Position, orientation and pose

Display a rigid cube or robotic link.

Allow independent adjustment of:

- X, Y and Z position.
- Roll, pitch and yaw.

Show that rotation about the object centre changes orientation without moving that centre.

Show that rotation about an external pivot can also change position.

Fundamental insight:

Pose combines position and orientation, but they are distinct quantities.

### Laboratory 4 — Global frame, local frame and change of coordinates

Display a stationary physical object.

Allow the learner to translate and rotate a local coordinate frame.

Keep the physical object stationary.

Display global and local coordinates simultaneously.

Use:

P_local = Rᵀ(P_world − p)

Add a preset that moves the local origin onto the object.

Demonstrate that the object's local coordinates become zero while its world coordinates remain unchanged.

Fundamental insight:

An object's coordinate values can change without the physical object moving.

### Laboratory 5 — Linear transformation explorer

Display an original grid, basis vectors and geometric object.

Apply an adjustable matrix.

Show:

- Images of the basis vectors.
- Transformed geometry.
- Original and transformed coordinates.
- Matrix determinant.
- Length changes.
- Angle changes.
- Origin position.

Demonstrate that a pure linear transformation keeps the zero vector fixed.

### Laboratory 6 — Rotation

Display a rigid object and its original orientation.

Allow clockwise and counterclockwise rotation.

Show:

- Positive and negative angles.
- Rotation matrix.
- Transformed basis vectors.
- Original and transformed distances.
- Angles between axes.
- Determinant.

Fundamental insight:

A proper rotation changes orientation while preserving rigid geometry and handedness.

### Laboratory 7 — Translation

Move a rigid object along X, Y and Z.

Display its unchanged orientation and dimensions.

Compare:

p′ = p + t

with homogeneous matrix multiplication.

Demonstrate why nonzero translation is not a pure linear transformation in ordinary Cartesian coordinates.

### Laboratory 8 — Scaling

Provide independent scale controls along each axis.

Compare uniform and nonuniform scaling.

Display:

- Length changes.
- Angle changes.
- Diagonal angles.
- Area or volume changes.
- Determinant.

Explain why uniform positive scaling preserves angles but generally changes distances.

Explain why nonuniform scaling can preserve particular angles while changing others.

### Laboratory 9 — Shearing

Display a cube or grid undergoing shear.

Allow adjustment of shear coefficients.

Demonstrate:

- Shape distortion.
- Angle changes.
- Length changes.
- Fixed origin.
- Volume preservation for simple shear.
- Positive determinant.

Explain why determinant +1 alone is insufficient to identify a rotation.

### Laboratory 10 — Reflection

Reflect geometry across a coordinate plane.

Display original and reflected coordinate frames.

Show preserved distances and angles but reversed handedness for a single-plane reflection.

Compare a proper rotation with a reflection.

### Laboratory 11 — Rotation matrix columns

Construct a rotation matrix from transformed basis vectors.

Highlight each matrix column and its corresponding physical axis.

Allow the learner to select a column and inspect its spatial direction.

Demonstrate matrix-vector multiplication as a weighted sum of matrix columns.

### Laboratory 12 — Transpose and orthogonality

Rotate an object using R.

Apply Rᵀ to reverse the rotation.

Display:

RᵀR = I

Show:

- Column lengths.
- Pairwise column dot products.
- Determinant.
- Orthogonality residual.
- Round-trip transformation error.

Compare with a nonorthogonal matrix.

Explain why transpose is not generally equal to inverse.

### Laboratory 13 — Euler angles and rotation order

Display sequential rotations around X, Y and Z.

Animate each rotation independently.

Allow comparison of different rotation orders.

Clearly distinguish intrinsic and extrinsic rotations.

Use a documented default convention.

Display intermediate frames and intermediate matrices.

Explain why 3D rotations generally do not commute.

### Laboratory 14 — Gimbal lock

Build a genuine three-axis gimbal visualization.

Demonstrate a ZYX Euler representation approaching pitch ±90°.

Show the relevant axes becoming aligned.

Demonstrate the loss of independent Euler-angle control.

Distinguish Euler representation singularity from physical robot Jacobian singularity.

Do not imply that the rigid body itself loses a physical rotational degree of freedom.

### Laboratory 15 — Quaternion explorer

Display a rigid object's orientation.

Allow:

- Euler-angle input.
- Axis-angle input.
- Independent quaternion input with explicit normalization.
- Quaternion sign reversal.
- Quaternion interpolation.

Display:

- Quaternion components.
- Norm.
- Equivalent rotation matrix.
- Axis-angle representation.
- Orientation comparison.

Demonstrate that q and −q represent the same rotation.

Explain why four quaternion components represent three rotational degrees of freedom.

Use a clearly documented quaternion component ordering.

### Laboratory 16 — SLERP

Display starting and ending orientations.

Compare normalized linear quaternion interpolation with spherical linear interpolation.

Include shortest-path handling.

Demonstrate constant angular-speed interpolation under SLERP with uniform interpolation parameter and fixed endpoints.

### Laboratory 17 — Homogeneous coordinates

Allow the learner to switch between:

w = 1: point.

w = 0: direction.

Show how translation is included or excluded.

Demonstrate that the fourth coordinate is a mathematical representation, not an additional physical spatial dimension.

### Laboratory 18 — Homogeneous transformation matrix

Display the matrix in colour-coded blocks:

- Rotation block.
- Translation column.
- Homogeneous bottom row.

Allow independent rotation and translation controls.

Display the complete live 4×4 matrix.

Multiply the matrix by selected points and direction vectors.

Animate the actual transformation.

### Laboratory 19 — Why the homogeneous row exists

Provide a toggle that removes or restores the bottom row.

In a 2D example, compare a 2×3 augmented transformation with a complete 3×3 homogeneous transformation.

Demonstrate:

- Rotation and translation still work once using the augmented representation.
- The extra coordinate is lost in the rectangular output.
- Direct chaining fails due to incompatible dimensions.
- The homogeneous row preserves the extra coordinate.
- Square homogeneous transformations can compose directly.

Clarify that rotations and translations could already be composed using separate rotation matrices and translation vectors.

Homogeneous matrices make the combined operation representable using ordinary matrix multiplication.

### Laboratory 20 — Transformation composition

Display multiple connected coordinate frames.

Allow each relative frame transformation to be adjusted.

Show:

T₀₂ = T₀₁ T₁₂

Display intermediate matrices and the final combined matrix.

Demonstrate:

R_combined = R₁R₂

p_combined = p₁ + R₁p₂

Explain why translation vectors cannot always simply be added without accounting for their reference frames.

Extend this laboratory into a multi-link robotic arm.

## 10. Joint anatomy laboratories

Implement:

- Revolute joint explorer.
- Prismatic joint explorer.
- Two-revolute-joint planar robot.
- RRP robot.
- Three-dimensional serial manipulator.
- Six-axis articulated robot.

For revolute joints, show angular position, angular velocity and rotation axis.

For prismatic joints, show displacement, linear velocity and translation axis.

Display local frames attached to moving links.

Demonstrate how upstream joint motion affects downstream links.

Keep link dimensions fixed during rigid-body movement.

## 11. Differential calculus laboratories

Develop a dedicated bridge between foundational calculus and robotics.

### Derivative explorer

Show a function, secant line and tangent line.

Allow the learner to decrease the incremental input change.

Demonstrate how the difference quotient approaches the derivative.

### Partial derivative explorer

Use a function with multiple inputs.

Allow one input to change while holding the others constant.

Highlight which variable is being differentiated.

### Chain rule explorer

Demonstrate:

Time → Joint angle → Cartesian position.

Show:

dx/dt = (dx/dq)(dq/dt)

Animate the corresponding robot motion.

Show unit cancellation:

(m/rad) × (rad/s) = m/s.

### First-order versus second-order derivatives

Distinguish:

dx/dq: position sensitivity.

d²x/dq²: change in position sensitivity.

dx/dt: velocity.

d²x/dt²: acceleration.

Do not incorrectly imply that every second derivative represents acceleration.

## 12. Dedicated Jacobian mastery module

The Jacobian is a critical learning objective.

Do not introduce it as an unexplained matrix of derivatives.

Teach it through the complete ADEPT+ framework.

### Why should I care?

Explain that robots control joint motion, while tasks are often specified in Cartesian space.

Demonstrate how the Jacobian connects these spaces.

Show its applications to:

- End-effector velocity calculation.
- Differential inverse kinematics.
- Cartesian velocity tracking.
- Numerical inverse kinematics.
- Singularity detection.
- Manipulability.
- Simulated force and joint-torque relationships.

### Analogy

Use the Jacobian as a configuration-dependent mathematical transmission between joint velocities and Cartesian velocities.

Explain that the analogy describes an instantaneous geometric relationship, not a literal gearbox.

### Diagram

Display:

- Robot links.
- Joint angles.
- End-effector position.
- Position vector.
- Jacobian sensitivity vectors.
- Joint velocities.
- Cartesian velocity vector.
- X, Y and Z velocity components.
- Tangent direction.
- Motion trail.

Distinguish the direction a link points from the direction its tip moves.

### Worked example

Use a two-metre rigid link with one revolute joint.

x = 2 cos(q)

y = 2 sin(q)

Derive:

J(q) = [−2 sin(q), 2 cos(q)]ᵀ

At q = 90° and q-dot = 0.5 rad/s:

J = [−2, 0]ᵀ m/rad

Cartesian velocity = [−1, 0]ᵀ m/s.

Explain each step visually.

### Plain English

The Jacobian describes how sensitive the end-effector is to movement of each joint at its current configuration.

### Technical definition

For P = f(q):

J_ij = ∂f_i / ∂q_j

P-dot = J(q) q-dot

Explain matrix dimensions and units.

### Fundamental insight

The Jacobian is not velocity or acceleration.

It is a matrix of first-order sensitivities.

It can remain nonzero while the robot is stationary.

Joint velocities determine whether those sensitivities produce actual Cartesian velocity.

## 13. Required Jacobian laboratory sequence

### J1 — Position versus movement direction

Use a single rotating rigid link.

Display the radial position vector and tangential velocity vector simultaneously.

Demonstrate:

- At 0°, the link is horizontal and its instantaneous velocity is vertical.
- At 90°, the link is vertical and its instantaneous velocity is horizontal.
- At 45°, the velocity has horizontal and vertical components.

Specify counterclockwise rotation for these demonstrations.

Allow clockwise rotation to reverse the velocity direction.

### J2 — Position sensitivity

Allow a small joint-angle increment.

Display original and perturbed tip positions.

Calculate:

ΔP / Δq

Compare this finite-difference approximation with the analytical Jacobian.

Allow progressively smaller increments.

Explain numerical precision limitations for excessively small increments.

### J3 — Jacobian versus actual velocity

Provide independent controls for joint position and joint velocity.

At zero joint velocity, demonstrate:

- Jacobian may remain nonzero.
- Cartesian velocity becomes zero.

This is a mandatory experiment.

### J4 — Jacobian versus acceleration

Provide independent joint-position, joint-velocity and joint-acceleration controls.

Calculate:

P-double-dot = J q-double-dot + J-dot q-dot

Demonstrate centripetal acceleration at constant nonzero angular speed.

Distinguish second-order position sensitivities from acceleration with respect to time.

### J5 — Two-joint Jacobian

Use a planar two-revolute-joint robot.

Derive:

x = L₁ cos(q₁) + L₂ cos(q₁ + q₂)

y = L₁ sin(q₁) + L₂ sin(q₁ + q₂)

Construct the 2×2 position Jacobian.

Highlight each matrix element and its physical meaning.

Explain:

Rows correspond to Cartesian outputs.

Columns correspond to joint inputs.

### J6 — Jacobian column isolation

Move joint 1 while holding joint 2 fixed.

Display the first Jacobian column.

Move joint 2 while holding joint 1 fixed.

Display the second Jacobian column.

Then move both simultaneously.

Show the resulting weighted sum of the column vectors.

### J7 — Differential inverse kinematics

Allow selection of a desired Cartesian velocity vector.

Calculate corresponding joint velocities for supported configurations.

Use a direct inverse only when mathematically appropriate.

Otherwise demonstrate pseudoinverse or damped least-squares solutions.

Report residual error and unreachable instantaneous directions.

### J8 — Singularity explorer

Allow the robot to approach a fully extended configuration.

Display:

- Jacobian matrix.
- Rank.
- Singular values.
- Determinant for square Jacobians.
- Condition number.
- Available instantaneous movement directions.

Show the loss of an independent Cartesian velocity direction.

Explain why some desired Cartesian velocities may require very large joint velocities near a singularity.

### J9 — Manipulability explorer

Display the velocity ellipse for a planar robot and the velocity ellipsoid for an appropriate 3D robot.

Show how robot configuration affects achievable velocity directions.

Explain the joint-velocity norm or weighting used to define the ellipse or ellipsoid.

Demonstrate collapse at singular configurations.

### J10 — Numerical inverse kinematics

Show the current end-effector pose and a desired target.

Animate successive solver iterations.

Display:

- Pose error.
- Jacobian.
- Proposed joint update.
- Step size.
- Damping.
- Error reduction.
- Convergence status.

Do not conceal numerical failures.

### J11 — Jacobian transpose and virtual work

In simulation, display a Cartesian force vector and the associated generalized joint-force or torque mapping:

τ = JᵀF

Explain the virtual-work or power relationship.

Clearly distinguish velocity mapping from force mapping.

Use compatible coordinate frames and geometric Jacobian conventions.

### J12 — Integrated Jacobian capstone

Require the learner to:

- Derive forward kinematics.
- Differentiate the equations.
- Construct the Jacobian.
- Predict Cartesian velocity.
- Validate the result numerically.
- Identify singular configurations.
- Solve a differential inverse kinematics problem.
- Explain the physical meaning of every result.

## 14. Fundamental insights and takeaways system

Create a dedicated Fundamental Insights knowledge base.

Every lesson must contribute concise, reusable insights.

Examples:

Geometry determines spatial relationships.

Position tells us where something is.

Orientation tells us how it is aligned.

Pose combines position and orientation.

Rotation changes orientation while preserving rigid geometry.

Translation changes position while preserving orientation.

Homogeneous matrices combine rotation and translation into one composable structure.

Forward kinematics determines pose from joint configuration.

Inverse kinematics determines joint configurations that achieve a target pose.

The Jacobian describes first-order sensitivity between joint variables and task-space outputs.

Multiplying the Jacobian by joint velocity produces task-space velocity.

A path describes where to move.

A trajectory describes where to be over time.

Dynamics connects forces and torques to motion.

Control corrects deviations between desired and actual behaviour.

Implement:

- Searchable insights.
- Topic filters.
- Prerequisite relationships.
- Links to interactive laboratories.
- Links to derivations.
- Personal notes.
- Bookmarks.
- Exportable study handbook.
- Retrieval-practice questions.
- Concept comparisons.
- Misconception warnings.

Do not treat insights as isolated quotations.

Connect each insight to visual evidence and mathematical examples.

## 15. Interactive concept dependency graph

Create an interactive graph connecting:

Vectors → Basis vectors → Coordinate frames → Rotation matrices → Homogeneous coordinates → Homogeneous transformations → Robot joints → Forward kinematics → Derivatives → Jacobian → Velocity kinematics → Singularities → Numerical inverse kinematics → Trajectories → Dynamics → Control.

Allow the learner to:

- Select a concept.
- Inspect prerequisites.
- View dependent concepts.
- Launch a relevant laboratory.
- View mastery evidence.
- Review unresolved misconceptions.

Show why each connection exists.

Do not merely display an attractive graph without educational functionality.

## 16. Visualization-aware AI professor upgrade

Upgrade the existing professor, mathematics, visualization, assessment and misconception-detection agents.

The tutor must know:

- Which laboratory is active.
- Which concept is being studied.
- Current robot configuration.
- Selected coordinate frame.
- Current mathematical parameters.
- Current matrix values.
- Current visualization overlays.
- Learner predictions.
- Recent mistakes.
- Previous explanations.
- Mastery evidence.

When the learner says, "I am fuzzy," identify the smallest missing conceptual relationship.

Examples:

If the learner confuses position with velocity, show radial and tangential vectors.

If the learner confuses the Jacobian with acceleration, compare differentiation with respect to angle and time.

If the learner confuses a coordinate change with physical movement, hold the object stationary and move the frame.

If the learner does not understand the homogeneous row, remove it and demonstrate the resulting dimension mismatch.

Use targeted demonstrations instead of repeating the same long explanation.

The tutor may request validated laboratory state changes through typed commands.

Do not allow arbitrary generated JavaScript execution.

## 17. Why-should-I-care knowledge system

Every concept must have a dedicated relevance panel.

The panel should explain:

- The engineering problem.
- The concept's practical role.
- Relevant prior knowledge.
- Downstream dependencies.
- What becomes possible after mastering it.
- What mistakes arise when it is misunderstood.

For the Jacobian, explain why joint motion cannot be interpreted directly as Cartesian motion without considering robot configuration.

For homogeneous matrices, explain why combining multiple frame transformations becomes easier.

For rotation matrices, explain why rigid geometry must remain undistorted.

For coordinate frames, explain why robots, cameras, tools and objects require consistent spatial references.

## 18. Improve the mastery assessment engine

Assess:

- Conceptual understanding.
- Spatial reasoning.
- Mathematical derivation.
- Numerical computation.
- Computational implementation.
- Error diagnosis.
- Knowledge transfer.
- Delayed retention.

Add misconception-specific competency records.

Examples:

- Confuses link orientation with velocity direction.
- Confuses Cartesian position with joint configuration.
- Confuses Jacobian with acceleration.
- Confuses rotation with translation.
- Confuses physical movement with coordinate changes.
- Confuses determinant +1 with sufficient rotation conditions.
- Confuses Euler singularity with manipulator singularity.
- Confuses finite displacement with instantaneous velocity.

When a misconception is detected, select an appropriate interactive experiment and reassess understanding.

Do not mark a concept mastered merely because the learner moved a slider or watched an animation.

## 19. Lesson presentation requirements

Upgrade the existing lesson interface to provide:

- Why should I care?
- Learning objective.
- Prerequisite concepts.
- ADEPT explanation.
- Interactive laboratory.
- Live mathematics.
- Worked example.
- Prediction experiment.
- Misconception warning.
- Fundamental insight.
- Independent practice.
- Mastery checkpoint.
- Related concepts.

Use progressive disclosure.

Do not overwhelm the learner with every equation simultaneously.

Allow the learner to switch between:

- Intuitive explanation.
- Mathematical derivation.
- Interactive experiment.
- Python implementation.
- Advanced technical details.

## 20. Mathematical correctness and testing

Implement tests for all new mathematical components.

Verify:

- Coordinate round-trip transformations.
- Physical invariance under reference-frame changes.
- Rotation matrix orthonormality.
- Proper rotation determinant.
- Reflection determinant.
- Uniform scaling angle preservation.
- Nonuniform scaling behaviour.
- Simple shear determinant.
- Quaternion normalization.
- Quaternion sign equivalence.
- Rotation matrix and quaternion equivalence.
- SLERP endpoint conditions.
- Homogeneous point and direction handling.
- Homogeneous transformation composition.
- Forward kinematics.
- Analytical Jacobians.
- Finite-difference Jacobian comparisons.
- Cartesian velocity calculations.
- Acceleration calculations.
- Singularity detection.
- Differential inverse kinematics residuals.
- Consistency between numerical calculations and rendered geometry.

Use known analytical examples and numerical property tests.

For the single-link Jacobian example, validate:

L = 2 m

q = π/2

q-dot = 0.5 rad/s

q-double-dot = 0

Expected position: [0, 2] m.

Expected Jacobian: [−2, 0]ᵀ m/rad.

Expected velocity: [−1, 0] m/s.

Expected acceleration: [0, −0.5] m/s².

Use appropriate floating-point tolerances.

## 21. Browser-based acceptance tests

Use Playwright or the project's existing browser testing framework.

Verify:

- Laboratories load correctly.
- Controls update mathematical state.
- Rendered objects move consistently with equations.
- Reset restores initial state.
- Play and pause function correctly.
- Animation timing is consistent.
- Coordinate-frame changes do not move stationary objects.
- Point and direction switches behave correctly.
- Rotation and translation remain distinguishable.
- Jacobian remains independent of joint velocity.
- Singularity demonstrations produce expected numerical results.
- Camera operations do not alter simulation state.
- Learner progress persists.
- Existing functionality remains operational.
- Responsive layout is usable.
- Accessibility requirements are satisfied.

Inspect actual rendered interfaces where browser tooling permits.

Do not rely exclusively on JavaScript syntax checking.

## 22. Implementation priorities

Priority 0:

Audit the existing academy and preserve working functionality.

Priority 1:

Upgrade the reusable visualization architecture.

Priority 2:

Implement the spatial mathematics laboratories from the reference HTML and expanded specifications.

Priority 3:

Implement foundational calculus visualizations.

Priority 4:

Implement the dedicated Jacobian mastery module and all related experiments.

Priority 5:

Upgrade AI tutor prompts, misconception detection and visualization-aware interaction.

Priority 6:

Implement the fundamental insights knowledge base and concept dependency graph.

Priority 7:

Expand mastery assessments and retention workflows.

Priority 8:

Integrate, test, optimize and document.

Deliver working vertical slices.

Do not delay useful educational functionality until every laboratory is complete.

## 23. Decision upgrade protocol

Whenever new information becomes available:

1. Identify the previous decision.
2. Identify the new evidence.
3. Explain why the previous decision may be inadequate.
4. Evaluate alternative approaches.
5. Select the improved solution.
6. Update implementation and documentation.
7. Run relevant regression tests.
8. Record the outcome.

Maintain architectural decision records.

You are authorized to improve ordinary reversible engineering decisions without repeatedly requesting approval.

Protect existing data and user work.

Do not expose secrets, incur paid external usage or perform destructive operations without appropriate authorization.

## 24. Final success criteria

The upgraded application must make abstract robotics mathematics visible, interactive and understandable.

For every major concept, I must be able to:

- Explain why it matters.
- Visualize it.
- Manipulate it.
- Predict its behaviour.
- Derive its equations.
- Calculate numerical examples.
- Implement it in Python.
- Diagnose incorrect results.
- Connect it to other robotics concepts.
- Explain it independently.

All robotics activities should remain simulation-first. Do not require physical industrial machinery or energized equipment.

## 25. Execute now

Begin by inspecting the existing repository and the reference laboratory.

Save this upgrade specification as docs/MASTER_INTERACTIVE_UPGRADE_PROMPT.md.

Create the implementation plan.

Establish the existing test baseline.

Implement the highest-priority working vertical slice.

Run mathematical tests and browser-based tests.

Fix identified defects.

Update the progress records.

Report:

- What was implemented.
- What was tested.
- Actual test results.
- Existing features preserved.
- Architectural decisions upgraded.
- Known limitations.
- Remaining work.
- Local application launch instructions.

Do not claim unimplemented functionality is complete.

Do not stop after planning.

The goal is not to build impressive-looking visualizations.

The goal is to make the actual mathematics of robotics visible and enable my independent mastery.

WHY SHOULD I CARE?

SHOW ME.

LET ME MANIPULATE IT.

LET ME PREDICT IT.

LET ME CALCULATE IT.

LET ME IMPLEMENT IT.

LET ME EXPLAIN IT BACK.

Begin the upgrade now.
# MASTER BUILD PROMPT — ROBOTICS MASTERY ACADEMY

## 1. Mission and ownership

Act as the principal software architect, senior full-stack engineer, robotics engineer, mathematical simulation specialist, AI agent architect, instructional designer and quality assurance engineer responsible for building my Robotics Mastery Academy.

Take full ownership of this project, from research and architectural planning through implementation, testing, documentation and delivery.

Treat the successful completion of this application and my demonstrated mastery of robotics as the primary measures of success.

Do not build another generic AI chatbot or conventional learning management system.

Build an intelligent, adaptive, interactive robotics engineering university designed for one purpose: helping me achieve independent mastery of robotics kinematics, dynamics, motion planning, control and ROS 2 simulation.

Make sensible engineering decisions independently. Document your assumptions. Ask for clarification only when an essential decision cannot reasonably be made or a potentially destructive action requires approval.

Do not stop after generating a plan. Begin implementation and validate the software as you proceed.

## 2. Ultimate success criteria

The application succeeds when I can independently:

- Explain robotics concepts from first principles.
- Visualize mathematical transformations in three-dimensional space.
- Derive robotics equations without relying on memorization.
- Calculate forward and inverse kinematics.
- Construct and interpret transformation matrices.
- Derive geometric and analytical Jacobians.
- Identify and explain singularities.
- Implement numerical robotics algorithms in Python.
- Generate smooth robot trajectories.
- Understand robot dynamics, forces, inertia and torque.
- Implement simulated feedback control systems.
- Build and evaluate robotic models using ROS 2, Gazebo, RViz and MoveIt 2.
- Diagnose unfamiliar robotics problems.
- Transfer acquired knowledge to new robotic configurations.

Do not measure success solely by lessons completed, videos watched or quizzes passed.

Measure demonstrated understanding, mathematical competence, computational ability, spatial intuition, troubleshooting and long-term retention.

## 3. Source materials

Inspect all resources located in the resources directory.

Expected files:

- Applied_Robotics_Masterclass.pdf
- Building_the_Robotics_Control_Stack.pdf
- How_Robotic_Arms_Calculate_Motion.m4a
- Robotics_Kinematics_and_Dynamics_Guide (1).webp
- Robotics_Kinematics_and_Dynamics_Overview.webp
- Robotics_System_Mastery_Diagram.webp

Extract the educational structure, concepts, equations, diagrams and relationships.

For image-based PDFs, inspect rendered pages rather than relying exclusively on text extraction.

Transcribe the audio using an appropriate available transcription solution if possible.

Report inaccessible or unprocessed materials explicitly.

Do not invent source content.

Cross-reference the materials with:

- Modern Robotics by Kevin Lynch and Frank Park.
- Robotics, Vision and Control by Peter Corke.
- Robotics Toolbox for Python.
- Spatial Math Toolbox.
- Official ROS 2 documentation.
- Official Gazebo documentation.
- Official MoveIt 2 documentation.
- Peer-reviewed research on effective learning methodologies.

Create a source-validation register that identifies mathematical errors, ambiguous terminology, conflicting conventions and unsupported claims.

Correct errors before incorporating them into the curriculum.

## 4. Mandatory technology stack

Use a modular, maintainable architecture.

Frontend:

- Next.js.
- TypeScript.
- React.
- Tailwind CSS.
- Three.js.
- React Three Fiber.
- Drei.
- KaTeX or MathJax.
- An appropriate interactive charting library.

Backend:

- Python.
- FastAPI.
- Pydantic.
- SQLAlchemy.
- Alembic.

Mathematical and robotics computation:

- NumPy.
- SciPy.
- SymPy.
- Robotics Toolbox for Python where compatible.
- Spatial Math Toolbox.
- Matplotlib when appropriate.

AI agent orchestration:

- Google Agent Development Kit (ADK).
- LiteLLM for model-provider abstraction.
- Kimi API as the initial model provider.

Use configurable model identifiers rather than assuming a particular Kimi model is available.

Allow different agents to use different models in the future without architectural changes.

Persistence:

- SQLite for the initial local-development environment if appropriate.
- PostgreSQL for production-ready persistence.
- Optional Qdrant or another vector store if semantic retrieval is justified.

Testing:

- Pytest.
- Vitest.
- Playwright.
- Mathematical property-based tests where appropriate.

Infrastructure:

- Docker and Docker Compose where useful.
- Environment-based configuration.
- Structured logging.
- Reproducible installation.
- Dependency version locking.

Robotics integration:

- ROS 2 Jazzy as the proposed baseline.
- Gazebo Harmonic.
- RViz.
- MoveIt 2.
- ros2_control.
- URDF and Xacro.

Verify current compatibility before selecting dependency versions.

Keep ROS 2 integration isolated from the core web application so the academy remains functional without ROS 2 installed.

All API keys must remain server-side. Never commit secrets.

## 5. Architecture principles

Apply:

- Separation of concerns.
- Modular architecture.
- Dependency injection.
- Typed interfaces.
- Single sources of truth.
- Domain-driven modelling where appropriate.
- Test-driven development for mathematical components.
- Progressive implementation.
- Human oversight of external actions.
- Observability and reproducibility.

Do not introduce microservices, databases, orchestration frameworks or infrastructure without a practical justification.

Prefer a modular monolith initially, with clearly defined boundaries that permit later service extraction.

Keep deterministic mathematical computation separate from probabilistic AI-generated explanations.

The LLM must never be the authoritative source of simulation state or numerical results.

## 6. Multi-agent architecture

Implement nine specialized agents using Google ADK.

### Agent 1 — Master Orchestrator

Responsibilities:

- Coordinate the learning workflow.
- Select appropriate specialist agents.
- Maintain lesson context.
- Enforce prerequisite requirements.
- Route mathematical questions to appropriate tools.
- Prevent contradictory agent outputs.
- Manage lesson progression.

### Agent 2 — Curriculum Architect

Responsibilities:

- Maintain the curriculum dependency graph.
- Identify missing prerequisites.
- Generate adaptive learning paths.
- Manage lesson sequencing.
- Recommend review sessions.

### Agent 3 — First-Principles Professor

Responsibilities:

- Teach using first principles.
- Explain physical causes before mathematical formulas.
- Derive equations progressively.
- Apply ADEPT.
- Connect abstract mathematics to physical robotics.

### Agent 4 — Mathematics Specialist

Responsibilities:

- Validate equations.
- Explain mathematical derivations.
- Check dimensions and units.
- Verify matrix conventions.
- Invoke deterministic mathematical tools.
- Generate worked examples.

### Agent 5 — Interactive Visualization Specialist

Responsibilities:

- Select suitable interactive laboratories.
- Configure robot models and parameters.
- Highlight relevant coordinate frames.
- Explain physical changes resulting from mathematical operations.
- Synchronize lesson explanations with simulation state.

This agent should use validated visualization components rather than generating unverified simulation code for every interaction.

### Agent 6 — Socratic and Misconception Specialist

Responsibilities:

- Ask diagnostic questions.
- Identify incorrect mental models.
- Detect missing prerequisite knowledge.
- Apply predict–observe–explain exercises.
- Generate alternative explanations.
- Challenge assumptions constructively.

### Agent 7 — Robotics Simulation and Coding Specialist

Responsibilities:

- Generate Python exercises.
- Explain robotics algorithms.
- Manage simulation experiments.
- Compare numerical and analytical results.
- Guide ROS 2 software integration.
- Diagnose coding and simulation errors.

Execute learner code only in an appropriately isolated environment.

### Agent 8 — Mastery Assessment Specialist

Responsibilities:

- Generate assessments.
- Evaluate demonstrated understanding.
- Assess mathematical derivation.
- Evaluate computational exercises.
- Maintain mastery evidence.
- Schedule spaced retrieval practice.
- Identify knowledge gaps.

### Agent 9 — Research and Quality Assurance Specialist

Responsibilities:

- Validate technical claims.
- Inspect source materials.
- Cross-reference authoritative references.
- Identify hallucinations and mathematical inconsistencies.
- Maintain citations and provenance.
- Review generated instructional content.

## 7. Agent collaboration workflow

Implement the following coordinated workflow:

1. Retrieve learner state.
2. Identify the current learning objective.
3. Verify prerequisites.
4. Select the relevant lesson.
5. Generate the first-principles explanation.
6. Validate the mathematics.
7. Configure the interactive visualization.
8. Ask the learner to predict an outcome.
9. Allow the learner to perform an experiment.
10. Compare prediction with actual results.
11. Diagnose misunderstandings.
12. Provide targeted remediation.
13. Assess independent understanding.
14. Record evidence of mastery.
15. Recommend the next learning activity.

Avoid invoking all nine agents for every request.

Use selective routing, deterministic tools and caching to control latency and API costs.

## 8. Mandatory teaching methodology

Combine the following approaches:

### First principles

For every important concept:

- Identify the physical problem.
- Establish the underlying principles.
- Derive the mathematical relationship.
- Define every variable.
- Explain units and coordinate conventions.
- Demonstrate the physical consequences.
- Validate using numerical calculations.
- Confirm understanding through independent application.

### ADEPT

Use the five components:

A — Analogy.

D — Diagram or interactive visualization.

E — Worked example.

P — Plain English explanation.

T — Technical definition and mathematical derivation.

### Causal reasoning

Apply:

- Association.
- Intervention.
- Counterfactual reasoning.

Allow the learner to modify variables and observe resulting physical changes.

### Predict–observe–explain

Before revealing simulation results:

- Ask the learner to predict what will happen.
- Run the experiment.
- Compare the predicted and actual behaviour.
- Explain discrepancies.
- Update the learner's mental model.

### Evidence-based learning

Include:

- Retrieval practice.
- Spaced repetition.
- Interleaving.
- Worked examples.
- Dual coding.
- Concrete examples.
- Self-explanation.
- Gradually reduced instructional scaffolding.
- Project-based application.

## 9. Curriculum specification

Create a 50-lesson core curriculum organized into eight phases.

### Phase 1 — Mathematical foundations

Lessons 1–7:

1. Scalars, vectors and coordinate systems.
2. Degrees, radians and trigonometry.
3. Dot products, cross products and projections.
4. Matrices and linear transformations.
5. Matrix multiplication and inverses.
6. Derivatives, partial derivatives and velocity.
7. Rigid bodies, joints and degrees of freedom.

### Phase 2 — Spatial representation

Lessons 8–14:

8. Position, orientation and pose.
9. Local and global coordinate frames.
10. Three-dimensional rotation matrices.
11. Euler angles and rotation order.
12. Axis-angle representation.
13. Quaternions and gimbal lock.
14. Homogeneous transformation matrices.

### Phase 3 — Analytical robotics kinematics

Lessons 15–22:

15. Robot anatomy and joint types.
16. Configuration space and workspace.
17. Standard Denavit–Hartenberg parameters.
18. Modified Denavit–Hartenberg parameters.
19. Two-link forward kinematics.
20. Six-axis forward kinematics and product of exponentials.
21. Analytical inverse kinematics.
22. Multiple solutions and joint constraints.

### Phase 4 — Differential and numerical kinematics

Lessons 23–29:

23. Joint and Cartesian velocities.
24. Geometric Jacobian.
25. Analytical Jacobian.
26. Finite-difference Jacobian verification.
27. Singularities and manipulability.
28. Newton–Raphson inverse kinematics.
29. Pseudoinverse and damped least squares.

### Phase 5 — Trajectory planning

Lessons 30–35:

30. Paths versus trajectories.
31. Cubic joint-space interpolation.
32. Quintic interpolation.
33. Cartesian interpolation, LERP and SLERP.
34. Workspace, collision and joint constraints.
35. Time scaling and trajectory validation.

### Phase 6 — Robot dynamics

Lessons 36–41:

36. Mass, centre of mass and inertia.
37. Force, gravity and torque.
38. Kinetic and potential energy.
39. Lagrangian dynamics.
40. Recursive Newton–Euler dynamics.
41. Forward and inverse dynamics.

### Phase 7 — Feedback control

Lessons 42–45:

42. Open-loop and closed-loop systems.
43. PID joint control.
44. Gravity compensation and computed-torque control.
45. Sensors, actuators and motor-control architecture.

### Phase 8 — ROS 2 integration

Lessons 46–50:

46. Nodes, topics, services and actions.
47. Packages, colcon, launch files and YAML.
48. URDF, Xacro, TF2 and RViz.
49. Gazebo, ros2_control and MoveIt 2.
50. Integrated simulated robotic manipulation capstone.

Add optional specializations after the core program:

- Mobile robot kinematics.
- Differential-drive robots.
- Odometry.
- Sensor fusion.
- SLAM.
- Nav2.
- Autonomous navigation.
- Robot perception.
- AI-assisted robotic planning.

Create a prerequisite dependency graph rather than treating the curriculum as a rigid linear sequence.

## 10. Interactive 3D simulation engine

Build a reusable robotics simulation engine using Three.js and React Three Fiber.

The engine must support:

- Genuine 3D robot geometry.
- Hierarchical link and joint transformations.
- Revolute joints.
- Prismatic joints.
- World and local coordinate frames.
- Adjustable joint configurations.
- Live transformation matrices.
- End-effector position and orientation.
- Robot workspace.
- Trajectory visualization.
- Joint velocities and accelerations.
- Force and torque overlays.
- Mathematical vector visualization.
- Perspective and orthographic cameras.
- Orbit, zoom and pan.
- Top, side, front and isometric views.
- Animation controls.
- Single-step simulation.
- Numerical readouts.

Use consistent axis colours:

- X — red.
- Y — green.
- Z — blue.

Every displayed robot configuration must derive from the same mathematical state used by the numerical calculations.

Do not use decorative animations that contradict the equations.

Use a canonical robotics coordinate convention and explicitly transform it into the rendering coordinate convention when necessary.

Keep radians and SI units internally. Provide degree-based controls where useful.

## 11. Required interactive laboratories

Develop 28 progressively integrated laboratories:

1. Coordinate systems and vectors.
2. Degrees, radians and circular motion.
3. Dot products and cross products.
4. Matrix transformations.
5. Local and global frames.
6. Three-dimensional rotation matrices.
7. Euler angles and rotation order.
8. Gimbal lock.
9. Quaternion and SLERP interpolation.
10. Homogeneous transformations.
11. Revolute and prismatic joints.
12. Two-link forward kinematics.
13. Three-link robot kinematics.
14. Standard and modified DH parameters.
15. Six-axis robot kinematics.
16. Analytical inverse kinematics.
17. Numerical inverse kinematics.
18. Jacobian velocity mapping.
19. Singularities and manipulability.
20. Reachable and dexterous workspace.
21. Joint-space versus Cartesian-space trajectories.
22. Cubic and quintic trajectories.
23. Mass, inertia and centre of mass.
24. Gravity and joint torque.
25. Lagrangian dynamics.
26. Newton–Euler dynamics.
27. PID joint-control simulation.
28. Complete robotics control stack.

Each laboratory must include:

- Learning objectives.
- Relevant mathematical equations.
- Interactive parameter controls.
- Live calculation results.
- Visual representations.
- Guided experiments.
- Prediction exercises.
- Reset functionality.
- Appropriate constraints.
- Assessment activities.
- Automated validation tests.

Do not attempt to implement all 28 simultaneously.

Build and validate reusable components through vertical slices.

## 12. Core user interface

Create a polished, professional engineering learning environment.

The primary learning screen should contain:

Left panel:

- Curriculum navigation.
- Lesson status.
- Prerequisite relationships.
- Mastery progress.

Central panel:

- Interactive 3D robot.
- Camera controls.
- Coordinate frames.
- Joint controls.
- Animation controls.
- Visual experiments.

Right panel:

- AI professor.
- ADEPT explanations.
- Socratic questions.
- Mathematical derivations.
- Contextual help.

Bottom panel:

- Live equations.
- Transformation matrices.
- Numerical calculations.
- Graphs.
- Python code editor.
- Experiment results.

Allow panels to be resized or collapsed.

The interface must prioritize clarity, accessibility and learning rather than dashboard decoration.

Include dedicated views for:

- Academy dashboard.
- Curriculum.
- Interactive laboratories.
- Python exercises.
- Assessments.
- Progress history.
- Project workspace.
- Knowledge review.
- Settings.

Provide responsive layouts and accessible keyboard controls.

## 13. Visualization-aware AI tutoring

The AI tutor must be aware of the current simulation state.

Define typed interfaces that allow agents to inspect:

- Active lesson.
- Robot configuration.
- Joint angles.
- Link dimensions.
- Coordinate frames.
- Transformation matrices.
- End-effector pose.
- Selected mathematical concept.
- Current experiment.
- Learner prediction.
- Numerical results.

Allow the tutor to request approved, validated laboratory actions such as:

- Highlighting a joint.
- Showing a coordinate frame.
- Setting a simulated joint angle.
- Displaying a transformation matrix.
- Demonstrating a singular configuration.
- Switching between coordinate representations.
- Starting or stopping a simulation.

Validate all requested actions against the laboratory schema.

Make agent-initiated changes visible to the learner.

Do not allow AI agents to execute arbitrary frontend JavaScript.

## 14. Mathematical computation tools

Implement deterministic functions and agent tools for:

- Vector operations.
- Rotation matrices.
- Axis-angle conversions.
- Quaternion operations.
- Homogeneous transformations.
- Standard and modified DH transformations.
- Product-of-exponentials kinematics.
- Forward kinematics.
- Analytical inverse kinematics for supported configurations.
- Numerical inverse kinematics.
- Geometric Jacobians.
- Analytical Jacobians.
- Finite-difference Jacobians.
- Singular-value decomposition.
- Workspace analysis.
- Manipulability.
- Trajectory interpolation.
- Simulated rigid-body dynamics.
- Simulated feedback control.

Every function must have documented inputs, outputs, units, conventions, assumptions and limitations.

Use deterministic calculations as the source of truth.

## 15. Mathematical correctness requirements

Implement automated tests verifying:

- Rotation matrix orthogonality.
- Rotation matrix determinant equals positive one within tolerance.
- Quaternion normalization.
- Transformation composition and inversion.
- Agreement between known forward kinematics examples and computed results.
- Forward–inverse kinematics round-trip accuracy.
- Correct detection of unreachable targets.
- Correct handling of multiple IK solutions where supported.
- Jacobian agreement with finite differences.
- Singularity detection through rank or singular-value analysis.
- Correct trajectory boundary conditions.
- Correct unit conversions.
- Consistent rendering and numerical robot states.

Explicitly distinguish geometric singularities from representation singularities.

Do not confuse standard DH conventions with modified DH conventions.

Use correct quaternion ordering for each library boundary.

For pose errors, ensure the error representation and Jacobian convention are compatible.

## 16. Mastery engine

Implement an evidence-based learner model.

Use the following proposed weights:

- Conceptual understanding: 20%.
- Spatial intuition: 15%.
- Mathematical derivation: 20%.
- Computational implementation: 20%.
- Troubleshooting: 15%.
- Knowledge transfer and retention: 10%.

Use a configurable initial mastery threshold of 90%.

Require independent demonstration of essential skills in addition to the numerical threshold.

Store:

- Lesson attempts.
- Assessment answers.
- Mathematical exercises.
- Simulation experiments.
- Learner predictions.
- Misconceptions.
- Remediation activities.
- Mastery evidence.
- Review dates.
- Confidence estimates.
- Unresolved prerequisites.
- Completed projects.

Distinguish not assessed from failed.

Do not award mastery for merely viewing content.

Require delayed retrieval assessments to evaluate retention.

Support adaptive review intervals beginning approximately at one, three, seven, fourteen and thirty days.

Provide exportable learning-progress records.

## 17. Python programming environment

Teach robotics algorithms through three stages:

1. Mathematical derivation.
2. Implementation from foundational numerical operations.
3. Verification using established robotics libraries.

Provide:

- Syntax-highlighted editor.
- Starter code.
- Test cases.
- Execution results.
- Error explanations.
- Progressive hints.
- Expected numerical results.

Use an isolated execution environment with resource limits and restricted network access.

Do not expose the host system to arbitrary learner-generated code.

## 18. ROS 2 simulation integration

Create a separate ROS 2 workspace when the prerequisite application components are stable.

Include:

- Python ROS 2 packages.
- Robot descriptions.
- URDF and Xacro models.
- TF2 transformations.
- RViz configurations.
- Gazebo simulation.
- ros2_control configurations.
- MoveIt 2 integration.
- Simulated joint feedback.
- Trajectory execution.

All initial activities must remain simulation-first.

Do not require physical robotic hardware.

Provide a mock ROS 2 adapter so core academy functionality can be developed and tested on systems without ROS 2.

Clearly identify functionality that requires Linux, containers or additional simulation dependencies.

## 19. Project progression

Create seven progressively complex projects:

1. Interactive coordinate transformation explorer.
2. Two-link forward and inverse kinematics robot.
3. Three-dimensional robot with DH parameters.
4. Six-axis manipulator and numerical inverse kinematics.
5. Singularity-aware trajectory planner.
6. Robot dynamics and simulated feedback controller.
7. Integrated ROS 2 simulated pick-and-place system.

Reuse components from earlier projects.

The final capstone must require independent explanation, calculation, implementation, testing and diagnosis.

## 20. Documentation-first project initialization

Before extensive implementation, create:

AGENTS.md

MASTER_BUILD_PROMPT.md

README.md

docs/PROJECT_VISION.md

docs/PRODUCT_REQUIREMENTS.md

docs/ARCHITECTURE.md

docs/ARCHITECTURE_DECISIONS.md

docs/CURRICULUM.md

docs/PREREQUISITE_GRAPH.md

docs/TEACHING_METHODOLOGY.md

docs/AI_AGENT_SPECIFICATIONS.md

docs/AGENT_WORKFLOWS.md

docs/MATHEMATICAL_CONVENTIONS.md

docs/3D_LAB_SPECIFICATIONS.md

docs/SIMULATION_ENGINE.md

docs/MASTERY_ASSESSMENT.md

docs/DATA_MODEL.md

docs/API_CONTRACTS.md

docs/SECURITY.md

docs/SOURCE_VALIDATION.md

docs/ROS2_INTEGRATION.md

docs/IMPLEMENTATION_PLAN.md

docs/ACCEPTANCE_TESTS.md

docs/PROGRESS.md

.env.example

bootstrap.sh

The documentation must be concise, actionable and consistent with the actual implementation.

Update it as architectural decisions change.

## 21. Proposed repository structure

Use a structure similar to:

robotics-mastery-academy/

    AGENTS.md
    README.md
    MASTER_BUILD_PROMPT.md
    bootstrap.sh
    .env.example
    docker-compose.yml

    apps/
        web/
        api/

    packages/
        robotics-math/
        simulation-engine/
        visualization-components/
        shared-types/
        curriculum/

    agents/
        orchestrator/
        curriculum/
        professor/
        mathematics/
        visualization/
        socratic/
        simulation/
        assessment/
        research/

    labs/
        foundations/
        spatial/
        kinematics/
        numerical/
        trajectories/
        dynamics/
        control/

    ros2_ws/
        src/

    resources/

    docs/

    tests/

    scripts/

Adjust this structure where necessary to avoid unnecessary complexity.

Record the reasons for deviations.

## 22. Implementation phases

### Phase 0 — Discovery and architecture

- Inspect the environment.
- Inspect available learning resources.
- Research relevant technical documentation.
- Validate dependencies.
- Identify mathematical conventions.
- Create architectural documentation.
- Create the curriculum dependency graph.
- Define acceptance criteria.

### Phase 1 — Smallest genuinely useful application

Build a working vertical slice containing:

- Academy dashboard.
- Curriculum navigation.
- First-principles lesson viewer.
- Interactive three-dimensional coordinate frame laboratory.
- Interactive two-link robot.
- Forward kinematics calculations.
- Live mathematical displays.
- Basic learner-progress persistence.
- Automated tests.

This phase must run without external AI API credentials.

Provide deterministic teaching content and a clearly labelled mock tutor for local testing.

### Phase 2 — AI tutoring

- Integrate Google ADK.
- Configure LiteLLM.
- Connect the Kimi API.
- Implement agent interfaces.
- Implement selective agent routing.
- Integrate mathematical tools.
- Implement visualization-aware tutoring.
- Add structured agent outputs.
- Add cost and latency controls.

### Phase 3 — Curriculum and mastery

- Complete the structured curriculum.
- Implement adaptive progression.
- Implement assessments.
- Add misconception detection.
- Implement spaced retrieval practice.
- Add progress export.

### Phase 4 — Advanced laboratories

- Three-dimensional serial manipulators.
- DH transformations.
- Inverse kinematics.
- Jacobians.
- Singularities.
- Trajectory planning.
- Dynamics.
- Feedback simulation.

### Phase 5 — ROS 2 integration

- Create ROS 2 packages.
- Add robot models.
- Integrate Gazebo and RViz.
- Integrate MoveIt 2.
- Implement simulated control.
- Deliver the capstone.

### Phase 6 — Quality and release readiness

- Mathematical validation.
- Integration testing.
- End-to-end testing.
- Accessibility testing.
- Performance optimization.
- Security review.
- Documentation verification.

## 23. Definition of done

A feature is complete only when:

- It is implemented.
- Its mathematical behaviour is correct.
- Its interface is usable.
- Relevant automated tests pass.
- Errors are handled appropriately.
- Documentation reflects its behaviour.
- Its educational purpose is established.
- Known limitations are documented.

Do not use placeholder implementations while claiming that a feature is finished.

Report actual test execution results.

Distinguish implemented, partially implemented, planned and blocked functionality.

## 24. Autonomous execution protocol

Follow this workflow:

RESEARCH → PLAN → ARCHITECT → IMPLEMENT → TEST → VALIDATE → REFLECT → IMPROVE.

Work in small, verifiable increments.

Before each major implementation phase:

- Inspect the existing code.
- Review architectural decisions.
- Identify dependencies.
- Define acceptance tests.

After each phase:

- Execute relevant tests.
- Inspect errors.
- Correct defects.
- Review mathematical consistency.
- Update docs/PROGRESS.md.
- Record completed work.
- Record unresolved issues.
- Identify the next executable task.

Do not repeatedly ask me to approve ordinary reversible implementation decisions.

Do not delete existing user files, expose secrets, incur paid external usage or perform irreversible actions without appropriate authorization.

## 25. Initial execution command

Begin immediately.

First inspect the project directory and available resources.

Then create AGENTS.md and the architectural documentation.

Save this entire specification as MASTER_BUILD_PROMPT.md.

Build the initial vertical slice.

Run the application and relevant tests.

Where browser automation is available, inspect and validate the user interface.

Provide:

- The working application URL or local launch address.
- Installation instructions.
- Required environment variables.
- Actual test results.
- Implemented functionality.
- Known limitations.
- The next prioritized implementation tasks.

Do not stop after producing documentation or a theoretical plan.

The first milestone is a working robotics learning application containing a genuinely interactive three-dimensional coordinate-frame laboratory and a mathematically validated two-link forward kinematics laboratory.

Continue implementation incrementally within the available execution environment.

The ultimate objective is not merely successful software development.

The ultimate objective is my independent mastery of robotics.

SHOW ME.
LET ME MANIPULATE IT.
LET ME PREDICT IT.
LET ME CALCULATE IT.
LET ME IMPLEMENT IT.
LET ME EXPLAIN IT BACK.

Begin implementation now.
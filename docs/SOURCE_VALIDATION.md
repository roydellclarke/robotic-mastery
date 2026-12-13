# Source validation register
Resources are in Robotics_Kinematics (original names preserved; PNG rather than expected WebP). Both PDFs are image-only. All 15 + 14 pages rendered; contact sheets inspected; OCR retained in source-extracts. All three PNG diagrams inspected and OCR extracted. OCR is discovery evidence, not verified mathematical transcription.
Audio duration: 1473.887 s (~24m34s). Locally transcribed with faster-whisper 1.2.1 / tiny.en, CPU int8; no audio upload or paid call. Full timestamped output is in source-extracts/audio-transcript.txt. This is unverified machine transcription: technical names and equations need human validation before incorporation. A semantic scan found additional issues below.
## Corrections before teaching
|Source / location|Issue|Correction / disposition|
|---|---|---|
|Masterclass p1 and Guide diagram|Malformed pose/FK/IK equations and non-orthogonal example rotation|Do not reuse; derive and test canonical SE(3) and 2R equations|
|Masterclass p4; Control p3|Gimbal lock described as mechanical/permanent loss of joint freedom|Euler chart singularity; physical robot DOF are not permanently lost|
|Masterclass p7|Numerical IK described as required for complex 6-DOF arms|Some 6R architectures have analytic solutions; solver depends on structure|
|Masterclass p8|Angular Jacobian written as partial derivatives of angular velocity|Geometric Jω columns are joint axes for revolute joints; rates of orientation coordinates require an analytical Jacobian|
|Masterclass p9 / Control p8|Newton update sign and pose residual convention ambiguous|Define residual e=x_target-f(q), update q+=J†e with compatible error/Jacobian; limit steps|
|Masterclass p10 / Control p10|Cubic said to ensure zero endpoint acceleration and velocity|Cubic meets position/velocity boundaries; quintic additionally meets acceleration boundaries|
|Masterclass p10|Linear quaternion blend labelled SLERP|Use sin((1-t)Ω)/sinΩ q0 + sin(tΩ)/sinΩ q1, shortest-path sign correction; near-zero use normalized interpolation|
|Masterclass p11 / Control p9|det(J)=0 treated universally; singular robot gets stuck|Use rank or SVD for nonsquare J; loss of instantaneous task directions does not imply no joint motion|
|Control p4|Frame direction ambiguous|Explicit T_WL maps local to world|
|Masterclass p6 / Control p5 / Overview PNG|DH standard/modified frame attachment oversimplified, ROS tied to a DH convention|Declare exact transform multiplication and indexing; ROS URDF does not impose a DH convention|
|Masterclass p12 / Control p12|C treated as forces despite multiplying qdot|C(q,qdot) is one possible matrix representation; h=C qdot is the velocity-dependent torque vector|
## Audio review (machine transcript; verify against recording)
- ~261–366 s: gimbal lock/4D untangling analogy conflates physical axes and mathematical representation. Unit quaternions parameterize SO(3) via a double cover; they do not remove physical manipulator singularities or physically lift a robot to 4D.
- ~739–771 s: Newton IK described as descending a slope/bowl; distinguish root finding with a compatible Jacobian from gradient descent on a scalar objective.
- ~991–1051 s: universal determinant/division-by-zero description is oversimplified; use rank/SVD and bounded damped solvers.
- ~1294 s: Newton–Euler and Lagrange described as matching down to the decimal. They are theoretically equivalent under the same model/conventions; numerical precision and modeling differences matter.
- Transcription artifacts such as “slurp” and malformed DH names are not authoritative terminology. Use SLERP and Denavit–Hartenberg.

## External validation
- Modern Robotics, Lynch & Park: https://modernrobotics.northwestern.edu/nu-gm-book-resource/3-3-1-homogeneous-transformation-matrices/ (SE(3)); textbook ch9 (cubic vs quintic).
- Corke Robotics Toolbox installation: https://petercorke.github.io/robotics-toolbox-python/install.html . Toolbox is deferred; not installed/tested.
- Spatial Math: https://bdaiinstitute.github.io/spatialmath-python/ (web fetch inaccessible). Installed as isolated Python dependency; library cross-check tests are next.
- Gazebo compatibility: https://gazebosim.org/docs/harmonic/ros_installation/ recommends Jazzy/Harmonic on Ubuntu 24.04.
- ROS 2 docs: https://docs.ros.org/en/jazzy/Installation/Ubuntu-Install-Debs.html (direct fetch access denied; pairing checked via official Gazebo documentation)
- MoveIt 2 docs: https://moveit.picknik.ai/main/doc/tutorials/getting_started/getting_started.html . Integration not executed.
- Corke book full text not available locally; no unverified page-level claims attributed to it. Learning research references are in TEACHING_METHODOLOGY; full-paper critical review remains planned.

To reproduce local audio extraction, install `faster-whisper==1.2.1` in a separate environment and run `scripts/transcribe_audio.py`. The tiny.en model downloads once; generated speech text must be reviewed before curriculum use.

## First-edition course material
The 50 lessons are original instructional text, not a literal reconstruction of the uploaded slides or audio. Mathematical conventions follow the academy register. Formula rendering, independent numerical practice cases and author reference code are tested. Further-study links identify external resources; they do not imply that a whole textbook has been transcribed or a complete pedagogy audit has occurred.
Additional references checked: Corke DH models https://petercorke.github.io/robotics-toolbox-python/arm_dh.html ; ROS communication guide https://repo.test.ros2.org/en/jazzy/How-To-Guides/Topics-Services-Actions.html ; ros2_control trajectory controller https://control.ros.org/jazzy/doc/ros2_controllers/joint_trajectory_controller/doc/userdoc.html .

## Modern Robotics Chapter 2 study pack — 2026-12-09
Reviewed the official published transcripts for sections 2.1, 2.2, 2.3.1, 2.4 and 2.5. The supplied URL contains one embedded section-2.1 video; linked contents are separate lessons. The identified video is z29hYlagOYM. Video audio and frames were not independently reviewed; no timestamps or full transcript copies are stored. Access/provenance register: source-extracts/modern-robotics-ch2-register.json. Concise paraphrased notes are visibly distinguished from original academy exercises in lesson 7.

## Modern Robotics library crawl — 2026-12-09
Crawled the 110 lesson/playlist pages discovered in the official table of contents, respecting robots.txt with a bounded, rate-limited cached crawler. Extracted 97 individual videos and 13 playlists. Playlists are identified before their initial embedded video to prevent false duplicates. One missing embed (Lagrangian Dynamics Part 2) was recovered as BjD-pL819LA from Northwestern’s official video wiki at https://hades.mech.northwestern.edu/index.php/Modern_Robotics_Videos . All 97 individual video running times are recorded from that index. No unresolved page failures.
Published catalogue: apps/web/lib/video-catalog.json; report: source-extracts/modern-robotics-crawl-report.json. Transcript flags indicate an official transcript panel exists; they do not claim all transcripts have been read. Temporary ignored HTML caches contain source pages; published catalogues omit full transcript bodies and no media files were downloaded.
Supplemental: a Peter Corke/Jesse Haviland Robotics Toolbox for Python talk verified by YouTube publisher metadata, plus six PickNik MoveIt 2 series embeds verified on their official publisher pages (https://picknik.ai/series/Getting-Started-With-Moveit2.html). The 2021 Foxy series is labelled historical and linked for conceptual study, not as current Jazzy installation instructions. Playback/embedding availability may change.

## Modelling and optional agent interfaces — 2026-12-11
Checked standard/modified DH operation order against [Robotics Toolbox DHLink source](https://petercorke.github.io/robotics-toolbox-python/_modules/roboticstoolbox/robot/DHLink.html), and home-axis space POE against [Modern Robotics 4.1.1](https://modernrobotics.northwestern.edu/nu-gm-book-resource/4-1-1-product-of-exponentials-formula-in-the-space-frame/). The academy's teaching, worked cases and algorithms are original; numerical tests independently compare elementary Three transforms and carried-frame geometry. Same-table convention comparison is not presented as physical-table conversion.

Checked ADK custom-agent and LiteLLM interfaces against official docs and the installed pinned package source; actual Runner/tool tests use fake models. Checked Jazzy/Harmonic and gz_ros2_control plugin naming against the [Jazzy integration documentation](https://control.ros.org/jazzy/doc/gz_ros2_control/doc/index.html). Source access is not a claim that a ROS runtime, provider answer or deployment was executed.

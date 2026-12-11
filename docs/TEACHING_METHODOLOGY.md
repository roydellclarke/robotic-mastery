# Teaching methodology

## Required default: ADEPT
The learner requested ADEPT for all new concepts. Teach in this order everywhere new concepts are introduced, including course pages, laboratory introductions and tutor explanations:

1. **Analogy:** connect the unfamiliar idea to a familiar situation. Map the relevant parts and state where the analogy stops being accurate.
2. **Diagram:** show the relationship with a labelled, accessible diagram. Explain what to notice. Use a spatial drawing for spatial relationships and a schematic for information flow or mathematical dependencies. A generic robot scene is not a substitute for a topic-specific explanation.
3. **Example:** solve a small concrete case step by step; include the result and its physical interpretation. The learner should be able to reproduce it.
4. **Plain English:** state what the concept does, why it matters and what changes when an input changes. Unpack unfamiliar terms before relying on them.
5. **Technical:** introduce the definition, symbols, units, frame convention, equations or algorithm. Connect each formal term back to the earlier example and diagram.

Then ask for a prediction, independent calculation or explanation. Give specific corrective feedback, record misconceptions and revisit them through retrieval. Reading, watching a video or moving a slider alone earns no mastery.

## Implemented coverage
All 50 course reading lessons have an ADEPT baseline with original topic-specific analogies, explicit analogy boundaries and captioned diagrams, followed by their worked example, plain-English teaching and formal derivation in ADEPT order. Diagrams are conceptual schematics except the specifically illustrated vector, rotation and 2R topics; they are not simulations or complete models of every mechanism. The four-stage 2R mastery workshop uses the same ADEPT introductions before its live experiments. The Chapter 2 video source study pack follows the lesson introduction. Videos remain optional references.

The workshop additionally provides prediction/observation, derivation and unit checks, independent numerical challenges, fault diagnosis, Python implementation checks and spaced retrieval. Written explanations are saved and ungraded. Local state-aware coaching diagnoses the current simulation; no external AI tutor is connected. Existing brief feedback is corrective guidance, not a new full lesson; expand any newly introduced concept through ADEPT rather than dropping unexplained terminology into feedback.

## Authoring and review
Keep the ADEPT content in `apps/web/lib/adept-content.json` aligned with the course lesson and worked example. A diagram must convey a real relationship and have a useful text equivalent. Avoid inventing numerical data or implying that schematic arrow lengths are scaled measurements. Preserve right-handed coordinates, metres, radians and column-vector transforms. Identify geometric, representation and numerical limitations separately. Never imply that an analogy proves an equation.

Assess associations, interventions (change one variable), counterfactuals and transfer to unfamiliar cases. Separate mathematical checks, computational evidence, self-explanation and delayed recall. Do not claim complete mastery from a construction question or a single numerical answer.

## Required depth, clarified by the learner
Read [the supplied benchmark](teaching/EXPLANATION_BENCHMARK.md). ADEPT order is necessary but insufficient. A novice must be able to reconstruct the connection between the physical situation and the mathematics without guessing omitted steps.

For each new concept:
- State the exact question and distinguish the relevant physical quantities.
- Derive the starting relationship from a known geometric or physical fact; explain why it applies.
- Define symbols before relying on them and translate unfamiliar notation into spoken language.
- Explain the purpose and meaning of each operation, not only its name. Show substitutions and units, including why units cancel.
- Explain signs, directions and what a zero result means; use the diagram to verify them.
- Where a derivative or local approximation appears, compare a small finite change with its limiting value.
- Separate the fixed worked case from exploratory controls; keep every live calculation tied to the same deterministic state.
- Compare special cases and changed inputs, and explain which quantities change and which stay constant.
- Finish with an intuition question that diagnoses understanding, then connect the concept to its formal definition.

Lesson 23 is the implemented depth reference: a complete single-link angular-to-Cartesian velocity walkthrough with controls, vector components, finite differences, a four-stage chain-rule derivation, unit accounting, a symbol table, signed velocity comparisons and explained intuition feedback. The other 49 lessons and the short workshop introductions have ADEPT structure, but have **not** all been expanded to this benchmark depth. Do not describe baseline coverage as full pedagogical completion.

## ADEPT+ interactive upgrade
New substantial spatial lessons follow W → A → D → E → P → T → I → M. W explains a concrete engineering need, prerequisite connection, downstream use and likely mistake. I is a fundamental insight backed by the live experiment and a reproducible example. M records prediction/observation, numerical transfer and diagnosis separately from ungraded explanation and implementation drafts. The first four spatial labs implement this structure with dedicated 3D scenes, live coordinate/matrix substitutions and fixed worked-example presets. Generalizing the same teaching depth to all remaining spatial, calculus, Jacobian and advanced lessons is tracked in INTERACTIVE_LEARNING_UPGRADE.md; it is not implied by baseline ADEPT headings.

## Expanded teaching and experiment interpretation — 2026-12-11
The original first-edition coverage paragraph above describes the initial checkpoint. New spatial 1–20 and mechanism/calculus/J1–J12 collections have topic-specific W/A/D/E/P/T/I/M teaching. Core reading pages now add explicit first-principles reconstruction, worked substitutions, assumptions, units, limiting cases and connected experiments across all 50 lessons; lesson 23 keeps its original deep primer. Later lessons include causal timing, rod dynamics and sampled-control panels, plus clearly labelled local ROS interface models. This does not claim full multi-body dynamics, live ROS execution, expert pedagogical certification or learner mastery.

Each experiment now explicitly tells the learner what to look at, what single intervention to predict and perform, and what relationship to take away. These authored guides must remain useful with the LLM disconnected. The optional scene professor receives validated, server-recomputed mathematical state and uses concise ADEPT explanations tied to the exact question. It cannot supply authoritative simulation numbers or turn reading/notes into a mastery grade.

import { loadCapstone, type CapstoneBook } from "./jacobian-capstone";
import { lessons } from "./curriculum";
import { courseMaterials } from "./course";
import { engineeringLessons } from "./engineering-lessons";
import {
  loadEngineeringBook,
  type EngineeringBook,
} from "./engineering-evidence";
import { loadPortfolio, type Portfolio } from "./mastery";
import {
  loadRetrieval,
  retrievalSchedule,
  type RetrievalBook,
} from "./spatial-retrieval";
import { loadSpatialNotebook, type SpatialNotebook } from "./spatial";
import { loadTransformNotebook, type TransformNotebook } from "./transforms";
import {
  loadAdvancedNotebook,
  type AdvancedNotebook,
} from "./advanced-spatial";
export const knowledgeKey = "academy-knowledge-v1";
export type KnowledgeBook = {
  version: 1;
  notes: Record<string, string>;
  bookmarks: number[];
};
export const emptyKnowledge = (): KnowledgeBook => ({
  version: 1,
  notes: {},
  bookmarks: [],
});
export function loadKnowledge(raw: string | null): KnowledgeBook {
  const b = emptyKnowledge();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return b;
    if (Array.isArray(v.bookmarks))
      b.bookmarks = [
        ...new Set<number>(
          v.bookmarks.filter(
            (x: number) => Number.isInteger(x) && x >= 1 && x <= 50,
          ),
        ),
      ];
    for (const l of lessons)
      if (typeof v.notes?.[l.id] === "string")
        b.notes[l.id] = v.notes[l.id].slice(0, 20000);
  } catch {}
  return b;
}
import { conceptPrerequisites } from "./concept-dependencies";
const edgeReason: Record<number, string> = {
  1: "Vector components provide the coordinates used by the dependent calculation.",
  2: "Radians and trigonometry connect turning angles to geometric projections.",
  3: "Dot and cross products describe projections, joint axes, torque and geometric sensitivities.",
  4: "Matrix maps collect several coupled output responses in one linear operation.",
  5: "Matrix products and valid inverses are needed to compose or solve the dependent relationship.",
  6: "Differentiation distinguishes local sensitivity from changes per second.",
  7: "Rigid bodies and permitted joint freedoms define what configurations are possible.",
  8: "Position and orientation together specify the pose that the dependent task uses.",
  9: "Frame labels establish which coordinates can be compared or composed.",
  10: "Proper rotation matrices preserve rigid geometry while changing expressed directions.",
  11: "Euler order and representation singularities explain the meaning and limitations of angle coordinates.",
  12: "An axis and turn angle describe a geometric orientation independently of an Euler sequence.",
  13: "Unit quaternions support orientation interpolation without linear interpolation of Euler components.",
  14: "Homogeneous composition carries rotations and translations consistently along a chain.",
  15: "Joint axes and fixed offsets determine each local contribution to robot motion.",
  16: "Reachable configurations and workspace separate feasible tasks from impossible targets.",
  17: "Declared DH frame and transform order are required before comparing the modified convention.",
  19: "Forward kinematics supplies the position function that is solved, differentiated or time-parameterized.",
  20: "Spatial chain recursion carries axes and poses used by spatial algorithms.",
  21: "Inverse kinematics supplies candidate configurations and reveals branch choices.",
  22: "Joint constraints and multiple solutions affect which candidate motions are usable.",
  23: "Joint-to-Cartesian velocity connects encoder rates to task motion.",
  24: "Jacobian columns give local motion directions and force/torque duality.",
  27: "Rank and conditioning reveal unavailable or unstable task directions.",
  28: "A traceable local iterative solve explains why pseudoinverse and damping are needed.",
  29: "Stable local inverse tools support the integrated numerical task.",
  30: "Distinguishing geometric path from timing is required before interpolating a trajectory.",
  31: "Boundary-conditioned cubic interpolation supplies the simpler polynomial model.",
  32: "Quintic boundary conditions add acceleration control for smooth motion.",
  34: "Collision and joint constraints must be checked along the resulting motion.",
  35: "Time scaling and validation ensure a planned motion satisfies its declared constraints.",
  36: "Mass distribution determines inertia and gravitational moments.",
  37: "Force and torque conventions determine signs and power in the dynamic model.",
  38: "Energy terms supply the quantities differentiated in dynamics.",
  39: "Lagrange equations provide one independent route to dynamic equations.",
  40: "Recursive force and motion propagation provides the other dynamics route.",
  41: "The dynamic model predicts acceleration or required torque for control.",
  42: "Feedback uses measured error to modify a command.",
  43: "PID terms establish error response and expose tuning and saturation limits.",
  44: "Model-based compensation uses predicted dynamics inside feedback.",
  45: "Sensors, actuators and timing define how a controller interacts with the system.",
  46: "ROS communication primitives define interfaces between running processes.",
  47: "Package and launch organization makes a ROS integration reproducible.",
  48: "Robot descriptions and TF frame relationships connect geometry to visualization.",
  49: "Simulation and planning integration joins robot models, controllers and motion goals.",
};
export const knowledgeEdges = lessons.flatMap((l) =>
  (conceptPrerequisites[l.id] || []).map((from) => ({
    from,
    to: l.id,
    reason: edgeReason[from] || courseMaterials[from].why,
  })),
);
export function labLinks(id: number) {
  const links: { label: string; href: string }[] = [];
  if ([20, 25, 28, 29].includes(id))
    links.push({
      label: "Full six-axis pose IK and analytical Jacobians",
      href: "/?view=pose",
    });
  if (id >= 36 && id <= 45)
    links.push({
      label: "Coupled Lagrange / Newton–Euler and control laboratory",
      href: "/?view=dynamics",
    });
  const planning: Record<number, string> = {
    16: "workspace",
    17: "dh",
    18: "dh",
    20: "poe",
    22: "workspace",
    30: "trajectory",
    31: "trajectory",
    32: "trajectory",
    34: "trajectory",
    35: "trajectory",
  };
  if (planning[id])
    links.push({
      label: "Dedicated kinematic modelling / planning laboratory",
      href: `/?view=planning&lab=${planning[id]}`,
    });
  if (id >= 30 && id <= 45)
    links.push({
      label: "Live trajectory / dynamics / control experiment",
      href: `/?lesson=${id}#causal-experiment`,
    });
  if (id >= 46)
    links.push({
      label: "Local ROS interface teaching simulator",
      href: `/?lesson=${id}#causal-experiment`,
    });
  if (id === 2 || id === 7)
    links.push({
      label: "Joint angle and rigid-body experiment",
      href: "/?view=engineering&lab=revolute",
    });
  if ([16, 22].includes(id))
    links.push({
      label: "Reach and inverse-kinematics branches",
      href: "/?view=mastery&skill=ik",
    });
  if ([17, 18].includes(id))
    links.push({
      label: "Frame-composition prerequisite experiment",
      href: "/?view=spatial&lab=composition",
    });
  if (id === 25)
    links.push({
      label: "Euler angular-rate map experiment",
      href: "/?view=spatial&lab=gimbal-lock",
    });

  const spatial: Record<number, string> = {
    1: "coordinates",
    3: "handedness",
    4: "linear",
    5: "orthogonality",
    8: "pose",
    9: "frame-change",
    10: "rotation",
    11: "euler-order",
    12: "quaternion",
    13: "quaternion",
    14: "homogeneous-transform",
    33: "slerp",
  };
  if (spatial[id])
    links.push({
      label: "Spatial experiment",
      href: `/?view=spatial&lab=${spatial[id]}`,
    });
  Object.entries(engineeringLessons)
    .filter(([, l]) => l.course === id)
    .forEach(([key, l]) =>
      links.push({ label: l.title, href: `/?view=engineering&lab=${key}` }),
    );
  if ([19, 21, 24, 27].includes(id))
    links.push({ label: "2R implementation workshop", href: "/?view=mastery" });
  return links;
}
export const comparisons = [
  {
    a: 8,
    b: 23,
    title: "Position versus velocity",
    difference:
      "Position is a location in metres; velocity is its time derivative in m/s. A vertical link can move horizontally. Compare the radial and tangential arrows in J1.",
  },
  {
    a: 6,
    b: 24,
    title: "Sensitivity versus velocity",
    difference:
      "A Jacobian entry is a partial position response per joint-coordinate unit. Multiply by joint rates to obtain actual velocity. J can remain nonzero while the robot is stationary.",
  },
  {
    a: 11,
    b: 27,
    title: "Euler singularity versus manipulator singularity",
    difference:
      "Euler gimbal lock is rank loss in a representation-rate map. Manipulator singularity is rank loss in the robot task Jacobian. One can occur without the other.",
  },
  {
    a: 9,
    b: 8,
    title: "Coordinate change versus physical motion",
    difference:
      "Moving a measuring frame can change local components while the physical point stays fixed. An active body motion changes the world location or orientation.",
  },
  {
    a: 30,
    b: 35,
    title: "Path versus trajectory",
    difference:
      "A path specifies geometric configurations; a trajectory adds a time law. The same path can have different speeds, accelerations and actuator demands.",
  },
  {
    a: 24,
    b: 37,
    title: "Velocity mapping versus force mapping",
    difference:
      "v=Jq̇ maps joint rates forward. τ=JᵀF maps a compatible task force backward because F·v=τ·q̇. Their variables and units differ.",
  },
];
export type EvidenceSources = {
  capstone: CapstoneBook;
  engineering: EngineeringBook;
  workshop: Portfolio;
  retrieval: RetrievalBook;
  spatial: SpatialNotebook;
  transforms: TransformNotebook;
  advanced: AdvancedNotebook;
};
export function emptySources(): EvidenceSources {
  return {
    capstone: loadCapstone(null),
    engineering: loadEngineeringBook(null),
    workshop: loadPortfolio(null),
    retrieval: loadRetrieval(null),
    spatial: loadSpatialNotebook(null),
    transforms: loadTransformNotebook(null),
    advanced: loadAdvancedNotebook(null),
  };
}
export function conceptEvidence(id: number, s: EvidenceSources, now: number) {
  const labs = Object.entries(engineeringLessons)
      .filter(([, l]) => l.course === id)
      .map(([key]) => key),
    attempts = s.engineering.attempts.filter((a) => labs.includes(a.lab)),
    dimensions = [
      "concept",
      "spatial",
      "derivation",
      "numeric",
      "diagnosis",
      "transfer",
    ] as const;
  const result = dimensions.map((d) => ({
    dimension: d,
    verified: attempts.filter((a) => a.dimension === d && a.passed).length,
    needsReview: labs.some((l) => {
      const last = attempts
        .filter((a) => a.lab === l && a.dimension === d)
        .at(-1);
      return !!last && !last.passed;
    }),
  }));
  const spatialLabs: Record<number, string[]> = {
    1: ["coordinates"],
    3: ["handedness"],
    4: ["linear", "columns"],
    5: ["orthogonality"],
    8: ["pose"],
    9: ["frame-change"],
    10: ["rotation"],
    11: ["euler-order", "gimbal-lock"],
    12: ["quaternion"],
    13: ["quaternion"],
    14: [
      "translation",
      "homogeneous-coordinates",
      "homogeneous-transform",
      "homogeneous-row",
      "composition",
    ],
    33: ["slerp"],
  };
  const ids = spatialLabs[id] || [],
    records = [
      ...s.spatial.attempts,
      ...s.transforms.attempts,
      ...s.advanced.attempts,
    ].filter((a) => ids.includes(a.lab)),
    retention = ids.reduce(
      (n, lab) =>
        n +
        retrievalSchedule(
          s.retrieval,
          lab as Parameters<typeof retrievalSchedule>[1],
          now,
        ).delayedPasses,
      0,
    );
  const skill: Record<number, string> = {
      19: "fk",
      21: "ik",
      24: "jacobian",
      27: "singularity",
    },
    code = s.workshop.attempts.filter(
      (a) => a.skill === skill[id] && a.kind === "code" && a.passed,
    ).length;
  return {
    dimensions: result,
    spatialChecks: records.filter((a) => a.passed).length,
    retention,
    code,
    capstone: [24, 29].includes(id)
      ? s.capstone.attempts.filter((a) => a.passed).length
      : 0,
    unresolved:
      result.some((r) => r.needsReview) ||
      ids.some((l) => {
        const last = records.filter((a) => a.lab === l).at(-1);
        return !!last && !last.passed;
      }),
  };
}

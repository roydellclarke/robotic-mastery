import {
  mechanisms,
  labMechanism,
  serialKinematics,
  finiteColumn,
  differentialIK,
  singularSystem,
  forceMapping,
  engineeringIds,
} from "./engineering";
import { engineeringLessons } from "./engineering-lessons";
export const engineeringEvidenceKey = "academy-engineering-evidence-v1";
export type Dimension =
  "numeric" | "concept" | "derivation" | "diagnosis" | "transfer" | "spatial";
export type EngineeringAttempt = {
  lab: string;
  dimension: Dimension;
  at: number;
  seed: number;
  answer: number;
  expected: number;
  passed: boolean;
  questionVersion?: 2;
};
export type EngineeringBook = {
  version: 1;
  attempts: EngineeringAttempt[];
  notes: Record<string, string>;
  drafts: Record<string, string>;
};
export const emptyEngineeringBook = (): EngineeringBook => ({
  version: 1,
  attempts: [],
  notes: {},
  drafts: {},
});
/** Current checks are separate from retained first-edition evidence. */
export function engineeringReview(book: EngineeringBook, lab: string) {
  const dimensions: Dimension[] = [
    "concept",
    "spatial",
    "derivation",
    "numeric",
    "diagnosis",
    "transfer",
  ];
  return dimensions.map((dimension) => {
    const history = book.attempts.filter(
      (a) => a.lab === lab && a.dimension === dimension,
    );
    const current = history.filter((a) => a.questionVersion === 2);
    // Timestamp order also handles imported histories that are not append ordered.
    const latest = current.reduce<EngineeringAttempt | undefined>(
      (last, a) => (!last || a.at >= last.at ? a : last),
      undefined,
    );
    return {
      dimension,
      status: !latest
        ? "Not yet checked"
        : latest.passed
          ? "Latest case verified"
          : "Needs reconstruction",
      needsReview: !!latest && !latest.passed,
      verifiedCases: current.filter((a) => a.passed).length,
      legacyCases: history.length - current.length,
      latest,
    };
  });
}
export function engineeringTask(lab: string, seed: number) {
  const model = labMechanism(lab),
    q = [...mechanisms[model].home];
  q[0] = [0, Math.PI / 4, Math.PI / 2][seed % 3];
  const qd = q.map((_, i) => (i ? -0.25 : 0.5)),
    qdd = q.map(() => 0),
    m = serialKinematics(model, q, qd, qdd),
    k = 1 + (seed % 7) * 0.2;
  let prompt = "",
    expected = 0;
  if (lab === "prismatic") {
    q[0] = k;
    prompt = `The prismatic Z displacement is ${k.toFixed(1)} m with a fixed +X bracket. What is tool Z (m)?`;
    expected = serialKinematics(model, q).tip[2];
  } else if (lab === "j7") {
    q[0] = 0;
    q[1] = Math.PI / 2;
    const j = serialKinematics(model, q).jacobian.slice(0, 2),
      v = [-0.8 * k, 1.2 * k];
    prompt = `At q=[0,90°], L=[1.2,0.8] m, J=[[-0.8,-0.8],[1.2,0]]. Desired velocity is [${v[0].toFixed(2)},${v[1].toFixed(2)}] m/s. Find shoulder rate (rad/s).`;
    expected = differentialIK(j, v, "inverse", 0).rates![0];
  } else if (lab === "j8") {
    q[1] = seed % 2 ? Math.PI / 2 : 0;
    prompt = `Planar arm with q₁=0 and q₂=${seed % 2 ? 90 : 0}°. What is the rank of its 2×2 position Jacobian?`;
    expected = singularSystem(
      serialKinematics(model, q).jacobian.slice(0, 2),
    ).rank;
  } else if (lab === "j11") {
    q[0] = 0;
    q[1] = Math.PI / 2;
    prompt = `For J=[[-0.8,-0.8],[1.2,0]] and world force [${k.toFixed(1)},0] N, what is elbow torque from JᵀF (N·m)?`;
    expected = forceMapping(model, q, qd, [k, 0, 0]).torques[1];
  } else if (lab === "j4" || lab === "second-order") {
    q[0] = 0;
    prompt = `A 2 m link has q=0, q̇=${k.toFixed(1)} rad/s and q̈=0. What is X acceleration (m/s²)?`;
    expected = serialKinematics("revolute", q, [k], [0]).acceleration[0];
  } else if (lab === "j2" || lab === "derivative") {
    q[0] = Math.PI / 2;
    prompt = `For x=2 cos q at q=90°, what is the limiting X sensitivity dx/dq (m/rad)?`;
    expected = finiteColumn("revolute", q, 0, 0.001).analytic[0];
  } else if (lab === "j3" || lab === "chain") {
    prompt = `A 2 m link is at q=${(q[0] * 180) / Math.PI}°. The joint rate is zero. What is X velocity (m/s), even if the Jacobian is nonzero?`;
    expected = 0;
  } else if (lab === "j9") {
    q[0] = 0;
    q[1] = 0;
    q[2] = 0;
    prompt =
      "For the spatial yaw–pitch–pitch arm at all zero angles, what is the rank of the 3×3 position Jacobian?";
    expected = singularSystem(serialKinematics("serial3", q).jacobian).rank;
  } else if (lab === "j10") {
    prompt =
      "An ideal planar arm has fixed lengths 1.2 and 0.8 m. What is its maximum distance from the base (m), regardless of solver iterations?";
    expected = 2;
  } else {
    prompt = `For ${mechanisms[model].title}, use q=[${q.map((x, i) => (mechanisms[model].joints[i].kind === "P" ? x : +((x * 180) / Math.PI).toFixed(6))).join(", ")}] degrees${model === "rrp" ? " (last coordinate is metres)" : ""}, q̇=[${qd.join(", ")}] in each joint’s SI rate units. What is tool X velocity (m/s)? Offsets are those declared in this lab.`;
    expected = m.velocity[0];
  }
  return { prompt, expected, model, q, qd };
}
export function evidenceQuestion(
  lab: string,
  dimension: Dimension,
  seed: number,
) {
  if (dimension === "numeric" || dimension === "transfer")
    return {
      ...engineeringTask(lab, seed + (dimension === "transfer" ? 7 : 0)),
      options: undefined,
    };
  if (dimension === "concept")
    return {
      ...engineeringLessons[lab].check,
      expected: engineeringLessons[lab].check.correct,
    };
  if (dimension === "spatial")
    return {
      prompt:
        "At q=90° for a +Z revolute link, positive angular speed moves its tip in which direction?",
      options: ["World −X", "World +Y", "Along the link"],
      expected: 0,
    };
  if (dimension === "derivation")
    return {
      prompt:
        "Differentiate x=L₁cos q₁+L₂cos(q₁+q₂) with respect to q₂, holding q₁ fixed.",
      options: ["−L₂sin(q₁+q₂)", "−L₁sin q₁−L₂sin(q₁+q₂)", "L₂cos q₂"],
      expected: 0,
    };
  return {
    prompt:
      "A program rotates only the tool drawing but leaves all numerical matrices unchanged. What is the fault?",
    options: [
      "Rendered and mathematical state disagree",
      "The links need to stretch",
      "It proves the numerical result is correct",
    ],
    expected: 0,
  };
}
export function loadEngineeringBook(raw: string | null): EngineeringBook {
  const out = emptyEngineeringBook();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return out;
    if (Array.isArray(v.attempts))
      out.attempts = v.attempts.filter(
        (a: EngineeringAttempt) =>
          a &&
          engineeringIds.includes(a.lab) &&
          [
            "numeric",
            "concept",
            "derivation",
            "diagnosis",
            "transfer",
            "spatial",
          ].includes(a.dimension) &&
          Number.isFinite(a.at) &&
          a.at >= 0 &&
          Number.isSafeInteger(a.seed) &&
          a.seed >= 0 &&
          Number.isFinite(a.answer) &&
          Number.isFinite(a.expected) &&
          (a.questionVersion === undefined || a.questionVersion === 2) &&
          typeof a.passed === "boolean" &&
          Math.abs(
            (a.questionVersion === 2 ? evidenceQuestionV2 : evidenceQuestion)(
              a.lab,
              a.dimension,
              a.seed,
            ).expected - a.expected,
          ) < 1e-8 &&
          a.passed === Math.abs(a.answer - a.expected) < 0.005,
      );
    for (const id of engineeringIds) {
      if (typeof v.notes?.[id] === "string")
        out.notes[id] = v.notes[id].slice(0, 20000);
      if (typeof v.drafts?.[id] === "string")
        out.drafts[id] = v.drafts[id].slice(0, 16000);
    }
  } catch {}
  return out;
}
/** Versioned topic-specific checks preserve the first edition's saved evidence. */
export function evidenceQuestionV2(
  lab: string,
  dimension: Dimension,
  seed: number,
): { prompt: string; options?: string[]; expected: number } {
  if (dimension === "numeric" || dimension === "transfer")
    return evidenceQuestion(lab, dimension, seed);
  let prompt = "",
    options: string[] = [],
    expected = 0;
  if (dimension === "concept") {
    const q = engineeringLessons[lab].check;
    prompt = q.prompt;
    options = [...q.options];
    expected = q.correct;
  } else if (dimension === "diagnosis") {
    prompt = `A learner claims: “${engineeringLessons[lab].mistake}” Which experiment best exposes the missing relationship?`;
    options = [
      engineeringLessons[lab].repair,
      "Change the camera and assume the equations are repaired.",
      "Keep the same numerical state but relabel the result as a different physical quantity.",
    ];
  } else if (dimension === "spatial") {
    const model = labMechanism(lab),
      q = [...mechanisms[model].home],
      rates = q.map(() => 0);
    q[0] = seed % 2 ? Math.PI / 2 : 0;
    rates[0] = seed % 3 === 2 ? -0.5 : 0.5;
    const velocity = serialKinematics(model, q, rates).velocity,
      axis = velocity.reduce(
        (best, x, i) => (Math.abs(x) > Math.abs(velocity[best]) ? i : best),
        0,
      ),
      positive = velocity[axis] >= 0;
    prompt = `For ${mechanisms[model].title}, q=[${q.map((x, i) => (mechanisms[model].joints[i].kind === "P" ? x : ((x * 180) / Math.PI).toFixed(2))).join(", ")}] (revolute degrees, prismatic metres), only joint 1 moves at ${rates[0]} in its SI rate units. What is the sign of the largest-magnitude world velocity component, ${["X", "Y", "Z"][axis]}?`;
    options = ["Positive", "Negative", "Every velocity component is zero"];
    expected = positive ? 0 : 1;
  } else {
    const choices: Record<string, [string, string]> = {
      prismatic: [
        "Differentiate p=r+d z with respect to prismatic displacement d. What is ∂p/∂d?",
        "z, with units m/m",
      ],
      rrp: [
        "How do you combine mixed RRP Jacobian columns into tool velocity?",
        "Multiply each column by its matching rad/s or m/s rate, then add world velocity vectors",
      ],
      derivative: [
        "What limiting quotient defines dx/dq?",
        "lim h→0 [x(q+h)−x(q)]/h with h in radians",
      ],
      partial: [
        "Differentiate x=L₁cos q₁+L₂cos(q₁+q₂) with respect to q₂, holding q₁ fixed.",
        "−L₂sin(q₁+q₂)",
      ],
      chain: [
        "Which chain rule converts angle sensitivity into X velocity?",
        "dx/dt=(∂x/∂q)(dq/dt)",
      ],
      "second-order": [
        "Differentiate v=J(q)q̇ with respect to time.",
        "a=Jq̈+J̇q̇",
      ],
      j4: [
        "Which term remains in circular-motion acceleration when q̈=0 and q̇≠0?",
        "J̇q̇, including the centripetal term",
      ],
      j5: ["What is J₁₂ for a planar two-link arm?", "−L₂sin(q₁+q₂)"],
      j6: [
        "How do two Jacobian columns produce actual tool velocity?",
        "v=column₁ q̇₁+column₂ q̇₂",
      ],
      j7: [
        "Which formula is damped least-squares differential IK?",
        "q̇=Jᵀ(JJᵀ+λ²I)⁻¹v*",
      ],
      j8: [
        "What is the determinant of the planar 2R position Jacobian?",
        "L₁L₂sin q₂",
      ],
      j9: [
        "Which matrix determines the squared output semiaxis lengths of the unit-rate ellipsoid?",
        "JJᵀ",
      ],
      j10: [
        "What validates a proposed nonlinear IK step?",
        "Recompute forward kinematics and accept only a tested step that reduces actual target error",
      ],
      j11: ["Which equality derives the force map?", "Fᵀδp=FᵀJδq=(JᵀF)ᵀδq"],
      "six-axis": [
        "What are the geometric Jacobian column blocks for a revolute axis z through o?",
        "Position z×(p−o), angular z",
      ],
      serial3: [
        "How is a carried local joint axis a expressed in the world frame?",
        "Multiply a by the accumulated predecessor rotation",
      ],
    };
    const c = choices[lab] || [
      "What is the position sensitivity of a point p to a revolute unit axis z through origin o?",
      "z×(p−o), independent of actual joint rate",
    ];
    prompt = c[0];
    options = [
      c[1],
      "Replace the derivative with the current position vector.",
      "Multiply by time without defining a joint time law.",
    ];
  }
  const shift = seed % options.length;
  return {
    prompt,
    options: [...options.slice(shift), ...options.slice(0, shift)],
    expected: (expected - shift + options.length) % options.length,
  };
}

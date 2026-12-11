import { fk, jacobian, type RobotState } from "./math";
export const skills = ["fk", "ik", "jacobian", "singularity"] as const;
export type Skill = (typeof skills)[number];
export type Attempt = {
  skill: Skill;
  kind: "derivation" | "transfer" | "retrieval" | "repair" | "code";
  passed: boolean;
  at: number;
  note: string;
};
export type Review = { skill: Skill; streak: number; due: number };
export type Portfolio = {
  attempts: Attempt[];
  reviews: Review[];
  explanations: Partial<Record<Skill, string>>;
  drafts: Partial<Record<Skill, string>>;
};
export const storageKey = "academy-mastery-v1";
export const emptyPortfolio = (): Portfolio => ({
  attempts: [],
  reviews: skills.map((skill) => ({ skill, streak: 0, due: 0 })),
  explanations: {},
  drafts: {},
});
export function record(p: Portfolio, a: Attempt): Portfolio {
  const intervals = [1, 3, 7, 14, 30];
  const schedules =
    a.kind === "retrieval" ||
    (a.kind === "transfer" &&
      !p.attempts.some(
        (x) => x.skill === a.skill && x.kind === "transfer" && x.passed,
      ));
  return {
    ...p,
    attempts: [...p.attempts, a].slice(-1000),
    reviews: p.reviews.map((r) =>
      r.skill !== a.skill ||
      !schedules ||
      (a.passed && a.kind === "retrieval" && a.at < r.due)
        ? r
        : {
            ...r,
            streak: a.passed ? Math.min(5, r.streak + 1) : 0,
            due:
              a.at +
              86400000 * (a.passed ? intervals[Math.min(r.streak, 4)] : 1),
          },
    ),
  };
}
export function evidence(p: Portfolio, skill: Skill) {
  const a = p.attempts.filter((a) => a.skill === skill);
  const transfer = a.some((a) => a.kind === "transfer" && a.passed);
  const first = a.find((a) => a.passed);
  const retained =
    !!first &&
    a.some(
      (a) => a.kind === "retrieval" && a.passed && a.at - first.at >= 86400000,
    );
  return {
    transfer,
    retained,
    code: a.some((a) => a.kind === "code" && a.passed),
    derivation: a.some((a) => a.kind === "derivation" && a.passed),
    repair: a.some((a) => a.kind === "repair" && a.passed),
    explanation: !!p.explanations[skill]?.trim(),
    label:
      transfer && retained
        ? "Transfer + delayed recall demonstrated"
        : transfer
          ? "Transfer demonstrated · retention pending"
          : "Practice in progress",
  };
}
export function spectrum(s: RobotState) {
  const j = jacobian(s);
  const a = j[0][0] ** 2 + j[0][1] ** 2,
    b = j[0][0] * j[1][0] + j[0][1] * j[1][1],
    d = j[1][0] ** 2 + j[1][1] ** 2;
  const det = s.l1 * s.l2 * Math.sin(s.q2),
    hi = Math.sqrt(Math.max(0, (a + d + Math.hypot(a - d, 2 * b)) / 2));
  const lo = hi ? Math.abs(det) / hi : 0;
  return {
    hi,
    lo,
    det,
    rank: lo < 1e-8 ? 1 : 2,
    condition: lo < 1e-8 ? Infinity : hi / lo,
  };
}
export function velocity(s: RobotState, rates: [number, number]) {
  const j = jacobian(s);
  return j.map((row) => row[0] * rates[0] + row[1] * rates[1]);
}
export function question(skill: Skill, seed: number) {
  const s = {
    q1: 0.2 + (seed % 11) * 0.09,
    q2: 0.45 + (seed % 7) * 0.13,
    l1: 0.8 + (seed % 5) * 0.17,
    l2: 0.6 + (seed % 3) * 0.19,
  };
  const p = fk(s).tip,
    j = jacobian(s);
  if (skill === "fk")
    return {
      prompt: `For l₁=${s.l1.toFixed(2)} m, l₂=${s.l2.toFixed(2)} m, q₁=${s.q1.toFixed(2)} rad, q₂=${s.q2.toFixed(2)} rad, calculate tool x (m).`,
      answer: p[0],
      tolerance: 0.005,
    };
  if (skill === "ik")
    return {
      prompt: `For l₁=${s.l1.toFixed(2)} m, l₂=${s.l2.toFixed(2)} m and target (${p[0].toFixed(6)}, ${p[1].toFixed(6)}) m, calculate positive-elbow q₂ (rad).`,
      answer: s.q2,
      tolerance: 0.005,
    };
  if (skill === "jacobian")
    return {
      prompt: `For l₁=${s.l1.toFixed(2)} m, l₂=${s.l2.toFixed(2)} m, q₁=${s.q1.toFixed(2)} rad, q₂=${s.q2.toFixed(2)} rad, calculate ∂x/∂q₂ (m/rad).`,
      answer: j[0][1],
      tolerance: 0.005,
    };
  return {
    prompt: `For l₁=${s.l1.toFixed(2)} m, l₂=${s.l2.toFixed(2)} m and q₂=${s.q2.toFixed(2)} rad, calculate det J (m²/rad²).`,
    answer: spectrum(s).det,
    tolerance: 0.005,
  };
}
export const teaching: Record<
  Skill,
  {
    title: string;
    concept: string;
    steps: string[];
    worked: string;
    choices: string[];
    correct: number;
    diagnosis: string;
    repair: string;
  }
> = {
  fk: {
    title: "Forward kinematics",
    concept:
      "A joint encoder measures a relative rotation. Link one points at q₁ in the world; link two inherits q₁ before applying q₂. Resolve each link into world X and Y, then add displacements head to tail.",
    steps: [
      "x₁ = l₁ cos(q₁), y₁ = l₁ sin(q₁)",
      "θ₂,world = q₁ + q₂",
      "x = l₁ cos(q₁) + l₂ cos(q₁+q₂); y = l₁ sin(q₁) + l₂ sin(q₁+q₂)",
    ],
    worked:
      "With two 1 m links, q₁=π/2 and q₂=−π/2: elbow=(0,1), second displacement=(1,0), tool=(1,1) m. Using q₂ alone would put the tool at (0,0): a frame error, not rounding.",
    choices: ["q₂", "q₁ + q₂", "q₁ − q₂"],
    correct: 1,
    diagnosis: "Relative angle treated as world angle",
    repair:
      "Replace cos(q₂), sin(q₂) for the second link with cos(q₁+q₂), sin(q₁+q₂).",
  },
  ik: {
    title: "Inverse kinematics",
    concept:
      "A target specifies tool position, not a unique posture. Use the triangle formed by the base, elbow and tool. Reachability comes before taking acos; atan2 preserves the target quadrant.",
    steps: [
      "r² = x²+y²; require |l₁−l₂| ≤ r ≤ l₁+l₂",
      "c₂ = (r²−l₁²−l₂²)/(2l₁l₂); q₂ = ±acos(c₂)",
      "q₁ = atan2(y,x) − atan2(l₂ sin(q₂), l₁+l₂ cos(q₂))",
    ],
    worked:
      "For unit links and target (1,1), c₂=0. The branches are (0,π/2) and (π/2,−π/2). Both give the same tool position. At the workspace boundary branches merge; at the origin with equal links, infinitely many shoulder angles are possible.",
    choices: [
      "Clamp every target into the workspace",
      "Check reachability, then compute both branches",
      "Always return the positive branch",
    ],
    correct: 1,
    diagnosis: "Unreachable target silently clamped",
    repair:
      "Reject r outside the annulus before clamping floating-point roundoff in c₂.",
  },
  jacobian: {
    title: "Jacobian and velocity",
    concept:
      "Differentiate the forward equations with respect to each joint separately. A Jacobian column is the instantaneous tool velocity produced by one joint at unit speed while holding the other fixed. It predicts a local velocity, not a finite displacement.",
    steps: [
      "∂x/∂q₁ = −l₁ sin(q₁) − l₂ sin(q₁+q₂)",
      "∂x/∂q₂ = −l₂ sin(q₁+q₂)",
      "J = [[∂x/∂q₁, ∂x/∂q₂], [l₁ cos(q₁)+l₂ cos(q₁+q₂), l₂ cos(q₁+q₂)]]; v = J q̇",
    ],
    worked:
      "At q₁=q₂=0 with unit links, J=[[0,0],[2,1]]. With rates (0.5,−0.2) rad/s, v=(0,0.8) m/s. A small finite difference approaches this result as Δt shrinks; a long step follows curved motion.",
    choices: ["−l₂ sin(q₁+q₂)", "−l₁ sin(q₁)", "l₂ cos(q₁+q₂)"],
    correct: 0,
    diagnosis: "Used cosine instead of derivative of cosine",
    repair: "Differentiate cos(θ) as −sin(θ), including the chain rule.",
  },
  singularity: {
    title: "Singularity diagnosis",
    concept:
      "A position singularity occurs when Jacobian columns lose independence. The robot loses one instantaneous tool velocity direction. This is a physical property of the selected task map; it differs from an Euler-angle representation singularity.",
    steps: [
      "det J = l₁ l₂ sin(q₂)",
      "For positive links, q₂ = 0 or ±π makes det J zero and rank one",
      "Singular values are velocity-ellipse radii: σmin→0 signals loss of direction; κ=σmax/σmin grows near the singularity",
    ],
    worked:
      "At q₁=q₂=0, both Jacobian columns point along Y. No joint rates generate instantaneous X velocity. The tool can still move inward through a finite bend, so “cannot move at all” is incorrect. Near a straight arm, inverse velocity commands may require very large joint rates.",
    choices: [
      "The robot cannot move at all",
      "One Cartesian velocity direction is lost",
      "The number of joints changes",
    ],
    correct: 1,
    diagnosis: "Confused zero determinant with zero motion",
    repair:
      "Inspect the column span: at a straight arm Y velocity remains possible, while instantaneous X velocity is lost.",
  },
};

/** Recover valid records without letting an edited or stale browser value break the app. */
export function loadPortfolio(raw: string | null): Portfolio {
  const p = emptyPortfolio();
  if (!raw) return p;
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== "object") return p;
    if (Array.isArray(v.attempts))
      p.attempts = v.attempts
        .filter(
          (a: Attempt) =>
            a &&
            skills.includes(a.skill) &&
            ["derivation", "transfer", "retrieval", "repair", "code"].includes(
              a.kind,
            ) &&
            typeof a.passed === "boolean" &&
            Number.isFinite(a.at) &&
            a.at >= 0 &&
            typeof a.note === "string",
        )
        .slice(-1000);
    if (Array.isArray(v.reviews))
      p.reviews = p.reviews.map((r) => {
        const x = v.reviews.find(
          (x: Review) =>
            x &&
            x.skill === r.skill &&
            Number.isFinite(x.due) &&
            x.due >= 0 &&
            Number.isInteger(x.streak) &&
            x.streak >= 0 &&
            x.streak <= 5,
        );
        return x ? { skill: r.skill, due: x.due, streak: x.streak } : r;
      });
    for (const k of skills) {
      if (typeof v.drafts?.[k] === "string")
        p.drafts[k] = v.drafts[k].slice(0, 16000);
      if (typeof v.explanations?.[k] === "string")
        p.explanations[k] = v.explanations[k].slice(0, 20000);
    }
  } catch {}
  return p;
}

import { planningIds, type PlanningLab } from "./planning-lessons";
import { dhChain, workspace, initialWorkspace } from "./planning";
import { productOfExponentials } from "./planning";
export const planningKey = "academy-planning-v1";
export type PlanningAttempt = {
  lab: PlanningLab;
  seed: number;
  at: number;
  answer: number;
  expected: number;
  passed: boolean;
};
export type PlanningBook = {
  version: 1;
  attempts: PlanningAttempt[];
  notes: Partial<Record<PlanningLab, string>>;
  drafts: Partial<Record<PlanningLab, string>>;
};
export const emptyPlanning = (): PlanningBook => ({
  version: 1,
  attempts: [],
  notes: {},
  drafts: {},
});
export function planningCase(lab: PlanningLab, seed: number) {
  const k = 0.6 + (seed % 9) * 0.2;
  if (lab === "dh") {
    const convention = seed % 2 ? "modified" : "standard";
    return {
      prompt: `One ${convention} DH row has a=${k.toFixed(1)} m, d=0.4 m, alpha=theta_offset=0 and revolute q=90 degrees. Find tool Y (m).`,
      expected: dhChain(
        [{ a: k, d: 0.4, alpha: 0, theta: 0, kind: "R" }],
        [Math.PI / 2],
        convention,
      ).tip[1],
      reasoning:
        convention === "standard"
          ? `Rz carries the local +X shift toward world +Y, giving Y=${k.toFixed(1)} m.`
          : "Tx occurs before Rz, so the translated origin stays on world X and Y=0 m.",
    };
  }
  if (lab === "poe") {
    const q = [k, Math.PI / 2];
    return {
      prompt: `For the 1.2 m + 0.8 m planar arm with home M translation [2,0,0] m and space axes +Z through [0,0,0] and [1.2,0,0] m, q=[${k.toFixed(1)},pi/2] rad. Find tool X using space POE (m).`,
      expected: productOfExponentials("planar2", q).matrix[0][3],
      reasoning: `Apply the elbow rotation about its off-origin axis, then the shoulder rotation: X=1.2 cos(${k.toFixed(1)})-0.8 sin(${k.toFixed(1)}) m.`,
    };
  }
  if (lab === "workspace") {
    const phi = seed % 2 ? Math.PI : 0;
    const s = { ...initialWorkspace(), x: k, y: 0, phi };
    return {
      prompt: `A planar 3R arm has lengths [1.2,0.8,0.3] m, target [${k.toFixed(1)},0] m and tool direction ${seed % 2 ? 180 : 0} degrees. Find the WRIST distance from the base (m).`,
      expected: workspace(s).r,
      reasoning: `Subtract the signed tool offset: wrist X=${k.toFixed(1)}-${seed % 2 ? "(-0.3)" : "0.3"} m. Distance is the nonnegative absolute value, not signed X.`,
    };
  }
  const duration = 2 + (seed % 7),
    delta = k;
  return {
    prompt: `A joint moves by ${delta.toFixed(1)} rad using quintic timing over T=${duration} s. At t=T/2, ds/du=1.875. Find joint rate (rad/s).`,
    expected: (delta * 1.875) / duration,
    reasoning: `u=t/T introduces du/dt=1/T. Rate = delta_q (ds/du)/T = ${delta.toFixed(1)}*1.875/${duration} rad/s. The derivative with respect to u alone is not a per-second rate.`,
  };
}
export function loadPlanning(raw: string | null): PlanningBook {
  const b = emptyPlanning();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return b;
    if (Array.isArray(v.attempts))
      b.attempts = v.attempts.filter((a: PlanningAttempt) => {
        if (
          !a ||
          !planningIds.includes(a.lab) ||
          !Number.isSafeInteger(a.seed) ||
          a.seed < 0 ||
          !Number.isFinite(a.at) ||
          a.at < 0 ||
          !Number.isFinite(a.answer) ||
          !Number.isFinite(a.expected)
        )
          return false;
        const expected = planningCase(a.lab, a.seed).expected;
        return (
          Math.abs(a.expected - expected) < 1e-9 &&
          a.passed === Math.abs(a.answer - expected) < 0.005
        );
      });
    for (const lab of planningIds)
      for (const key of ["notes", "drafts"] as const)
        if (typeof v[key]?.[lab] === "string")
          b[key][lab] = v[key][lab].slice(0, 16000);
  } catch {
    /* Invalid records cannot confer evidence. */
  }
  return b;
}

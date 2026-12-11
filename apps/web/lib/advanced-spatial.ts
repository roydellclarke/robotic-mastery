import {
  add3,
  sub3,
  mul3,
  dot3,
  norm3,
  determinant3,
  type Vec3,
  type Mat3,
} from "./spatial";
import { identity3, multiply3, matrixResidual } from "./transforms";
import {
  eulerSequence,
  axisRotation,
  quaternionFromAxis,
  quaternionNorm,
  quaternionMatrix,
  matrixQuaternion,
  quaternionAxisAngle,
  quaternionDistance,
  slerp,
  nlerp,
  interpolationRates,
  gimbalAxes,
  multiplyRect,
  type Quat,
  type EulerOrder,
} from "./rotations";
export const advancedIds = [
  "euler-order",
  "gimbal-lock",
  "quaternion",
  "slerp",
  "homogeneous-coordinates",
  "homogeneous-transform",
  "homogeneous-row",
  "composition",
] as const;
export type AdvancedLab = (typeof advancedIds)[number];
export type AdvancedState = {
  angles: Vec3;
  angles2: Vec3;
  translation: Vec3;
  translation2: Vec3;
  point: Vec3;
  order: EulerOrder;
  convention: "extrinsic" | "intrinsic";
  source: "euler" | "axis-angle" | "quaternion";
  q: Quat;
  end: Quat;
  axis: Vec3;
  angle: number;
  w: 0 | 1;
  bottomRow: boolean;
  robot: boolean;
  lengths: [number, number];
};
export const initialAdvanced = (): AdvancedState => ({
  angles: [0, 0, 0],
  angles2: [0, 0, 0],
  translation: [1, 0, 0],
  translation2: [1, 0, 0],
  point: [1, 0.5, 0.25],
  order: "XYZ",
  convention: "extrinsic",
  source: "euler",
  q: [0, 0, 0, 1],
  end: [0, 0, Math.sin(Math.PI / 3), Math.cos(Math.PI / 3)],
  axis: [0, 0, 1],
  angle: Math.PI / 2,
  w: 1,
  bottomRow: true,
  robot: false,
  lengths: [1.2, 0.8],
});
export function homogeneous(r: Mat3, t: Vec3) {
  return r.map((row, i) => [...row, t[i]]).concat([[0, 0, 0, 1]]);
}
export function sampleAdvanced(lab: AdvancedLab, s: AdvancedState, u: number) {
  const out = structuredClone(s);
  if (lab === "gimbal-lock")
    out.angles[1] = s.angles[1] + (Math.PI / 2 - s.angles[1]) * u;
  else if (
    ["homogeneous-coordinates", "composition", "homogeneous-row"].includes(lab)
  )
    out.angles[2] = Math.atan2(
      Math.sin(s.angles[2] + (u * Math.PI) / 2),
      Math.cos(s.angles[2] + (u * Math.PI) / 2),
    );
  return out;
}
export function evaluateAdvanced(
  lab: AdvancedLab,
  s: AdvancedState,
  u: number,
) {
  const sequence = eulerSequence(
      s.angles,
      s.order,
      s.convention,
      lab === "euler-order" ? u : 1,
    ),
    standard = eulerSequence(s.angles, "XYZ", "extrinsic").rotation;
  let rotation: Mat3 | null =
      lab === "euler-order" ? sequence.rotation : standard,
    translation = (
      [
        "homogeneous-coordinates",
        "homogeneous-transform",
        "composition",
      ].includes(lab)
        ? [...s.translation]
        : [0, 0, 0]
    ) as Vec3,
    quaternion: Quat | null = null,
    startQuaternion: Quat | null = null,
    error = "";
  let rates: { slerp: number; nlerp: number; flipped: boolean } | null = null,
    comparison: Mat3 | null = null,
    rawNorm = quaternionNorm(s.q),
    endNorm = quaternionNorm(s.end);
  if (lab === "gimbal-lock") rotation = standard;
  if (lab === "quaternion" || lab === "slerp") {
    try {
      const start =
        s.source === "euler"
          ? matrixQuaternion(standard)
          : s.source === "axis-angle"
            ? quaternionFromAxis(s.axis, s.angle)
            : s.q;
      startQuaternion = start;
      rawNorm = quaternionNorm(start);
      if (Math.abs(rawNorm - 1) > 1e-6 || Math.abs(endNorm - 1) > 1e-6)
        throw new RangeError(
          "Normalize both quaternion inputs explicitly before applying an orientation.",
        );
      quaternion = slerp(start, s.end, u);
      rotation = quaternionMatrix(quaternion);
      comparison = quaternionMatrix(nlerp(start, s.end, u));
      rates = interpolationRates(start, s.end, u);
    } catch (e) {
      rotation = null;
      error = e instanceof Error ? e.message : "Invalid orientation";
    }
  }
  if (lab === "homogeneous-transform") {
    const qTarget = matrixQuaternion(standard);
    quaternion = slerp([0, 0, 0, 1], qTarget, u);
    rotation = quaternionMatrix(quaternion);
    translation = s.translation.map((x) => x * u) as Vec3;
  }
  const gimbal = gimbalAxes(...s.angles);
  const r = rotation || identity3(),
    matrix = homogeneous(r, translation),
    point = rotation
      ? add3(mul3(r, s.point), translation.map((x) => x * s.w) as Vec3)
      : null;
  let r2 = eulerSequence(s.angles2, "XYZ", "extrinsic").rotation,
    p1 = [...translation] as Vec3,
    p12 = [...s.translation2] as Vec3,
    r1 = r;
  if (lab === "composition" && s.robot) {
    r1 = axisRotation("Z", s.angles[2]);
    r2 = axisRotation("Z", s.angles2[2]);
    p1 = mul3(r1, [s.lengths[0], 0, 0]);
    p12 = mul3(r2, [s.lengths[1], 0, 0]);
  }
  const combinedR = multiply3(r1, r2),
    combinedP = add3(p1, mul3(r1, p12)),
    t01 = homogeneous(r1, p1),
    t12 = homogeneous(r2, p12),
    t02 = homogeneous(combinedR, combinedP);
  const c = Math.cos(s.angles[2]),
    sin = Math.sin(s.angles[2]),
    c2 = Math.cos(s.angles2[2]),
    sin2 = Math.sin(s.angles2[2]);
  const rowFirst = [
      [c, -sin, s.translation[0]],
      [sin, c, s.translation[1]],
    ],
    rowSecond = [
      [c2, -sin2, s.translation2[0]],
      [sin2, c2, s.translation2[1]],
    ];
  const first = s.bottomRow ? [...rowFirst, [0, 0, 1]] : rowFirst,
    second = s.bottomRow ? [...rowSecond, [0, 0, 1]] : rowSecond,
    input2d = [[s.point[0]], [s.point[1]], [1]],
    single = multiplyRect(first, input2d),
    canChain = first[0].length === second.length,
    chain = canChain ? multiplyRect(first, second) : null,
    chainedPoint = chain ? multiplyRect(chain, input2d) : null;
  const axisAngle = quaternion
    ? quaternionAxisAngle(quaternion)
    : rotation
      ? quaternionAxisAngle(matrixQuaternion(rotation))
      : null;
  return {
    rotation,
    translation,
    matrix,
    point,
    quaternion,
    startQuaternion,
    angleTravelled:
      startQuaternion && quaternion
        ? quaternionDistance(startQuaternion, quaternion)
        : null,
    nlerpTravelled:
      startQuaternion && quaternion
        ? quaternionDistance(startQuaternion, nlerp(startQuaternion, s.end, u))
        : null,
    totalAngle:
      startQuaternion && quaternion
        ? quaternionDistance(startQuaternion, s.end)
        : null,
    rawNorm,
    endNorm,
    error,
    comparison,
    rates,
    axisAngle,
    sequence,
    planned: eulerSequence(s.angles, s.order, s.convention, 1),
    gimbal,
    det: rotation ? determinant3(rotation) : null,
    signEquivalence: quaternion
      ? matrixResidual(
          quaternionMatrix(quaternion),
          quaternionMatrix(quaternion.map((x) => -x) as Quat),
        )
      : null,
    r1,
    r2,
    p1,
    p12,
    combinedR,
    combinedP,
    t01,
    t12,
    t02,
    naiveTranslation: add3(p1, p12),
    compositionPoint: add3(mul3(combinedR, s.point), combinedP),
    row: { first, second, single, canChain, chain, chainedPoint },
    origin: translation,
  };
}
export function validAdvancedState(value: unknown): value is AdvancedState {
  if (!value || typeof value !== "object") return false;
  const s = value as AdvancedState,
    v = (a: unknown, n: number) =>
      Array.isArray(a) && a.length === n && a.every(Number.isFinite);
  return (
    [s.angles, s.angles2, s.translation, s.translation2, s.point, s.axis].every(
      (x) => v(x, 3),
    ) &&
    v(s.q, 4) &&
    v(s.end, 4) &&
    v(s.lengths, 2) &&
    s.lengths.every((x) => x > 0) &&
    Number.isFinite(s.angle) &&
    ["XYZ", "XZY", "YXZ", "YZX", "ZXY", "ZYX"].includes(s.order) &&
    ["extrinsic", "intrinsic"].includes(s.convention) &&
    ["euler", "axis-angle", "quaternion"].includes(s.source) &&
    [0, 1].includes(s.w) &&
    typeof s.bottomRow === "boolean" &&
    typeof s.robot === "boolean"
  );
}
export const advancedStorageKey = "academy-advanced-spatial-v1";
export type AdvancedAttempt = {
  lab: AdvancedLab;
  at: number;
  kind: "prediction" | "transfer" | "diagnosis" | "retrieval";
  passed: boolean;
  answer: number;
  expected: number;
  state: AdvancedState;
  progress: number;
  misconception?: string;
};
export type AdvancedNotebook = {
  version: 1;
  attempts: AdvancedAttempt[];
  notes: Partial<Record<AdvancedLab, string>>;
  drafts: Partial<Record<AdvancedLab, string>>;
};
export const emptyAdvancedNotebook = (): AdvancedNotebook => ({
  version: 1,
  attempts: [],
  notes: {},
  drafts: {},
});
export function loadAdvancedNotebook(raw: string | null): AdvancedNotebook {
  const out = emptyAdvancedNotebook();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return out;
    if (Array.isArray(v.attempts))
      out.attempts = v.attempts.filter(
        (a: AdvancedAttempt) =>
          a &&
          advancedIds.includes(a.lab) &&
          ["prediction", "transfer", "diagnosis", "retrieval"].includes(
            a.kind,
          ) &&
          Number.isFinite(a.at) &&
          typeof a.passed === "boolean" &&
          Number.isFinite(a.answer) &&
          Number.isFinite(a.expected) &&
          Number.isFinite(a.progress) &&
          a.progress >= 0 &&
          a.progress <= 1 &&
          validAdvancedState(a.state),
      );
    for (const id of advancedIds) {
      if (typeof v.notes?.[id] === "string")
        out.notes[id] = v.notes[id].slice(0, 20000);
      if (typeof v.drafts?.[id] === "string")
        out.drafts[id] = v.drafts[id].slice(0, 16000);
    }
  } catch {}
  return out;
}
export function advancedChallenge(lab: AdvancedLab, seed: number) {
  const state = initialAdvanced(),
    x = 1 + (seed % 7) * 0.2;
  let prompt = "",
    expected = 0,
    progress = 1;
  if (lab === "euler-order") {
    state.angles = [Math.PI / 2, Math.PI / 2, 0];
    state.point = [0, x, 0];
    state.order = seed % 2 ? "YXZ" : "XYZ";
    prompt = `Apply fixed-world ${state.order[0]} +90°, then ${state.order[1]} +90° to [0,${x.toFixed(1)},0]. What is output X?`;
    expected = mul3(evaluateAdvanced(lab, state, 1).rotation!, state.point)[0];
  } else if (lab === "gimbal-lock") {
    state.angles[1] =
      seed % 3 === 1 ? 0 : seed % 3 === 2 ? -Math.PI / 2 : Math.PI / 2;
    progress = 0;
    prompt = `At ZYX pitch ${Math.round((state.angles[1] * 180) / Math.PI)}°, what is the rank of the Euler angular-rate map? Distinguish this from the body's three physical rotational degrees of freedom.`;
    expected = evaluateAdvanced(lab, state, progress).gimbal.rank;
  } else if (lab === "quaternion") {
    state.source = "quaternion";
    state.q = [0, 0, Math.SQRT1_2, Math.SQRT1_2];
    state.point = [x, 0, 0];
    progress = 0;
    prompt = `A unit xyzw quaternion [0,0,√0.5,√0.5] rotates [${x.toFixed(1)},0,0] m. What is output Y (m)?`;
    expected = mul3(evaluateAdvanced(lab, state, 0).rotation!, state.point)[1];
  } else if (lab === "slerp") {
    progress = [0.25, 0.5, 0.75][seed % 3];
    const degrees = [120, 60, 90, 150][seed % 4];
    state.end = quaternionFromAxis([0, 0, 1], (degrees * Math.PI) / 180);
    prompt = `SLERP from identity to a ${degrees}° Z orientation at u=${progress}: what is the orientation angle in degrees?`;
    expected =
      (evaluateAdvanced(lab, state, progress).axisAngle!.angle * 180) / Math.PI;
  } else if (lab === "homogeneous-coordinates") {
    state.translation = [x, 0, 0];
    state.point = [0, 1, 0];
    state.w = seed % 2 ? 1 : 0;
    progress = 0;
    prompt = `Translate by [${x.toFixed(1)},0,0] m with no rotation. What is output X for ${state.w ? "point" : "direction"} [0,1,0,w=${state.w}]?`;
    expected = evaluateAdvanced(lab, state, progress).point![0];
  } else if (lab === "homogeneous-transform") {
    state.angles[2] = Math.PI / 2;
    state.translation = [x, 0, 0];
    state.point = [1, 0, 0];
    prompt = `Apply a +90° Z rotation and translation [${x.toFixed(1)},0,0] m to point [1,0,0,1]. What is output X?`;
    expected = evaluateAdvanced(lab, state, 1).point![0];
  } else if (lab === "homogeneous-row") {
    state.bottomRow = seed % 2 === 1;
    prompt = `A ${state.bottomRow ? "3×3 homogeneous" : "2×3 augmented"} transform multiplies a 3×1 homogeneous point. How many output rows remain?`;
    expected = evaluateAdvanced(lab, state, 0).row.single.length;
  } else {
    state.angles[2] = Math.PI / 2;
    state.translation2 = [x, 0, 0];
    prompt = `T01 has +90° yaw and origin [1,0,0] m. T12 translates [${x.toFixed(1)},0,0] in frame 1. What is the frame-2 world Y coordinate?`;
    expected = evaluateAdvanced(lab, state, 0).combinedP[1];
    progress = 0;
  }
  return { state, prompt, expected, progress };
}

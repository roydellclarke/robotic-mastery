import {
  add3,
  sub3,
  mul3,
  column3,
  cross3,
  determinant3,
  dot3,
  norm3,
  transpose3,
  spatialRotation,
  type Vec3,
  type Mat3,
} from "./spatial";
export const transformIds = [
  "linear",
  "rotation",
  "translation",
  "scaling",
  "shear",
  "reflection",
  "columns",
  "orthogonality",
] as const;
export type TransformLab = (typeof transformIds)[number];
export const identity3 = (): Mat3 => [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
export const multiply3 = (a: Mat3, b: Mat3): Mat3 =>
  a.map((row) => [0, 1, 2].map((j) => dot3(row as Vec3, column3(b, j))));
export function inverse3(a: Mat3): Mat3 | null {
  const d = determinant3(a);
  if (Math.abs(d) < 1e-10) return null;
  const [x, y, z] = [0, 1, 2].map((i) => column3(a, i));
  return [cross3(y, z), cross3(z, x), cross3(x, y)].map((row) =>
    row.map((v) => v / d),
  );
}
export function vectorAngle(a: Vec3, b: Vec3): number | null {
  const n = norm3(a) * norm3(b);
  return n < 1e-12
    ? null
    : Math.acos(Math.max(-1, Math.min(1, dot3(a, b) / n)));
}
export const matrixResidual = (a: Mat3, b: Mat3) =>
  Math.hypot(...a.flatMap((row, i) => row.map((x, j) => x - b[i][j])));
export type TransformState = {
  matrix: Mat3;
  translation: Vec3;
  scale: Vec3;
  shear: Vec3;
  roll: number;
  pitch: number;
  yaw: number;
  plane: "XY" | "XZ" | "YZ";
  point: Vec3;
  uniform: boolean;
  compareShear: boolean;
  properComparison: boolean;
  undoTranspose: boolean;
  column: 0 | 1 | 2;
};
export const initialTransform = (): TransformState => ({
  matrix: identity3(),
  translation: [1, 0, 0],
  scale: [1, 1, 1],
  shear: [0, 0, 0],
  roll: 0,
  pitch: 0,
  yaw: 0,
  plane: "YZ",
  point: [1, 0.5, 0.25],
  uniform: false,
  compareShear: false,
  properComparison: false,
  undoTranspose: false,
  column: 0,
});
export function evaluateTransform(lab: TransformLab, s: TransformState) {
  const r = spatialRotation(s),
    zero: [number, number, number] = [0, 0, 0];
  let a = identity3(),
    translation: Vec3 = zero;
  switch (lab) {
    case "linear":
      a = s.matrix.map((row) => row.slice());
      break;
    case "translation":
      translation = s.translation;
      break;
    case "scaling":
      a = s.scale.map((v, i) => [0, 1, 2].map((j) => (i === j ? v : 0)));
      break;
    case "shear":
      a = [
        [1, s.shear[0], s.shear[1]],
        [0, 1, s.shear[2]],
        [0, 0, 1],
      ];
      break;
    case "reflection": {
      const f = identity3(),
        axis = s.plane === "YZ" ? 0 : s.plane === "XZ" ? 1 : 2;
      f[axis][axis] = -1;
      a = s.properComparison ? r : multiply3(r, f);
      break;
    }
    case "orthogonality":
      a = s.compareShear
        ? multiply3(r, [
            [1, 0.8, 0],
            [0, 1, 0],
            [0, 0, 1],
          ])
        : r;
      break;
    default:
      a = r;
  }
  const at = transpose3(a),
    ata = multiply3(at, a),
    inverse = inverse3(a),
    output = add3(mul3(a, s.point), translation),
    columns = [0, 1, 2].map((i) => column3(a, i));
  const reconstructed = inverse
      ? mul3(inverse, sub3(output, translation))
      : null,
    transposeResult = mul3(at, sub3(output, translation)),
    det = determinant3(a),
    orthogonality = matrixResidual(ata, identity3());
  const displayMatrix = lab === "orthogonality" && s.undoTranspose ? ata : a,
    displayPoint = add3(mul3(displayMatrix, s.point), translation),
    weights = columns.map(
      (column, i) => column.map((v) => v * s.point[i]) as Vec3,
    );
  const matrix4 = displayMatrix
    .map((row, i) => [...row, translation[i]])
    .concat([[0, 0, 0, 1]]);
  return {
    a,
    r,
    at,
    ata,
    inverse,
    output,
    displayMatrix,
    displayPoint,
    matrix4,
    translation,
    columns,
    weights,
    origin: translation,
    det,
    volume: Math.abs(det),
    areaXY: norm3(cross3(columns[0], columns[1])),
    lengths: columns.map(norm3),
    dots: [
      dot3(columns[0], columns[1]),
      dot3(columns[0], columns[2]),
      dot3(columns[1], columns[2]),
    ],
    axisAngle: vectorAngle(columns[0], columns[1]),
    diagonalAngle: vectorAngle(mul3(a, [1, 1, 0]), mul3(a, [1, 0, 1])),
    orthogonality,
    properRotation: orthogonality < 1e-8 && Math.abs(det - 1) < 1e-8,
    reconstructed,
    roundTripError: reconstructed ? norm3(sub3(reconstructed, s.point)) : null,
    transposeResult,
    transposeError: norm3(sub3(transposeResult, s.point)),
    pointLengthBefore: norm3(s.point),
    pointLengthAfter: norm3(mul3(a, s.point)),
  };
}
/** The named parameter is sampled from one normalized timeline; geometry never animates independently. */
export function sampleTransform(
  lab: TransformLab,
  base: TransformState,
  u: number,
): TransformState {
  const s = structuredClone(base),
    lerp = (a: number, b: number) => a + (b - a) * u;
  if (lab === "linear") s.matrix[0][1] = lerp(base.matrix[0][1], 1);
  else if (lab === "translation")
    s.translation[0] = lerp(base.translation[0], 2);
  else if (lab === "scaling")
    s.scale = base.uniform
      ? (base.scale.map((v) => lerp(v, 2)) as Vec3)
      : [lerp(base.scale[0], 2), base.scale[1], base.scale[2]];
  else if (lab === "shear") s.shear[0] = lerp(base.shear[0], 1);
  else
    s.yaw = Math.atan2(
      Math.sin(base.yaw + (u * Math.PI) / 2),
      Math.cos(base.yaw + (u * Math.PI) / 2),
    );
  return s;
}
export function validTransformState(value: unknown): value is TransformState {
  if (!value || typeof value !== "object") return false;
  const s = value as TransformState;
  const vec = (v: unknown) =>
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((x) => typeof x === "number" && Number.isFinite(x));
  return (
    Array.isArray(s.matrix) &&
    s.matrix.length === 3 &&
    s.matrix.every(vec) &&
    [s.translation, s.scale, s.shear, s.point].every(vec) &&
    [s.roll, s.pitch, s.yaw].every(Number.isFinite) &&
    ["XY", "XZ", "YZ"].includes(s.plane) &&
    [s.uniform, s.compareShear, s.properComparison, s.undoTranspose].every(
      (x) => typeof x === "boolean",
    ) &&
    [0, 1, 2].includes(s.column)
  );
}
export type TransformEvidence = {
  lab: TransformLab;
  kind: "prediction" | "transfer" | "diagnosis" | "retrieval";
  passed: boolean;
  at: number;
  answer: number;
  expected: number;
  state: TransformState;
  misconception?: string;
};
export type TransformNotebook = {
  version: 1;
  attempts: TransformEvidence[];
  notes: Partial<Record<TransformLab, string>>;
  drafts: Partial<Record<TransformLab, string>>;
};
export const transformStorageKey = "academy-transforms-v1";
export const emptyTransformNotebook = (): TransformNotebook => ({
  version: 1,
  attempts: [],
  notes: {},
  drafts: {},
});
export function loadTransformNotebook(raw: string | null): TransformNotebook {
  const out = emptyTransformNotebook();
  try {
    const v = JSON.parse(raw || "null");
    if (v?.version !== 1) return out;
    if (Array.isArray(v.attempts))
      out.attempts = v.attempts.filter(
        (a: TransformEvidence) =>
          a &&
          transformIds.includes(a.lab) &&
          ["prediction", "transfer", "diagnosis", "retrieval"].includes(
            a.kind,
          ) &&
          typeof a.passed === "boolean" &&
          Number.isFinite(a.at) &&
          Number.isFinite(a.answer) &&
          Number.isFinite(a.expected) &&
          validTransformState(a.state),
      );
    for (const key of transformIds) {
      if (typeof v.notes?.[key] === "string")
        out.notes[key] = v.notes[key].slice(0, 20000);
      if (typeof v.drafts?.[key] === "string")
        out.drafts[key] = v.drafts[key].slice(0, 16000);
    }
  } catch {}
  return out;
}
export function transformChallenge(lab: TransformLab, seed: number) {
  const state = initialTransform(),
    k = 1.2 + (seed % 5) * 0.2;
  let prompt = "",
    expected = 0,
    unit = "";
  if (lab === "linear") {
    state.matrix = [
      [1, 0.5, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    state.point = [k, 2, 0];
    prompt = `A has rows [1,0.5,0], [0,1,0], [0,0,1]. For point [${k.toFixed(1)},2,0] m, find transformed X (m).`;
    expected = evaluateTransform(lab, state).output[0];
    unit = "m";
  } else if (lab === "translation") {
    state.translation = [k, -0.5, 0.2];
    prompt = `A translation adds [${k.toFixed(1)},−0.5,0.2] m. Where does the zero point go along X (m)?`;
    expected = evaluateTransform(lab, state).origin[0];
    unit = "m";
  } else if (lab === "scaling") {
    state.scale = [k, k, k];
    prompt = `All three axes scale by ${k.toFixed(1)}. What is the volume multiplier?`;
    expected = evaluateTransform(lab, state).volume;
  } else if (lab === "shear") {
    state.shear = [k, 0, 0];
    state.point = [0, 1, 0];
    prompt = `For x′=x+${k.toFixed(1)}y, y′=y, z′=z, find the new length of [0,1,0] (original length 1 m).`;
    expected = evaluateTransform(lab, state).pointLengthAfter;
    unit = "m";
  } else if (lab === "reflection") {
    state.plane = seed % 2 ? "XY" : "YZ";
    state.yaw = k;
    prompt = `Reflect across ${state.plane}, then apply a proper rotation. What is the combined determinant?`;
    expected = evaluateTransform(lab, state).det;
  } else if (lab === "orthogonality") {
    state.compareShear = true;
    state.point = [k, 0, 0];
    prompt = `For A=[[1,0.8,0],[0,1,0],[0,0,1]], apply A then Aᵀ to [${k.toFixed(1)},0,0]. What is the returned Y coordinate (m)?`;
    unit = "m";
    expected = evaluateTransform(lab, state).transposeResult[1];
  } else {
    state.yaw = Math.PI / 2;
    state.point = [k, 0.5, 0];
    prompt =
      lab === "columns"
        ? `R is +90° about Z. Weights are [${k.toFixed(1)},0.5,0]. What is (R p)ᵧ (m)?`
        : `Rotate [${k.toFixed(1)},0.5,0] m by +90° about Z. Find transformed Y (m).`;
    expected = evaluateTransform(lab, state).output[1];
    unit = "m";
  }
  return { state, prompt, expected, unit };
}

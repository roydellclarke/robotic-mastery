import type { SceneContext } from "./scene-tutor";
import {
  spatialIds,
  isSpatialState,
  evaluateSpatial,
  type SpatialLab,
} from "./spatial";
import {
  transformIds,
  validTransformState,
  evaluateTransform,
  type TransformLab,
} from "./transforms";
import {
  advancedIds,
  validAdvancedState,
  evaluateAdvanced,
  type AdvancedLab,
} from "./advanced-spatial";
import {
  engineeringIds,
  mechanisms,
  labMechanism,
  serialKinematics,
  singularSystem,
  differentialIK,
  forceMapping,
  type Mechanism,
} from "./engineering";
import { fk, framePose, type RobotState, type FrameState } from "./math";
/** Recompute numerical truth on the server; client result claims are never passed through. */
export function verifiedSceneContext(c: SceneContext): SceneContext {
  const p = c.parameters,
    finite = (x: unknown) =>
      typeof x === "number" && Number.isFinite(x) && Math.abs(x) < 1e6;
  let results: Record<string, unknown>;
  if (spatialIds.includes(c.labId as SpatialLab) && isSpatialState(p)) {
    const m = evaluateSpatial(c.labId as SpatialLab, p);
    results = {
      local: m.local,
      worldPoint: m.worldPoint,
      centre: m.centre,
      matrix: m.matrix,
      determinant: m.determinant,
      crossProduct: m.product,
      roundTripError: m.roundTripError,
    };
  } else if (
    transformIds.includes(c.labId as TransformLab) &&
    validTransformState(p)
  ) {
    const m = evaluateTransform(c.labId as TransformLab, p);
    results = {
      matrix: m.a,
      point: m.output,
      displayPoint: m.displayPoint,
      determinant: m.det,
      transposeResult: m.transposeResult,
      properRotation: m.properRotation,
    };
  } else if (
    advancedIds.includes(c.labId as AdvancedLab) &&
    validAdvancedState(p)
  ) {
    const u = c.view.timeline;
    if (!finite(u) || Number(u) < 0 || Number(u) > 1)
      throw Error("Invalid timeline");
    const m = evaluateAdvanced(c.labId as AdvancedLab, p, Number(u));
    results = {
      rotation: m.rotation,
      matrix: m.rotation ? m.matrix : null,
      point: m.point,
      quaternion: m.quaternion,
      gimbalRank: m.gimbal.rank,
      gimbalAxes: m.gimbal,
      compositionOrigin: m.combinedP,
      compositionPoint: m.compositionPoint,
      row: m.row,
      error: m.error,
    };
  } else if (engineeringIds.includes(c.labId)) {
    const model = p.mechanism as Mechanism;
    if (
      !mechanisms[model] ||
      (c.labId === "j9"
        ? !["serial3", "planar2"].includes(model)
        : model !== labMechanism(c.labId))
    )
      throw Error("Invalid mechanism");
    const array = (x: unknown, n: number) =>
        Array.isArray(x) && x.length === n && x.every(finite),
      n = mechanisms[model].joints.length;
    if (
      !array(p.q, n) ||
      !array(p.qd, n) ||
      !array(p.qdd, n) ||
      !array(p.desired, 3) ||
      !array(p.force, 3) ||
      !finite(p.damping) ||
      Number(p.damping) < 0 ||
      !["inverse", "pseudoinverse", "damped"].includes(String(p.method))
    )
      throw Error("Invalid joint state");
    const q = p.q as number[],
      qd = p.qd as number[],
      qdd = p.qdd as number[],
      desired = p.desired as number[],
      force = p.force as [number, number, number],
      base = serialKinematics(model, q, qd, qdd),
      j = model === "planar2" ? base.jacobian.slice(0, 2) : base.jacobian,
      solve = differentialIK(
        j,
        desired.slice(0, j.length),
        p.method as "inverse" | "pseudoinverse" | "damped",
        Number(p.damping),
      ),
      rates = c.labId === "j7" ? solve.rates || qd.map(() => 0) : qd,
      m = serialKinematics(model, q, rates, qdd),
      sv = singularSystem(j),
      power = forceMapping(model, q, rates, force);
    results = {
      position: m.tip,
      velocity: m.velocity,
      acceleration: c.labId === "j7" ? null : m.acceleration,
      jacobian: m.jacobian,
      singularValues: sv.values,
      rank: sv.rank,
      condition: Number.isFinite(sv.condition) ? sv.condition : null,
      ikResidual: solve.residual,
      forceTorques: power.torques,
    };
  } else if (
    c.labId === "legacy-2r" &&
    ["q1", "q2", "l1", "l2"].every((k) => finite(p[k])) &&
    Number(p.l1) > 0 &&
    Number(p.l2) > 0
  ) {
    const m = fk(p as RobotState);
    results = { position: m.tip, matrix: m.matrix };
  } else if (
    c.labId === "legacy-frames" &&
    ["roll", "pitch", "yaw", "x", "y", "z"].every((k) => finite(p[k]))
  ) {
    const m = framePose(p as FrameState);
    results = { position: m.tip, matrix: m.matrix };
  } else throw Error("Unsupported or invalid scene state");
  return {
    ...c,
    results: { ...results, serverVerified: true },
    view: {
      ...c.view,
      coordinateConvention:
        "Right-handed Z-up robotics; metres, radians, column vectors. Canvas camera changes do not change numerical state.",
    },
  };
}

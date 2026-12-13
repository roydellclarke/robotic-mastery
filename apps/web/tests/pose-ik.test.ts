import { describe, it, expect } from "vitest";
import {
  rotationLog,
  poseResidual,
  poseIK,
  analyticalEulerJacobian,
  solveDense,
} from "../lib/pose-ik";
import { serialKinematics, mechanisms } from "../lib/engineering";
import { axisRotation } from "../lib/rotations";
import { emptyPoseBook, poseCase, loadPoseBook } from "../lib/pose-evidence";
describe("six-dimensional pose tasks and compatible orientation derivatives", () => {
  it("retains valid reconstruction records and notes while rejecting forged passes", () => {
    const b = emptyPoseBook(),
      c = poseCase(0);
    b.notes = "A representation rate is not omega.";
    b.attempts.push({
      seed: 0,
      at: 1,
      angle: c.angle,
      cost: c.cost,
      passed: true,
    });
    expect(loadPoseBook(JSON.stringify(b))).toEqual(b);
    b.attempts[0].cost = 99;
    expect(loadPoseBook(JSON.stringify(b)).attempts).toHaveLength(0);
    expect(loadPoseBook(JSON.stringify(b)).notes).toBe(b.notes);
  });
  it("uses stable principal rotation vectors near zero and pi", () => {
    for (const theta of [0, 1e-9, 0.3, Math.PI - 1e-8, Math.PI]) {
      const v = rotationLog(axisRotation("Y", theta));
      expect(Math.hypot(...v)).toBeCloseTo(theta, 8);
      expect(v[0]).toBeCloseTo(0);
      expect(v[2]).toBeCloseTo(0);
    }
    expect(
      solveDense(
        [
          [0, 1],
          [1, 0],
        ],
        [2, 3],
      ),
    ).toEqual([3, 2]);
    expect(
      solveDense(
        [
          [1, 1],
          [1, 1],
        ],
        [1, 2],
      ),
    ).toBeNull();
  });
  it("matches the full finite-error residual derivative against independent central perturbations", () => {
    for (let n = 0; n < 20; n++) {
      const q = mechanisms["six-axis"].home.map(
          (x, i) => x + 0.1 * Math.sin(n + i),
        ),
        target = serialKinematics(
          "six-axis",
          q.map((x, i) => x + 0.4 * Math.cos(n + i)),
        ),
        task = { position: target.tip, rotation: target.rotation },
        h = 1e-6,
        base = poseResidual("six-axis", q, task);
      for (let j = 0; j < 6; j++) {
        const a = [...q],
          b = [...q];
        a[j] -= h;
        b[j] += h;
        const ra = poseResidual("six-axis", a, task),
          rb = poseResidual("six-axis", b, task);
        for (let i = 0; i < 6; i++)
          expect((ra.residual[i] - rb.residual[i]) / (2 * h)).toBeCloseTo(
            base.jacobian[i][j],
            6,
          );
      }
    }
  });
  it("reconstructs full poses with monotonic accepted cost and honest failure", () => {
    const start = mechanisms["six-axis"].home;
    for (let n = 0; n < 12; n++) {
      const wanted = start.map((x, i) => x + 0.25 * Math.sin(n * 0.4 + i)),
        target = serialKinematics("six-axis", wanted),
        rows = poseIK("six-axis", start, {
          position: target.tip,
          rotation: target.rotation,
        }),
        last = rows.at(-1)!;
      expect(last.status).toBe("converged");
      expect(last.positionError).toBeLessThan(1e-5);
      expect(last.orientationError).toBeLessThan(1e-5);
      rows
        .slice(1)
        .forEach((r, i) => expect(r.cost).toBeLessThan(rows[i].cost));
    }
    const failure = poseIK("six-axis", start, {
      position: [10, 0, 0],
      rotation: axisRotation("Z", 1),
    }).at(-1)!;
    expect(failure.status).not.toBe("converged");
    expect(failure.positionError).toBeGreaterThan(5);
  });
  it("distinguishes analytical Euler rates from geometric omega and detects representation singularity", () => {
    const q = mechanisms["six-axis"].home,
      r = analyticalEulerJacobian("six-axis", q),
      h = 1e-6;
    expect(r.analytical).not.toBeNull();
    for (let j = 0; j < 6; j++) {
      const a = [...q],
        b = [...q];
      a[j] -= h;
      b[j] += h;
      const ra = analyticalEulerJacobian("six-axis", a),
        rb = analyticalEulerJacobian("six-axis", b);
      for (let i = 0; i < 3; i++) {
        const diff =
          Math.atan2(
            Math.sin(rb.angles[i] - ra.angles[i]),
            Math.cos(rb.angles[i] - ra.angles[i]),
          ) /
          (2 * h);
        expect(diff).toBeCloseTo(r.analytical![i + 3][j], 6);
        const omega = r.rateMatrix[i].reduce(
          (s, x, k) => s + x * r.analytical![k + 3][j],
          0,
        );
        expect(omega).toBeCloseTo(r.geometric[i + 3][j], 9);
      }
    }
    const singular = analyticalEulerJacobian("six-axis", [
      0.4,
      0.2,
      0.3,
      0,
      Math.PI / 2 - 0.5,
      0,
    ]);
    expect(singular.analytical).toBeNull();
    // Representation singularity does not force geometric singularity.
    expect(solveDense(singular.geometric, [1, 0, 0, 0, 0, 0])).not.toBeNull();
  });
});

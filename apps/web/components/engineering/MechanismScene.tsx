"use client";
import { Canvas } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import {
  CameraRig,
  CoordinateFrame,
  Arrow,
  SceneLabel,
  spatialColours,
  type SpatialView,
} from "../spatial/SpatialScene";
import {
  serialKinematics,
  singularSystem,
  type Mechanism,
} from "../../lib/engineering";
import { add3, sub3, scale3, type Vec3 } from "../../lib/spatial";
import { identity3 } from "../../lib/transforms";
function Link({
  a,
  b,
  colour = "#139e9a",
  opacity = 1,
}: {
  a: Vec3;
  b: Vec3;
  colour?: string;
  opacity?: number;
}) {
  const d = new THREE.Vector3(...sub3(b, a)),
    length = d.length();
  if (length < 1e-10) return null;
  return (
    <mesh
      position={scale3(add3(a, b), 0.5)}
      quaternion={new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        d.normalize(),
      )}
    >
      <cylinderGeometry args={[0.055, 0.055, length, 14]} />
      <meshStandardMaterial color={colour} transparent opacity={opacity} />
    </mesh>
  );
}
export default function MechanismScene({
  model,
  q,
  qd,
  qdd,
  selected,
  selectedRow,
  lab,
  h,
  frames,
  columns,
  view,
  desired,
  force,
  showShape,
}: {
  model: Mechanism;
  q: number[];
  qd: number[];
  qdd: number[];
  selected: number;
  selectedRow?: number;
  lab: string;
  h: number;
  frames: boolean;
  columns: boolean;
  view: SpatialView;
  desired: Vec3;
  force: Vec3;
  showShape: boolean;
}) {
  const m = serialKinematics(model, q, qd, qdd),
    perturbed = [...q];
  perturbed[selected] += h;
  const second = serialKinematics(model, perturbed),
    sv = singularSystem(m.jacobian),
    zero: Vec3 = [0, 0, 0],
    weighted = m.columns.map((c, i) => scale3(c, qd[i]));
  const ellipse = (lat: number) =>
    Array.from({ length: 81 }, (_, i) => {
      const a = (i * Math.PI) / 40,
        v = [
          Math.cos(a) * Math.cos(lat),
          Math.sin(a) * Math.cos(lat),
          Math.sin(lat),
        ];
      return add3(
        m.tip,
        sv.directions.reduce<Vec3>(
          (s, u, k) => add3(s, scale3(u as Vec3, v[k] * sv.values[k] * 0.4)),
          zero,
        ),
      );
    });
  return (
    <Canvas dpr={[1, 2]}>
      <color attach="background" args={["#f3f7fb"]} />
      <CameraRig
        view={view}
        minDistance={1}
        distanceScale={showShape || model === "six-axis" ? 0.8 : 0.6}
        target={model === "six-axis" ? [1, 0.4, -0.3] : [0.6, 0.2, -0.4]}
      />
      <ambientLight intensity={2} />
      <directionalLight position={[3, 6, 5]} intensity={2} />
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <CoordinateFrame
          origin={zero}
          basis={identity3()}
          label="World"
          scale={0.55}
        />
        {m.joints.map((j, i) => (
          <group key={i}>
            {j.kind === "P" && (
              <Link a={j.origin} b={j.sliderEnd} colour="#366cd2" />
            )}
            <Link a={j.sliderEnd} b={j.end} />
            <mesh position={j.origin}>
              <sphereGeometry args={[i === selected ? 0.105 : 0.075, 16, 16]} />
              <meshStandardMaterial
                color={i === selected ? "#e4b425" : "#63758b"}
              />
            </mesh>
            {frames && (
              <CoordinateFrame
                origin={j.end}
                basis={j.basis}
                label={`F${i + 1}`}
                scale={0.45}
              />
            )}
            {i === selected && (
              <>
                <Arrow
                  start={j.origin}
                  end={add3(j.origin, scale3(j.axis, 0.65))}
                  colour="#366cd2"
                  label={`Joint ${i + 1} ${j.kind === "R" ? "rotation" : "translation"} axis`}
                />
                <SceneLabel
                  position={add3(j.origin, [0, 0, 0.18])}
                  text={`J${i + 1}`}
                  colour="#6d5900"
                />
              </>
            )}
          </group>
        ))}
        {["derivative", "partial", "j2"].includes(lab) && (
          <>
            {second.joints.map((j, i) => (
              <Link
                key={i}
                a={j.sliderEnd}
                b={j.end}
                colour="#8793a4"
                opacity={0.4}
              />
            ))}
            <Arrow
              start={m.tip}
              end={second.tip}
              colour="#8793a4"
              label="finite Δp"
            />
          </>
        )}
        {["j1", "revolute", "chain", "second-order", "j3", "j4"].includes(
          lab,
        ) && (
          <Arrow
            start={zero}
            end={m.tip}
            colour={spatialColours.position}
            label="position p (m)"
          />
        )}
        {selectedRow !== undefined && (
          <Arrow
            start={m.tip}
            end={add3(
              m.tip,
              [0, 1, 2].map((i) =>
                i === selectedRow ? m.columns[selected][i] * 0.35 : 0,
              ) as Vec3,
            )}
            colour="#d44453"
            label={`Selected ${selectedRow === 0 ? "X" : "Y"} sensitivity component`}
          />
        )}
        {columns && (
          <Arrow
            start={m.tip}
            end={add3(m.tip, scale3(m.columns[selected], 0.35))}
            colour={spatialColours.sensitivity}
            label={`J column ${selected + 1} × display scale`}
          />
        )}
        {lab === "j6" ? (
          <>
            {weighted.map((c, i) => {
              const start = weighted
                .slice(0, i)
                .reduce((s, w) => add3(s, scale3(w, 0.5)), m.tip);
              return (
                <Arrow
                  key={i}
                  start={start}
                  end={add3(start, scale3(c, 0.5))}
                  colour={i ? "#db8122" : "#8052c4"}
                  label={`J${i + 1} q̇${i + 1}`}
                />
              );
            })}
          </>
        ) : (
          <Arrow
            start={m.tip}
            end={add3(m.tip, scale3(m.velocity, 0.5))}
            colour={spatialColours.velocity}
            label="velocity × 0.5 s"
          />
        )}
        {["j4", "second-order"].includes(lab) && (
          <Arrow
            start={m.tip}
            end={add3(m.tip, scale3(m.acceleration, 0.5))}
            colour="#c13c95"
            label="acceleration × 0.5 s²"
          />
        )}
        {lab === "j7" && (
          <Arrow
            start={m.tip}
            end={add3(m.tip, scale3(desired, 0.5))}
            colour="#d44453"
            label="desired velocity × 0.5 s"
          />
        )}
        {lab === "j10" && (
          <>
            <mesh position={desired}>
              <sphereGeometry args={[0.08, 16, 16]} />
              <meshBasicMaterial color="#d44453" />
            </mesh>
            <Line
              points={[m.tip, desired]}
              color="#d44453"
              dashed
              dashSize={0.08}
              gapSize={0.05}
            />
          </>
        )}
        {lab === "j11" && (
          <Arrow
            start={m.tip}
            end={add3(m.tip, scale3(force, 0.15))}
            colour="#d44453"
            label="force × 0.15 m/N"
          />
        )}
        {showShape && (
          <>
            {[-Math.PI / 3, -Math.PI / 6, 0, Math.PI / 6, Math.PI / 3].map(
              (lat) => (
                <Line
                  key={lat}
                  points={ellipse(lat)}
                  color="#8052c4"
                  lineWidth={1.5}
                />
              ),
            )}
            {sv.directions.map((u, i) => (
              <Arrow
                key={i}
                start={m.tip}
                end={add3(m.tip, scale3(u as Vec3, sv.values[i] * 0.4))}
                colour={["#d44453", "#21824e", "#366cd2"][i]}
                label={`σ${i + 1} direction`}
              />
            ))}
          </>
        )}
      </group>
    </Canvas>
  );
}

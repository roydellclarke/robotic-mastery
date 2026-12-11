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
} from "./SpatialScene";
import {
  evaluateAdvanced,
  homogeneous,
  type AdvancedLab,
  type AdvancedState,
} from "../../lib/advanced-spatial";
import { identity3, multiply3 } from "../../lib/transforms";
import { axisRotation } from "../../lib/rotations";
import { add3, sub3, norm3, type Vec3, type Mat3 } from "../../lib/spatial";
function Body({
  r,
  p = [0, 0, 0],
  colour = spatialColours.transformed,
  wireframe = false,
}: {
  r: Mat3;
  p?: Vec3;
  colour?: string;
  wireframe?: boolean;
}) {
  return (
    <group
      matrixAutoUpdate={false}
      matrix={new THREE.Matrix4().set(
        ...(homogeneous(r, p).flat() as Parameters<THREE.Matrix4["set"]>),
      )}
    >
      <mesh>
        <boxGeometry args={[1, 0.7, 0.5]} />
        <meshStandardMaterial
          color={colour}
          transparent
          opacity={wireframe ? 0.45 : 0.75}
          wireframe={wireframe}
        />
      </mesh>
      <Line
        points={[
          [0, 0, 0],
          [0.7, 0, 0],
        ]}
        color={wireframe ? colour : spatialColours.joint}
        lineWidth={3}
      />
    </group>
  );
}
function Link({ a, b }: { a: Vec3; b: Vec3 }) {
  const d = new THREE.Vector3(...sub3(b, a)),
    length = d.length();
  if (length < 1e-8) return null;
  const centre = add3(a, b).map((x) => x / 2) as Vec3,
    q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      d.normalize(),
    );
  return (
    <mesh position={centre} quaternion={q}>
      <cylinderGeometry args={[0.07, 0.07, length, 16]} />
      <meshStandardMaterial color={spatialColours.transformed} />
    </mesh>
  );
}
export default function AdvancedScene({
  lab,
  state,
  progress,
  view,
}: {
  lab: AdvancedLab;
  state: AdvancedState;
  progress: number;
  view: SpatialView;
}) {
  const m = evaluateAdvanced(lab, state, progress),
    zero: Vec3 = [0, 0, 0],
    r = m.rotation;
  const rz = axisRotation("Z", state.angles[2]),
    rzy = multiply3(rz, axisRotation("Y", state.angles[1]));
  return (
    <Canvas dpr={[1, 2]}>
      <color attach="background" args={["#f3f7fb"]} />
      <CameraRig
        view={view}
        minDistance={1}
        target={lab === "composition" ? [1, 0.4, -0.5] : [0.3, 0, 0]}
      />
      <ambientLight intensity={2} />
      <directionalLight position={[3, 6, 5]} intensity={2} />
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {view.axes && (
          <CoordinateFrame origin={zero} basis={identity3()} label="World" />
        )}
        {lab === "gimbal-lock" ? (
          <>
            {view.geometry && (
              <>
                {[
                  { r: rz, axis: "Z", radius: 1.45, colour: spatialColours.z },
                  { r: rzy, axis: "Y", radius: 1.15, colour: spatialColours.y },
                  {
                    r: m.gimbal.rotation,
                    axis: "X",
                    radius: 0.85,
                    colour: spatialColours.x,
                  },
                ].map(({ r, axis, radius, colour }) => (
                  <group
                    key={axis}
                    matrixAutoUpdate={false}
                    matrix={new THREE.Matrix4().set(
                      ...(homogeneous(r, zero).flat() as Parameters<
                        THREE.Matrix4["set"]
                      >),
                    )}
                  >
                    <mesh
                      rotation={
                        axis === "X"
                          ? [0, Math.PI / 2, 0]
                          : axis === "Y"
                            ? [-Math.PI / 2, 0, 0]
                            : [0, 0, 0]
                      }
                    >
                      <torusGeometry args={[radius, 0.035, 10, 80]} />
                      <meshStandardMaterial color={colour} />
                    </mesh>
                    <Line
                      points={
                        axis === "X"
                          ? [
                              [0, radius, 0],
                              [0, radius + 0.18, 0],
                            ]
                          : [
                              [radius, 0, 0],
                              [radius + 0.18, 0, 0],
                            ]
                      }
                      color={colour}
                      lineWidth={5}
                    />
                  </group>
                ))}
                <Body r={m.gimbal.rotation} />
              </>
            )}
            {view.vectors && (
              <>
                <Arrow
                  start={zero}
                  end={[0, 0, 1.9]}
                  colour={spatialColours.z}
                  label="Yaw axis"
                />
                <Arrow
                  start={zero}
                  end={m.gimbal.middle.map((x) => x * 1.65) as Vec3}
                  colour={spatialColours.y}
                  label="Pitch axis"
                />
                <Arrow
                  start={zero}
                  end={m.gimbal.inner.map((x) => x * 1.4) as Vec3}
                  colour={spatialColours.x}
                  label="Roll axis"
                />
              </>
            )}
          </>
        ) : lab === "composition" ? (
          <>
            {view.axes && (
              <>
                <CoordinateFrame origin={m.p1} basis={m.r1} label="F1" />
                <CoordinateFrame
                  origin={m.combinedP}
                  basis={m.combinedR}
                  label="F2"
                />
              </>
            )}
            {view.geometry && (
              <>
                <Link a={zero} b={m.p1} />
                <Link a={m.p1} b={m.combinedP} />
                {[zero, m.p1, m.combinedP].map((p, i) => (
                  <mesh key={i} position={p}>
                    <sphereGeometry args={[0.11, 18, 18]} />
                    <meshStandardMaterial color={spatialColours.joint} />
                  </mesh>
                ))}
              </>
            )}
            {view.vectors && (
              <>
                <Arrow
                  start={zero}
                  end={m.combinedP}
                  colour={spatialColours.position}
                  label="p02"
                />
                <Arrow
                  start={m.p1}
                  end={m.combinedP}
                  colour={spatialColours.y}
                  label="R1 p12"
                  labelOffset={[0, 0, 0.3]}
                />
              </>
            )}
          </>
        ) : (
          <>
            {view.original && view.geometry && (
              <Body
                r={identity3()}
                colour={spatialColours.original}
                wireframe
              />
            )}
            {r && (
              <>
                {view.geometry && lab !== "homogeneous-coordinates" && (
                  <Body
                    r={r}
                    p={lab === "homogeneous-transform" ? m.translation : zero}
                  />
                )}
                {view.axes && (
                  <CoordinateFrame
                    origin={
                      [
                        "homogeneous-coordinates",
                        "homogeneous-transform",
                      ].includes(lab)
                        ? m.translation
                        : zero
                    }
                    basis={r}
                    label="Local"
                  />
                )}
                {view.vectors && m.point && (
                  <>
                    <Arrow
                      start={zero}
                      end={state.point}
                      colour={spatialColours.original}
                      label={state.w ? "p input" : "d input"}
                    />
                    <Arrow
                      start={zero}
                      end={m.point}
                      colour={spatialColours.position}
                      label={state.w ? "Mapped p" : "Mapped d"}
                      labelOffset={[0, 0, 0.3]}
                    />
                  </>
                )}
                {view.geometry && m.point && state.w === 1 && (
                  <mesh position={m.point}>
                    <sphereGeometry args={[0.08, 18, 18]} />
                    <meshBasicMaterial color={spatialColours.joint} />
                  </mesh>
                )}
                {lab === "slerp" && view.geometry && m.comparison && (
                  <Body r={m.comparison} colour="#4c5870" wireframe />
                )}
              </>
            )}
          </>
        )}
      </group>
    </Canvas>
  );
}

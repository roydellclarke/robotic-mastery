"use client";
import { Canvas } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import {
  Arrow,
  CoordinateFrame,
  CameraRig,
  spatialColours,
  SceneLabel,
  type SpatialView,
} from "./SpatialScene";
import {
  evaluateTransform,
  type TransformLab,
  type TransformState,
} from "../../lib/transforms";
import { add3, mul3, type Vec3 } from "../../lib/spatial";
export default function TransformScene({
  lab,
  state,
  view,
}: {
  lab: TransformLab;
  state: TransformState;
  view: SpatialView;
}) {
  const m = evaluateTransform(lab, state),
    zero: Vec3 = [0, 0, 0],
    identity = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
    matrix = new THREE.Matrix4().set(
      ...(m.matrix4.flat() as Parameters<THREE.Matrix4["set"]>),
    );
  const grid = Array.from({ length: 7 }, (_, i) => -1.5 + i * 0.5).flatMap(
    (v) =>
      [
        [
          [-1.5, v, 0],
          [1.5, v, 0],
        ],
        [
          [v, -1.5, 0],
          [v, 1.5, 0],
        ],
      ] as Vec3[][],
  );
  let contributionStart: Vec3 = [...m.translation];
  return (
    <Canvas dpr={[1, 2]}>
      <color attach="background" args={["#f3f7fb"]} />
      <CameraRig view={view} minDistance={1} />
      <ambientLight intensity={2} />
      <directionalLight position={[3, 6, 5]} intensity={2} />
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {view.axes && (
          <>
            <CoordinateFrame origin={zero} basis={identity} label="World" />
            <CoordinateFrame
              origin={m.translation}
              basis={m.displayMatrix}
              label="Mapped"
            />
          </>
        )}
        {view.geometry && (
          <>
            {view.original && (
              <>
                <mesh position={[0.8, 0.55, 0.35]}>
                  <boxGeometry args={[1, 0.7, 0.5]} />
                  <meshBasicMaterial
                    color={spatialColours.original}
                    wireframe
                    transparent
                    opacity={0.45}
                  />
                </mesh>
                {grid.map((points, i) => (
                  <Line
                    key={i}
                    points={points}
                    color={spatialColours.original}
                    lineWidth={1}
                    dashed
                    dashSize={0.07}
                    gapSize={0.06}
                  />
                ))}
              </>
            )}
            <group matrixAutoUpdate={false} matrix={matrix}>
              <mesh position={[0.8, 0.55, 0.35]}>
                <boxGeometry args={[1, 0.7, 0.5]} />
                <meshStandardMaterial
                  color={spatialColours.transformed}
                  side={THREE.DoubleSide}
                  transparent
                  opacity={0.65}
                />
              </mesh>
              {grid.map((points, i) => (
                <Line
                  key={i}
                  points={points}
                  color={spatialColours.transformed}
                  lineWidth={1}
                />
              ))}
            </group>
          </>
        )}
        {view.vectors && (
          <>
            {view.original && (
              <Arrow
                start={zero}
                end={state.point}
                colour={spatialColours.original}
                label="p (original)"
              />
            )}
            <Arrow
              start={zero}
              end={m.displayPoint}
              colour={spatialColours.position}
              label={
                state.undoTranspose && lab === "orthogonality"
                  ? "Aᵀ A p"
                  : "Mapped point"
              }
            />
            {lab === "translation" && (
              <Arrow
                start={state.point}
                end={m.displayPoint}
                colour={spatialColours.y}
                label="Translation t"
                labelOffset={[0.1, 0.1, 0.4]}
              />
            )}
            {lab === "scaling" && (
              <>
                {(
                  [
                    [1, 1, 0],
                    [1, 0, 1],
                  ] as Vec3[]
                ).map((diagonal, i) => (
                  <group key={i}>
                    {view.original && (
                      <Line
                        points={[zero, diagonal]}
                        color={spatialColours.original}
                        dashed
                        dashSize={0.08}
                        gapSize={0.06}
                      />
                    )}
                    <Arrow
                      start={zero}
                      end={mul3(m.a, diagonal)}
                      colour={spatialColours.position}
                      label={i ? "v′ (diagonal)" : "u′ (diagonal)"}
                      labelOffset={[0, 0, i ? 0.15 : 0.4]}
                    />
                  </group>
                ))}
              </>
            )}
            {lab === "columns" &&
              m.weights.map((weight, i) => {
                const start = contributionStart,
                  end = add3(start, weight);
                contributionStart = end;
                return (
                  <Arrow
                    key={i}
                    start={start}
                    end={end}
                    colour={
                      [spatialColours.x, spatialColours.y, spatialColours.z][i]
                    }
                    label={`p${i + 1} column ${i + 1}`}
                    labelOffset={[0, 0, 0.4]}
                  />
                );
              })}
          </>
        )}
        {view.geometry && (
          <mesh position={m.displayPoint}>
            <sphereGeometry args={[0.08, 18, 18]} />
            <meshBasicMaterial color={spatialColours.joint} />
          </mesh>
        )}
        {lab === "columns" && (
          <>
            <mesh position={add3(m.translation, m.columns[state.column])}>
              <sphereGeometry args={[0.11, 18, 18]} />
              <meshBasicMaterial color={spatialColours.joint} />
            </mesh>
            <SceneLabel
              position={add3(m.columns[state.column], [0, 0, 0.3])}
              text={`Selected column ${state.column + 1}`}
              colour={spatialColours.sensitivity}
            />
          </>
        )}
      </group>
    </Canvas>
  );
}

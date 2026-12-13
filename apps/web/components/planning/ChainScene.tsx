"use client";
import { Canvas } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import {
  CameraRig,
  CoordinateFrame,
  SceneLabel,
  type SpatialView,
} from "../spatial/SpatialScene";
import { rotation4, position4, type Matrix4 } from "../../lib/planning";
import { type Vec3 } from "../../lib/spatial";
export default function ChainScene({
  frames,
  points,
  comparison,
  selected,
  view,
  comparisonLabel = "POE tool",
  visibleFrames,
}: {
  frames: Matrix4[];
  points: Vec3[];
  comparison?: Matrix4;
  selected: number;
  view: SpatialView;
  comparisonLabel?: string;
  visibleFrames?: number[];
}) {
  return (
    <Canvas dpr={[1, 2]}>
      <color attach="background" args={["#f3f7fb"]} />
      <CameraRig
        view={view}
        distanceScale={0.75}
        minDistance={1}
        target={[0.7, 0.35, -0.2]}
      />
      <ambientLight intensity={2} />
      <directionalLight position={[3, 6, 5]} intensity={2} />
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {points.length > 1 && (
          <Line points={points} color="#139e9a" lineWidth={5} />
        )}
        {frames.map((t, i) => (
          <group key={i}>
            <mesh position={position4(t)}>
              <sphereGeometry args={[i === selected ? 0.09 : 0.055, 14, 14]} />
              <meshStandardMaterial
                color={i === selected ? "#d69c16" : "#139e9a"}
              />
            </mesh>
            {(!visibleFrames || visibleFrames.includes(i)) && (
              <CoordinateFrame
                origin={position4(t)}
                basis={rotation4(t)}
                label={i === 0 ? "World" : `F${i}`}
                scale={i === selected ? 0.5 : 0.3}
              />
            )}
          </group>
        ))}
        {comparison && (
          <group>
            <mesh position={position4(comparison)}>
              <sphereGeometry args={[0.13, 18, 18]} />
              <meshBasicMaterial color="#b43ba1" wireframe />
            </mesh>
            <SceneLabel
              position={
                position4(comparison).map((x, i) =>
                  i === 2 ? x + 0.2 : x,
                ) as Vec3
              }
              text={comparisonLabel}
              colour="#b43ba1"
            />
            {comparisonLabel !== "POE tool" && (
              <CoordinateFrame
                origin={position4(comparison)}
                basis={rotation4(comparison)}
                label="T"
                scale={0.55}
              />
            )}
          </group>
        )}
        <gridHelper
          args={[6, 12, "#b3c3d9", "#d9e3f0"]}
          rotation={[Math.PI / 2, 0, 0]}
        />
      </group>
    </Canvas>
  );
}

"use client";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Grid } from "@react-three/drei";
import { useEffect } from "react";
import * as THREE from "three";
import { fk, framePose, type FrameState, type RobotState } from "../lib/math";
function Frame({ size = 0.6 }: { size?: number }) {
  return (
    <axesHelper
      args={[size]}
      onUpdate={(a) =>
        a.setColors(
          new THREE.Color("#e46269"),
          new THREE.Color("#57ad80"),
          new THREE.Color("#6195e7"),
        )
      }
    />
  );
}
function Link({ length, color }: { length: number; color: string }) {
  return (
    <mesh position={[length / 2, 0, 0]} castShadow>
      <boxGeometry args={[length, 0.17, 0.19]} />
      <meshStandardMaterial color={color} metalness={0.55} roughness={0.3} />
    </mesh>
  );
}
function Joint() {
  return (
    <mesh castShadow>
      <cylinderGeometry args={[0.19, 0.19, 0.3, 40]} />
      <meshStandardMaterial color="#dbe1e7" metalness={0.7} roughness={0.25} />
    </mesh>
  );
}
function Camera({ view }: { view: string }) {
  const { camera, controls } = useThree();
  useEffect(() => {
    const positions: Record<string, [number, number, number]> = {
      Isometric: [3, 2.8, 2.5],
      Top: [0.8, 8, -0.599],
      Front: [0.8, 2, 8],
      Side: [8, 2, -0.6],
    };
    camera.position.set(...positions[view]);
    camera.lookAt(0.8, 0, -0.6);
    (controls as unknown as { target?: THREE.Vector3 })?.target?.set(
      0.8,
      0,
      -0.6,
    );
  }, [view, camera, controls]);
  return null;
}
export default function LabScene({
  state,
  frame,
  frames,
  workspace,
  mode,
  view,
}: {
  state: RobotState;
  frame: FrameState;
  frames: boolean;
  workspace: boolean;
  mode: string;
  view: string;
}) {
  const result = mode === "frames" ? framePose(frame) : fk(state);
  return (
    <Canvas shadows camera={{ position: [3, 2.8, 2.5], fov: 43 }} dpr={[1, 2]}>
      <color attach="background" args={["#f4f6f8"]} />
      <ambientLight intensity={1.6} />
      <directionalLight position={[3, 7, 4]} intensity={2.5} castShadow />
      <Grid
        position={[0, -0.22, 0]}
        args={[20, 20]}
        cellSize={0.5}
        cellThickness={0.6}
        cellColor="#d9dee5"
        sectionSize={2}
        sectionColor="#bec8d3"
        fadeDistance={18}
      />
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {frames && <Frame size={1} />}
        {mode === "frames" ? (
          <group
            quaternion={new THREE.Quaternion().setFromEuler(
              new THREE.Euler(frame.roll, frame.pitch, frame.yaw, "ZYX"),
            )}
            position={result.tip}
          >
            {frames && <Frame size={1.2} />}
            <mesh position={[0.35, 0.35, 0.35]}>
              <boxGeometry args={[0.7, 0.7, 0.7]} />
              <meshStandardMaterial
                color="#6299f8"
                transparent
                opacity={0.55}
              />
            </mesh>
          </group>
        ) : (
          <>
            <mesh position={[0, 0, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.4, 0.5, 0.2, 48]} />
              <meshStandardMaterial color="#4f596b" />
            </mesh>
            <group rotation={[0, 0, state.q1]}>
              <group rotation={[Math.PI / 2, 0, 0]}>
                <Joint />
              </group>
              <Link length={state.l1} color="#4b7ee8" />
              <group position={[state.l1, 0, 0]} rotation={[0, 0, state.q2]}>
                <group rotation={[Math.PI / 2, 0, 0]}>
                  <Joint />
                </group>
                <Link length={state.l2} color="#8cb3fa" />
                <group position={[state.l2, 0, 0]}>
                  {frames && <Frame size={0.5} />}
                  <mesh>
                    <sphereGeometry args={[0.12, 24, 24]} />
                    <meshStandardMaterial color="#f5ae4f" />
                  </mesh>
                </group>
              </group>
            </group>
            {workspace && (
              <mesh rotation={[0, 0, 0]} position={[0, 0, -0.18]}>
                <ringGeometry
                  args={[
                    Math.max(0.001, Math.abs(state.l1 - state.l2)),
                    state.l1 + state.l2,
                    100,
                  ]}
                />
                <meshBasicMaterial
                  color="#7aa2f7"
                  transparent
                  opacity={0.12}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
          </>
        )}
      </group>
      <OrbitControls
        makeDefault
        target={[0.8, 0, -0.6]}
        minDistance={2}
        maxDistance={14}
      />
      <Camera view={view} />
    </Canvas>
  );
}

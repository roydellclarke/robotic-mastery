"use client";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import {
  Grid,
  OrbitControls,
  Line,
  OrthographicCamera,
  PerspectiveCamera,
} from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  evaluateSpatial,
  add3,
  type Vec3,
  type SpatialState,
  type SpatialLab,
  type Mat3,
} from "../../lib/spatial";
export type SpatialView = {
  camera: "Isometric" | "Front" | "Top" | "Side";
  projection: "perspective" | "orthographic";
  axes: boolean;
  vectors: boolean;
  geometry: boolean;
  original: boolean;
};
export const spatialColours = {
  x: "#d44453",
  y: "#21824e",
  z: "#366cd2",
  position: "#20a4bd",
  velocity: "#db8122",
  sensitivity: "#8052c4",
  original: "#8793a4",
  transformed: "#139e9a",
  joint: "#e4b425",
};
/** Local texture labels stay inside WebGL: no external font requests or DOM portals. */
export function SceneLabel({
  position,
  text,
  colour,
}: {
  position: Vec3;
  text: string;
  colour: string;
}) {
  const sprite = useRef<THREE.Sprite>(null);
  useFrame(({ camera, size }) => {
    if (!sprite.current) return;
    const height = (camera as THREE.OrthographicCamera).isOrthographicCamera
      ? 14 / (camera as THREE.OrthographicCamera).zoom
      : (28 *
          Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) /
        size.height;
    sprite.current.scale.set(ratio * height, height, 1);
  });
  const { texture, ratio } = useMemo(() => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    context.font = "28px sans-serif";
    const width = Math.ceil(context.measureText(text).width) + 12;
    canvas.width = width;
    canvas.height = 42;
    context.font = "28px sans-serif";
    context.fillStyle = "rgba(243,247,251,0.9)";
    context.fillRect(0, 0, width, 42);
    context.fillStyle = colour;
    context.textBaseline = "middle";
    context.fillText(text, 6, 21);
    return { texture: new THREE.CanvasTexture(canvas), ratio: width / 42 };
  }, [text, colour]);
  useEffect(() => {
    texture.needsUpdate = true;
    return () => texture.dispose();
  }, [texture]);
  return (
    <sprite ref={sprite} position={position} scale={[ratio * 0.05, 0.05, 1]}>
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
        sizeAttenuation={false}
      />
    </sprite>
  );
}
export function Arrow({
  start,
  end,
  colour,
  label,
  labelOffset = [0.08, 0.08, 0.08],
}: {
  start: Vec3;
  end: Vec3;
  colour: string;
  label?: string;
  labelOffset?: Vec3;
}) {
  const delta = new THREE.Vector3(...end).sub(new THREE.Vector3(...start)),
    length = delta.length();
  if (length < 1e-8) return null;
  return (
    <>
      <arrowHelper
        args={[
          delta.clone().normalize(),
          new THREE.Vector3(...start),
          length,
          colour,
          0.15,
          0.075,
        ]}
      />
      {label && (
        <SceneLabel
          position={add3(end, labelOffset)}
          text={label}
          colour={colour}
        />
      )}
    </>
  );
}
export function CoordinateFrame({
  origin,
  basis,
  label,
  scale = 1,
}: {
  scale?: number;
  origin: Vec3;
  basis: Mat3;
  label: string;
}) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Arrow
          key={i}
          start={origin}
          end={add3(origin, basis.map((row) => row[i] * scale) as Vec3)}
          colour={[spatialColours.x, spatialColours.y, spatialColours.z][i]}
          label={`${label === "World" ? "W" : label === "Local" ? "L" : label === "Basis" || label === "Mapped" ? "B" : label}.${["X", "Y", "Z"][i]}`}
        />
      ))}
    </>
  );
}
export function RigidBody({
  centre,
  rotation,
  original = false,
}: {
  centre: Vec3;
  rotation: Mat3;
  original?: boolean;
}) {
  const matrix = new THREE.Matrix4().set(
    ...([
      rotation[0][0],
      rotation[0][1],
      rotation[0][2],
      centre[0],
      rotation[1][0],
      rotation[1][1],
      rotation[1][2],
      centre[1],
      rotation[2][0],
      rotation[2][1],
      rotation[2][2],
      centre[2],
      0,
      0,
      0,
      1,
    ] as Parameters<THREE.Matrix4["set"]>),
  );
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh>
        <boxGeometry args={[0.9, 0.6, 0.4]} />
        <meshStandardMaterial
          color={
            original ? spatialColours.original : spatialColours.transformed
          }
          transparent
          opacity={original ? 0.2 : 0.75}
          wireframe={original}
        />
      </mesh>
      <Line
        points={[
          [0, 0, 0],
          [0.7, 0, 0],
        ]}
        color={original ? spatialColours.original : spatialColours.joint}
        lineWidth={4}
      />
    </group>
  );
}
const defaultCameraTarget: Vec3 = [1, 0.4, -0.5];
function CameraPosition({
  view,
  target = defaultCameraTarget,
  distanceScale = 1,
}: {
  view: SpatialView["camera"];
  distanceScale?: number;
  target?: Vec3;
}) {
  const { camera, controls } = useThree();
  useEffect(() => {
    const offsets: Record<string, Vec3> = {
      Isometric: [2.5, 2.8, 4],
      Front: [0, 0, 6],
      Top: [0, 6, 0.001],
      Side: [6, 0, 0],
    };
    camera.position.set(
      ...add3(target, offsets[view].map((x) => x * distanceScale) as Vec3),
    );
    camera.lookAt(...target);
    (controls as unknown as { target?: THREE.Vector3 })?.target?.set(...target);
    camera.updateProjectionMatrix();
  }, [camera, controls, view, distanceScale, target[0], target[1], target[2]]);
  return null;
}
export function CameraRig({
  view,
  minDistance = 3,
  target = defaultCameraTarget,
  distanceScale = 1,
}: {
  view: Pick<SpatialView, "camera" | "projection">;
  distanceScale?: number;
  minDistance?: number;
  target?: Vec3;
}) {
  return (
    <>
      {view.projection === "orthographic" ? (
        <OrthographicCamera
          makeDefault
          position={[3.5, 3.2, 3.5]}
          zoom={60 / distanceScale}
          near={0.1}
          far={100}
        />
      ) : (
        <PerspectiveCamera
          makeDefault
          position={[3.5, 3.2, 3.5]}
          fov={43}
          near={0.1}
          far={100}
        />
      )}
      <OrbitControls
        makeDefault
        target={target}
        minDistance={minDistance}
        maxDistance={24}
        enablePan
        enableZoom
      />
      <CameraPosition
        view={view.camera}
        target={target}
        distanceScale={distanceScale}
      />
    </>
  );
}
const identity = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
export default function SpatialScene({
  lab,
  state,
  view,
}: {
  lab: SpatialLab;
  state: SpatialState;
  view: SpatialView;
}) {
  const m = evaluateSpatial(lab, state);
  return (
    <Canvas dpr={[1, 2]}>
      <color attach="background" args={["#f3f7fb"]} />
      <CameraRig view={view} />
      <ambientLight intensity={2} />
      <directionalLight position={[2, 7, 4]} intensity={2} />
      {view.axes && (
        <Grid
          args={[12, 12]}
          position={[0, -0.03, 0]}
          cellSize={0.5}
          cellColor="#d1dce9"
          sectionColor="#b4c6db"
          fadeDistance={15}
        />
      )}
      <group rotation={[-Math.PI / 2, 0, 0]}>
        {view.axes && (
          <>
            {lab !== "handedness" && (
              <CoordinateFrame
                origin={[0, 0, 0]}
                basis={identity}
                label="World"
              />
            )}
            <CoordinateFrame
              origin={m.frameOrigin}
              basis={m.basis}
              label={lab === "handedness" ? "Basis" : "Local"}
            />
          </>
        )}
        {lab !== "handedness" && (
          <>
            {view.geometry &&
              (lab === "pose" ? (
                <RigidBody centre={m.centre} rotation={m.rotation} />
              ) : (
                <mesh position={m.worldPoint}>
                  <sphereGeometry args={[0.11, 24, 24]} />
                  <meshStandardMaterial color={spatialColours.joint} />
                </mesh>
              ))}
            {view.original && lab === "pose" && (
              <RigidBody
                centre={add3(state.point, state.translation)}
                rotation={identity}
                original
              />
            )}
            {view.vectors && (
              <>
                <Arrow
                  start={[0, 0, 0]}
                  end={lab === "pose" ? m.centre : m.worldPoint}
                  colour={spatialColours.position}
                  label="P_W"
                />
                {lab !== "pose" && (
                  <Arrow
                    start={m.frameOrigin}
                    end={m.worldPoint}
                    colour={spatialColours.y}
                    label="P − p"
                    labelOffset={[0.08, 0.08, 0.5]}
                  />
                )}
              </>
            )}
            {lab === "pose" && state.pivot === "world" && (
              <mesh>
                <sphereGeometry args={[0.1, 16, 16]} />
                <meshBasicMaterial color={spatialColours.joint} />
              </mesh>
            )}
          </>
        )}
        {lab === "handedness" && view.vectors && (
          <Arrow
            start={[0, 0, 0]}
            end={m.product}
            colour={spatialColours.sensitivity}
            label={state.reverse ? "Y × X" : "X × Y"}
          />
        )}
      </group>
    </Canvas>
  );
}

"use client";
import { useId } from "react";
import {
  evaluateAdvanced,
  type AdvancedState,
} from "../../lib/advanced-spatial";
import type { SpatialView } from "./SpatialScene";
export default function HomogeneousRowScene({
  state,
  view,
}: {
  state: AdvancedState;
  view: SpatialView;
}) {
  const m = evaluateAdvanced("homogeneous-row", state, 0),
    id = useId(),
    shape = [
      [0.3, 0.2],
      [1.3, 0.2],
      [0.8, 1.1],
    ];
  const map = (p: number[]) => [
      m.row.first[0][0] * p[0] + m.row.first[0][1] * p[1] + m.row.first[0][2],
      m.row.first[1][0] * p[0] + m.row.first[1][1] * p[1] + m.row.first[1][2],
    ],
    project = (p: number[]) => [250 + p[0] * 55, 170 - p[1] * 55],
    mapped = shape.map(map),
    all = [
      ...shape,
      ...mapped,
      [0, 0],
      state.point.slice(0, 2),
      map(state.point),
    ].map(project),
    xs = all.map((p) => p[0]),
    ys = all.map((p) => p[1]),
    box = [
      Math.min(...xs) - 30,
      Math.min(...ys) - 30,
      Math.max(240, Math.max(...xs) - Math.min(...xs) + 60),
      Math.max(190, Math.max(...ys) - Math.min(...ys) + 60),
    ];
  return (
    <svg
      viewBox={box.join(" ")}
      className="homogeneous-row-scene"
      role="img"
      aria-label="Planar geometry: one rectangular map still rotates and translates the point"
    >
      <defs>
        <marker
          id={id}
          markerWidth="7"
          markerHeight="7"
          refX="5"
          refY="3"
          orient="auto"
        >
          <path d="M0 0 L0 6 L6 3z" fill="#20a4bd" />
        </marker>
      </defs>
      {view.axes && (
        <>
          <line
            x1={box[0]}
            y1="170"
            x2={box[0] + box[2]}
            y2="170"
            stroke="#d44453"
          />
          <line
            x1="250"
            y1={box[1]}
            x2="250"
            y2={box[1] + box[3]}
            stroke="#21824e"
          />
        </>
      )}
      {view.geometry && (
        <>
          {view.original && (
            <polygon
              points={shape.map((p) => project(p).join(",")).join(" ")}
              fill="none"
              stroke="#8793a4"
              strokeWidth="2"
              strokeDasharray="5 4"
            />
          )}
          <polygon
            points={mapped.map((p) => project(p).join(",")).join(" ")}
            fill="#139e9a33"
            stroke="#139e9a"
            strokeWidth="3"
          />
        </>
      )}
      {view.vectors && (
        <line
          x1="250"
          y1="170"
          x2={project(map(state.point))[0]}
          y2={project(map(state.point))[1]}
          stroke="#20a4bd"
          strokeWidth="2"
          markerEnd={`url(#${id})`}
        />
      )}
      <circle
        cx={project(map(state.point))[0]}
        cy={project(map(state.point))[1]}
        r="5"
        fill="#d4a523"
      />
    </svg>
  );
}

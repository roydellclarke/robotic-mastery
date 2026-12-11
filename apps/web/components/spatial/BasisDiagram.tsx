import { useId } from "react";
import type { Mat3 } from "../../lib/spatial";
export default function BasisDiagram({
  matrix,
  label,
}: {
  matrix: Mat3;
  label: string;
}) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 110 110"
      role="img"
      aria-label={label}
      className="basis-diagram"
    >
      <circle cx="55" cy="55" r="3" fill="#425574" />
      {[0, 1, 2].map((i) => {
        const [x, y, z] = matrix.map((row) => row[i]),
          endX = 55 + 32 * (x - 0.5 * y),
          endY = 55 - 32 * (z + 0.25 * x + 0.25 * y);
        return (
          <g key={i}>
            <defs>
              <marker
                id={`${id}-${i}`}
                markerWidth="6"
                markerHeight="6"
                refX="5"
                refY="3"
                orient="auto"
              >
                <path
                  d="M0 0 L0 6 L6 3z"
                  fill={["#d44453", "#21824e", "#366cd2"][i]}
                />
              </marker>
            </defs>
            <line
              x1="55"
              y1="55"
              x2={endX}
              y2={endY}
              stroke={["#d44453", "#21824e", "#366cd2"][i]}
              strokeWidth="2"
              markerEnd={`url(#${id}-${i})`}
            />
            <text
              x={endX + 3}
              y={endY}
              fontSize="12"
              fill={["#d44453", "#21824e", "#366cd2"][i]}
            >
              {["X", "Y", "Z"][i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

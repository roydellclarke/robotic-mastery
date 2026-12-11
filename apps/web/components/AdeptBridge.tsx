"use client";
import { useId } from "react";
import raw from "../lib/adept-content.json";
export type AdeptBridgeData = {
  analogy: string;
  plain: string;
  boundary: string;
  diagram: { kind: string; nodes: string[]; caption: string };
};
export const adeptContent = raw as Record<string, AdeptBridgeData>;
function Lines({ text, x, y }: { text: string; x: number; y: number }) {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    if (!lines.length || lines.at(-1)!.length + word.length > 18)
      lines.push(word);
    else lines[lines.length - 1] += " " + word;
  }
  return (
    <text
      x={x}
      y={y - (lines.length - 1) * 9}
      textAnchor="middle"
      fill="#21344d"
      fontSize="20"
    >
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i ? 20 : 0}>
          {line}
        </tspan>
      ))}
    </text>
  );
}
export function AdeptDiagram({ id }: { id: number }) {
  const d = adeptContent[id].diagram,
    unique = useId().replace(/:/g, ""),
    arrow = `adept-arrow-${unique}`;
  const point = id === 1 || id === 3,
    angle = id === 2 || id === 10 || id === 12,
    arm = id === 19 || id === 21 || id === 24 || id === 27;
  const nodes =
    d.kind === "flow"
      ? [
          [110, 110],
          [330, 110],
          [550, 110],
        ]
      : d.kind === "branch"
        ? [
            [130, 115],
            [475, 55],
            [475, 170],
          ]
        : [
            [110, 70],
            [550, 70],
            [330, 180],
          ];
  const edge = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    key: number,
  ) => (
    <line
      key={key}
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke="#6686b7"
      strokeWidth="3"
      markerEnd={`url(#${arrow})`}
    />
  );
  return (
    <figure className="adept-diagram">
      <svg
        viewBox="0 0 660 240"
        role="img"
        aria-label={`Concept diagram: ${d.caption}`}
      >
        <defs>
          <marker
            id={arrow}
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L0,6 L7,3 z" fill="#6686b7" />
          </marker>
        </defs>
        {point ? (
          <>
            <line x1="150" y1="190" x2="530" y2="190" stroke="#c0ccdc" />
            <line x1="150" y1="190" x2="150" y2="25" stroke="#c0ccdc" />
            {edge(150, 190, 440, 45, 0)}
            <path
              d="M150 190 H440 V45"
              fill="none"
              stroke="#c99338"
              strokeWidth="2"
              strokeDasharray="6 5"
            />
            <Lines text="X component" x={300} y={220} />
            <Lines text="Y component" x={520} y={125} />
            <Lines
              text={id === 3 ? "Project onto the X axis" : "One physical arrow"}
              x={320}
              y={35}
            />
          </>
        ) : angle ? (
          <>
            <circle cx="275" cy="125" r="85" fill="none" stroke="#c0ccdc" />
            <line
              x1="275"
              y1="125"
              x2="360"
              y2="125"
              stroke="#6686b7"
              strokeWidth="3"
            />
            <line
              x1="275"
              y1="125"
              x2="317.5"
              y2="51.4"
              stroke="#6686b7"
              strokeWidth="3"
            />
            <path
              d="M360 125 A85 85 0 0 0 317.5 51.4"
              fill="none"
              stroke="#d19939"
              strokeWidth="6"
            />
            <Lines
              text={id === 2 ? "Arc s / radius r" : "Axis fixes the turn"}
              x={485}
              y={75}
            />
            <Lines
              text={id === 2 ? "θ = s/r" : "Right-hand rotation"}
              x={485}
              y={140}
            />
            <text x="300" y="114" fill="#21344d">
              θ
            </text>
          </>
        ) : arm ? (
          <>
            <line x1="90" y1="180" x2="570" y2="180" stroke="#c0ccdc" />
            <line x1="130" y1="220" x2="130" y2="20" stroke="#c0ccdc" />
            {id === 27 ? (
              <>
                <polyline
                  points="130,180 310,180 490,180"
                  fill="none"
                  stroke="#376cce"
                  strokeWidth="8"
                />
                {edge(310, 180, 310, 55, 1)}
                {edge(490, 180, 490, 95, 2)}
                <Lines
                  text="Columns align; one direction is lost"
                  x={325}
                  y={25}
                />
              </>
            ) : id === 21 ? (
              <>
                <polyline
                  points="130,180 290,197.5 400,80"
                  fill="none"
                  stroke="#376cce"
                  strokeWidth="7"
                />
                <polyline
                  points="130,180 240,62.5 400,80"
                  fill="none"
                  stroke="#9e68c6"
                  strokeWidth="5"
                  strokeDasharray="7 5"
                />
                <Lines text="One target, two postures" x={500} y={45} />
              </>
            ) : (
              <>
                <polyline
                  points="130,180 310,180 400,65"
                  fill="none"
                  stroke="#376cce"
                  strokeWidth="8"
                />
                <circle cx="310" cy="180" r="8" fill="#334963" />
                <Lines text="Link two inherits q₁" x={470} y={35} />
                {id === 24 && edge(400, 65, 354, 29, 3)}
              </>
            )}
            <circle cx="130" cy="180" r="9" fill="#334963" />
            <circle
              cx={id === 27 ? 490 : 400}
              cy={id === 27 ? 180 : id === 21 ? 80 : 65}
              r="7"
              fill="#dfa343"
            />
            <text x="580" y="185">
              X
            </text>
            <text x="115" y="25">
              Y
            </text>
          </>
        ) : (
          <>
            {d.kind === "flow" ? (
              <>
                {edge(215, 110, 225, 110, 0)}
                {edge(435, 110, 445, 110, 1)}
              </>
            ) : d.kind === "branch" ? (
              <>
                {edge(235, 95, 365, 55, 0)}
                {edge(235, 135, 365, 170, 1)}
              </>
            ) : (
              <>
                {edge(215, 70, 445, 70, 0)}
                {edge(490, 112, 400, 155, 1)}
                {edge(235, 155, 160, 112, 2)}
              </>
            )}
            {nodes.map(([x, y], i) => (
              <g key={i}>
                <rect
                  x={x - 103}
                  y={y - 42}
                  width="206"
                  height="84"
                  rx="13"
                  fill={i === 0 ? "#e9f1ff" : "#f4f7fb"}
                  stroke="#bdcde5"
                />
                <Lines text={d.nodes[i]} x={x} y={y + 5} />
              </g>
            ))}
          </>
        )}
      </svg>
      <figcaption>{d.caption}</figcaption>
    </figure>
  );
}
export default function AdeptBridge({ id }: { id: number }) {
  const d = adeptContent[id];
  return (
    <div className="adept-bridge">
      <p className="adept-route">
        ADEPT: Analogy → Diagram → Example → Plain English → Technical
      </p>
      <section className="course-section" id="adept-analogy">
        <span className="adept-letter">A · Analogy</span>
        <h3>Connect it to something familiar</h3>
        <p>{d.analogy}</p>
        <p className="adept-boundary">
          <strong>Where the analogy stops:</strong> {d.boundary}
        </p>
      </section>
      <section className="course-section" id="adept-diagram">
        <span className="adept-letter">D · Diagram</span>
        <h3>See the relationship</h3>
        <AdeptDiagram id={id} />
      </section>
    </div>
  );
}

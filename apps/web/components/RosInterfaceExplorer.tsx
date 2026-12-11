"use client";
import { useState } from "react";
import { ikTrace } from "../lib/engineering";
export default function RosInterfaceExplorer({ lesson }: { lesson: number }) {
  const [pattern, setPattern] = useState("action"),
    [valid, setValid] = useState(true),
    [active, setActive] = useState(false),
    [q, setQ] = useState(90),
    [target, setTarget] = useState(1),
    [tolerance, setTolerance] = useState(0.001);
  const pose = [
      Math.cos((q * Math.PI) / 180),
      Math.sin((q * Math.PI) / 180),
      0,
    ],
    trace = ikTrace("planar2", [0.6, 0.8], [target, 1, 0]),
    end = trace.at(-1)!;
  const labels =
    lesson === 46
      ? [
          "Client / publisher",
          pattern === "topic"
            ? "Typed message stream"
            : pattern === "service"
              ? "Request → response"
              : "Goal → feedback → result",
          pattern === "action"
            ? "Cancellation supported"
            : "No action goal lifecycle",
        ]
      : lesson === 47
        ? [
            "Declared node: controller",
            valid ? "kp: 8 (number)" : 'kp: "fast" (string)',
            valid ? "Parameter contract valid" : "Type mismatch: reject config",
          ]
        : lesson === 48
          ? [
              "Base frame",
              valid ? `Rz(${q}°), offset 1 m` : "Missing frame connection",
              valid
                ? `Tool [${pose[0].toFixed(3)},${pose[1].toFixed(3)},0] m`
                : "Transform unavailable",
            ]
          : lesson === 49
            ? [
                "Planner trajectory",
                valid ? "Joint/action names match" : "Interface names mismatch",
                active && valid
                  ? "Active controller receives goal"
                  : "Execution unavailable",
              ]
            : [
                "Declared target",
                [target.toFixed(2), "1", "0"].join(", ") + " m",
                end.error <= tolerance
                  ? "Position tolerance satisfied"
                  : `${end.status}: position fails`,
              ];
  return (
    <section
      className="ros-interface-explorer"
      aria-label="ROS interface teaching simulator"
    >
      <h3>D · Inspect an interface contract</h3>
      <p>
        This is a local deterministic teaching model. It does not start ROS,
        Gazebo or MoveIt processes.
      </p>
      <svg
        viewBox="0 0 720 140"
        role="img"
        aria-label={`Interface relationship: ${labels.join(" → ")}`}
      >
        <title>
          Follow each declared interface and inspect which condition permits the
          next stage.
        </title>
        {labels.map((label, i) => (
          <g key={i}>
            <rect
              x={10 + i * 240}
              y="30"
              width="220"
              height="70"
              rx="8"
              fill={i === 2 ? "#e8efff" : "#f3f7fb"}
              stroke="#9bb5dc"
            />
            <text x={20 + i * 240} y="60" fontSize="12">
              {label.slice(0, 31)}
            </text>
            <text x={20 + i * 240} y="80" fontSize="12">
              {label.slice(31)}
            </text>
            {i < 2 && (
              <text x={231 + i * 240} y="70" fontSize="18">
                →
              </text>
            )}
          </g>
        ))}
      </svg>
      <div className="physical-controls">
        {lesson === 46 ? (
          <label>
            Communication pattern
            <select
              aria-label="Communication pattern"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
            >
              <option>topic</option>
              <option>service</option>
              <option>action</option>
            </select>
          </label>
        ) : lesson === 50 ? (
          <>
            <label>
              Target X (m)
              <input
                aria-label="Capstone target X"
                type="range"
                min=".2"
                max="4"
                step=".01"
                value={target}
                onChange={(e) => setTarget(+e.target.value)}
              />
            </label>
            <label>
              Position tolerance (m)
              <input
                aria-label="Capstone position tolerance"
                type="number"
                min=".000001"
                max=".1"
                step=".001"
                value={tolerance}
                onChange={(e) => {
                  if (
                    e.target.valueAsNumber > 0 &&
                    e.target.valueAsNumber <= 0.1
                  )
                    setTolerance(e.target.valueAsNumber);
                }}
              />
            </label>
          </>
        ) : (
          <label>
            <input
              aria-label={
                lesson === 47
                  ? "Valid parameter type"
                  : lesson === 48
                    ? "Frame connection available"
                    : "Matching joint and action names"
              }
              type="checkbox"
              checked={valid}
              onChange={(e) => setValid(e.target.checked)}
            />
            {lesson === 47
              ? "Numeric kp instead of an incompatible string"
              : lesson === 48
                ? "Base-to-tool frame connection available"
                : "Joint and action names match"}
          </label>
        )}
        {lesson === 48 && (
          <label>
            Joint yaw (°)
            <input
              aria-label="ROS model joint yaw"
              type="range"
              min="-180"
              max="180"
              value={q}
              onChange={(e) => setQ(+e.target.value)}
            />
          </label>
        )}
        {lesson === 49 && (
          <label>
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Controller active
          </label>
        )}
      </div>
      <p role="status">
        {labels[2]}
        {lesson === 50
          ? `. Final position error ${end.error.toFixed(6)} m; tolerance ${tolerance} m. This tests position only; orientation, collision, effort and actual ROS execution remain separate requirements.`
          : lesson === 46
            ? ". Choose the pattern according to stream, bounded query or long-running cancellable task."
            : ". A plausible diagram cannot replace checking the actual runtime interface."}
      </p>
      {lesson === 49 && (
        <a
          href="https://control.ros.org/jazzy/doc/gz_ros2_control/doc/index.html"
          target="_blank"
          rel="noreferrer"
        >
          Official Jazzy gz_ros2_control configuration reference
        </a>
      )}
    </section>
  );
}

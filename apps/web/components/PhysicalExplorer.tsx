"use client";
import { useEffect, useState } from "react";
import {
  timeScaling,
  rodDynamics,
  controlTrace,
  initialControl,
} from "../lib/physical-models";
import CollapsibleControls from "./CollapsibleControls";
const f = (x: number) => x.toFixed(4);
export default function PhysicalExplorer({ lesson }: { lesson: number }) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const media = matchMedia("(max-width:650px)");
    const update = () => setCompact(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [u, setU] = useState(0.5),
    [duration, setDuration] = useState(2),
    [order, setOrder] = useState<"linear" | "cubic" | "quintic">(
      lesson === 32 ? "quintic" : lesson === 30 ? "linear" : "cubic",
    ),
    [q, setQ] = useState(Math.PI / 4),
    [qd, setQd] = useState(0.5),
    [qdd, setQdd] = useState(0),
    [mass, setMass] = useState(1),
    [length, setLength] = useState(1),
    [torque, setTorque] = useState(0),
    [expanded, setExpanded] = useState(true),
    [settings, setSettings] = useState({
      ...initialControl,
      gravity: lesson === 44,
      compensation: lesson === 44,
    }),
    [group, setGroup] = useState("Response");
  const trajectory = lesson <= 35,
    control = lesson >= 42,
    scale = timeScaling(u, duration, order),
    d = rodDynamics(mass, length, q, qd, qdd, torque),
    trace = control ? controlTrace(settings) : [],
    row = trace[Math.round(u * 800)],
    angle = trajectory ? (Math.PI / 2) * scale.s : control ? row.q : q,
    radius = 85,
    tip = [160 + radius * Math.cos(angle), 150 - radius * Math.sin(angle)];
  const samples = trajectory
    ? Array.from({ length: 101 }, (_, i) => ({
        x: i / 100,
        y: timeScaling(i / 100, duration, order).s,
      }))
    : control
      ? trace
          .filter((_, i) => i % 8 === 0)
          .map((r) => ({ x: r.t / 4, y: r.q / Math.max(0.1, settings.target) }))
      : Array.from({ length: 101 }, (_, i) => ({
          x: i / 100,
          y:
            rodDynamics(
              mass,
              length,
              -Math.PI + (2 * Math.PI * i) / 100,
              0,
              0,
              0,
            ).gravity /
            ((mass * 9.81 * length) / 2),
        }));
  const graphMin = Math.min(0, ...samples.map((p) => p.y)),
    graphMax = Math.max(1, ...samples.map((p) => p.y));
  const graphY = (value: number) =>
    185 - ((value - graphMin) / (graphMax - graphMin)) * 150;
  function number(
    label: string,
    value: number,
    set: (v: number) => void,
    min: number,
    max: number,
    step = 0.01,
  ) {
    return (
      <label>
        {label}
        <input
          aria-label={label}
          type="range"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => set(+e.target.value)}
        />
        <output>{f(value)}</output>
      </label>
    );
  }
  return (
    <section
      className="physical-explorer"
      aria-label="Causal engineering experiment"
    >
      <h3>D · Change the cause, inspect the response</h3>
      <div
        className={
          expanded ? "physical-unit" : "physical-unit controls-collapsed"
        }
      >
        <svg
          viewBox={compact ? "0 0 320 460" : "0 0 640 230"}
          role="img"
          aria-label={
            trajectory
              ? "Link motion and normalized trajectory graph"
              : control
                ? "Simulated link and feedback response over four seconds"
                : "Rigid rod and gravity torque versus angle"
          }
        >
          <title>
            {trajectory
              ? "Graph: normalized time horizontally, normalized joint position vertically."
              : control
                ? "Graph: time 0–4 seconds horizontally, angle divided by target vertically; dashed line is target."
                : "Graph: angle −π to π horizontally, gravity torque divided by mgL/2 vertically."}
          </title>
          <line x1="60" y1="150" x2="275" y2="150" stroke="#94a3b8" />
          <line x1="160" y1="40" x2="160" y2="200" stroke="#94a3b8" />
          <line
            x1="160"
            y1="150"
            x2={tip[0]}
            y2={tip[1]}
            stroke="#139e9a"
            strokeWidth="9"
          />
          <circle cx="160" cy="150" r="8" fill="#e4b425" />
          <circle cx={tip[0]} cy={tip[1]} r="6" fill="#d44453" />
          <text x="35" y="215" fontSize="15">
            X → · elevation about −Y · Z ↑
          </text>
          <g transform={compact ? "translate(-320 225)" : undefined}>
            <line
              x1="340"
              y1={graphY(0)}
              x2="620"
              y2={graphY(0)}
              stroke="#94a3b8"
            />
            <line x1="340" y1="25" x2="340" y2="205" stroke="#94a3b8" />
            {control && (
              <line
                x1="340"
                y1={graphY(1)}
                x2="620"
                y2={graphY(1)}
                stroke="#8793a4"
                strokeDasharray="5 4"
              />
            )}
            <polyline
              points={samples
                .map((s) => `${340 + 280 * s.x},${graphY(s.y)}`)
                .join(" ")}
              stroke="#8052c4"
              fill="none"
              strokeWidth="2"
            />
            <circle
              cx={
                340 +
                (trajectory || control ? u : (q + Math.PI) / (2 * Math.PI)) *
                  280
              }
              cy={graphY(
                trajectory
                  ? scale.s
                  : control
                    ? row.q / Math.max(0.1, settings.target)
                    : d.gravity / ((mass * 9.81 * length) / 2),
              )}
              r="5"
              fill="#d44453"
            />
            <text x="345" y="20" fontSize="14">
              Y range {f(graphMin)} to {f(graphMax)}
            </text>
            <text x="355" y="225" fontSize="15">
              {trajectory
                ? "t/T → · s(t) ↑"
                : control
                  ? "t/4 → · q/q* ↑"
                  : "q from −π to π → · τg/(mgL/2) ↑"}
            </text>
          </g>
        </svg>
        <CollapsibleControls
          expanded={expanded}
          onToggle={() => setExpanded(!expanded)}
          kind="experiment"
        >
          <div className="physical-controls">
            {trajectory ? (
              <>
                {number("Normalized time u", u, setU, 0, 1)}
                {number("Duration T (s)", duration, setDuration, 0.2, 8, 0.1)}
                <label>
                  Time law
                  <select
                    aria-label="Time law"
                    value={order}
                    onChange={(e) => setOrder(e.target.value as typeof order)}
                  >
                    <option>linear</option>
                    <option>cubic</option>
                    <option>quintic</option>
                  </select>
                </label>
              </>
            ) : control ? (
              <>
                <label>
                  Control inputs
                  <select
                    aria-label="Control inputs"
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                  >
                    {["Response", "Gains", "Actuator & sensor", "Plant"].map(
                      (x) => (
                        <option key={x}>{x}</option>
                      ),
                    )}
                  </select>
                </label>
                {group === "Response" && (
                  <>
                    {number("Response time fraction", u, setU, 0, 1)}
                    <label>
                      <input
                        type="checkbox"
                        checked={settings.feedback}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            feedback: e.target.checked,
                          })
                        }
                      />
                      Closed-loop feedback
                    </label>
                    <label>
                      <input
                        type="checkbox"
                        checked={settings.compensation}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            compensation: e.target.checked,
                          })
                        }
                      />
                      Gravity compensation
                    </label>
                  </>
                )}
                {group === "Gains" &&
                  (["kp", "ki", "kd"] as const).map((k) =>
                    number(
                      k.toUpperCase(),
                      settings[k],
                      (x) => setSettings({ ...settings, [k]: x }),
                      0,
                      k === "kp" ? 30 : 10,
                      0.1,
                    ),
                  )}
                {group === "Actuator & sensor" && (
                  <>
                    {number(
                      "Torque limit (N·m)",
                      settings.limit,
                      (x) => setSettings({ ...settings, limit: x }),
                      0.2,
                      20,
                      0.1,
                    )}
                    {number(
                      "Sensor quantization (rad)",
                      settings.quantization,
                      (x) => setSettings({ ...settings, quantization: x }),
                      0,
                      0.2,
                      0.005,
                    )}
                    {number(
                      "Sensor delay (s)",
                      settings.delay,
                      (x) => setSettings({ ...settings, delay: x }),
                      0,
                      0.3,
                      0.005,
                    )}
                  </>
                )}
                {group === "Plant" && (
                  <>
                    {number(
                      "Plant mass (kg)",
                      settings.mass,
                      (x) => setSettings({ ...settings, mass: x }),
                      0.2,
                      5,
                      0.1,
                    )}
                    <label>
                      <input
                        type="checkbox"
                        checked={settings.gravity}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            gravity: e.target.checked,
                          })
                        }
                      />
                      Enable gravity
                    </label>
                  </>
                )}
              </>
            ) : (
              <>
                <label>
                  Dynamics inputs
                  <select
                    aria-label="Dynamics inputs"
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                  >
                    <option>Response</option>
                    <option>Geometry</option>
                    <option>Motion & effort</option>
                  </select>
                </label>
                {group === "Response" &&
                  number("Rod angle q (rad)", q, setQ, -Math.PI, Math.PI)}
                {group === "Geometry" && (
                  <>
                    {number("Rod mass (kg)", mass, setMass, 0.2, 5, 0.1)}
                    {number("Rod length (m)", length, setLength, 0.2, 3, 0.1)}
                  </>
                )}
                {group === "Motion & effort" && (
                  <>
                    {number("Rod rate (rad/s)", qd, setQd, -2, 2)}
                    {number(
                      "Requested acceleration (rad/s²)",
                      qdd,
                      setQdd,
                      -3,
                      3,
                    )}
                    {number(
                      "Applied torque (N·m)",
                      torque,
                      setTorque,
                      -20,
                      20,
                      0.1,
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </CollapsibleControls>
      </div>
      {trajectory ? (
        <p data-testid="physical-result">
          For q₀=0,qf=π/2: q={f(angle)} rad; q̇={f((Math.PI / 2) * scale.sd)}{" "}
          rad/s; q̈={f((Math.PI / 2) * scale.sdd)} rad/s². Doubling T divides
          rate by 2 and acceleration by 4 at the same u. Linear endpoint rates
          jump when attached to a stationary hold.
        </p>
      ) : control ? (
        <>
          <p data-testid="physical-result">
            At t={f(row.t)} s: q={f(row.q)} rad; q̇={f(row.qd)} rad/s; error=
            {f(row.error)} rad; measured={f(row.measured)} rad; requested
            torque={f(row.command)} N·m; applied={f(row.torque)} N·m;{" "}
            {row.saturated ? "saturated" : "within torque limit"}.
          </p>
          <p>
            Final error {f(settings.target - trace.at(-1)!.q)} rad; saturated
            samples {trace.filter((r) => r.saturated).length}/{trace.length}.
            Controller: τcmd=Kp(q*−qmeasured)+Ki∫e dt−Kd q̇measured+optional
            gravity compensation. Plant: Iq̈=τ−0.15q̇−mgL/2 cos q. Conditional
            integration limits windup. This ideal simulation is not a physical
            controller or safety validation.
          </p>
        </>
      ) : (
        <p data-testid="physical-result">
          Centre L/2={f(d.centre)} m; pivot inertia mL²/3={f(d.inertia)} kg·m²;
          gravity term mgL/2 cos q={f(d.gravity)} N·m; K={f(d.kinetic)} J; V=
          {f(d.potential)} J. Inverse dynamics: required τ={f(d.required)} N·m.
          Forward dynamics under applied torque: q̈={f(d.acceleration)} rad/s².
          Positive elevation is from +X toward +Z, about −Y; gravity acts down
          world Z.
        </p>
      )}
    </section>
  );
}

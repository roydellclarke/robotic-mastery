"use client";
import AdeptBridge from "./AdeptBridge";
import { useEffect, useState } from "react";
import { fk, ik, jacobian, type RobotState } from "../lib/math";
import {
  skills,
  teaching,
  spectrum,
  velocity,
  question,
  record,
  evidence,
  emptyPortfolio,
  loadPortfolio,
  storageKey,
  type Skill,
  type Portfolio,
} from "../lib/mastery";
const starters = {
  fk: "import math\n\ndef forward_kinematics(q1, q2, l1, l2):\n    # Return [x, y] in metres. Angles are radians.\n    raise NotImplementedError\n",
  ik: "import math\n\ndef inverse_kinematics(x, y, l1, l2):\n    # Return both [q1, q2] branches; [] if unreachable.\n    raise NotImplementedError\n",
  jacobian:
    "import math\n\ndef geometric_jacobian(q1, q2, l1, l2):\n    # Return [[dx/dq1, dx/dq2], [dy/dq1, dy/dq2]].\n    raise NotImplementedError\n",
};
type Run = {
  status: string;
  tests?: { name: string; passed: boolean; message: string }[];
  stdout?: string;
  error?: string;
};
export default function MasteryWorkshop() {
  const [skill, setSkill] = useState<Skill>("fk"),
    [tab, setTab] = useState("Learn & experiment");
  const [s, setS] = useState<RobotState>({
    q1: 0.6,
    q2: 0.8,
    l1: 1.2,
    l2: 0.9,
  });
  const [target, setTarget] = useState({ x: 1, y: 1 }),
    [rates, setRates] = useState<[number, number]>([0.5, 0.2]);
  const [p, setP] = useState<Portfolio>(emptyPortfolio),
    [loaded, setLoaded] = useState(false),
    [saveError, setSaveError] = useState("");
  const [choice, setChoice] = useState(""),
    [feedback, setFeedback] = useState(""),
    [seed, setSeed] = useState(1),
    [answer, setAnswer] = useState(""),
    [submitted, setSubmitted] = useState(false),
    [review, setReview] = useState(false),
    [steps, setSteps] = useState<string[]>(["", "", ""]),
    [units, setUnits] = useState(""),
    [repair, setRepair] = useState("");
  const [source, setSource] = useState(starters.fk),
    [run, setRun] = useState<Run | null>(null),
    [busy, setBusy] = useState(false),
    [runner, setRunner] = useState("Checking isolated runner…");
  useEffect(() => {
    try {
      const saved = loadPortfolio(localStorage.getItem(storageKey));
      setP(saved);
      const requested = new URLSearchParams(location.search).get(
        "skill",
      ) as Skill;
      const initialSkill = skills.includes(requested) ? requested : "fk";
      setSkill(initialSkill);
      setSource(
        saved.drafts[initialSkill] ||
          starters[initialSkill === "singularity" ? "jacobian" : initialSkill],
      );
    } catch {}
    setLoaded(true);
    fetch("/api/code")
      .then((r) => r.json())
      .then((r) =>
        setRunner(
          r.available
            ? "Docker runner ready"
            : r.reason || "Runner unavailable",
        ),
      )
      .catch(() => setRunner("Optional Python API is offline"));
  }, []);
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem(storageKey, JSON.stringify(p));
      } catch {
        setSaveError(
          "Browser storage is full or unavailable. Export your work before leaving.",
        );
      }
  }, [p, loaded]);
  const data = teaching[skill],
    pose = fk(s),
    j = jacobian(s),
    sp = spectrum(s),
    v = velocity(s, rates),
    q = question(skill, seed),
    proof = evidence(p, skill);
  let branches: RobotState[] = [];
  try {
    branches = ik(target.x, target.y, s.l1, s.l2);
  } catch {}
  const derivation =
    skill === "fk"
      ? {
          labels: [
            "Elbow x (m)",
            "Second-link world angle (rad)",
            "Tool x (m)",
          ],
          values: [pose.elbow[0], s.q1 + s.q2, pose.tip[0]],
          unit: "m",
        }
      : skill === "ik"
        ? {
            labels: [
              "c₂ for target (1,1) with unit links",
              "Positive q₂ (rad)",
              "Corresponding q₁ (rad)",
            ],
            values: [0, Math.PI / 2, 0],
            unit: "rad",
          }
        : skill === "jacobian"
          ? {
              labels: [
                "J₁₁ at current posture",
                "J₁₂ at current posture",
                "Tool X velocity at current rates",
              ],
              values: [j[0][0], j[0][1], v[0]],
              unit: "m/rad",
            }
          : {
              labels: [
                "det J at current posture",
                "Rank at q₂=0",
                "Minimum singular value at q₂=0",
              ],
              values: [sp.det, 1, 0],
              unit: "m²/rad²",
            };
  const due = p.reviews.filter((r) => r.due <= Date.now());
  function add(
    kind: "derivation" | "transfer" | "retrieval" | "repair" | "code",
    passed: boolean,
    note: string,
  ) {
    setP((old) => record(old, { skill, kind, passed, note, at: Date.now() }));
  }
  function select(next: Skill) {
    setSkill(next);
    setChoice("");
    setFeedback("");
    setSubmitted(false);
    setAnswer("");
    setReview(false);
    setSource(
      p.drafts[next] || starters[next === "singularity" ? "jacobian" : next],
    );
    setRun(null);
    setSteps(["", "", ""]);
    setUnits("");
    setRepair("");
  }
  function assess() {
    const correct =
      answer.trim() !== "" &&
      Number.isFinite(Number(answer)) &&
      Math.abs(Number(answer) - q.answer) <= q.tolerance;
    setSubmitted(true);
    add(
      review ? "retrieval" : "transfer",
      correct,
      `Seed ${seed}: ${q.prompt} Submitted ${answer}`,
    );
    setFeedback(
      correct
        ? "Correct within 0.005. Explain your reasoning below."
        : "Check your construction, units and relative angles. This attempt is saved; use a new case to retry.",
    );
  }
  async function execute() {
    setBusy(true);
    setRun(null);
    try {
      const r = await fetch("/api/code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exercise: skill === "singularity" ? "jacobian" : skill,
          source,
        }),
      });
      const result = await r.json();
      setRun(result);
      if (["passed", "failed"].includes(result.status))
        add(
          "code",
          result.status === "passed",
          `${result.status}: ${result.tests?.length || 0} runner cases`,
        );
    } catch {
      setRun({
        status: "unavailable",
        error: "Python service could not be reached.",
      });
    } finally {
      setBusy(false);
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "robotics-mastery.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const px = (x: number) => 250 + x * 65,
    py = (y: number) => 220 - y * 65;
  // Frame the active experiment rather than leaving the arm tiny in an oversized world.
  const plotPoints: number[][] = [
    [250, 220],
    [px(pose.elbow[0]), py(pose.elbow[1])],
    [px(pose.tip[0]), py(pose.tip[1])],
  ];
  if (skill === "ik") {
    const r = (s.l1 + s.l2) * 65;
    plotPoints.push(
      [250 - r, 220 - r],
      [250 + r, 220 + r],
      [px(target.x), py(target.y)],
    );
  }
  if (skill === "jacobian" || skill === "singularity") {
    const rx = Math.hypot(...j[0]) * 28,
      ry = Math.hypot(...j[1]) * 28;
    plotPoints.push(
      [px(pose.tip[0]) - rx, py(pose.tip[1]) - ry],
      [px(pose.tip[0]) + rx, py(pose.tip[1]) + ry],
      [px(pose.tip[0]) + v[0] * 40, py(pose.tip[1]) - v[1] * 40],
    );
  }
  const bounds = {
    x: Math.min(...plotPoints.map((p) => p[0])) - 30,
    y: Math.min(...plotPoints.map((p) => p[1])) - 30,
    width: Math.max(
      160,
      Math.max(...plotPoints.map((p) => p[0])) -
        Math.min(...plotPoints.map((p) => p[0])) +
        60,
    ),
    height: Math.max(
      160,
      Math.max(...plotPoints.map((p) => p[1])) -
        Math.min(...plotPoints.map((p) => p[1])) +
        60,
    ),
  };
  return (
    <section className="mastery-workshop">
      <header>
        <span className="eyebrow">
          BUILD → DERIVE → IMPLEMENT → TRANSFER → RECALL
        </span>
        <h1>Robotics mastery workshop</h1>
        <p>
          One complete 2R learning sequence. Right-handed XY plane, +Z revolute
          axes, metres and radians. Each stage has its own task and diagnostic
          view.
        </p>
        <button className="outline-button" onClick={download}>
          Export workshop evidence
        </button>
      </header>
      {saveError && <p role="alert">{saveError}</p>}
      <div className="mastery-stages">
        {skills.map((key, i) => (
          <button
            className={skill === key ? "active" : ""}
            key={key}
            disabled={busy}
            onClick={() => select(key)}
          >
            {i + 1}. {teaching[key].title}
            <small>
              {evidence(p, key).transfer ? "Transfer ✓" : "Explore & practice"}
            </small>
          </button>
        ))}
      </div>
      <div className="mastery-review">
        <strong>{due.length} skills due for retrieval</strong>
        <span>
          Intervals: 1, 3, 7, 14, 30 days after successful checks. Incorrect
          answers return tomorrow.
        </span>
        {due.map((r) => (
          <button
            key={r.skill}
            onClick={() => {
              select(r.skill);
              setTab("Independent challenge");
              setReview(true);
              setSeed(Date.now() % 100000);
            }}
          >
            Recall {teaching[r.skill].title}
          </button>
        ))}
      </div>
      <nav className="mastery-tabs" aria-label="Workshop activities">
        {[
          "Learn & experiment",
          "Derivation checks",
          "Python practice",
          "Troubleshooting",
          "Independent challenge",
          "Evidence",
        ].map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => {
              setTab(t);
              setFeedback("");
              setChoice("");
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      <h2>{data.title}</h2>
      <p>
        <a
          href={`/?view=videos&lesson=${{ fk: 19, ik: 21, jacobian: 24, singularity: 27 }[skill]}`}
        >
          Watch related source videos
        </a>{" "}
        ·{" "}
        <a
          href={`/?lesson=${{ fk: 19, ik: 21, jacobian: 24, singularity: 27 }[skill]}`}
        >
          Read the full course lesson
        </a>
      </p>
      {skill === "jacobian" && (
        <p>
          <a href="/?lesson=23">
            New to velocity mapping? Start with the full angular-to-Cartesian
            walkthrough →
          </a>
        </p>
      )}
      {tab === "Learn & experiment" && (
        <>
          <div className="mastery-grid">
            <article>
              <AdeptBridge
                id={{ fk: 19, ik: 21, jacobian: 24, singularity: 27 }[skill]}
              />
              <span className="adept-letter">E · Example</span>
              <h3>Worked example</h3>
              <p>{data.worked}</p>
              <span className="adept-letter">P · Plain English</span>
              <h3>Build the idea</h3>
              <p>{data.concept}</p>
              <span className="adept-letter">T · Technical explanation</span>
              <h3>Build the mathematical relationship</h3>
              <ol>
                {data.steps.map((step) => (
                  <li key={step}>
                    <code>{step}</code>
                  </li>
                ))}
              </ol>
              <h3>Experiment</h3>
              <p>
                {skill === "fk"
                  ? "Change q₁, then q₂ separately. Predict which point stays fixed and observe the world angle of link two."
                  : skill === "ik"
                    ? "Move the target. Compare both elbow solutions, then move outside the workspace annulus."
                    : skill === "jacobian"
                      ? "Change joint rates and posture. The green arrow is Jq̇; the ellipse maps the unit circle of joint rates to tool velocity."
                      : "Straighten the elbow and watch the velocity ellipse collapse. Compare q₂=0 with a small nonzero angle."}
              </p>
            </article>
            <article className="workshop-live-panel">
              <div
                className="workshop-interaction interactive-unit"
                data-testid="workshop-interaction"
              >
                <svg
                  className="workshop-plot"
                  viewBox={`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`}
                  role="img"
                  aria-label={`${data.title} diagnostic visualization`}
                >
                  <defs>
                    <marker
                      id="velocity-arrow"
                      markerWidth="7"
                      markerHeight="7"
                      refX="5"
                      refY="3"
                      orient="auto"
                    >
                      <path d="M0,0 L0,6 L6,3 z" fill="#17815c" />
                    </marker>
                  </defs>
                  <line
                    x1={bounds.x}
                    y1="220"
                    x2={bounds.x + bounds.width}
                    y2="220"
                    stroke="#c8d2df"
                  />
                  <line
                    x1="250"
                    y1={bounds.y}
                    x2="250"
                    y2={bounds.y + bounds.height}
                    stroke="#c8d2df"
                  />
                  <text x={bounds.x + bounds.width - 18} y="212">
                    X
                  </text>
                  <text x="257" y={bounds.y + 18}>
                    Y
                  </text>
                  {skill === "ik" && (
                    <>
                      <circle
                        cx="250"
                        cy="220"
                        r={(s.l1 + s.l2) * 65}
                        fill="#dbe9ff"
                      />
                      <circle
                        cx="250"
                        cy="220"
                        r={Math.abs(s.l1 - s.l2) * 65}
                        fill="white"
                      />
                      {branches.map((b, i) => {
                        const z = fk(b);
                        return (
                          <polyline
                            key={i}
                            points={`250,220 ${px(z.elbow[0])},${py(z.elbow[1])} ${px(z.tip[0])},${py(z.tip[1])}`}
                            fill="none"
                            stroke={i ? "#b575d4" : "#5283d4"}
                            strokeWidth="4"
                            strokeDasharray="6 5"
                          />
                        );
                      })}
                      <circle
                        cx={px(target.x)}
                        cy={py(target.y)}
                        r="7"
                        fill="#d56a4a"
                      />
                    </>
                  )}
                  <polyline
                    points={`250,220 ${px(pose.elbow[0])},${py(pose.elbow[1])} ${px(pose.tip[0])},${py(pose.tip[1])}`}
                    fill="none"
                    stroke="#376cce"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  {[[0, 0], pose.elbow, pose.tip].map((a, i) => (
                    <circle
                      key={i}
                      cx={px(a[0])}
                      cy={py(a[1])}
                      r="7"
                      fill={i === 2 ? "#eaa341" : "#34435c"}
                    />
                  ))}
                  {(skill === "jacobian" || skill === "singularity") && (
                    <>
                      <polyline
                        points={Array.from({ length: 97 }, (_, i) => {
                          const w = velocity(s, [
                            Math.cos((i * Math.PI) / 48),
                            Math.sin((i * Math.PI) / 48),
                          ]);
                          return `${px(pose.tip[0]) + w[0] * 28},${py(pose.tip[1]) - w[1] * 28}`;
                        }).join(" ")}
                        fill="none"
                        stroke="#8b5ac7"
                        strokeWidth="2"
                      />
                      <line
                        x1={px(pose.tip[0])}
                        y1={py(pose.tip[1])}
                        x2={px(pose.tip[0]) + v[0] * 40}
                        y2={py(pose.tip[1]) - v[1] * 40}
                        stroke="#17815c"
                        strokeWidth="3"
                        markerEnd="url(#velocity-arrow)"
                      />
                    </>
                  )}
                </svg>
                <div
                  className="workshop-controls"
                  data-testid="workshop-controls"
                >
                  {(["q1", "q2", "l1", "l2"] as const).map((k) => (
                    <label className="workshop-field" key={k}>
                      {k} ({k[0] === "q" ? "rad" : "m"}){" "}
                      <output>{s[k].toFixed(3)}</output>
                      <input
                        aria-label={`Workshop ${k}`}
                        type="range"
                        min={k[0] === "q" ? -3.141593 : 0.2}
                        max={k[0] === "q" ? 3.141593 : 2}
                        step="0.001"
                        value={s[k]}
                        onChange={(e) =>
                          setS({ ...s, [k]: Number(e.target.value) })
                        }
                      />
                    </label>
                  ))}
                  {skill === "ik" && (
                    <>
                      <label>
                        Target x (m)
                        <input
                          aria-label="Target x"
                          type="number"
                          step="0.1"
                          value={target.x}
                          onChange={(e) =>
                            setTarget({ ...target, x: Number(e.target.value) })
                          }
                        />
                      </label>
                      <label>
                        Target y (m)
                        <input
                          aria-label="Target y"
                          type="number"
                          step="0.1"
                          value={target.y}
                          onChange={(e) =>
                            setTarget({ ...target, y: Number(e.target.value) })
                          }
                        />
                      </label>
                      <p>
                        {branches.length
                          ? "Two analytical branches (coincident at boundaries)"
                          : "Unreachable: target outside the workspace annulus"}
                      </p>
                      {branches.map((b, i) => (
                        <button key={i} onClick={() => setS(b)}>
                          Use branch {i + 1}: ({b.q1.toFixed(3)},{" "}
                          {b.q2.toFixed(3)}) rad
                        </button>
                      ))}
                    </>
                  )}
                  {(skill === "jacobian" || skill === "singularity") && (
                    <>
                      {rates.map((r, i) => (
                        <label className="workshop-field" key={i}>
                          Joint {i + 1} rate (rad/s): {r.toFixed(2)}
                          <input
                            aria-label={`Joint ${i + 1} rate`}
                            type="range"
                            min="-1"
                            max="1"
                            step="0.01"
                            value={r}
                            onChange={(e) =>
                              setRates(
                                i === 0
                                  ? [Number(e.target.value), rates[1]]
                                  : [rates[0], Number(e.target.value)],
                              )
                            }
                          />
                        </label>
                      ))}
                      <button onClick={() => setS({ ...s, q2: 0 })}>
                        Straighten elbow
                      </button>
                      <button onClick={() => setS({ ...s, q2: 0.03 })}>
                        Near singularity
                      </button>
                    </>
                  )}
                </div>
              </div>
              <p>
                Blue: arm · orange: tool
                {skill === "ik"
                  ? " · dashed: IK branches · red: target"
                  : skill !== "fk"
                    ? " · purple: unit-rate velocity ellipse · green: actual velocity"
                    : ""}
              </p>
              <dl className="workshop-stats">
                <dt>Tool position (m)</dt>
                <dd>
                  ({pose.tip[0].toFixed(4)}, {pose.tip[1].toFixed(4)})
                </dd>
                <dt>Second-link world angle (rad)</dt>
                <dd>{(s.q1 + s.q2).toFixed(4)}</dd>
                {(skill === "jacobian" || skill === "singularity") && (
                  <>
                    <dt>J (m/rad)</dt>
                    <dd>
                      {j
                        .map(
                          (row) =>
                            `[${row.map((n) => n.toFixed(4)).join(", ")}]`,
                        )
                        .join(" ")}
                    </dd>
                    <dt>Tool velocity (m/s)</dt>
                    <dd>{v.map((n) => n.toFixed(4)).join(", ")}</dd>
                    <dt>det J / rank</dt>
                    <dd>
                      {sp.det.toFixed(6)} / {sp.rank}
                    </dd>
                    <dt>σmax, σmin (m/rad)</dt>
                    <dd>
                      {sp.hi.toFixed(5)}, {sp.lo.toFixed(5)}
                    </dd>
                    <dt>Condition number</dt>
                    <dd>
                      {Number.isFinite(sp.condition)
                        ? sp.condition.toFixed(2)
                        : "∞ — singular"}
                    </dd>
                  </>
                )}
              </dl>
              <aside className="workshop-coach">
                <h3>Simulation-aware local coach</h3>
                <p>
                  {skill === "fk"
                    ? `Link two's world angle is ${(s.q1 + s.q2).toFixed(3)} rad. Hold q₁ fixed and change q₂: the elbow should remain at (${pose.elbow[0].toFixed(3)}, ${pose.elbow[1].toFixed(3)}) m.`
                    : skill === "ik"
                      ? branches.length
                        ? "Apply both branches and verify FK residuals. Why does the target alone fail to identify elbow posture?"
                        : "This target is unreachable. Calculate its distance and compare with the annulus radii before evaluating acos."
                      : sp.lo < 1e-8
                        ? "Rank is one. At this posture, identify the direction perpendicular to both Jacobian columns. That tool velocity is unavailable instantaneously."
                        : `σmin=${sp.lo.toFixed(4)}. Compare it with σmax=${sp.hi.toFixed(4)}; straightening the elbow makes inversion increasingly sensitive.`}
                </p>
                <small>
                  Deterministic diagnostics from the current simulation; no AI
                  provider required.
                </small>
              </aside>
            </article>
          </div>
        </>
      )}
      {tab === "Derivation checks" && (
        <article>
          <p>
            Work on paper first, then check the key construction. Convention: q₂
            is relative, trig arguments are radians, J entries are metres per
            radian.
          </p>
          <ol>
            {data.steps.map((x) => (
              <li key={x}>
                <code>{x}</code>
              </li>
            ))}
          </ol>
          <p>
            {skill === "fk"
              ? "Which angle belongs in the second-link world projection?"
              : skill === "ik"
                ? "What must the solver do before computing joint angles?"
                : skill === "jacobian"
                  ? "What is ∂x/∂q₂?"
                  : "What does rank loss mean physically?"}
          </p>
          <select
            aria-label="Derivation answer"
            value={choice}
            onChange={(e) => setChoice(e.target.value)}
          >
            <option value="">Choose your construction</option>
            {data.choices.map((c, i) => (
              <option value={i} key={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            disabled={choice === ""}
            onClick={() => {
              const pass = Number(choice) === data.correct;
              add(
                "derivation",
                pass,
                pass ? "Construction check passed" : data.diagnosis,
              );
              setFeedback(
                pass
                  ? "Construction correct. Full derivation still requires your explanation."
                  : `${data.diagnosis}. ${data.repair}`,
              );
            }}
          >
            Check construction
          </button>
          <h3>Step-by-step numerical workspace</h3>
          <p>
            Use the current experimental state (IK uses the stated unit-link
            example). Check intermediate quantities before the final result.
          </p>
          {derivation.labels.map((label, i) => (
            <label key={label}>
              {label}
              <input
                aria-label={label}
                type="number"
                step="any"
                value={steps[i]}
                onChange={(e) =>
                  setSteps(steps.map((x, k) => (k === i ? e.target.value : x)))
                }
              />
            </label>
          ))}
          <label>
            Units of{" "}
            {skill === "fk"
              ? "tool position"
              : skill === "ik"
                ? "joint angle"
                : skill === "jacobian"
                  ? "Jacobian entries"
                  : "Jacobian determinant"}
            <select
              aria-label="Derivation units"
              value={units}
              onChange={(e) => setUnits(e.target.value)}
            >
              <option value="">Choose units</option>
              {["m", "rad", "m/rad", "m²/rad²", "degrees"].map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              const errors = derivation.values
                .map((expected, i) =>
                  steps[i].trim() !== "" &&
                  Number.isFinite(Number(steps[i])) &&
                  Math.abs(Number(steps[i]) - expected) < 0.005
                    ? ""
                    : derivation.labels[i],
                )
                .filter(Boolean);
              if (units !== derivation.unit) errors.push("Units");
              const pass = !errors.length;
              add(
                "derivation",
                pass,
                pass
                  ? "Intermediate values and units verified"
                  : `Revisit: ${errors.join(", ")}`,
              );
              setFeedback(
                pass
                  ? "Intermediate values and units verified. Save the reasoning in your own words."
                  : `Revisit: ${errors.join(", ")}. Trace each link in its world frame and apply the derivative rules.`,
              );
            }}
          >
            Verify derivation steps and units
          </button>
          <h3>Explain the derivation</h3>
          <p>
            Explain each term, the frame it uses, and its units. This is saved
            as self-explanation evidence and is not automatically graded.
          </p>
          <textarea
            aria-label="Derivation explanation"
            value={p.explanations[skill] || ""}
            onChange={(e) =>
              setP({
                ...p,
                explanations: { ...p.explanations, [skill]: e.target.value },
              })
            }
            rows={6}
          />
        </article>
      )}
      {tab === "Python practice" && (
        <article>
          <p>
            {runner}. Your program runs only in a disposable Docker container:
            no network, no host files, bounded CPU, memory and time. Tests are
            formative checks, not proof against deliberate cheating.
          </p>
          <p>
            Use Python standard library only. Implement{" "}
            {skill === "ik"
              ? "inverse_kinematics(x,y,l1,l2), returning both branches and [] for unreachable targets"
              : skill === "fk"
                ? "forward_kinematics(q1,q2,l1,l2), returning [x,y]"
                : "geometric_jacobian(q1,q2,l1,l2), returning a 2×2 list"}
            .
          </p>
          <textarea
            className="workshop-code"
            aria-label="Python source"
            spellCheck={false}
            value={source}
            maxLength={16000}
            rows={16}
            disabled={busy}
            onChange={(e) => {
              setSource(e.target.value);
              setP({ ...p, drafts: { ...p.drafts, [skill]: e.target.value } });
            }}
          />
          <button disabled={busy || !source.trim()} onClick={execute}>
            {busy ? "Running isolated tests…" : "Run Python tests"}
          </button>
          <button
            onClick={() => {
              const code =
                starters[skill === "singularity" ? "jacobian" : skill];
              setSource(code);
              setP({ ...p, drafts: { ...p.drafts, [skill]: code } });
            }}
          >
            Reset starter
          </button>
          {run && (
            <div role="status">
              <h3>Execution: {run.status}</h3>
              {run.error && <p>{run.error}</p>}
              {run.tests?.map((t) => (
                <p key={t.name}>
                  {t.passed ? "✓" : "✗"} {t.name}: {t.message}
                </p>
              ))}
              {run.stdout && <pre>{run.stdout}</pre>}
            </div>
          )}
        </article>
      )}
      {tab === "Troubleshooting" && (
        <article>
          <h3>
            Fault injection:{" "}
            {skill === "fk"
              ? "the shoulder-frame bug"
              : skill === "ik"
                ? "the false reachable target"
                : skill === "jacobian"
                  ? "the wrong derivative"
                  : "the frozen-robot diagnosis"}
          </h3>
          <p>
            {skill === "fk"
              ? "Two unit links at (π/2,−π/2) report (0,0), but the observed tool is (1,1) m. The code uses x=cos(q₁)+cos(q₂)."
              : skill === "ik"
                ? "For two unit links and target (3,0), the solver clamps c₂ to 1 and returns a straight arm at (2,0)."
                : skill === "jacobian"
                  ? "The code uses J₁₂=l₂ cos(q₁+q₂). At q₁=q₂=0, it predicts X velocity from elbow motion, although the tool initially moves along Y."
                  : "At q₁=q₂=0 the dashboard declares “all motion impossible” because det J=0. A Y velocity command still moves the tool."}
          </p>
          <label>
            Diagnosis
            <select
              aria-label="Fault diagnosis"
              value={choice}
              onChange={(e) => setChoice(e.target.value)}
            >
              <option value="">Select cause</option>
              <option value="rounding">Floating-point rounding alone</option>
              <option value="model">{data.diagnosis}</option>
              <option value="units">Lengths must be in degrees</option>
            </select>
          </label>
          <label>
            {skill === "fk"
              ? "After repair, what is tool X for the stated case (m)?"
              : skill === "ik"
                ? "After repair, how many solutions should the unreachable target return?"
                : skill === "jacobian"
                  ? "After repair, what is J₁₂ for the stated straight-arm case?"
                  : "After repair, what rank should the stated Jacobian report?"}
            <input
              aria-label="Repaired regression result"
              type="number"
              step="any"
              value={repair}
              onChange={(e) => setRepair(e.target.value)}
            />
          </label>
          <button
            disabled={!choice || !repair.trim()}
            onClick={() => {
              const pass =
                choice === "model" &&
                Number.isFinite(Number(repair)) &&
                Math.abs(
                  Number(repair) -
                    (skill === "fk" || skill === "singularity" ? 1 : 0),
                ) < 0.001;
              add("repair", pass, pass ? data.repair : `Selected ${choice}`);
              setFeedback(
                pass
                  ? `Diagnosis confirmed. Repair: ${data.repair} Reproduce the corrected prediction in the experiment or Python panel.`
                  : "This symptom is a model/convention error. Compare each term with the physical construction.",
              );
            }}
          >
            Verify diagnosis and regression
          </button>
        </article>
      )}
      {tab === "Independent challenge" && (
        <article>
          <h3>{review ? "Delayed retrieval" : "Unfamiliar configuration"}</h3>
          <p>
            No hints or numerical simulation readouts in this panel. Record your
            own calculation, then compare after submission. Each case checks one
            numerical skill; an explanation and code check provide separate
            evidence.
          </p>
          <p className="workshop-question">{q.prompt}</p>
          <label>
            Your numerical answer
            <input
              aria-label="Independent numerical answer"
              type="number"
              step="any"
              value={answer}
              disabled={submitted}
              onChange={(e) => setAnswer(e.target.value)}
            />
          </label>
          <button disabled={submitted || !answer.trim()} onClick={assess}>
            Submit independent answer
          </button>
          {submitted && (
            <p>
              Reference result: {q.answer.toFixed(6)}. {data.steps.at(-1)}
            </p>
          )}
          <button
            onClick={() => {
              setSeed(seed + 1);
              setAnswer("");
              setSubmitted(false);
              setFeedback("");
            }}
          >
            New configuration
          </button>
          <p>
            Self-explanation:{" "}
            {p.explanations[skill]?.trim()
              ? "saved"
              : "pending — add it in Derivation checks"}
            .
          </p>
        </article>
      )}
      {tab === "Evidence" && (
        <article>
          <h3>{proof.label}</h3>
          <p>
            Evidence is local to this browser. Self-explanations need human
            review; these checks do not certify complete robotics mastery.
          </p>
          <ul>
            <li>
              Construction: {proof.derivation ? "demonstrated" : "pending"}
            </li>
            <li>
              Independent numerical transfer:{" "}
              {proof.transfer ? "demonstrated" : "pending"}
            </li>
            <li>
              Python implementation: {proof.code ? "tests passed" : "pending"}
            </li>
            <li>
              Fault diagnosis: {proof.repair ? "demonstrated" : "pending"}
            </li>
            <li>
              Explanation: {proof.explanation ? "saved, ungraded" : "pending"}
            </li>
            <li>
              Recall at least 24 hours after first success:{" "}
              {proof.retained ? "demonstrated" : "pending"}
            </li>
          </ul>
          <p>
            Next retrieval:{" "}
            {new Date(
              p.reviews.find((r) => r.skill === skill)?.due || Date.now(),
            ).toLocaleString()}{" "}
            · successful spaced checks:{" "}
            {p.reviews.find((r) => r.skill === skill)?.streak || 0}.
          </p>
          <h3>Misconception and attempt history</h3>
          {p.attempts
            .filter((a) => a.skill === skill)
            .slice(-20)
            .reverse()
            .map((a, i) => (
              <p key={i}>
                <strong>
                  {a.passed ? "Passed" : "Needs work"} · {a.kind}
                </strong>{" "}
                · {new Date(a.at).toLocaleString()}
                <br />
                {a.note}
              </p>
            ))}
        </article>
      )}
      {feedback && (
        <p role="status" className="workshop-feedback">
          {feedback}
        </p>
      )}
    </section>
  );
}

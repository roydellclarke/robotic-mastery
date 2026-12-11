"use client";
import { useId, useState } from "react";
import katex from "katex";
import { singleLink, rightAngleDifference } from "../lib/single-link";
import { courseMaterials } from "../lib/course";
const f = (n: number, d = 4) => (Math.abs(n) < 1e-10 ? 0 : n).toFixed(d);
function Equation({ tex }: { tex: string }) {
  return (
    <div
      className="course-equation"
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(tex, {
          displayMode: true,
          throwOnError: false,
          trust: false,
        }),
      }}
    />
  );
}
export default function VelocityPrimer() {
  const [degrees, setDegrees] = useState(90),
    [rate, setRate] = useState(0.5),
    [increment, setIncrement] = useState(0.1),
    [choice, setChoice] = useState(""),
    [checked, setChecked] = useState(false);
  const uid = useId().replace(/:/g, ""),
    s = singleLink(2, (degrees * Math.PI) / 180, rate),
    diff = rightAngleDifference(2, increment),
    ox = 280,
    oy = 200,
    scale = 52,
    tx = ox + s.x * scale,
    ty = oy - s.y * scale;
  function arrow(color: string, name: string, x2: number, y2: number) {
    return Math.hypot(x2 - tx, y2 - ty) < 0.001 ? null : (
      <line
        x1={tx}
        y1={ty}
        x2={x2}
        y2={y2}
        stroke={color}
        strokeWidth="4"
        markerEnd={`url(#${uid}-${name})`}
      />
    );
  }
  return (
    <div className="velocity-primer">
      <p className="adept-route">
        ADEPT: Analogy → Diagram → Example → Plain English → Technical
      </p>
      <p>
        Our question: how does a joint rotating in radians per second make a
        tool move in metres per second? We will build the connection rather than
        assume the velocity formula.
      </p>
      <section id="adept-analogy" className="course-section">
        <span className="adept-letter">A · Analogy</span>
        <h3>A clock hand with a moving tip</h3>
        <p>
          Imagine a clock with a two-metre-long hand. Its length stays fixed
          while it turns. The tip traces a circle, but its horizontal and
          vertical positions keep changing. We want to know how quickly its
          horizontal position is changing at one particular instant.
        </p>
        <p className="adept-boundary">
          <strong>Where the analogy stops:</strong> our positive joint direction
          is counterclockwise, unlike an ordinary clock. We model a rigid link
          with a fixed base; flexibility and motor dynamics are outside this
          example.
        </p>
      </section>
      <section id="adept-diagram" className="course-section">
        <span className="adept-letter">D · Diagram</span>
        <h3>Turn the joint; observe the two velocity components</h3>
        <p>
          Blue link: position. Red arrow: signed X velocity. Blue arrow: signed
          Y velocity. Green arrow: their combined, tangent velocity. The two
          component arrows start at the same tool point; a missing arrow means
          that component is zero.
        </p>
        <figure
          className="velocity-figure interactive-unit"
          data-testid="velocity-interaction"
        >
          <svg
            data-testid="velocity-visual"
            viewBox="100 20 360 360"
            role="img"
            aria-label="Concept diagram: a rotating two-metre link with tangent velocity and X and Y velocity components"
          >
            <defs>
              {[
                ["x", "#cc4458"],
                ["y", "#3072cb"],
                ["total", "#168263"],
              ].map(([name, color]) => (
                <marker
                  key={name}
                  id={`${uid}-${name}`}
                  markerWidth="7"
                  markerHeight="7"
                  refX="6"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0 0 L0 6 L7 3z" fill={color} />
                </marker>
              ))}
            </defs>
            <circle
              cx={ox}
              cy={oy}
              r={2 * scale}
              fill="none"
              stroke="#c4cede"
              strokeDasharray="6 5"
            />
            <line x1="65" y1={oy} x2="540" y2={oy} stroke="#aabbd2" />
            <line x1={ox} y1="15" x2={ox} y2="375" stroke="#aabbd2" />
            <text x="420" y={oy + 5}>
              +X
            </text>
            <text x={ox + 8} y="48">
              +Y
            </text>
            <path
              d={`M${tx} ${oy} V${ty} H${ox}`}
              fill="none"
              stroke="#b7c6dc"
              strokeDasharray="4 4"
            />
            <line
              x1={ox}
              y1={oy}
              x2={tx}
              y2={ty}
              stroke="#3b62af"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <circle cx={ox} cy={oy} r="9" fill="#2c3e59" />
            <circle cx={tx} cy={ty} r="7" fill="#d49b35" />
            {arrow("#168263", "total", tx + s.vx * 65, ty - s.vy * 65)}
            {arrow("#cc4458", "x", tx + s.vx * 65, ty)}
            {arrow("#3072cb", "y", tx, ty - s.vy * 65)}
          </svg>
          <div className="visual-controls" data-testid="velocity-controls">
            <div className="velocity-controls">
              <label>
                Joint angle q:{" "}
                <output>
                  {degrees}° = {f((degrees * Math.PI) / 180)} rad
                </output>
                <input
                  aria-label="Single-link joint angle"
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  value={degrees}
                  onChange={(e) => setDegrees(Number(e.target.value))}
                />
              </label>
              <label>
                Angular velocity q̇: <output>{f(rate, 2)} rad/s</output>
                <input
                  aria-label="Single-link angular velocity"
                  type="range"
                  min="-1"
                  max="1"
                  step="0.01"
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                />
              </label>
            </div>
            <div className="velocity-presets">
              {[0, 45, 90, 180, 270].map((q) => (
                <button type="button" key={q} onClick={() => setDegrees(q)}>
                  {q}°
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setDegrees(90);
                  setRate(0.5);
                }}
              >
                Reset velocity example
              </button>
            </div>
          </div>
          <figcaption>
            Viewed from +Z toward the XY plane. Position and velocity have
            different units, so their arrows use separate scales. When motion
            lies on one axis, the total and component arrows overlap. At 90° and
            a positive rate, the link points up while its tip moves left.
          </figcaption>
        </figure>
        <dl className="velocity-readouts">
          <dt>Horizontal position x</dt>
          <dd data-testid="single-x">{f(s.x)} m</dd>
          <dt>Vertical position y</dt>
          <dd>{f(s.y)} m</dd>
          <dt>Horizontal velocity ẋ</dt>
          <dd data-testid="single-vx">{f(s.vx)} m/s</dd>
          <dt>Vertical velocity ẏ</dt>
          <dd data-testid="single-vy">{f(s.vy)} m/s</dd>
          <dt>Total speed (nonnegative)</dt>
          <dd>{f(s.speed)} m/s</dd>
        </dl>
        <h4>Live calculation from the same state</h4>
        <Equation
          tex={`q=${degrees}^\\circ\\times\\frac{\\pi}{180}=${f((degrees * Math.PI) / 180)}\\;\\mathrm{rad}`}
        />
        <Equation
          tex={`x=2\\cos q=${f(s.x)}\\;\\mathrm{m},\\qquad \\frac{dx}{dq}=-2\\sin q=${f(s.jx)}\\;\\mathrm{m/rad}`}
        />
        <Equation
          tex={`\\dot x=(${f(s.jx)})(${f(rate, 2)})=${f(s.vx)}\\;\\mathrm{m/s}`}
        />
        <p>
          The display accepts degrees for familiarity, converts them to radians,
          and uses radians for differentiation. Positive rate means
          counterclockwise; a negative rate reverses the velocity arrows.
        </p>
      </section>
      <section id="worked-example" className="course-section">
        <span className="adept-letter">E · Example</span>
        <h3>A worked example, with every connection explained</h3>
        <p>
          <strong>Fixed worked case:</strong> a 2 m link points straight up,
          q=π/2 rad (90°), and turns counterclockwise at 0.5 rad/s. Find its
          horizontal velocity. The sliders above can explore other states; the
          steps below always use this stated case.
        </p>
        <h4>Step 1. Where does the position equation come from?</h4>
        <p>
          Drop a perpendicular from the tip to the X axis. This makes a right
          triangle: the link is the hypotenuse and the horizontal coordinate is
          the adjacent side. Cosine is adjacent divided by hypotenuse.
        </p>
        <Equation
          tex={
            "\\cos q=\\frac{\\text{adjacent}}{\\text{hypotenuse}}=\\frac{x}{2}\\quad\\Longrightarrow\\quad x=2\\cos q"
          }
        />
        <p>
          Multiplying both sides by the link length gives the horizontal
          position. At 90°, the link has no horizontal projection: x=0 m. A zero
          position does not imply a zero velocity; a tip can cross the Y axis
          while moving sideways.
        </p>
        <h4>Step 2. What does the derivative measure?</h4>
        <p>
          Read dx/dq as “how much horizontal position changes for a very small
          change in joint angle.” It measures position sensitivity in metres per
          radian. It has no “per second” yet, so it is not a velocity.
        </p>
        <Equation tex={"\\frac{dx}{dq}=\\frac{d}{dq}(2\\cos q)=-2\\sin q"} />
        <p>
          The constant 2 stays as a multiplier. The derivative of cosine is
          negative sine when its argument is in radians. The minus sign reflects
          what the picture shows: near the top of the circle, increasing the
          angle moves the tip left, toward smaller X values.
        </p>
        <h4>Step 3. Why is the sensitivity −2 at 90°?</h4>
        <p>
          Compare positions just before, at and just after 90°. Use the control
          to shrink the angle increment. These are finite position differences,
          not speeds.
        </p>
        <div
          className="derivative-interaction interactive-unit"
          data-testid="derivative-interaction"
        >
          <div className="velocity-table">
            <table>
              <caption>
                Position around the top of the circle, with link length 2 m
              </caption>
              <thead>
                <tr>
                  <th>Joint angle</th>
                  <th>X position (m)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{f(90 - increment, 3)}°</td>
                  <td>{f(diff.before, 7)}</td>
                </tr>
                <tr>
                  <td>90°</td>
                  <td>0</td>
                </tr>
                <tr>
                  <td>{f(90 + increment, 3)}°</td>
                  <td>{f(diff.after, 7)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <label>
            Small angular increment: {f(increment, 3)}°
            <input
              aria-label="Derivative angular increment"
              type="range"
              min="0.001"
              max="5"
              step="0.001"
              value={increment}
              onChange={(e) => setIncrement(Number(e.target.value))}
            />
          </label>
          <p data-testid="difference-slope">
            Estimated derivative: {f(diff.slope, 6)} m/rad. The calculation uses
            full precision; the displayed numbers are rounded.
          </p>
        </div>
        <Equation
          tex={`\\Delta q=${f(increment, 3)}^\\circ\\times\\frac{\\pi}{180}=${f(diff.h, 8)}\\;\\mathrm{rad}`}
        />
        <Equation
          tex={`\\frac{\\Delta x}{\\Delta q}=\\frac{${f(diff.delta, 8)}\\;\\mathrm{m}}{${f(diff.h, 8)}\\;\\mathrm{rad}}=${f(diff.slope, 6)}\\;\\mathrm{m/rad}`}
        />

        <p>
          At a 0.1° increment, X falls by about 0.00349 m while the angle grows
          by about 0.001745 rad. A negative position change divided by a
          positive angle change gives a negative sensitivity. As the increment
          approaches zero, this ratio approaches −2.
        </p>
        <Equation
          tex={
            "\\left.\\frac{dx}{dq}\\right|_{q=\\pi/2}=-2\\sin(\\pi/2)=-2(1)=-2\\;\\mathrm{m/rad}"
          }
        />
        <h4>Step 4. Introduce time: why multiply?</h4>
        <p>
          There are two connected changes. Each small radian of joint motion
          changes horizontal position by approximately −2 m at this posture. The
          joint supplies those radians at 0.5 rad each second. Position change
          per radian multiplied by radians per second gives position change per
          second.
        </p>
        <Equation
          tex={
            "\\frac{dx}{dt}=\\frac{dx}{dq}\\frac{dq}{dt}=\\left(-2\\;\\frac{\\mathrm m}{\\mathrm{rad}}\\right)\\left(0.5\\;\\frac{\\mathrm{rad}}{\\mathrm s}\\right)=-1\\;\\frac{\\mathrm m}{\\mathrm s}"
          }
        />
        <p>
          The radians cancel as labelled units. This is the chain rule: time
          changes the angle, and the angle changes the position. The dot in ẋ
          means a derivative with respect to time.
        </p>
        <div className="course-result">
          <p>
            <strong>ẋ = −1 m/s.</strong> The tip is moving horizontally to the
            left at 1 m/s at this instant. Its vertical velocity is zero. This
            does not mean its future path is a straight horizontal line; the
            link continues around its circle.
          </p>
        </div>
        <h4>Compare a different posture and rate</h4>
        <p>
          With the link along +X, the horizontal sensitivity is zero. At a rate
          of 0.3 rad/s, the vertical velocity is 2×0.3=0.6 m/s.
        </p>
        <p>{courseMaterials[23].example.result}</p>
      </section>
      <section id="physical-idea" className="course-section">
        <span className="adept-letter">P · Plain English</span>
        <h3>Time changes the angle; the angle changes position</h3>
        <p>{courseMaterials[23].why}</p>
        <p>
          The joint tells us how quickly the link turns. Geometry tells us how
          much of that turning becomes horizontal motion and how much becomes
          vertical motion. Combining the two tells us how quickly the tip moves
          in each direction.
        </p>
        <p>
          Keep the angular rate at 0.5 rad/s and compare the angles below. The
          signed X velocity changes with posture, even though the total tip
          speed remains 1 m/s for this single rigid link.
        </p>
        <div className="velocity-table">
          <table>
            <caption>
              A 2 m link at constant positive angular velocity 0.5 rad/s
            </caption>
            <thead>
              <tr>
                <th>Angle</th>
                <th>Signed X velocity (m/s)</th>
                <th>Signed Y velocity (m/s)</th>
                <th>Total speed (m/s)</th>
              </tr>
            </thead>
            <tbody>
              {[0, 30, 45, 60, 90, 120, 180, 270].map((angle) => {
                const v = singleLink(2, (angle * Math.PI) / 180, 0.5);
                return (
                  <tr key={angle}>
                    <td>{angle}°</td>
                    <td>{f(v.vx, 3)}</td>
                    <td>{f(v.vy, 3)}</td>
                    <td>{f(v.speed, 3)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p>
          At 0°, motion is entirely upward. At 90°, it is entirely leftward. At
          45°, it has both components. A negative component describes direction;
          a speed magnitude is never negative.
        </p>
      </section>
      <section id="derivation" className="course-section">
        <span className="adept-letter">T · Technical explanation</span>
        <h3>The position Jacobian converts joint rate to tool velocity</h3>
        <p>
          The full planar position is a column containing X and Y. Differentiate
          each coordinate with respect to q, then multiply the resulting column
          by the joint rate.
        </p>
        <Equation
          tex={
            "\\mathbf p(q)=\\begin{bmatrix}2\\cos q\\\\2\\sin q\\end{bmatrix},\\qquad J_p(q)=\\frac{d\\mathbf p}{dq}=\\begin{bmatrix}-2\\sin q\\\\2\\cos q\\end{bmatrix}"
          }
        />
        <Equation
          tex={
            "\\dot{\\mathbf p}=J_p(q)\\dot q,\\qquad\\left.\\dot{\\mathbf p}\\right|_{q=\\pi/2}=\\begin{bmatrix}-2\\\\0\\end{bmatrix}(0.5)=\\begin{bmatrix}-1\\\\0\\end{bmatrix}\\;\\mathrm{m/s}"
          }
        />
        <div className="velocity-table">
          <table>
            <caption>Symbols and labelled SI units</caption>
            <thead>
              <tr>
                <th>Symbol</th>
                <th>Meaning</th>
                <th>Units</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["x, y", "Horizontal and vertical position", "m"],
                ["q", "Joint angle", "rad"],
                ["q̇ = dq/dt", "Angular velocity", "rad/s"],
                [
                  "Jₚ = dp/dq",
                  "Position sensitivity to the joint angle",
                  "m/rad",
                ],
                ["ẋ, ẏ", "Cartesian velocity components", "m/s"],
              ].map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, i) =>
                    i === 0 ? (
                      <th scope="row" key={i}>
                        {cell}
                      </th>
                    ) : (
                      <td key={i}>{cell}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          This is a 2×1 position Jacobian: two position coordinates and one
          joint variable. It does not include tool angular velocity. For several
          joints, a Jacobian has one column per joint and the tool velocity is
          the sum of their rate-weighted contributions.
        </p>
        <p>
          Here x depends on just one variable q, so we use dx/dq. When other
          joint variables are present, ∂x/∂qᵢ means changing joint i while
          holding the others fixed. Radians are dimensionless ratios in SI, but
          retaining the “rad” label makes the chain-rule conversion clear.
        </p>
        <h4>Test your intuition before using the formula</h4>
        <p>
          At 0°, the link lies along +X and rotates counterclockwise at 0.5
          rad/s. What is its instantaneous X velocity?
        </p>
        <label htmlFor={`${uid}-intuition`}>Your prediction</label>
        <select
          id={`${uid}-intuition`}
          value={choice}
          onChange={(e) => {
            setChoice(e.target.value);
            setChecked(false);
          }}
        >
          <option value="">Choose before checking</option>
          <option value="1">1 m/s</option>
          <option value="-1">−1 m/s</option>
          <option value="0">0 m/s</option>
        </select>
        <button
          type="button"
          disabled={!choice}
          onClick={() => setChecked(true)}
        >
          Check velocity intuition
        </button>
        {checked && (
          <p role="status" aria-label="Velocity intuition feedback">
            {choice === "0"
              ? "Correct."
              : "Revisit the direction of the tangent."}{" "}
            At 0°, the tip initially moves upward, so X velocity is zero and Y
            velocity is +1 m/s. Select 0° in the diagram to verify. This is a
            practice check, not mastery evidence.
          </p>
        )}
        <p>
          <strong>Keep this connection:</strong> forward kinematics tells you
          where the tool is. The Jacobian tells you how sensitive that position
          is to joint movement. Multiplying by joint rate tells you its
          velocity.
        </p>
      </section>
    </div>
  );
}

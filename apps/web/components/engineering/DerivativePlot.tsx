"use client";
export default function DerivativePlot({ q, h }: { q: number; h: number }) {
  const f = (a: number) => 2 * Math.cos(a),
    x = (a: number) => 30 + ((a + Math.PI) / (2 * Math.PI)) * 440,
    y = (v: number) => 130 - v * 48;
  const points = Array.from({ length: 201 }, (_, i) => {
      const a = -Math.PI + (i * Math.PI) / 100;
      return `${x(a)},${y(f(a))}`;
    }).join(" "),
    slope = -2 * Math.sin(q);
  return (
    <svg
      viewBox="0 0 500 260"
      role="img"
      aria-label="Position versus joint angle: cosine curve, finite secant and local tangent"
    >
      <title>
        Graph axes: angle q in radians horizontally; X position in metres
        vertically. Grey secant joins q and q+h; purple line is the tangent at
        q.
      </title>
      <line x1="30" y1="130" x2="480" y2="130" stroke="#94a3b8" />
      <line x1={x(0)} y1="20" x2={x(0)} y2="235" stroke="#94a3b8" />
      <polyline points={points} fill="none" stroke="#139e9a" strokeWidth="3" />
      <line
        x1={x(q - 0.7)}
        y1={y(f(q) - 0.7 * slope)}
        x2={x(q + 0.7)}
        y2={y(f(q) + 0.7 * slope)}
        stroke="#8052c4"
        strokeWidth="3"
      />
      <line
        x1={x(q)}
        y1={y(f(q))}
        x2={x(q + h)}
        y2={y(f(q + h))}
        stroke="#64748b"
        strokeWidth="4"
      />
      <circle cx={x(q)} cy={y(f(q))} r="4" fill="#8052c4" />
      <circle cx={x(q + h)} cy={y(f(q + h))} r="4" fill="#64748b" />
      <text x="325" y="250" fontSize="13">
        q (rad) →
      </text>
      <text x="15" y="15" fontSize="13">
        x (m)
      </text>
      <text x="32" y="245" fontSize="12">
        −π
      </text>
      <text x="450" y="245" fontSize="12">
        π
      </text>
    </svg>
  );
}

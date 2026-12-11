# Simulation engine
Pure FK and framePose state → R3F scene → live readouts. Robot joint groups implement q1 then translation l1 then q2 then translation l2. Geometry endpoints derive from that same hierarchy and lengths. Frame pose uses RzRyRx matching the matrix calculator.
Canvas uses perspective camera, OrbitControls, Grid and semantic HTML controls. Camera presets are perspective views, not orthographic projection. Animation changes visible state at 25 Hz; values are bounded. Pause/reset/step are exposed. Scene has no force or collision solver.
A WebGL error boundary preserves numerical controls when rendering fails; richer assistive descriptions are next. The numerical interface remains essential for learning without spatial colour cues.

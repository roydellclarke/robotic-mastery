/** Concise source notes; original exercises below are not a video transcript. */
export const chapterTwoSources = [
  {
    section: "2.1",
    title: "Degrees of freedom of a rigid body",
    url: "https://modernrobotics.northwestern.edu/nu-gm-book-resource/2-1-degrees-of-freedom-of-a-rigid-body/",
    brief:
      "Configuration specifies a system’s arrangement; its independent local coordinates determine its degrees of freedom. Rigid shape introduces distance constraints. A spatial rigid body has six freedoms, while a planar body has three. Two unrestricted revolute coordinates form a two-dimensional configuration space even though the arm moves in ordinary space.",
    videoId: "z29hYlagOYM",
  },
  {
    section: "2.2",
    title: "Degrees of freedom of a robot",
    url: "https://modernrobotics.northwestern.edu/nu-gm-book-resource/2-2-degrees-of-freedom-of-a-robot/",
    brief:
      "Joints restrict relative link motion. Mobility can be counted from body freedoms minus joint constraints. Grübler’s formula includes the ground among links and assumes independent constraints; special geometry or redundant constraints can invalidate a naive count.",
  },
  {
    section: "2.3.1",
    title: "Configuration-space topology",
    url: "https://modernrobotics.northwestern.edu/nu-gm-book-resource/2-3-1-configuration-space-topology/",
    brief:
      "Dimension and topology describe different properties. An unrestricted revolute coordinate wraps around a circle. Two such coordinates form a torus; cutting it into an angle square introduces coordinate seams without introducing a physical jump.",
  },
  {
    section: "2.4",
    title: "Configuration and velocity constraints",
    url: "https://modernrobotics.northwestern.edu/nu-gm-book-resource/2-4-configuration-and-velocity-constraints/",
    brief:
      "Holonomic constraints restrict configurations. Differentiating them gives velocity restrictions. Some velocity restrictions, such as ideal no-sideways car motion, are nonholonomic: they limit instantaneous movement without reducing the configuration-space dimension in the same way.",
  },
  {
    section: "2.5",
    title: "Task space and workspace",
    url: "https://modernrobotics.northwestern.edu/nu-gm-book-resource/2-5-task-space-and-workspace/",
    brief:
      "Task space describes the variables relevant to a task. Workspace describes attainable end-effector configurations for a particular robot. Joint configuration, desired task coordinates and reachable tool poses therefore need separate definitions.",
  },
];
export const dofChecks = [
  {
    id: "pinned-point",
    question:
      "An ordinary rigid object is free in 3D. One body point is fixed at a world location, with no orientation restriction. How many configuration DOF remain?",
    options: ["0", "1", "3", "6"],
    answer: "3",
    reason:
      "Fixing that point removes its three translational freedoms. The body can still take any orientation about the fixed point: three rotational freedoms.",
  },
  {
    id: "pinned-line",
    question:
      "Two distinct body points are fixed at their compatible world locations. How many rotational DOF remain?",
    options: ["0", "1", "2", "3"],
    answer: "1",
    reason:
      "Both locations fix the direction of the line joining them. The object can still spin about that line. Fixing two points does not generally fix orientation completely.",
  },
  {
    id: "collinear",
    question:
      "A third fixed point lies on the same line as the first two. How many DOF remain?",
    options: ["0", "1", "2", "3"],
    answer: "1",
    reason:
      "The third point on that same axis stays fixed during spin about the axis. Its added location does not eliminate the remaining freedom.",
  },
  {
    id: "noncollinear",
    question:
      "Instead, the third fixed point is off the line joining the first two. How many continuous DOF remain?",
    options: ["0", "1", "2", "3"],
    answer: "0",
    reason:
      "Rotation about the first-two-point axis would move the third point. With three compatible noncollinear point locations fixed, no continuous rigid motion remains.",
  },
  {
    id: "holonomic-car",
    question:
      "A car chassis stays in a plane and cannot slide sideways instantaneously. How many coordinates are needed for its configuration?",
    options: ["1", "2", "3", "6"],
    answer: "3",
    reason:
      "Its planar configuration uses X, Y and heading. A no-sideways velocity restriction does not remove one of those three configuration coordinates.",
  },
  {
    id: "singular-arm",
    question:
      "A planar open 2R arm reaches a straight configuration, where its XY velocity Jacobian has rank one. How many joint-configuration DOF does the mechanism still have?",
    options: ["0", "1", "2", "3"],
    answer: "2",
    reason:
      "Both joints remain independent coordinates. Rank one describes the instantaneous tool-velocity map at that pose, not a permanent removal of a joint coordinate.",
  },
  {
    id: "wrapped-angle",
    question:
      "An unrestricted revolute joint moves from +179° to −179° by the shortest route. What is the rotation magnitude?",
    options: ["2°", "180°", "358°"],
    answer: "2°",
    reason:
      "The angle coordinate has a seam at ±180°. Crossing that seam is a two-degree physical rotation, despite a raw numerical difference of −358°.",
  },
];
/** Rank of finite real rows by scaled Gaussian elimination. Educational small matrices only. */
export function constraintRank(rows: number[][], columns: number) {
  if (!Number.isInteger(columns) || columns < 1)
    throw new RangeError("Columns must be positive");
  if (
    rows.some(
      (row) => row.length !== columns || row.some((v) => !Number.isFinite(v)),
    )
  )
    throw new RangeError("Invalid constraint matrix");
  const a = rows.map((row) => {
    const scale = Math.max(...row.map(Math.abs));
    return scale ? row.map((v) => v / scale) : [...row];
  });
  let rank = 0;
  for (let col = 0; col < columns && rank < a.length; col++) {
    let pivot = rank;
    for (let row = rank + 1; row < a.length; row++)
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    if (Math.abs(a[pivot][col]) < 1e-10) continue;
    [a[rank], a[pivot]] = [a[pivot], a[rank]];
    const divisor = a[rank][col];
    for (let k = col; k < columns; k++) a[rank][k] /= divisor;
    for (let row = rank + 1; row < a.length; row++) {
      const factor = a[row][col];
      for (let k = col; k < columns; k++) a[row][k] -= factor * a[rank][k];
    }
    rank++;
  }
  return rank;
}
export function angularDifferenceDegrees(from: number, to: number) {
  return ((((to - from + 180) % 360) + 360) % 360) - 180;
}

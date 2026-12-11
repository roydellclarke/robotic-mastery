import crawled from "./video-catalog.json";
import supplemental from "./supplemental-videos.json";
export type RoboticsVideo = {
  id: string;
  title: string;
  chapter: string;
  publisher: string;
  kind: "video" | "playlist";
  videoId?: string;
  playlistId?: string;
  youtubeUrl: string;
  sourceUrl: string;
  transcriptAvailable: boolean;
  transcriptUrl: string | null;
  verification: string;
  duration?: string | null;
  note?: string;
  verificationSourceUrl?: string;
  collection: "modern" | "supplemental";
  lessonIds: number[];
};
/** Curriculum associations are academy editorial mappings, not claims by the video publisher. */
export function relatedLessons(title: string, chapter: string): number[] {
  const t = title.toLowerCase();
  if (chapter === "Python tools") return [19, 20, 21, 28];
  if (chapter.includes("MoveIt")) return [49, 50];
  if (t.includes("degrees of freedom")) return [7, 15];
  if (
    t.includes("configuration space") ||
    t.includes("task space") ||
    t.includes("workspace")
  )
    return [16];
  if (t.includes("configuration and velocity")) return [7, 23];
  if (t.includes("rotation matrices")) return [10, 11];
  if (t.includes("exponential coordinates of rotation")) return [12];
  if (t.includes("angular velocities")) return [23, 25];
  if (t.includes("homogeneous transformation")) return [14];
  if (t.includes("twists") || t.includes("exponential coordinates of rigid"))
    return [20, 23];
  if (t.includes("wrenches") || t.includes("statics of open")) return [37];
  if (t.includes("singularities") || t.includes("manipulability")) return [27];
  if (t.includes("jacobian")) return [24, 25, 26];
  if (t.includes("numerical inverse")) return [28, 29];
  if (t.includes("inverse kinematics")) return [21, 22];
  const number = Number(chapter.match(/Chapter (\d+)/)?.[1]);
  const mapping: Record<number, number[]> = {
    2: [7, 16],
    3: [8, 9, 10, 14],
    4: [19, 20],
    5: [23, 24, 27],
    6: [21, 28, 29],
    7: [7, 22],
    8: [36, 37, 38, 39, 40, 41],
    9: [30, 31, 32, 33, 35],
    10: [34, 35],
    11: [42, 43, 44, 45],
    12: [50],
  };
  return mapping[number] ?? [];
}
export const roboticsVideos: RoboticsVideo[] = [
  ...crawled.videos.map((v) => ({ ...v, collection: "modern" as const })),
  ...supplemental.videos.map((v) => ({
    ...v,
    collection: "supplemental" as const,
  })),
].map((v) => ({
  ...v,
  lessonIds: relatedLessons(v.title, v.chapter),
})) as RoboticsVideo[];
export const videoCatalogInfo = {
  crawledAt: crawled.crawledAt,
  pagesChecked: crawled.pagesChecked,
  failures: crawled.failures,
  recoveries: crawled.recoveries,
  sourceIndex: crawled.sourceIndex,
};
export function filterVideos({
  query = "",
  chapter = "All chapters",
  collection = "all",
  kind = "all",
  lessonId,
}: {
  query?: string;
  chapter?: string;
  collection?: string;
  kind?: string;
  lessonId?: number;
} = {}) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return roboticsVideos.filter(
    (video) =>
      (collection === "all" || video.collection === collection) &&
      (chapter === "All chapters" || video.chapter === chapter) &&
      (kind === "all" || video.kind === kind) &&
      (!lessonId || video.lessonIds.includes(lessonId)) &&
      terms.every((term) =>
        `${video.title} ${video.chapter} ${video.publisher}`
          .toLowerCase()
          .includes(term),
      ),
  );
}
export function videoEmbedUrl(video: RoboticsVideo) {
  if (
    video.kind === "playlist" &&
    video.playlistId &&
    /^[A-Za-z0-9_-]+$/.test(video.playlistId)
  )
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${video.playlistId}`;
  if (
    video.kind === "video" &&
    video.videoId &&
    /^[A-Za-z0-9_-]{11}$/.test(video.videoId)
  )
    return `https://www.youtube-nocookie.com/embed/${video.videoId}`;
  throw new Error("Invalid video identifier");
}
export function studyPrompt(video: RoboticsVideo) {
  const title = video.title.toLowerCase();
  if (title.includes("jacobian"))
    return "Derive one Jacobian column yourself. Change one joint by a small amount and compare the predicted tool displacement with forward kinematics.";
  if (title.includes("singular") || title.includes("manipulability"))
    return "Identify a tool-motion direction that becomes difficult or unavailable. Explain how singular values would reveal it.";
  if (title.includes("inverse kinematics"))
    return "Write the residual and stopping criterion. Verify a candidate solution using forward kinematics and explain what failure does and does not prove.";
  if (video.chapter.includes("Dynamics"))
    return "Name the modelling assumptions and units. Check a static or zero-velocity limit before trusting the full equation.";
  if (video.chapter.includes("Trajectory"))
    return "Check the start and end position, velocity and acceleration. Predict how doubling duration changes each derivative.";
  if (video.chapter.includes("Control"))
    return "Predict the response to one disturbance or gain change. Explain the roles of plant dynamics, feedback and actuator limits.";
  if (video.chapter.includes("Planning"))
    return "Give an example where valid start and goal configurations have an invalid path between them. Explain how you would detect it.";
  if (video.chapter.includes("Mobile"))
    return "Declare wheel and body frames, then derive a simple motion case. Distinguish configuration freedoms from instantaneous velocity restrictions.";
  if (video.chapter.includes("MoveIt"))
    return "Trace a planned trajectory through execution and feedback. Check which commands belong to the recorded ROS version before applying them.";
  return "Pause before the worked result. Predict it, reconstruct the reasoning in your own words, and test one changed input with an independent calculation.";
}

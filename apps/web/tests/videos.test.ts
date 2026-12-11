import { describe, it, expect } from "vitest";
import {
  roboticsVideos,
  filterVideos,
  videoCatalogInfo,
  videoEmbedUrl,
  relatedLessons,
} from "../lib/videos";
describe("crawled robotics video catalogue", () => {
  it("accounts for all discovered source pages with no unresolved crawl failures", () => {
    expect(videoCatalogInfo.pagesChecked).toBe(110);
    expect(videoCatalogInfo.failures).toHaveLength(0);
    expect(
      roboticsVideos.filter(
        (v) => v.collection === "modern" && v.kind === "video",
      ),
    ).toHaveLength(97);
    expect(roboticsVideos.filter((v) => v.kind === "playlist")).toHaveLength(
      13,
    );
    expect(
      roboticsVideos.filter((v) => v.collection === "supplemental"),
    ).toHaveLength(7);
    expect(new Set(roboticsVideos.map((v) => v.id)).size).toBe(
      roboticsVideos.length,
    );
  });
  it("distinguishes playlists from the first videos they play", () => {
    const playlist = roboticsVideos.find(
      (v) => v.title === "Chapter 2 Autoplay",
    )!;
    expect(playlist.kind).toBe("playlist");
    expect(videoEmbedUrl(playlist)).toContain("/videoseries?list=");
    const lesson = roboticsVideos.find((v) => v.videoId === "z29hYlagOYM")!;
    expect(lesson.kind).toBe("video");
    expect(videoEmbedUrl(lesson)).toBe(
      "https://www.youtube-nocookie.com/embed/z29hYlagOYM",
    );
  });
  it("has safe canonical media and source links for every entry", () => {
    for (const video of roboticsVideos) {
      expect(video.youtubeUrl).toMatch(
        /^https:\/\/www\.youtube\.com\/(watch\?v=|playlist\?list=)/,
      );
      expect(video.sourceUrl).toMatch(/^https:\/\//);
      expect(videoEmbedUrl(video)).toMatch(
        /^https:\/\/www\.youtube-nocookie\.com\/embed\//,
      );
      if (video.transcriptAvailable)
        expect(video.transcriptUrl).toMatch(
          /^https:\/\/modernrobotics\.northwestern\.edu\//,
        );
    }
  });
  it("filters titles, publishers, chapters, media types and editorial lesson associations", () => {
    const result = filterVideos({ query: "homogeneous transformation" });
    expect(result).toHaveLength(1);
    expect(result[0].videoId).toBe("vlb3P7arbkU");
    expect(filterVideos({ collection: "supplemental" })).toHaveLength(7);
    expect(filterVideos({ kind: "playlist" })).toHaveLength(13);
    expect(
      filterVideos({ lessonId: 14 }).some((v) => v.videoId === "vlb3P7arbkU"),
    ).toBe(true);
    expect(filterVideos({ query: "no-such-robotics-video-xyz" })).toHaveLength(
      0,
    );
    expect(
      relatedLessons(
        "Mobile robot odometry",
        "Chapter 13 Wheeled Mobile Robots",
      ),
    ).toEqual([]);
  });
  it("retains the provenance of the recovered dynamics video", () => {
    const video = roboticsVideos.find((v) => v.videoId === "BjD-pL819LA")!;
    expect(video.verificationSourceUrl).toContain(
      "hades.mech.northwestern.edu",
    );
    expect(video.duration).toBe("5:35");
    expect(videoCatalogInfo.recoveries).toHaveLength(1);
  });
  it("labels historical software videos and rejects malformed embed IDs", () => {
    expect(
      roboticsVideos
        .filter((v) => v.publisher === "PickNik Robotics")
        .every((v) => v.note?.includes("Foxy")),
    ).toBe(true);
    expect(() =>
      videoEmbedUrl({
        ...roboticsVideos[0],
        kind: "video",
        videoId: "javascript:alert(1)",
      }),
    ).toThrow();
  });
});

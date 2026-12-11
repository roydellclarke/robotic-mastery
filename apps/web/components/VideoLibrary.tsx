"use client";
import { useState, useEffect, useRef } from "react";
import {
  Play,
  Search,
  ExternalLink,
  BookOpen,
  Download,
  X,
  Film,
  Bookmark,
} from "lucide-react";
import {
  filterVideos,
  roboticsVideos,
  videoCatalogInfo,
  videoEmbedUrl,
  studyPrompt,
  type RoboticsVideo,
} from "../lib/videos";
export default function VideoLibrary({
  onLesson,
  initialLesson,
}: {
  onLesson: (id: number) => void;
  initialLesson?: number;
}) {
  const [query, setQuery] = useState(""),
    [chapter, setChapter] = useState("All chapters"),
    [collection, setCollection] = useState("all"),
    [kind, setKind] = useState("all"),
    [lessonFilter, setLessonFilter] = useState(initialLesson),
    [selected, setSelected] = useState<RoboticsVideo | null>(null),
    [saved, setSaved] = useState<string[]>([]),
    [savedOnly, setSavedOnly] = useState(false),
    [storageNotice, setStorageNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    try {
      const raw = JSON.parse(
        localStorage.getItem("academy-video-bookmarks-v1") || "[]",
      );
      if (Array.isArray(raw) && raw.every((v) => typeof v === "string"))
        setSaved(raw);
    } catch {
      setStorageNotice("Bookmarks could not be loaded.");
    }
  }, []);
  useEffect(() => {
    if (selected) dialog.current?.showModal();
    else dialog.current?.close();
  }, [selected]);
  const results = filterVideos({
    query,
    chapter,
    collection,
    kind,
    lessonId: lessonFilter,
  }).filter((v) => !savedOnly || saved.includes(v.id));
  const groups = Array.from(
    new Set(
      roboticsVideos
        .filter((v) => collection === "all" || v.collection === collection)
        .map((v) => v.chapter),
    ),
  );
  function bookmark(id: string) {
    const next = saved.includes(id)
      ? saved.filter((v) => v !== id)
      : [...saved, id];
    setSaved(next);
    try {
      localStorage.setItem("academy-video-bookmarks-v1", JSON.stringify(next));
    } catch {
      setStorageNotice("Bookmarks are available for this session only.");
    }
  }
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { source: videoCatalogInfo, entries: roboticsVideos },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    link.download = "robotics-video-library.json";
    link.click();
    URL.revokeObjectURL(link.href);
  }
  return (
    <section className="video-library" aria-label="Robotics video library">
      <div className="video-hero">
        <div>
          <span className="eyebrow">WATCH · DERIVE · TEST · EXPLAIN</span>
          <h2>Robotics video library</h2>
          <p>
            Explore {roboticsVideos.filter((v) => v.kind === "video").length}{" "}
            videos and{" "}
            {roboticsVideos.filter((v) => v.kind === "playlist").length}{" "}
            playlists, organized by topic and connected to academy lessons.
          </p>
        </div>
        <button className="outline-button" onClick={download}>
          <Download size={15} />
          Export video index
        </button>
      </div>
      <div className="video-source-note">
        <Film size={16} />
        <p>
          Modern Robotics: {videoCatalogInfo.pagesChecked} official lesson and
          playlist pages checked. One missing embed was recovered from
          Northwestern’s own video index. Transcript links open publisher pages;
          indexing a video does not mean it has been watched or converted into a
          full academy lesson.
        </p>
      </div>
      <div className="video-filters">
        <label className="video-search">
          <Search size={17} />
          <input
            aria-label="Search robotics videos"
            placeholder="Search Jacobians, dynamics, planning…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          <span>Collection</span>
          <select
            aria-label="Video collection"
            value={collection}
            onChange={(e) => {
              setCollection(e.target.value);
              setChapter("All chapters");
            }}
          >
            <option value="all">All sources</option>
            <option value="modern">Modern Robotics</option>
            <option value="supplemental">Additional robotics</option>
          </select>
        </label>
        <label>
          <span>Chapter or topic</span>
          <select
            aria-label="Video chapter"
            value={chapter}
            onChange={(e) => setChapter(e.target.value)}
          >
            <option>All chapters</option>
            {groups.map((group) => (
              <option key={group}>{group}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Format</span>
          <select
            aria-label="Video format"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="all">Videos and playlists</option>
            <option value="video">Individual videos</option>
            <option value="playlist">Chapter playlists</option>
          </select>
        </label>
      </div>
      <div className="video-result-bar">
        <span>
          {results.length} resources found
          {lessonFilter ? ` · Related to lesson ${lessonFilter}` : ""}
        </span>
        <div>
          {lessonFilter && (
            <button onClick={() => setLessonFilter(undefined)}>
              Show all lessons
            </button>
          )}
          <label>
            <input
              type="checkbox"
              checked={savedOnly}
              onChange={(e) => setSavedOnly(e.target.checked)}
            />
            Bookmarked only
          </label>
        </div>
      </div>
      {storageNotice && <p role="status">{storageNotice}</p>}
      <div className="video-grid">
        {results.map((video) => (
          <article className="panel video-card" key={video.id}>
            <div className="video-card-art">
              <span>
                {video.kind === "playlist"
                  ? "CHAPTER PLAYLIST"
                  : video.collection === "modern"
                    ? "MODERN ROBOTICS"
                    : "ADDITIONAL ROBOTICS"}
              </span>
              <button
                aria-label={`Play ${video.title}`}
                onClick={() => setSelected(video)}
              >
                <Play size={27} />
              </button>
              <b>
                {video.duration ||
                  (video.kind === "playlist" ? "Playlist" : "Video")}
              </b>
            </div>
            <div className="video-card-copy">
              <span className="section-kicker">{video.chapter}</span>
              <h3>{video.title}</h3>
              <p className="video-publisher">{video.publisher}</p>
              {video.note && <p className="video-version-note">{video.note}</p>}
              <details className="video-study">
                <summary>Study actively</summary>
                <p>{studyPrompt(video)}</p>
              </details>
              <div className="video-card-links">
                <a href={video.youtubeUrl} target="_blank" rel="noreferrer">
                  YouTube
                  <ExternalLink size={12} />
                </a>
                <a href={video.sourceUrl} target="_blank" rel="noreferrer">
                  Source
                  <ExternalLink size={12} />
                </a>
                {video.transcriptAvailable && (
                  <a
                    href={video.transcriptUrl!}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Transcript
                    <ExternalLink size={12} />
                  </a>
                )}
                <button
                  aria-label={`${saved.includes(video.id) ? "Remove bookmark for" : "Bookmark"} ${video.title}`}
                  aria-pressed={saved.includes(video.id)}
                  onClick={() => bookmark(video.id)}
                >
                  <Bookmark
                    size={15}
                    fill={saved.includes(video.id) ? "currentColor" : "none"}
                  />
                </button>
              </div>
              <div className="video-lesson-links">
                {video.lessonIds.length ? (
                  video.lessonIds.slice(0, 3).map((id) => (
                    <button onClick={() => onLesson(id)} key={id}>
                      <BookOpen size={12} />
                      Lesson {id}
                    </button>
                  ))
                ) : (
                  <span>Extension material</span>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
      {!results.length && (
        <div className="panel video-empty">
          <Search />
          <h3>No matching videos</h3>
          <p>Change the search terms, chapter, format or bookmark filter.</p>
          <button
            className="outline-button"
            onClick={() => {
              setQuery("");
              setChapter("All chapters");
              setCollection("all");
              setKind("all");
              setSavedOnly(false);
              setLessonFilter(undefined);
            }}
          >
            Reset filters
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className="video-dialog"
        onCancel={() => setSelected(null)}
        onClose={() => setSelected(null)}
        aria-label="Robotics video player"
      >
        {selected && (
          <>
            <div className="video-dialog-header">
              <div>
                <span className="section-kicker">{selected.publisher}</span>
                <h3>{selected.title}</h3>
              </div>
              <button
                className="icon-button"
                aria-label="Close video player"
                onClick={() => setSelected(null)}
              >
                <X size={22} />
              </button>
            </div>
            <iframe
              key={selected.id}
              src={videoEmbedUrl(selected)}
              title={selected.title}
              allow="encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
            <div className="video-dialog-footer">
              <p>
                {selected.note ||
                  "Pause and reconstruct the calculation before continuing."}
              </p>
              <a href={selected.youtubeUrl} target="_blank" rel="noreferrer">
                Open on YouTube
                <ExternalLink size={14} />
              </a>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}

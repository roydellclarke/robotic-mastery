"use client";
import { advanceLabTime } from "../../lib/spatial";
import { useEffect, useState } from "react";
/** Normalized 8-second experiment timeline. Elapsed animation time is the only driver. */
export function useLabTimeline() {
  const [time, setTime] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1);
  useEffect(() => {
    if (!playing) return;
    let previous: number | undefined, id: number;
    function tick(now: number) {
      if (previous !== undefined) {
        const elapsed = (now - previous) / 1000;
        setTime((t) => advanceLabTime(t, elapsed, speed));
      }
      previous = now;
      id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, speed]);
  useEffect(() => {
    if (time >= 1 && playing) setPlaying(false);
  }, [time, playing]);
  return {
    time,
    playing,
    speed,
    setSpeed,
    setPlaying,
    scrub: (t: number) => {
      setPlaying(false);
      setTime(Math.max(0, Math.min(1, t)));
    },
    toggle: () => {
      if (time >= 1) setTime(0);
      setPlaying((p) => !p);
    },
    reset: () => {
      setPlaying(false);
      setTime(0);
    },
  };
}

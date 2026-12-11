"use client";
import { useId, type ReactNode } from "react";
/** Keep controls mounted so collapsing a viewport never resets the experiment. */
export default function CollapsibleControls({
  expanded,
  onToggle,
  children,
}: {
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <>
      <button
        type="button"
        className="scene-controls-toggle"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={onToggle}
      >
        <span>{expanded ? "Hide 3D controls" : "Show 3D controls"}</span>
        <span aria-hidden="true">{expanded ? "▴" : "▾"}</span>
      </button>
      <div className="scene-control-panel" id={id} hidden={!expanded}>
        {children}
      </div>
    </>
  );
}

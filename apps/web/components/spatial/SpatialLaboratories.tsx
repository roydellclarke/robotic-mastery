"use client";
import { useEffect, useState } from "react";
import SpatialRetrieval from "./SpatialRetrieval";
import SpatialAcademy from "./SpatialAcademy";
import TransformAcademy from "./TransformAcademy";
import AdvancedSpatialAcademy from "./AdvancedSpatialAcademy";
import { transformIds, type TransformLab } from "../../lib/transforms";
import { advancedIds, type AdvancedLab } from "../../lib/advanced-spatial";
export default function SpatialLaboratories() {
  const [family, setFamily] = useState<
    "foundations" | "matrices" | "advanced" | "retrieval" | null
  >(null);
  useEffect(() => {
    const lab = new URLSearchParams(location.search).get("lab");
    setFamily(
      lab === "retrieval"
        ? "retrieval"
        : advancedIds.includes(lab as AdvancedLab)
          ? "advanced"
          : transformIds.includes(lab as TransformLab)
            ? "matrices"
            : "foundations",
    );
  }, []);
  if (!family) return <p>Loading spatial laboratories…</p>;
  return (
    <>
      <nav className="spatial-family" aria-label="Spatial laboratory groups">
        <a
          href="/?view=spatial"
          aria-current={family === "foundations" ? "page" : undefined}
        >
          1–4 · Coordinates and pose
        </a>
        <a
          href="/?view=spatial&lab=linear"
          aria-current={family === "matrices" ? "page" : undefined}
        >
          5–12 · Matrix transformations
        </a>
        <a
          href="/?view=spatial&lab=euler-order"
          aria-current={family === "advanced" ? "page" : undefined}
        >
          13–20 · Orientation and frame chains
        </a>
        <a
          href="/?view=spatial&lab=retrieval"
          aria-current={family === "retrieval" ? "page" : undefined}
        >
          Delayed retrieval
        </a>
      </nav>
      {family === "retrieval" ? (
        <SpatialRetrieval />
      ) : family === "advanced" ? (
        <AdvancedSpatialAcademy />
      ) : family === "matrices" ? (
        <TransformAcademy />
      ) : (
        <SpatialAcademy />
      )}
    </>
  );
}

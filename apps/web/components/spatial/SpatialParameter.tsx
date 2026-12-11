"use client";
import { useId } from "react";
/** One bounded parameter, two accessible inputs, one mathematical update callback. */
export default function SpatialParameter({
  label,
  inputLabel,
  sliderLabel,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  inputLabel: string;
  sliderLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="spatial-parameter">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-label={inputLabel}
        type="number"
        min={min}
        max={max}
        step={step}
        value={Number(value.toFixed(6))}
        onChange={(e) => {
          if (e.target.value !== "" && Number.isFinite(e.target.valueAsNumber))
            onChange(Math.max(min, Math.min(max, e.target.valueAsNumber)));
        }}
      />
      <input
        aria-label={sliderLabel}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

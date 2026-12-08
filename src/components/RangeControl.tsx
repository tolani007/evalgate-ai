import React, { useId } from 'react';

export interface RangeControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  formattedValue: string;
  ariaValueText?: string;
  hint?: string;
  name: string;
  onChange: (nextValue: number) => void;
}

export function RangeControl({
  label,
  value,
  min,
  max,
  step,
  formattedValue,
  ariaValueText,
  hint,
  name,
  onChange,
}: RangeControlProps) {
  const inputId = useId();
  const hintId = useId();

  // Sync CSS custom properties for Safari/WebKit active track fill per Modern Web Guidance
  const sliderVars = {
    '--attr-min': String(min),
    '--attr-max': String(max),
    '--control-value': String(value),
  } as React.CSSProperties;

  return (
    <div className="eg-control-block">
      <div className="eg-control-header">
        <label htmlFor={inputId} className="eg-control-label">
          {label}
        </label>
        <span className="eg-control-readout" aria-hidden="true">
          {formattedValue}
        </span>
      </div>
      <input
        id={inputId}
        name={name}
        type="range"
        className="eg-range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={ariaValueText ?? formattedValue}
        aria-describedby={hint ? hintId : undefined}
        style={sliderVars}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
      />
      {hint ? (
        <div id={hintId} className="eg-control-hint">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

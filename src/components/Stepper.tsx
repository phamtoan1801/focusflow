import type { MouseEvent } from 'react';
import { MinusIcon, PlusIcon } from './Icons';

interface StepperProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  shiftStep?: number;
  onChange: (nextValue: number) => void;
  decrementLabel: string;
  incrementLabel: string;
}

export function Stepper({
  value,
  min,
  max,
  step = 1,
  shiftStep,
  onChange,
  decrementLabel,
  incrementLabel,
}: StepperProps) {
  function applyDelta(dir: -1 | 1, e: MouseEvent<HTMLButtonElement>) {
    const delta = e.shiftKey && shiftStep ? shiftStep : step;
    const next = Math.min(max, Math.max(min, value + dir * delta));
    onChange(next);
  }

  return (
    <div className="stepper" role="group">
      <button
        type="button"
        className="stepper__btn"
        onClick={(e) => applyDelta(-1, e)}
        disabled={value <= min}
        aria-label={decrementLabel}
      >
        <MinusIcon size={16} />
      </button>
      <span className="stepper__divider" aria-hidden="true" />
      <button
        type="button"
        className="stepper__btn"
        onClick={(e) => applyDelta(1, e)}
        disabled={value >= max}
        aria-label={incrementLabel}
      >
        <PlusIcon size={16} />
      </button>
    </div>
  );
}

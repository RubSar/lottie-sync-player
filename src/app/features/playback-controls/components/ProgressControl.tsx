import type { CSSProperties } from 'react';

export interface ProgressControlProps {
  onChange: (value: number) => void;
  onTouchStart: VoidFunction;
  onMouseDown: VoidFunction;
  onTouchEnd: VoidFunction;
  onMouseUp: VoidFunction;
  disabled: boolean;
  value: number;
  max: number;
}

export const ProgressControl = ({
  onTouchStart,
  onMouseDown,
  onTouchEnd,
  onMouseUp,
  onChange,
  disabled,
  value,
  max,
}: ProgressControlProps) => {
  const actualValue = Math.ceil(value ? value + 1 : 0);
  const progressPercent = max > 0 ? (actualValue / max) * 100 : 0;

  return (
    <>
      <input
        type="range"
        max={max}
        step="1"
        min="0"
        onChange={(e) => onChange(Number(e.target.value))}
        className="progress-range h-2 rounded-lg flex-1"
        onTouchStart={onTouchStart}
        onMouseDown={onMouseDown}
        onTouchEnd={onTouchEnd}
        onMouseUp={onMouseUp}
        disabled={disabled}
        value={actualValue}
        style={
          {
            '--progress-percent': `${progressPercent}%`,
          } as CSSProperties
        }
      />
      <span className="text-xs text-gray-500 min-w-[60px] text-right">
        {actualValue}/{max}
      </span>
    </>
  );
};

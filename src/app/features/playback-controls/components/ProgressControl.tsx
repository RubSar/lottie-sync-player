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
  max,
  value,
  disabled,
  onChange,
  onMouseUp,
  onTouchEnd,
  onTouchStart,
  onMouseDown,
}: ProgressControlProps) => {
  const actualValue = Math.ceil(value ? value + 1 : 0);
  const progressPercent = max > 0 ? (actualValue / max) * 100 : 0;

  return (
    <>
      <input
        type="range"
        min="0"
        max={max}
        step="1"
        value={actualValue}
        onChange={(e) => onChange(Number(e.target.value))}
        onMouseDown={onMouseDown}
        onMouseUp={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        disabled={disabled}
        className="progress-range h-2 rounded-lg flex-1"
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

import type { ReactElement } from 'react';
import clsx from 'clsx';
import { Button } from '@/ui/Button';
import type { LayoutGridType } from '@/features/layout/types';

interface LayoutSelectorProps {
  onLayoutChange: (layout: LayoutGridType) => void;
  selectedLayout: LayoutGridType;
  disabled: boolean;
}

const layouts: { type: LayoutGridType; icon: ReactElement }[] = [
  {
    type: '1x1',
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
      </svg>
    ),
  },
  {
    type: '1x2',
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <line x1="12" y1="3" x2="12" y2="21" />
      </svg>
    ),
  },
  {
    type: '1x3',
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <line x1="9" y1="3" x2="9" y2="21" />
        <line x1="15" y1="3" x2="15" y2="21" />
      </svg>
    ),
  },
  {
    type: '2x2',
    icon: (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <line x1="12" y1="3" x2="12" y2="21" />
        <line x1="3" y1="12" x2="21" y2="12" />
      </svg>
    ),
  },
];
export const LayoutSelector = ({
  onLayoutChange,
  selectedLayout,
  disabled,
}: LayoutSelectorProps) => {
  return (
    <div className="flex items-center gap-2">
      {layouts.map((layout) => (
        <Button
          key={layout.type}
          onClick={() => onLayoutChange(layout.type)}
          disabled={disabled}
          className={clsx({
            'text-teal-500': selectedLayout === layout.type,
            'text-gray-600 hover:text-teal-600': selectedLayout !== layout.type,
            'opacity-50 cursor-not-allowed': disabled,
          })}
          title={`${layout.type} layout`}
          aria-label={`Select ${layout.type} layout`}
        >
          {layout.icon}
        </Button>
      ))}
    </div>
  );
};

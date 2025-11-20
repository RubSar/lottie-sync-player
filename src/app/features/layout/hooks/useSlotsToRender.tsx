import { useMemo } from 'react';
import { MAX_PLAYERS_COUNT } from '@/core/config/env';

//TODO: ruben fix
const allSlots = Array.from(
  { length: MAX_PLAYERS_COUNT },
  (_, index) => `slot-${index + 1}`,
);

export const useSlotsToRender = <T extends unknown[]>(displaySlots: T) => {
  // Render only the exact number of slots that the layout supports
  // Hidden files are preserved in parsedFiles but not displayed
  return useMemo(() => {
    const slotsToShow = Math.max(displaySlots.length, 1);
    return allSlots.slice(0, slotsToShow);
  }, [displaySlots]);
};

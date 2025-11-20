import type { LayoutGridType } from '@/features/layout/types';

/**
 * Gets the number of slots to display based on layout
 */
function getSlotCountForLayout(layout: LayoutGridType): number {
  switch (layout) {
    case '1x1':
      return 1;
    case '1x2':
      return 2;
    case '1x3':
      return 3;
    case '2x2':
      return 4;
    default:
      return 1;
  }
}

/**
 * Creates a display array of items for rendering slots
 * Implements duplication behavior: when there's only 1 item and layout > 1,
 * duplicates the item to item all slots.
 * Adds empty slots when layout requires more slots than items available.
 *
 * IMPORTANT: This function only returns the VISIBLE portion based on layout.
 * Hidden items are preserved in the original items array and will reappear
 * when layout changes back.
 */
export function getDisplaySlots<T>(
  items: (T | undefined)[],
  layout: LayoutGridType,
): (T | null)[] {
  const fileCount = items.filter((f) => f !== undefined).length;
  const slotsNeeded = getSlotCountForLayout(layout);

  // If no items, return array with one null (will show uploader)
  if (fileCount === 0) {
    return slotsNeeded >= 1 ? [null] : [];
  }

  // Get actual uploaded files (filter out undefined)
  const actualItems = items.filter((f) => f !== undefined) as T[];

  // Start with actual uploaded files
  const displaySlots: (T | null)[] = [...actualItems];

  // If we have exactly 1 file and need more slots, duplicate it
  if (fileCount === 1 && slotsNeeded > 1) {
    const firstFile = actualItems[0];
    // Fill remaining slots with the same file object
    while (displaySlots.length < slotsNeeded) {
      displaySlots.push(firstFile);
    }
    // Return only the visible portion (cut to slotsNeeded)
    return displaySlots.slice(0, slotsNeeded);
  }

  // For itemCount > 1: pad with null (empty slots) until we reach slotsNeeded
  while (displaySlots.length < slotsNeeded) {
    displaySlots.push(null);
  }

  // Return only the visible portion (cut to slotsNeeded)
  // Hidden items beyond slotsNeeded are preserved in the original items array
  return displaySlots.slice(0, slotsNeeded);
}

// Get grid column classes based on layout
export const getGridColumnClasses = (layoutType: LayoutGridType): string => {
  switch (layoutType) {
    case '1x1':
      return 'grid-cols-1';
    case '1x2':
      return 'grid-cols-2';
    case '1x3':
      return 'grid-cols-3';
    case '2x2':
      return 'grid-cols-2';
    default:
      return 'grid-cols-2';
  }
};

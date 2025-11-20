import { useAppMachineSelector } from '@/app/core/hooks';
import type {
  LayoutGridType,
  LayoutSlots,
} from '@/app/features/layout/types';

export const useLayout = () => {
  // Get layout from app machine
  return useAppMachineSelector((state) => {
    const layoutMap: Record<LayoutSlots, LayoutGridType> = {
      1: '1x1',
      2: '1x2',
      3: '1x3',
      4: '2x2',
    };
    return layoutMap[state.context.layout as LayoutSlots];
  });
};

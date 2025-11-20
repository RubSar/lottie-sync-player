import { useAppMachine, useAppMachineSelector } from '@/core/hooks';
import { Controls } from '@/features/playback-controls/components/Controls';
import type { LayoutSlots, LayoutGridType } from '@/features/layout/types';
import { useLayout } from '@/features/layout/hooks/useLayout';

const layoutMap: Record<LayoutGridType, LayoutSlots> = {
  '1x1': 1,
  '1x2': 2,
  '1x3': 3,
  '2x2': 4,
};

export const GlobalControls = () => {
  const layout = useLayout();
  const { send } = useAppMachine();

  const isPlaying = useAppMachineSelector(
    (state) => state.context.globalPlaying,
  );
  const speed = useAppMachineSelector((state) => state.context.globalSpeed);
  const loop = useAppMachineSelector((state) => state.context.globalLoop);
  const zoom = useAppMachineSelector((state) => state.context.globalZoom);

  // Check if we have any files loaded
  // Only return true if there are actually files with parsedFile, not just based on state
  const hasFiles = useAppMachineSelector((state) => {
    const files = state.context.files || [];
    // Check if any file exists and has a parsedFile
    return files.some((f) => f !== null && f.parsedFile !== null);
  });

  return (
    <Controls
      onLayoutChange={(l) => send({ type: 'SET_LAYOUT', layout: layoutMap[l] })}
      onLoopChange={(loop) => send({ type: 'SET_LOOP_ALL', loop })}
      onSpeedChange={(speed) => send({ type: 'SET_SPEED', speed })}
      onSeek={(frames) => send({ type: 'SEEK_BY_ALL', frames })}
      onZoomOut={() => send({ type: 'ZOOM_OUT' })}
      onZoomIn={() => send({ type: 'ZOOM_IN' })}
      onPause={() => send({ type: 'PAUSE_ALL' })}
      onStop={() => send({ type: 'STOP_ALL' })}
      onPlay={() => send({ type: 'PLAY_ALL' })}
      isPlaying={isPlaying}
      disabled={!hasFiles}
      layout={layout}
      speed={speed}
      zoom={zoom}
      loop={loop}
      isGlobal
    />
  );
};

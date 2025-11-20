import { useEffect, useRef } from 'react';
import lottie from 'lottie-web';
import type { AnimationItem } from 'lottie-web';

import { usePlayerActor } from '@/app/core/hooks';
import type { UnhandledAny } from '@/core/types';

/**
 * Lottie-Web Player Wrapper
 *
 * Uses the lottie-web library to render Lottie animations.
 * This player works with the animation JSON data directly.
 * Integrates with XState machines similar to DotLottiePlayer.
 */

interface LottieWebPlayerProps {
  animationData: object;
  playerId: string;
  isLoaded?: boolean;
}

export const LottieWebPlayer = ({
  animationData,
  playerId,
  isLoaded = false,
}: LottieWebPlayerProps) => {
  const playerActor = usePlayerActor(playerId);
  const containerRef = useRef<HTMLDivElement>(null);
  const animInstance = useRef<AnimationItem | null>(null);
  const instanceSentRef = useRef(false);

  // Reset the ref when animationData changes (new file loaded)
  useEffect(() => {
    instanceSentRef.current = false;
  }, [animationData]);

  useEffect(() => {
    if (!containerRef.current || !animationData) return;

    // Load the animation with preserveAspectRatio to fit container
    animInstance.current = lottie.loadAnimation({
      container: containerRef.current,
      renderer: 'svg',
      loop: false, // Loop will be controlled by the state machine
      autoplay: false,
      animationData,
      rendererSettings: {
        preserveAspectRatio: 'xMidYMid meet', // Scale to fit, maintain aspect ratio
      },
    });

    const lottieInstance = animInstance.current;

    // Set initial frame to firstFrame to ensure we start at the beginning
    lottieInstance.goToAndStop(lottieInstance.firstFrame, true);

    // Create a wrapper interface that matches what the machine expects
    // This allows lottie-web to work with the same SET_INSTANCE pattern as DotLottie
    const wrappedInstance = {
      // Standard player interface methods
      play: () => lottieInstance.play(),
      pause: () => lottieInstance.pause(),
      stop: () => {
        lottieInstance.stop();
        lottieInstance.goToAndStop(lottieInstance.firstFrame, true);
      },
      setSpeed: (speed: number) => lottieInstance.setSpeed(speed),
      setLoop: (loop: boolean) => lottieInstance.setLoop(loop),
      seek: (frame: number) => {
        // Convert normalized frame to actual frame (add firstFrame)
        const targetFrame = Math.floor(frame) + lottieInstance.firstFrame;
        lottieInstance.goToAndStop(targetFrame, true);
      },
      getCurrentFrame: () => {
        // Normalize frame by subtracting firstFrame
        return lottieInstance.currentFrame - lottieInstance.firstFrame;
      },
      getTotalFrames: () => {
        // Total frames is the difference between lastFrame and firstFrame
        return (
          lottieInstance.totalFrames - lottieInstance.firstFrame ||
          lottieInstance.totalFrames
        );
      },
      getFrameRate: () => lottieInstance.frameRate || 60,
      // Store the raw instance and type for cleanup
      _instance: lottieInstance,
      _type: 'lottie-web',
      _container: containerRef.current,
    };

    // Send the wrapped instance to the machine
    // Only send once per animationData to avoid duplicate sends
    if (playerActor && !instanceSentRef.current) {
      instanceSentRef.current = true;
      playerActor.send({
        type: 'SET_INSTANCE',
        instance: wrappedInstance,
      });
    }

    return () => {
      if (lottieInstance) {
        // Remove event listeners if they were attached
        const cleanup = (wrappedInstance as UnhandledAny)._cleanup;
        if (typeof cleanup === 'function') {
          cleanup();
        }
        lottieInstance.destroy();
        animInstance.current = null;
      }
      if (playerActor) {
        playerActor.send({ type: 'SET_INSTANCE', instance: null });
      }
    };
  }, [animationData, playerActor]);

  return (
    <div className="w-full h-full flex flex-col gap-6 items-center justify-center bg-gray-50 rounded-lg p-2 relative overflow-hidden">
      <div
        ref={containerRef}
        className="w-full h-[500px] max-w-full max-h-full"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isLoaded ? 1 : 0,
          transition: 'opacity 0.3s',
        }}
      />
    </div>
  );
};

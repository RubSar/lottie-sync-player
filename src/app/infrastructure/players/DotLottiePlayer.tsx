import { useEffect, useRef } from 'react';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { usePlayerActor } from '@/app/core/hooks';
import clsx from 'clsx';
import { Loading } from '@/app/ui/Loading';

export interface DotLottiePlayerProps {
  blobUrl: string;
  playerId: string;
  isLoaded: boolean;
}
export const DotLottiePlayer = ({
  blobUrl,
  playerId,
  isLoaded,
}: DotLottiePlayerProps) => {
  const playerActor = usePlayerActor(playerId);
  const instanceSentRef = useRef(false);

  // Reset the ref when blobUrl changes (new file loaded)
  useEffect(() => {
    instanceSentRef.current = false;
  }, [blobUrl]);

  return (
    <div className="container overflow-scroll relative">
      <DotLottieReact
        className={clsx('w-full transition-opacity duration-300', {
          'opacity-0': !isLoaded,
          'opacity-100': isLoaded,
        })}
        dotLottieRefCallback={(instance) => {
          // Send the instance directly from the callback parameter
          // Only send once per blobUrl to avoid duplicate sends
          if (instance && playerActor && !instanceSentRef.current) {
            instanceSentRef.current = true;
            playerActor.send({ type: 'SET_INSTANCE', instance: instance });
          }
        }}
        src={blobUrl}
        autoplay={false}
      />
      {!isLoaded && <Loading>Loading DotLottie player...</Loading>}
    </div>
  );
};

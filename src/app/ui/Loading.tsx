import type { PropsWithChildren } from 'react';
import clsx from 'clsx';

export type LoadingProps = PropsWithChildren<{
  className?: string;
}>;

export const Loading = ({ children, className }: LoadingProps) => {
  return (
    <div
      className={clsx('flex-1 flex items-center justify-center p-4', className)}
    >
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-teal-500"></div>
        <p className="mt-2 text-sm text-gray-600">{children}</p>
      </div>
    </div>
  );
};

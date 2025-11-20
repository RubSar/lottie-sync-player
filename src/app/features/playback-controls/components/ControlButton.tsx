import type { ButtonHTMLAttributes } from 'react';
import clsx from 'clsx';
import { Button } from '@/app/ui/Button';

export const ControlButton = ({
  children,
  disabled,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => {
  return (
    <Button
      className={clsx(
        'w-8 h-8 bg-gray-200 rounded-md flex items-center justify-center text-gray-700 hover:bg-gray-300 transition-colors focus:outline-none',
        className,
        {
          'opacity-50 cursor-not-allowed': disabled,
        },
      )}
      {...props}
    >
      {children}
    </Button>
  );
};

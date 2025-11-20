import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

export const Button = ({
  onClick,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => {
  return (
    <button
      onClick={onClick}
      className={clsx(
        'rounded-sm transition-all cursor-pointer focus:outline-none',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
};

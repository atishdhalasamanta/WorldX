'use client';

import { ReactNode, useId, useState } from 'react';
import { cn } from '@/lib/utils';

interface TooltipProps {
  children: ReactNode;
  label: string;
  side?: 'top' | 'bottom' | 'left' | 'right';
}

export function Tooltip({
  children,
  label,
  side = 'top',
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const id = useId();

  const sideClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2 origin-bottom',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2 origin-top',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2 origin-right',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2 origin-left',
  };

  return (
    <div
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      aria-describedby={open ? id : undefined}
    >
      {children}

      <div
        id={id}
        role="tooltip"
        className={cn(
           'absolute z-50 rounded-xl bg-[#0a0214]/95 px-3 py-2 text-xs font-medium text-violet-100 shadow-2xl backdrop-blur-md whitespace-nowrap transition-all duration-200 ease-out',
          sideClasses[side],
          open
            ? 'opacity-100 scale-100'
            : 'pointer-events-none opacity-0 scale-95'
        )}
      >
        {label}

        <span
          className={cn(
            'absolute h-2 w-2 rotate-45 bg-[#0a0214]',
            side === 'top' &&
              'left-1/2 top-full -translate-x-1/2 -translate-y-1',
            side === 'bottom' &&
              'left-1/2 bottom-full -translate-x-1/2 translate-y-1',
            side === 'left' &&
              'left-full top-1/2 -translate-x-1 -translate-y-1/2',
            side === 'right' &&
              'right-full top-1/2 translate-x-1 -translate-y-1/2'
          )}
        />
      </div>
    </div>
  );
}
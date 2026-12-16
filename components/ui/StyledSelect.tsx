'use client';

import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  wrapperClassName?: string;
};

export function StyledSelect({ className = '', wrapperClassName = '', children, ...props }: Props) {
  return (
    <div className={`relative inline-block ${wrapperClassName}`}>
      <select
        {...props}
        className={`w-full cursor-pointer appearance-none rounded-md bg-bone py-2 pl-3 pr-9 text-xs text-onyx hairline-border transition focus:border-oxblood focus:outline-none disabled:opacity-45 ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-onyx/60"
        aria-hidden
      />
    </div>
  );
}

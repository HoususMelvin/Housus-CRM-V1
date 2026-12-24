'use client';

import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  wrapperClassName?: string;
};

export function StyledSelect({ className = '', wrapperClassName = '', style, children, ...props }: Props) {
  return (
    <div className={`relative inline-flex min-w-[8.25rem] items-center ${wrapperClassName}`}>
      <select
        {...props}
        style={{
          WebkitAppearance: 'none',
          MozAppearance: 'none',
          appearance: 'none',
          backgroundImage: 'none',
          ...style,
        }}
        className={`w-full cursor-pointer appearance-none truncate rounded-md bg-bone py-2 pl-3 pr-8 text-xs text-onyx hairline-border transition focus:border-oxblood focus:outline-none disabled:opacity-45 ${className}`}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-onyx/60"
        aria-hidden
      />
    </div>
  );
}

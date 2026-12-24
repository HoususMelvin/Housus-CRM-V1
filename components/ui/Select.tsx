import { ChevronDown } from 'lucide-react';

export function Select({ className = '', style, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative inline-flex min-w-[8.5rem] items-center">
      <select
        style={{
          WebkitAppearance: 'none',
          MozAppearance: 'none',
          appearance: 'none',
          backgroundImage: 'none',
          ...style,
        }}
        className={`w-full cursor-pointer appearance-none truncate rounded-lg bg-bone py-2.5 pl-3.5 pr-9 text-xs text-onyx hairline-border transition focus:border-oxblood focus:outline-none disabled:opacity-50 ${className}`}
        {...props}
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

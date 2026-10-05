export function Select({ className = '', ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`appearance-none rounded-md border border-stone bg-white bg-no-repeat py-2.5 pl-3.5 pr-9 text-sm text-navy ${className}`}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath fill='none' stroke='%231E2C52' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round' d='M1 1l5 5 5-5'/%3E%3C/svg%3E\")",
        backgroundPosition: 'right 0.9rem center',
        backgroundSize: '0.65rem',
      }}
      {...props}
    />
  );
}

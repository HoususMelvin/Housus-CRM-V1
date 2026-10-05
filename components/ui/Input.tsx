export function Input({ className = '', ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`rounded-md border border-stone bg-white px-3.5 py-2.5 text-sm text-navy placeholder:text-slate ${className}`} {...props} />;
}

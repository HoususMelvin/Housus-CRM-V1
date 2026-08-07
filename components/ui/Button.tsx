export function Button({ variant = 'primary', className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'destructive' }) {
  const styles = {
    primary: 'bg-navy text-ivory',
    secondary: 'bg-ivory text-navy border border-navy',
    destructive: 'bg-transparent text-brick border border-brick',
  }[variant];
  return <button className={`rounded-md px-5 py-2.5 text-sm font-medium ${styles} ${className}`} {...props} />;
}

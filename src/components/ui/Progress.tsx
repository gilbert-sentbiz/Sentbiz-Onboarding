import { clsx } from 'clsx';

interface ProgressProps {
  value: number; // 0-100
  variant?: 'blue' | 'green' | 'amber';
  className?: string;
}

export function Progress({ value, variant = 'blue', className }: ProgressProps) {
  const fills = { blue: 'bg-brand-blue', green: 'bg-green-500', amber: 'bg-amber-500' };
  return (
    <div className={clsx('h-1.5 bg-gray-200 rounded-full overflow-hidden', className)}>
      <div
        className={clsx('h-full rounded-full transition-all', fills[variant])}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

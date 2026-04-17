import { clsx } from 'clsx';
import type { DocStatus, CaseStatus } from '@/types';

type Variant = 'blue' | 'green' | 'amber' | 'red' | 'gray' | 'purple';

interface BadgeProps {
  variant?: Variant;
  children: React.ReactNode;
  className?: string;
}

const VARIANTS: Record<Variant, string> = {
  blue:   'bg-blue-50 text-blue-700',
  green:  'bg-green-50 text-green-700',
  amber:  'bg-amber-50 text-amber-800',
  red:    'bg-red-50 text-red-700',
  gray:   'bg-gray-100 text-gray-600',
  purple: 'bg-purple-50 text-purple-700',
};

export function Badge({ variant = 'gray', children, className }: BadgeProps) {
  return (
    <span className={clsx('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium whitespace-nowrap', VARIANTS[variant], className)}>
      {children}
    </span>
  );
}

export function DocStatusBadge({ status }: { status: DocStatus }) {
  const MAP: Record<DocStatus, { label: string; variant: Variant }> = {
    PENDING:   { label: '대기 중',  variant: 'gray' },
    SUBMITTED: { label: '검토 대기', variant: 'blue' },
    REVIEWING: { label: '검토 중',  variant: 'blue' },
    APPROVED:  { label: '승인',     variant: 'green' },
    REJECTED:  { label: '반려',     variant: 'red' },
  };
  const { label, variant } = MAP[status] ?? { label: status, variant: 'gray' };
  return <Badge variant={variant}>{label}</Badge>;
}

export function CaseStatusBadge({ status }: { status: CaseStatus }) {
  const MAP: Record<CaseStatus, { label: string; variant: Variant; dot: string }> = {
    COLLECTING:      { label: '서류 수집 중',      variant: 'blue',   dot: 'bg-blue-500' },
    REVIEWING:       { label: '서류 검토 중',      variant: 'amber',  dot: 'bg-amber-500' },
    NEGOTIATING:     { label: '협상 중',           variant: 'purple', dot: 'bg-purple-500' },
    ADDITIONAL_DOCS: { label: '추가 서류 수집 중', variant: 'blue',   dot: 'bg-blue-400' },
    FINAL_REVIEW:    { label: '최종 검토',         variant: 'purple', dot: 'bg-purple-400' },
    COMPLETED:       { label: '완료',              variant: 'green',  dot: 'bg-green-500' },
    HOLD:            { label: '보류',              variant: 'gray',   dot: 'bg-gray-400' },
    WITHDRAWN:       { label: '철회',              variant: 'red',    dot: 'bg-red-400' },
  };
  const { label, variant, dot } = MAP[status] ?? { label: status, variant: 'gray', dot: 'bg-gray-400' };
  return (
    <span className={clsx('inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium', VARIANTS[variant])}>
      <span className={clsx('w-1.5 h-1.5 rounded-full', dot)} />
      {label}
    </span>
  );
}

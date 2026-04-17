'use client';
import { clsx } from 'clsx';
import type { CustomerType } from '@/types';

interface BizTypeSelectorProps {
  value: CustomerType;
  onChange: (type: CustomerType) => void;
}

const TYPES: { type: CustomerType; icon: string; name: string; desc: string }[] = [
  { type: 'CORPORATION',     icon: '🏢', name: '법인 사업자',      desc: '필수 서류 10종' },
  { type: 'SOLE_PROPRIETOR', icon: '🏪', name: '개인 사업자',      desc: '필수 서류 8종' },
  { type: 'INDIVIDUAL',      icon: '👤', name: '개인 (비사업자)', desc: '필수 서류 5종' },
];

export function BizTypeSelector({ value, onChange }: BizTypeSelectorProps) {
  return (
    <div className="flex gap-2.5">
      {TYPES.map(({ type, icon, name, desc }) => (
        <button
          key={type}
          onClick={() => onChange(type)}
          className={clsx(
            'flex-1 border-2 rounded-xl p-3.5 text-left cursor-pointer transition-all',
            value === type
              ? 'border-brand-blue bg-brand-blue-light'
              : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50'
          )}
        >
          <div className="text-xl mb-1.5">{icon}</div>
          <div className="text-[13px] font-semibold text-brand-navy">{name}</div>
          <div className={clsx('text-[11px] mt-0.5', value === type ? 'text-blue-500' : 'text-gray-400')}>
            {value === type ? `${desc} ✓ 선택됨` : desc}
          </div>
        </button>
      ))}
    </div>
  );
}

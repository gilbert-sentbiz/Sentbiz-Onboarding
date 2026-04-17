'use client';
import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { CustomerType } from '@/types';
import { CUSTOMER_TYPE_LABELS } from '@/lib/documents';
import { useRouter } from 'next/navigation';

interface NewCaseModalProps {
  open: boolean;
  onClose: () => void;
}

export function NewCaseModal({ open, onClose }: NewCaseModalProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    customer_name: '',
    company_name: '',
    customer_email: '',
    customer_type: 'CORPORATION' as CustomerType,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? '케이스 생성 실패');
      onClose();
      router.push(`/manager/cases/${json.data.id}`);
      router.refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '오류 발생');
    } finally {
      setLoading(false);
    }
  };

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="새 케이스 생성"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>취소</Button>
          <Button variant="primary" loading={loading} onClick={handleSubmit}>생성</Button>
        </>
      }
    >
      <div className="space-y-3">
        {error && <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>}
        <div>
          <label className="block text-[11px] font-medium text-gray-500 mb-1">고객 이름 *</label>
          <input
            className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-brand-blue"
            placeholder="홍길동"
            value={form.customer_name}
            onChange={set('customer_name')}
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-gray-500 mb-1">회사명 (선택)</label>
          <input
            className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-brand-blue"
            placeholder="(주)ABC"
            value={form.company_name}
            onChange={set('company_name')}
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-gray-500 mb-1">이메일 *</label>
          <input
            type="email"
            className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-brand-blue"
            placeholder="example@company.com"
            value={form.customer_email}
            onChange={set('customer_email')}
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-gray-500 mb-1">고객 유형 *</label>
          <select
            className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-brand-blue bg-white"
            value={form.customer_type}
            onChange={set('customer_type')}
          >
            {(Object.keys(CUSTOMER_TYPE_LABELS) as CustomerType[]).map((t) => (
              <option key={t} value={t}>{CUSTOMER_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </div>
      </div>
    </Modal>
  );
}

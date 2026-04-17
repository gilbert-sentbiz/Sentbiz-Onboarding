'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';

export default function CustomerEntryPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/customer/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? '오류가 발생했습니다.');
      router.push('/case');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : '오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface-bg flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-gray-200 p-8 w-full max-w-sm shadow-sm">
        <div className="w-10 h-10 bg-brand-navy rounded-lg flex items-center justify-center mb-5">
          <span className="text-white font-bold text-base">S</span>
        </div>
        <h2 className="text-lg font-semibold text-brand-navy mb-1.5">계약 서류 제출</h2>
        <p className="text-xs text-gray-400 mb-5 leading-relaxed">
          이메일 주소를 입력해 주세요. 담당자가 서류 접수 확인에 활용합니다.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-medium text-gray-500 mb-1">이메일 주소</label>
            <input
              type="email"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-brand-blue"
              placeholder="example@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {error && (
            <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            loading={loading}
            className="w-full justify-center py-2.5 text-[13px]"
          >
            서류 제출하기 →
          </Button>
        </form>

        <p className="text-[11px] text-gray-400 text-center mt-4">
          담당자에게 문의하려면 이메일로 연락해 주세요.
        </p>
      </div>
    </div>
  );
}

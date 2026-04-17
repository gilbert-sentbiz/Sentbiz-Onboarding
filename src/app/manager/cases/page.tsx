'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CaseStatusBadge, Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { Button } from '@/components/ui/Button';
import { NewCaseModal } from '@/components/manager/NewCaseModal';
import type { Case, CaseStatus, CustomerType } from '@/types';
import { CUSTOMER_TYPE_LABELS } from '@/lib/documents';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: '전체 상태' },
  { value: 'COLLECTING', label: '서류 수집 중' },
  { value: 'REVIEWING', label: '서류 검토 중' },
  { value: 'NEGOTIATING', label: '협상 중' },
  { value: 'FINAL_REVIEW', label: '최종 검토' },
  { value: 'COMPLETED', label: '완료' },
  { value: 'HOLD', label: '보류' },
];

export default function CasesPage() {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [newCaseOpen, setNewCaseOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (typeFilter) params.set('customer_type', typeFilter);
    const res = await fetch(`/api/cases?${params}`);
    const { data } = await res.json();
    setCases(data ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [statusFilter, typeFilter]);

  const stats = {
    total: cases.length,
    collecting: cases.filter((c) => c.status === 'COLLECTING').length,
    reviewing: cases.filter((c) => c.status === 'REVIEWING').length,
    completed: cases.filter((c) => c.status === 'COMPLETED').length,
  };

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* 상단 바 */}
      <div className="h-[52px] bg-white border-b border-gray-200 flex items-center px-5 gap-3 flex-shrink-0">
        <div>
          <span className="text-[15px] font-semibold text-brand-navy">케이스 목록</span>
          <span className="text-xs text-gray-400 ml-1.5">전체 {stats.total}건</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <select
            className="border border-gray-300 rounded-md px-2.5 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-brand-blue"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select
            className="border border-gray-300 rounded-md px-2.5 py-1.5 text-xs text-gray-700 bg-white focus:outline-none focus:border-brand-blue"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="">전체 유형</option>
            {(Object.keys(CUSTOMER_TYPE_LABELS) as CustomerType[]).map((k) => (
              <option key={k} value={k}>{CUSTOMER_TYPE_LABELS[k]}</option>
            ))}
          </select>
          <Button variant="primary" onClick={() => setNewCaseOpen(true)}>+ 케이스 생성</Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {/* 통계 카드 */}
        <div className="grid grid-cols-4 gap-3 mb-4">
          {[
            { label: '전체 케이스', value: stats.total, color: '' },
            { label: '서류 수집 중', value: stats.collecting, color: 'text-amber-600' },
            { label: '검토 중', value: stats.reviewing, color: 'text-purple-600' },
            { label: '완료', value: stats.completed, color: 'text-green-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-3.5">
              <p className="text-[11px] text-gray-400 mb-1">{s.label}</p>
              <p className={`text-2xl font-semibold text-brand-navy ${s.color}`}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* 테이블 */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50">
                {['케이스 ID', '고객명', '유형', '상태', '서류 진행률', '마지막 활동', ''].map((h) => (
                  <th key={h} className="text-left text-[11px] font-semibold text-gray-500 px-3 py-2 border-b border-gray-200">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400 text-sm">로딩 중...</td></tr>
              ) : cases.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-gray-400 text-sm">케이스가 없습니다.</td></tr>
              ) : (
                cases.map((c) => {
                  const docs = (c.documents as { status: string }[] | undefined) ?? [];
                  const total = docs.length;
                  const done = docs.filter((d) => ['APPROVED', 'SUBMITTED'].includes(d.status)).length;
                  const pct = total > 0 ? (done / total) * 100 : 0;
                  return (
                    <tr key={c.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="px-3 py-2.5">
                        <span className="text-xs font-medium text-brand-blue">{c.case_number}</span>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-700">
                        {c.customer_name}
                        {c.company_name && <span className="text-gray-400 ml-1">{c.company_name}</span>}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant={c.customer_type === 'CORPORATION' ? 'blue' : 'gray'}>
                          {CUSTOMER_TYPE_LABELS[c.customer_type]}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5">
                        <CaseStatusBadge status={c.status as CaseStatus} />
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <Progress
                            value={pct}
                            variant={pct === 100 ? 'green' : 'amber'}
                            className="w-20"
                          />
                          <span className="text-[11px] text-gray-400">{done}/{total}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-gray-400">
                        {formatDistanceToNow(new Date(c.updated_at), { addSuffix: true, locale: ko })}
                      </td>
                      <td className="px-3 py-2.5">
                        <Link href={`/manager/cases/${c.id}`}>
                          <Button size="sm" variant="ghost">보기</Button>
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <NewCaseModal open={newCaseOpen} onClose={() => { setNewCaseOpen(false); load(); }} />
    </div>
  );
}

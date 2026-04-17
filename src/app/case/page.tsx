'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { BizTypeSelector } from '@/components/customer/BizTypeSelector';
import { UploadZone } from '@/components/customer/UploadZone';
import { DocStatusBadge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { Button } from '@/components/ui/Button';
import { DOCUMENT_DEFINITIONS, GUIDE_NOTES } from '@/lib/documents';
import type { Case, Document, CustomerType } from '@/types';

export default function CasePage() {
  const router = useRouter();
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // 케이스 데이터 로드 (쿠키로 인증)
  const load = useCallback(async () => {
    setLoading(true);
    try {
      // 인증 확인
      const verifyRes = await fetch('/api/customer/me');
      if (!verifyRes.ok) { router.push('/'); return; }
      const { case_id } = await verifyRes.json();

      const res = await fetch(`/api/cases/${case_id}`);
      if (!res.ok) { router.push('/'); return; }
      const { data } = await res.json();
      setCaseData(data);
      setDocuments(data.documents ?? []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { load(); }, [load]);

  const onUploadComplete = useCallback((docId: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, status: 'SUBMITTED' } : d))
    );
    setSelectedDocId(null);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-bg flex items-center justify-center">
        <div className="text-gray-400 text-sm">로딩 중...</div>
      </div>
    );
  }

  if (!caseData) return null;

  const customerType = caseData.customer_type;
  const definitions = DOCUMENT_DEFINITIONS[customerType] ?? [];
  const guideNotes = GUIDE_NOTES[customerType] ?? [];

  const total = documents.length;
  const done = documents.filter((d) => ['APPROVED', 'SUBMITTED'].includes(d.status)).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const selectedDoc = documents.find((d) => d.id === selectedDocId);

  return (
    <div className="min-h-screen bg-surface-bg">
      {/* 헤더 */}
      <div className="bg-white border-b border-gray-200 px-5 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-[15px] font-semibold text-brand-navy">서류 제출</h1>
          <p className="text-xs text-gray-400 mt-0.5">
            케이스 {caseData.case_number}
            {caseData.assigned_manager && ` · 담당자: ${caseData.assigned_manager.name}`}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => { document.cookie = 'sentbiz_customer=; Max-Age=0'; router.push('/'); }}>
          나가기
        </Button>
      </div>

      <div className="max-w-4xl mx-auto p-5">
        {/* 사업자 유형 */}
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-3">
          <h2 className="text-[13px] font-semibold text-brand-navy mb-3">사업자 유형</h2>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700 mb-3">
            ℹ 사업자 유형에 따라 제출 서류가 다릅니다. 유형을 확인해 주세요.
          </div>
          <BizTypeSelector value={customerType as CustomerType} onChange={() => {}} />
        </div>

        <div className="flex gap-3">
          {/* 메인: 서류 목록 */}
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-xl border border-gray-200 p-4 mb-3">
              <h2 className="text-[13px] font-semibold text-brand-navy mb-1">서류 업로드</h2>
              <div className="mt-2">
                <label className="block text-[11px] font-medium text-gray-500 mb-1">제출할 서류 선택</label>
                <select
                  className="w-full px-3 py-1.5 border border-gray-300 rounded-md text-xs focus:outline-none focus:border-brand-blue bg-white"
                  value={selectedDocId ?? ''}
                  onChange={(e) => setSelectedDocId(e.target.value || null)}
                >
                  <option value="">서류를 선택하세요</option>
                  {documents
                    .filter((d) => d.status !== 'APPROVED')
                    .map((d) => (
                      <option key={d.id} value={d.id}>{d.doc_label}</option>
                    ))}
                </select>
              </div>

              {selectedDocId && selectedDoc && caseData && (
                <UploadZone
                  docId={selectedDocId}
                  caseId={caseData.id}
                  onComplete={onUploadComplete}
                />
              )}
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[13px] font-semibold text-brand-navy">
                  필수 서류 ({total}종)
                </h2>
                <span className="text-[11px] text-gray-400">{done}/{total} 완료</span>
              </div>
              <Progress
                value={pct}
                variant={pct === 100 ? 'green' : pct > 0 ? 'amber' : 'blue'}
                className="mb-3"
              />

              <div className="space-y-1.5">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    onClick={() => doc.status !== 'APPROVED' && setSelectedDocId(doc.id)}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all
                      ${doc.status === 'REJECTED'
                        ? 'border-red-200 bg-red-50'
                        : doc.status === 'APPROVED'
                        ? 'border-green-200 bg-green-50 cursor-default'
                        : selectedDocId === doc.id
                        ? 'border-brand-blue bg-brand-blue-light'
                        : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50'
                      }`}
                  >
                    <div className={`w-8 h-8 rounded-md flex items-center justify-center text-sm flex-shrink-0
                      ${doc.s3_key ? 'bg-blue-50' : 'bg-gray-100 border-2 border-dashed border-gray-300'}`}>
                      {doc.s3_key ? '📄' : '+'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-medium truncate ${!doc.s3_key ? 'text-gray-400' : 'text-gray-700'}`}>
                        {doc.doc_label}
                      </p>
                      {doc.original_filename && (
                        <p className="text-[10px] text-gray-400 truncate">{doc.original_filename}</p>
                      )}
                      {doc.rejection_reason && (
                        <p className="text-[10px] text-red-600 mt-0.5">반려 사유: {doc.rejection_reason}</p>
                      )}
                      {!doc.s3_key && <p className="text-[10px] text-gray-400">미제출</p>}
                    </div>
                    <DocStatusBadge status={doc.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 사이드: 제출 안내 */}
          <div className="w-60 flex-shrink-0">
            <div className="bg-white rounded-xl border border-gray-200 p-4 sticky top-5">
              <h3 className="text-[13px] font-semibold text-brand-navy mb-3">제출 안내</h3>
              <ul className="space-y-1.5 text-xs text-gray-600 leading-relaxed">
                {guideNotes.map((note, i) => (
                  <li key={i}>• {note}</li>
                ))}
              </ul>
              <hr className="my-3 border-gray-100" />
              <ul className="space-y-1 text-xs text-gray-600">
                <li>• 파일 형식: PDF, JPG, PNG</li>
                <li>• 파일당 최대 20MB</li>
              </ul>
              <hr className="my-3 border-gray-100" />
              <p className="text-[11px] text-gray-400">
                반려된 서류는 사유 확인 후 재제출해 주세요.
              </p>

              {pct === 100 && (
                <div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-2.5 text-[11px] text-green-700">
                  ✓ 모든 서류가 제출되었습니다. 담당자 검토를 기다려 주세요.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

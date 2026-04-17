'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Badge, CaseStatusBadge, DocStatusBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import type { Case, Document, NegotiationThread, Proposal, AuditLog, CaseStatus } from '@/types';
import { CUSTOMER_TYPE_LABELS } from '@/lib/documents';
import { formatDistanceToNow, format } from 'date-fns';
import { ko } from 'date-fns/locale';

const TABS = [
  { key: 'docs', label: '서류 검토' },
  { key: 'nego', label: '협상' },
  { key: 'memo', label: '메모' },
  { key: 'timeline', label: '타임라인' },
];

const ACTION_LABELS: Record<string, string> = {
  CASE_CREATED: '케이스 생성',
  DOC_UPLOADED: '서류 제출',
  DOC_APPROVED: '서류 승인',
  DOC_REJECTED: '서류 반려',
  CASE_STATUS_CHANGED: '상태 변경',
  DOC_DOWNLOADED: '서류 다운로드',
};

export default function CaseDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { id } = params;

  const [caseData, setCaseData] = useState<Case | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [threads, setThreads] = useState<NegotiationThread[]>([]);
  const [timeline, setTimeline] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('docs');
  const [memo, setMemo] = useState('');
  const [savingMemo, setSavingMemo] = useState(false);

  // 서류 미리보기/승인 모달
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // 협상
  const [negoForm, setNegoForm] = useState({ title: '', initial_value: '', comment: '' });
  const [negoLoading, setNegoLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/cases/${id}`);
    if (!res.ok) { router.push('/manager/cases'); return; }
    const { data } = await res.json();
    setCaseData(data);
    setDocuments(
      [...(data.documents ?? [])].sort((a: Document, b: Document) => a.sort_order - b.sort_order)
    );
    setThreads(data.negotiation_threads ?? []);
    setMemo(data.internal_memo ?? '');
    setLoading(false);
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  const loadTimeline = useCallback(async () => {
    const res = await fetch(`/api/cases/${id}/timeline`);
    const { data } = await res.json();
    setTimeline(data ?? []);
  }, [id]);

  useEffect(() => {
    if (tab === 'timeline') loadTimeline();
  }, [tab, loadTimeline]);

  const openPreview = async (doc: Document) => {
    setPreviewDoc(doc);
    setRejectReason('');
    setPreviewUrl(null);
    if (doc.s3_key) {
      const res = await fetch(`/api/cases/${id}/download-url/${doc.id}`);
      if (res.ok) {
        const { url } = await res.json();
        setPreviewUrl(url);
      }
    }
  };

  const reviewDoc = async (action: 'APPROVE' | 'REJECT') => {
    if (!previewDoc) return;
    setActionLoading(true);
    await fetch(`/api/cases/${id}/documents/${previewDoc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, rejection_reason: rejectReason }),
    });
    setPreviewDoc(null);
    await load();
    setActionLoading(false);
  };

  const saveMemo = async () => {
    setSavingMemo(true);
    await fetch(`/api/cases/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ internal_memo: memo }),
    });
    setSavingMemo(false);
  };

  const requestLegal = async () => {
    await fetch(`/api/cases/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ legal_review_requested: true }),
    });
    await load();
  };

  const changeStatus = async (status: CaseStatus) => {
    await fetch(`/api/cases/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await load();
  };

  const createNego = async () => {
    setNegoLoading(true);
    await fetch(`/api/cases/${id}/negotiations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(negoForm),
    });
    setNegoForm({ title: '', initial_value: '', comment: '' });
    await load();
    setNegoLoading(false);
  };

  const addProposal = async (threadId: string, value: string, comment?: string, accept?: boolean) => {
    await fetch(`/api/cases/${id}/negotiations/${threadId}/proposals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value, comment, action: accept ? 'ACCEPT' : 'PROPOSE' }),
    });
    await load();
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-gray-400 text-sm">로딩 중...</div>
      </div>
    );
  }
  if (!caseData) return null;

  const total = documents.length;
  const done = documents.filter((d) => d.status === 'APPROVED').length;
  const submitted = documents.filter((d) => d.status === 'SUBMITTED').length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      {/* 상단 바 */}
      <div className="h-[52px] bg-white border-b border-gray-200 flex items-center px-4 gap-3 flex-shrink-0">
        <Link href="/manager/cases">
          <Button size="sm" variant="ghost">← 목록</Button>
        </Link>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-[13px] font-semibold text-brand-navy truncate">
            {caseData.case_number} · {caseData.customer_name}
            {caseData.company_name && ` ${caseData.company_name}`}
          </span>
          <CaseStatusBadge status={caseData.status as CaseStatus} />
          <Badge variant={caseData.customer_type === 'CORPORATION' ? 'blue' : 'gray'}>
            {CUSTOMER_TYPE_LABELS[caseData.customer_type]}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => changeStatus('HOLD')}>보류 처리</Button>
          <Button size="sm" variant="primary" onClick={requestLegal}>법무팀에 검토 요청</Button>
        </div>
      </div>

      {/* 본문 */}
      <div className="flex-1 overflow-y-auto p-4">
        <Tabs tabs={TABS} active={tab} onChange={setTab} />

        {/* 서류 검토 탭 */}
        {tab === 'docs' && (
          <div className="flex gap-3">
            <div className="flex-1 min-w-0">
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-[13px] font-semibold text-brand-navy">
                    필수 서류 ({total}종)
                  </h3>
                  <span className="text-[11px] text-gray-400">
                    승인 {done}/{total} · 제출대기 {submitted}
                  </span>
                </div>
                <Progress value={pct} variant={pct === 100 ? 'green' : 'amber'} className="mb-4" />

                <div className="space-y-2">
                  {documents.map((doc) => (
                    <div
                      key={doc.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-lg border transition-all
                        ${doc.status === 'REJECTED' ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-white hover:border-blue-300'}`}
                    >
                      <div className={`w-8 h-8 rounded-md flex items-center justify-center text-sm flex-shrink-0
                        ${doc.s3_key ? 'bg-blue-50' : 'bg-gray-100 border-2 border-dashed border-gray-300'}`}>
                        {doc.s3_key ? '📄' : '+'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-xs font-medium ${!doc.s3_key ? 'text-gray-400' : 'text-gray-700'}`}>
                          {doc.doc_label}
                        </p>
                        {doc.original_filename && (
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            {doc.original_filename} · {doc.uploaded_at && format(new Date(doc.uploaded_at), 'MM.dd HH:mm')}
                          </p>
                        )}
                        {doc.rejection_reason && (
                          <p className="text-[10px] text-red-600 mt-0.5">반려: {doc.rejection_reason}</p>
                        )}
                        {!doc.s3_key && <p className="text-[10px] text-gray-400">미제출</p>}
                      </div>
                      <DocStatusBadge status={doc.status} />
                      {doc.s3_key && (
                        <Button size="sm" variant="ghost" onClick={() => openPreview(doc)}>미리보기</Button>
                      )}
                      {doc.status === 'SUBMITTED' && (
                        <>
                          <Button size="sm" variant="primary" onClick={async () => {
                            setPreviewDoc(doc);
                            await reviewDoc('APPROVE');
                          }}>승인</Button>
                          <Button size="sm" variant="danger" onClick={() => openPreview(doc)}>반려</Button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 사이드: 고객 정보 + 내부 메모 */}
            <div className="w-60 flex-shrink-0 space-y-3">
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <h3 className="text-[13px] font-semibold text-brand-navy mb-3">고객 정보</h3>
                <table className="w-full text-xs leading-loose">
                  <tbody>
                    {[
                      ['이름', caseData.customer_name],
                      ['회사', caseData.company_name ?? '—'],
                      ['유형', CUSTOMER_TYPE_LABELS[caseData.customer_type]],
                      ['이메일', caseData.customer_email],
                      ['생성일', format(new Date(caseData.created_at), 'yyyy.MM.dd')],
                    ].map(([label, value]) => (
                      <tr key={label}>
                        <td className="text-gray-400 pr-2">{label}</td>
                        <td className="font-medium text-gray-700 truncate max-w-[130px]">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <h3 className="text-[13px] font-semibold text-brand-navy mb-1">
                  내부 메모 <span className="font-normal text-gray-400 text-[11px]">(고객 비공개)</span>
                </h3>
                <textarea
                  className="w-full px-2.5 py-2 border border-gray-200 rounded-md text-xs resize-none focus:outline-none focus:border-brand-blue mt-2"
                  rows={4}
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                />
                <Button
                  size="sm"
                  variant="ghost"
                  className="w-full mt-2"
                  loading={savingMemo}
                  onClick={saveMemo}
                >
                  저장
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* 협상 탭 */}
        {tab === 'nego' && (
          <div className="flex gap-3">
            <div className="flex-1 space-y-3">
              {threads.length === 0 && (
                <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-400 text-sm">
                  아직 협상 항목이 없습니다.
                </div>
              )}
              {threads.map((thread) => {
                const proposals: Proposal[] = (thread.proposals as Proposal[]) ?? [];
                return (
                  <div key={thread.id} className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[13px] font-semibold text-brand-navy">{thread.title}</h3>
                      <Badge variant={thread.status === 'AGREED' ? 'green' : thread.status === 'CLOSED' ? 'gray' : 'amber'}>
                        {thread.status === 'AGREED' ? '✓ 합의 완료' : thread.status === 'CLOSED' ? '종료' : '협상 중'}
                      </Badge>
                    </div>
                    {thread.status === 'AGREED' && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center mb-3">
                        <p className="text-[11px] text-gray-500">최종 합의 금액</p>
                        <p className="text-lg font-semibold text-green-700">{thread.agreed_value}</p>
                        {thread.agreed_at && (
                          <p className="text-[10px] text-gray-400">
                            {format(new Date(thread.agreed_at), 'yyyy.MM.dd HH:mm')} 합의
                          </p>
                        )}
                      </div>
                    )}
                    <div className="space-y-2">
                      {proposals.map((p) => (
                        <div
                          key={p.id}
                          className={`rounded-lg p-2.5 max-w-[80%] border text-xs
                            ${p.proposer_type === 'MANAGER'
                              ? 'ml-auto bg-brand-blue-light border-brand-blue-border'
                              : 'bg-gray-50 border-gray-200'}`}
                        >
                          <p className="font-semibold text-brand-navy">{p.value}</p>
                          {p.comment && <p className="text-gray-500 mt-0.5">{p.comment}</p>}
                          <p className="text-[10px] text-gray-400 mt-1">
                            {p.proposer_type === 'MANAGER' ? '담당자' : '고객'} ·{' '}
                            {format(new Date(p.created_at), 'MM.dd HH:mm')}
                            {' · '}
                            <Badge variant={p.status === 'ACCEPTED' ? 'green' : p.status === 'SUPERSEDED' ? 'gray' : 'amber'}>
                              {p.status === 'ACCEPTED' ? '수락' : p.status === 'SUPERSEDED' ? '만료' : '대기'}
                            </Badge>
                          </p>
                        </div>
                      ))}
                    </div>
                    {thread.status === 'OPEN' && (
                      <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
                        <NewProposalForm threadId={thread.id} onSubmit={(v, c, accept) => addProposal(thread.id, v, c, accept)} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="w-60 flex-shrink-0">
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <h3 className="text-[13px] font-semibold text-brand-navy mb-3">새 협상 항목</h3>
                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">항목명</label>
                    <input
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-none focus:border-brand-blue"
                      placeholder="예: 계약 금액"
                      value={negoForm.title}
                      onChange={(e) => setNegoForm((f) => ({ ...f, title: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">초기 제안</label>
                    <input
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-none focus:border-brand-blue"
                      placeholder="예: 15,000,000원"
                      value={negoForm.initial_value}
                      onChange={(e) => setNegoForm((f) => ({ ...f, initial_value: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-gray-500 mb-1">코멘트</label>
                    <textarea
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-xs resize-none focus:outline-none focus:border-brand-blue"
                      rows={2}
                      value={negoForm.comment}
                      onChange={(e) => setNegoForm((f) => ({ ...f, comment: e.target.value }))}
                    />
                  </div>
                  <Button
                    variant="primary"
                    className="w-full"
                    loading={negoLoading}
                    onClick={createNego}
                  >
                    제안 발송
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 메모 탭 */}
        {tab === 'memo' && (
          <div className="max-w-lg bg-white rounded-xl border border-gray-200 p-4">
            <h3 className="text-[13px] font-semibold text-brand-navy mb-1">
              내부 메모 <span className="font-normal text-[11px] text-gray-400">(고객에게 비공개)</span>
            </h3>
            <textarea
              className="w-full mt-2 px-3 py-2 border border-gray-200 rounded-md text-xs resize-none focus:outline-none focus:border-brand-blue"
              rows={8}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
            />
            <Button variant="primary" className="mt-2" loading={savingMemo} onClick={saveMemo}>저장</Button>
          </div>
        )}

        {/* 타임라인 탭 */}
        {tab === 'timeline' && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 max-w-xl">
            <h3 className="text-[13px] font-semibold text-brand-navy mb-4">활동 타임라인</h3>
            {timeline.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-4">활동 이력이 없습니다.</p>
            ) : (
              <div className="space-y-4">
                {timeline.map((log, idx) => (
                  <div key={log.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs border
                        ${log.action.includes('APPROVED') ? 'bg-green-50 border-green-200' :
                          log.action.includes('REJECTED') ? 'bg-amber-50 border-amber-200' :
                          'bg-blue-50 border-blue-200'}`}>
                        {log.action.includes('APPROVED') ? '✓' : log.action.includes('REJECTED') ? '⚠' : '📄'}
                      </div>
                      {idx < timeline.length - 1 && (
                        <div className="w-px flex-1 bg-gray-200 mt-1" />
                      )}
                    </div>
                    <div className="pb-4">
                      <p className="text-xs font-medium text-gray-700">
                        {ACTION_LABELS[log.action] ?? log.action}
                        {(log.details as { doc_label?: string; rejection_reason?: string } | null)?.doc_label && (
                          <span className="font-normal text-gray-500"> — {(log.details as { doc_label: string }).doc_label}</span>
                        )}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {format(new Date(log.created_at), 'yyyy.MM.dd HH:mm')}
                        {log.actor_email && ` · ${log.actor_email}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 서류 미리보기 모달 */}
      <Modal
        open={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={`📄 ${previewDoc?.doc_label}`}
        width="max-w-xl"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPreviewDoc(null)}>닫기</Button>
            {previewUrl && (
              <a href={previewUrl} download>
                <Button variant="ghost">⬇ 다운로드</Button>
              </a>
            )}
            {previewDoc?.status === 'SUBMITTED' && (
              <>
                <Button variant="primary" loading={actionLoading} onClick={() => reviewDoc('APPROVE')}>✓ 승인</Button>
                <Button variant="danger" loading={actionLoading} onClick={() => reviewDoc('REJECT')}>반려</Button>
              </>
            )}
          </>
        }
      >
        <div className="bg-gray-50 rounded-lg border border-gray-200 h-48 flex items-center justify-center mb-3">
          {previewUrl ? (
            previewDoc?.file_type?.startsWith('image/') ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previewUrl} alt="preview" className="max-h-44 max-w-full object-contain rounded" />
            ) : (
              <div className="text-center">
                <p className="text-3xl mb-2">📄</p>
                <a href={previewUrl} target="_blank" rel="noopener noreferrer"
                   className="text-xs text-brand-blue underline">
                  새 탭에서 열기
                </a>
              </div>
            )
          ) : (
            <div className="text-center text-gray-400">
              <p className="text-3xl mb-2">📄</p>
              <p className="text-xs">{previewDoc?.s3_key ? '로딩 중...' : '파일 없음'}</p>
            </div>
          )}
        </div>
        {previewDoc?.status === 'SUBMITTED' && (
          <div>
            <label className="block text-[11px] font-medium text-gray-500 mb-1">
              반려 사유 <span className="text-gray-400">(반려 시 필수)</span>
            </label>
            <textarea
              className="w-full px-3 py-2 border border-gray-200 rounded-md text-xs resize-none focus:outline-none focus:border-brand-blue"
              rows={2}
              placeholder="고객에게 표시될 반려 사유를 입력하세요"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}

function NewProposalForm({
  threadId,
  onSubmit,
}: {
  threadId: string;
  onSubmit: (value: string, comment?: string, accept?: boolean) => void;
}) {
  const [value, setValue] = useState('');
  const [comment, setComment] = useState('');
  return (
    <div className="flex gap-2 items-end">
      <div className="flex-1">
        <input
          className="w-full px-2.5 py-1.5 border border-gray-200 rounded-md text-xs focus:outline-none focus:border-brand-blue"
          placeholder="역제안 수치"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      <div className="flex gap-1.5">
        <Button size="sm" variant="ghost" onClick={() => onSubmit('', undefined, true)}>수락</Button>
        <Button
          size="sm"
          variant="primary"
          onClick={() => { onSubmit(value, comment); setValue(''); setComment(''); }}
          disabled={!value}
        >
          역제안
        </Button>
      </div>
    </div>
  );
}

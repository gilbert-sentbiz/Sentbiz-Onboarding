import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase-server';
import * as notif from '@/lib/notifications';

type Params = { params: { id: string; docId: string } };

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id, docId } = params;
  const body = await req.json();
  const { action, rejection_reason } = body; // action: 'APPROVE' | 'REJECT'

  if (!action) return NextResponse.json({ error: 'action required' }, { status: 400 });
  if (action === 'REJECT' && !rejection_reason) {
    return NextResponse.json({ error: '반려 사유를 입력해 주세요.' }, { status: 400 });
  }

  const db = createServerClient();

  const { data: manager } = await db
    .from('users')
    .select('id')
    .eq('email', session.user.email!)
    .single();

  const updates =
    action === 'APPROVE'
      ? { status: 'APPROVED', reviewed_at: new Date().toISOString(), reviewed_by: manager?.id, rejection_reason: null }
      : { status: 'REJECTED', reviewed_at: new Date().toISOString(), reviewed_by: manager?.id, rejection_reason };

  const { data: doc, error } = await db
    .from('documents')
    .update(updates)
    .eq('id', docId)
    .eq('case_id', id)
    .select()
    .single();

  if (error || !doc) return NextResponse.json({ error: error?.message ?? 'Not found' }, { status: 500 });

  // 케이스 정보 조회
  const { data: caseData } = await db.from('cases').select('*').eq('id', id).single();
  if (!caseData) return NextResponse.json({ data: doc });

  // 알림 발송
  if (action === 'APPROVE') {
    await notif.onDocumentApproved(caseData, doc);

    // 모든 필수 서류가 승인되면 케이스 상태 자동 전환
    const { data: allDocs } = await db
      .from('documents')
      .select('status, is_required')
      .eq('case_id', id);

    const required = allDocs?.filter((d) => d.is_required) ?? [];
    const allApproved = required.every((d) => d.status === 'APPROVED');
    if (allApproved && caseData.status === 'COLLECTING') {
      await db.from('cases').update({ status: 'REVIEWING' }).eq('id', id);
    }
  } else {
    await notif.onDocumentRejected(caseData, doc, rejection_reason);
  }

  // 감사 로그
  await db.from('audit_logs').insert({
    actor_type: 'MANAGER',
    actor_email: session.user.email,
    actor_user_id: manager?.id,
    action: action === 'APPROVE' ? 'DOC_APPROVED' : 'DOC_REJECTED',
    entity_type: 'document',
    entity_id: docId,
    case_id: id,
    details: { doc_label: doc.doc_label, rejection_reason: rejection_reason ?? null },
  });

  return NextResponse.json({ data: doc });
}

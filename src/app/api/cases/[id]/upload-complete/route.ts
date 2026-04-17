import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';
import { verifyCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import * as notif from '@/lib/notifications';

type Params = { params: { id: string } };

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = params;

  const session = await getServerSession(authOptions);
  const customerToken = req.cookies.get(CUSTOMER_COOKIE)?.value;
  const customerSession = customerToken ? await verifyCustomerToken(customerToken) : null;

  if (!session?.user && !customerSession) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (customerSession && customerSession.case_id !== id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { doc_id, s3_key, filename, file_size, file_type } = await req.json();
  if (!doc_id || !s3_key) {
    return NextResponse.json({ error: '필수 파라미터가 없습니다.' }, { status: 400 });
  }

  const db = createServerClient();

  // 이전 버전 보존
  const { data: existing } = await db
    .from('documents')
    .select('s3_key, original_filename, file_size, file_type')
    .eq('id', doc_id)
    .single();

  if (existing?.s3_key) {
    await db.from('document_versions').insert({
      document_id: doc_id,
      s3_key: existing.s3_key,
      original_filename: existing.original_filename,
      file_size: existing.file_size,
      file_type: existing.file_type,
    });
  }

  // 서류 상태 업데이트
  const { data: doc, error } = await db
    .from('documents')
    .update({
      s3_key,
      original_filename: filename,
      file_size,
      file_type,
      status: 'SUBMITTED',
      uploaded_at: new Date().toISOString(),
      rejection_reason: null,
    })
    .eq('id', doc_id)
    .eq('case_id', id)
    .select()
    .single();

  if (error || !doc) return NextResponse.json({ error: error?.message ?? 'Not found' }, { status: 500 });

  // 케이스 정보 조회 후 알림
  const { data: caseData } = await db.from('cases').select('*').eq('id', id).single();
  if (caseData) {
    await notif.onDocumentSubmitted(caseData, doc);
  }

  // 감사 로그
  const actorEmail = customerSession?.email ?? session?.user?.email;
  await db.from('audit_logs').insert({
    actor_type: customerSession ? 'CUSTOMER' : 'MANAGER',
    actor_email: actorEmail,
    action: 'DOC_UPLOADED',
    entity_type: 'document',
    entity_id: doc_id,
    case_id: id,
    details: { doc_label: doc.doc_label, filename, file_size },
  });

  return NextResponse.json({ data: doc });
}

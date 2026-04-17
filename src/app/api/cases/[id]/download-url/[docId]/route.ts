import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase-server';
import { verifyCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';
import { getPresignedDownloadUrl } from '@/lib/s3';

type Params = { params: { id: string; docId: string } };

export async function GET(req: NextRequest, { params }: Params) {
  const { id, docId } = params;
  const session = await getServerSession(authOptions);
  const customerToken = req.cookies.get(CUSTOMER_COOKIE)?.value;
  const customerSession = customerToken ? await verifyCustomerToken(customerToken) : null;

  if (!session?.user && !customerSession) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (customerSession && customerSession.case_id !== id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const db = createServerClient();
  const { data: doc } = await db
    .from('documents')
    .select('s3_key, original_filename')
    .eq('id', docId)
    .eq('case_id', id)
    .single();

  if (!doc?.s3_key) {
    return NextResponse.json({ error: '파일이 없습니다.' }, { status: 404 });
  }

  const url = await getPresignedDownloadUrl(doc.s3_key, doc.original_filename ?? undefined);

  // 접근 로그
  const actorEmail = customerSession?.email ?? session?.user?.email;
  await db.from('audit_logs').insert({
    actor_type: customerSession ? 'CUSTOMER' : 'MANAGER',
    actor_email: actorEmail,
    action: 'DOC_DOWNLOADED',
    entity_type: 'document',
    entity_id: docId,
    case_id: id,
  });

  return NextResponse.json({ url });
}

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase-server';
import { verifyCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';

type Params = { params: { id: string } };

export async function GET(req: NextRequest, { params }: Params) {
  const { id } = params;
  const db = createServerClient();

  // 내부 직원 세션 확인
  const session = await getServerSession(authOptions);

  // 고객 세션 확인
  const customerToken = req.cookies.get(CUSTOMER_COOKIE)?.value;
  const customerSession = customerToken ? await verifyCustomerToken(customerToken) : null;

  if (!session?.user && !customerSession) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 고객은 본인 케이스만 접근 가능
  if (customerSession && customerSession.case_id !== id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { data, error } = await db
    .from('cases')
    .select(`
      *,
      assigned_manager:users!cases_assigned_manager_id_fkey(id, name, email),
      documents(*, reviewer:users!documents_reviewed_by_fkey(id, name)),
      negotiation_threads(*, proposals(*))
    `)
    .eq('id', id)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: '케이스를 찾을 수 없습니다.' }, { status: 404 });
  }

  return NextResponse.json({ data });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = params;
  const body = await req.json();
  const allowed = ['status', 'internal_memo', 'legal_review_requested', 'customer_type'];
  const updates: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) updates[key] = body[key];
  }

  const db = createServerClient();
  const { data, error } = await db
    .from('cases')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // 상태 변경 감사 로그
  if ('status' in updates) {
    const { data: manager } = await db
      .from('users')
      .select('id')
      .eq('email', session.user.email!)
      .single();
    await db.from('audit_logs').insert({
      actor_type: 'MANAGER',
      actor_email: session.user.email,
      actor_user_id: manager?.id,
      action: 'CASE_STATUS_CHANGED',
      entity_type: 'case',
      entity_id: id,
      case_id: id,
      details: { new_status: updates.status },
    });
  }

  return NextResponse.json({ data });
}

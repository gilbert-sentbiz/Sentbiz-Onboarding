import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase-server';
import { verifyCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';

type Params = { params: { id: string } };

export async function GET(req: NextRequest, { params }: Params) {
  const { id } = params;
  const session = await getServerSession(authOptions);
  const customerToken = req.cookies.get(CUSTOMER_COOKIE)?.value;
  const customerSession = customerToken ? await verifyCustomerToken(customerToken) : null;

  if (!session?.user && !customerSession) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = createServerClient();
  const { data, error } = await db
    .from('negotiation_threads')
    .select('*, proposals(*, proposer:users!proposals_proposer_id_fkey(id, name))')
    .eq('case_id', id)
    .order('created_at');

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id } = params;
  const { title, initial_value, comment } = await req.json();
  if (!title || !initial_value) {
    return NextResponse.json({ error: '항목명과 초기 제안 수치를 입력해 주세요.' }, { status: 400 });
  }

  const db = createServerClient();
  const { data: manager } = await db
    .from('users')
    .select('id')
    .eq('email', session.user.email!)
    .single();

  const { data: thread, error } = await db
    .from('negotiation_threads')
    .insert({ case_id: id, title, created_by: manager?.id })
    .select()
    .single();

  if (error || !thread) return NextResponse.json({ error: error?.message }, { status: 500 });

  await db.from('proposals').insert({
    thread_id: thread.id,
    proposer_type: 'MANAGER',
    proposer_id: manager?.id,
    value: initial_value,
    comment: comment ?? null,
  });

  return NextResponse.json({ data: thread }, { status: 201 });
}

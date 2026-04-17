import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase-server';
import { verifyCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';
import * as slack from '@/lib/slack';
import { CUSTOMER_TYPE_LABELS } from '@/lib/documents';
import type { CustomerType } from '@/types';

type Params = { params: { id: string; threadId: string } };

export async function POST(req: NextRequest, { params }: Params) {
  const { id, threadId } = params;
  const session = await getServerSession(authOptions);
  const customerToken = req.cookies.get(CUSTOMER_COOKIE)?.value;
  const customerSession = customerToken ? await verifyCustomerToken(customerToken) : null;

  if (!session?.user && !customerSession) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (customerSession && customerSession.case_id !== id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { value, comment, action } = await req.json();
  // action: 'PROPOSE' | 'ACCEPT'

  const db = createServerClient();

  if (action === 'ACCEPT') {
    // 최신 제안 수락
    const { data: thread } = await db
      .from('negotiation_threads')
      .select('*, proposals(id, value)')
      .eq('id', threadId)
      .single();

    const lastProposal = thread?.proposals?.[thread.proposals.length - 1];
    if (!lastProposal) return NextResponse.json({ error: '제안이 없습니다.' }, { status: 400 });

    await db
      .from('negotiation_threads')
      .update({ status: 'AGREED', agreed_value: lastProposal.value, agreed_at: new Date().toISOString() })
      .eq('id', threadId);

    await db.from('proposals').update({ status: 'ACCEPTED' }).eq('id', lastProposal.id);

    return NextResponse.json({ success: true });
  }

  // 새 제안 / 역제안
  if (!value) return NextResponse.json({ error: '제안 수치를 입력해 주세요.' }, { status: 400 });

  let proposerId: string | undefined;
  let proposerType: 'MANAGER' | 'CUSTOMER' = 'CUSTOMER';

  if (session?.user) {
    const { data: manager } = await db
      .from('users')
      .select('id')
      .eq('email', session.user.email!)
      .single();
    proposerId = manager?.id;
    proposerType = 'MANAGER';
  }

  // 기존 PENDING 제안 SUPERSEDED 처리
  await db
    .from('proposals')
    .update({ status: 'SUPERSEDED' })
    .eq('thread_id', threadId)
    .eq('status', 'PENDING');

  const { data: proposal, error } = await db
    .from('proposals')
    .insert({
      thread_id: threadId,
      proposer_type: proposerType,
      proposer_id: proposerId ?? null,
      value,
      comment: comment ?? null,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // 고객 역제안인 경우 Slack 알림
  if (proposerType === 'CUSTOMER') {
    const { data: caseData } = await db.from('cases').select('*').eq('id', id).single();
    const { data: thread } = await db
      .from('negotiation_threads')
      .select('title')
      .eq('id', threadId)
      .single();

    if (caseData && thread) {
      await slack.notifyNegoProposal({
        caseId: id,
        caseNumber: caseData.case_number,
        customerName: caseData.customer_name,
        threadTitle: thread.title,
        value,
        proposerType,
      });
    }
  }

  return NextResponse.json({ data: proposal }, { status: 201 });
}

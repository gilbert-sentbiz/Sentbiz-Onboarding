import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';
import { signCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';

export async function POST(req: NextRequest) {
  const { email } = await req.json();
  if (!email || typeof email !== 'string') {
    return NextResponse.json({ error: '이메일을 입력해 주세요.' }, { status: 400 });
  }

  const db = createServerClient();
  const { data: caseData } = await db
    .from('cases')
    .select('id, case_number')
    .eq('customer_email', email.toLowerCase().trim())
    .not('status', 'in', '("WITHDRAWN")')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!caseData) {
    return NextResponse.json(
      { error: '등록된 이메일을 찾을 수 없습니다. 담당자에게 문의해 주세요.' },
      { status: 404 }
    );
  }

  const token = await signCustomerToken({
    email: email.toLowerCase().trim(),
    case_id: caseData.id,
    case_number: caseData.case_number,
  });

  const res = NextResponse.json({
    case_id: caseData.id,
    case_number: caseData.case_number,
  });

  res.cookies.set(CUSTOMER_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7일
    path: '/',
  });

  return res;
}

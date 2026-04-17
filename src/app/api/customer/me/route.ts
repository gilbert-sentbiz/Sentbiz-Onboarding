import { NextRequest, NextResponse } from 'next/server';
import { verifyCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(CUSTOMER_COOKIE)?.value;
  if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const session = await verifyCustomerToken(token);
  if (!session) return NextResponse.json({ error: 'Invalid token' }, { status: 401 });

  return NextResponse.json({ email: session.email, case_id: session.case_id, case_number: session.case_number });
}

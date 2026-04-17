import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase-server';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = createServerClient();
  const { data: user } = await db
    .from('users')
    .select('id')
    .eq('email', session.user.email!)
    .single();

  if (!user) return NextResponse.json({ data: [] });

  const { data, error } = await db
    .from('notifications')
    .select('*, case:cases(case_number, customer_name)')
    .eq('recipient_user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

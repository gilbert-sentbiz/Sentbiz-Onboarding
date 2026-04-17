import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase-server';

type Params = { params: { id: string } };

export async function PATCH(_req: NextRequest, { params }: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = createServerClient();
  const { data: user } = await db
    .from('users')
    .select('id')
    .eq('email', session.user.email!)
    .single();

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  await db
    .from('notifications')
    .update({ is_read: true })
    .eq('id', params.id)
    .eq('recipient_user_id', user.id);

  return NextResponse.json({ success: true });
}

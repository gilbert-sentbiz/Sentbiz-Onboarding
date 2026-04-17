import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { createServerClient } from '@/lib/supabase-server';
import { DOCUMENT_DEFINITIONS } from '@/lib/documents';
import type { CustomerType } from '@/types';

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const db = createServerClient();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');
  const customer_type = searchParams.get('customer_type');

  let query = db
    .from('cases')
    .select(`
      *,
      assigned_manager:users!cases_assigned_manager_id_fkey(id, name, email),
      documents(id, status)
    `)
    .order('created_at', { ascending: false });

  if (status) query = query.eq('status', status);
  if (customer_type) query = query.eq('customer_type', customer_type);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { customer_name, company_name, customer_email, customer_type } = body;

  if (!customer_name || !customer_email || !customer_type) {
    return NextResponse.json({ error: '필수 항목을 입력해 주세요.' }, { status: 400 });
  }

  const db = createServerClient();

  // 케이스 번호 생성
  const { data: caseNumberData } = await db.rpc('generate_case_number');

  // 담당자 ID 조회
  const { data: manager } = await db
    .from('users')
    .select('id')
    .eq('email', session.user.email!)
    .single();

  // 케이스 생성
  const { data: newCase, error: caseError } = await db
    .from('cases')
    .insert({
      case_number: caseNumberData,
      customer_name,
      company_name: company_name || null,
      customer_email: customer_email.toLowerCase().trim(),
      customer_type,
      assigned_manager_id: manager?.id ?? null,
    })
    .select()
    .single();

  if (caseError) return NextResponse.json({ error: caseError.message }, { status: 500 });

  // 서류 목록 자동 생성
  const docs = DOCUMENT_DEFINITIONS[customer_type as CustomerType] ?? [];
  if (docs.length > 0) {
    await db.from('documents').insert(
      docs.map((d) => ({
        case_id: newCase.id,
        doc_type: d.doc_type,
        doc_label: d.doc_label,
        is_required: d.is_required,
        sort_order: d.sort_order,
      }))
    );
  }

  // 감사 로그
  await db.from('audit_logs').insert({
    actor_type: 'MANAGER',
    actor_email: session.user.email,
    actor_user_id: manager?.id,
    action: 'CASE_CREATED',
    entity_type: 'case',
    entity_id: newCase.id,
    case_id: newCase.id,
    details: { case_number: caseNumberData, customer_type },
  });

  return NextResponse.json({ data: newCase }, { status: 201 });
}

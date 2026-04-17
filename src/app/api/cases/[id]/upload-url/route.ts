import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';
import { verifyCustomerToken, CUSTOMER_COOKIE } from '@/lib/customer-auth';
import { buildS3Key, getPresignedUploadUrl } from '@/lib/s3';
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE_BYTES } from '@/lib/documents';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

type Params = { params: { id: string } };

export async function POST(req: NextRequest, { params }: Params) {
  const { id } = params;

  // 인증 확인 (고객 또는 내부 직원)
  const session = await getServerSession(authOptions);
  const customerToken = req.cookies.get(CUSTOMER_COOKIE)?.value;
  const customerSession = customerToken ? await verifyCustomerToken(customerToken) : null;

  if (!session?.user && !customerSession) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (customerSession && customerSession.case_id !== id) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { doc_id, filename, content_type, file_size } = await req.json();
  if (!doc_id || !filename || !content_type) {
    return NextResponse.json({ error: '필수 파라미터가 없습니다.' }, { status: 400 });
  }
  if (!ALLOWED_FILE_TYPES.includes(content_type)) {
    return NextResponse.json({ error: 'PDF, JPG, PNG 파일만 업로드 가능합니다.' }, { status: 400 });
  }
  if (file_size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json({ error: '파일 크기는 20MB 이하여야 합니다.' }, { status: 400 });
  }

  const db = createServerClient();
  const { data: doc } = await db
    .from('documents')
    .select('doc_type')
    .eq('id', doc_id)
    .eq('case_id', id)
    .single();

  if (!doc) return NextResponse.json({ error: '서류를 찾을 수 없습니다.' }, { status: 404 });

  const s3Key = buildS3Key(id, doc.doc_type, filename);
  const uploadUrl = await getPresignedUploadUrl(s3Key, content_type);

  return NextResponse.json({ upload_url: uploadUrl, s3_key: s3Key });
}

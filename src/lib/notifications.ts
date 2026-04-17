import { createServerClient } from '@/lib/supabase-server';
import * as email from '@/lib/resend';
import * as slack from '@/lib/slack';
import { CUSTOMER_TYPE_LABELS } from '@/lib/documents';
import type { Case, Document } from '@/types';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

function now() {
  return format(new Date(), 'yyyy.MM.dd HH:mm', { locale: ko });
}

async function createNotification(params: {
  recipient_type: 'MANAGER' | 'LEGAL' | 'CUSTOMER';
  recipient_email?: string;
  recipient_user_id?: string;
  event_type: string;
  case_id?: string;
  document_id?: string;
  thread_id?: string;
  message: string;
}) {
  const db = createServerClient();
  await db.from('notifications').insert(params);
}

export async function onDocumentSubmitted(caseData: Case, doc: Document) {
  if (!caseData.assigned_manager_id) return;

  const db = createServerClient();
  const { data: manager } = await db
    .from('users')
    .select('email, name')
    .eq('id', caseData.assigned_manager_id)
    .single();

  if (!manager) return;

  const customerTypeLabel =
    CUSTOMER_TYPE_LABELS[caseData.customer_type] ?? caseData.customer_type;

  await Promise.all([
    createNotification({
      recipient_type: 'MANAGER',
      recipient_user_id: caseData.assigned_manager_id,
      event_type: 'DOC_SUBMITTED',
      case_id: caseData.id,
      document_id: doc.id,
      message: `${caseData.customer_name} — ${doc.doc_label} 제출`,
    }),

    email.sendDocSubmittedToManager({
      managerEmail: manager.email,
      managerName: manager.name ?? '담당자',
      caseNumber: caseData.case_number,
      customerName: caseData.customer_name,
      docLabel: doc.doc_label,
      caseId: caseData.id,
    }),

    slack.notifyDocSubmitted({
      caseId: caseData.id,
      caseNumber: caseData.case_number,
      customerName: caseData.customer_name,
      customerType: customerTypeLabel,
      docLabel: doc.doc_label,
      submittedAt: now(),
    }),
  ]);
}

export async function onDocumentRejected(caseData: Case, doc: Document, reason: string) {
  await Promise.all([
    createNotification({
      recipient_type: 'CUSTOMER',
      recipient_email: caseData.customer_email,
      event_type: 'DOC_REJECTED',
      case_id: caseData.id,
      document_id: doc.id,
      message: `${doc.doc_label} 반려 — ${reason}`,
    }),

    email.sendDocRejectedToCustomer({
      customerEmail: caseData.customer_email,
      caseNumber: caseData.case_number,
      docLabel: doc.doc_label,
      reason,
      caseId: caseData.id,
    }),
  ]);
}

export async function onDocumentApproved(caseData: Case, doc: Document) {
  await Promise.all([
    createNotification({
      recipient_type: 'CUSTOMER',
      recipient_email: caseData.customer_email,
      event_type: 'DOC_APPROVED',
      case_id: caseData.id,
      document_id: doc.id,
      message: `${doc.doc_label} 승인`,
    }),

    email.sendDocApprovedToCustomer({
      customerEmail: caseData.customer_email,
      caseNumber: caseData.case_number,
      docLabel: doc.doc_label,
    }),
  ]);
}

export async function onLegalReviewRequested(caseData: Case, requestedByName: string) {
  const db = createServerClient();
  const { data: legalUsers } = await db
    .from('users')
    .select('id, email')
    .eq('role', 'LEGAL');

  if (!legalUsers?.length) return;

  await Promise.all(
    legalUsers.flatMap((u) => [
      createNotification({
        recipient_type: 'LEGAL',
        recipient_user_id: u.id,
        event_type: 'LEGAL_REVIEW_REQUESTED',
        case_id: caseData.id,
        message: `법무 검토 요청 — ${caseData.case_number} ${caseData.customer_name}`,
      }),
      email.sendLegalReviewRequest({
        legalEmail: u.email,
        caseNumber: caseData.case_number,
        customerName: caseData.customer_name,
        caseId: caseData.id,
      }),
    ])
  );

  await slack.notifyLegalReview({
    caseId: caseData.id,
    caseNumber: caseData.case_number,
    customerName: caseData.customer_name,
    requestedBy: requestedByName,
  });
}

// ─── Enums ────────────────────────────────────────────────────────────────────

export type CaseStatus =
  | 'COLLECTING'
  | 'REVIEWING'
  | 'NEGOTIATING'
  | 'ADDITIONAL_DOCS'
  | 'FINAL_REVIEW'
  | 'COMPLETED'
  | 'HOLD'
  | 'WITHDRAWN';

export type CustomerType = 'CORPORATION' | 'SOLE_PROPRIETOR' | 'INDIVIDUAL';

export type DocStatus = 'PENDING' | 'SUBMITTED' | 'REVIEWING' | 'APPROVED' | 'REJECTED';

export type ThreadStatus = 'OPEN' | 'AGREED' | 'CLOSED';

export type ProposerType = 'MANAGER' | 'CUSTOMER';

export type ProposalStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'SUPERSEDED';

export type UserRole = 'MANAGER' | 'LEGAL' | 'ADMIN';

// ─── Core Entities ────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Case {
  id: string;
  case_number: string;
  customer_name: string;
  company_name: string | null;
  customer_email: string;
  customer_type: CustomerType;
  status: CaseStatus;
  assigned_manager_id: string | null;
  assigned_manager?: User | null;
  internal_memo: string;
  legal_review_requested: boolean;
  created_at: string;
  updated_at: string;
  documents?: Document[];
  negotiation_threads?: NegotiationThread[];
}

export interface Document {
  id: string;
  case_id: string;
  doc_type: string;
  doc_label: string;
  is_required: boolean;
  status: DocStatus;
  s3_key: string | null;
  original_filename: string | null;
  file_size: number | null;
  file_type: string | null;
  rejection_reason: string | null;
  uploaded_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  reviewer?: User | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  s3_key: string;
  original_filename: string | null;
  file_size: number | null;
  file_type: string | null;
  uploaded_at: string;
}

export interface NegotiationThread {
  id: string;
  case_id: string;
  title: string;
  status: ThreadStatus;
  agreed_value: string | null;
  agreed_at: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  proposals?: Proposal[];
}

export interface Proposal {
  id: string;
  thread_id: string;
  proposer_type: ProposerType;
  proposer_id: string | null;
  proposer?: User | null;
  value: string;
  comment: string | null;
  status: ProposalStatus;
  created_at: string;
}

export interface Notification {
  id: string;
  recipient_type: 'MANAGER' | 'LEGAL' | 'CUSTOMER';
  recipient_email: string | null;
  recipient_user_id: string | null;
  event_type: string;
  case_id: string | null;
  document_id: string | null;
  thread_id: string | null;
  message: string | null;
  is_read: boolean;
  created_at: string;
  case?: Pick<Case, 'case_number' | 'customer_name'> | null;
}

export interface AuditLog {
  id: string;
  actor_type: string;
  actor_email: string | null;
  actor_user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  case_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

// ─── Document Definition ──────────────────────────────────────────────────────

export interface DocumentDefinition {
  doc_type: string;
  doc_label: string;
  is_required: boolean;
  sort_order: number;
  guide?: string;
}

// ─── API Response Shapes ──────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
}

// ─── Customer Session ─────────────────────────────────────────────────────────

export interface CustomerSession {
  email: string;
  case_id: string;
  case_number: string;
}

// ─── Event Types ──────────────────────────────────────────────────────────────

export const EVENT_TYPES = {
  DOC_SUBMITTED: 'DOC_SUBMITTED',
  DOC_APPROVED: 'DOC_APPROVED',
  DOC_REJECTED: 'DOC_REJECTED',
  NEGO_PROPOSED: 'NEGO_PROPOSED',
  NEGO_COUNTER: 'NEGO_COUNTER',
  NEGO_ACCEPTED: 'NEGO_ACCEPTED',
  LEGAL_REVIEW_REQUESTED: 'LEGAL_REVIEW_REQUESTED',
  LEGAL_APPROVED: 'LEGAL_APPROVED',
  LEGAL_REJECTED: 'LEGAL_REJECTED',
  CASE_STATUS_CHANGED: 'CASE_STATUS_CHANGED',
} as const;

export type EventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];

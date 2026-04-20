-- Enable UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─────────────────────────────────────────────
-- ENUMS
-- ─────────────────────────────────────────────

CREATE TYPE case_status AS ENUM (
  'COLLECTING',       -- 서류 수집 중
  'REVIEWING',        -- 서류 검토 중
  'NEGOTIATING',      -- 협상 중
  'ADDITIONAL_DOCS',  -- 추가 서류 수집 중
  'FINAL_REVIEW',     -- 최종 검토
  'COMPLETED',        -- 완료
  'HOLD',             -- 보류
  'WITHDRAWN'         -- 철회
);

CREATE TYPE customer_type AS ENUM (
  'CORPORATION',      -- 법인 사업자
  'SOLE_PROPRIETOR',  -- 개인 사업자
  'INDIVIDUAL'        -- 개인 (비사업자)
);

CREATE TYPE doc_status AS ENUM (
  'PENDING',    -- 미제출
  'SUBMITTED',  -- 제출됨 (검토 대기)
  'REVIEWING',  -- 검토 중
  'APPROVED',   -- 승인
  'REJECTED'    -- 반려
);

CREATE TYPE thread_status AS ENUM ('OPEN', 'AGREED', 'CLOSED');

CREATE TYPE proposer_type AS ENUM ('MANAGER', 'CUSTOMER');

CREATE TYPE proposal_status AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'SUPERSEDED');

-- ─────────────────────────────────────────────
-- USERS (내부 직원)
-- ─────────────────────────────────────────────

CREATE TABLE users (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email      TEXT UNIQUE NOT NULL,
  name       TEXT,
  image      TEXT,
  role       TEXT NOT NULL DEFAULT 'MANAGER'
               CHECK (role IN ('MANAGER', 'LEGAL', 'ADMIN')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- CASES
-- ─────────────────────────────────────────────

CREATE TABLE cases (
  id                       UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_number              TEXT UNIQUE NOT NULL,
  customer_name            TEXT NOT NULL,
  company_name             TEXT,
  customer_email           TEXT NOT NULL,
  customer_type            customer_type NOT NULL DEFAULT 'CORPORATION',
  status                   case_status NOT NULL DEFAULT 'COLLECTING',
  assigned_manager_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  internal_memo            TEXT DEFAULT '',
  legal_review_requested   BOOLEAN DEFAULT FALSE,
  created_at               TIMESTAMPTZ DEFAULT NOW(),
  updated_at               TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_cases_email   ON cases(customer_email);
CREATE INDEX idx_cases_status  ON cases(status);
CREATE INDEX idx_cases_manager ON cases(assigned_manager_id);

-- ─────────────────────────────────────────────
-- DOCUMENTS
-- ─────────────────────────────────────────────

CREATE TABLE documents (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id           UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  doc_type          TEXT NOT NULL,   -- 내부 식별자 (예: BIZ_REGISTRATION)
  doc_label         TEXT NOT NULL,   -- 화면 표시명
  is_required       BOOLEAN DEFAULT TRUE,
  status            doc_status NOT NULL DEFAULT 'PENDING',
  s3_key            TEXT,
  original_filename TEXT,
  file_size         BIGINT,
  file_type         TEXT,
  rejection_reason  TEXT,
  uploaded_at       TIMESTAMPTZ,
  reviewed_at       TIMESTAMPTZ,
  reviewed_by       UUID REFERENCES users(id) ON DELETE SET NULL,
  sort_order        INTEGER DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_documents_case   ON documents(case_id);
CREATE INDEX idx_documents_status ON documents(status);

-- 서류 버전 이력 (재업로드 시 이전 파일 보존)
CREATE TABLE document_versions (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id       UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  s3_key            TEXT NOT NULL,
  original_filename TEXT,
  file_size         BIGINT,
  file_type         TEXT,
  uploaded_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- NEGOTIATIONS
-- ─────────────────────────────────────────────

CREATE TABLE negotiation_threads (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  case_id      UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  status       thread_status NOT NULL DEFAULT 'OPEN',
  agreed_value TEXT,
  agreed_at    TIMESTAMPTZ,
  created_by   UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_threads_case ON negotiation_threads(case_id);

CREATE TABLE proposals (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  thread_id     UUID NOT NULL REFERENCES negotiation_threads(id) ON DELETE CASCADE,
  proposer_type proposer_type NOT NULL,
  proposer_id   UUID REFERENCES users(id) ON DELETE SET NULL,
  value         TEXT NOT NULL,
  comment       TEXT,
  status        proposal_status NOT NULL DEFAULT 'PENDING',
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_proposals_thread ON proposals(thread_id);

-- ─────────────────────────────────────────────
-- NOTIFICATIONS
-- ─────────────────────────────────────────────

CREATE TABLE notifications (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  recipient_type    TEXT NOT NULL CHECK (recipient_type IN ('MANAGER', 'LEGAL', 'CUSTOMER')),
  recipient_email   TEXT,
  recipient_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  event_type        TEXT NOT NULL,
  case_id           UUID REFERENCES cases(id) ON DELETE CASCADE,
  document_id       UUID REFERENCES documents(id) ON DELETE SET NULL,
  thread_id         UUID REFERENCES negotiation_threads(id) ON DELETE SET NULL,
  message           TEXT,
  is_read           BOOLEAN DEFAULT FALSE,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_notif_user    ON notifications(recipient_user_id);
CREATE INDEX idx_notif_unread  ON notifications(recipient_user_id, is_read);

-- ─────────────────────────────────────────────
-- AUDIT LOGS
-- ─────────────────────────────────────────────

CREATE TABLE audit_logs (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_type    TEXT NOT NULL,   -- 'CUSTOMER', 'MANAGER', 'LEGAL', 'SYSTEM'
  actor_email   TEXT,
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action        TEXT NOT NULL,
  entity_type   TEXT NOT NULL,
  entity_id     UUID,
  case_id       UUID REFERENCES cases(id) ON DELETE CASCADE,
  details       JSONB,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_audit_case ON audit_logs(case_id);

-- ─────────────────────────────────────────────
-- HELPERS
-- ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION generate_case_number()
RETURNS TEXT AS $$
DECLARE
  yr       TEXT := TO_CHAR(NOW(), 'YYYY');
  next_num INTEGER;
BEGIN
  SELECT COALESCE(MAX(CAST(SPLIT_PART(case_number, '-', 2) AS INTEGER)), 0) + 1
  INTO next_num
  FROM cases
  WHERE case_number LIKE yr || '-%';
  RETURN yr || '-' || LPAD(next_num::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cases_updated         BEFORE UPDATE ON cases                FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_documents_updated     BEFORE UPDATE ON documents             FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_threads_updated       BEFORE UPDATE ON negotiation_threads   FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_users_updated         BEFORE UPDATE ON users                 FOR EACH ROW EXECUTE FUNCTION set_updated_at();

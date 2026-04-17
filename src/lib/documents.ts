import type { CustomerType, DocumentDefinition } from '@/types';

export const DOCUMENT_DEFINITIONS: Record<CustomerType, DocumentDefinition[]> = {
  CORPORATION: [
    { doc_type: 'INTERNAL_CONTRACT',   doc_label: '센트비즈 내부 계약서',            is_required: true,  sort_order: 1 },
    { doc_type: 'BIZ_REGISTRATION',    doc_label: '사업자 등록증',                   is_required: true,  sort_order: 2 },
    { doc_type: 'CORP_REGISTRY',       doc_label: '법인 등기부등본 (3개월 미만)',     is_required: true,  sort_order: 3 },
    { doc_type: 'CORP_SHAREHOLDER',    doc_label: '법인 주주명부',                   is_required: true,  sort_order: 4 },
    { doc_type: 'REP_ID',              doc_label: '대표자 신분증 (마스킹 없는 원본)', is_required: true,  sort_order: 5 },
    { doc_type: 'CORP_SEAL_CERT',      doc_label: '법인 인감 증명서 (3개월 미만)',   is_required: true,  sort_order: 6 },
    { doc_type: 'BANK_ACCOUNT',        doc_label: '통장 사본',                       is_required: true,  sort_order: 7 },
    { doc_type: 'RECIPIENT_CONTRACT',  doc_label: '수취인과의 계약서',               is_required: true,  sort_order: 8 },
    { doc_type: 'INVOICE',             doc_label: '인보이스 또는 구매 확인증',       is_required: true,  sort_order: 9 },
    { doc_type: 'IMPORT_CERT',         doc_label: '수입 필증 또는 B/L',              is_required: true,  sort_order: 10 },
  ],
  SOLE_PROPRIETOR: [
    { doc_type: 'INTERNAL_CONTRACT',   doc_label: '센트비즈 내부 계약서',  is_required: true, sort_order: 1 },
    { doc_type: 'BIZ_REGISTRATION',    doc_label: '사업자 등록증',         is_required: true, sort_order: 2 },
    { doc_type: 'REP_ID',              doc_label: '대표자 신분증',         is_required: true, sort_order: 3 },
    { doc_type: 'BANK_ACCOUNT',        doc_label: '입출금 계좌 및 통장 사본', is_required: true, sort_order: 4 },
    { doc_type: 'RECIPIENT_CONTRACT',  doc_label: '수취인과의 계약서',     is_required: true, sort_order: 5 },
    { doc_type: 'INVOICE',             doc_label: '인보이스 또는 구매 확인증', is_required: true, sort_order: 6 },
    { doc_type: 'IMPORT_CERT',         doc_label: '수입필증 또는 B/L',    is_required: true, sort_order: 7 },
    { doc_type: 'PERSONAL_SEAL_CERT',  doc_label: '개인 인감 증명서',      is_required: true, sort_order: 8 },
  ],
  INDIVIDUAL: [
    { doc_type: 'INTERNAL_CONTRACT',   doc_label: '센트비즈 내부 계약서',  is_required: true, sort_order: 1 },
    { doc_type: 'PERSONAL_ID',         doc_label: '신분증 사본',           is_required: true, sort_order: 2 },
    { doc_type: 'BANK_ACCOUNT',        doc_label: '통장 사본',             is_required: true, sort_order: 3 },
    { doc_type: 'RECIPIENT_CONTRACT',  doc_label: '수취인과의 계약서',     is_required: false, sort_order: 4 },
    { doc_type: 'INVOICE',             doc_label: '인보이스 또는 구매 확인증', is_required: false, sort_order: 5 },
  ],
};

export const CUSTOMER_TYPE_LABELS: Record<CustomerType, string> = {
  CORPORATION: '법인 사업자',
  SOLE_PROPRIETOR: '개인 사업자',
  INDIVIDUAL: '개인 (비사업자)',
};

export const GUIDE_NOTES: Record<CustomerType, string[]> = {
  CORPORATION: [
    '법인 등기부등본: 발급 3개월 미만',
    '법인 인감 증명서: 발급 3개월 미만',
    '대표자 신분증: 마스킹 없는 원본',
  ],
  SOLE_PROPRIETOR: [
    '개인 인감 증명서: 최신 발급본',
    '수입필증 또는 B/L 중 택 1',
  ],
  INDIVIDUAL: [
    '신분증은 앞뒤 모두 제출',
    '통장 사본: 최근 3개월 이내',
  ],
};

export const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
export const ALLOWED_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];
export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20MB

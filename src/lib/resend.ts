import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY!);
const FROM = process.env.RESEND_FROM_EMAIL ?? 'onboarding@sentbiz.com';
const APP_URL = process.env.NEXTAUTH_URL ?? 'http://localhost:3000';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

async function sendEmail(opts: SendEmailOptions) {
  try {
    await resend.emails.send({ from: FROM, ...opts });
  } catch (err) {
    console.error('[Resend] send failed:', err);
  }
}

function baseLayout(content: string) {
  return `
<div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;">
  <div style="background:#1E3A5F;padding:20px 24px;">
    <span style="color:#fff;font-size:18px;font-weight:700;">센트비즈 온보딩</span>
  </div>
  <div style="padding:24px;">${content}</div>
  <div style="background:#f9fafb;padding:14px 24px;font-size:12px;color:#9ca3af;border-top:1px solid #e5e7eb;">
    본 메일은 발신 전용입니다. 문의: 담당자에게 직접 연락해 주세요.
  </div>
</div>`;
}

export async function sendDocSubmittedToManager(opts: {
  managerEmail: string;
  managerName: string;
  caseNumber: string;
  customerName: string;
  docLabel: string;
  caseId: string;
}) {
  await sendEmail({
    to: opts.managerEmail,
    subject: `[센트비즈] 새 서류 제출 — ${opts.caseNumber} ${opts.customerName}`,
    html: baseLayout(`
      <h2 style="font-size:16px;color:#1E3A5F;margin-bottom:16px;">📄 새 서류가 제출되었습니다</h2>
      <table style="width:100%;font-size:14px;line-height:2;">
        <tr><td style="color:#6b7280;">케이스</td><td><strong>${opts.caseNumber}</strong></td></tr>
        <tr><td style="color:#6b7280;">고객</td><td>${opts.customerName}</td></tr>
        <tr><td style="color:#6b7280;">서류</td><td>${opts.docLabel}</td></tr>
      </table>
      <a href="${APP_URL}/manager/cases/${opts.caseId}"
         style="display:inline-block;margin-top:20px;padding:10px 20px;background:#2E7DD1;color:#fff;border-radius:6px;text-decoration:none;font-size:13px;">
        케이스 바로가기
      </a>
    `),
  });
}

export async function sendDocRejectedToCustomer(opts: {
  customerEmail: string;
  caseNumber: string;
  docLabel: string;
  reason: string;
  caseId: string;
}) {
  await sendEmail({
    to: opts.customerEmail,
    subject: `[센트비즈] 서류 반려 안내 — ${opts.caseNumber}`,
    html: baseLayout(`
      <h2 style="font-size:16px;color:#1E3A5F;margin-bottom:16px;">⚠ 서류 반려 안내</h2>
      <p style="font-size:14px;color:#374151;margin-bottom:12px;">
        아래 서류가 반려되었습니다. 사유를 확인하고 재제출해 주세요.
      </p>
      <table style="width:100%;font-size:14px;line-height:2;">
        <tr><td style="color:#6b7280;">케이스</td><td><strong>${opts.caseNumber}</strong></td></tr>
        <tr><td style="color:#6b7280;">서류</td><td>${opts.docLabel}</td></tr>
        <tr><td style="color:#6b7280;">반려 사유</td><td style="color:#dc2626;">${opts.reason}</td></tr>
      </table>
      <a href="${APP_URL}/?case=${opts.caseId}"
         style="display:inline-block;margin-top:20px;padding:10px 20px;background:#2E7DD1;color:#fff;border-radius:6px;text-decoration:none;font-size:13px;">
        서류 재제출하기
      </a>
    `),
  });
}

export async function sendDocApprovedToCustomer(opts: {
  customerEmail: string;
  caseNumber: string;
  docLabel: string;
}) {
  await sendEmail({
    to: opts.customerEmail,
    subject: `[센트비즈] 서류 승인 완료 — ${opts.caseNumber}`,
    html: baseLayout(`
      <h2 style="font-size:16px;color:#1E3A5F;margin-bottom:16px;">✓ 서류가 승인되었습니다</h2>
      <table style="width:100%;font-size:14px;line-height:2;">
        <tr><td style="color:#6b7280;">케이스</td><td><strong>${opts.caseNumber}</strong></td></tr>
        <tr><td style="color:#6b7280;">서류</td><td>${opts.docLabel}</td></tr>
      </table>
    `),
  });
}

export async function sendLegalReviewRequest(opts: {
  legalEmail: string;
  caseNumber: string;
  customerName: string;
  caseId: string;
}) {
  await sendEmail({
    to: opts.legalEmail,
    subject: `[센트비즈] 법무 검토 요청 — ${opts.caseNumber}`,
    html: baseLayout(`
      <h2 style="font-size:16px;color:#1E3A5F;margin-bottom:16px;">⚖ 법무 검토 요청</h2>
      <table style="width:100%;font-size:14px;line-height:2;">
        <tr><td style="color:#6b7280;">케이스</td><td><strong>${opts.caseNumber}</strong></td></tr>
        <tr><td style="color:#6b7280;">고객</td><td>${opts.customerName}</td></tr>
      </table>
      <a href="${APP_URL}/manager/cases/${opts.caseId}"
         style="display:inline-block;margin-top:20px;padding:10px 20px;background:#2E7DD1;color:#fff;border-radius:6px;text-decoration:none;font-size:13px;">
        케이스 검토하기
      </a>
    `),
  });
}

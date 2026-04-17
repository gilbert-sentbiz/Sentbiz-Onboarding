const APP_URL = process.env.NEXTAUTH_URL ?? 'http://localhost:3000';

type SlackChannel = 'docs' | 'nego' | 'legal';

const WEBHOOKS: Record<SlackChannel, string | undefined> = {
  docs:  process.env.SLACK_WEBHOOK_DOCS,
  nego:  process.env.SLACK_WEBHOOK_NEGO,
  legal: process.env.SLACK_WEBHOOK_LEGAL,
};

async function postToSlack(channel: SlackChannel, payload: object) {
  const url = WEBHOOKS[channel];
  if (!url) return;
  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('[Slack] post failed:', err);
  }
}

function caseUrl(caseId: string) {
  return `${APP_URL}/manager/cases/${caseId}`;
}

export async function notifyDocSubmitted(opts: {
  caseId: string;
  caseNumber: string;
  customerName: string;
  customerType: string;
  docLabel: string;
  submittedAt: string;
}) {
  await postToSlack('docs', {
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: '📄 새 서류 제출' },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*케이스*\n${opts.caseNumber}` },
          { type: 'mrkdwn', text: `*고객*\n${opts.customerName} (${opts.customerType})` },
          { type: 'mrkdwn', text: `*서류*\n${opts.docLabel}` },
          { type: 'mrkdwn', text: `*제출 시각*\n${opts.submittedAt}` },
        ],
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: { type: 'plain_text', text: '케이스 바로가기' },
            url: caseUrl(opts.caseId),
            style: 'primary',
          },
        ],
      },
    ],
  });
}

export async function notifyNegoProposal(opts: {
  caseId: string;
  caseNumber: string;
  customerName: string;
  threadTitle: string;
  value: string;
  proposerType: string;
}) {
  const isCustomer = opts.proposerType === 'CUSTOMER';
  await postToSlack('nego', {
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: isCustomer ? '🔄 고객 역제안' : '💬 협상 제안',
        },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*케이스*\n${opts.caseNumber}` },
          { type: 'mrkdwn', text: `*고객*\n${opts.customerName}` },
          { type: 'mrkdwn', text: `*항목*\n${opts.threadTitle}` },
          { type: 'mrkdwn', text: `*제안 수치*\n${opts.value}` },
        ],
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: { type: 'plain_text', text: '케이스 바로가기' },
            url: caseUrl(opts.caseId),
            style: 'primary',
          },
        ],
      },
    ],
  });
}

export async function notifyLegalReview(opts: {
  caseId: string;
  caseNumber: string;
  customerName: string;
  requestedBy: string;
}) {
  await postToSlack('legal', {
    blocks: [
      {
        type: 'header',
        text: { type: 'plain_text', text: '⚖ 법무 검토 요청' },
      },
      {
        type: 'section',
        fields: [
          { type: 'mrkdwn', text: `*케이스*\n${opts.caseNumber}` },
          { type: 'mrkdwn', text: `*고객*\n${opts.customerName}` },
          { type: 'mrkdwn', text: `*요청자*\n${opts.requestedBy}` },
        ],
      },
      {
        type: 'actions',
        elements: [
          {
            type: 'button',
            text: { type: 'plain_text', text: '케이스 검토하기' },
            url: caseUrl(opts.caseId),
            style: 'primary',
          },
        ],
      },
    ],
  });
}

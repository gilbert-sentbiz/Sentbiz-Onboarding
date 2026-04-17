import { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({
  region: process.env.AWS_REGION!,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.AWS_S3_BUCKET!;

export function buildS3Key(caseId: string, docType: string, filename: string): string {
  const uuid = crypto.randomUUID();
  const ts = Date.now();
  const ext = filename.split('.').pop() ?? 'bin';
  return `cases/${caseId}/docs/${docType}/${uuid}_${ts}.${ext}`;
}

export async function getPresignedUploadUrl(key: string, contentType: string): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
    ServerSideEncryption: 'AES256',
  });
  return getSignedUrl(s3, command, { expiresIn: 600 }); // 10분
}

export async function getPresignedDownloadUrl(key: string, filename?: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ResponseContentDisposition: filename
      ? `inline; filename="${encodeURIComponent(filename)}"`
      : 'inline',
  });
  return getSignedUrl(s3, command, { expiresIn: 300 }); // 5분
}

export async function deleteS3Object(key: string): Promise<void> {
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

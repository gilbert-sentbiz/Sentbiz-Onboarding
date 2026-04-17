'use client';
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { ALLOWED_EXTENSIONS, MAX_FILE_SIZE_BYTES } from '@/lib/documents';

interface UploadZoneProps {
  docId: string;
  caseId: string;
  onComplete: (docId: string) => void;
}

export function UploadZone({ docId, caseId, onComplete }: UploadZoneProps) {
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    async (file: File) => {
      setError(null);
      setUploading(true);
      setProgress(0);

      try {
        // 1. Presigned URL 발급
        const urlRes = await fetch(`/api/cases/${caseId}/upload-url`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doc_id: docId,
            filename: file.name,
            content_type: file.type,
            file_size: file.size,
          }),
        });
        if (!urlRes.ok) {
          const { error: msg } = await urlRes.json();
          throw new Error(msg ?? '업로드 URL 발급 실패');
        }
        const { upload_url, s3_key } = await urlRes.json();

        // 2. S3 직접 업로드 (XHR로 진행률 표시)
        await new Promise<void>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.upload.onprogress = (e) => {
            if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
          };
          xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('S3 업로드 실패')));
          xhr.onerror = () => reject(new Error('네트워크 오류'));
          xhr.open('PUT', upload_url);
          xhr.setRequestHeader('Content-Type', file.type);
          xhr.send(file);
        });

        // 3. 완료 신호
        const completeRes = await fetch(`/api/cases/${caseId}/upload-complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doc_id: docId,
            s3_key,
            filename: file.name,
            file_size: file.size,
            file_type: file.type,
          }),
        });
        if (!completeRes.ok) throw new Error('완료 처리 실패');

        setProgress(100);
        onComplete(docId);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : '업로드 실패');
      } finally {
        setUploading(false);
      }
    },
    [docId, caseId, onComplete]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => { if (files[0]) upload(files[0]); },
    accept: { 'application/pdf': [], 'image/jpeg': [], 'image/png': [] },
    maxSize: MAX_FILE_SIZE_BYTES,
    multiple: false,
    disabled: uploading,
    onDropRejected: (rejections) => {
      const msg = rejections[0]?.errors[0]?.message ?? '파일 형식 또는 크기를 확인해 주세요.';
      setError(msg);
    },
  });

  return (
    <div className="mt-3">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all
          ${isDragActive ? 'border-brand-blue bg-blue-50' : 'border-blue-300 bg-brand-blue-light hover:border-brand-blue hover:bg-blue-100'}
          ${uploading ? 'opacity-60 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="text-3xl mb-2">☁</div>
        <p className="text-xs font-medium text-blue-600">
          {isDragActive ? '파일을 여기에 놓으세요' : '파일을 드래그하거나 클릭해서 업로드'}
        </p>
        <p className="text-[11px] text-gray-400 mt-1">
          {ALLOWED_EXTENSIONS.join(', ')} · 최대 20MB
        </p>
      </div>

      {uploading && (
        <div className="mt-2">
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-brand-blue rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[11px] text-gray-400 mt-1 text-center">{progress}% 업로드 중...</p>
        </div>
      )}

      {error && (
        <p className="mt-2 text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
    </div>
  );
}

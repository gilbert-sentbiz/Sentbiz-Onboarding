'use client';
import { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { Notification } from '@/types';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
  onUnreadChange?: (count: number) => void;
}

const EVENT_ICONS: Record<string, string> = {
  DOC_SUBMITTED: '📄',
  DOC_APPROVED: '✅',
  DOC_REJECTED: '⚠️',
  LEGAL_REVIEW_REQUESTED: '⚖️',
  NEGO_PROPOSED: '💬',
  NEGO_COUNTER: '🔄',
};

export function NotificationPanel({ open, onClose, onUnreadChange }: NotificationPanelProps) {
  const [notifs, setNotifs] = useState<Notification[]>([]);

  useEffect(() => {
    if (!open) return;
    fetch('/api/notifications')
      .then((r) => r.json())
      .then(({ data }) => {
        if (data) setNotifs(data);
      });
  }, [open]);

  useEffect(() => {
    const unread = notifs.filter((n) => !n.is_read).length;
    onUnreadChange?.(unread);
  }, [notifs, onUnreadChange]);

  const markRead = async (id: string) => {
    await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    setNotifs((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
  };

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-4 top-14 w-72 bg-white border border-gray-200 rounded-xl shadow-xl z-50 p-3">
        <div className="text-xs font-semibold text-brand-navy mb-2.5">
          알림{' '}
          <span className="font-normal text-gray-400">
            {notifs.filter((n) => !n.is_read).length}개 읽지 않음
          </span>
        </div>
        {notifs.length === 0 ? (
          <p className="text-[11px] text-gray-400 text-center py-4">알림이 없습니다.</p>
        ) : (
          <div className="space-y-1 max-h-80 overflow-y-auto scrollbar-hide">
            {notifs.map((n) => (
              <button
                key={n.id}
                onClick={() => markRead(n.id)}
                className={clsx(
                  'w-full text-left p-2 rounded-lg transition-colors hover:bg-gray-50',
                  !n.is_read && 'bg-brand-blue-light'
                )}
              >
                <p className="text-[11px] font-medium text-gray-700">
                  {EVENT_ICONS[n.event_type] ?? '🔔'} {n.message}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: ko })}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

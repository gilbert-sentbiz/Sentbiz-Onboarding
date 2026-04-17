'use client';
import { useState } from 'react';
import { SessionProvider, useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Sidebar } from '@/components/manager/Sidebar';
import { NotificationPanel } from '@/components/manager/NotificationPanel';

function ManagerShell({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);
  const [unread, setUnread] = useState(0);

  if (status === 'loading') {
    return (
      <div className="flex h-screen items-center justify-center bg-surface-bg">
        <div className="text-gray-400 text-sm">로딩 중...</div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    router.push('/auth/signin');
    return null;
  }

  const user = session?.user as (typeof session.user & { name?: string; role?: string }) | undefined;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        userName={user?.name ?? user?.email ?? '담당자'}
        userRole={(user as { role?: string } | undefined)?.role}
        unreadCount={unread}
        onNotifClick={() => setNotifOpen((o) => !o)}
      />
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {children}
        <NotificationPanel
          open={notifOpen}
          onClose={() => setNotifOpen(false)}
          onUnreadChange={setUnread}
        />
      </div>
    </div>
  );
}

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ManagerShell>{children}</ManagerShell>
    </SessionProvider>
  );
}

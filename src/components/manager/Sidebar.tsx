'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { signOut } from 'next-auth/react';

interface SidebarProps {
  userName?: string;
  userRole?: string;
  unreadCount?: number;
  onNotifClick?: () => void;
}

const NAV = [
  {
    href: '/manager/cases',
    label: '케이스 목록',
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 16 16">
        <rect x="1" y="2" width="14" height="12" rx="2" stroke="currentColor" strokeWidth="1.2" />
        <line x1="1" y1="6" x2="15" y2="6" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
  },
];

export function Sidebar({ userName, userRole, unreadCount = 0, onNotifClick }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="w-[220px] bg-brand-navy flex flex-col flex-shrink-0">
      <div className="px-4 py-4 border-b border-white/10">
        <span className="text-white text-[13px] font-semibold">센트비즈 온보딩</span>
        <small className="block text-white/50 text-[10px] mt-0.5">관리자 포털</small>
      </div>

      <nav className="flex-1 py-2">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={clsx(
              'flex items-center gap-2 px-4 py-2.5 text-[13px] transition-all',
              pathname.startsWith(item.href)
                ? 'bg-brand-blue/30 text-white border-r-2 border-brand-blue'
                : 'text-white/70 hover:bg-white/8 hover:text-white'
            )}
          >
            {item.icon}
            {item.label}
          </Link>
        ))}

        <button
          onClick={onNotifClick}
          className="w-full flex items-center gap-2 px-4 py-2.5 text-[13px] text-white/70 hover:bg-white/8 hover:text-white transition-all"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 16 16">
            <path d="M8 2a5 5 0 00-5 5v2l-1 2h12l-1-2V7a5 5 0 00-5-5z" stroke="currentColor" strokeWidth="1.2" />
            <path d="M6.5 13a1.5 1.5 0 003 0" stroke="currentColor" strokeWidth="1.2" />
          </svg>
          알림
          {unreadCount > 0 && (
            <span className="ml-auto bg-red-500 text-white text-[10px] rounded-full px-1.5 py-0.5">
              {unreadCount}
            </span>
          )}
        </button>
      </nav>

      <div className="px-4 py-3 border-t border-white/10">
        <p className="text-white text-xs font-medium">{userName ?? '담당자'}</p>
        <p className="text-white/50 text-[11px] mt-0.5">
          {userRole === 'ADMIN' ? '관리자' : userRole === 'LEGAL' ? '법무팀' : '계약팀 담당자'}
        </p>
        <button
          onClick={() => signOut({ callbackUrl: '/auth/signin' })}
          className="mt-2 text-[11px] text-white/40 hover:text-white/70 transition-colors"
        >
          로그아웃
        </button>
      </div>
    </aside>
  );
}

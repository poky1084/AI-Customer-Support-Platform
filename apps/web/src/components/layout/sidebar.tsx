'use client';

import {
  IconBook,
  IconChart,
  IconChat,
  IconDashboard,
  IconLogout,
  IconTicket,
  IconUsers,
} from '@/components/ui/icons';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { clsx } from 'clsx';
import { useAuth } from '@/context/auth-context';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: IconDashboard },
  { href: '/chat', label: 'Chat', icon: IconChat },
  { href: '/knowledge-base', label: 'Knowledge Base', icon: IconBook },
  { href: '/tickets', label: 'Tickets', icon: IconTicket },
  { href: '/team', label: 'Team', icon: IconUsers, adminOnly: true },
  { href: '/analytics', label: 'Analytics', icon: IconChart, adminOnly: true },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout, isAdmin } = useAuth();

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 p-6">
        <h1 className="text-lg font-bold text-brand-700">SupportAI</h1>
        <p className="mt-1 text-xs text-slate-500">{user?.name}</p>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems
          .filter((item) => !item.adminOnly || isAdmin)
          .map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
      </nav>

      <div className="border-t border-slate-200 p-4">
        <button
          onClick={() => logout()}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          <IconLogout className="h-4 w-4" />
          Log out
        </button>
      </div>
    </aside>
  );
}

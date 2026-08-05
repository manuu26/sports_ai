'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, BarChart3, FileText, LogOut, Settings, Shield, UserRound, Video } from 'lucide-react';

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: Shield },
  { href: '/admin/users', label: 'Users', icon: UserRound },
  { href: '/admin/videos', label: 'Videos', icon: Video },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/reports', label: 'Reports', icon: FileText },
  { href: '/admin/activity', label: 'Activity Logs', icon: Activity },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => pathname === href;

  return (
    <aside className="w-full shrink-0 rounded-[28px] border border-slate-200 bg-white/90 p-4 shadow-[0_24px_50px_-30px_rgba(15,23,42,0.35)] backdrop-blur lg:sticky lg:top-24 lg:w-72 lg:self-start">
      <div className="mb-6 rounded-[24px] border border-blue-100 bg-blue-50/80 p-4">
        <p className="text-sm uppercase tracking-[0.3em] text-blue-700">SportsAI</p>
        <h2 className="mt-2 text-xl font-semibold text-slate-950">Admin panel</h2>
        <p className="mt-1 text-sm text-slate-600">Secure operations console</p>
      </div>
      <nav className="space-y-2" aria-label="Admin navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition ${
                active
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                  : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="mt-6 rounded-[24px] border border-slate-200 bg-slate-50 p-4">
        <Link href="/" className="flex items-center gap-3 text-sm font-medium text-slate-700 hover:text-blue-700">
          <LogOut className="h-4 w-4" />
          Exit to site
        </Link>
      </div>
    </aside>
  );
}

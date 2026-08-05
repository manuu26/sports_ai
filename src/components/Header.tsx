'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Menu, X, User, LogOut, ChevronDown, Sparkles, Home, Info, Layers, Users, Trophy, LayoutDashboard, Mail } from 'lucide-react';
import { useAuthStore } from '@/contexts/AuthContext';
import { auth } from '@/lib/firebase';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isLoading, logout, checkAuth } = useAuthStore();

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    const loadUnreadCount = async () => {
      const currentUser = auth?.currentUser;
      if (!isAuthenticated || !currentUser) {
        setUnreadCount(0);
        return;
      }

      try {
        const token = await currentUser.getIdToken();
        const response = await fetch(`${API_BASE}/api/notifications/unread/count`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) return;
        const data = await response.json();
        setUnreadCount(data.unreadCount || 0);
      } catch {
        setUnreadCount(0);
      }
    };

    void loadUnreadCount();
  }, [isAuthenticated]);

  const navLinks = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/about', label: 'About', icon: Info },
    { href: '/features', label: 'Features', icon: Layers },
    { href: '/community', label: 'Community', icon: Users },
    { href: '/participate', label: 'Participate', icon: Trophy },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/contact', label: 'Contact us', icon: Mail },
  ];

  const handleLogout = async () => {
    await logout();
    setIsOpen(false);
    setProfileOpen(false);
    router.push('/');
  };

  const isActive = (href: string) => pathname === href || (href !== '/' && pathname.startsWith(href));

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg shadow-blue-100">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-base font-semibold text-slate-900">SportsAI</p>
            <p className="text-xs text-slate-500">AI sports intelligence</p>
          </div>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium transition ${active ? 'bg-blue-50 text-blue-700 shadow-sm shadow-blue-100' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                href="/notifications"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:text-blue-700"
                aria-label="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 min-w-5 rounded-full bg-rose-500 px-1 text-center text-[10px] font-semibold leading-5 text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-blue-200 hover:text-blue-700"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                    <User size={16} />
                  </div>
                  <span>{user.name.split(' ')[0]}</span>
                  <ChevronDown size={16} className={`transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 rounded-2xl border border-slate-200 bg-white py-2 shadow-xl">
                    <Link href="/profile" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" onClick={() => setProfileOpen(false)}>Profile</Link>
                    <Link href="/dashboard" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" onClick={() => setProfileOpen(false)}>Dashboard</Link>
                    <Link href="/notifications" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" onClick={() => setProfileOpen(false)}>Notifications</Link>
                    <Link href="/settings" className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50" onClick={() => setProfileOpen(false)}>Preferences</Link>
                    <button onClick={handleLogout} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-rose-600 hover:bg-rose-50">
                      <LogOut size={16} />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100">Login</Link>
              <Link href="/login?role=athlete" className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700">Join Now</Link>
            </>
          )}
        </div>

        <button onClick={() => setIsOpen(!isOpen)} className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white p-2 text-slate-700 md:hidden" disabled={isLoading}>
          {isOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {isOpen && (
        <div className="border-t border-slate-200 bg-white/95 px-4 py-4 shadow-[0_24px_50px_-35px_rgba(15,23,42,0.35)] md:hidden">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`mb-2 flex items-center gap-3 rounded-2xl px-3 py-2 text-sm font-medium ${active ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'}`}
                onClick={() => setIsOpen(false)}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
          <div className="mt-3 space-y-2">
            {isAuthenticated && user ? (
              <>
                <Link href="/profile" className="block rounded-2xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" onClick={() => setIsOpen(false)}>Profile ({user.name.split(' ')[0]})</Link>
                <Link href="/dashboard" className="block rounded-2xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" onClick={() => setIsOpen(false)}>Dashboard</Link>
                <Link href="/notifications" className="block rounded-2xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" onClick={() => setIsOpen(false)}>Notifications</Link>
                <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-left text-sm font-medium text-rose-600 hover:bg-rose-50">
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="block rounded-2xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" onClick={() => setIsOpen(false)}>Login</Link>
                <Link href="/login?role=athlete" className="block rounded-2xl bg-blue-600 px-3 py-2 text-center text-sm font-semibold text-white" onClick={() => setIsOpen(false)}>Join Now</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}


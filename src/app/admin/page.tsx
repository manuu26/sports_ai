'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BarChart3, Loader2, ShieldCheck, TrendingUp, UserRound, Video } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface DashboardStats {
  totalUsers: number;
  totalVideos: number;
  aiVideos: number;
  realVideos: number;
  uploadedToday: number;
  uploadedWeek: number;
  activeUsers: number;
}

interface DashboardData {
  stats: DashboardStats;
  recentUploads: Array<{ _id: string; title: string; createdAt?: string; moderation?: { prediction?: string } }>;
  mostActiveUsers: Array<{ _id: string; name: string; email: string; totalVideosUploaded?: number }>;
  recentLogins: Array<{ _id: string; name: string; email: string; updatedAt?: string }>;
  recentActivity: Array<{ _id: string; actionData?: { description?: string }; createdAt?: string }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/admin');
      return;
    }

    const loadDashboard = async () => {
      try {
        const token = await auth?.currentUser?.getIdToken();
        if (!token) throw new Error('Please login again.');
        const response = await fetch(`${API_BASE}/api/admin/dashboard`, { headers: { Authorization: `Bearer ${token}` } });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.message || 'Failed to load admin dashboard');
        setData(payload);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };

    if (isAuthenticated) {
      void loadDashboard();
    }
  }, [authLoading, isAuthenticated, router]);

  if (authLoading || !isAuthenticated) {
    return <main className="min-h-screen bg-slate-950 p-6 text-white flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin" /></main>;
  }

  return (
    <main className="min-h-screen">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:px-8">
        <header className="rounded-[32px] border border-slate-200 bg-white/80 p-6 shadow-[0_24px_50px_-30px_rgba(15,23,42,0.3)] backdrop-blur">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-blue-700">Admin dashboard</p>
              <h1 className="text-3xl font-semibold text-slate-900">Operations overview</h1>
              <p className="mt-2 text-sm text-slate-600">Monitor users, video moderation, and platform activity from one place.</p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <div className="flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Secure admin access enabled</div>
            </div>
          </div>
        </header>

        {error ? <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</div> : null}

        {!loading && data ? (
          <>
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {[
                { label: 'Total Users', value: data.stats.totalUsers, icon: UserRound },
                { label: 'Total Videos', value: data.stats.totalVideos, icon: Video },
                { label: 'AI Videos', value: data.stats.aiVideos, icon: BarChart3 },
                { label: 'Real Videos', value: data.stats.realVideos, icon: TrendingUp },
              ].map((item) => {
                const Icon = item.icon;
                return <div key={item.label} className="rounded-[24px] border border-slate-200 bg-white/80 p-5 shadow-[0_18px_36px_-24px_rgba(15,23,42,0.32)]">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-500">{item.label}</p>
                    <Icon className="w-5 h-5 text-blue-700" />
                  </div>
                  <p className="mt-4 text-3xl font-semibold text-slate-900">{item.value}</p>
                </div>;
              })}
            </section>

            <section className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
              <div className="rounded-[24px] border border-slate-200 bg-white/80 p-6 shadow-[0_18px_36px_-24px_rgba(15,23,42,0.32)]">
                <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold text-slate-900">Recent uploads</h2><span className="text-sm text-slate-500">Latest activity</span></div>
                <div className="space-y-3">
                  {data.recentUploads.map((upload) => (
                    <div key={upload._id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <div>
                        <p className="font-medium text-slate-900">{upload.title}</p>
                        <p className="text-sm text-slate-500">{upload.moderation?.prediction === 'fake' ? 'AI' : 'Real'}</p>
                      </div>
                      <p className="text-sm text-slate-500">{upload.createdAt ? new Date(upload.createdAt).toLocaleDateString() : 'Recent'}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-[24px] border border-slate-200 bg-white/80 p-6 shadow-[0_18px_36px_-24px_rgba(15,23,42,0.32)]">
                <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold text-slate-900">Most active users</h2><span className="text-sm text-slate-500">Top contributors</span></div>
                <div className="space-y-3">
                  {data.mostActiveUsers.map((user) => (
                    <div key={user._id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <p className="font-medium text-slate-900">{user.name}</p>
                      <p className="text-sm text-slate-500">{user.email}</p>
                      <p className="mt-1 text-xs uppercase tracking-wide text-blue-700">Uploads: {user.totalVideosUploaded || 0}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
              <div className="rounded-[24px] border border-slate-200 bg-white/80 p-6 shadow-[0_18px_36px_-24px_rgba(15,23,42,0.32)]">
                <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold text-slate-900">Recent logins</h2><span className="text-sm text-slate-500">Latest account activity</span></div>
                <div className="space-y-3">
                  {data.recentLogins.map((user) => (
                    <div key={user._id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <p className="font-medium text-slate-900">{user.name}</p>
                      <p className="text-sm text-slate-500">{user.email}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-[24px] border border-slate-200 bg-white/80 p-6 shadow-[0_18px_36px_-24px_rgba(15,23,42,0.32)]">
                <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold text-slate-900">Recent activity</h2><span className="text-sm text-slate-500">Admin & system</span></div>
                <div className="space-y-3">
                  {data.recentActivity.map((activity) => (
                    <div key={activity._id} className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                      <p className="text-sm text-slate-700">{activity.actionData?.description || 'Activity recorded'}</p>
                      <p className="mt-1 text-xs text-slate-500">{activity.createdAt ? new Date(activity.createdAt).toLocaleString() : 'Recently added'}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}

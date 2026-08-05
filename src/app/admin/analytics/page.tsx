'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BarChart3, Loader2 } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface AnalyticsData {
  dailyUploads?: unknown[];
  aiVsReal?: unknown[];
}

export default function AdminAnalyticsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      const response = await fetch(`${API_BASE}/api/admin/analytics`, { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to load analytics');
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void checkAuth(); }, [checkAuth]);
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/admin/analytics');
      return;
    }
    if (isAuthenticated) {
      queueMicrotask(() => void loadAnalytics());
    }
  }, [authLoading, isAuthenticated, loadAnalytics, router]);

  if (authLoading || !isAuthenticated) return <main className="min-h-screen bg-slate-950 p-6 text-white flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin" /></main>;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3"><BarChart3 className="h-5 w-5 text-sky-400" /><div><p className="text-sm uppercase tracking-[0.3em] text-sky-400">Analytics</p><h1 className="text-2xl font-semibold">Platform insights</h1></div></div>
        {error ? <div className="mb-4 rounded-xl border border-red-700 bg-red-950/60 p-3 text-sm text-red-300">{error}</div> : null}
        {loading ? <div className="flex items-center gap-2 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading analytics…</div> : (
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <h2 className="mb-3 font-semibold">Daily Uploads</h2>
              <pre className="overflow-auto text-sm text-slate-300">{JSON.stringify(data?.dailyUploads || [], null, 2)}</pre>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <h2 className="mb-3 font-semibold">AI vs Real</h2>
              <pre className="overflow-auto text-sm text-slate-300">{JSON.stringify(data?.aiVsReal || [], null, 2)}</pre>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

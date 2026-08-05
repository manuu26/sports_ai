'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, Loader2, Search } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface ActivityLog {
  _id: string;
  actionData?: { description?: string };
  userId?: { name?: string };
  createdAt?: string;
}

export default function AdminActivityPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      const response = await fetch(`${API_BASE}/api/admin/activity?search=${encodeURIComponent(search)}`, { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to load activity logs');
      setLogs(payload.logs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activity logs');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { void checkAuth(); }, [checkAuth]);
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/admin/activity');
      return;
    }
    if (isAuthenticated) {
      queueMicrotask(() => void loadLogs());
    }
  }, [authLoading, isAuthenticated, loadLogs, router]);

  if (authLoading || !isAuthenticated) return <main className="min-h-screen bg-slate-950 p-6 text-white flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin" /></main>;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div><p className="text-sm uppercase tracking-[0.3em] text-sky-400">Activity Logs</p><h1 className="text-2xl font-semibold">Audit trail</h1></div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2"><Search className="h-4 w-4 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search logs" className="bg-transparent outline-none" /></div>
        </div>
        {error ? <div className="mb-4 rounded-xl border border-red-700 bg-red-950/60 p-3 text-sm text-red-300">{error}</div> : null}
        {loading ? <div className="flex items-center gap-2 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading logs…</div> : (
          <div className="space-y-3">
            {logs.map((log) => (
              <div key={log._id} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                <div className="flex items-center gap-2 text-sky-400"><Activity className="h-4 w-4" /><span className="text-sm">{log.actionData?.description || 'System event'}</span></div>
                <p className="mt-2 text-sm text-slate-400">{log.userId?.name || 'System'} - {log.createdAt ? new Date(log.createdAt).toLocaleString() : 'Recent'}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

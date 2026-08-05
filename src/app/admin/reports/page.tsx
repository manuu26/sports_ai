'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, FileText, Loader2 } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface ReportsData {
  users?: unknown[];
  videos?: unknown[];
  [key: string]: unknown;
}

export default function AdminReportsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    try {
      setLoading(true);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      const response = await fetch(`${API_BASE}/api/admin/reports`, { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to load reports');
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void checkAuth(); }, [checkAuth]);
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/admin/reports');
      return;
    }
    if (isAuthenticated) {
      queueMicrotask(() => void loadReports());
    }
  }, [authLoading, isAuthenticated, loadReports, router]);

  const exportCsv = () => {
    if (!data) return;
    const csv = ['type,value', `Users,${data.users?.length || 0}`, `Videos,${data.videos?.length || 0}`].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sportsai-report.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading || !isAuthenticated) return <main className="min-h-screen bg-slate-950 p-6 text-white flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin" /></main>;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div><p className="text-sm uppercase tracking-[0.3em] text-sky-400">Reports</p><h1 className="text-2xl font-semibold">Download reporting summaries</h1></div>
          <button onClick={exportCsv} className="rounded-xl border border-slate-700 bg-slate-950/70 px-4 py-2 text-sm"><Download className="mr-2 inline h-4 w-4" />Export CSV</button>
        </div>
        {error ? <div className="mb-4 rounded-xl border border-red-700 bg-red-950/60 p-3 text-sm text-red-300">{error}</div> : null}
        {loading ? <div className="flex items-center gap-2 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading reports…</div> : (
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="mb-4 flex items-center gap-2 text-slate-300"><FileText className="h-4 w-4" /> Summary</div>
            <pre className="overflow-auto text-sm text-slate-300">{JSON.stringify(data, null, 2)}</pre>
          </div>
        )}
      </div>
    </main>
  );
}

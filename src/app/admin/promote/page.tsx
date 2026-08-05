'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldCheck } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function PromoteAdminPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { void checkAuth(); }, [checkAuth]);

  const promote = async () => {
    try {
      setLoading(true);
      setError(null);
      setMessage(null);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please sign in first.');
      const response = await fetch(`${API_BASE}/api/auth/promote-admin`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Could not promote account');
      setMessage(payload.message || 'Account promoted to admin');
      router.replace('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not promote account');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return <main className="min-h-screen bg-slate-950 p-6 text-white flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin" /></main>;
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3"><ShieldCheck className="h-6 w-6 text-sky-400" /><div><p className="text-sm uppercase tracking-[0.3em] text-sky-400">Admin Access</p><h1 className="text-2xl font-semibold">Promote this account</h1></div></div>
        {error ? <div className="mb-4 rounded-xl border border-red-700 bg-red-950/60 p-3 text-sm text-red-300">{error}</div> : null}
        {message ? <div className="mb-4 rounded-xl border border-emerald-700 bg-emerald-950/60 p-3 text-sm text-emerald-300">{message}</div> : null}
        <p className="mb-6 text-sm text-slate-400">This gives the signed-in account administrator access so the admin dashboard can be used immediately.</p>
        <button onClick={() => void promote()} disabled={loading} className="w-full rounded-xl bg-sky-600 px-4 py-3 text-sm font-medium text-white disabled:opacity-60">{loading ? 'Promoting...' : 'Promote to admin'}</button>
      </div>
    </main>
  );
}

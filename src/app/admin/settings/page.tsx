'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Settings as SettingsIcon } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface AdminSettings {
  appName?: string;
  uploadLimitMb?: number;
  moderationEnabled?: boolean;
  [key: string]: unknown;
}

export default function AdminSettingsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [settings, setSettings] = useState<AdminSettings>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      setLoading(true);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      const response = await fetch(`${API_BASE}/api/admin/settings`, { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to load settings');
      setSettings(payload.settings || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void checkAuth(); }, [checkAuth]);
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/admin/settings');
      return;
    }
    if (isAuthenticated) {
      queueMicrotask(() => void loadSettings());
    }
  }, [authLoading, isAuthenticated, loadSettings, router]);

  const saveSettings = async () => {
    try {
      setSaving(true);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      const response = await fetch(`${API_BASE}/api/admin/settings`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(settings) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to save settings');
      setSettings(payload.settings || settings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !isAuthenticated) return <main className="min-h-screen bg-slate-950 p-6 text-white flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin" /></main>;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3"><SettingsIcon className="h-5 w-5 text-sky-400" /><div><p className="text-sm uppercase tracking-[0.3em] text-sky-400">Settings</p><h1 className="text-2xl font-semibold">Configure admin options</h1></div></div>
        {error ? <div className="mb-4 rounded-xl border border-red-700 bg-red-950/60 p-3 text-sm text-red-300">{error}</div> : null}
        {loading ? <div className="flex items-center gap-2 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading settings…</div> : (
          <div className="space-y-4">
            <label className="block text-sm text-slate-300">App Name<input value={settings.appName || ''} onChange={(e) => setSettings({ ...settings, appName: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2" /></label>
            <label className="block text-sm text-slate-300">Upload Limit (MB)<input type="number" value={settings.uploadLimitMb || 100} onChange={(e) => setSettings({ ...settings, uploadLimitMb: Number(e.target.value) })} className="mt-1 w-full rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2" /></label>
            <label className="block text-sm text-slate-300">Moderation Enabled<input type="checkbox" checked={Boolean(settings.moderationEnabled)} onChange={(e) => setSettings({ ...settings, moderationEnabled: e.target.checked })} className="ml-3" /></label>
            <button onClick={() => void saveSettings()} className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-medium text-white">{saving ? 'Saving...' : 'Save settings'}</button>
          </div>
        )}
      </div>
    </main>
  );
}

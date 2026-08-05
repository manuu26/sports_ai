'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Save, Settings } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface Preferences {
  email: boolean;
  push: boolean;
  comments: boolean;
  rankings: boolean;
  badges: boolean;
}

const defaultPreferences: Preferences = {
  email: true,
  push: false,
  comments: true,
  rankings: true,
  badges: true,
};

export default function SettingsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const getToken = async () => {
    const currentUser = auth?.currentUser;
    if (!currentUser) throw new Error('Please login again.');
    return currentUser.getIdToken();
  };

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/settings');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    const loadPreferences = async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getToken();
        const response = await fetch(`${API_BASE}/api/users/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Failed to load preferences');
        setPreferences({ ...defaultPreferences, ...(data.user?.notificationPreferences || {}) });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load preferences');
      } finally {
        setLoading(false);
      }
    };

    if (isAuthenticated) {
      void loadPreferences();
    }
  }, [isAuthenticated]);

  const savePreferences = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/users/profile`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ notificationPreferences: preferences }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to save preferences');
      setMessage('Notification preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-gray-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading settings...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <section className="border-b bg-white py-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-3">
          <Settings className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Preferences</h1>
            <p className="text-gray-600">Choose how SportsAI sends comments, ranking, and badge alerts.</p>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
          {message && <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{message}</div>}

          {loading ? (
            <div className="rounded-lg border border-gray-200 bg-white p-6 flex items-center gap-3 text-gray-700">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading preferences...
            </div>
          ) : (
            <form onSubmit={savePreferences} className="rounded-lg border border-gray-200 bg-white p-6 space-y-5">
              {[
                ['email', 'Email notifications'],
                ['comments', 'Comment alerts'],
                ['rankings', 'Ranking changes'],
                ['badges', 'Badge awards'],
                ['push', 'Push notifications'],
              ].map(([key, label]) => (
                <label key={key} className="flex items-center justify-between gap-4 rounded-lg border border-gray-200 p-4">
                  <span className="font-medium text-gray-900">{label}</span>
                  <input
                    type="checkbox"
                    checked={preferences[key as keyof Preferences]}
                    onChange={(event) =>
                      setPreferences((current) => ({
                        ...current,
                        [key]: event.target.checked,
                      }))
                    }
                    className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
                  />
                </label>
              ))}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700 disabled:bg-blue-300"
              >
                {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                {saving ? 'Saving...' : 'Save preferences'}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
}

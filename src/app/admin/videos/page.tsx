'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Search, Trash2, Video as VideoIcon } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface AdminVideo {
  _id: string;
  title: string;
  videoUrl?: string;
  views?: number;
  moderation?: { prediction?: string; confidenceScore?: number };
  createdAt?: string;
  userId?: { name?: string; email?: string };
}

export default function AdminVideosPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [videos, setVideos] = useState<AdminVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState<string | null>(null);

  const loadVideos = useCallback(async () => {
    try {
      setLoading(true);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      const response = await fetch(`${API_BASE}/api/admin/videos?search=${encodeURIComponent(search)}&filter=${filter}`, { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to load videos');
      setVideos(payload.videos || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load videos');
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => { void checkAuth(); }, [checkAuth]);
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/admin/videos');
      return;
    }
    if (isAuthenticated) {
      queueMicrotask(() => void loadVideos());
    }
  }, [authLoading, isAuthenticated, loadVideos, router]);

  const handleDelete = async (videoId: string) => {
    if (!window.confirm('Delete this video?')) return;
    try {
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      const response = await fetch(`${API_BASE}/api/admin/videos/${videoId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to delete video');
      await loadVideos();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete video');
    }
  };

  if (authLoading || !isAuthenticated) return <main className="min-h-screen bg-slate-950 p-6 text-white flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin" /></main>;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-400">Video Management</p>
            <h1 className="text-2xl font-semibold">Manage uploaded content</h1>
          </div>
          <div className="flex flex-col gap-2 md:flex-row">
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
              <Search className="h-4 w-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search videos" className="bg-transparent outline-none" />
            </div>
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
              <option value="all">All</option><option value="ai">AI</option><option value="real">Real</option>
            </select>
          </div>
        </div>
        {error ? <div className="mb-4 rounded-xl border border-red-700 bg-red-950/60 p-3 text-sm text-red-300">{error}</div> : null}
        {loading ? <div className="flex items-center gap-2 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading videos…</div> : (
          <div className="space-y-3">
            {videos.map((video) => (
              <div key={video._id} className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-700"><VideoIcon className="h-5 w-5" /></div>
                  <div>
                    <p className="font-medium">{video.title}</p>
                    <p className="text-sm text-slate-400">{video.userId?.name || video.userId?.email || 'Unknown uploader'}</p>
                    <p className="text-xs uppercase tracking-wide text-slate-500">{video.moderation?.prediction === 'fake' ? 'AI' : 'Real'} • confidence {video.moderation?.confidenceScore ? Math.round(video.moderation.confidenceScore * 100) : 0}%</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-800 px-3 py-1 text-xs text-slate-300">Views {video.views || 0}</span>
                  <button className="rounded-lg border border-red-700 px-3 py-2 text-sm text-red-300" onClick={() => void handleDelete(video._id)}><Trash2 className="mr-2 inline h-4 w-4" />Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

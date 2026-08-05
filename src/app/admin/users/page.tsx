'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Search, Trash2, UserCheck, UserX } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: string;
  createdAt?: string;
  totalVideosUploaded?: number;
  profilePicture?: string;
  isVerified?: boolean;
}

export default function AdminUsersPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, limit: 20 });

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      const response = await fetch(`${API_BASE}/api/admin/users?page=${page}&limit=${pagination.limit}&search=${encodeURIComponent(search)}&sortBy=createdAt&order=desc`, { headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to load users');
      setUsers(payload.users || []);
      setPagination((current) => payload.pagination || current);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [page, pagination.limit, search]);

  useEffect(() => { void checkAuth(); }, [checkAuth]);
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/admin/users');
      return;
    }
    if (isAuthenticated) {
      queueMicrotask(() => void loadUsers());
    }
  }, [authLoading, isAuthenticated, loadUsers, router]);

  const handleToggle = async (userId: string, status: 'enable' | 'disable') => {
    try {
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      setPendingAction(userId);
      const response = await fetch(`${API_BASE}/api/admin/users/${userId}/${status === 'disable' ? 'disable' : 'enable'}`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ status: status === 'disable' ? 'disabled' : 'active' }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to update user');
      setError(null);
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user');
    } finally { setPendingAction(null); }
  };

  const handleDelete = async (userId: string) => {
    if (!window.confirm('Delete this user and all related videos?')) return;
    try {
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Please login again.');
      setPendingAction(userId);
      const response = await fetch(`${API_BASE}/api/admin/users/${userId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.message || 'Failed to delete user');
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    } finally { setPendingAction(null); }
  };

  const filteredUsers = useMemo(() => users.filter((user) => `${user.name} ${user.email}`.toLowerCase().includes(search.toLowerCase())), [search, users]);

  if (authLoading || !isAuthenticated) return <main className="min-h-screen bg-slate-950 p-6 text-white flex items-center justify-center"><Loader2 className="w-5 h-5 animate-spin" /></main>;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-400">User Management</p>
            <h1 className="text-2xl font-semibold">Manage users and access</h1>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2">
            <Search className="h-4 w-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users" className="bg-transparent outline-none" />
          </div>
        </div>
        {error ? <div className="mb-4 rounded-xl border border-red-700 bg-red-950/60 p-3 text-sm text-red-300">{error}</div> : null}
        {loading ? <div className="flex items-center gap-2 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading users…</div> : (
          <div className="space-y-3">
            {filteredUsers.map((user) => (
              <div key={user._id} className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-700 text-lg font-semibold">{user.name?.[0] || 'U'}</div>
                  <div>
                    <p className="font-medium">{user.name}</p>
                    <p className="text-sm text-slate-400">{user.email}</p>
                    <p className="text-xs uppercase tracking-wide text-slate-500">{user.role} • uploads {user.totalVideosUploaded || 0}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${user.isVerified ? 'bg-emerald-900/50 text-emerald-300' : 'bg-amber-900/50 text-amber-300'}`}>{user.isVerified ? 'Active' : 'Disabled'}</span>
                  <button className="rounded-lg border border-slate-700 px-3 py-2 text-sm" onClick={() => void handleToggle(user._id, user.isVerified ? 'disable' : 'enable')}>{user.isVerified ? <><UserX className="mr-2 inline h-4 w-4" />Disable</> : <><UserCheck className="mr-2 inline h-4 w-4" />Enable</>}</button>
                  <button className="rounded-lg border border-red-700 px-3 py-2 text-sm text-red-300" onClick={() => void handleDelete(user._id)}>{pendingAction === user._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Trash2 className="mr-2 inline h-4 w-4" />Delete</>}</button>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-6 flex items-center justify-between">
          <p className="text-sm text-slate-400">Page {pagination.page} of {pagination.pages}</p>
          <div className="flex gap-2">
            <button disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg border border-slate-700 px-3 py-2 text-sm disabled:opacity-50">Prev</button>
            <button disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-slate-700 px-3 py-2 text-sm disabled:opacity-50">Next</button>
          </div>
        </div>
      </div>
    </main>
  );
}

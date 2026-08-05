'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Loader2, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  emailSent?: boolean;
  data?: {
    link?: string;
  };
  createdAt?: string;
}

export default function NotificationsPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const getToken = useCallback(async () => {
    const currentUser = auth?.currentUser;
    if (!currentUser) throw new Error('Please login again.');
    return currentUser.getIdToken();
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to load notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/notifications');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      const timeoutId = window.setTimeout(() => {
        void loadNotifications();
      }, 0);

      return () => window.clearTimeout(timeoutId);
    }
  }, [isAuthenticated, loadNotifications]);

  const markAllRead = async () => {
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/notifications/read-all`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        setUnreadCount(0);
        setNotifications((items) => items.map((item) => ({ ...item, isRead: true })));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to mark notifications read');
    }
  };

  const markRead = async (notificationId: string) => {
    const notification = notifications.find((item) => item._id === notificationId);
    if (!notification || notification.isRead) return;

    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) return;
      setUnreadCount((count) => Math.max(0, count - 1));
      setNotifications((items) =>
        items.map((item) => (item._id === notificationId ? { ...item, isRead: true } : item))
      );
    } catch {
      setError('Failed to update notification.');
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const deleted = notifications.find((item) => item._id === notificationId);
        if (deleted && !deleted.isRead) {
          setUnreadCount((count) => Math.max(0, count - 1));
        }
        setNotifications((items) => items.filter((item) => item._id !== notificationId));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete notification');
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-gray-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading notifications...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <section className="bg-white border-b py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Bell className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
              <p className="text-gray-600">{unreadCount} unread update{unreadCount === 1 ? '' : 's'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={!unreadCount}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
          >
            <CheckCheck size={18} />
            Mark all read
          </button>
        </div>
      </section>

      <section className="py-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-lg border border-gray-200 bg-white p-6 flex items-center gap-3 text-gray-700">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading your updates...
            </div>
          ) : notifications.length ? (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <article
                  key={notification._id}
                  className={`rounded-lg border p-4 ${
                    notification.isRead ? 'border-gray-200 bg-white' : 'border-blue-200 bg-blue-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-gray-900">{notification.title}</h2>
                        <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium capitalize text-gray-600">
                          {notification.type.replace('_', ' ')}
                        </span>
                        {notification.emailSent && (
                          <span className="rounded bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">
                            Email sent
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-gray-700">{notification.message}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span>
                          {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : 'Recent'}
                        </span>
                        {!notification.isRead && (
                          <button
                            type="button"
                            onClick={() => void markRead(notification._id)}
                            className="font-semibold text-blue-700 hover:text-blue-800"
                          >
                            Mark read
                          </button>
                        )}
                        {notification.data?.link && (
                          <Link
                            href={notification.data.link}
                            onClick={() => void markRead(notification._id)}
                            className="font-semibold text-blue-700 hover:text-blue-800"
                          >
                            Open
                          </Link>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteNotification(notification._id)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600"
                      aria-label="Delete notification"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-gray-200 bg-white p-10 text-center">
              <Bell className="mx-auto h-10 w-10 text-gray-300" />
              <h2 className="mt-3 text-lg font-semibold text-gray-900">No notifications yet</h2>
              <p className="mt-1 text-gray-600">Comments, rank changes, badge awards, and follows will appear here.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

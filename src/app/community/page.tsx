'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Heart, Loader2, MessageSquare, Send, Users } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const sports = [
  'All',
  'Cricket',
  'Football',
  'Basketball',
  'Tennis',
  'Badminton',
  'Athletics',
  'Kabaddi',
  'Hockey',
  'Other',
];

interface CommunityPost {
  _id: string;
  userName: string;
  userProfilePicture?: string;
  content: string;
  sport?: string;
  likes: number;
  likedBy?: string[];
  comments?: unknown[];
  createdAt?: string;
}

export default function Community() {
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [content, setContent] = useState('');
  const [sport, setSport] = useState('Cricket');
  const [filterSport, setFilterSport] = useState('All');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSportQuery = useMemo(() => {
    return filterSport === 'All' ? '' : `?sport=${encodeURIComponent(filterSport)}`;
  }, [filterSport]);

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    const token = await auth?.currentUser?.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const headers = await getAuthHeaders();
      const response = await fetch(`${API_BASE}/api/community${selectedSportQuery}`, { headers });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load community posts');
      }

      setPosts(data.posts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load community posts');
    } finally {
      setLoading(false);
    }
  }, [selectedSportQuery]);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadPosts();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadPosts]);

  const handleCreatePost = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (!isAuthenticated || !auth?.currentUser) {
      setError('Please login before posting to the community.');
      return;
    }

    if (!content.trim()) {
      setError('Write something before posting.');
      return;
    }

    setSubmitting(true);

    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch(`${API_BASE}/api/community`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          content: content.trim(),
          sport,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create post');
      }

      setContent('');
      setSport('Cricket');
      setPosts((currentPosts) => [data.post, ...currentPosts]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLike = async (postId: string) => {
    if (!isAuthenticated || !auth?.currentUser) {
      setError('Please login before liking posts.');
      return;
    }

    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch(`${API_BASE}/api/community/${postId}/like`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to like post');
      }

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post._id === postId ? { ...post, likes: data.likes } : post
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to like post');
    }
  };

  return (
    <main className="bg-gray-50 min-h-screen">
      <section className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-14 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 text-blue-700 bg-blue-50 border border-blue-100 rounded-full px-3 py-1 text-sm font-medium mb-5">
              <Users size={16} />
              Athlete community
            </div>
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Community Feed
            </h1>
            <p className="text-lg text-gray-600">
              Share progress, ask for feedback, and follow what athletes are working on.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2 text-sm text-red-800">
            <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8">
          <aside className="space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Create Post</h2>
              {isAuthenticated ? (
                <form onSubmit={handleCreatePost} className="space-y-4">
                  <div>
                    <label htmlFor="post-content" className="block text-sm font-medium text-gray-700 mb-2">
                      What are you working on?
                    </label>
                    <textarea
                      id="post-content"
                      value={content}
                      onChange={(event) => setContent(event.target.value)}
                      rows={5}
                      disabled={submitting}
                      className="w-full resize-none rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                      placeholder="Share a training update, question, or milestone."
                    />
                  </div>

                  <div>
                    <label htmlFor="post-sport" className="block text-sm font-medium text-gray-700 mb-2">
                      Sport
                    </label>
                    <select
                      id="post-sport"
                      value={sport}
                      onChange={(event) => setSport(event.target.value)}
                      disabled={submitting}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                    >
                      {sports.filter((sportOption) => sportOption !== 'All').map((sportOption) => (
                        <option key={sportOption} value={sportOption}>
                          {sportOption}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || !content.trim()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed"
                  >
                    {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                    {submitting ? 'Posting...' : 'Post'}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <p className="text-gray-600 text-sm">Login to share updates and interact with athletes.</p>
                  <Link
                    href="/login"
                    className="inline-flex w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700"
                  >
                    Login to post
                  </Link>
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Filter</h2>
              <select
                value={filterSport}
                onChange={(event) => setFilterSport(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {sports.map((sportOption) => (
                  <option key={sportOption} value={sportOption}>
                    {sportOption}
                  </option>
                ))}
              </select>
            </div>
          </aside>

          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-gray-900">Latest Posts</h2>
              <button
                type="button"
                onClick={() => void loadPosts()}
                disabled={loading}
                className="text-sm font-medium text-blue-600 hover:text-blue-700 disabled:text-gray-400"
              >
                Refresh
              </button>
            </div>

            {loading || authLoading ? (
              <div className="bg-white rounded-lg border border-gray-200 p-8 flex items-center gap-3 text-gray-700">
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Loading posts...</span>
              </div>
            ) : posts.length ? (
              posts.map((post) => (
                <article key={post._id} className="bg-white rounded-lg border border-gray-200 p-6">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <h3 className="font-semibold text-gray-900">{post.userName}</h3>
                      <p className="text-sm text-gray-500">
                        {post.createdAt ? new Date(post.createdAt).toLocaleString() : 'Just now'}
                      </p>
                    </div>
                    {post.sport && (
                      <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded">
                        {post.sport}
                      </span>
                    )}
                  </div>

                  <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{post.content}</p>

                  <div className="flex items-center gap-4 mt-5 pt-4 border-t">
                    <button
                      type="button"
                      onClick={() => void handleLike(post._id)}
                      className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-blue-600"
                    >
                      <Heart size={18} />
                      {post.likes}
                    </button>
                    <div className="inline-flex items-center gap-2 text-sm font-medium text-gray-600">
                      <MessageSquare size={18} />
                      {post.comments?.length || 0}
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-10 text-center">
                <MessageSquare className="w-10 h-10 text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No posts yet</h3>
                <p className="text-gray-600">Start the conversation with a training update.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

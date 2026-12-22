'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Heart, Loader2, MessageSquare, Send, Share2, Users } from 'lucide-react';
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

interface CommunityVideo {
  _id: string;
  userId?: {
    _id?: string;
    name?: string;
    profilePicture?: string;
  };
  userName?: string;
  profilePicture?: string;
  title: string;
  description?: string;
  videoUrl: string;
  sport?: string;
  likes: number;
  likedBy?: string[];
  comments?: string[];
  commentCount?: number;
  isLiked?: boolean;
  createdAt?: string;
}

const resolveMediaUrl = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const normalizedUrl = url.startsWith('/') ? url : `/${url}`;
  return `${API_BASE}${normalizedUrl}`;
};

const formatDisplayDate = (value?: string) => {
  if (!value) return 'Recently uploaded';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently uploaded';
  return date.toLocaleString();
};

export default function Community() {
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [videos, setVideos] = useState<CommunityVideo[]>([]);
  const [filterSport, setFilterSport] = useState('All');
  const [loading, setLoading] = useState(true);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentingVideoId, setCommentingVideoId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSportQuery = useMemo(() => {
    return filterSport === 'All' ? '' : `?sport=${encodeURIComponent(filterSport)}`;
  }, [filterSport]);

  const getAuthHeaders = async (): Promise<Record<string, string>> => {
    const token = await auth?.currentUser?.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const loadVideos = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const headers = await getAuthHeaders();
      const response = await fetch(`${API_BASE}/api/videos/community${selectedSportQuery}`, { headers });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load community videos');
      }

      setVideos(data.videos || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load community videos');
    } finally {
      setLoading(false);
    }
  }, [selectedSportQuery]);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadVideos();
    }, 0);

    const handleVideosUpdated = () => {
      void loadVideos();
    };

    window.addEventListener('sportsai:videos-updated', handleVideosUpdated);
    window.addEventListener('storage', (event) => {
      if (event.key === 'sportsai:videos-updated') {
        void loadVideos();
      }
    });

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('sportsai:videos-updated', handleVideosUpdated);
    };
  }, [loadVideos]);

  const handleLike = async (videoId: string, currentlyLiked: boolean) => {
    if (!isAuthenticated || !auth?.currentUser) {
      setError('Please login before liking videos.');
      return;
    }

    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch(`${API_BASE}/api/videos/${videoId}/${currentlyLiked ? 'unlike' : 'like'}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update like status');
      }

      setVideos((currentVideos) =>
        currentVideos.map((video) =>
          video._id === videoId
            ? { ...video, likes: data.likes, isLiked: Boolean(data.isLiked) }
            : video
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update like status');
    }
  };

  const handleCommentSubmit = async (event: FormEvent<HTMLFormElement>, videoId: string) => {
    event.preventDefault();
    const content = commentDrafts[videoId]?.trim();

    if (!content) {
      setError('Write a comment before sending it.');
      return;
    }

    if (!isAuthenticated || !auth?.currentUser) {
      setError('Please login before commenting.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch(`${API_BASE}/api/videos/${videoId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to add comment');
      }

      setVideos((currentVideos) =>
        currentVideos.map((video) =>
          video._id === videoId
            ? { ...video, commentCount: data.commentCount ?? (video.commentCount || 0) + 1 }
            : video
        )
      );
      setCommentDrafts((currentDrafts) => ({ ...currentDrafts, [videoId]: '' }));
      setCommentingVideoId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleShare = async (video: CommunityVideo) => {
    const shareUrl = `${window.location.origin}${resolveMediaUrl(video.videoUrl)}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: video.title,
          text: video.description || `Check out ${video.title} on SportsAI`,
          url: shareUrl,
        });
        return;
      } catch {
        // fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setError('Share link copied to your clipboard.');
    } catch {
      setError('Unable to share right now.');
    }
  };

  return (
    <main className="min-h-screen bg-transparent px-4 py-8 sm:px-6 lg:px-8">
      <section className="mx-auto mb-8 max-w-7xl rounded-[32px] border border-slate-200 bg-white/80 p-8 shadow-[0_24px_50px_-30px_rgba(15,23,42,0.32)] backdrop-blur">
        <div className="max-w-3xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
            <Users size={16} />
            Athlete community
          </div>
          <h1 className="mb-4 text-3xl font-semibold text-slate-900 sm:text-4xl">Community feed</h1>
          <p className="text-lg leading-8 text-slate-600">Watch uploads from athletes, react to highlights, and join the conversation around every performance.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2 text-sm text-red-800">
            <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[320px_1fr]">
          <aside className="space-y-6">
            <div className="soft-card p-6">
              <h2 className="mb-3 text-xl font-semibold text-slate-900">Quick actions</h2>
              <p className="mb-4 text-sm leading-7 text-slate-600">Upload a new video and it will appear in this feed instantly for every viewer.</p>
              <Link href="/upload" className="inline-flex w-full items-center justify-center rounded-full bg-blue-600 px-5 py-2.5 font-medium text-white transition hover:bg-blue-700">Upload a video</Link>
            </div>

            <div className="soft-card p-6">
              <h2 className="mb-4 text-xl font-semibold text-slate-900">Filter</h2>
              <select value={filterSport} onChange={(event) => setFilterSport(event.target.value)} className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:bg-white">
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
              <h2 className="text-2xl font-semibold text-slate-900">Latest videos</h2>
              <button type="button" onClick={() => void loadVideos()} disabled={loading} className="text-sm font-medium text-blue-600 hover:text-blue-700 disabled:text-slate-400">Refresh</button>
            </div>

            {!isAuthenticated ? (
              <div className="soft-card border-blue-100 bg-blue-50/70 p-4 text-sm text-blue-800">
                <Link href="/login" className="font-semibold text-blue-700 hover:text-blue-800">Login to post</Link>
                <span> comments, likes, and new videos in the community feed.</span>
              </div>
            ) : null}

            {loading || authLoading ? (
              <div className="soft-card flex items-center gap-3 p-8 text-slate-700">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span>Loading community videos...</span>
              </div>
            ) : videos.length ? (
              videos.map((video) => {
                const uploaderName = video.userId?.name || video.userName || 'Athlete';
                const uploaderPhoto = video.userId?.profilePicture || video.profilePicture;

                return (
                  <article key={video._id} className="soft-card p-5 transition duration-200 hover:-translate-y-1">
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-700">
                          {uploaderPhoto ? (
                            <img src={uploaderPhoto} alt={uploaderName} className="h-10 w-10 rounded-full object-cover" />
                          ) : (
                            uploaderName.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900">{uploaderName}</h3>
                          <p className="text-sm text-slate-500">{formatDisplayDate(video.createdAt)}</p>
                        </div>
                      </div>
                      {video.sport && (
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{video.sport}</span>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h4 className="text-lg font-semibold text-slate-900">{video.title}</h4>
                        {video.description ? <p className="mt-1 text-sm leading-7 text-slate-600">{video.description}</p> : null}
                      </div>

                      <div className="aspect-video w-full max-w-[1280px] overflow-hidden rounded-2xl border border-slate-200 bg-black">
                        <video controls playsInline preload="metadata" className="h-full w-full object-contain" src={resolveMediaUrl(video.videoUrl)} />
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleLike(video._id, Boolean(video.isLiked))}
                          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition ${video.isLiked ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-700 hover:bg-rose-50 hover:text-rose-600'}`}
                        >
                          <Heart size={16} className={video.isLiked ? 'fill-current' : ''} />
                          {video.likes}
                        </button>

                        <button
                          type="button"
                          onClick={() => setCommentingVideoId(commentingVideoId === video._id ? null : video._id)}
                          className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-blue-50 hover:text-blue-700"
                        >
                          <MessageSquare size={16} />
                          {video.commentCount ?? video.comments?.length ?? 0}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleShare(video)}
                          className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-sm font-medium text-gray-700 transition hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Share2 size={16} />
                          Share
                        </button>
                      </div>

                      {commentingVideoId === video._id ? (
                        <form onSubmit={(event) => void handleCommentSubmit(event, video._id)} className="space-y-2">
                          <textarea
                            value={commentDrafts[video._id] || ''}
                            onChange={(event) =>
                              setCommentDrafts((currentDrafts) => ({ ...currentDrafts, [video._id]: event.target.value }))
                            }
                            rows={3}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                            placeholder="Write a comment..."
                          />
                          <div className="flex items-center justify-end">
                            <button
                              type="submit"
                              disabled={submitting}
                              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:bg-blue-400"
                            >
                              {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                              {submitting ? 'Posting...' : 'Comment'}
                            </button>
                          </div>
                        </form>
                      ) : null}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="bg-white rounded-lg border border-gray-200 p-10 text-center">
                <MessageSquare className="w-10 h-10 text-blue-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No videos yet</h3>
                <p className="text-gray-600">Upload the first clip to start the community feed.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

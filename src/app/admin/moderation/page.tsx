'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2, ShieldAlert, XCircle } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface Profile {
  role?: string;
}

interface Moderation {
  decision?: 'approved' | 'rejected' | 'manual-review';
  status?: string;
  score?: number;
  modelScore?: number;
  confidenceScore?: number;
  provider?: string;
  modelVersion?: string;
  framesAnalyzed?: number;
  facesAnalyzed?: number;
  prediction?: 'genuine' | 'fake';
  reason?: string;
  checkedAt?: string;
}

interface ReviewVideo {
  _id: string;
  title: string;
  sport: string;
  level?: string;
  videoUrl?: string;
  createdAt?: string;
  userId?: {
    name?: string;
    email?: string;
  };
  moderation?: Moderation;
}

export default function AdminModerationPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<ReviewVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const getToken = async () => {
    const currentUser = auth?.currentUser;
    if (!currentUser) throw new Error('Please login again before reviewing videos.');
    return currentUser.getIdToken();
  };

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/admin/moderation');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    const loadReview = async () => {
      setLoading(true);
      setError(null);

      try {
        const currentUser = auth?.currentUser;
        if (!currentUser) {
          throw new Error('Please login again before reviewing videos.');
        }

        const token = await currentUser.getIdToken();
        const headers = { Authorization: `Bearer ${token}` };
        const profileResponse = await fetch(`${API_BASE}/api/users/profile`, { headers });
        const profileData = await profileResponse.json();

        if (!profileResponse.ok) {
          throw new Error(profileData.message || 'Failed to load admin profile');
        }

        setProfile(profileData.user);
        if (profileData.user?.role !== 'admin') {
          setVideos([]);
          return;
        }

        const reviewResponse = await fetch(`${API_BASE}/api/videos/moderation/review`, { headers });
        const reviewData = await reviewResponse.json();
        if (!reviewResponse.ok) {
          throw new Error(reviewData.message || 'Failed to load moderation queue');
        }

        setVideos(reviewData.videos || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load moderation queue');
      } finally {
        setLoading(false);
      }
    };

    if (isAuthenticated) {
      void loadReview();
    }
  }, [isAuthenticated]);

  const updateDecision = async (videoId: string, decision: 'approved' | 'rejected') => {
    setActionId(videoId);
    setError(null);
    setMessage(null);

    try {
      const token = await getToken();
      const response = await fetch(`${API_BASE}/api/videos/moderation/${videoId}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          decision,
          reason: decision === 'approved' ? 'Approved after manual admin review' : 'Rejected after manual admin review',
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update moderation decision');
      }

      setVideos((current) => current.filter((video) => video._id !== videoId));
      setMessage(`Video ${decision}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update moderation decision');
    } finally {
      setActionId(null);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-gray-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading moderation...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <section className="border-b bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-red-600" />
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Moderation</h1>
              <p className="text-gray-600">Review blocked and flagged uploads before they appear publicly.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}
          {message && (
            <div className="mb-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
              {message}
            </div>
          )}

          {loading ? (
            <div className="rounded-lg border border-gray-200 bg-white p-6 flex items-center gap-3 text-gray-700">
              <Loader2 className="w-5 h-5 animate-spin" />
              Loading blocked videos...
            </div>
          ) : profile?.role !== 'admin' ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-amber-900">
              Admin access is required to review moderation decisions.
            </div>
          ) : videos.length ? (
            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-gray-50 text-left text-xs font-semibold uppercase text-gray-600">
                    <tr>
                      <th className="px-4 py-3">Video</th>
                      <th className="px-4 py-3">Result</th>
                      <th className="px-4 py-3">Model</th>
                      <th className="px-4 py-3">Frames/Faces</th>
                      <th className="px-4 py-3">Reason</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {videos.map((video) => {
                      const moderation = video.moderation;
                      const confidence = moderation?.confidenceScore !== undefined
                        ? `${Math.round(moderation.confidenceScore * 100)}%`
                        : 'n/a';
                      return (
                        <tr key={video._id} className="align-top">
                          <td className="px-4 py-4">
                            <p className="font-semibold text-gray-900">{video.title}</p>
                            <p className="text-gray-600">{video.sport} {video.level ? `- ${video.level}` : ''}</p>
                            <p className="text-xs text-gray-500">{video.userId?.name || video.userId?.email || 'Unknown user'}</p>
                          </td>
                          <td className="px-4 py-4">
                            <span className="font-semibold text-red-700">
                              {moderation?.prediction === 'fake' ? 'AI-generated' : moderation?.decision || 'Flagged'}
                            </span>
                            <p className="text-xs text-gray-600">
                              Confidence {confidence}, score {(moderation?.modelScore ?? moderation?.score ?? 0).toFixed(2)}
                            </p>
                          </td>
                          <td className="px-4 py-4 text-gray-700">
                            <p>{moderation?.modelVersion || 'unknown'}</p>
                            <p className="text-xs text-gray-500">{moderation?.provider || 'provider'}</p>
                          </td>
                          <td className="px-4 py-4 text-gray-700">
                            {moderation?.framesAnalyzed ?? 0} / {moderation?.facesAnalyzed ?? 0}
                          </td>
                          <td className="px-4 py-4 text-gray-700 max-w-xs">
                            {moderation?.reason || 'No reason recorded'}
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={actionId === video._id}
                                onClick={() => void updateDecision(video._id, 'approved')}
                                className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={actionId === video._id}
                                onClick={() => void updateDecision(video._id, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                              >
                                <XCircle className="w-4 h-4" />
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-600">
              No blocked videos are waiting for review.
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

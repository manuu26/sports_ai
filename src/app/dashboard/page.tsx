'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BarChart3, Loader2, Settings, Trophy, Upload, Users } from 'lucide-react';
import Link from 'next/link';
import Button from '@/components/Button';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

interface Profile {
  _id: string;
  name: string;
  email: string;
  role?: string;
  level?: string;
  sports?: string[];
  totalVideosUploaded?: number;
  followers?: unknown[];
  badges?: unknown[];
}

interface Video {
  _id: string;
  title: string;
  sport: string;
  level?: string;
  analysisStatus?: string;
  createdAt?: string;
  uploadedAt?: string;
}

interface Ranking {
  rank?: number;
  overallScore?: number;
  sport?: string;
  zone?: string;
  badges?: number;
}

export default function Dashboard() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, user, checkAuth } = useAuthStore();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [ranking, setRanking] = useState<Ranking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const dashboardCards = [
    {
      icon: <Upload className="w-8 h-8" />,
      label: 'Upload Video',
      action: 'Get Analysis',
      href: '/upload',
    },
    {
      icon: <BarChart3 className="w-8 h-8" />,
      label: 'View Performance',
      action: 'See Metrics',
      href: '/dashboard',
    },
    {
      icon: <Trophy className="w-8 h-8" />,
      label: 'Rankings',
      action: 'Check Position',
      href: '/dashboard',
    },
    {
      icon: <Users className="w-8 h-8" />,
      label: 'Community',
      action: 'Connect',
      href: '/community',
    },
  ];

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    const loadDashboard = async () => {
      const currentUser = auth?.currentUser;
      if (!currentUser || !isAuthenticated) return;

      setLoading(true);
      setError(null);

      try {
        const token = await currentUser.getIdToken();
        const headers = { Authorization: `Bearer ${token}` };

        const profileResponse = await fetch(`${API_BASE}/api/users/profile`, { headers });
        const profileData = await profileResponse.json();

        if (!profileResponse.ok) {
          throw new Error(profileData.message || 'Failed to load profile');
        }

        const loadedProfile: Profile = profileData.user;
        setProfile(loadedProfile);

        const [videosResponse, rankingResponse] = await Promise.all([
          fetch(`${API_BASE}/api/videos/user/${loadedProfile._id}?limit=5`, { headers }),
          fetch(`${API_BASE}/api/rankings/user/${loadedProfile._id}`, { headers }),
        ]);

        const videosData = await videosResponse.json();
        if (videosResponse.ok) {
          setVideos(videosData.videos || []);
        } else {
          setVideos([]);
        }

        if (rankingResponse.ok) {
          const rankingData = await rankingResponse.json();
          setRanking(rankingData.ranking);
        } else {
          setRanking(null);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };

    void loadDashboard();
  }, [isAuthenticated]);

  const stats = useMemo(() => {
    const uploadedCount = profile?.totalVideosUploaded ?? videos.length;
    const badgeCount = profile?.badges?.length ?? ranking?.badges ?? 0;
    const followerCount = profile?.followers?.length ?? 0;

    return [
      {
        name: 'Overall Score',
        value: ranking?.overallScore !== undefined ? `${ranking.overallScore}/100` : 'Pending',
        detail: ranking?.sport || 'Upload videos to build your score',
      },
      {
        name: 'Videos Uploaded',
        value: String(uploadedCount),
        detail: `${videos.length} recent item${videos.length === 1 ? '' : 's'} loaded`,
      },
      {
        name: 'Rank',
        value: ranking?.rank ? `#${ranking.rank}` : 'Unranked',
        detail: ranking?.zone || 'Ranking starts after analysis',
      },
      {
        name: 'Community',
        value: String(followerCount),
        detail: `${badgeCount} badge${badgeCount === 1 ? '' : 's'}`,
      },
    ];
  }, [profile, ranking, videos.length]);

  const recentActivity = useMemo(() => {
    if (!videos.length) {
      return [
        {
          date: 'Now',
          action: 'No uploads yet',
          sport: 'Upload your first performance video',
        },
      ];
    }

    return videos.map((video) => ({
      date: video.createdAt ? new Date(video.createdAt).toLocaleDateString() : 'Recent',
      action: video.title,
      sport: `${video.sport} - ${video.analysisStatus || 'pending'}`,
    }));
  }, [videos]);

  if (authLoading || !isAuthenticated) {
    return (
      <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-gray-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading dashboard...</span>
        </div>
      </main>
    );
  }

  return (
    <main>
      <section className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-2">
                Welcome, {profile?.name || user?.name || 'Athlete'}
              </h1>
              <p className="text-gray-600">
                {profile?.sports?.length ? profile.sports.join(', ') : 'Track your performance, compete, and grow'}
              </p>
            </div>
            <Button variant="secondary">
              <Settings size={20} />
              Settings
            </Button>
          </div>
        </div>
      </section>

      <section className="py-12 bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Quick Actions</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {dashboardCards.map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="bg-gradient-to-br from-gray-50 to-gray-100 p-8 rounded-xl hover:shadow-lg transition cursor-pointer"
              >
                <div className="text-blue-600 mb-4">{card.icon}</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {card.label}
                </h3>
                <p className="text-blue-600 text-sm font-medium hover:text-blue-700">
                  {card.action} -&gt;
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {error && (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="bg-white rounded-xl shadow-sm p-8 flex items-center gap-3 text-gray-700">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading live performance data...</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                  <div className="bg-white p-8 rounded-xl shadow-sm">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                      Performance Overview
                    </h2>

                    <div className="space-y-6">
                      {stats.map((stat) => (
                        <div
                          key={stat.name}
                          className="flex items-center justify-between border-b pb-4 last:border-0"
                        >
                          <div>
                            <p className="text-gray-700 font-medium">{stat.name}</p>
                            <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4 mt-1">
                              <span className="text-3xl font-bold text-blue-600">
                                {stat.value}
                              </span>
                              <span className="text-gray-500 text-sm font-medium">
                                {stat.detail}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="bg-white p-8 rounded-xl shadow-sm h-full">
                    <h2 className="text-2xl font-bold text-gray-900 mb-6">
                      Recent Activity
                    </h2>

                    <div className="space-y-4">
                      {recentActivity.map((activity) => (
                        <div key={`${activity.date}-${activity.action}`} className="pb-4 border-b last:border-0">
                          <p className="text-xs text-gray-500 font-medium uppercase">
                            {activity.date}
                          </p>
                          <p className="text-gray-900 font-medium mt-1">
                            {activity.action}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">{activity.sport}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="bg-white p-8 rounded-xl shadow-sm">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">
                    Latest Uploads
                  </h3>
                  <div className="space-y-3">
                    {videos.length ? (
                      videos.map((video) => (
                        <div key={video._id} className="flex items-center justify-between gap-4 border-b pb-3 last:border-0">
                          <div>
                            <p className="font-medium text-gray-900">{video.title}</p>
                            <p className="text-sm text-gray-600">{video.sport}</p>
                          </div>
                          <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded">
                            {video.analysisStatus || 'pending'}
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="h-40 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg flex items-center justify-center text-gray-500 text-center px-6">
                        Upload your first video to start building performance history.
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white p-8 rounded-xl shadow-sm">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">
                    Ranking Snapshot
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Zone</span>
                      <span className="font-semibold text-gray-900">{ranking?.zone || 'Pending'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Sport</span>
                      <span className="font-semibold text-gray-900">{ranking?.sport || 'Pending'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Score</span>
                      <span className="font-semibold text-blue-600">
                        {ranking?.overallScore !== undefined ? ranking.overallScore : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

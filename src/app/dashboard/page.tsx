'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, BarChart3, Loader2, TrendingDown, TrendingUp, Settings, Trophy, Upload, Users } from 'lucide-react';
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
  badges?: Array<{ _id?: string; name?: string; description?: string; icon?: string }>;
  profileCompletionScore?: number;
}

interface Video {
  _id: string;
  title: string;
  sport: string;
  level?: string;
  analysisStatus?: string;
  createdAt?: string;
  uploadedAt?: string;
  aiAnalysis?: {
    score?: number;
    feedback?: string;
    poseAnalysis?: {
      repsDetected?: number;
      poseFramesAnalyzed?: number;
      modelVersion?: string;
      keyFindings?: string[];
    };
  };
}

interface Ranking {
  rank?: number;
  previousRank?: number;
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
    {
      icon: <Settings className="w-8 h-8" />,
      label: 'Edit Profile',
      action: 'Customize',
      href: '/profile',
    },
    {
      icon: <Trophy className="w-8 h-8" />,
      label: 'Achievements',
      action: 'View Badges',
      href: '/profile',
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
        if (err instanceof TypeError && err.message.toLowerCase().includes('fetch')) {
          setError(`Could not connect to the API at ${API_BASE}. Start the backend server and try again.`);
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard');
        }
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
      sport: `${video.sport} - ${video.aiAnalysis?.score !== undefined ? `${video.aiAnalysis.score}/100` : video.analysisStatus || 'pending'}`,
    }));
  }, [videos]);

  const progressVideos = useMemo(
    () =>
      videos
        .filter((video) => video.aiAnalysis?.score !== undefined)
        .slice()
        .reverse(),
    [videos]
  );

  const rankDelta =
    ranking?.rank && ranking.previousRank ? ranking.previousRank - ranking.rank : 0;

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
    <main className="px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <section className="mx-auto mb-8 max-w-7xl rounded-[32px] border border-slate-200 bg-white/80 p-8 shadow-[0_24px_50px_-30px_rgba(15,23,42,0.32)] backdrop-blur">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-3 inline-flex rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">Performance control center</p>
            <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">Welcome, {profile?.name || user?.name || 'Athlete'}</h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-600">{profile?.sports?.length ? profile.sports.join(', ') : 'Track your performance, compete, and grow'}</p>
          </div>
          <Link href="/profile"><Button variant="outline"><Settings size={18} />Settings</Button></Link>
        </div>
      </section>

      <section className="mx-auto mb-8 max-w-7xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-slate-900">Quick actions</h2>
          <span className="text-sm text-slate-500">Jump into the next step instantly</span>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          {dashboardCards.map((card) => (
            <Link key={card.label} href={card.href} className="soft-card p-6 transition duration-200 hover:-translate-y-1 hover:shadow-[0_24px_44px_-28px_rgba(15,23,42,0.42)]">
              <div className="mb-4 inline-flex rounded-2xl bg-blue-50 p-3 text-blue-700">{card.icon}</div>
              <h3 className="mb-2 text-lg font-semibold text-slate-900">{card.label}</h3>
              <p className="text-sm font-medium text-blue-700">{card.action} →</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl">
          {error && (
            <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="soft-card flex items-center gap-3 p-8 text-slate-700">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>Loading live performance data...</span>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <div className="soft-card p-8">
                    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <h2 className="text-2xl font-semibold text-slate-900">Performance overview</h2>
                      <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700">
                        {rankDelta > 0 ? (
                          <TrendingUp className="w-4 h-4 text-green-600" />
                        ) : rankDelta < 0 ? (
                          <TrendingDown className="w-4 h-4 text-red-600" />
                        ) : (
                          <BarChart3 className="w-4 h-4 text-blue-600" />
                        )}
                        {rankDelta > 0
                          ? `Up ${rankDelta} rank${rankDelta === 1 ? '' : 's'}`
                          : rankDelta < 0
                            ? `Down ${Math.abs(rankDelta)} rank${Math.abs(rankDelta) === 1 ? '' : 's'}`
                            : 'Rank unchanged'}
                      </div>
                    </div>

                    <div className="space-y-6">
                      {stats.map((stat) => (
                        <div
                          key={stat.name}
                          className="flex items-center justify-between border-b pb-4 last:border-0"
                        >
                          <div>
                            <p className="font-medium text-slate-700">{stat.name}</p>
                            <div className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
                              <span className="text-3xl font-semibold text-blue-700">{stat.value}</span>
                              <span className="text-sm font-medium text-slate-500">{stat.detail}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="soft-card h-full p-8">
                    <h2 className="mb-6 text-2xl font-semibold text-slate-900">Recent activity</h2>
                    <div className="space-y-4">
                      {recentActivity.map((activity) => (
                        <div key={`${activity.date}-${activity.action}`} className="border-b border-slate-200 pb-4 last:border-0">
                          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{activity.date}</p>
                          <p className="mt-1 font-medium text-slate-900">{activity.action}</p>
                          <p className="mt-1 text-sm text-slate-600">{activity.sport}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="soft-card p-8">
                  <h3 className="mb-6 text-xl font-semibold text-slate-900">Recent performance scores</h3>
                  <div className="space-y-3">
                    {videos.length ? (
                      videos.map((video) => (
                        <div key={video._id} className="border-b border-slate-200 pb-3 last:border-0">
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="font-medium text-slate-900">{video.title}</p>
                              <p className="text-sm text-slate-600">
                                {video.sport}
                                {video.aiAnalysis?.poseAnalysis?.repsDetected !== undefined
                                  ? ` · ${video.aiAnalysis.poseAnalysis.repsDetected} repetitions detected`
                                  : ''}
                              </p>
                            </div>
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">{video.aiAnalysis?.score !== undefined ? `${video.aiAnalysis.score}/100` : video.analysisStatus || 'pending'}</span>
                          </div>
                          {video.aiAnalysis?.poseAnalysis?.keyFindings?.[0] && (
                            <p className="mt-2 text-sm text-slate-600">{video.aiAnalysis.poseAnalysis.keyFindings[0]}</p>
                          )}
                          {video.aiAnalysis?.poseAnalysis?.modelVersion && (
                            <p className="mt-2 text-xs font-medium text-blue-700">
                              {video.aiAnalysis.poseAnalysis.modelVersion.toLowerCase().includes('fallback') || video.aiAnalysis.poseAnalysis.modelVersion.toLowerCase().includes('opencv')
                                ? 'Motion-based fallback analysis'
                                : video.aiAnalysis.poseAnalysis.modelVersion.toLowerCase().includes('pose') || video.aiAnalysis.poseAnalysis.modelVersion.toLowerCase().includes('mediapipe')
                                  ? 'Pose-based analysis'
                                  : `Analysis model: ${video.aiAnalysis.poseAnalysis.modelVersion}`}
                            </p>
                          )}
                        </div>
                      ))
                    ) : (
                      <div className="flex h-40 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center text-slate-500">
                        Upload your first video to start building performance history.
                      </div>
                    )}
                  </div>
                </div>

                <div className="soft-card p-8">
                  <h3 className="mb-6 text-xl font-semibold text-slate-900">Progress over time</h3>
                  {progressVideos.length ? (
                    <div className="space-y-4">
                      {progressVideos.map((video) => (
                        <div key={video._id}>
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="font-medium text-gray-700 truncate pr-4">{video.title}</span>
                            <span className="font-semibold text-gray-900">{video.aiAnalysis?.score}/100</span>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full bg-blue-600" 
                              style={{ width: `${video.aiAnalysis?.score ?? 0}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-40 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500 text-center px-6">
                      Completed sports analysis scores will chart here.
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="soft-card p-8">
                  <h3 className="mb-6 text-xl font-semibold text-slate-900">Badges earned</h3>
                  {profile?.badges?.length ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {profile.badges.map((badge, index) => (
                        <div key={badge._id || index} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                          <Award className="w-5 h-5 text-amber-600" />
                          <div>
                            <p className="font-semibold text-gray-900">{badge.name || 'Achievement'}</p>
                            <p className="text-xs text-gray-600">{badge.description || 'Earned badge'}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-slate-500">
                      Badges appear after uploads, rankings, and milestones.
                    </div>
                  )}
                </div>

                <div className="soft-card p-8">
                  <h3 className="mb-6 text-xl font-semibold text-slate-900">Ranking snapshot</h3>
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
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Previous rank</span>
                      <span className="font-semibold text-gray-900">
                        {ranking?.previousRank ? `#${ranking.previousRank}` : 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
      </section>
    </main>
  );
}

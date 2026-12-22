'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BadgeCheck, BarChart3, Loader2, Play, Save, Trophy, Users, Video } from 'lucide-react';
import Button from '@/components/Button';
import { useAuthStore } from '@/contexts/AuthContext';
import { auth } from '@/lib/firebase';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const resolveMediaUrl = (url?: string) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const normalizedUrl = url.startsWith('/') ? url : `/${url}`;
  return `${API_BASE}${normalizedUrl}`;
};

interface Profile {
  _id: string;
  name: string;
  email: string;
  bio?: string;
  level?: string;
  location?: string;
  sports?: string[];
  role?: string;
  profilePicture?: string;
  totalVideosUploaded?: number;
  followers?: unknown[];
  following?: unknown[];
  badges?: Array<{ _id?: string; name?: string; description?: string; icon?: string }>;
  profileCompletionScore?: number;
  athleteStats?: {
    heightCm?: number;
    weightKg?: number;
    dominantHand?: 'left' | 'right' | 'ambidextrous';
    trainingYears?: number;
    weeklyTrainingHours?: number;
  };
  achievements?: Array<{ sport?: string; title?: string; level?: string; date?: string }>;
}

interface VideoItem {
  _id: string;
  title: string;
  description?: string;
  sport: string;
  videoUrl?: string;
  analysisStatus?: string;
  createdAt?: string;
  likes?: number;
  commentCount?: number;
  aiAnalysis?: {
    score?: number;
    feedback?: string;
  };
}

interface ActivityItem {
  _id: string;
  actionType: string;
  createdAt?: string;
  actionData?: {
    description?: string;
  };
}

export default function ProfilePage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    sports: '',
    level: 'beginner',
    location: '',
    heightCm: '',
    weightKg: '',
    dominantHand: 'right',
    trainingYears: '',
    weeklyTrainingHours: '',
    achievements: '',
  });
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/profile');
    }
  }, [authLoading, isAuthenticated, router]);

  const loadProfile = useCallback(async () => {
    const currentUser = auth?.currentUser;
    if (!currentUser || !isAuthenticated) return;

    setLoading(true);
    setError(null);

    try {
      const token = await currentUser.getIdToken();
      const response = await fetch(`${API_BASE}/api/users/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load profile');
      }

      const loadedProfile: Profile = data.user;
      setProfile(loadedProfile);
      setFormData({
        name: loadedProfile.name || '',
        bio: loadedProfile.bio || '',
        sports: loadedProfile.sports?.join(', ') || '',
        level: loadedProfile.level || 'beginner',
        location: loadedProfile.location || '',
        heightCm: loadedProfile.athleteStats?.heightCm?.toString() || '',
        weightKg: loadedProfile.athleteStats?.weightKg?.toString() || '',
        dominantHand: loadedProfile.athleteStats?.dominantHand || 'right',
        trainingYears: loadedProfile.athleteStats?.trainingYears?.toString() || '',
        weeklyTrainingHours: loadedProfile.athleteStats?.weeklyTrainingHours?.toString() || '',
        achievements: loadedProfile.achievements
          ?.map((achievement) =>
            [achievement.sport, achievement.title, achievement.level].filter(Boolean).join(' | ')
          )
          .join('\n') || '',
      });

      const [videosResponse, activityResponse] = await Promise.all([
        fetch(`${API_BASE}/api/videos/user/${loadedProfile._id}?limit=6`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API_BASE}/api/users/${loadedProfile._id}/activity?limit=6`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (videosResponse.ok) {
        const videosData = await videosResponse.json();
        setVideos(videosData.videos || []);
      }

      if (activityResponse.ok) {
        const activityData = await activityResponse.json();
        setActivities(activityData.activities || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    queueMicrotask(() => void loadProfile());
  }, [loadProfile]);

  useEffect(() => {
    const handleVideosUpdated = () => {
      void loadProfile();
    };

    window.addEventListener('sportsai:videos-updated', handleVideosUpdated);
    window.addEventListener('storage', (event) => {
      if (event.key === 'sportsai:videos-updated') {
        void loadProfile();
      }
    });

    return () => {
      window.removeEventListener('sportsai:videos-updated', handleVideosUpdated);
    };
  }, [loadProfile]);

  const stats = useMemo(
    () => [
      {
        icon: <Video className="w-5 h-5" />,
        label: 'Videos',
        value: profile?.totalVideosUploaded ?? 0,
      },
      {
        icon: <Users className="w-5 h-5" />,
        label: 'Followers',
        value: profile?.followers?.length ?? 0,
      },
      {
        icon: <Trophy className="w-5 h-5" />,
        label: 'Badges',
        value: profile?.badges?.length ?? 0,
      },
      {
        icon: <BarChart3 className="w-5 h-5" />,
        label: 'Complete',
        value: `${profile?.profileCompletionScore ?? 0}%`,
      },
    ],
    [profile]
  );

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const currentUser = auth?.currentUser;
    if (!currentUser) return;
    const height = formData.heightCm ? Number(formData.heightCm) : undefined;
    const weight = formData.weightKg ? Number(formData.weightKg) : undefined;
    const trainingYears = formData.trainingYears ? Number(formData.trainingYears) : undefined;
    const weeklyTrainingHours = formData.weeklyTrainingHours
      ? Number(formData.weeklyTrainingHours)
      : undefined;

    if (formData.name.trim().length < 2) {
      setError('Enter a name with at least 2 characters.');
      return;
    }

    if (height !== undefined && (height < 80 || height > 250)) {
      setError('Height must be between 80 and 250 cm.');
      return;
    }

    if (weight !== undefined && (weight < 25 || weight > 250)) {
      setError('Weight must be between 25 and 250 kg.');
      return;
    }

    if (trainingYears !== undefined && (trainingYears < 0 || trainingYears > 80)) {
      setError('Training years must be between 0 and 80.');
      return;
    }

    if (weeklyTrainingHours !== undefined && (weeklyTrainingHours < 0 || weeklyTrainingHours > 80)) {
      setError('Weekly training hours must be between 0 and 80.');
      return;
    }

    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const token = await currentUser.getIdToken();
      const response = await fetch(`${API_BASE}/api/users/profile`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          bio: formData.bio.trim(),
          sports: formData.sports
            .split(',')
            .map((sport) => sport.trim())
            .filter(Boolean),
          level: formData.level,
          location: formData.location.trim(),
          athleteStats: {
            heightCm: height,
            weightKg: weight,
            dominantHand: formData.dominantHand,
            trainingYears,
            weeklyTrainingHours,
          },
          achievements: formData.achievements
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
              const [achievementSport, title, achievementLevel] = line.split('|').map((part) => part.trim());
              return {
                sport: achievementSport || 'General',
                title: title || achievementSport || 'Achievement',
                level: achievementLevel,
              };
            }),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update profile');
      }

      setProfile(data.user);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-gray-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading profile...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-transparent px-4 py-8 sm:px-6 lg:px-8">
      <section className="mx-auto mb-8 max-w-6xl rounded-[32px] border border-slate-200 bg-white/80 p-8 shadow-[0_24px_50px_-30px_rgba(15,23,42,0.32)] backdrop-blur">
        <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">Profile</h1>
        <p className="mt-2 text-lg text-slate-600">Manage your SportsAI athlete profile and achievements.</p>
      </section>

      <section className="mx-auto max-w-6xl">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {message}
          </div>
        )}

        {loading ? (
          <div className="soft-card flex items-center gap-3 p-8 text-gray-700">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Loading profile details...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <aside className="soft-card h-fit p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-semibold text-blue-700">
                  {(profile?.name || profile?.email || 'A').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{profile?.name || 'Athlete'}</h2>
                  <p className="text-sm text-gray-600">{profile?.email}</p>
                  <p className="mt-1 text-xs uppercase tracking-wide text-blue-700">{profile?.role || 'athlete'}</p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {stats.map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-center">
                    <div className="flex justify-center text-blue-600">{stat.icon}</div>
                    <p className="mt-1 text-xl font-bold text-gray-900">{stat.value}</p>
                    <p className="text-xs text-gray-600">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-semibold text-gray-900">Profile completion</span>
                  <span className="font-semibold text-blue-700">{profile?.profileCompletionScore ?? 0}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div className="h-full rounded-full bg-blue-600" style={{ width: `${profile?.profileCompletionScore ?? 0}%` }} />
                </div>
              </div>

              <div className="mt-6">
                <h3 className="mb-3 font-semibold text-gray-900">Badges</h3>
                {profile?.badges?.length ? (
                  <div className="space-y-2">
                    {profile.badges.map((badge, index) => (
                      <div key={badge._id || index} className="flex items-center gap-2 text-sm text-gray-700">
                        <BadgeCheck className="w-4 h-4 text-blue-600" />
                        {badge.name || 'Achievement badge'}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600">No badges yet. Upload videos and keep improving.</p>
                )}
              </div>

              <div className="mt-6">
                <h3 className="mb-3 font-semibold text-gray-900">Achievements</h3>
                {profile?.achievements?.length ? (
                  <div className="space-y-2">
                    {profile.achievements.map((achievement, index) => (
                      <div key={`${achievement.title}-${index}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm">
                        <p className="font-semibold text-gray-900">{achievement.title}</p>
                        <p className="text-gray-600">{achievement.sport} {achievement.level ? `- ${achievement.level}` : ''}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600">Add sport-specific achievements to complete your profile.</p>
                )}
              </div>
            </aside>

            <div className="space-y-8 lg:col-span-2">
              <form onSubmit={handleSave} className="soft-card space-y-5 p-6">
                <h2 className="text-2xl font-bold text-gray-900">Edit Profile</h2>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Full Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(event) => setFormData({ ...formData, name: event.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                    required
                    minLength={2}
                    maxLength={80}
                    disabled={saving}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Bio</label>
                  <textarea
                    value={formData.bio}
                    onChange={(event) => setFormData({ ...formData, bio: event.target.value })}
                    className="w-full resize-none rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                    rows={4}
                    maxLength={500}
                    disabled={saving}
                    placeholder="Tell coaches and athletes about your goals."
                  />
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Sports</label>
                    <input
                      type="text"
                      value={formData.sports}
                      onChange={(event) => setFormData({ ...formData, sports: event.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                      placeholder="Cricket, Football"
                      maxLength={160}
                      disabled={saving}
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Level</label>
                    <select
                      value={formData.level}
                      onChange={(event) => setFormData({ ...formData, level: event.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                      disabled={saving}
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                      <option value="professional">Professional</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Location</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(event) => setFormData({ ...formData, location: event.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                    placeholder="Mysore, Karnataka"
                    maxLength={120}
                    disabled={saving}
                  />
                </div>

                <div>
                  <h3 className="mb-3 text-lg font-semibold text-gray-900">Athlete Stats</h3>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <input
                      type="number"
                      value={formData.heightCm}
                      onChange={(event) => setFormData({ ...formData, heightCm: event.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                      placeholder="Height in cm"
                      min={80}
                      max={250}
                      disabled={saving}
                    />
                    <input
                      type="number"
                      value={formData.weightKg}
                      onChange={(event) => setFormData({ ...formData, weightKg: event.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                      placeholder="Weight in kg"
                      min={25}
                      max={250}
                      disabled={saving}
                    />
                    <select
                      value={formData.dominantHand}
                      onChange={(event) => setFormData({ ...formData, dominantHand: event.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                      disabled={saving}
                    >
                      <option value="right">Right dominant</option>
                      <option value="left">Left dominant</option>
                      <option value="ambidextrous">Ambidextrous</option>
                    </select>
                    <input
                      type="number"
                      value={formData.trainingYears}
                      onChange={(event) => setFormData({ ...formData, trainingYears: event.target.value })}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                      placeholder="Training years"
                      min={0}
                      max={80}
                      disabled={saving}
                    />
                    <input
                      type="number"
                      value={formData.weeklyTrainingHours}
                      onChange={(event) => setFormData({ ...formData, weeklyTrainingHours: event.target.value })}
                      className="md:col-span-2 w-full rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                      placeholder="Weekly training hours"
                      min={0}
                      max={80}
                      disabled={saving}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">Sport Achievements</label>
                  <textarea
                    value={formData.achievements}
                    onChange={(event) => setFormData({ ...formData, achievements: event.target.value })}
                    className="w-full resize-none rounded-lg border border-gray-300 px-4 py-2 outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-600"
                    rows={4}
                    maxLength={800}
                    disabled={saving}
                    placeholder="Cricket | District U19 finalist | Zonal"
                  />
                </div>

                <Button type="submit" size="lg" disabled={saving}>
                  <Save size={20} />
                  {saving ? 'Saving...' : 'Save Profile'}
                </Button>
              </form>

              <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
                <section className="soft-card p-6">
                  <h2 className="mb-4 text-xl font-bold text-gray-900">Uploaded Videos</h2>
                  <div className="space-y-4">
                    {videos.length ? videos.map((video) => (
                      <div key={video._id} className="rounded-2xl border border-gray-200 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="font-semibold text-gray-900">{video.title}</p>
                            <p className="text-sm text-gray-600">{video.sport} - {video.analysisStatus || 'pending'}</p>
                          </div>
                          <span className="text-sm font-bold text-blue-700">
                            {video.aiAnalysis?.score !== undefined ? `${video.aiAnalysis.score}/100` : 'Pending'}
                          </span>
                        </div>
                        {video.description ? (
                          <p className="mt-2 text-sm text-gray-600">{video.description}</p>
                        ) : null}
                        {video.videoUrl ? (
                          <div className="mt-3 aspect-video w-full max-w-[1280px] overflow-hidden rounded-2xl border border-gray-200 bg-black">
                            <video controls playsInline preload="metadata" className="h-full w-full object-contain" src={resolveMediaUrl(video.videoUrl)} />
                          </div>
                        ) : null}
                        <div className="mt-3 flex items-center gap-3 text-sm text-gray-600">
                          <span className="inline-flex items-center gap-1"><Play className="w-4 h-4" />{video.likes ?? 0} likes</span>
                          <span>{video.commentCount ?? 0} comments</span>
                        </div>
                      </div>
                    )) : (
                      <p className="text-sm text-gray-600">No public uploads yet.</p>
                    )}
                  </div>
                </section>

                <section className="soft-card p-6">
                  <h2 className="mb-4 text-xl font-bold text-gray-900">Progress History</h2>
                  <div className="space-y-3">
                    {activities.length ? activities.map((activity) => (
                      <div key={activity._id} className="border-b border-gray-100 pb-3 last:border-0">
                        <p className="text-xs uppercase text-gray-500">
                          {activity.createdAt ? new Date(activity.createdAt).toLocaleDateString() : 'Recent'}
                        </p>
                        <p className="font-medium text-gray-900">{activity.actionData?.description || activity.actionType}</p>
                      </div>
                    )) : (
                      <p className="text-sm text-gray-600">Upload and compete to build your history.</p>
                    )}
                  </div>
                </section>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileVideo,
  Loader2,
  Upload,
} from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const sports = [
  'Cricket',
  'Football',
  'Basketball',
  'Tennis',
  'Badminton',
  'Volleyball',
  'Athletics',
  'Kabaddi',
  'Hockey',
  'Swimming',
  'Boxing',
  'Other',
];

const levels = ['beginner', 'intermediate', 'advanced', 'professional'];

export default function UploadPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sport, setSport] = useState('Cricket');
  const [level, setLevel] = useState('beginner');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fileSummary = useMemo(() => {
    if (!file) return 'MP4, MOV, AVI, JPEG, PNG, or WEBP up to 100MB';

    const sizeInMb = file.size / (1024 * 1024);
    return `${file.name} (${sizeInMb.toFixed(1)}MB)`;
  }, [file]);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!file) {
      setError('Select a video file before uploading.');
      return;
    }

    if (!title.trim()) {
      setError('Add a title for your performance video.');
      return;
    }

    const currentUser = auth?.currentUser;
    if (!currentUser) {
      setError('Please login again before uploading.');
      return;
    }

    setSubmitting(true);

    try {
      const token = await currentUser.getIdToken();
      const formData = new FormData();
      formData.append('video', file);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('sport', sport);
      formData.append('level', level);
      formData.append('tags', tags.trim());

      const response = await fetch(`${API_BASE}/api/videos`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Video upload failed');
      }

      setSuccess('Video uploaded successfully. Analysis will appear once processing is connected.');
      setTitle('');
      setDescription('');
      setSport('Cricket');
      setLevel('beginner');
      setTags('');
      setFile(null);
      event.currentTarget.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video upload failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <main className="min-h-[70vh] bg-gray-50 flex items-center justify-center px-4">
        <div className="flex items-center gap-3 text-gray-700">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Preparing upload...</span>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-gray-50 min-h-screen">
      <section className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700 mb-6"
          >
            <ArrowLeft size={16} />
            Dashboard
          </Link>
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900">
              Upload Performance Video
            </h1>
            <p className="text-gray-600 max-w-2xl">
              Submit a clear performance clip for sports analysis and future ranking data.
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6 sm:p-8 space-y-6">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                <AlertCircle size={18} className="text-red-500 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-red-800">{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg flex items-start gap-2">
                <CheckCircle2 size={18} className="text-green-600 mt-0.5 flex-shrink-0" />
                <span className="text-sm text-green-800">{success}</span>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Video file
              </label>
              <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-8 text-center hover:border-blue-400 hover:bg-blue-50 transition">
                <FileVideo className="w-10 h-10 text-blue-600 mb-3" />
                <span className="font-medium text-gray-900">{file ? 'Selected file' : 'Choose file'}</span>
                <span className="mt-1 text-sm text-gray-600 break-all">{fileSummary}</span>
                <input
                  type="file"
                  name="video"
                  accept="video/mp4,video/quicktime,video/x-msvideo,image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={submitting}
                  onChange={(event) => setFile(event.target.files?.[0] || null)}
                />
              </label>
            </div>

            <div>
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                Title
              </label>
              <input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                disabled={submitting}
                required
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                placeholder="Cover drive practice session"
              />
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={submitting}
                rows={4}
                className="w-full resize-none rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                placeholder="Add context, drill details, or what you want feedback on."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="sport" className="block text-sm font-medium text-gray-700 mb-2">
                  Sport
                </label>
                <select
                  id="sport"
                  value={sport}
                  onChange={(event) => setSport(event.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                >
                  {sports.map((sportOption) => (
                    <option key={sportOption} value={sportOption}>
                      {sportOption}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="level" className="block text-sm font-medium text-gray-700 mb-2">
                  Level
                </label>
                <select
                  id="level"
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                  disabled={submitting}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2.5 capitalize outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                >
                  {levels.map((levelOption) => (
                    <option key={levelOption} value={levelOption}>
                      {levelOption}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-2">
                Tags
              </label>
              <input
                id="tags"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                disabled={submitting}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                placeholder="batting, footwork, match"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed"
            >
              {submitting ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
              {submitting ? 'Uploading...' : 'Upload Video'}
            </button>
          </div>

          <aside className="bg-white rounded-lg border border-gray-200 p-6 h-fit">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Upload checklist</h2>
            <ul className="space-y-3 text-sm text-gray-700">
              <li>Use good lighting and keep the athlete fully visible.</li>
              <li>Keep clips focused on one skill or drill.</li>
              <li>Use MP4, MOV, or AVI for videos.</li>
              <li>Stay under the current 100MB upload limit.</li>
            </ul>
          </aside>
        </form>
      </section>
    </main>
  );
}

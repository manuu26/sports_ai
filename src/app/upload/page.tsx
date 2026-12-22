'use client';

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  Activity,
  CheckCircle2,
  FileVideo,
  Loader2,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAuthStore } from '@/contexts/AuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const notifyVideosUpdated = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('sportsai:videos-updated', `${Date.now()}`);
  window.dispatchEvent(new Event('sportsai:videos-updated'));
};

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
const maxVideoSizeBytes = 100 * 1024 * 1024;
const maxVideoDurationSeconds = 120;
const allowedVideoMimes = new Set(['video/mp4', 'video/quicktime', 'video/x-msvideo']);
const allowedVideoExts = new Set(['mp4', 'mov', 'avi']);

interface ModerationResult {
  classification?: 'Real' | 'AI-generated';
  decision?: string;
  status?: string;
  deepfakeRisk?: number;
  modelScore?: number;
  confidenceScore?: number;
  framesAnalyzed?: number;
  facesAnalyzed?: number;
  prediction?: 'genuine' | 'fake';
  modelVersion?: string;
  provider?: string;
  reason?: string;
}

interface SportsAnalysisResult {
  score?: number;
  feedback?: string;
  poseAnalysis?: {
    modelVersion?: string;
    framesAnalyzed?: number;
    poseFramesAnalyzed?: number;
    repsDetected?: number;
    keyFindings?: string[];
  };
  recommendations?: string[];
}

type UploadStage = 'idle' | 'uploading' | 'scanning' | 'analyzing' | 'complete' | 'blocked' | 'error';
type AuthenticityDisplay = {
  tone: 'success' | 'warning' | 'danger' | 'neutral';
  label: string;
};

const getAuthenticityDisplay = (moderation: ModerationResult | null): AuthenticityDisplay | null => {
  if (!moderation) return null;

  const classification = moderation.classification;
  const prediction = moderation.prediction;
  const decision = moderation.decision?.toLowerCase() || '';
  const status = moderation.status?.toLowerCase() || '';

  if (classification === 'AI-generated' || prediction === 'fake') {
    return {
      tone: 'danger',
      label: 'Authenticity result: Flagged for review',
    };
  }

  if (decision.includes('review') || status.includes('review')) {
    return {
      tone: 'warning',
      label: 'Authenticity result: Flagged for review',
    };
  }

  if (classification === 'Real' || prediction === 'genuine' || decision === 'approved' || status === 'passed') {
    return {
      tone: 'success',
      label: 'Authenticity result: Real/Authentic',
    };
  }

  return {
    tone: 'neutral',
    label: 'Authenticity result: Verification complete',
  };
};

export default function UploadPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading, checkAuth } = useAuthStore();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [sport, setSport] = useState('Cricket');
  const [level, setLevel] = useState('beginner');
  const [tags, setTags] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isOriginalContent, setIsOriginalContent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submissionLock = useRef(false);
  const [stage, setStage] = useState<UploadStage>('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [moderationResult, setModerationResult] = useState<ModerationResult | null>(null);
  const [analysisResult, setAnalysisResult] = useState<SportsAnalysisResult | null>(null);
  const [uploadedVideo, setUploadedVideo] = useState<{ title: string; sport: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  const fileSummary = useMemo(() => {
    if (!file) return 'MP4, MOV, or AVI up to 100MB and 2 minutes';

    const sizeInMb = file.size / (1024 * 1024);
    return `${file.name} (${sizeInMb.toFixed(1)}MB)`;
  }, [file]);

  const getVideoDuration = (selectedFile: File) =>
    new Promise<number | null>((resolve) => {
      const video = document.createElement('video');
      const objectUrl = URL.createObjectURL(selectedFile);

      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(Number.isFinite(video.duration) ? video.duration : null);
      };
      video.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      video.src = objectUrl;
    });

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    setError(null);
    setModerationResult(null);
    setAnalysisResult(null);

    if (!selectedFile) {
      setFile(null);
      return;
    }

    const ext = selectedFile.name.split('.').pop()?.toLowerCase() || '';
    if (!allowedVideoMimes.has(selectedFile.type) || !allowedVideoExts.has(ext)) {
      setFile(null);
      event.target.value = '';
      setError('Upload a valid video file: MP4, MOV, or AVI.');
      return;
    }

    if (selectedFile.size > maxVideoSizeBytes) {
      setFile(null);
      event.target.value = '';
      setError('Video is too large. Maximum size is 100MB.');
      return;
    }

    const duration = await getVideoDuration(selectedFile);
    if (duration !== null && duration > maxVideoDurationSeconds) {
      setFile(null);
      event.target.value = '';
      setError('Video is too long. Maximum duration is 2 minutes.');
      return;
    }

    setFile(selectedFile);
  };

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
    if (submissionLock.current || submitting) return;

    setError(null);
    setSuccess(null);
    setModerationResult(null);
    setAnalysisResult(null);
    setUploadProgress(0);
    setStage('idle');

    if (!file) {
      setError('Select a video file before uploading.');
      return;
    }

    if (title.trim().length < 3) {
      setError('Add a title with at least 3 characters.');
      return;
    }

    if (description.trim().length > 500) {
      setError('Keep the description under 500 characters.');
      return;
    }

    if (tags.trim().length > 120) {
      setError('Keep tags under 120 characters.');
      return;
    }

    if (!isOriginalContent) {
      setError('Please confirm that your video is original content and not AI-generated or deepfake-style.');
      return;
    }

    const currentUser = auth?.currentUser;
    if (!currentUser) {
      setError('Please login again before uploading.');
      return;
    }

    submissionLock.current = true;
    setSubmitting(true);
    setStage('uploading');

    try {
      const token = await currentUser.getIdToken();
      const formData = new FormData();
      formData.append('video', file);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('sport', sport);
      formData.append('level', level);
      formData.append('tags', tags.trim());
      formData.append('isOriginalContent', String(isOriginalContent));

      const data = await new Promise<{
        success?: boolean;
        message?: string;
        moderation?: ModerationResult;
        analysis?: SportsAnalysisResult;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', `${API_BASE}/api/videos`);
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);

        xhr.upload.onprogress = (progressEvent) => {
          if (!progressEvent.lengthComputable) return;
          const nextProgress = Math.round((progressEvent.loaded / progressEvent.total) * 100);
          setUploadProgress(nextProgress);
          if (nextProgress >= 100) {
            setStage('scanning');
          }
        };

        xhr.onload = () => {
          let parsed: {
            success?: boolean;
            message?: string;
            moderation?: ModerationResult;
            analysis?: SportsAnalysisResult;
          } = {};

          try {
            parsed = JSON.parse(xhr.responseText || '{}');
          } catch {
            parsed = { message: xhr.responseText };
          }

          if (xhr.status >= 200 && xhr.status < 300 && parsed.success === true) {
            resolve(parsed);
            return;
          }

          const uploadError = new Error(parsed.message || 'Video upload failed') as Error & {
            payload?: typeof parsed;
          };
          uploadError.payload = parsed;
          reject(uploadError);
        };

        xhr.onerror = () => reject(new Error('Network error while uploading. Please check your connection.'));
        xhr.send(formData);
      });

      setStage('analyzing');
      setModerationResult(data.moderation || null);
      setAnalysisResult(data.analysis || null);
      setUploadedVideo({ title: title.trim(), sport });
      setStage('complete');
      setSuccess('Your sports video has been uploaded successfully.');
      notifyVideosUpdated();
      setTitle('');
      setDescription('');
      setSport('Cricket');
      setLevel('beginner');
      setTags('');
      setFile(null);
      setIsOriginalContent(false);
      setFileInputKey((currentKey) => currentKey + 1);
    } catch (err) {
      const uploadError = err as Error & {
        payload?: { moderation?: ModerationResult; analysis?: SportsAnalysisResult };
      };
      const nextModeration = uploadError.payload?.moderation || null;
      setModerationResult(nextModeration);
      setAnalysisResult(uploadError.payload?.analysis || null);
      setStage(nextModeration?.status === 'blocked' ? 'blocked' : 'error');
      setError(
        uploadError.message ||
          'Video upload failed. Try a clear, original clip with the athlete face visible.'
      );
    } finally {
      submissionLock.current = false;
      setSubmitting(false);
    }
  };

  const progressSteps = [
    { key: 'uploading', label: 'Uploading file' },
    { key: 'scanning', label: 'Deepfake scan' },
    { key: 'analyzing', label: 'Sports analysis' },
  ];

  const activeStepIndex = stage === 'idle' ? -1 : Math.max(
    0,
    progressSteps.findIndex((step) => step.key === stage)
  );

  const confidencePercent =
    moderationResult?.confidenceScore !== undefined
      ? `${Math.round(moderationResult.confidenceScore * 100)}%`
      : 'Pending';
  const authenticityDisplay = getAuthenticityDisplay(moderationResult);
  const moderationResultLabel = authenticityDisplay?.label.replace('Authenticity result: ', '') || 'Verification complete';
  const authenticityBadgeClasses = {
    success: 'border-green-200 bg-green-50 text-green-800',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    danger: 'border-red-200 bg-red-50 text-red-800',
    neutral: 'border-slate-200 bg-slate-50 text-slate-700',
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
    <main className="min-h-screen bg-transparent px-4 py-8 sm:px-6 lg:px-8">
      <section className="mx-auto mb-8 max-w-5xl rounded-[32px] border border-slate-200 bg-white/80 p-8 shadow-[0_24px_50px_-30px_rgba(15,23,42,0.32)] backdrop-blur">
          <Link
            href="/dashboard"
            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            <ArrowLeft size={16} />
            Dashboard
          </Link>
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-semibold text-slate-900 sm:text-4xl">
              Upload Performance Video
            </h1>
            <p className="mt-2 max-w-2xl text-lg text-slate-600">
              Submit a clear performance clip for sports analysis and future ranking data.
            </p>
          </div>
      </section>

      <section className="mx-auto max-w-5xl">
        {success && stage === 'complete' ? (
          <div className="soft-card mx-auto max-w-3xl p-6 text-center sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-10 w-10 text-green-600" />
            </div>
            <h2 className="mt-5 text-2xl font-semibold text-slate-900 sm:text-3xl">
              Video Uploaded Successfully!
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-base leading-7 text-slate-600">
              Your sports video has been uploaded successfully.
            </p>
            {authenticityDisplay && (
              <div
                className={`mx-auto mt-5 inline-flex max-w-full items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold ${authenticityBadgeClasses[authenticityDisplay.tone]}`}
              >
                {authenticityDisplay.label}
              </div>
            )}
            <div className="mx-auto mt-6 max-w-2xl rounded-3xl border border-slate-200 bg-slate-50 p-5 text-left sm:p-7">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                {analysisResult?.score !== undefined ? (
                  <div className="flex h-32 w-32 shrink-0 flex-col items-center justify-center self-center rounded-full border-8 border-blue-100 bg-white shadow-sm sm:self-auto">
                    <span className="text-4xl font-bold tracking-tight text-slate-900">{analysisResult.score}</span>
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">/ 100</span>
                  </div>
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center self-center rounded-2xl bg-amber-100 sm:self-auto">
                    <AlertCircle className="h-8 w-8 text-amber-700" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">Sports performance</p>
                  <h3 className="mt-1 break-words text-xl font-semibold text-slate-900">
                    {uploadedVideo?.title || 'Uploaded video'}
                  </h3>
                  {uploadedVideo?.sport && <p className="mt-1 text-sm text-slate-600">{uploadedVideo.sport}</p>}
                  {analysisResult?.score !== undefined ? (
                    <>
                      <p className="mt-3 text-sm font-medium text-slate-800">Overall performance score</p>
                      {analysisResult.feedback && <p className="mt-2 text-sm leading-6 text-slate-600">{analysisResult.feedback}</p>}
                    </>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-amber-900">
                      Sports analysis did not return a score. Your video upload completed, but a performance result is unavailable.
                    </p>
                  )}
                  {analysisResult && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {analysisResult.poseAnalysis?.repsDetected !== undefined && (
                        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                          {analysisResult.poseAnalysis.repsDetected} repetitions detected
                        </span>
                      )}
                      {analysisResult.poseAnalysis?.poseFramesAnalyzed !== undefined && (
                        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
                          {analysisResult.poseAnalysis.poseFramesAnalyzed} pose frames
                        </span>
                      )}
                      {analysisResult.poseAnalysis?.modelVersion && (
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800">
                          {analysisResult.poseAnalysis.modelVersion.toLowerCase().includes('fallback') || analysisResult.poseAnalysis.modelVersion.toLowerCase().includes('opencv')
                            ? 'Motion-based fallback analysis'
                            : analysisResult.poseAnalysis.modelVersion.toLowerCase().includes('pose') || analysisResult.poseAnalysis.modelVersion.toLowerCase().includes('mediapipe')
                              ? 'Pose-based analysis'
                              : `Analysis model: ${analysisResult.poseAnalysis.modelVersion}`}
                        </span>
                      )}
                    </div>
                  )}
                  {analysisResult?.poseAnalysis?.keyFindings?.length ? (
                    <ul className="mt-4 space-y-1 text-sm text-slate-600">
                      {analysisResult.poseAnalysis.keyFindings.map((finding, index) => <li key={`${finding}-${index}`}>• {finding}</li>)}
                    </ul>
                  ) : null}
                  {analysisResult?.recommendations?.length ? (
                    <ul className="mt-3 space-y-1 text-sm text-slate-600">
                      {analysisResult.recommendations.map((recommendation, index) => <li key={`${recommendation}-${index}`}>• {recommendation}</li>)}
                    </ul>
                  ) : null}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="mt-6 inline-flex items-center justify-center rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Exit
            </button>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
          <div className="soft-card space-y-6 p-6 sm:p-8">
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

            {(submitting || moderationResult) && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 font-semibold text-gray-900">
                    <ShieldCheck className="w-5 h-5 text-blue-600" />
                    Upload scan
                  </div>
                  <span className="text-sm font-medium text-gray-600">{uploadProgress}% uploaded</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {progressSteps.map((step, index) => {
                    const isDone = stage === 'complete' || index < activeStepIndex;
                    const isActive = index === activeStepIndex && submitting;
                    return (
                      <div
                        key={step.key}
                        className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-green-600" />
                        ) : isActive ? (
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-gray-300" />
                        )}
                        <span className="text-gray-700">{step.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {moderationResult && (
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {authenticityDisplay?.tone === 'danger' ? (
                      <XCircle className="w-8 h-8 text-red-600" />
                    ) : authenticityDisplay?.tone === 'warning' ? (
                      <AlertCircle className="w-8 h-8 text-amber-600" />
                    ) : (
                      <CheckCircle2 className="w-8 h-8 text-green-600" />
                    )}
                    <div>
                      <h2 className="font-semibold text-gray-900">
                        Result: {moderationResultLabel}
                      </h2>
                      <p className="text-sm text-gray-600">
                        Confidence {confidencePercent} with {moderationResult.framesAnalyzed ?? 0} frames and{' '}
                        {moderationResult.facesAnalyzed ?? 0} faces checked.
                      </p>
                    </div>
                  </div>
                  <span className="rounded bg-gray-100 px-3 py-1 text-xs font-semibold uppercase text-gray-700">
                    {moderationResult.modelVersion || moderationResult.provider || 'scan'}
                  </span>
                </div>
                {moderationResult.reason && (
                  <p className="mt-3 text-sm text-gray-700">{moderationResult.reason}</p>
                )}
              </div>
            )}

            {analysisResult && (
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <div className="flex items-start gap-3">
                  <Activity className="w-6 h-6 text-indigo-600 mt-1" />
                  <div>
                    <h2 className="font-semibold text-gray-900">
                      Sports score {analysisResult.score ?? 'Pending'}/100
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">{analysisResult.feedback}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {analysisResult.poseAnalysis?.poseFramesAnalyzed ?? 0} pose frames,{' '}
                      {analysisResult.poseAnalysis?.repsDetected ?? 0} reps detected
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Video file
              </label>
              <label className="flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-[24px] border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center transition hover:border-blue-400 hover:bg-blue-50">
                <FileVideo className="w-10 h-10 text-blue-600 mb-3" />
                <span className="font-medium text-gray-900">{file ? 'Selected file' : 'Choose file'}</span>
                <span className="mt-1 text-sm text-gray-600 break-all">{fileSummary}</span>
                <input
                  key={fileInputKey}
                  type="file"
                  name="video"
                  accept="video/mp4,video/quicktime,video/x-msvideo,.mp4,.mov,.avi"
                  className="sr-only"
                  disabled={submitting}
                  onChange={(event) => void handleFileChange(event)}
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
                minLength={3}
                maxLength={80}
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
                maxLength={500}
                className="w-full resize-none rounded-2xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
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
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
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
                  className="w-full rounded-2xl border border-slate-300 bg-white px-4 py-2.5 capitalize outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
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
                maxLength={120}
                className="w-full rounded-lg border border-gray-300 px-4 py-2.5 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                placeholder="batting, footwork, match"
              />
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
              <label className="flex items-start gap-3 text-sm text-amber-900">
                <input
                  type="checkbox"
                  checked={isOriginalContent}
                  onChange={(event) => setIsOriginalContent(event.target.checked)}
                  disabled={submitting}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                />
                <span>
                  I confirm this content is original and not AI-generated or deepfake-style.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
            >
              {submitting ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
              {submitting ? 'Uploading and scanning...' : 'Upload Video'}
            </button>
          </div>

          <aside className="soft-card h-fit p-6">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Upload checklist</h2>
            <ul className="space-y-3 text-sm leading-7 text-slate-700">
              <li>Use good lighting and keep the athlete fully visible.</li>
              <li>Keep clips focused on one skill or drill.</li>
              <li>Use MP4, MOV, or AVI for videos.</li>
              <li>Stay under 100MB and 2 minutes.</li>
              <li>Uploads that appear to be AI-generated or deepfake-style are blocked.</li>
            </ul>
          </aside>
        </form>
        )}
      </section>
    </main>
  );
}

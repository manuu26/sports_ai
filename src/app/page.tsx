'use client';

import Link from 'next/link';
import { ArrowRight, Video, Trophy, Users, Zap, ShieldCheck, Sparkles } from 'lucide-react';
import Button from '@/components/Button';

export default function Home() {
  const features = [
    {
      icon: <Video className="h-8 w-8" />,
      title: 'AI video analysis',
      description: 'Advanced AI reviews movement, technique, and key moments with instant feedback.',
    },
    {
      icon: <Trophy className="h-8 w-8" />,
      title: 'Multi-level rankings',
      description: 'Compete across zones and levels with transparent performance metrics.',
    },
    {
      icon: <Users className="h-8 w-8" />,
      title: 'Community platform',
      description: 'Connect with athletes, coaches, and sports enthusiasts in a polished social feed.',
    },
    {
      icon: <Zap className="h-8 w-8" />,
      title: 'Gamified progress',
      description: 'Earn badges, milestones, and achievements as you grow.',
    },
  ];

  const stats = [
    { value: '10K+', label: 'Active athletes' },
    { value: '500+', label: 'Sports officials' },
    { value: '50+', label: 'Sports covered' },
    { value: '1M+', label: 'Videos analyzed' },
  ];

  return (
    <main>
      <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="mx-auto max-w-7xl">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-medium text-blue-700">
                <Sparkles className="h-4 w-4" />
                Powered by AI technology
              </div>
              <h1 className="mb-6 text-4xl font-semibold leading-tight text-slate-900 sm:text-5xl lg:text-6xl">
                Democratizing sports talent assessment in India.
              </h1>
              <p className="mb-8 max-w-2xl text-lg leading-8 text-slate-600">
                Track your performance with AI-powered analysis, community engagement, and meaningful ranking insights for athletes, coaches, and officials.
              </p>
              <div className="mb-10 flex flex-col gap-3 sm:flex-row">
                <Link href="/participate"><Button size="lg" variant="primary">Participate now <ArrowRight className="h-5 w-5" /></Button></Link>
                <Link href="/community"><Button size="lg" variant="outline">Explore community <ArrowRight className="h-5 w-5" /></Button></Link>
              </div>
              <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-3 py-2"><ShieldCheck className="h-4 w-4 text-emerald-600" />Free for athletes</div>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-3 py-2"><ShieldCheck className="h-4 w-4 text-emerald-600" />AI-powered analysis</div>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white/80 px-3 py-2"><ShieldCheck className="h-4 w-4 text-emerald-600" />Real-time rankings</div>
              </div>
            </div>
            <div className="rounded-[32px] border border-slate-200 bg-white/80 p-6 shadow-[0_30px_60px_-35px_rgba(15,23,42,0.35)] backdrop-blur">
              <div className="rounded-[28px] bg-gradient-to-br from-blue-600 via-indigo-600 to-slate-900 p-8 text-white">
                <div className="mb-5 inline-flex rounded-full border border-white/20 bg-white/10 px-3 py-1 text-sm backdrop-blur">Premium AI experience</div>
                <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl bg-white/15 text-5xl">🏅</div>
                <h2 className="mb-3 text-2xl font-semibold">A polished platform for modern sports storytelling.</h2>
                <p className="text-sm leading-7 text-blue-50">From upload to moderation and community discovery, every touchpoint feels deliberate, modern, and easy to use.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10 text-center">
            <h2 className="mb-3 text-3xl font-semibold text-slate-900 sm:text-4xl">A refined experience for every athlete journey</h2>
            <p className="mx-auto max-w-2xl text-lg text-slate-600">Experience the future of sports assessment with a thoughtful platform designed to feel premium and approachable.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title} className="soft-card p-7 transition duration-200 hover:-translate-y-1 hover:shadow-[0_24px_44px_-28px_rgba(15,23,42,0.45)]">
                <div className="mb-4 inline-flex rounded-2xl bg-blue-50 p-3 text-blue-700">{feature.icon}</div>
                <h3 className="mb-2 text-lg font-semibold text-slate-900">{feature.title}</h3>
                <p className="text-sm leading-7 text-slate-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl rounded-[32px] bg-gradient-to-r from-blue-600 to-indigo-700 px-8 py-16 text-white shadow-[0_28px_54px_-30px_rgba(37,99,235,0.45)] sm:px-10">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-white/15 bg-white/10 p-5 text-center backdrop-blur-sm">
                <div className="mb-2 text-4xl font-semibold tracking-tight">{stat.value}</div>
                <div className="text-sm text-blue-50">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-20 pt-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl rounded-[32px] border border-slate-200 bg-white/80 p-10 text-center shadow-[0_24px_48px_-30px_rgba(15,23,42,0.24)] backdrop-blur">
          <h2 className="mb-4 text-3xl font-semibold text-slate-900 sm:text-4xl">Ready to elevate your sports performance?</h2>
          <p className="mx-auto mb-8 max-w-2xl text-lg leading-8 text-slate-600">Join thousands of athletes already using our platform to manage their growth, connect with the community, and unlock deeper insights.</p>
          <div className="flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/login?role=athlete"><Button size="lg" variant="primary">Join as athlete <ArrowRight className="h-5 w-5" /></Button></Link>
            <Link href="/login?role=coach"><Button size="lg" variant="outline">Become a coach <ArrowRight className="h-5 w-5" /></Button></Link>
          </div>
        </div>
      </section>
    </main>
  );
}

'use client';

import Link from 'next/link';
import { ArrowRight, Video, Trophy, Users, Zap } from 'lucide-react';
import Button from '@/components/Button';

export default function Home() {
  const features = [
    {
      icon: <Video className="w-12 h-12" />,
      title: 'AI Video Analysis',
      description: 'Advanced AI analyzes your technique and provides instant feedback',
    },
    {
      icon: <Trophy className="w-12 h-12" />,
      title: 'Multi-Level Rankings',
      description: 'Compete from zonal to national level with transparent rankings',
    },
    {
      icon: <Users className="w-12 h-12" />,
      title: 'Community Platform',
      description: 'Connect with athletes, coaches, and sports enthusiasts',
    },
    {
      icon: <Zap className="w-12 h-12" />,
      title: 'Gamified Progress',
      description: 'Earn badges, medals, and achievements as you improve',
    },
  ];

  const stats = [
    { value: '10K+', label: 'Active Athletes' },
    { value: '500+', label: 'Sports Officials' },
    { value: '50+', label: 'Sports Covered' },
    { value: '1M+', label: 'Videos Analyzed' },
  ];

  return (
    <main>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-50 via-white to-indigo-50 pt-20 pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-medium mb-6">
                <span className="w-2 h-2 bg-blue-600 rounded-full"></span>
                Powered by AI Technology
              </div>

              <h1 className="text-5xl md:text-6xl font-bold text-gray-900 leading-tight mb-6">
                Democratizing Sports Talent Assessment in India
              </h1>

              <p className="text-xl text-gray-600 mb-8 leading-relaxed">
                Revolutionary AI-powered platform for comprehensive sports analysis, community engagement, and talent recognition across all levels of Indian sports.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-12">
                <Link href="/participate">
                  <Button size="lg" variant="primary">
                    Participate Now <ArrowRight size={20} />
                  </Button>
                </Link>
                <Link href="/community">
                  <Button size="lg" variant="outline">
                    Watch Demo <ArrowRight size={20} />
                  </Button>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="grid grid-cols-3 gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-lg">✓</span>
                  <span className="text-sm text-gray-600">Free for Athletes</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">✓</span>
                  <span className="text-sm text-gray-600">AI-Powered Analysis</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg">✓</span>
                  <span className="text-sm text-gray-600">Real-time Rankings</span>
                </div>
              </div>
            </div>

            {/* Right Image */}
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl opacity-10"></div>
              <div className="relative bg-gradient-to-br from-blue-400 to-indigo-600 rounded-2xl p-8 h-96 flex items-center justify-center">
                <div className="text-white text-center">
                  <div className="text-6xl mb-4">🏅</div>
                  <p className="text-lg">Athletes in action showcasing diverse Indian sports</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
              Transform Your Sports Journey
            </h2>
            <p className="text-xl text-gray-600">
              Experience the future of sports assessment with our comprehensive platform
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-gray-50 to-gray-100 p-8 rounded-xl hover:shadow-lg transition"
              >
                <div className="text-blue-600 mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center text-white">
                <div className="text-5xl font-bold mb-2">{stat.value}</div>
                <div className="text-blue-100 text-lg">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            Ready to Elevate Your Sports Performance?
          </h2>
          <p className="text-xl text-gray-600 mb-12">
            Join thousands of athletes already using our platform to reach their potential
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login?role=athlete">
              <Button size="lg" variant="primary">
                Join as Athlete <ArrowRight size={20} />
              </Button>
            </Link>
            <Link href="/login?role=coach">
              <Button size="lg" variant="secondary">
                Become a Coach <ArrowRight size={20} />
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

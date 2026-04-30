'use client';

import { Video, BarChart3, Users, Trophy, Brain, Zap, MessageSquare, Award } from 'lucide-react';
import Button from '@/components/Button';
import Link from 'next/link';

export default function Features() {
  const mainFeatures = [
    {
      icon: <Video className="w-12 h-12" />,
      title: 'AI Video Analysis',
      description: 'Upload your sports videos and get instant AI-powered analysis. Our advanced algorithms analyze technique, form, and performance metrics in real-time.',
      details: ['Real-time feedback', 'Technique breakdown', 'Performance metrics'],
    },
    {
      icon: <BarChart3 className="w-12 h-12" />,
      title: 'Performance Tracking',
      description: 'Track your progress over time with detailed analytics and performance history. Watch yourself improve with data-driven insights.',
      details: ['Progress charts', 'Historical data', 'Trend analysis'],
    },
    {
      icon: <Trophy className="w-12 h-12" />,
      title: 'Multi-Level Rankings',
      description: 'Compete across different levels - local, regional, state, and national. Rise through the rankings and gain recognition.',
      details: ['Transparent rankings', 'Multiple levels', 'Real-time updates'],
    },
    {
      icon: <Brain className="w-12 h-12" />,
      title: 'Personalized Insights',
      description: 'Get AI-generated recommendations tailored to your performance. Understand your strengths and areas for improvement.',
      details: ['Custom recommendations', 'AI insights', 'Goal setting'],
    },
    {
      icon: <Users className="w-12 h-12" />,
      title: 'Community Platform',
      description: 'Connect with other athletes, coaches, and sports enthusiasts. Share achievements, get tips, and build your network.',
      details: ['Athlete network', 'Coach connections', 'Group activities'],
    },
    {
      icon: <Award className="w-12 h-12" />,
      title: 'Gamified Progress',
      description: 'Earn badges, medals, and achievements as you progress. Stay motivated with our reward system.',
      details: ['Badges & medals', 'Leaderboards', 'Achievement system'],
    },
    {
      icon: <Zap className="w-12 h-12" />,
      title: 'Instant Notifications',
      description: 'Get real-time updates on ranking changes, new challenges, and community activities.',
      details: ['Real-time alerts', 'Custom notifications', 'Smart reminders'],
    },
    {
      icon: <MessageSquare className="w-12 h-12" />,
      title: 'Coach Collaboration',
      description: 'Work with coaches directly on the platform. Share videos, get feedback, and plan training regimens.',
      details: ['Direct messaging', 'Video collaboration', 'Training plans'],
    },
  ];

  return (
    <main>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Powerful Features for Every Athlete
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Comprehensive tools designed to help you analyze, improve, and excel in your sport
          </p>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {mainFeatures.map((feature, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-gray-50 to-gray-100 p-8 rounded-xl hover:shadow-lg transition h-full"
              >
                <div className="text-blue-600 mb-4">{feature.icon}</div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 text-sm mb-4">{feature.description}</p>
                <ul className="space-y-1">
                  {feature.details.map((detail, idx) => (
                    <li key={idx} className="text-xs text-gray-500 flex items-center gap-2">
                      <span className="w-1 h-1 bg-blue-600 rounded-full"></span>
                      {detail}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">
            How It Works
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              {
                step: '1',
                title: 'Record or Upload',
                description: 'Record your performance or upload an existing video',
              },
              {
                step: '2',
                title: 'AI Analysis',
                description: 'Our AI analyzes your technique and performance',
              },
              {
                step: '3',
                title: 'Get Insights',
                description: 'Receive detailed feedback and recommendations',
              },
              {
                step: '4',
                title: 'Improve & Track',
                description: 'Track progress and compete on leaderboards',
              },
            ].map((item, idx) => (
              <div key={idx} className="text-center">
                <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {item.step}
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">
            Why Choose SportsAI?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              'Free access for all athletes',
              'AI-powered professional-grade analysis',
              'Transparent and fair ranking system',
              'Community support and networking',
              'Real-time performance tracking',
              'Multi-sport support',
              'Accessible to all skill levels',
              'Continuous platform improvements',
            ].map((benefit, idx) => (
              <div key={idx} className="flex items-start gap-4">
                <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-white text-sm font-bold">✓</span>
                </div>
                <p className="text-gray-700 text-lg">{benefit}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Experience These Features?
          </h2>
          <p className="text-xl text-blue-100 mb-12">
            Join thousands of athletes already transforming their performance
          </p>

          <Link href="/login?role=athlete">
            <Button size="lg" variant="primary">
              Get Started Free
            </Button>
          </Link>
        </div>
      </section>
    </main>
  );
}

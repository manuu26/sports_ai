'use client';

import { Upload, PlayCircle, BarChart3, Trophy } from 'lucide-react';
import Button from '@/components/Button';
import Link from 'next/link';

export default function Participate() {
  const steps = [
    {
      icon: <Upload className="w-12 h-12" />,
      title: 'Upload Your Video',
      description: 'Record a video of your sports performance and upload it to our platform',
    },
    {
      icon: <PlayCircle className="w-12 h-12" />,
      title: 'AI Analysis',
      description: 'Our AI analyzes your video and provides detailed performance insights',
    },
    {
      icon: <BarChart3 className="w-12 h-12" />,
      title: 'Get Feedback',
      description: 'Receive personalized feedback and recommendations for improvement',
    },
    {
      icon: <Trophy className="w-12 h-12" />,
      title: 'Compete & Rise',
      description: 'Track your progress and compete on leaderboards with other athletes',
    },
  ];

  const sports = [
    'Cricket', 'Football', 'Basketball', 'Tennis',
    'Badminton', 'Volleyball', 'Athletics', 'Kabaddi',
    'Hockey', 'Weightlifting', 'Swimming', 'Gymnastics',
    'Boxing', 'Martial Arts', 'Skateboarding', 'And more...',
  ];

  return (
    <main>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            How to Participate
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Get started with SportsAI in just a few simple steps
          </p>
        </div>
      </section>

      {/* Steps Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
            {steps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="mb-6 flex justify-center">
                  <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                    {step.icon}
                  </div>
                </div>
                <div className="text-2xl font-bold text-blue-600 mb-2">
                  {index + 1}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {step.title}
                </h3>
                <p className="text-gray-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sports Offered */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">
            50+ Sports Covered
          </h2>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4 mb-12">
            {sports.map((sport, index) => (
              <div
                key={index}
                className="bg-white p-6 rounded-lg text-center hover:bg-blue-50 transition"
              >
                <p className="text-gray-900 font-medium">{sport}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Requirements */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">
            What You Need
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-8 rounded-xl">
              <h3 className="text-2xl font-semibold text-gray-900 mb-6">To Get Started</h3>
              <ul className="space-y-3">
                {[
                  'A smartphone or camera to record videos',
                  'Good lighting for clear visibility',
                  'Stable internet connection',
                  'SportsAI account (free)',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm">
                      ✓
                    </span>
                    <span className="text-gray-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 p-8 rounded-xl">
              <h3 className="text-2xl font-semibold text-gray-900 mb-6">Video Guidelines</h3>
              <ul className="space-y-3">
                {[
                  '30 seconds to 5 minutes duration',
                  'Minimum 720p resolution',
                  'Clear view of the entire performance',
                  'Supported formats: MP4, AVI, MOV',
                ].map((item, idx) => (
                  <li key={idx} className="flex items-center gap-3">
                    <span className="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center text-sm">
                      ✓
                    </span>
                    <span className="text-gray-700">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Start Your Journey?
          </h2>
          <p className="text-xl text-blue-100 mb-12">
            Join SportsAI today and get instant AI-powered feedback on your performance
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

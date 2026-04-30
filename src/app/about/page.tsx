'use client';

import { Users, Target, Lightbulb, Globe } from 'lucide-react';

export default function About() {
  const values = [
    {
      icon: <Target className="w-10 h-10" />,
      title: 'Mission',
      description:
        'To democratize sports talent assessment by leveraging AI technology and making world-class analysis accessible to every athlete in India.',
    },
    {
      icon: <Globe className="w-10 h-10" />,
      title: 'Vision',
      description:
        'To become the leading sports technology platform that transforms how talent is discovered, developed, and recognized across India.',
    },
    {
      icon: <Lightbulb className="w-10 h-10" />,
      title: 'Innovation',
      description:
        'We continuously innovate using cutting-edge AI and machine learning to provide accurate, real-time sports analysis and feedback.',
    },
    {
      icon: <Users className="w-10 h-10" />,
      title: 'Community',
      description:
        'We believe in the power of community. Our platform connects athletes, coaches, and sports enthusiasts to foster growth and support.',
    },
  ];

  const team = [
    {
      name: 'Founders & Leadership',
      description: 'Passionate sports technologists dedicated to transforming Indian sports through AI',
    },
    {
      name: 'AI & Data Scientists',
      description: 'Expert team building advanced algorithms for sports analysis',
    },
    {
      name: 'Sports Experts',
      description: 'Professional coaches and athletes guiding platform development',
    },
  ];

  return (
    <main>
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 via-white to-indigo-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            About SportsAI
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            We&apos;re on a mission to transform sports talent discovery and development in India through innovative AI technology.
          </p>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">Our Story</h2>
              <p className="text-gray-600 mb-4 leading-relaxed">
                SportsAI was founded with a vision to democratize access to world-class sports analysis. We recognized that talented athletes in India often lack access to professional coaching and analysis tools due to cost and geography barriers.
              </p>
              <p className="text-gray-600 mb-4 leading-relaxed">
                Our platform leverages artificial intelligence to provide instant, accurate feedback on athletic performance. From video analysis to ranking systems, we&apos;re building the infrastructure for the next generation of Indian sports talent.
              </p>
              <p className="text-gray-600 leading-relaxed">
                Today, we serve thousands of athletes across India, helping them reach their full potential and connect with opportunities they never knew existed.
              </p>
            </div>
            <div className="bg-gradient-to-br from-blue-400 to-indigo-600 rounded-2xl p-12 h-96 flex items-center justify-center text-white">
              <div className="text-center">
                <div className="text-6xl mb-4">🚀</div>
                <p className="text-lg">Transforming Indian Sports Through Technology</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">
            Our Core Values
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {values.map((value, index) => (
              <div key={index} className="bg-white p-8 rounded-xl shadow-sm hover:shadow-lg transition">
                <div className="text-blue-600 mb-4">{value.icon}</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  {value.title}
                </h3>
                <p className="text-gray-600">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-gray-900 text-center mb-16">
            Our Team
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {team.map((member, index) => (
              <div
                key={index}
                className="bg-gradient-to-br from-blue-50 to-indigo-50 p-8 rounded-xl"
              >
                <div className="text-4xl mb-4">👥</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {member.name}
                </h3>
                <p className="text-gray-600">{member.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Impact Stats */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-indigo-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-white text-center mb-16">
            Our Impact
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center text-white">
            <div>
              <div className="text-5xl font-bold mb-2">10,000+</div>
              <p className="text-blue-100">Athletes Served</p>
            </div>
            <div>
              <div className="text-5xl font-bold mb-2">1M+</div>
              <p className="text-blue-100">Videos Analyzed</p>
            </div>
            <div>
              <div className="text-5xl font-bold mb-2">50+</div>
              <p className="text-blue-100">Sports Covered</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

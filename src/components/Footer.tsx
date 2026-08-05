'use client';

import Link from 'next/link';
import { Send, Mail, Share2, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white/70 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 grid gap-8 md:grid-cols-4">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-lg font-semibold text-white">S</div>
              <span className="text-lg font-semibold text-slate-900">SportsAI</span>
            </div>
            <p className="text-sm leading-6 text-slate-600">Democratizing sports talent assessment in India with thoughtful AI-powered experiences.</p>
          </div>
          <div>
            <h3 className="mb-4 font-semibold text-slate-900">Product</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link href="/features" className="transition hover:text-blue-700">Features</Link></li>
              <li><Link href="/dashboard" className="transition hover:text-blue-700">Dashboard</Link></li>
              <li><Link href="/participate" className="transition hover:text-blue-700">Participate</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 font-semibold text-slate-900">Company</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link href="/about" className="transition hover:text-blue-700">About</Link></li>
              <li><Link href="/community" className="transition hover:text-blue-700">Community</Link></li>
              <li><Link href="/contact" className="transition hover:text-blue-700">Contact</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 font-semibold text-slate-900">Follow us</h3>
            <div className="flex gap-3">
              <a href="#" className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:text-blue-700"><Send size={18} /></a>
              <a href="#" className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:text-blue-700"><Mail size={18} /></a>
              <a href="#" className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:text-blue-700"><Share2 size={18} /></a>
              <a href="#" className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:text-blue-700"><Heart size={18} /></a>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center justify-between border-t border-slate-200 pt-6 text-sm text-slate-500 md:flex-row">
          <p>© 2026 SportsAI. All rights reserved.</p>
          <div className="mt-3 flex gap-6 md:mt-0">
            <Link href="#" className="transition hover:text-blue-700">Privacy Policy</Link>
            <Link href="#" className="transition hover:text-blue-700">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

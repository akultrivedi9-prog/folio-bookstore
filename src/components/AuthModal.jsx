import React, { useState } from 'react';
import { X, BookOpen } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, authModalTab, setAuthModalTab, login, register } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!authModalOpen) return null;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (authModalTab === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      setName('');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F1C18]/50 backdrop-blur-[2px]">
      <div className="relative w-full max-w-md rounded-2xl bg-[#FAF7F2] border border-[#E5DCCD] shadow-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setAuthModalOpen(false)}
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#665E52] hover:bg-[#EAE2D4] hover:text-[#1F1C18] cursor-pointer"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-7 pt-7 pb-6">
          <div className="flex items-center gap-2 mb-4">
            <span className="w-7 h-7 rounded bg-[#1F1C18] text-[#FAF7F2] flex items-center justify-center">
              <BookOpen className="w-3.5 h-3.5" />
            </span>
            <span className="font-editorial text-xl font-semibold text-[#1F1C18]">Folio</span>
          </div>

          <h2 className="font-editorial text-2xl font-medium text-[#1F1C18]">
            {authModalTab === 'login' ? 'Sign in to your shelf' : 'Create your reader account'}
          </h2>
          <p className="mt-1 text-sm text-[#665E52]">
            {authModalTab === 'login'
              ? 'Access bought eBooks, active rentals, and order receipts.'
              : 'Buy or rent print & digital books directly from Folio.'}
          </p>

          {/* Tabs */}
          <div className="mt-5 grid grid-cols-2 p-1 rounded-xl bg-[#EAE2D4]/70">
            <button
              type="button"
              onClick={() => {
                setAuthModalTab('login');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                authModalTab === 'login' ? 'bg-white text-[#1F1C18] shadow-sm' : 'text-[#665E52]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthModalTab('register');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                authModalTab === 'register' ? 'bg-white text-[#1F1C18] shadow-sm' : 'text-[#665E52]'
              }`}
            >
              Create account
            </button>
          </div>

          <form onSubmit={submit} className="mt-5 space-y-3.5">
            {authModalTab === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#524A3F] mb-1">Full name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Priya Sharma"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DCD2C1] text-sm focus:outline-none focus:ring-2 focus:ring-[#9E4A35]/30 focus:border-[#9E4A35]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#524A3F] mb-1">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DCD2C1] text-sm focus:outline-none focus:ring-2 focus:ring-[#9E4A35]/30 focus:border-[#9E4A35]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#524A3F] mb-1">Password</label>
              <input
                type="password"
                required
                minLength={authModalTab === 'register' ? 6 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#DCD2C1] text-sm focus:outline-none focus:ring-2 focus:ring-[#9E4A35]/30 focus:border-[#9E4A35]"
              />
            </div>

            {error && (
              <div className="px-3 py-2 rounded-lg bg-[#F4E7E4] border border-[#E4C2BB] text-xs text-[#8E3524]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-lg bg-[#1F1C18] hover:bg-[#9E4A35] text-[#FAF7F2] text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Please wait...' : authModalTab === 'login' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

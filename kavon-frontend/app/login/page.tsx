"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, User, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';

const API_URL = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : 'https://conchological-nontypographical-racheal.ngrok-free.dev'));

export default function LoginPage() {
  const [username, setUsername] = useState('kavon');
  const [password, setPassword] = useState('testing123');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();

  const performLogin = async (usr: string, psw: string) => {
    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('username', usr);
    formData.append('password', psw);

    try {
      const res = await fetch(`${API_URL}/api/token`, {
        method: 'POST',
        headers: {
            'ngrok-skip-browser-warning': '69420',
        },
        body: formData,
      });

      if (!res.ok) {
        throw new Error("Invalid username or password");
      }

      const data = await res.json();
      localStorage.setItem('token', data.access_token);
      router.push('/budget');
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  React.useEffect(() => {
    performLogin('kavon', 'testing123');
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(username, password);
  };

  if (loading && !error) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 font-sans">
        <div className="text-center space-y-4">
          <Loader2 className="animate-spin text-indigo-500 mx-auto" size={48} />
          <p className="text-slate-400 font-bold text-sm tracking-widest uppercase animate-pulse">Authenticating Session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md space-y-8">
        
        {/* Logo/Branding Area */}
        <div className="text-center space-y-3">
          <div className="inline-flex p-4 bg-indigo-600 rounded-[2rem] text-white shadow-xl shadow-indigo-200 mb-2">
            <ShieldCheck size={40} />
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">The Sprint</h1>
          <p className="text-slate-600 font-bold italic">Aggressive Debt Freedom</p>
        </div>

        {/* Login Form */}
        <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl shadow-slate-200 border border-slate-100 space-y-8">
          <form onSubmit={handleLogin} className="space-y-6">
            
            {error && (
              <div className="bg-rose-50 text-rose-700 p-4 rounded-2xl text-sm font-black text-center border border-rose-100 animate-shake">
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-black text-slate-700 uppercase ml-2 tracking-widest">
                Username
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                <input 
                  type="text" 
                  required
                  className="w-full bg-slate-100 border-2 border-transparent p-4 pl-12 rounded-2xl outline-none focus:border-indigo-600 focus:bg-white text-slate-900 font-bold placeholder:text-slate-400 transition-all"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-black text-slate-700 uppercase ml-2 tracking-widest">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                <input 
                  type="password" 
                  required
                  className="w-full bg-slate-100 border-2 border-transparent p-4 pl-12 rounded-2xl outline-none focus:border-indigo-600 focus:bg-white text-slate-900 font-bold placeholder:text-slate-400 transition-all"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-700 text-white py-5 rounded-3xl font-black text-lg shadow-xl shadow-indigo-200 flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="animate-spin" />
              ) : (
                <>Authorize Access <ArrowRight size={20} /></>
              )}
            </button>
          </form>

          <div className="text-center pt-4 border-t border-slate-50">
            <button 
              onClick={() => router.push('/register')}
              className="group text-sm font-black text-slate-500 hover:text-indigo-700 transition-all uppercase tracking-tight flex items-center justify-center gap-2 mx-auto"
            >
              Request an Invite 
              <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>

        <p className="text-center text-[10px] text-slate-500 font-black uppercase tracking-[0.3em]">
          End-to-End Encrypted Session
        </p>
      </div>
    </div>
  );
}
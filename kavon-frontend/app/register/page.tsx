"use client";

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  UserPlus, Mail, Lock, User, Loader2, 
  ArrowLeft, Clock, CheckCircle2, AlertCircle 
} from 'lucide-react';

const API_URL = 'https://conchological-nontypographical-racheal.ngrok-free.dev';

export default function RegisterPage() {
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const passwordsMatch = form.password && form.password === form.confirmPassword;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!passwordsMatch) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password
        }),
      });

      if (res.ok) {
        setIsPending(true);
      } else {
        const data = await res.json();
        setError(data.detail || "Registration failed");
      }
    } catch (err) {
      setError("Connection to server failed");
    } finally {
      setLoading(false);
    }
  };

  if (isPending) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-slate-50 p-12 rounded-[3.5rem] shadow-2xl border border-slate-200">
          <div className="bg-amber-100 text-amber-700 w-24 h-24 rounded-full flex items-center justify-center mx-auto shadow-md">
            <Clock size={48} className="animate-pulse" />
          </div>
          <div className="space-y-4">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Request Sent!</h2>
            <p className="text-slate-800 font-bold leading-relaxed">
              Account created. I'll review and approve your access shortly!
            </p>
          </div>
          <button 
            onClick={() => router.push('/login')}
            className="w-full bg-indigo-700 text-white py-5 rounded-3xl font-black text-lg active:scale-95 transition-all shadow-lg"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-6 font-sans">
      <div className="w-full max-w-md space-y-8">
        
        <button onClick={() => router.back()} className="flex items-center gap-2 text-slate-900 font-black uppercase text-[11px] tracking-widest hover:text-indigo-700 transition-colors group">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Go Back
        </button>

        <div className="text-center space-y-3">
          <div className="inline-flex p-4 bg-indigo-700 rounded-[2rem] text-white shadow-2xl mb-2">
            <UserPlus size={40} />
          </div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Request Access</h1>
          <p className="text-slate-900 font-bold italic">Join the exclusive debt-free sprint.</p>
        </div>

        <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl border-2 border-slate-200 space-y-6">
          {error && (
            <div className="bg-rose-100 text-rose-900 p-4 rounded-2xl text-xs font-black flex items-center gap-2 border-2 border-rose-300">
              <AlertCircle size={18} /> {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            {/* Username */}
            <div className="space-y-1">
              <label className="text-[11px] font-black text-indigo-900 uppercase ml-2 tracking-widest">Username</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-900" size={20} />
                <input 
                  type="text" required placeholder="Pick a username" 
                  className="w-full bg-white border-2 border-slate-200 p-4 pl-12 rounded-2xl outline-none focus:border-indigo-700 text-slate-900 font-black transition-all placeholder:text-slate-400"
                  onChange={e => setForm({...form, username: e.target.value})}
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-1">
              <label className="text-[11px] font-black text-indigo-900 uppercase ml-2 tracking-widest">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-900" size={20} />
                <input 
                  type="email" required placeholder="name@email.com" 
                  className="w-full bg-white border-2 border-slate-200 p-4 pl-12 rounded-2xl outline-none focus:border-indigo-700 text-slate-900 font-black transition-all placeholder:text-slate-400"
                  onChange={e => setForm({...form, email: e.target.value})}
                />
              </div>
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="text-[11px] font-black text-indigo-900 uppercase ml-2 tracking-widest">Create Password</label>
              <div className="relative">
                <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${passwordsMatch ? 'text-emerald-600' : 'text-slate-900'}`} size={20} />
                <input 
                  type="password" required placeholder="••••••••" 
                  className={`w-full border-2 p-4 pl-12 rounded-2xl outline-none transition-all font-black text-slate-900 ${
                    passwordsMatch ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200 bg-white focus:border-indigo-700'
                  }`}
                  onChange={e => setForm({...form, password: e.target.value})}
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1">
              <label className="text-[11px] font-black text-indigo-900 uppercase ml-2 tracking-widest">Confirm Password</label>
              <div className="relative">
                <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${passwordsMatch ? 'text-emerald-600' : 'text-slate-900'}`} size={20} />
                <input 
                  type="password" required placeholder="••••••••" 
                  className={`w-full border-2 p-4 pl-12 rounded-2xl outline-none transition-all font-black text-slate-900 ${
                    form.confirmPassword && !passwordsMatch 
                      ? 'border-rose-500 bg-rose-50' 
                      : passwordsMatch 
                        ? 'border-emerald-500 bg-emerald-50/30' 
                        : 'border-slate-200 bg-white focus:border-indigo-700'
                  }`}
                  onChange={e => setForm({...form, confirmPassword: e.target.value})}
                />
                {form.confirmPassword && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    {passwordsMatch ? (
                      <CheckCircle2 size={22} className="text-emerald-600" />
                    ) : (
                      <AlertCircle size={22} className="text-rose-600" />
                    )}
                  </div>
                )}
              </div>
            </div>

            <button 
              type="submit" disabled={loading}
              className="w-full bg-slate-900 text-white py-5 mt-4 rounded-3xl font-black text-lg shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" /> : "Submit Request"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
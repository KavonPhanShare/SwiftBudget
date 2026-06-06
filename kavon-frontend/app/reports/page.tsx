"use client";
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, TrendingUp, ShieldCheck, Zap } from 'lucide-react';

const API_URL = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : 'https://conchological-nontypographical-racheal.ngrok-free.dev'));

export default function ReportsPage() {
  const [reports, setReports] = useState<any[]>([]);
  const router = useRouter();

  useEffect(() => {
    const fetchReports = async () => {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_URL}/api/budget/reports/all`, {
        headers: { 'Authorization': `Bearer ${token}`, 'ngrok-skip-browser-warning': 'true' }
      });
      setReports(await res.json());
    };
    fetchReports();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-6 pb-32">
      <header className="flex items-center gap-4 mb-10">
        <button onClick={() => router.back()} className="p-3 bg-white rounded-2xl shadow-sm"><ArrowLeft size={20}/></button>
        <h1 className="text-2xl font-black italic uppercase tracking-tighter">Performance</h1>
      </header>

      <div className="space-y-6">
        {reports.map((rpt) => (
          <div key={rpt.period} className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 relative overflow-hidden">
            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{rpt.period}</p>
                <h2 className="text-2xl font-black text-slate-900">Monthly Wrap-up</h2>
              </div>
              {rpt.is_current && (
                <span className="bg-emerald-500 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest animate-pulse">In Progress</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-50 p-5 rounded-[2rem]">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Debt Crushed</p>
                <div className="flex items-center gap-2">
                  <TrendingUp size={16} className="text-emerald-500" />
                  <span className="text-xl font-black">${rpt.debt_crushed.toLocaleString()}</span>
                </div>
              </div>
              <div className="bg-slate-50 p-5 rounded-[2rem]">
                <p className="text-[10px] font-black text-slate-400 uppercase mb-2">Bill Savings</p>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-indigo-500" />
                  <span className="text-xl font-black">${rpt.savings_on_bills.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Wallet, Home, PlusCircle, Settings, Loader2, Receipt, 
  ArrowUpCircle, LogOut, CheckCircle2, AlertCircle, Coins, Clock, X, Trash2, ChevronRight, Zap, Sparkles
} from 'lucide-react';

const API_URL = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : 'https://conchological-nontypographical-racheal.ngrok-free.dev'));

export default function BudgetDashboard() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);
  const [selectedBill, setSelectedBill] = useState<any>(null);
  
  const [modalMode, setModalMode] = useState<'debt' | 'pocket'>('pocket');
  const [amount, setAmount] = useState('0');
  const [note, setNote] = useState('');

  // Multi-card support states
  const [cards, setCards] = useState<any[]>([]);
  const [selectedCardId, setSelectedCardId] = useState<string>('');

  // AI Advisor states
  const [advice, setAdvice] = useState<string[]>([]);
  const [loadingAdvice, setLoadingAdvice] = useState(true);

  const fetchAdvice = useCallback(async () => {
    setLoadingAdvice(true);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/api/budget/advisor`, {
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'ngrok-skip-browser-warning': 'true' 
        }
      });
      const result = await res.json();
      setAdvice(result.tips || []);
    } catch (error) {
      console.error("Fetch advice error:", error);
    } finally {
      setLoadingAdvice(false);
    }
  }, []);

  const fetchCards = useCallback(async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/api/budget/cards`, {
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'ngrok-skip-browser-warning': 'true' 
        }
      });
      const result = await res.json();
      setCards(result);
      if (result.length > 0 && !selectedCardId) {
        setSelectedCardId(result[0].id);
      }
    } catch (error) {
      console.error("Fetch cards error:", error);
    }
  }, [selectedCardId]);

  const fetchStatus = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) { router.push('/login'); return; }

    try {
      const res = await fetch(`${API_URL}/api/budget/status`, {
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'ngrok-skip-browser-warning': 'true' 
        }
      });
      if (res.status === 400) { router.push('/onboard'); return; }
      if (res.status === 401) { localStorage.removeItem("token"); router.push('/login'); return; }
      
      const result = await res.json();
      setData(result);
      
      // Fetch cards dynamically
      fetchCards();

      // Fetch advice dynamically
      fetchAdvice();
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  }, [router, fetchCards, fetchAdvice]);

  useEffect(() => { fetchStatus(); }, [fetchStatus]);

  // --- 1. POCKET SPEND & DEBT SPRINT ---
  const handleTransaction = async () => {
    const token = localStorage.getItem("token");
    
    if (modalMode === 'debt') {
      if (!selectedCardId) {
        alert("Please add a card or loan first!");
        return;
      }
      const res = await fetch(`${API_URL}/api/budget/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          amount: parseFloat(amount),
          note: note || "Sprint Payment",
          card_id: selectedCardId
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setAmount('0');
        setNote('');
        fetchStatus();
      }
    } else {
      const res = await fetch(`${API_URL}/api/budget/spend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          amount: parseFloat(amount),
          description: note || "Daily Spend"
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setAmount('0');
        setNote('');
        fetchStatus();
      }
    }
  };

  // --- 2. INCREMENTAL BILL PAYMENT ---
  const handleBillPayment = async () => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/api/budget/bills/${selectedBill.id}/payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ 
        amount: parseFloat(amount),
        note: note || `Partial payment for ${selectedBill.name}`
      }),
    });
    
    if (res.ok) {
      setIsBillModalOpen(false);
      setAmount('0');
      setNote('');
      fetchStatus();
    }
  };

  // --- 3. FINALIZE BILL ---
  const handleFinalizeBill = async () => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/api/budget/bills/${selectedBill.id}/pay`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ is_paid: true }), 
    });
    
    if (res.ok) {
      setIsBillModalOpen(false);
      fetchStatus();
    }
  };

  // --- 4. SKIP BILL (SAVE ALL) ---
  const handleSkipBill = async () => {
    const token = localStorage.getItem("token");
    if (!confirm(`Mark "${selectedBill.name}" as $0 spend? This sends $${selectedBill.estimated_amount} to savings.`)) return;

    const res = await fetch(`${API_URL}/api/budget/bills/${selectedBill.id}/skip`, {
      method: 'PATCH',
      headers: { 'Authorization': `Bearer ${token}` },
    });

    if (res.ok) {
      setIsBillModalOpen(false);
      fetchStatus();
    }
  };

  // --- 5. RESET BILL ---
  const handleResetBill = async () => {
    const token = localStorage.getItem("token");
    if (!confirm(`Wipe all payment history for "${selectedBill?.name}"?`)) return;
    
    const res = await fetch(`${API_URL}/api/budget/bills/${selectedBill.id}/reset`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    
    if (res.ok) {
      setIsBillModalOpen(false);
      fetchStatus();
    }
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-slate-950">
      <Loader2 className="animate-spin text-indigo-500" size={48} />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-40 font-sans">
      
      {/* HEADER SECTION */}
      <section className="p-8 pb-16 bg-indigo-700 text-white rounded-b-[4rem] shadow-2xl relative">
        <div className="flex justify-between items-center mb-8">
          <div className="px-4 py-1.5 bg-white/15 rounded-full border border-white/10 backdrop-blur-md">
            <span className="text-[10px] font-black uppercase tracking-widest">{data?.cycle}</span>
          </div>
          <button onClick={() => router.push('/settings')} className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all">
            <Settings size={22} />
          </button>
        </div>

        <div className="text-center mb-10">
          <p className="text-[10px] font-black opacity-60 uppercase tracking-[0.3em] mb-2">Pocket Money Remaining</p>
          <h1 className="text-6xl font-black tracking-tighter">${data?.pocket_money_remaining?.toLocaleString()}</h1>
        </div>
        
        <div className="max-w-md mx-auto bg-indigo-900/30 p-6 rounded-[2.5rem] border border-white/10">
          <div className="flex justify-between text-[10px] mb-3 font-black uppercase tracking-widest opacity-80">
            <span>Sprint Goal: ${data?.sprint_target_payment?.toLocaleString()}</span>
            <span>{Math.round(data?.progress_percent || 0)}%</span>
          </div>
          <div className="h-4 w-full bg-indigo-950/50 rounded-full p-1 shadow-inner">
            <div 
              className="h-full bg-emerald-400 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(52,211,153,0.5)]" 
              style={{ width: `${data?.progress_percent || 0}%` }} 
            />
          </div>
        </div>
      </section>

      <main className="p-6 -mt-8 space-y-6">
        
        {/* WELCOME / SETUP OPTION CARD */}
        {data?.monthly_income === 0 && cards.length === 0 && data?.bills?.length === 0 && (
          <div className="bg-indigo-900/10 border-2 border-dashed border-indigo-500/20 p-8 rounded-[3rem] text-center space-y-4">
            <Sparkles className="mx-auto text-indigo-500 animate-pulse" size={28} />
            <h2 className="text-xl font-black text-slate-900">Welcome to Budget Sprint</h2>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              To get started, you can configure your monthly pay and add budgets or bills in settings, or add credit cards and loans to track a payoff sprint.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <button 
                onClick={() => router.push('/onboard')}
                className="px-6 py-3.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-md"
              >
                Start Payoff Sprint Onboarding
              </button>
              <button 
                onClick={() => router.push('/settings')}
                className="px-6 py-3.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-2xl font-black text-xs uppercase tracking-widest"
              >
                Go to Settings
              </button>
            </div>
          </div>
        )}

        {/* CARDS & LOANS SUMMARY */}
        <div 
          onClick={() => router.push('/cards')}
          className="bg-slate-900 p-8 rounded-[3rem] shadow-2xl border border-white/5 relative overflow-hidden active:scale-98 transition-all hover:scale-[1.02] cursor-pointer"
        >
          <div className="relative z-10 flex justify-between items-center">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Coins size={16} className="text-indigo-400" />
                <p className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em]">Total Outstanding Liabilities</p>
              </div>
              <h2 className="text-5xl font-black text-white tracking-tight">
                ${data?.total_debt?.toLocaleString()}
              </h2>
              <p className="text-[10px] font-bold text-slate-400 mt-2 flex items-center gap-1">
                Manage Credit Cards & Loans <ChevronRight size={12} />
              </p>
            </div>
            <ChevronRight size={32} className="text-slate-500 opacity-60" />
          </div>
          <div className="absolute -right-4 -bottom-4 opacity-10">
             <Wallet size={120} className="text-white" />
          </div>
        </div>

        {/* AI FINANCIAL ADVISOR */}
        <div className="bg-gradient-to-r from-amber-500/10 to-indigo-500/10 p-7 rounded-[3rem] border border-amber-500/20 shadow-md space-y-4 relative overflow-hidden backdrop-blur-md">
          <div className="flex justify-between items-center relative z-10">
            <div className="flex items-center gap-2">
              <Sparkles className="text-amber-500 animate-pulse" size={20} />
              <p className="text-[10px] font-black text-amber-600 dark:text-amber-400 uppercase tracking-[0.2em]">AI Financial Advisor</p>
            </div>
            <button 
              onClick={fetchAdvice}
              className="text-[10px] font-black uppercase tracking-wider text-indigo-600 hover:text-indigo-800 transition-colors p-1"
              disabled={loadingAdvice}
            >
              {loadingAdvice ? "Analyzing..." : "Refresh Insights"}
            </button>
          </div>

          <div className="space-y-2.5 relative z-10">
            {loadingAdvice ? (
              <div className="flex items-center justify-center py-6 text-slate-400 gap-2">
                <Loader2 className="animate-spin text-amber-500" size={20} />
                <span className="text-xs font-mono font-bold">Analyzing your wallet patterns...</span>
              </div>
            ) : advice.length === 0 ? (
              <p className="text-xs font-bold text-slate-500">No suggestions at the moment. Keep tracking your spends!</p>
            ) : (
              advice.map((tip, idx) => (
                <div key={idx} className="flex gap-3 items-start bg-white/40 dark:bg-slate-900/40 p-4 rounded-2xl border border-white/20">
                  <div className="h-5 w-5 bg-amber-500 text-white rounded-full flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5">
                    {idx + 1}
                  </div>
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-relaxed">
                    {tip}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* QUICK STATS */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white p-7 rounded-[2.5rem] shadow-sm border border-slate-100">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-widest">Weekly Cap</p>
            <p className="text-2xl font-black text-slate-900">${data?.weekly_allowance}</p>
          </div>
          <div className="bg-white p-7 rounded-[2.5rem] shadow-sm border border-slate-100 text-right">
            <p className="text-[10px] font-black text-slate-400 uppercase mb-1 tracking-widest">Payday In</p>
            <p className="text-2xl font-black text-indigo-600">{data?.days_until_payday} Days</p>
          </div>
        </div>

        {/* BILLS SECTION */}
        <div className="space-y-4 pt-4">
          <h2 className="text-2xl font-black px-2 flex items-center gap-2 text-slate-900">
            <Receipt className="text-indigo-600" size={24} /> Monthly Budgets & Bills
          </h2>
          <div className="grid gap-4">
            {data?.bills?.map((bill: any) => (
              <button 
                key={bill.id} 
                onClick={() => { setSelectedBill(bill); setAmount('0'); setNote(''); setIsBillModalOpen(true); }}
                className="flex flex-col p-7 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm active:scale-95 transition-all text-left"
              >
                <div className="flex justify-between items-center mb-5">
                  <div>
                    <p className="font-black text-xl text-slate-900 capitalize">{bill.name}</p>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target: ${bill.estimated_amount}</p>
                  </div>
                  <div className="text-right">
                    <p className={`text-2xl font-black ${bill.is_paid ? 'text-emerald-500' : 'text-slate-900'}`}>
                      ${bill.actual_amount}
                    </p>
                    <div className="flex items-center gap-1 justify-end">
                       {bill.is_paid && <CheckCircle2 size={12} className="text-emerald-500" />}
                       <p className="text-[10px] font-black text-slate-300 uppercase">Paid</p>
                    </div>
                  </div>
                </div>
                <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-700 ${bill.is_paid ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                    style={{ width: `${Math.min((bill.actual_amount / bill.estimated_amount) * 100, 100)}%` }} 
                  />
                </div>
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* MODAL: INCREMENTAL BILL PAYMENTS */}
      {isBillModalOpen && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] p-10 space-y-8 animate-in slide-in-from-bottom duration-300">
            <div className="text-center space-y-2">
              <h3 className="text-3xl font-black text-slate-900">{selectedBill?.name}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                Running Total: ${selectedBill?.actual_amount} of ${selectedBill?.estimated_amount}
              </p>
            </div>

            <div className="space-y-4">
              <div className="relative">
                <span className="absolute left-8 top-1/2 -translate-y-1/2 text-4xl font-black text-slate-200">$</span>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border-2 border-transparent focus:border-indigo-600 rounded-[2.5rem] py-12 text-7xl font-black text-center outline-none transition-all"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  autoFocus
                />
              </div>
              <input 
                type="text" 
                placeholder="Where did this money go? (e.g. Texaco)" 
                className="w-full p-6 bg-slate-50 rounded-2xl font-bold text-center text-sm outline-none border border-slate-100"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <div className="grid gap-3">
              <button onClick={handleBillPayment} className="w-full bg-indigo-700 text-white py-6 rounded-[2rem] font-black text-lg shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                <PlusCircle size={24} /> Add Payment
              </button>
              
              <button onClick={handleFinalizeBill} className="w-full bg-emerald-600 text-white py-6 rounded-[2rem] font-black text-lg shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all">
                <CheckCircle2 size={24} /> Verify & Finalize
              </button>

              {/* SAVE FULL ESTIMATE (SKIP) BUTTON */}
              {selectedBill?.actual_amount === 0 && !selectedBill?.is_paid && (
                <button 
                  onClick={handleSkipBill} 
                  className="w-full bg-indigo-50 text-indigo-600 py-6 rounded-[2rem] font-black text-lg shadow-sm border-2 border-indigo-100 flex items-center justify-center gap-3 active:scale-95 transition-all"
                >
                  <Zap size={24} className="fill-indigo-600" /> Save Full Estimate
                </button>
              )}

              <button onClick={handleResetBill} className="w-full bg-slate-100 text-rose-500 py-4 rounded-[2rem] font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-rose-50">
                <Trash2 size={16} /> Reset All History
              </button>
            </div>
            <button onClick={() => setIsBillModalOpen(false)} className="w-full text-slate-400 font-black text-[10px] uppercase tracking-widest">Back to Dashboard</button>
          </div>
        </div>
      )}

      {/* MODAL: GENERAL TRANSACTIONS */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] p-10 space-y-8 animate-in slide-in-from-bottom duration-300">
            <div className="flex bg-slate-100 p-2 rounded-[2.5rem]">
              <button onClick={() => setModalMode('pocket')} className={`flex-1 py-4 rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] transition-all ${modalMode === 'pocket' ? 'bg-white text-indigo-700 shadow-md' : 'text-slate-400'}`}>Pocket Money</button>
              <button onClick={() => setModalMode('debt')} className={`flex-1 py-4 rounded-3xl font-black text-[10px] uppercase tracking-[0.2em] transition-all ${modalMode === 'debt' ? 'bg-indigo-700 text-white shadow-md' : 'text-slate-400'}`}>Debt Sprint</button>
            </div>

            <div className="space-y-6">
              {modalMode === 'debt' && (
                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Select Card / Loan</label>
                  <select 
                    value={selectedCardId} 
                    onChange={(e) => setSelectedCardId(e.target.value)}
                    className="w-full p-5 bg-slate-50 rounded-2xl font-bold text-sm outline-none border border-slate-100 text-slate-900"
                  >
                    {cards.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} (${c.current_balance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
              )}

               <div className="relative">
                <span className="absolute left-8 top-1/2 -translate-y-1/2 text-4xl font-black text-slate-200">$</span>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border-2 border-transparent focus:border-indigo-600 rounded-[2.5rem] py-12 text-7xl font-black text-center outline-none"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  autoFocus
                />
              </div>
              <input 
                type="text" 
                placeholder={modalMode === 'debt' ? "Payment Note" : "Description"} 
                className="w-full p-6 bg-slate-50 rounded-2xl font-bold text-center text-sm outline-none border border-slate-100 text-slate-900"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>

            <button onClick={handleTransaction} className="w-full bg-slate-900 text-white py-7 rounded-[2.5rem] font-black text-xl shadow-2xl active:scale-95 transition-all">
              Log Transaction
            </button>
            <button onClick={() => setIsModalOpen(false)} className="w-full text-slate-400 font-black text-[10px] uppercase tracking-widest">Close</button>
          </div>
        </div>
      )}

      {/* RESPONSIVE NAV BAR */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-lg h-20 bg-white/90 backdrop-blur-2xl rounded-[2.5rem] shadow-2xl border border-white/20 flex justify-between items-center px-4 z-40">
        <button 
          onClick={() => router.push('/budget')} 
          className="p-3 sm:p-4 rounded-2xl bg-indigo-50 text-indigo-700 transition-all active:scale-90"
        >
          <Home size={24} className="sm:w-[28px] sm:h-[28px]" />
        </button>

        <button 
          onClick={() => router.push('/history')} 
          className="p-3 sm:p-4 text-slate-400 hover:text-indigo-600 transition-all active:scale-90"
        >
          <Clock size={24} className="sm:w-[28px] sm:h-[28px]" />
        </button>
        
        <div className="relative">
          <button 
            onClick={() => {setModalMode('pocket'); setIsModalOpen(true);}} 
            className="bg-indigo-700 text-white p-4 sm:p-5 rounded-full shadow-2xl -mt-12 border-[6px] sm:border-[10px] border-slate-50 active:scale-90 transition-all hover:scale-110"
          >
            <PlusCircle size={32} className="sm:w-[36px] sm:h-[36px]" />
          </button>
        </div>

        <button 
          onClick={() => router.push('/cards')} 
          className="p-3 sm:p-4 text-slate-400 hover:text-indigo-600 transition-all active:scale-90"
        >
          <Wallet size={24} className="sm:w-[28px] sm:h-[28px]" />
        </button>
        
        <button 
          onClick={() => router.push('/reports')} 
          className="p-3 sm:p-4 text-slate-400 hover:text-indigo-600 transition-all active:scale-90"
        >
          <Receipt size={24} className="sm:w-[28px] sm:h-[28px]" />
        </button>
      </nav>
    </div>
  );
}
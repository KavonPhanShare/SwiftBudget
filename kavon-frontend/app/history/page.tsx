"use client";

import React, { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, Trash2, Receipt, ArrowUpCircle, 
  Clock, CreditCard, ShoppingBag, RefreshCcw 
} from 'lucide-react';

const API_URL = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : 'https://conchological-nontypographical-racheal.ngrok-free.dev'));

export default function HistoryPage() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const fetchHistory = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) { router.push('/login'); return; }

    try {
      const res = await fetch(`${API_URL}/api/budget/history`, {
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'ngrok-skip-browser-warning': 'true' 
        }
      });
      const data = await res.json();
      setHistory(data);
    } catch (err) {
      console.error("Failed to load history", err);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const handleDelete = async (item: any) => {
    const message = item.is_bill 
      ? `Remove payment for "${item.description}"? This will reduce the 'Paid' total on that bill.`
      : "Roll back this transaction? This will reverse any debt reduction or pocket spend.";
    
    if (!confirm(message)) return;

    const token = localStorage.getItem("token");
    // We determine the endpoint based on whether it's a bill payment or a standard transaction
    const endpoint = item.is_bill 
      ? `/api/budget/bills/payments/${item.id}` 
      : `/api/budget/transactions/${item.id}`;

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        fetchHistory();
      } else {
        alert("Failed to delete transaction.");
      }
    } catch (err) {
      console.error("Delete error", err);
    }
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-slate-50">
      <RefreshCcw className="animate-spin text-indigo-600" size={32} />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-20">
      
      {/* HEADER */}
      <header className="p-8 bg-white border-b border-slate-100 flex items-center gap-4 sticky top-0 z-10 shadow-sm">
        <button 
          onClick={() => router.push('/budget')} 
          className="p-3 bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 rounded-2xl transition-all active:scale-90"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-black tracking-tight italic uppercase">Activity Log</h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Current Budget Cycle</p>
        </div>
      </header>

      <main className="p-6 max-w-2xl mx-auto space-y-4">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 opacity-20 text-center">
            <Clock size={64} className="mb-4" />
            <p className="font-black uppercase tracking-widest text-sm">No activity recorded yet</p>
          </div>
        ) : (
          history.map((tx) => (
            <div 
              key={`${tx.is_bill ? 'bill' : 'tx'}-${tx.id}`} 
              className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex justify-between items-center group transition-all hover:shadow-md hover:border-indigo-100"
            >
              <div className="flex items-center gap-5">
                {/* ICON LOGIC */}
                <div className={`p-4 rounded-[1.5rem] ${
                  tx.tx_type === 'debt_payment' ? 'bg-emerald-50 text-emerald-600' : 
                  tx.tx_type === 'bill_payment' ? 'bg-indigo-50 text-indigo-600' : 
                  'bg-slate-100 text-slate-600'
                }`}>
                  {tx.tx_type === 'debt_payment' ? <ArrowUpCircle size={24}/> : 
                   tx.tx_type === 'bill_payment' ? <CreditCard size={24}/> : 
                   <ShoppingBag size={24}/>}
                </div>

                <div>
                  <p className="font-black text-slate-900 text-lg leading-tight capitalize">
                    {tx.description}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {new Date(tx.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </span>
                    <span className="w-1 h-1 bg-slate-200 rounded-full" />
                    <span className={`text-[10px] font-black uppercase tracking-widest ${
                      tx.tx_type === 'debt_payment' ? 'text-emerald-500' : 
                      tx.tx_type === 'bill_payment' ? 'text-indigo-500' : 'text-slate-400'
                    }`}>
                      {tx.tx_type.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="font-mono font-black text-xl text-slate-900">
                    ${tx.amount.toLocaleString()}
                  </p>
                </div>
                
                {/* DELETE BUTTON */}
                <button 
                  onClick={() => handleDelete(tx)} 
                  className="p-3 text-slate-200 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100 active:scale-90"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          ))
        )}
      </main>
      
      {/* FLOATING ACTION INDICATOR */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 px-6 py-3 bg-slate-900 text-white rounded-full shadow-2xl flex items-center gap-3 border border-white/10 backdrop-blur-md opacity-80 pointer-events-none">
        <Receipt size={16} className="text-indigo-400" />
        <span className="text-[10px] font-black uppercase tracking-widest">End of History</span>
      </div>
    </div>
  );
}
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, CreditCard, Wallet, Home, PlusCircle, Clock, Receipt, 
  Trash2, Edit3, Settings, Plus, DollarSign, Loader2, CheckCircle2, 
  Percent, TrendingDown, Landmark, Sparkles, ChevronRight, X
} from 'lucide-react';

const API_URL = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : 'https://conchological-nontypographical-racheal.ngrok-free.dev'));

export default function CardsPage() {
  const router = useRouter();
  const [cards, setCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<any>(null);
  const [selectedCard, setSelectedCard] = useState<any>(null);

  // Form states
  const [cardForm, setCardForm] = useState({
    name: '',
    total_limit: '',
    current_balance: '',
    card_type: 'card'
  });
  
  const [payAmount, setPayAmount] = useState('0');
  const [payNote, setPayNote] = useState('');

  const fetchCards = useCallback(async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/api/budget/cards`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'ngrok-skip-browser-warning': 'true'
        }
      });
      const data = await res.json();
      setCards(data);
    } catch (e) {
      console.error("Failed to load cards/loans", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCards();
  }, [fetchCards]);

  // Aggregate stats
  const totalDebt = cards.reduce((sum, c) => sum + c.current_balance, 0);
  const totalLimit = cards.reduce((sum, c) => sum + c.total_limit, 0);
  const totalPaidOff = totalLimit - totalDebt;
  const overallProgress = totalLimit > 0 ? (totalPaidOff / totalLimit) * 100 : 0;

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    const payload = {
      name: cardForm.name,
      total_limit: parseFloat(cardForm.total_limit) || 0,
      current_balance: parseFloat(cardForm.current_balance) || 0,
      card_type: cardForm.card_type
    };

    try {
      let res;
      if (editingCard) {
        res = await fetch(`${API_URL}/api/budget/cards/${editingCard.id}`, {
          method: 'PATCH',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch(`${API_URL}/api/budget/cards`, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }

      if (res.ok) {
        setIsAddModalOpen(false);
        setEditingCard(null);
        setCardForm({ name: '', total_limit: '', current_balance: '', card_type: 'card' });
        fetchCards();
      }
    } catch (e) {
      console.error("Error saving card", e);
    }
  };

  const handleDeleteCard = async (id: string) => {
    if (!confirm("Are you sure you want to delete this credit card or loan? All associated history will be unlinked.")) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/api/budget/cards/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchCards();
      }
    } catch (e) {
      console.error("Error deleting card", e);
    }
  };

  const handleLogPayment = async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/api/budget/pay`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: parseFloat(payAmount),
          note: payNote || `Paid toward ${selectedCard.name}`,
          card_id: selectedCard.id
        })
      });

      if (res.ok) {
        setIsPayModalOpen(false);
        setPayAmount('0');
        setPayNote('');
        fetchCards();
      }
    } catch (e) {
      console.error("Error logging payment", e);
    }
  };

  const openEditModal = (card: any) => {
    setEditingCard(card);
    setCardForm({
      name: card.name,
      total_limit: card.total_limit.toString(),
      current_balance: card.current_balance.toString(),
      card_type: card.card_type
    });
    setIsAddModalOpen(true);
  };

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-slate-950">
      <Loader2 className="animate-spin text-indigo-500" size={48} />
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--budget-bg)] text-[var(--budget-text)] pb-40 font-sans transition-colors duration-300">
      
      {/* HEADER SECTION */}
      <section className="p-8 pb-16 bg-indigo-700 text-white rounded-b-[4rem] shadow-2xl relative">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/budget')} className="p-2 hover:bg-white/10 rounded-full transition-colors">
              <ArrowLeft size={22} />
            </button>
            <h1 className="text-xl font-black">Cards & Loans</h1>
          </div>
          
          <button 
            onClick={() => {
              setEditingCard(null);
              setCardForm({ name: '', total_limit: '', current_balance: '', card_type: 'card' });
              setIsAddModalOpen(true);
            }} 
            className="p-3 bg-white/10 hover:bg-white/20 rounded-2xl transition-all flex items-center gap-1 font-bold text-xs uppercase tracking-wider"
          >
            <Plus size={16} /> Add Account
          </button>
        </div>

        <div className="text-center mb-10">
          <p className="text-[10px] font-black opacity-60 uppercase tracking-[0.3em] mb-2">Total Outstanding Debt</p>
          <h1 className="text-6xl font-black tracking-tighter">${totalDebt.toLocaleString()}</h1>
        </div>
        
        <div className="max-w-md mx-auto bg-indigo-900/30 p-6 rounded-[2.5rem] border border-white/10">
          <div className="flex justify-between text-[10px] mb-3 font-black uppercase tracking-widest opacity-80">
            <span>Overall Payoff Progress</span>
            <span>{Math.round(overallProgress || 0)}%</span>
          </div>
          <div className="h-4 w-full bg-indigo-950/50 rounded-full p-1 shadow-inner">
            <div 
              className="h-full bg-emerald-400 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(52,211,153,0.5)]" 
              style={{ width: `${overallProgress || 0}%` }} 
            />
          </div>
        </div>
      </section>

      {/* MAIN CARDS LIST */}
      <main className="p-6 -mt-8 space-y-6 max-w-lg mx-auto">
        {cards.length === 0 ? (
          <div className="bg-[var(--budget-card)] border border-[var(--budget-border)] p-12 rounded-[3rem] text-center space-y-4 shadow-sm">
            <Landmark size={48} className="mx-auto text-indigo-500 opacity-60" />
            <p className="font-black text-lg">No cards or loans added yet</p>
            <p className="text-xs text-slate-400">Add credit cards and loans here to track balances and payments dynamically.</p>
            <button 
              onClick={() => setIsAddModalOpen(true)}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full font-black text-xs uppercase tracking-widest shadow-md"
            >
              Add First Account
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {cards.map((card) => {
              const payoffPct = card.total_limit > 0 ? ((card.total_limit - card.current_balance) / card.total_limit) * 100 : 0;
              const isLoan = card.card_type === 'loan';
              
              return (
                <div 
                  key={card.id}
                  className={`p-6 rounded-[3rem] border border-[var(--budget-border)] shadow-md transition-all relative overflow-hidden group ${
                    isLoan 
                      ? 'bg-gradient-to-br from-[var(--budget-card)] to-amber-500/5' 
                      : 'bg-gradient-to-br from-[var(--budget-card)] to-rose-500/5'
                  }`}
                >
                  <div className="relative z-10 flex flex-col h-full justify-between gap-4">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`p-2 rounded-xl ${isLoan ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}`}>
                            {isLoan ? <Landmark size={18} /> : <CreditCard size={18} />}
                          </span>
                          <h3 className="text-xl font-black capitalize text-[var(--budget-text)]">{card.name}</h3>
                        </div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                          {isLoan ? 'Original Loan Amount' : 'Credit Limit'}: ${card.total_limit.toLocaleString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => openEditModal(card)}
                          className="p-2 hover:bg-indigo-500/10 rounded-xl transition-all text-indigo-600"
                        >
                          <Edit3 size={18} />
                        </button>
                        <button 
                          onClick={() => handleDeleteCard(card.id)}
                          className="p-2 hover:bg-rose-500/10 rounded-xl transition-all text-rose-500"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-between items-end mt-2">
                      <div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider mb-0.5">Remaining Balance</p>
                        <p className="text-3xl font-black text-[var(--budget-text)]">${card.current_balance.toLocaleString()}</p>
                      </div>
                      
                      <button 
                        onClick={() => { setSelectedCard(card); setPayAmount('0'); setPayNote(''); setIsPayModalOpen(true); }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest px-5 py-3 rounded-2xl shadow-lg active:scale-95 transition-all"
                      >
                        Log Payment
                      </button>
                    </div>

                    <div className="space-y-2 mt-2">
                      <div className="flex justify-between text-[9px] font-black uppercase tracking-wider opacity-60">
                        <span>Paid Off</span>
                        <span>{Math.round(payoffPct || 0)}%</span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-700 ${isLoan ? 'bg-amber-500' : 'bg-rose-500'}`}
                          style={{ width: `${Math.min(Math.max(payoffPct, 0), 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* MODAL: ADD / EDIT ACCOUNT */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] p-10 space-y-6 animate-in slide-in-from-bottom duration-300 text-slate-900 border border-slate-100 shadow-2xl">
            <div className="text-center space-y-1">
              <h3 className="text-3xl font-black">{editingCard ? "Edit Account" : "Add Account"}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                Track credit card debt or a loan payoff
              </p>
            </div>

            <form onSubmit={handleSaveCard} className="space-y-4 text-left">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Account Type</label>
                <div className="flex bg-slate-100 p-1 rounded-2xl">
                  <button 
                    type="button"
                    onClick={() => setCardForm({...cardForm, card_type: 'card'})} 
                    className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all ${cardForm.card_type === 'card' ? 'bg-indigo-700 text-white shadow-sm' : 'text-slate-400'}`}
                  >
                    Credit Card
                  </button>
                  <button 
                    type="button"
                    onClick={() => setCardForm({...cardForm, card_type: 'loan'})} 
                    className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all ${cardForm.card_type === 'loan' ? 'bg-indigo-700 text-white shadow-sm' : 'text-slate-400'}`}
                  >
                    Loan
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Account Name</label>
                <input 
                  placeholder="e.g. Scotia Gold, Auto Loan" 
                  className="w-full bg-slate-50 p-4 border border-slate-100 rounded-2xl outline-none font-bold text-sm text-slate-900 focus:border-indigo-500" 
                  value={cardForm.name} 
                  onChange={e => setCardForm({...cardForm, name: e.target.value})}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Current Balance ($)</label>
                  <input 
                    placeholder="0.00" 
                    type="number"
                    className="w-full bg-slate-50 p-4 border border-slate-100 rounded-2xl outline-none font-bold text-sm text-slate-900 focus:border-indigo-500" 
                    value={cardForm.current_balance} 
                    onChange={e => setCardForm({...cardForm, current_balance: e.target.value})}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-2">
                    {cardForm.card_type === 'loan' ? 'Original Loan ($)' : 'Credit Limit ($)'}
                  </label>
                  <input 
                    placeholder="0.00" 
                    type="number"
                    className="w-full bg-slate-50 p-4 border border-slate-100 rounded-2xl outline-none font-bold text-sm text-slate-900 focus:border-indigo-500" 
                    value={cardForm.total_limit} 
                    onChange={e => setCardForm({...cardForm, total_limit: e.target.value})}
                    required
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button 
                  type="submit"
                  className="flex-1 bg-indigo-700 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all"
                >
                  <CheckCircle2 size={16}/> {editingCard ? "Save Changes" : "Create Account"}
                </button>
                
                <button 
                  type="button"
                  onClick={() => setIsAddModalOpen(false)} 
                  className="bg-slate-100 text-slate-500 px-6 rounded-2xl font-black text-xs uppercase tracking-widest active:scale-95"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: LOG ACCOUNT PAYMENT */}
      {isPayModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xl z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[4rem] p-10 space-y-8 animate-in slide-in-from-bottom duration-300 text-slate-900 border border-slate-100 shadow-2xl">
            <div className="text-center space-y-1">
              <h3 className="text-3xl font-black">{selectedCard?.name}</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                Current Balance: ${selectedCard?.current_balance.toLocaleString()}
              </p>
            </div>

            <div className="space-y-6">
              <div className="relative">
                <span className="absolute left-8 top-1/2 -translate-y-1/2 text-4xl font-black text-slate-200">$</span>
                <input 
                  type="number" 
                  className="w-full bg-slate-50 border-2 border-transparent focus:border-indigo-600 rounded-[2.5rem] py-10 text-6xl font-black text-center outline-none"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  autoFocus
                />
              </div>
              <input 
                type="text" 
                placeholder="Optional Payment Note" 
                className="w-full p-5 bg-slate-50 rounded-2xl font-bold text-center text-sm outline-none border border-slate-100"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
              />
            </div>

            <div className="flex gap-2">
              <button 
                onClick={handleLogPayment} 
                className="flex-1 bg-indigo-700 text-white py-6 rounded-[2.5rem] font-black text-lg shadow-xl active:scale-95 transition-all"
              >
                Log Payment
              </button>
              
              <button 
                onClick={() => setIsPayModalOpen(false)} 
                className="bg-slate-100 text-slate-500 px-6 rounded-[2.5rem] font-black text-xs uppercase tracking-widest active:scale-95"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESPONSIVE NAV BAR */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-lg h-20 bg-white/90 backdrop-blur-2xl rounded-[2.5rem] shadow-2xl border border-white/20 flex justify-between items-center px-4 z-40">
        <button 
          onClick={() => router.push('/budget')} 
          className="p-3 sm:p-4 text-slate-400 hover:text-indigo-600 transition-all active:scale-90"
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
            onClick={() => router.push('/budget')} 
            className="bg-indigo-700 text-white p-4 sm:p-5 rounded-full shadow-2xl -mt-12 border-[6px] sm:border-[10px] border-slate-50 active:scale-90 transition-all hover:scale-110"
          >
            <PlusCircle size={32} className="sm:w-[36px] sm:h-[36px]" />
          </button>
        </div>

        <button 
          onClick={() => router.push('/cards')} 
          className="p-3 sm:p-4 rounded-2xl bg-indigo-50 text-indigo-700 transition-all active:scale-90"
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

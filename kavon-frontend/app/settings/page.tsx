"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, Plus, Trash2, Save, Receipt, Target, 
  CheckCircle2, AlertCircle, Moon, Sun 
} from 'lucide-react';

const API_URL = (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') ? 'http://localhost:8100' : 'https://conchological-nontypographical-racheal.ngrok-free.dev'));

export default function SettingsPage() {
  const router = useRouter();
  
  // Theme State
  const [isDark, setIsDark] = useState(false);
  
  const [income, setIncome] = useState<number>(0);
  const [goal, setGoal] = useState<number>(0);
  const [hasChanges, setHasChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success'>('idle');
  const [isResetting, setIsResetting] = useState(false);
  const [bills, setBills] = useState<any[]>([]);
  const [newBill, setNewBill] = useState({ name: '', amount: '' });

  // 1. Initialize Theme and Data
  useEffect(() => {
    const savedTheme = localStorage.getItem('budget-theme');
    if (savedTheme === 'dark') {
      setIsDark(true);
      document.body.classList.add('dark-mode');
    }
    fetchData();
  }, []);

  // 2. Toggle Theme Logic
  const toggleTheme = () => {
    const newMode = !isDark;
    setIsDark(newMode);
    if (newMode) {
      document.body.classList.add('dark-mode');
      localStorage.setItem('budget-theme', 'dark');
    } else {
      document.body.classList.remove('dark-mode');
      localStorage.setItem('budget-theme', 'light');
    }
  };

  const fetchData = async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/api/budget/status`, {
        headers: { 'Authorization': `Bearer ${token}`, 'ngrok-skip-browser-warning': 'true' }
      });
      const result = await res.json();
      setBills(result.bills || []);
      setIncome(result.monthly_income ?? 0); 
      setGoal(result.sprint_target_payment ?? 0);
    } catch (e) {
      console.error("Failed to load settings");
    }
  };

  const handleSaveStrategy = async () => {
    setSaveStatus('saving');
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/api/budget/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ monthly_income: income, sprint_target_payment: goal }),
      });
      if (res.ok) {
        setSaveStatus('success');
        setHasChanges(false);
        setTimeout(() => setSaveStatus('idle'), 2000);
      }
    } catch (e) { setSaveStatus('idle'); }
  };

  const handleAddBill = async () => {
    if (!newBill.name || !newBill.amount) return;
    const token = localStorage.getItem("token");
    await fetch(`${API_URL}/api/budget/bills`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ name: newBill.name, estimated_amount: parseFloat(newBill.amount) }),
    });
    setNewBill({ name: '', amount: '' });
    fetchData();
  };

  const handleDeleteBill = async (id: number) => {
    const token = localStorage.getItem("token");
    await fetch(`${API_URL}/api/budget/bills/${id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    fetchData();
  };

  const handleResetData = async () => {
    const confirmReset = window.confirm("WARNING: This will permanently delete everything. Continue?");
    if (!confirmReset) return;
    setIsResetting(true);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${API_URL}/api/budget/reset-account`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) router.push('/onboard');
    } catch (e) { alert("Reset failed."); } finally { setIsResetting(false); }
  };

  return (
    <div className="min-h-screen bg-[var(--budget-bg)] pb-32 font-sans text-[var(--budget-text)] transition-colors duration-300">
      <header className="p-6 flex items-center justify-between border-b border-[var(--budget-border)] sticky top-0 z-10 bg-[var(--budget-bg)]/80 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push('/budget')} className="p-2 hover:bg-indigo-500/10 rounded-full transition-colors">
            <ArrowLeft />
          </button>
          <h1 className="text-xl font-black">Settings</h1>
        </div>
        
        <div className="flex items-center gap-2">
          {/* THE THEME SWITCHER */}
          <button 
            onClick={toggleTheme} 
            className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-600 hover:bg-indigo-500/20 transition-all"
          >
            {isDark ? <Sun size={20} /> : <Moon size={20} />}
          </button>

          {hasChanges && (
            <button 
              onClick={handleSaveStrategy}
              className="hidden sm:flex bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-bold items-center gap-2 shadow-lg active:scale-95 transition-all"
            >
              {saveStatus === 'saving' ? 'Saving...' : <><Save size={16}/> Save</>}
            </button>
          )}
        </div>
      </header>

      <main className="p-6 space-y-10 max-w-xl mx-auto">
        <section className="space-y-4">
          <h2 className="text-xs font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2 px-1">
            <Target size={14} /> Monthly Strategy
          </h2>
          <div className="bg-[var(--budget-card)] p-6 sm:p-8 rounded-[2.5rem] space-y-6 border border-[var(--budget-border)] shadow-sm">
            <div className="space-y-1">
              <label className="text-xs font-black opacity-60 uppercase tracking-wider ml-1">Monthly Income (JMD)</label>
              <input 
                type="number" 
                className="w-full text-3xl font-black outline-none border-b-2 border-[var(--budget-border)] bg-transparent py-2 focus:border-indigo-600 text-[var(--budget-text)] transition-colors"
                value={income || 0}
                onChange={(e) => { 
                  setIncome(parseFloat(e.target.value) || 0); 
                  setHasChanges(true); 
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-black opacity-60 uppercase tracking-wider ml-1">Sprint Payment Goal</label>
              <input 
                type="number" 
                className="w-full text-3xl font-black outline-none border-b-2 border-[var(--budget-border)] bg-transparent py-2 text-indigo-600 focus:border-indigo-600 transition-colors"
                value={goal || 0}
                onChange={(e) => { 
                  setGoal(parseFloat(e.target.value) || 0); 
                  setHasChanges(true); 
                }}
              />
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xs font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2 px-1">
            <Receipt size={14} /> Monthly Budgets & Bills
          </h2>
          
          <div className="space-y-3">
            {bills.map(bill => (
              <div key={bill.id} className="bg-[var(--budget-card)] p-5 rounded-3xl flex justify-between items-center border border-[var(--budget-border)] shadow-sm">
                <div>
                  <p className="font-bold capitalize leading-tight">{bill.name}</p>
                  <p className="text-sm font-mono font-bold opacity-50">${bill.estimated_amount.toLocaleString()}</p>
                </div>
                <button 
                  onClick={() => handleDeleteBill(bill.id)} 
                  className="text-rose-500/60 hover:text-rose-500 p-2 transition-all"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            ))}
          </div>

          <div className="bg-[var(--budget-card)] p-4 rounded-[2.5rem] border border-[var(--budget-border)] mt-6 space-y-3">
            <p className="text-[10px] font-black opacity-50 uppercase tracking-widest text-center">Add New Budget or Bill</p>
            <div className="flex flex-col sm:flex-row gap-3">
              <input 
                placeholder="Bill Name" 
                className="flex-1 px-5 py-4 bg-[var(--budget-bg)] rounded-2xl text-sm font-bold outline-none border border-[var(--budget-border)] focus:border-indigo-500"
                value={newBill.name || ''}
                onChange={e => setNewBill({...newBill, name: e.target.value})}
              />
              <div className="flex gap-2">
                <input 
                    placeholder="$ Amt" 
                    type="number"
                    className="flex-1 sm:w-28 px-5 py-4 bg-[var(--budget-bg)] rounded-2xl text-sm font-bold outline-none border border-[var(--budget-border)] focus:border-indigo-500"
                    value={newBill.amount || ''}
                    onChange={e => setNewBill({...newBill, amount: e.target.value})}
                />
                <button onClick={handleAddBill} className="bg-indigo-700 text-white px-8 py-4 rounded-2xl shadow-lg active:scale-95 transition-transform flex items-center justify-center">
                    <Plus size={24}/>
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="pt-10 pb-20">
          <div className="bg-rose-500/10 border-2 border-dashed border-rose-500/20 p-8 rounded-[3rem] space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <AlertCircle size={24} />
              <h2 className="text-sm font-black uppercase tracking-widest">Danger Zone</h2>
            </div>
            <p className="text-xs font-bold text-rose-400 opacity-80 leading-relaxed uppercase tracking-tighter">
              Resetting erases every transaction, bill, and credit card limit.
            </p>
            <button 
              onClick={handleResetData}
              disabled={isResetting}
              className="w-full bg-rose-600 text-white py-5 rounded-2xl font-black text-sm shadow-xl active:scale-95 transition-all disabled:opacity-50"
            >
              {isResetting ? "Wiping Data..." : "Permanently Clear All Data"}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
"use client";
import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ChevronRight, DollarSign, CreditCard as CardIcon, TrendingUp, Zap, 
  Coffee, ArrowLeft, Receipt, Plus, Trash2, CheckCircle2, X 
} from 'lucide-react';

const API_URL = 'https://conchological-nontypographical-racheal.ngrok-free.dev';

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [selectedGoal, setSelectedGoal] = useState<number>(0);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [formData, setFormData] = useState({
    monthly_income: 139000,
    card_name: '',
    current_balance: 0,
    min_payment: 0,
  });

  const [bills, setBills] = useState([
    { id: 1, name: "Internet", amount: 9000 },
    { id: 2, name: "JPS (Light)", amount: 15000 },
    { id: 3, name: "Water", amount: 4000 },
    { id: 4, name: "Groceries", amount: 30000 },
  ]);

  const [newBill, setNewBill] = useState({ name: '', amount: '' });

  const saveBill = () => {
    if (!newBill.name || !newBill.amount) return;
    if (editingId) {
      setBills(bills.map(b => b.id === editingId ? { ...b, name: newBill.name, amount: parseFloat(newBill.amount) } : b));
      setEditingId(null);
    } else {
      setBills([...bills, { id: Date.now(), name: newBill.name, amount: parseFloat(newBill.amount) }]);
    }
    setNewBill({ name: '', amount: '' });
  };

  const removeBill = (id: number) => {
    setBills(bills.filter(b => b.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setNewBill({ name: '', amount: '' });
    }
  };

  const totalBills = bills.reduce((sum, b) => sum + b.amount, 0);

  const stats = useMemo(() => {
    const bal = formData.current_balance;
    const surplus = formData.monthly_income - totalBills;
    const APR = 0.485;
    const monthlyInterest = (bal * APR) / 12;

    const aggressive = Math.max(surplus * 0.7, monthlyInterest + 5000);
    const casual = Math.max(surplus * 0.4, monthlyInterest + 2000);

    const calcMonths = (payment: number) => {
      if (payment <= monthlyInterest || bal <= 0) return "∞";
      return Math.ceil(bal / (payment - monthlyInterest));
    };

    return {
      surplus,
      aggressive: { 
        amount: Math.round(Math.min(aggressive, surplus)), 
        months: calcMonths(aggressive) 
      },
      casual: { 
        amount: Math.round(Math.min(casual, surplus)), 
        months: calcMonths(casual) 
      }
    };
  }, [formData, totalBills]);

  const handleComplete = async () => {
    const token = localStorage.getItem("token");
    
    // CRITICAL: Clean the bills to match the Pydantic Schema (no ID field)
    const cleanedBills = bills.map(bill => ({
      name: bill.name,
      amount: bill.amount
    }));

    const res = await fetch(`${API_URL}/api/budget/onboard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        monthly_income: formData.monthly_income,
        card_name: formData.card_name || 'Scotia Gold',
        card_balance: formData.current_balance,
        card_limit: 130000, // Explicitly send the limit
        sprint_target_payment: selectedGoal,
        initial_bills: cleanedBills 
      }),
    });
    
    if (res.ok) router.push('/budget');
  };

  const isButtonDisabled = step === 4 && selectedGoal === 0;

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 font-sans text-slate-900">
      <div className="w-full max-w-md bg-slate-50 p-8 rounded-[3.5rem] shadow-2xl border border-slate-100 space-y-6 relative">
        
        <div className="flex items-center justify-between">
            {step > 1 ? <button onClick={() => setStep(step - 1)} className="text-slate-400 hover:text-slate-900"><ArrowLeft size={20} /></button> : <div className="w-5" />}
            <div className="flex gap-1.5 flex-1 justify-center px-8">
                {[1, 2, 3, 4].map(i => (
                    <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${step >= i ? 'bg-indigo-600' : 'bg-slate-200'}`} />
                ))}
            </div>
            <div className="w-5" />
        </div>

        {step === 1 && (
          <div className="space-y-6 animate-in fade-in zoom-in text-center">
            <div className="inline-block p-5 bg-emerald-100 text-emerald-700 rounded-[2rem]"><DollarSign size={36}/></div>
            <h2 className="text-3xl font-black text-slate-900 leading-tight">Net Monthly Pay</h2>
            <input 
              type="number" 
              className="w-full text-5xl font-black text-center outline-none text-indigo-700 bg-transparent border-b-4 border-slate-200 focus:border-indigo-600 pb-2"
              value={formData.monthly_income}
              onChange={e => setFormData({...formData, monthly_income: parseFloat(e.target.value) || 0})}
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right text-center">
            <div className="inline-block p-5 bg-rose-100 text-rose-700 rounded-[2rem] mb-2"><CardIcon size={36}/></div>
            <h2 className="text-3xl font-black text-slate-900">Card Details</h2>
            <div className="space-y-4">
              <input placeholder="Card Name" className="w-full p-5 bg-white border-2 border-slate-200 rounded-3xl outline-none font-black text-slate-900" value={formData.card_name} onChange={e => setFormData({...formData, card_name: e.target.value})}/>
              <input type="number" placeholder="Current Balance" className="w-full p-5 bg-white border-2 border-slate-200 rounded-3xl outline-none font-black text-slate-900" onChange={e => setFormData({...formData, current_balance: parseFloat(e.target.value) || 0})}/>
              <input type="number" placeholder="Min. Payment Due" className="w-full p-5 bg-rose-50 border-2 border-rose-100 rounded-3xl outline-none font-black text-rose-700" onChange={e => setFormData({...formData, min_payment: parseFloat(e.target.value) || 0})}/>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right max-h-[65vh] flex flex-col">
            {/* Header */}
            <div className="text-center shrink-0">
              <div className="inline-block p-4 bg-amber-100 text-amber-700 rounded-3xl mb-2">
                <Receipt size={32}/>
              </div>
              <h2 className="text-2xl font-black text-slate-900">Monthly Bills</h2>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-1">
                Total: ${totalBills.toLocaleString()}
              </p>
            </div>
            
            {/* Bill List */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 py-4 scrollbar-hide">
              {bills.map(bill => (
                <div 
                  key={bill.id} 
                  onClick={() => {
                    setEditingId(bill.id);
                    setNewBill({ name: bill.name, amount: bill.amount.toString() });
                  }}
                  className={`flex justify-between items-center p-5 rounded-[2rem] border-2 transition-all cursor-pointer 
                    ${editingId === bill.id 
                      ? 'bg-indigo-50 border-indigo-500 shadow-md' 
                      : 'bg-white border-slate-100 shadow-sm'}`}
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="font-black text-slate-800 text-sm leading-tight">{bill.name}</span>
                    <span className="font-mono font-black text-indigo-600 text-xs">${bill.amount.toLocaleString()}</span>
                  </div>
                  <button 
                    onClick={(e) => { e.stopPropagation(); removeBill(bill.id); }} 
                    className="p-3 bg-rose-50 text-rose-500 rounded-2xl active:scale-90 transition-all"
                  >
                      <Trash2 size={16}/>
                  </button>
                </div>
              ))}

              {/* Stacked Input Form */}
              <div className={`mt-4 p-6 rounded-[2.5rem] border-2 border-dashed transition-all 
                ${editingId ? 'bg-white border-indigo-500 border-solid shadow-xl' : 'bg-slate-100 border-slate-300'}`}>
                
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Expense Name</label>
                    <input 
                      placeholder="e.g. Rent, Electricity" 
                      className="w-full bg-white p-4 rounded-2xl outline-none font-bold text-sm border-2 border-slate-50 focus:border-indigo-500 shadow-sm text-slate-900" 
                      value={newBill.name} 
                      onChange={e => setNewBill({...newBill, name: e.target.value})}
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-2">Monthly Amount ($)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-black">$</span>
                      <input 
                        placeholder="0.00" 
                        type="number" 
                        className="w-full bg-white p-4 pl-8 rounded-2xl outline-none font-bold text-sm border-2 border-slate-50 focus:border-indigo-500 shadow-sm text-slate-900" 
                        value={newBill.amount} 
                        onChange={e => setNewBill({...newBill, amount: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button 
                      onClick={saveBill} 
                      className="flex-1 bg-slate-900 text-white py-5 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 transition-all"
                    >
                      {editingId ? <><CheckCircle2 size={18}/> Update Entry</> : <><Plus size={18}/> Add Expense</>}
                    </button>
                    {editingId && (
                      <button 
                        onClick={() => { setEditingId(null); setNewBill({ name: '', amount: '' }); }} 
                        className="bg-white text-slate-400 px-5 rounded-2xl border-2 border-slate-100 active:scale-95"
                      >
                        <X size={20}/>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right text-center">
            <div className="inline-block p-5 bg-indigo-100 text-indigo-700 rounded-[2rem] mb-2"><TrendingUp size={36}/></div>
            <h2 className="text-3xl font-black text-slate-900 leading-tight">Your Goal</h2>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Available Surplus: ${stats.surplus.toLocaleString()}</p>
            
            <div className="space-y-3 text-left">
                <button onClick={() => setSelectedGoal(stats.aggressive.amount)} className={`w-full p-6 rounded-[2.5rem] border-4 transition-all ${selectedGoal === stats.aggressive.amount ? 'border-indigo-600 bg-white shadow-2xl scale-[1.02]' : 'border-slate-100 bg-white'}`}>
                    <div className="flex justify-between items-center mb-1">
                        <span className="flex items-center gap-2 text-indigo-600 font-black uppercase text-[10px] tracking-widest"><Zap size={14}/> The Sprint</span>
                        <div className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black">{stats.aggressive.months} MONTHS</div>
                    </div>
                    <p className="text-3xl font-black text-slate-900">${stats.aggressive.amount.toLocaleString()}</p>
                </button>

                <button onClick={() => setSelectedGoal(stats.casual.amount)} className={`w-full p-6 rounded-[2.5rem] border-4 transition-all ${selectedGoal === stats.casual.amount ? 'border-indigo-600 bg-white shadow-2xl scale-[1.02]' : 'border-slate-100 bg-white'}`}>
                    <div className="flex justify-between items-center mb-1">
                        <span className="flex items-center gap-2 text-slate-400 font-black uppercase text-[10px] tracking-widest"><Coffee size={14}/> The Stroll</span>
                        <div className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-[10px] font-black">{stats.casual.months} MONTHS</div>
                    </div>
                    <p className="text-3xl font-black text-slate-900">${stats.casual.amount.toLocaleString()}</p>
                </button>
            </div>
          </div>
        )}

        {!editingId && (
            <button 
              onClick={() => step < 4 ? setStep(step + 1) : handleComplete()}
              disabled={isButtonDisabled}
              className={`w-full py-6 rounded-[2.5rem] font-black text-xl shadow-xl flex items-center justify-center gap-3 transition-all ${isButtonDisabled ? 'bg-slate-200 text-slate-400' : 'bg-indigo-700 text-white active:scale-95 shadow-indigo-100'}`}
            >
              {step === 4 ? 'Lock In & Start' : 'Continue'} <ChevronRight size={24}/>
            </button>
        )}
      </div>
    </div>
  );
}